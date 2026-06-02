import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('@sandbox provider boundaries', () => {
  test.skip(
    process.env.QA_SANDBOX_PROVIDERS !== '1',
    'Set QA_SANDBOX_PROVIDERS=1 to run sandbox provider QA.',
  );

  test('documents pending dLocal payin handoff coverage', async () => {
    test.skip(true, 'dLocal payin UI handoff is not exposed in the current app flow yet.');
  });

  test('opens ride detail before external payment handoff', async ({ page }) => {
    await signInThroughUi(page, 'passenger');
    await page.goto('/request/results');
    await page.getByTestId('request-results-filter-car').click();
    await page
      .getByTestId(/request-result-car-trip-.*/)
      .first()
      .click();

    await expect(page).toHaveURL(/\/request\/trips\//);
    await expect(page.getByText(/ARS/i)).toBeVisible();
  });

  test('opens Didit/Mercado Pago verification choice with sandbox configuration', async ({
    page,
  }) => {
    test.skip(
      !process.env.DIDIT_API_KEY && !process.env.MERCADO_PAGO_OAUTH_CLIENT_ID,
      'Didit or Mercado Pago sandbox credentials are not configured.',
    );

    await signInThroughUi(page, 'unverifiedPassenger');
    await page.goto('/verification/license-choice?entryPoint=qa');

    await expect(page.getByText(/Didit|Mercado Pago/i)).toBeVisible();
  });

  test('exercises phone OTP entry when Twilio sandbox credentials exist', async ({ page }) => {
    test.skip(
      !process.env.TWILIO_ACCOUNT_SID ||
        !process.env.TWILIO_AUTH_TOKEN ||
        !process.env.TWILIO_VERIFY_SERVICE_SID,
      'Twilio sandbox credentials are not configured.',
    );

    await page.goto('/phone-verify');
    await expect(page.getByTestId('phone-verify-send-otp-button')).toBeVisible();
  });
});
