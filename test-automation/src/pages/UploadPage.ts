import { Page, Locator } from '@playwright/test';

/**
 * Page Object Model for PDF Upload interface
 */
export class UploadPage {
  readonly page: Page;
  readonly selectFileButton: Locator;
  readonly fileInput: Locator;
  readonly uploadButton: Locator;
  readonly retryButton: Locator;
  readonly messageArea: Locator;
  readonly selectedFileName: Locator;
  readonly progressContainer: Locator;
  readonly progressBar: Locator;
  readonly progressText: Locator;
  readonly pageHeading: Locator;

  constructor(page: Page) {
    this.page = page;

    // Semantic locators preferred per rules
    this.selectFileButton = page.getByRole('button', { name: 'Choose File' });
    this.uploadButton = page.getByRole('button', { name: 'Upload', exact: true });
    this.retryButton = page.getByRole('button', { name: 'Retry', exact: true });
    this.pageHeading = page.getByRole('heading', { name: 'PDF Document Upload' });

    // Fallback to test IDs where semantic locators aren't available
    this.fileInput = page.getByTestId('file-input').or(page.locator('#fileInput'));
    this.messageArea = page.getByTestId('message-area').or(page.locator('#messageArea'));
    this.selectedFileName = page.getByTestId('selected-filename').or(page.locator('#selectedFileName'));
    this.progressContainer = page.getByTestId('progress-container').or(page.locator('#progressContainer'));
    this.progressBar = page.getByTestId('progress-bar').or(page.locator('#progressBar'));
    this.progressText = page.getByTestId('progress-text').or(page.locator('#progressText'));
  }

  async navigate(): Promise<void> {
    await this.page.goto('/');
  }

  async selectFile(filePath: string): Promise<void> {
    await this.fileInput.setInputFiles(filePath);
  }

  /**
   * Clicks the visible select button and reports whether the hidden file input
   * received a click (the browser-side trigger for the native file dialog).
   * Avoids waiting on a 'filechooser' event, which is racy in headless runs.
   */
  async clickSelectFileButtonAndCheckInputOpened(): Promise<boolean> {
    await this.page.evaluate(() => {
      const input = document.getElementById('fileInput');
      (window as Window & { __fileInputClicked?: boolean }).__fileInputClicked = false;
      input?.addEventListener('click', () => {
        (window as Window & { __fileInputClicked?: boolean }).__fileInputClicked = true;
      });
    });
    await this.selectFileButton.click();
    return await this.page.evaluate(
      () => (window as Window & { __fileInputClicked?: boolean }).__fileInputClicked === true
    );
  }

  async uploadFile(): Promise<void> {
    await this.uploadButton.click();
  }

  async retryUpload(): Promise<void> {
    await this.retryButton.click();
  }

  async selectAndUploadFile(filePath: string): Promise<void> {
    await this.selectFile(filePath);
    await this.uploadFile();
  }

  async getMessageText(): Promise<string | null> {
    return await this.messageArea.textContent();
  }

  async getProgressPercentage(): Promise<number> {
    const text = await this.progressText.textContent();
    if (!text) return 0;
    return parseInt(text.replace('%', ''));
  }

  async waitForUploadSuccess(timeout: number = 10000): Promise<void> {
    await this.page.waitForFunction(
      () => {
        const message = document.querySelector('#messageArea');
        return message?.textContent?.includes('File uploaded successfully');
      },
      { timeout }
    );
  }

  async waitForErrorMessage(timeout: number = 5000): Promise<void> {
    await this.page.waitForFunction(
      () => {
        const message = document.querySelector('#messageArea');
        return message && message.textContent && message.textContent.trim().length > 0;
      },
      { timeout }
    );
  }
}
