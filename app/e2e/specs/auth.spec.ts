import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('auth journeys', () => {
  test('sign in redirects to protected tabs', async ({ page }) => {
    await signInThroughUi(page);

    await expect(page.getByTestId('home-screen')).toBeVisible();
  });

  test('sign up submits and redirects to sign in', async ({ page }) => {
    await page.goto('/sign-up');

    await expect(page.getByText('Create account')).toBeVisible();

    await page.getByTestId('sign-up-full-name-input').fill('E2E Driver');
    await page.getByTestId('sign-up-email-input').fill('e2e-driver@example.com');
    await page.getByTestId('sign-up-dni-input').fill('30123456');
    await page.getByTestId('sign-up-password-input').fill('password123');

    await page.getByTestId('sign-up-submit-button').click();

    await expect(page.getByText('Welcome back')).toBeVisible();
  });
});
