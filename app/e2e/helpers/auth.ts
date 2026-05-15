import { expect, type Page } from '@playwright/test';

export async function signInThroughUi(page: Page): Promise<void> {
  await page.goto('/');

  await expect(page.getByText('Welcome back')).toBeVisible();

  await page.getByTestId('sign-in-email-input').fill('e2e@example.com');
  await page.getByTestId('sign-in-password-input').fill('password123');
  await page.getByTestId('sign-in-submit-button').click();

  await expect(page.getByTestId('home-screen-title')).toBeVisible();
}
