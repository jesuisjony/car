import { expect, test } from '@playwright/test';

import { signInThroughUi } from '../helpers/auth';

test.describe('profile journeys', () => {
  test('logout clears session and returns to request experience', async ({ page }) => {
    await signInThroughUi(page);

    await page.getByTestId('tab-profile-button').click();
    await expect(page.getByTestId('profile-screen-title')).toBeVisible();
    await expect(page.getByTestId('profile-theme-control')).toBeVisible();

    await page.getByText('Oscuro').click();
    await expect(page.getByTestId('profile-screen')).toHaveCSS(
      'background-color',
      'rgb(21, 21, 18)',
    );
    await page.getByText('Sistema').click();

    await page.getByTestId('profile-sign-out-button').click();

    await expect(page).toHaveURL(/\/request/);
    await expect(page.getByTestId('verification-prompt-sign-up')).toBeVisible();

    await page.getByText('Explorar').click();

    await expect(page).toHaveURL(/\/request\/rides/);
    await expect(page.getByTestId('rides-screen-title')).toBeVisible();
  });
});
