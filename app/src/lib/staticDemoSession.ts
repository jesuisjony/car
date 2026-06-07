import { demoAuthAccounts, type DemoAuthAccount } from '@car/shared';
import { router } from 'expo-router';

import { queryClient } from './queryClient';
import {
  bootstrapDefaultStaticDemoSession,
  getStaticDemoSession,
  signInStaticDemo,
} from './staticDemoAuth';

export function ensureDefaultStaticDemoSession(): void {
  bootstrapDefaultStaticDemoSession();
}

export async function switchStaticDemoAccount(accountKey: DemoAuthAccount['key']): Promise<void> {
  const account = demoAuthAccounts.find((candidate) => candidate.key === accountKey);

  if (!account) {
    throw new Error(`Unknown demo account: ${accountKey}`);
  }

  const currentSession = getStaticDemoSession();

  if (currentSession?.user.email === account.email) {
    return;
  }

  queryClient.clear();
  await signInStaticDemo({
    email: account.email,
    password: account.password,
  });
  router.replace('/(root)/(tabs)');
}
