import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  createDlocalAuthorizationHeader,
  createDlocalPayinsSignature,
  verifyDlocalPayinsSignature,
} from '@car/integrations-ar';

describe('dLocal PayIns signature helpers', () => {
  it('generates the documented HMAC over x-login, x-date, and raw body', () => {
    const xLogin = 'merchant-login';
    const xDate = '2026-05-06T12:00:00.000Z';
    const secretKey = 'dlocal-secret';
    const rawBody = '{"id":"PAY123","status":"PAID"}';
    const expected = createHmac('sha256', secretKey)
      .update(`${xLogin}${xDate}${rawBody}`, 'utf8')
      .digest('hex');

    expect(createDlocalPayinsSignature({ xLogin, xDate, secretKey, rawBody })).toBe(expected);
    expect(createDlocalAuthorizationHeader({ xLogin, xDate, secretKey, rawBody })).toBe(
      `V2-HMAC-SHA256, Signature: ${expected}`,
    );
  });

  it('accepts a valid webhook signature', () => {
    const xLogin = 'merchant-login';
    const xDate = '2026-05-06T12:00:00.000Z';
    const secretKey = 'dlocal-secret';
    const rawBody = '{"id":"PAY123","status":"PAID"}';
    const authorizationHeader = createDlocalAuthorizationHeader({
      xLogin,
      xDate,
      secretKey,
      rawBody,
    });

    expect(
      verifyDlocalPayinsSignature({
        xLogin,
        xDate,
        secretKey,
        rawBody,
        authorizationHeader,
        maxSkewSeconds: 300,
        now: new Date('2026-05-06T12:01:00.000Z'),
      }),
    ).toBe(true);
  });

  it('rejects when the raw body is different', () => {
    const xLogin = 'merchant-login';
    const xDate = '2026-05-06T12:00:00.000Z';
    const secretKey = 'dlocal-secret';
    const authorizationHeader = createDlocalAuthorizationHeader({
      xLogin,
      xDate,
      secretKey,
      rawBody: '{"id":"PAY123","status":"PAID"}',
    });

    expect(
      verifyDlocalPayinsSignature({
        xLogin,
        xDate,
        secretKey,
        rawBody: '{"status":"PAID","id":"PAY123"}',
        authorizationHeader,
      }),
    ).toBe(false);
  });

  it('rejects stale timestamps', () => {
    const xLogin = 'merchant-login';
    const xDate = '2026-05-06T12:00:00.000Z';
    const secretKey = 'dlocal-secret';
    const rawBody = '{}';

    expect(
      verifyDlocalPayinsSignature({
        xLogin,
        xDate,
        secretKey,
        rawBody,
        authorizationHeader: createDlocalAuthorizationHeader({ xLogin, xDate, secretKey, rawBody }),
        maxSkewSeconds: 300,
        now: new Date('2026-05-06T12:06:00.000Z'),
      }),
    ).toBe(false);
  });
});
