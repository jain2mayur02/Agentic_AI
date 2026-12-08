import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';

/**
 * Test Suite: File Selection Interface
 * Covers: AC-001, AC-002 (FR-001)
 */

test.describe('FR-001: File Selection Interface', () => {

  test('AC-001: interface displays clearly labeled Choose File button', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);

    // Act
    await uploadPage.navigate();

    // Assert
    await expect(uploadPage.selectFileButton).toBeVisible();
    await expect(uploadPage.selectFileButton).toHaveText('Choose File');
    await expect(uploadPage.selectFileButton).toBeEnabled();
  });

  test('AC-002: clicking button triggers file input dialog', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Act
    const fileInputOpened = await uploadPage.clickSelectFileButtonAndCheckInputOpened();

    // Assert
    expect(fileInputOpened).toBe(true);
  });

  test('file input has correct attributes', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    await expect(uploadPage.fileInput).toHaveAttribute('type', 'file');
    await expect(uploadPage.fileInput).toHaveAttribute('accept', '.pdf,application/pdf');
    await expect(uploadPage.fileInput).toHaveAttribute('aria-label', 'Select PDF file');
  });

  test('upload button is visible on the same page', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);

    // Act
    await uploadPage.navigate();

    // Assert
    await expect(uploadPage.uploadButton).toBeVisible();
    await expect(uploadPage.uploadButton).toBeEnabled();
  });
});
