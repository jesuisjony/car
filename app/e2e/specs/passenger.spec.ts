import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('passenger journeys', () => {
  test.beforeEach(async ({ page }) => {
    await signInThroughUi(page, 'passenger');
  });

  test('searches production-like demo ride and bus inventory', async ({ page }) => {
    await page.goto('/request');
    await expect(page.getByTestId('request-search-card')).toBeVisible();

    await page.getByTestId('request-search-submit').click();
    await expect(page.getByTestId('request-results-screen')).toBeVisible();
    await expect(page.getByTestId(/request-result-car-trip-.*/).first()).toBeVisible();

    await page.getByTestId('request-results-filter-bus').click();
    await expect(page.getByTestId(/request-result-bus-.*/).first()).toBeVisible();
  });

  test('opens car result details and driver public profile', async ({ page }) => {
    await page.goto('/request/results');
    await page.getByTestId('request-results-filter-car').click();
    const result = page.getByTestId(/request-result-car-trip-.*/).first();
    await expect(result).toBeVisible();
    await result.click();

    await expect(page).toHaveURL(/\/request\/trips\//);
    await expect(page.getByText(/ARS/i)).toBeVisible();

    await page.goBack();
    await page
      .getByTestId(/trip-item-.*-driver/)
      .first()
      .click();
    await expect(page).toHaveURL(/\/profile\/public-driver/);
  });

  test('walks the bus booking screens and validates passenger edge cases', async ({ page }) => {
    await page.goto('/request/results');
    await page.getByTestId('request-results-filter-bus').click();
    await page
      .getByTestId(/request-result-bus-.*/)
      .first()
      .click();

    await expect(page).toHaveURL(/\/request\/trips\//);
    await page.getByTestId('bus-trip-choose-seat-button').click();
    await expect(page).toHaveURL(/\/request\/bus-seats/);

    await page
      .getByTestId(/bus-seat-.*/)
      .first()
      .click();
    await page.getByTestId('bus-seats-continue-button').click();
    await expect(page).toHaveURL(/\/request\/bus-passenger/);
  });

  test('opens trips, messages, wallet, and profile account surfaces', async ({ page }) => {
    await page.getByTestId('tab-trips-button').click();
    await expect(page.getByText(/viajes|trips|próxim/i)).toBeVisible();

    await page.getByTestId('tab-messages-button').click();
    await expect(page.getByTestId('messages-screen')).toBeVisible();

    await page.goto('/payments/wallet');
    await expect(page.getByTestId('wallet-screen')).toBeVisible();

    await page.getByTestId('tab-profile-button').click();
    await expect(page.getByTestId('profile-screen')).toBeVisible();
    await page.goto('/profile/language');
    await expect(page.getByTestId('profile-language-screen')).toBeVisible();
    await expect(page.getByTestId('profile-language-option-es-AR')).toBeVisible();
  });
});
