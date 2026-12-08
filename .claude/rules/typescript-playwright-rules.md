---
description: TypeScript + Playwright automation framework engineering standards
paths:
  - "**/*.ts"
  - "**/*.spec.ts"
---

# TypeScript + Playwright Project Rules

## General Principles

- Write maintainable and production-grade automation code.
- Prefer readability over over-engineering.
- Follow SOLID, DRY, and KISS principles.
- Keep test logic separate from page logic.
- Avoid duplicated selectors and utilities.
- Prefer composition over inheritance.

---

# TypeScript Standards

## Type Safety

- Use strict TypeScript typing.
- Avoid `any` unless absolutely necessary.
- Prefer interfaces for DTOs and API contracts.
- Use explicit return types for public methods.

## Preferred

```ts
interface User {
  id: string;
  name: string;
}

async function fetchUser(id: string): Promise<User> {
  // implementation
}
```

## Avoid

```ts
async function fetchUser(id: any): Promise<any> {
}
```

---

# Project Structure

Follow this structure whenever possible:

```text
src/
  pages/
  components/
  fixtures/
  utils/
  api/
  models/
  constants/
  config/

tests/
tsconfig.json
playwright.config.ts
```

## Folder Responsibilities

### `pages/`
- Page Object Models
- Page-level actions and locators

### `components/`
- Reusable UI components

### `fixtures/`
- Custom Playwright fixtures

### `api/`
- API clients and request helpers

### `utils/`
- Shared utilities

### `models/`
- Type definitions and DTOs

---

# Imports

## Rules

- Use absolute imports when configured.
- Group imports:
  1. Playwright/core libraries
  2. Third-party libraries
  3. Internal project imports

## Example

```ts
import { test, expect } from '@playwright/test';

import dotenv from 'dotenv';

import { LoginPage } from '@/pages/LoginPage';
```

- Remove unused imports.
- Avoid circular dependencies.

---

# Playwright Locator Rules

## Preferred Locator Priority

Use Playwright-native locators in this order:

1. `getByRole`
2. `getByLabel`
3. `getByPlaceholder`
4. `getByText`
5. `getByTestId`
6. CSS selectors
7. XPath only as last resort

---

# Preferred Examples

## Good

```ts
page.getByRole('button', { name: 'Submit' });

page.getByLabel('Email');

page.getByTestId('login-button');
```

## Avoid

```ts
page.locator('//div[3]/button');

page.locator('css=.btn-primary:nth-child(4)');
```

---

# Wait Strategy Rules

- Prefer Playwright auto-waiting.
- Use assertions for synchronization.
- Use explicit waits only when necessary.
- Avoid hardcoded waits.

## Forbidden

```ts
await page.waitForTimeout(5000);
```

## Preferred

```ts
await expect(page.getByText('Dashboard')).toBeVisible();
```

---

# Page Object Model Rules

## Responsibilities

Page objects should:
- contain locators
- contain reusable UI actions
- avoid assertions unless component-specific

Tests should:
- contain assertions
- contain business workflows
- remain readable

---

# Page Object Example

```ts
import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', {
      name: 'Login',
    });
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
```

---

# Test Design Rules

## Naming

```ts
test('user can login successfully', async () => {});
```

Use behavior-focused naming.

---

# Test Structure

Follow Arrange-Act-Assert pattern.

## Example

```ts
test('user can create order', async ({ page }) => {
  // Arrange
  const loginPage = new LoginPage(page);

  // Act
  await loginPage.login('admin@test.com', 'password');

  // Assert
  await expect(page.getByText('Welcome')).toBeVisible();
});
```

---

# Fixtures Rules

- Use Playwright fixtures for reusable setup.
- Avoid duplicate login logic.
- Encapsulate API setup in fixtures.

## Example

```ts
import { test as base } from '@playwright/test';

type MyFixtures = {
  apiClient: APIClient;
};

export const test = base.extend<MyFixtures>({
  apiClient: async ({ request }, use) => {
    await use(new APIClient(request));
  },
});
```

---

# API Testing Rules

- Centralize API calls inside client classes.
- Validate response status and payloads.
- Avoid raw API calls directly inside tests.

## Preferred

```ts
const response = await apiClient.createUser(userData);

expect(response.status()).toBe(201);
```

---

# Assertions Rules

- Use web-first assertions.
- Avoid manual polling.
- Prefer meaningful assertions.

## Preferred

```ts
await expect(page.getByRole('heading')).toContainText('Dashboard');
```

---

# Environment Configuration

- Use `.env` files for configuration.
- Never hardcode:
  - credentials
  - tokens
  - URLs
  - secrets

- Use typed config wrappers.

---

# Parallel Execution Rules

- Tests must be independent.
- Avoid shared mutable state.
- Avoid dependency between tests.
- Use isolated test data.

---

# Retry Rules

- Use retries only for flaky external dependencies.
- Do not hide unstable tests with excessive retries.
- Investigate root causes of flaky tests.

---

# Network Handling Rules

- Prefer API mocking for unstable external systems.
- Use route interception responsibly.
- Avoid over-mocking UI behavior.

---

# Error Handling

- Fail fast with meaningful messages.
- Avoid swallowing exceptions.

## Avoid

```ts
try {
  // code
} catch {}
```

## Preferred

```ts
try {
  // code
} catch (error) {
  throw new Error(`Login failed: ${String(error)}`);
}
```

---

# Logging Rules

- Use structured logging utilities.
- Add contextual logs for debugging.
- Avoid excessive console logs.

---

# Playwright Config Rules

- Use separate projects for browsers.
- Keep timeouts reasonable.
- Enable trace on failure.
- Enable screenshots/videos on failure only.

## Preferred

```ts
use: {
  trace: 'on-first-retry',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
}
```

---
# tsconfig.json example

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "types": ["node", "@playwright/test"]
  },
  "include": [
    "tests/**/*",
    "playwright.config.ts"
  ]
}
```

---

# Performance Rules

- Avoid repeated authentication flows.
- Reuse authenticated storage state where appropriate.
- Avoid unnecessary navigation.
- Prefer API setup over UI setup when possible.

---

# Code Style Rules

- Use ESLint + Prettier.
- Prefer const over let.
- Prefer async/await over promise chaining.
- Keep methods small and focused.
- Maximum preferred method size: 50 lines.

---

# Forbidden Patterns

- Hardcoded waits
- Brittle XPath selectors
- Shared test dependencies
- Business logic inside page objects
- Assertions inside utility methods
- Global mutable state
- Duplicate selectors
- Copy-paste test logic

---

# AI-Assisted Automation Rules

When generating automation using AI:

- Prefer resilient Playwright locators.
- Avoid generated XPath selectors.
- Validate generated tests before committing.
- Refactor duplicated AI-generated code.
- Keep generated code human-readable.

---

# Final Output Expectations

Generated automation code should be:
- stable
- readable
- typed
- reusable
- scalable
- parallel-safe
- production-ready