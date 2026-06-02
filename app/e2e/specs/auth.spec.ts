import { expect, test } from '@playwright/test';

import { apiUrl } from '../helpers/api';
import { qaPersonas } from '../helpers/personas';
import { signInThroughUi, signOutThroughUi } from '../helpers/auth';

test.describe('auth journeys', () => {
  test('signs in and signs out with a seeded demo persona', async ({ page }) => {
    await signInThroughUi(page, 'passenger');
    await expect(page.getByText(qaPersonas.passenger.displayName)).toBeVisible();
    await expect(await page.request.get(apiUrl('/users/me'))).toBeOK();

    await signOutThroughUi(page);
    const signedOutResponse = await page.request.get(apiUrl('/users/me'));
    expect(signedOutResponse.status()).toBe(401);
  });

  test('rejects invalid demo credentials', async ({ page }) => {
    await page.goto('/sign-in-email');
    await page.getByTestId('sign-in-email-input').fill(qaPersonas.passenger.email);
    await page.getByTestId('sign-in-email-continue-button').click();
    await page.getByTestId('sign-in-password-input').fill('WrongPassword2026!');
    await page.getByTestId('sign-in-submit-button').click();

    await expect(page.getByText(/invalid|could not|incorrect|inválid|no pudimos/i)).toBeVisible();
  });

  test('keeps protected tabs behind the request experience when signed out', async ({ page }) => {
    await page.goto('/profile');

    await expect(page.getByTestId('verification-prompt-sign-up')).toBeVisible();
    await expect(page.getByTestId('request-search-card')).toBeVisible();
  });

  test('opens the signup entry from the unauthenticated request screen', async ({ page }) => {
    await page.goto('/request');
    await page.getByTestId('verification-prompt-sign-up').click();

    await expect(page.getByText(/crear|create/i).first()).toBeVisible();
  });
});
