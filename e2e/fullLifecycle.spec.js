import { test, expect } from '@playwright/test';

test.describe('DonorNexa Full Clinical Lifecycle E2E (TC-50)', () => {
  test('TC-50: donor registers -> hospital verified by admin -> critical request -> donor accepts -> donation completed -> admin dashboard & audit log', async ({
    page
  }) => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const donorEmail = `e2e.donor.${uniqueSuffix}@example.com`;
    const donorCnic = `42101-${uniqueSuffix}1-1`;
    const donorPhone = `0301-${uniqueSuffix}9`;
    const hospitalEmail = `e2e.hosp.${uniqueSuffix}@example.com`;
    const hospitalName = `E2E Trauma Center ${uniqueSuffix}`;
    const hospitalLicence = `SHCC-E2E-${uniqueSuffix}`;
    const password = 'Password@123';

    // 1. Donor registers via UI (/register-donor)
    await page.goto('/register-donor');
    await page.locator('#name').fill('Ayesha Siddiqui E2E');
    await page.locator('#email').fill(donorEmail);
    await page.locator('#cnic').fill(donorCnic);
    await page.locator('#phone').fill(donorPhone);
    await page.locator('#blood_group').selectOption('AB-');
    await page.locator('#dob').fill('1998-06-15');
    await page.locator('#weight_kg').fill('62');
    await page.locator('#city_id').selectOption('1'); // Karachi
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Register as Blood Donor/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Donor registration successful/i)).toBeVisible();

    // 2. Hospital registers via UI (/register-hospital) with valid PDF magic bytes
    await page.goto('/register-hospital');
    await page.locator('#hospital_name').fill(hospitalName);
    await page.locator('#licence_no').fill(hospitalLicence);
    await page.locator('#city_id').selectOption('1'); // Karachi
    await page.locator('#name').fill('Dr. Kamran E2E');
    await page.locator('#email').fill(hospitalEmail);
    await page.locator('#password').fill(password);
    await page.locator('#licence_file').setInputFiles({
      name: 'hospital-licence.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF')
    });
    await page.getByRole('button', { name: /Submit Hospital Registration/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Hospital registration submitted/i)).toBeVisible();

    // 3. Admin logs in and verifies the newly registered hospital
    await page.locator('#email').fill('admin@donornexa.pk');
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign In to Portal/i }).click();
    await expect(page.getByRole('link', { name: /Admin Panel/i })).toBeVisible();

    await page.goto('/admin/hospitals');
    await page.getByLabel(/Search hospitals/i).fill(hospitalName);
    await expect(page.getByText(hospitalName)).toBeVisible();
    await page.getByRole('button', { name: /Review \/ Verify/i }).first().click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Approve & Verify/i }).click();
    await expect(page.getByText(/has been verified/i)).toBeVisible();

    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page.getByRole('link', { name: /Login/i })).toBeVisible();

    // 4. Verified hospital logs in and creates a Critical AB- blood request
    await page.goto('/login');
    await page.locator('#email').fill(hospitalEmail);
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign In to Portal/i }).click();
    await expect(page.getByRole('button', { name: /Logout/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /New Request/i })).toBeVisible();

    await page.goto('/hospital/requests/new');
    await page.locator('#bloodGroupSelect').selectOption('AB-');
    await page.locator('#unitsNeededInput').fill('1');
    await page.locator('input[name="urgency"][value="critical"]').check();
    await page.locator('#wardNotesInput').fill('E2E Trauma Bay 1');
    await page.getByRole('button', { name: /Broadcast Request/i }).click();

    await expect(page).toHaveURL(/\/hospital\/requests\/[0-9a-f-]+/i);
    const requestUrl = page.url();

    // Verify new AB- donor matched and phone is masked before acceptance
    await expect(page.getByText('Ayesha Siddiqui E2E')).toBeVisible();
    await expect(page.getByText(/03XX-XXX-\*\*\d{2}/).first()).toBeVisible();

    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page.getByRole('link', { name: /Login/i })).toBeVisible();

    // 5. Donor logs in, opens /donor/matches, and accepts the Critical request
    await page.goto('/login');
    await page.locator('#email').fill(donorEmail);
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign In to Portal/i }).click();
    await expect(page.getByRole('link', { name: /Matches/i })).toBeVisible();

    await page.goto('/donor/matches');
    await expect(page.getByText(hospitalName)).toBeVisible();
    await page.getByRole('button', { name: /Accept Emergency Call/i }).first().click();
    await expect(page.getByText(/Match Accepted/i)).toBeVisible();

    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page.getByRole('link', { name: /Login/i })).toBeVisible();

    // 6. Hospital returns to Request Detail, verifies unmasked phone, and records donation
    await page.goto('/login');
    await page.locator('#email').fill(hospitalEmail);
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign In to Portal/i }).click();
    await expect(page.getByRole('button', { name: /Logout/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Inventory/i })).toBeVisible();

    await page.goto(requestUrl);
    await expect(page.getByText(donorPhone)).toBeVisible();
    await page.getByRole('button', { name: /Verify Donation/i }).first().click();

    const donationModal = page.getByRole('dialog');
    await expect(donationModal).toBeVisible();
    await donationModal.getByRole('button', { name: /Confirm & Record Donation/i }).click();

    await expect(page.getByText(/Donation verified!/i)).toBeVisible();
    await expect(page.getByText(/Completed/i)).toBeVisible();

    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page.getByRole('link', { name: /Login/i })).toBeVisible();

    // 7. Admin logs in, checks Analytics Dashboard and Audit Logs for the full event trail
    await page.goto('/login');
    await page.locator('#email').fill('admin@donornexa.pk');
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign In to Portal/i }).click();
    await expect(page.getByRole('link', { name: /Admin Panel/i })).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByText(/Verified Hospitals/i)).toBeVisible();
    await expect(page.getByText(/Units Donated/i)).toBeVisible();

    await page.goto('/admin/audit-logs');
    const auditTable = page.locator('table.admin-table');
    await expect(auditTable.getByText('RECORD_DONATION').first()).toBeVisible();

    const actionFilter = page.locator('#audit-action-filter');
    await actionFilter.fill('ACCEPT_MATCH');
    await expect(auditTable.getByText('ACCEPT_MATCH').first()).toBeVisible();

    await actionFilter.fill('CREATE_BLOOD_REQUEST');
    await expect(auditTable.getByText('CREATE_BLOOD_REQUEST').first()).toBeVisible();

    await actionFilter.fill('VERIFY_HOSPITAL');
    await expect(auditTable.getByText('VERIFY_HOSPITAL').first()).toBeVisible();
  });
});
