import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('driver journeys', () => {
  test('opens verified driver offer dashboard and publish flow entry points', async ({ page }) => {
    await signInThroughUi(page, 'verifiedDriver');
    await page.goto('/offer');

    await expect(page.getByTestId('offer-search-card')).toBeVisible();
    await page.getByTestId('offer-search-submit').click();

    await expect(page).toHaveURL(/\/offer\/(stops|destination|review-pending)/);
  });

  test('shows upgrade driver verification gating before publishing', async ({ page }) => {
    await signInThroughUi(page, 'upgradeDriver');
    await page.goto('/offer');

    await expect(page.getByTestId('offer-search-card')).toBeVisible();
    await expect(page.getByTestId('verification-prompt-banner')).toBeVisible();
    await page.getByTestId('verification-prompt-banner').click();

    await expect(page).toHaveURL(/\/verification\/license-choice/);
  });

  test('opens driver profile, vehicle, wallet, and history surfaces', async ({ page }) => {
    await signInThroughUi(page, 'verifiedDriver');

    await page.getByTestId('tab-profile-button').click();
    await expect(page.getByTestId('profile-screen')).toBeVisible();

    await page.goto('/profile/vehicle-summary');
    await expect(page.getByText(/vehículo|vehicle|marca|brand/i)).toBeVisible();

    await page.goto('/payments/wallet');
    await expect(page.getByTestId('wallet-screen')).toBeVisible();

    await page.goto('/trips/history');
    await expect(page.getByText(/historial|history|viajes/i)).toBeVisible();
  });
});
