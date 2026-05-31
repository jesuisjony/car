import { auth } from './better-auth';

export type SessionUser = {
  id: string;
  email: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneNumberVerified: boolean;
  name: string;
};

export async function getSessionFromRequest(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

export function mapSessionUser(
  session: NonNullable<Awaited<ReturnType<typeof getSessionFromRequest>>>,
): SessionUser {
  return {
    id: session.user.id,
    email: session.user.email ?? null,
    emailVerified: Boolean(session.user.emailVerified),
    phoneNumber: session.user.phoneNumber ?? null,
    phoneNumberVerified: Boolean(session.user.phoneNumberVerified),
    name: session.user.name,
  };
}

export async function getSessionUserFromRequest(request: Request): Promise<SessionUser | null> {
  const session = await getSessionFromRequest(request);

  if (!session?.user?.id) {
    return null;
  }

  return mapSessionUser(session);
}

export async function requireSessionUserId(request: Request): Promise<string> {
  const session = await getSessionFromRequest(request);
  const userId = session?.user?.id;

  if (!userId) {
    throw new Error('Unauthorized');
  }

  return userId;
}
