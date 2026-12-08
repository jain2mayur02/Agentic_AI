import { Page } from '@playwright/test';

/**
 * Utility functions for accessibility testing
 */
export class AccessibilityHelper {
  static async getFocusedElementId(page: Page): Promise<string | null> {
    return await page.evaluate(() => document.activeElement?.id || null);
  }

  static async getComputedStyle(page: Page, selector: string, property: string): Promise<string> {
    const locator = page.locator(selector);
    return await locator.evaluate((el, prop) => {
      return window.getComputedStyle(el)[prop as any];
    }, property);
  }

  static async checkSemanticElements(page: Page): Promise<boolean> {
    const hasMain = await page.locator('main').count() > 0;
    const hasH1 = await page.locator('h1').count() > 0;
    const hasButtons = await page.locator('button').count() > 0;
    return hasMain && hasH1 && hasButtons;
  }
}
