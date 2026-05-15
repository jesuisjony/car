import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('rides journeys', () => {
  test('shows nearby rides from API response', async ({ page }) => {
    await page.route('**/rides/nearby**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 'ride-e2e-1',
              originCity: 'Rosario',
              destinationCity: 'Cordoba',
              departureAt: '2026-05-05T12:00:00.000Z',
              seatPriceArsCents: 15000,
              distanceMeters: 3210,
              destinationCoords: {
                latitude: -31.4201,
                longitude: -64.1888,
              },
              originCoords: {
                latitude: -32.9442,
                longitude: -60.6505,
              },
            },
          ],
          total: 1,
        }),
      });
    });

    await signInThroughUi(page);
    await page.getByTestId('tab-rides-button').click();

    await expect(page.getByTestId('rides-screen-title')).toBeVisible();
    await expect(page.getByTestId('ride-item-ride-e2e-1')).toBeVisible();
  });

  test('shows loading state while request is pending', async ({ page }) => {
    await page.route('**/rides/nearby**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [],
          total: 0,
        }),
      });
    });

    await signInThroughUi(page);
    await page.getByTestId('tab-rides-button').click();

    await expect(page.getByTestId('rides-loading-state')).toBeVisible();
    await expect(page.getByTestId('rides-empty-state')).toBeVisible();
  });

  test('shows error state when nearby request fails', async ({ page }) => {
    await page.route('**/rides/nearby**', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'simulated server error',
        }),
      });
    });

    await signInThroughUi(page);
    await page.getByTestId('tab-rides-button').click();

    await expect(page.getByTestId('rides-error-state')).toBeVisible();
  });
});
