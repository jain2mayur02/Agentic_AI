import { test, expect, request } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';
import { TEST_CONFIG } from '@/config/test.config';

/**
 * Test Suite: Non-Functional Requirements - Security
 * Covers: AC-028, AC-029, AC-030 (NFR-003)
 */

test.describe('NFR-003: Security Validation', () => {

  test.beforeAll(() => {
    FileFixtures.createValidPdf('valid.pdf');
    FileFixtures.createTextFile('test.txt', 'Test content');
    FileFixtures.createJpegFile('image.jpg');
    FileFixtures.createNonPdfFile('malicious.pdf', Buffer.from([0x4D, 0x5A]));
  });

  test('AC-028: system validates file extensions (client-side)', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const txtFile = FileFixtures.getFixturePath('test.txt');

    // Act
    await uploadPage.selectFile(txtFile);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Invalid file type');
    await expect(uploadPage.uploadButton).toBeDisabled();
  });

  test('AC-029: system validates MIME types (client-side)', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const jpegFile = FileFixtures.getFixturePath('image.jpg');

    // Act
    await uploadPage.selectFile(jpegFile);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Invalid file type');
  });

  test('AC-029: backend validates MIME types (server-side)', async () => {
    // Arrange
    const context = await request.newContext();
    const textContent = Buffer.from('This is plain text, not a PDF');

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {
        file: {
          name: 'fake.pdf',
          mimeType: 'text/plain',
          buffer: textContent
        }
      }
    });

    // Assert
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  test('AC-030: virus/malware scanning is out of scope', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const maliciousPdf = FileFixtures.getFixturePath('malicious.pdf');

    // Act
    await uploadPage.selectAndUploadFile(maliciousPdf);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
  });

  test('backend prevents path traversal in filenames', async () => {
    // Arrange
    const context = await request.newContext();
    const pdfContent = Buffer.from('%PDF-1.4\n%%EOF');

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {
        file: {
          name: '../../../etc/passwd.pdf',
          mimeType: 'application/pdf',
          buffer: pdfContent
        }
      }
    });

    // Assert
    if (response.status() === 200) {
      const body = await response.json();
      expect(body.filename).not.toContain('..');
      expect(body.filename).not.toContain('/');
      expect(body.filename).not.toContain('\\');
    }
  });

  test('backend handles empty filename attacks', async () => {
    // Arrange
    const context = await request.newContext();

    const boundary = `----playwright-boundary-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const payload = Buffer.from(
      [
        `--${boundary}\r\n`,
        'Content-Disposition: form-data; name="file"; filename=""\r\n',
        'Content-Type: application/pdf\r\n',
        '\r\n',
        '%PDF-1.4\n%%EOF',
        '\r\n',
        `--${boundary}--\r\n`,
      ].join(''),
      'utf-8'
    );

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      data: payload,
    });

    // Assert
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBeTruthy();

    await context.dispose();
  });

  test('backend limits file size to prevent DoS', async () => {
    // Arrange
    const context = await request.newContext();
    const largeBuffer = Buffer.alloc(TEST_CONFIG.FILE_LIMITS.MAX_SIZE_BYTES + 1024 * 1024);
    largeBuffer.write('%PDF-1.4\n', 0);

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {
        file: {
          name: 'large.pdf',
          mimeType: 'application/pdf',
          buffer: largeBuffer
        }
      },
      timeout: TEST_CONFIG.TIMEOUT.DEFAULT
    });

    // Assert
    expect([400, 413]).toContain(response.status());
  });

  test('backend returns safe error messages (no stack traces)', async () => {
    // Arrange
    const context = await request.newContext();

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`);
    const body = await response.json();

    // Assert
    expect(body.error).toBeTruthy();
    expect(body.error.toLowerCase()).not.toContain('traceback');
    expect(body.error.toLowerCase()).not.toContain('exception');
    expect(JSON.stringify(body)).not.toContain('File "');
  });

  test('CORS headers are present for cross-origin requests', async () => {
    // Arrange
    const context = await request.newContext();

    // Act
    const response = await context.get(TEST_CONFIG.BASE_URL, {
      headers: {
        'Origin': 'http://example.com'
      }
    });

    // Assert
    const headers = response.headers();
    expect(headers['access-control-allow-origin']).toBeTruthy();
  });
});
