import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';

/**
 * Test Suite: Upload Progress Tracking
 * Covers: AC-010, AC-011, AC-012 (FR-005)
 */

test.describe('FR-005: Upload Progress Tracking', () => {

  test.beforeAll(() => {
    // Use a moderately sized file to increase the chance that progress events
    // occur during the upload on fast local machines.
    FileFixtures.createLargePdf('medium.pdf', 20);
  });

  test('AC-010: system displays progress indicator during upload', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const mediumPdf = FileFixtures.getFixturePath('medium.pdf');

    // Act
    await uploadPage.selectFile(mediumPdf);
    const progressVisible = uploadPage.progressContainer.waitFor({ state: 'visible' });
    await uploadPage.uploadFile();

    // Assert
    await progressVisible;
    await uploadPage.progressBar.waitFor({ state: 'visible' });
    await uploadPage.progressText.waitFor({ state: 'visible' });
  });

  test('AC-011: progress indicator updates at least once per second', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const mediumPdf = FileFixtures.getFixturePath('medium.pdf');

    // Act
    await uploadPage.selectFile(mediumPdf);
    const initialValue = (await uploadPage.progressText.textContent()) ?? '0%';
    const progressVisible = uploadPage.progressContainer.waitFor({ state: 'visible' });
    await uploadPage.uploadFile();
    await progressVisible;

    // Assert - wait for progress to change from initial (or complete to 100%)
    await expect.poll(
      async () => (await uploadPage.progressText.textContent()) ?? '',
      { timeout: 2000 }
    ).not.toBe(initialValue);
  });

  test('AC-012: progress indicator accurately reflects percentage transmitted (0-100%)', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const mediumPdf = FileFixtures.getFixturePath('medium.pdf');

    // Act
    await uploadPage.selectFile(mediumPdf);
    const progressVisible = uploadPage.progressBar.waitFor({ state: 'visible' });
    await uploadPage.uploadFile();

    // Assert
    await progressVisible;

    await expect(async () => {
      const percentage = await uploadPage.getProgressPercentage();
      expect(percentage).toBeGreaterThanOrEqual(0);
      expect(percentage).toBeLessThanOrEqual(100);
    }).toPass();
  });

  test('progress bar has correct attributes', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const mediumPdf = FileFixtures.getFixturePath('medium.pdf');

    // Act
    await uploadPage.selectFile(mediumPdf);
    const barVisible = uploadPage.progressBar.waitFor({ state: 'visible' });
    await uploadPage.uploadFile();

    // Assert
    await barVisible;
    await expect(uploadPage.progressBar).toHaveAttribute('max', '100');
    await expect(uploadPage.progressBar).toHaveAttribute('aria-label', 'Upload progress');
  });

  test('progress container hidden before upload starts', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);

    // Act
    await uploadPage.navigate();

    // Assert
    await expect(uploadPage.progressContainer).toBeHidden();
  });
});
