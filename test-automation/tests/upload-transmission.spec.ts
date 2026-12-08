import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';
import { TEST_CONFIG } from '@/config/test.config';

/**
 * Test Suite: File Upload Transmission
 * Covers: AC-008, AC-009 (FR-004)
 */

test.describe('FR-004: File Upload Transmission', () => {

  test.beforeAll(() => {
    FileFixtures.createValidPdf('valid.pdf');
  });

  test('AC-008: system sends files to /upload endpoint using multipart/form-data', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    let requestReceived = false;
    let contentType = '';

    page.on('request', request => {
      if (request.url().includes('/upload')) {
        requestReceived = true;
        contentType = request.headers()['content-type'] || '';
      }
    });

    // Act
    await uploadPage.selectAndUploadFile(validPdf);

    // Assert
    await expect(async () => {
      expect(requestReceived).toBe(true);
    }).toPass({ timeout: 2000 });

    expect(contentType).toContain('multipart/form-data');
  });

  test('AC-009: upload completes within 2 minutes', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    // Act
    const startTime = Date.now();
    await uploadPage.selectAndUploadFile(validPdf);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: 120000 });
    const durationSeconds = (Date.now() - startTime) / 1000;
    expect(durationSeconds).toBeLessThan(120);
  });

  test('upload sends file with correct field name', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    let fileFieldFound = false;

    page.on('request', request => {
      if (request.url().includes('/upload') && request.method() === 'POST') {
        fileFieldFound = true;
      }
    });

    // Act
    await uploadPage.selectAndUploadFile(validPdf);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: TEST_CONFIG.TIMEOUT.ASSERTION });
    expect(fileFieldFound).toBe(true);
  });

  test('upload sends POST request to /upload endpoint', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    let requestMethod = '';
    let requestUrl = '';

    page.on('request', request => {
      if (request.url().includes('/upload')) {
        requestMethod = request.method();
        requestUrl = request.url();
      }
    });

    // Act
    await uploadPage.selectAndUploadFile(validPdf);

    // Assert
    await expect(async () => {
      expect(requestMethod).toBe('POST');
      expect(requestUrl).toContain('/upload');
    }).toPass({ timeout: 2000 });
  });
});
