import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('profile journeys', () => {
  test('logout clears session and returns to sign in', async ({ page }) => {
    await signInThroughUi(page);

    await page.getByTestId('tab-profile-button').click();
    await expect(page.getByTestId('profile-screen-title')).toBeVisible();

    await page.getByTestId('profile-sign-out-button').click();

    await expect(page.getByText('Welcome back')).toBeVisible();
    await expect(page.getByTestId('sign-in-submit-button')).toBeVisible();
  });
});
