import { test, expect } from '@playwright/test';

import { UploadPage } from '@/pages/UploadPage';
import { FileFixtures } from '@/utils/file-fixtures';
import { AccessibilityHelper } from '@/utils/accessibility-helper';
import { TEST_CONFIG } from '@/config/test.config';

/**
 * Test Suite: Non-Functional Requirements - Accessibility and UI
 * Covers: AC-023, AC-024 (NFR-001), AC-025, AC-026, AC-027 (NFR-002),
 *         AC-031, AC-032 (NFR-004), AC-033 (NFR-005), AC-034 (NFR-006)
 */

test.describe('NFR-001: Upload Timeout', () => {

  test.beforeAll(() => {
    FileFixtures.createValidPdf('valid.pdf');
  });

  test('AC-023: upload requests timeout after 2 minutes', async ({ page }) => {
    // Arrange
    await page.addInitScript(() => {
      (window as any).__lastXhrTimeout = null;
      const originalSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function (...args: any[]) {
        (window as any).__lastXhrTimeout = this.timeout;
        return originalSend.apply(this, args as any);
      };
    });

    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    // Act
    await uploadPage.selectFile(validPdf);
    await uploadPage.uploadFile();

    // Assert
    await expect
      .poll(async () => await page.evaluate(() => (window as any).__lastXhrTimeout), {
        timeout: TEST_CONFIG.TIMEOUT.ASSERTION,
      })
      .toBe(120000);
  });

  test('AC-024: timeout displays error and allows retry', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const validPdf = FileFixtures.getFixturePath('valid.pdf');

    await page.route('**/upload', route => route.abort('timedout'));

    // Act
    await uploadPage.selectAndUploadFile(validPdf);

    // Assert
    await expect(uploadPage.messageArea).toContainText('Upload failed', { timeout: TEST_CONFIG.TIMEOUT.ASSERTION });
    await expect(uploadPage.retryButton).toBeVisible();
  });
});

test.describe('NFR-002: Web Accessibility', () => {

  test('AC-025: interface uses semantic HTML elements', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    await expect(page.locator('main')).toBeVisible();
    await expect(uploadPage.pageHeading).toBeVisible();
    await expect(uploadPage.pageHeading).toHaveText('PDF Document Upload');

    const buttonCount = await page.locator('button').count();
    expect(buttonCount).toBeGreaterThanOrEqual(3);
  });

  test('AC-026: all interactive elements are keyboard-navigable', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Enable the Upload button before validating tab order.
    FileFixtures.createValidPdf('keyboard.pdf');
    const keyboardPdf = FileFixtures.getFixturePath('keyboard.pdf');
    await uploadPage.selectFile(keyboardPdf);
    await expect(uploadPage.uploadButton).toBeEnabled();

    // Act & Assert
    await page.keyboard.press('Tab');
    let focused = await AccessibilityHelper.getFocusedElementId(page);
    expect(focused).toBe('selectFileBtn');

    await page.keyboard.press('Tab');
    focused = await AccessibilityHelper.getFocusedElementId(page);
    expect(focused).toBe('uploadBtn');

    await page.evaluate(() => {
      const fileInput = document.getElementById('fileInput') as HTMLInputElement | null;
      (window as any).__fileInputClicked = false;
      fileInput?.addEventListener('click', () => {
        (window as any).__fileInputClicked = true;
      });
    });

    await uploadPage.selectFileButton.focus();
    await page.keyboard.press('Enter');

    const wasClicked = await page.evaluate(() => (window as any).__fileInputClicked);
    expect(wasClicked).toBe(true);
  });

  test('AC-027: interface targets WCAG 2.1 Level AA compliance', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert ARIA attributes
    await expect(uploadPage.fileInput).toHaveAttribute('aria-label');
    await expect(uploadPage.messageArea).toHaveAttribute('role', 'alert');
    await expect(uploadPage.messageArea).toHaveAttribute('aria-live', 'assertive');
    await expect(uploadPage.selectedFileName).toHaveAttribute('role', 'status');
    await expect(uploadPage.selectedFileName).toHaveAttribute('aria-live', 'polite');
    await expect(uploadPage.progressBar).toHaveAttribute('aria-label');

    const html = await page.content();
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('lang="en"');
  });

  test('buttons have visible focus indicators', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Act
    await uploadPage.selectFileButton.focus();

    // Assert
    await expect(uploadPage.selectFileButton).toBeFocused();

    const outlineWidth = await AccessibilityHelper.getComputedStyle(page, '#selectFileBtn', 'outlineWidth');
    expect(outlineWidth).not.toBe('0px');
  });
});

test.describe('NFR-004: UI Simplicity', () => {

  test('AC-031: interface is a single standalone web page', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    const linkCount = await page.locator('a').count();
    expect(linkCount).toBe(0);

    await expect(uploadPage.selectFileButton).toBeVisible();
    await expect(uploadPage.uploadButton).toBeVisible();
    // Empty message area is intentionally hidden via CSS ('.message-area:empty').
    await expect(uploadPage.messageArea).toBeHidden();
  });

  test('AC-032: drag-and-drop is out of scope', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    const content = await page.content();
    expect(content.toLowerCase()).not.toContain('drag');
    expect(content.toLowerCase()).not.toContain('drop');

    const isMultiple = await uploadPage.fileInput.evaluate(el => (el as HTMLInputElement).multiple);
    expect(isMultiple).toBe(false);
  });

  test('UI contains only essential elements', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    const buttons = await page.locator('button').count();
    expect(buttons).toBe(3);

    const inputs = await page.locator('input').count();
    expect(inputs).toBe(1);
  });
});

test.describe('NFR-005: Performance', () => {

  test('AC-033: UI interactions respond within 200ms', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    await page.evaluate(() => {
      const fileInput = document.getElementById('fileInput') as HTMLInputElement | null;
      (window as any).__fileInputClicked = false;
      fileInput?.addEventListener('click', () => {
        (window as any).__fileInputClicked = true;
      });
    });

    // Act
    const startTime = Date.now();
    await uploadPage.selectFileButton.click();
    const wasClicked = await page.evaluate(() => (window as any).__fileInputClicked);
    const elapsed = Date.now() - startTime;

    // Assert
    expect(wasClicked).toBe(true);
    expect(elapsed).toBeLessThan(200);
  });

  test('validation feedback appears within 200ms', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();
    const txtFile = FileFixtures.createTextFile('document.txt', 'This is a text file, not a PDF');

    // Act
    const startTime = Date.now();
    await uploadPage.selectFile(txtFile);

    // Assert
    await expect(uploadPage.messageArea).not.toBeEmpty({ timeout: 500 });
    const elapsed = Date.now() - startTime;
    expect(elapsed).toBeLessThan(200);
  });

  test('page loads quickly', async ({ page }) => {
    // Arrange & Act
    const uploadPage = new UploadPage(page);
    const startTime = Date.now();
    await uploadPage.navigate();
    const elapsed = Date.now() - startTime;

    // Assert
    expect(elapsed).toBeLessThan(2000);
  });
});

test.describe('NFR-006: Browser Compatibility', () => {

  test('AC-034: application works in modern browsers', async ({ page, browserName }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Assert
    await expect(uploadPage.selectFileButton).toBeVisible();
    await expect(uploadPage.uploadButton).toBeVisible();

    await page.evaluate(() => {
      const fileInput = document.getElementById('fileInput') as HTMLInputElement | null;
      (window as any).__fileInputClicked = false;
      fileInput?.addEventListener('click', () => {
        (window as any).__fileInputClicked = true;
      });
    });

    await uploadPage.selectFileButton.click();
    const wasClicked = await page.evaluate(() => (window as any).__fileInputClicked);
    expect(wasClicked).toBe(true);

    console.log(`Test passed in browser: ${browserName}`);
  });

  test('JavaScript is enabled and functional', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    await page.evaluate(() => {
      const fileInput = document.getElementById('fileInput') as HTMLInputElement | null;
      (window as any).__fileInputClicked = false;
      fileInput?.addEventListener('click', () => {
        (window as any).__fileInputClicked = true;
      });
    });

    // Act
    await uploadPage.selectFileButton.click();

    // Assert
    const wasClicked = await page.evaluate(() => (window as any).__fileInputClicked);
    expect(wasClicked).toBe(true);
  });

  test('CSS styles are applied', async ({ page }) => {
    // Arrange
    const uploadPage = new UploadPage(page);
    await uploadPage.navigate();

    // Act & Assert
    const backgroundColor = await AccessibilityHelper.getComputedStyle(page, '#selectFileBtn', 'backgroundColor');
    expect(backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });
});
