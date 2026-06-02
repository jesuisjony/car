import { expect, type APIResponse, type Page } from '@playwright/test';

const API_PORT = process.env.API_PORT ?? '3007';
const API_BASE_URL = process.env.QA_API_BASE_URL ?? `http://127.0.0.1:${API_PORT}`;

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function getApiJson(page: Page, path: string): Promise<unknown> {
  const response = await page.request.get(apiUrl(path));
  await expect(response).toBeOK();
  return response.json() as Promise<unknown>;
}

export async function expectApiResponseOk(response: APIResponse): Promise<unknown> {
  await expect(response).toBeOK();
  return response.json() as Promise<unknown>;
}

export function expectArrayPayload(payload: unknown, key: string): unknown[] {
  expect(payload).toEqual(
    expect.objectContaining({
      [key]: expect.any(Array),
    }),
  );

  return (payload as Record<string, unknown[]>)[key];
}

export function matchesApiPath(path: string): (url: string) => boolean {
  return (url: string) => {
    try {
      return new URL(url).pathname.replace(/\/$/, '') === path.replace(/\/$/, '');
    } catch {
      return false;
    }
  };
}
