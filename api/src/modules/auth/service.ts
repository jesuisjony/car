import { SignJWT, jwtVerify } from 'jose';

import { env } from '../../config/env';

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

type JwtPayload = {
  sub: string;
  email: string;
};

function parseDuration(input: string): number {
  const numeric = Number.parseInt(input, 10);
  if (input.endsWith('m')) {
    return numeric * 60;
  }
  if (input.endsWith('h')) {
    return numeric * 60 * 60;
  }
  if (input.endsWith('d')) {
    return numeric * 60 * 60 * 24;
  }
  return 900;
}

export async function issueAccessToken(payload: JwtPayload): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${parseDuration(env.JWT_ACCESS_EXPIRES_IN)}s`)
    .sign(accessSecret);
}

export async function issueRefreshToken(payload: JwtPayload): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${parseDuration(env.JWT_REFRESH_EXPIRES_IN)}s`)
    .sign(refreshSecret);
}

export async function verifyRefreshToken(token: string): Promise<JwtPayload> {
  const { payload } = await jwtVerify(token, refreshSecret);
  return {
    sub: String(payload.sub),
    email: String(payload.email),
  };
}
