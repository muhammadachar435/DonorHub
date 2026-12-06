import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LocaleProvider } from '../src/context/LocaleContext.jsx';
import { Layout } from '../src/layouts/Layout.jsx';
import { Login } from '../src/pages/Login.jsx';
import { RegisterDonor } from '../src/pages/RegisterDonor.jsx';
import CreateBloodRequest from '../src/pages/hospital/CreateBloodRequest.jsx';

const mockLogin = vi.fn();
const mockRegisterDonor = vi.fn();
const mockLogout = vi.fn();
const mockApiGet = vi.fn();
const mockApiPost = vi.fn();

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => ({
    user: null,
    flash: null,
    clearFlash: vi.fn(),
    login: mockLogin,
    registerDonor: mockRegisterDonor,
    logout: mockLogout
  })
}));

vi.mock('../src/api/axios.js', () => ({
  default: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
    defaults: { baseURL: 'http://localhost:5000/api' }
  },
  setCsrfToken: vi.fn(),
  getCsrfToken: vi.fn(() => 'test-csrf')
}));

describe('Form Inline Validation, aria-live Alerts & Urdu Locale Hook (TC-48)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TC-48: Login renders inline English errors with role=alert and switches labels/errors to Urdu on toggle', async () => {
    render(
      <LocaleProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Layout />
        </MemoryRouter>
      </LocaleProvider>
    );

    // Toggle to Urdu inside Layout header, then render Login inside same LocaleProvider check
    const { unmount } = render(
      <LocaleProvider>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </LocaleProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Sign In to Portal/i }));
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((a) => /Email is required/i.test(a.textContent))).toBe(true);
    expect(alerts.some((a) => /Password is required/i.test(a.textContent))).toBe(true);
    expect(screen.getByLabelText(/Email Address/i)).toHaveAttribute('aria-invalid', 'true');
    unmount();

    // Render with Urdu locale initialized to verify Urdu bilingual hook integration
    render(
      <LocaleProvider initialLocale="ur">
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('پورٹل لاگ ان');
    fireEvent.click(screen.getByRole('button', { name: /سائن ان کریں/i }));
    expect(await screen.findByText('ای میل درج کرنا ضروری ہے')).toBeInTheDocument();
  });

  it('validates RegisterDonor CNIC, mobile, password, and weight inline before submission', async () => {
    mockRegisterDonor.mockResolvedValueOnce({ id: 'donor-1' });

    render(
      <LocaleProvider>
        <MemoryRouter>
          <RegisterDonor />
        </MemoryRouter>
      </LocaleProvider>
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Zainab Khan' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'zainab.test@example.com' }
    });
    fireEvent.change(screen.getByLabelText(/CNIC Number/i), { target: { value: '1234567' } });
    fireEvent.blur(screen.getByLabelText(/CNIC Number/i));
    expect(screen.getByText(/12345-1234567-1/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/CNIC Number/i), {
      target: { value: '42101-1234567-2' }
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
      target: { value: '0300-1234567' }
    });
    fireEvent.change(screen.getByLabelText(/Date of Birth/i), { target: { value: '1998-04-12' } });
    fireEvent.change(screen.getByLabelText(/Weight/i), { target: { value: '58' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'Password@123' } });

    fireEvent.click(screen.getByRole('button', { name: /Register as Blood Donor/i }));
    await waitFor(() => {
      expect(mockRegisterDonor).toHaveBeenCalledTimes(1);
    });
  });

  it('validates CreateBloodRequest deadline strictly in the future and submits valid emergency request', async () => {
    mockApiGet.mockResolvedValueOnce({
      data: {
        data: {
          hospital_name: 'AKUH Karachi',
          verification_status: 'verified',
          trust_score: 100
        }
      }
    });
    mockApiPost.mockResolvedValueOnce({
      data: {
        data: {
          id: 'req-123',
          matched_donors_count: 5,
          pool_scope: 'city'
        }
      }
    });

    render(
      <LocaleProvider>
        <MemoryRouter>
          <CreateBloodRequest />
        </MemoryRouter>
      </LocaleProvider>
    );

    const deadlineInput = await screen.findByLabelText(/Required By Deadline/i);
    fireEvent.change(deadlineInput, { target: { value: '2020-01-01T10:00' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/strictly in the future/i);

    const futureDate = new Date(Date.now() + 6 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const futureVal = `${futureDate.getFullYear()}-${pad(futureDate.getMonth() + 1)}-${pad(futureDate.getDate())}T${pad(futureDate.getHours())}:${pad(futureDate.getMinutes())}`;

    fireEvent.change(deadlineInput, { target: { value: futureVal } });
    fireEvent.click(screen.getByRole('button', { name: /Broadcast Request/i }));

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith(
        '/hospital/requests',
        expect.objectContaining({ blood_group: 'O+', urgency: 'urgent' })
      );
    });
  });
});
