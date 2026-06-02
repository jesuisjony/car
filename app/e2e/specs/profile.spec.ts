import { expect, test } from '@playwright/test';

import { apiUrl, getApiJson } from '../helpers/api';
import { signInThroughUi } from '../helpers/auth';
import { qaPersonas } from '../helpers/personas';

type CurrentUserPayload = {
  user: {
    name: string;
    bio: string | null;
  };
};

function expectCurrentUserPayload(payload: unknown): CurrentUserPayload {
  expect(payload).toEqual(
    expect.objectContaining({
      user: expect.objectContaining({
        name: expect.any(String),
      }),
    }),
  );

  return payload as CurrentUserPayload;
}

test.describe('profile journeys', () => {
  test.beforeEach(async ({ page }) => {
    await signInThroughUi(page, 'passenger');
  });

  test('edits profile details and persists them through the authenticated API', async ({
    page,
  }) => {
    const originalPayload = expectCurrentUserPayload(await getApiJson(page, '/users/me'));
    const nextName = `QA Cecilia ${Date.now()}`;
    const nextBio = 'QA profile persistence check';

    try {
      await page.goto('/profile/edit');
      await expect(page.getByTestId('profile-edit-screen')).toBeVisible();

      await page.getByTestId('profile-edit-name-input').fill(nextName);
      await page.getByTestId('profile-edit-bio-input').fill(nextBio);
      await page.getByTestId('profile-edit-save-button').click();

      await expect(page).not.toHaveURL(/\/profile\/edit/);

      const updatedPayload = expectCurrentUserPayload(await getApiJson(page, '/users/me'));
      expect(updatedPayload.user.name).toBe(nextName);
      expect(updatedPayload.user.bio).toBe(nextBio);
    } finally {
      const cleanupResponse = await page.request.patch(apiUrl('/auth/profile'), {
        data: {
          fullName: originalPayload.user.name || qaPersonas.passenger.displayName,
          bio: originalPayload.user.bio ?? '',
        },
      });
      await expect(cleanupResponse).toBeOK();
    }
  });
});
