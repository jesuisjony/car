import { expect, test } from '@playwright/test';

import {
  apiUrl,
  expectApiResponseOk,
  expectArrayPayload,
  getApiJson,
  matchesApiPath,
} from '../helpers/api';
import { signInThroughUi } from '../helpers/auth';

type BusBookingPayload = {
  booking: {
    status: string;
    provider: string;
    passengerNames: string[];
    paymentMethod: string;
    totalArsCents: number;
  };
};

function expectBusBookingPayload(payload: unknown): BusBookingPayload {
  expect(payload).toEqual(
    expect.objectContaining({
      booking: expect.objectContaining({
        status: 'confirmed',
        provider: 'demo',
        passengerNames: expect.arrayContaining(['QA Passenger']),
        paymentMethod: 'transfer',
        totalArsCents: expect.any(Number),
      }),
    }),
  );

  return payload as BusBookingPayload;
}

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

    const tripsPayload = await getApiJson(page, '/trips');
    expect(expectArrayPayload(tripsPayload, 'items').length).toBeGreaterThan(0);

    const busPayload = await getApiJson(page, '/bus/trips');
    expect(expectArrayPayload(busPayload, 'items').length).toBeGreaterThan(0);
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

    await expect(page.getByTestId('bus-passenger-continue-button')).toBeDisabled();
    await page.getByTestId('bus-passenger-type-adult').click();
    await page.getByTestId('bus-passenger-name-input').fill('QA Passenger');
    await page.getByTestId('bus-passenger-email-input').fill('qa.passenger@example.test');
    await page.getByTestId('bus-passenger-phone-input').fill('+5491123456789');
    await page.getByTestId('bus-passenger-date-of-birth-trigger').click();
    await page.getByTestId('calendar-year-1990').click();
    await page.getByTestId('calendar-month-1').click();
    await page.getByTestId('calendar-day-1990-01-01').click();
    await page.getByTestId('bus-passenger-gender-female').click();
    await page.getByTestId('bus-passenger-document-type-dni').click();
    await page.getByTestId('bus-passenger-document-number-input').fill('30123456');
    await page.getByTestId('bus-passenger-continue-button').click();

    await expect(page).toHaveURL(/\/request\/bus-checkout/);
    await page.getByTestId('bus-checkout-payment-method-transfer').click();

    const checkoutResponsePromise = page.waitForResponse(
      (response) =>
        matchesApiPath('/bus/checkout')(response.url()) && response.request().method() === 'POST',
    );
    await page.getByTestId('bus-checkout-confirm-button').click();
    const bookingPayload = expectBusBookingPayload(
      await expectApiResponseOk(await checkoutResponsePromise),
    );

    expect(bookingPayload.booking.totalArsCents).toBeGreaterThan(0);
    await expect(page.getByTestId('payment-result-sheet')).toBeVisible();
  });

  test('opens trips, messages, wallet, and profile account surfaces', async ({ page }) => {
    await page.getByTestId('tab-trips-button').click();
    await expect(page.getByText(/viajes|trips|próxim/i)).toBeVisible();
    const upcomingTripsPayload = await getApiJson(page, '/trips/upcoming');
    expect(expectArrayPayload(upcomingTripsPayload, 'items').length).toBeGreaterThan(0);

    await page.getByTestId('tab-messages-button').click();
    await expect(page.getByTestId('messages-screen')).toBeVisible();

    await page.goto('/payments/wallet');
    await expect(page.getByTestId('wallet-screen')).toBeVisible();
    await expect(await page.request.get(apiUrl('/payments/wallet'))).toBeOK();

    await page.getByTestId('tab-profile-button').click();
    await expect(page.getByTestId('profile-screen')).toBeVisible();
    await expect(await page.request.get(apiUrl('/users/me'))).toBeOK();
    await page.goto('/profile/language');
    await expect(page.getByTestId('profile-language-screen')).toBeVisible();
    await expect(page.getByTestId('profile-language-option-es-AR')).toBeVisible();
  });
});
