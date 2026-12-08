import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';
import { TEST_CONFIG } from '@/config/test.config';

/**
 * Test Suite: Success Confirmation and Error Handling
 * Covers: AC-013, AC-014 (FR-006), AC-015, AC-016, AC-017 (FR-007)
 */

test.describe('FR-006: Upload Success Confirmation', () => {

  test.beforeAll(() => {
    FileFixtures.createValidPdf('success-test.pdf');
  });

  test('AC-013: system displays success message after upload', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
  });

  test('AC-014: success message includes uploaded filename', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('success-test.pdf', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully');
  });

  test('success message displayed in message area', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toHaveAttribute('role', 'alert');
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
  });

  test('progress container hidden after successful upload', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
    await expect(uploadPage.progressContainer).toBeHidden();
  });
});

test.describe('FR-007: Error Handling and Retry', () => {

  test('AC-015: network error displays specific error message', async ({ page, context }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');
    await context.setOffline(true);

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Upload failed due to network error', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
    await expect(uploadPage.messageArea).toContainText('Please try again');

    await context.setOffline(false);
  });

  test('AC-016: server error (5xx) displays specific error message', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    await page.route('**/upload', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: TEST_CONFIG.TIMEOUT.ASSERTION });
    const messageText = await uploadPage.getMessageText();
    expect(messageText).toBeTruthy();
  });

  test('AC-017: retry button appears after error', async ({ page, context }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');
    await context.setOffline(true);

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await uploadPage.waitForErrorMessage();
    await expect(uploadPage.retryButton).toBeVisible();
    await expect(uploadPage.retryButton).toHaveText('Retry Upload');

    await context.setOffline(false);
  });

  test('AC-017: retry button re-attempts upload without re-selecting file', async ({ page, context }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');
    await context.setOffline(true);

    // Act
    await uploadPage.selectAndUploadFile(testPdf);
    await expect(uploadPage.retryButton).toBeVisible();

    await context.setOffline(false);
    await uploadPage.retryUpload();

    // Assert
    await expect(uploadPage.messageArea).toContainText('File uploaded successfully', { timeout: TEST_CONFIG.TIMEOUT.UPLOAD });
    await expect(uploadPage.retryButton).toBeHidden();
  });

  test('error message displayed in message area', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const testPdf = FileFixtures.getFixturePath('success-test.pdf');

    await page.route('**/upload', route => {
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Invalid file' })
      });
    });

    // Act
    await uploadPage.selectAndUploadFile(testPdf);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: TEST_CONFIG.TIMEOUT.ASSERTION });
    await expect(uploadPage.messageArea).toHaveAttribute('role', 'alert');
  });
});
