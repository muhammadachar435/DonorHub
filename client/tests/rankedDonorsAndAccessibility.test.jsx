import fs from 'fs';
import path from 'path';
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { LocaleProvider } from '../src/context/LocaleContext.jsx';
import { Layout } from '../src/layouts/Layout.jsx';
import { AccessibleModal } from '../src/components/AccessibleModal.jsx';
import RequestDetail from '../src/pages/hospital/RequestDetail.jsx';
import { useDebounce } from '../src/hooks/useDebounce.js';

const mockApiGet = vi.fn();

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => ({
    user: null,
    flash: null,
    clearFlash: vi.fn(),
    logout: vi.fn()
  })
}));

vi.mock('../src/api/axios.js', () => ({
  default: {
    get: (...args) => mockApiGet(...args),
    post: vi.fn(),
    patch: vi.fn(),
    defaults: { baseURL: 'http://localhost:5000/api' }
  },
  setCsrfToken: vi.fn(),
  getCsrfToken: vi.fn(() => 'test-csrf')
}));

function DebounceProbe({ query }) {
  const debounced = useDebounce(query, 300);
  return <span data-testid="debounced-val">{debounced}</span>;
}

describe('Ranked Donor List, AccessibleModal Focus Trap, Responsive CSS & Performance (TC-45, TC-49)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TC-45: renders semantic HTML5 landmarks, skip-to-content link, aria-current on nav, and mobile-first 320/768/1024 CSS', () => {
    render(
      <LocaleProvider>
        <MemoryRouter initialEntries={['/emergency']}>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route path="emergency" element={<div>Emergency Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </LocaleProvider>
    );

    const skipLink = screen.getByText(/Skip to main content/i);
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Primary Navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    // Open mobile navigation drawer in jsdom viewport to assert nav links & aria-current
    fireEvent.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));
    const activeEmergencyNav = screen.getByRole('link', { name: /Emergency Board/i });
    expect(activeEmergencyNav).toHaveAttribute('aria-current', 'page');

    // Verify hand-written CSS breakpoints and AA variables
    const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf8');
    const layoutCss = fs.readFileSync(path.resolve('src/styles/layout.css'), 'utf8');
    const varsCss = fs.readFileSync(path.resolve('src/styles/variables.css'), 'utf8');
    expect(varsCss).toContain('--color-primary: #c81e1e');
    expect(globalCss).toContain('min-width: 320px');
    expect(globalCss).toContain('min-width: 768px');
    expect(globalCss).toContain('min-width: 1024px');
    expect(layoutCss).toContain('var(--'); // layout consumes CSS custom properties
    expect(globalCss).toContain(':focus-visible');
  });

  it('TC-45: traps Tab/Shift+Tab focus inside AccessibleModal and closes on Escape restoring trigger focus', async () => {
    function ModalHarness() {
      const [open, setOpen] = React.useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <AccessibleModal isOpen={open} onClose={() => setOpen(false)} titleId="modal-hdr">
            <h2 id="modal-hdr">Focus Trap Check</h2>
            <button type="button">First Action</button>
            <button type="button" onClick={() => setOpen(false)}>
              Last Action
            </button>
          </AccessibleModal>
        </div>
      );
    }

    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    const firstBtn = screen.getByRole('button', { name: 'First Action' });
    const lastBtn = screen.getByRole('button', { name: 'Last Action' });

    await waitFor(() => expect(document.activeElement).toBe(firstBtn));

    // Shift+Tab from first button wraps to last button
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(lastBtn);

    // Tab from last button wraps back to first button
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(firstBtn);

    // Escape closes modal and restores focus to trigger
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('TC-49: RequestDetail renders ranked donor list with masked phone until accepted, and App uses lazy routes + useDebounce', async () => {
    const reqId = '55555555-0000-0000-0000-000000000001';
    mockApiGet.mockImplementation((url) => {
      if (url === `/hospital/requests/${reqId}`) {
        return Promise.resolve({
          data: {
            data: {
              id: reqId,
              blood_group: 'O-',
              units_needed: 2,
              units_fulfilled: 1,
              urgency: 'critical',
              status: 'open',
              required_by: new Date(Date.now() + 3600 * 1000).toISOString(),
              created_at: new Date().toISOString()
            }
          }
        });
      }
      if (url === `/hospital/requests/${reqId}/matches`) {
        return Promise.resolve({
          data: {
            data: [
              {
                match_id: 'm1',
                donor_id: 'd1',
                donor_name: 'Zainab Tariq',
                blood_group: 'O-',
                city_name: 'Karachi',
                score: 96,
                response_rate: 100,
                status: 'accepted',
                phone: '0300-1112233',
                phone_masked: false
              },
              {
                match_id: 'm2',
                donor_id: 'd2',
                donor_name: 'Usman Raza',
                blood_group: 'O-',
                city_name: 'Karachi',
                score: 84,
                response_rate: 90,
                status: 'notified',
                phone: '03XX-XXX-**44',
                phone_masked: true
              }
            ]
          }
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={[`/hospital/requests/${reqId}`]}>
        <Routes>
          <Route path="/hospital/requests/:id" element={<RequestDetail />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Zainab Tariq')).toBeInTheDocument();
    expect(screen.getByText('Usman Raza')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('0300-1112233')).toBeInTheDocument();
    expect(screen.getByText('03XX-XXX-**44')).toBeInTheDocument();

    // Verify useDebounce 300ms throttling
    vi.useFakeTimers();
    const { rerender } = render(<DebounceProbe query="" />);
    rerender(<DebounceProbe query="lahore" />);
    expect(screen.getByTestId('debounced-val')).toHaveTextContent('');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('debounced-val')).toHaveTextContent('lahore');
    vi.useRealTimers();

    // Verify App.jsx uses React.lazy route-level splitting
    const appSrc = fs.readFileSync(path.resolve('src/App.jsx'), 'utf8');
    expect(appSrc).toContain('lazy(() => import(');
    expect(appSrc).toContain('<Suspense');
  });
});
