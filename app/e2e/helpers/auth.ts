import { expect, type Page } from '@playwright/test';

import { qaPersonas, type QaPersonaName } from './personas';

export async function signInThroughUi(
  page: Page,
  personaName: QaPersonaName = 'passenger',
): Promise<void> {
  const persona = qaPersonas[personaName];

  await page.goto('/sign-in-email');

  await page.getByTestId('sign-in-email-input').fill(persona.email);
  await page.getByTestId('sign-in-email-continue-button').click();
  await expect(page.getByTestId('sign-in-password-input')).toBeVisible();
  await page.getByTestId('sign-in-password-input').fill(persona.password);
  await page.getByTestId('sign-in-submit-button').click();

  await expect(page.getByTestId('home-screen')).toBeVisible();
}

export async function signOutThroughUi(page: Page): Promise<void> {
  await page.getByTestId('tab-profile-button').click();
  await expect(page.getByTestId('profile-screen')).toBeVisible();
  await page.getByTestId('profile-sign-out-button').click();
  await expect(page.getByTestId('verification-prompt-sign-up')).toBeVisible();
}
