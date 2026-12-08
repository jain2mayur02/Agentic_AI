import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';

/**
 * Test Suite: File Type and Size Validation
 * Covers: AC-003, AC-004, AC-005 (FR-002), AC-006, AC-007 (FR-003)
 */

test.describe('FR-002: File Type Validation', () => {

  test.beforeAll(() => {
    FileFixtures.ensureFixturesDir();
    FileFixtures.createValidPdf('valid.pdf');
    FileFixtures.createJpegFile('image.jpg');
    FileFixtures.createTextFile('document.txt', 'This is a text file, not a PDF');
  });

  test('AC-003: system checks file extension matches pdf case-insensitive', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const txtFile = FileFixtures.getFixturePath('document.txt');

    // Act
    await uploadPage.selectFile(txtFile);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Invalid file type. Please select a PDF document.');
  });

  test('AC-004: system verifies MIME type is application/pdf', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const jpegFile = FileFixtures.getFixturePath('image.jpg');

    // Act
    await uploadPage.selectFile(jpegFile);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Invalid file type. Please select a PDF document.');
  });

  test('AC-005: invalid file type displays error message', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const txtFile = FileFixtures.getFixturePath('document.txt');

    // Act
    await uploadPage.selectFile(txtFile);

    // Assert
    await expect(uploadPage.messageArea).toHaveText('Invalid file type. Please select a PDF document.');
    await expect(uploadPage.uploadButton).toBeDisabled();
  });

  test('valid PDF file passes client-side validation', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    // Act
    await uploadPage.selectFile(validPdf);

    // Assert
    await expect(uploadPage.selectedFileName).toContainText('Selected: valid.pdf');
    await expect(uploadPage.uploadButton).toBeEnabled();
  });
});

test.describe('FR-003: File Size Validation', () => {

  test.beforeAll(() => {
    FileFixtures.createLargePdf('large.pdf', 51);
  });

  test('AC-006: system rejects files larger than 50 MB', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const largeFile = FileFixtures.getFixturePath('large.pdf');

    // Act
    await uploadPage.selectFile(largeFile);

    // Assert
    await expect(uploadPage.messageArea).toContainText('File size exceeds 50 MB limit');
  });

  test('AC-007: file exceeding limit shows specific error message', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const largeFile = FileFixtures.getFixturePath('large.pdf');

    // Act
    await uploadPage.selectFile(largeFile);

    // Assert
    await expect(uploadPage.messageArea).toHaveText('File size exceeds 50 MB limit. Please select a smaller file.');
    await expect(uploadPage.uploadButton).toBeDisabled();
  });
});
