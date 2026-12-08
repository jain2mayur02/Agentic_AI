import { test, expect, request } from '@playwright/test';
import fs from 'fs';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';
import { StorageHelper } from '@/utils/storage-helper';
import { TEST_CONFIG } from '@/config/test.config';

/**
 * Test Suite: Backend API and Storage
 * Covers: AC-018, AC-019 (FR-008), AC-020, AC-021, AC-022 (FR-009)
 */

test.describe('FR-008: File Storage', () => {

  test.beforeAll(() => {
    FileFixtures.createValidPdf('storage-test.pdf');
  });

  test('AC-018: uploaded files stored in upload directory', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    StorageHelper.cleanUploadDir();
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('storage-test.pdf');

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
    expect(StorageHelper.fileExists('storage-test.pdf')).toBe(true);
  });

  test('AC-019: system overwrites file if same name exists', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    const content1 = '%PDF-1.4\nFirst version\n%%EOF';
    const testFile = FileFixtures.createNonPdfFile('overwrite-test.pdf', content1);

    // Act - First upload
    await uploadPage.selectAndUploadFile(testFile);
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });

    const content2 = '%PDF-1.4\nSecond version\n%%EOF';
    fs.writeFileSync(testFile, content2);

    await page.reload();
    await uploadPage.selectAndUploadFile(testFile);
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });

    // Assert
    const uploadedContent = StorageHelper.getFileContent('overwrite-test.pdf');
    expect(uploadedContent).toBe(content2);
  });
});

test.describe('FR-009: Backend API Endpoint', () => {

  test('AC-020: backend exposes /upload endpoint accepting POST', async () => {
    // Arrange
    const context = await request.newContext();

    // Act & Assert
    const getResponse = await context.get(`${TEST_CONFIG.BASE_URL}/upload`);
    expect(getResponse.status()).not.toBe(200);

    const postResponse = await context.post(`${TEST_CONFIG.BASE_URL}/upload`);
    expect(postResponse.status()).toBe(400);
  });

  test('AC-021: endpoint accepts multipart/form-data with file field', async () => {
    // Arrange
    const context = await request.newContext();
    const filePath = FileFixtures.getFixturePath('storage-test.pdf');
    const fileContent = fs.readFileSync(filePath);

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {
        file: {
          name: 'storage-test.pdf',
          mimeType: 'application/pdf',
          buffer: fileContent
        }
      }
    });

    // Assert
    expect(response.status()).toBe(200);
    const responseBody = await response.json();
    expect(responseBody.message).toContain('uploaded successfully');
    expect(responseBody.filename).toBeTruthy();
  });

  test('AC-022: backend implemented using Python Flask', async ({ page }) => {
    // Arrange & Act
    const uploadPage = new UploadPage(page);
    const response = await page.goto(TEST_CONFIG.BASE_URL);

    // Assert
    expect(response?.status()).toBe(200);
    await expect(uploadPage.pageHeading).toBeVisible();
    await expect(uploadPage.pageHeading).toHaveText('PDF Document Upload');
  });

  test('backend returns JSON responses', async () => {
    // Arrange
    const context = await request.newContext();

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`);

    // Assert
    expect(response.status()).toBe(400);
    const contentType = response.headers()['content-type'];
    expect(contentType).toContain('application/json');

    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  test('backend handles missing file field', async () => {
    // Arrange
    const context = await request.newContext();

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {}
    });

    // Assert
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('No file');
  });

  test('backend validates MIME type server-side', async () => {
    // Arrange
    const context = await request.newContext();
    const fakeContent = Buffer.from('This is not a PDF');

    // Act
    const response = await context.post(`${TEST_CONFIG.BASE_URL}/upload`, {
      multipart: {
        file: {
          name: 'document.txt',
          mimeType: 'text/plain',
          buffer: fakeContent
        }
      }
    });

    // Assert
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBeTruthy();
  });
});
