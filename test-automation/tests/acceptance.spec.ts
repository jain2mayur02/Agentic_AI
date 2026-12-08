import { test, expect, Page } from '@playwright/test';

const VALID_PDF = {
  name: 'document.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n%%EOF'),
};

async function navigate(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'PDF Document Upload' })).toBeVisible();
}

test.describe('EPMCDMETST-77260 acceptance criteria', () => {
  test('AC-001 — Choose File opens the file input', async ({ page }) => {
    await navigate(page);
    const fileInput = page.locator('#fileInput');
    await expect(page.getByRole('button', { name: 'Choose File' })).toBeVisible();
    await expect(fileInput).toHaveAttribute('type', 'file');
  });

  test('AC-002 — replacing a selection keeps exactly one file', async ({ page }) => {
    await navigate(page);
    const input = page.locator('#fileInput');
    await input.setInputFiles(VALID_PDF);
    await input.setInputFiles({ ...VALID_PDF, name: 'replacement.pdf' });
    await expect(page.locator('#selectedFileName')).toContainText('replacement.pdf');
  });

  test('AC-003 — invalid PDF type is rejected without a request', async ({ page }) => {
    await navigate(page);
    let uploadRequests = 0;
    page.on('request', request => {
      if (request.url().endsWith('/upload') && request.method() === 'POST') uploadRequests++;
    });
    await page.locator('#fileInput').setInputFiles({
      name: 'fake.pdf',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('not a pdf'),
    });
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toHaveText('Only PDF files are allowed');
    expect(uploadRequests).toBe(0);
  });

  test('AC-004 — PDF over 50 MB is rejected without a request', async ({ page }) => {
    await navigate(page);
    let uploadRequests = 0;
    page.on('request', request => {
      if (request.url().endsWith('/upload') && request.method() === 'POST') uploadRequests++;
    });
    await page.evaluate(() => {
      const bytes = new Uint8Array(50 * 1024 * 1024 + 1);
      const file = new File([bytes], 'large.pdf', { type: 'application/pdf' });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const input = document.querySelector<HTMLInputElement>('#fileInput');
      if (input) {
        input.files = transfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toContainText('50 MB');
    expect(uploadRequests).toBe(0);
  });

  test('AC-005 — valid PDF is transmitted', async ({ page }) => {
    await navigate(page);
    const uploadRequest = page.waitForRequest(request =>
      request.url().endsWith('/upload') && request.method() === 'POST');
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    const request = await uploadRequest;
    expect(request.headers()['content-type']).toContain('multipart/form-data');
  });

  test('AC-006 — successful upload shows success message', async ({ page }) => {
    await navigate(page);
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toContainText('File uploaded successfully');
  });

  test('AC-007 — success includes filename and IST timestamp', async ({ page }) => {
    await navigate(page);
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toContainText('document.pdf');
    await expect(page.locator('#messageArea')).toContainText(/IST/);
  });

  test('AC-008 — progress indicator shows percentage', async ({ page }) => {
    await navigate(page);
    await page.route('**/upload', async route => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"received"}' });
    });
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#progressText')).toContainText(/%/);
  });

  test('AC-009 — network failure shows Retry', async ({ page }) => {
    await navigate(page);
    await page.route('**/upload', route => route.abort('failed'));
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
  });

  test('AC-010 — retry reuses the same file and remains available after repeated failure', async ({ page }) => {
    await navigate(page);
    let attempts = 0;
    await page.route('**/upload', route => {
      attempts++;
      if (attempts <= 2) return route.abort('failed');
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"received"}' });
    });
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.locator('#messageArea')).toContainText('File uploaded successfully');
    expect(attempts).toBe(3);
  });

  test('AC-011 — progress reaches 100% on completion', async ({ page }) => {
    await navigate(page);
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#progressText')).toHaveText('100%', { timeout: 5000 });
    await expect(page.locator('#messageArea')).toContainText('File uploaded successfully');
  });

  test('AC-012 — the complete flow stays on one page', async ({ page }) => {
    await navigate(page);
    const url = page.url();
    await page.locator('#fileInput').setInputFiles(VALID_PDF);
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toContainText('File uploaded successfully');
    expect(page.url()).toBe(url);
  });

  test('AC-013 — upload with no file selected shows an error and sends no request', async ({ page }) => {
    await navigate(page);
    let uploadRequests = 0;
    page.on('request', request => {
      if (request.url().endsWith('/upload') && request.method() === 'POST') uploadRequests++;
    });
    await page.getByRole('button', { name: 'Upload', exact: true }).click();
    await expect(page.locator('#messageArea')).toHaveText('No file selected');
    expect(uploadRequests).toBe(0);
  });
});
