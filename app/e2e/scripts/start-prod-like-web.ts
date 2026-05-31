import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type ChildProcess = ReturnType<typeof Bun.spawn>;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = process.env.QA_REPO_ROOT ?? resolve(scriptDir, '../../..');
const apiDir = resolve(repoRoot, 'api');
const appDir = resolve(repoRoot, 'app');

const apiPort = process.env.API_PORT ?? '3007';
const appPort = process.env.QA_EXPO_WEB_PORT ?? '8083';
const databaseUrl =
  process.env.DATABASE_URL ??
  process.env.TEST_DATABASE_URL ??
  'postgres://car:car@localhost:5432/car_test';
const redisUrl = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379/1';
const apiBaseUrl = `http://127.0.0.1:${apiPort}`;
const appBaseUrl = `http://127.0.0.1:${appPort}`;

const commonEnv = {
  ...process.env,
  NODE_ENV: 'development',
  DATABASE_URL: databaseUrl,
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? databaseUrl,
  REDIS_URL: redisUrl,
  REDIS_TOKEN: process.env.REDIS_TOKEN ?? '',
  API_PORT: apiPort,
  PORT: apiPort,
  API_HOST: process.env.API_HOST ?? '127.0.0.1',
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? apiBaseUrl,
  BETTER_AUTH_TRUSTED_ORIGINS:
    process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? `${appBaseUrl},http://localhost:${appPort}`,
  BETTER_AUTH_SECURE_COOKIES: process.env.BETTER_AUTH_SECURE_COOKIES ?? 'false',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? `${appBaseUrl},http://localhost:${appPort}`,
  EMAIL_OTP_PROVIDER: process.env.EMAIL_OTP_PROVIDER ?? 'console',
  PHONE_OTP_BACKEND: process.env.PHONE_OTP_BACKEND ?? 'console',
  BUS_TICKETS_PROVIDER: process.env.BUS_TICKETS_PROVIDER ?? 'demo',
  ENABLE_DEMO_TRIP_OFFERS: process.env.ENABLE_DEMO_TRIP_OFFERS ?? 'true',
  POSTHOG_DISABLED: process.env.POSTHOG_DISABLED ?? 'true',
};

const appEnvBase = { ...commonEnv };
delete appEnvBase.PORT;
delete appEnvBase.API_PORT;

const children = new Set<ChildProcess>();

function spawnChild(name: string, command: string[], options: Parameters<typeof Bun.spawn>[1]) {
  const child = Bun.spawn(command, {
    ...options,
    stdout: 'inherit',
    stderr: 'inherit',
  });

  children.add(child);
  console.log(`[qa:e2e] started ${name} pid=${child.pid}`);
  void child.exited.finally(() => {
    children.delete(child);
  });

  return child;
}

const api = spawnChild('api', ['bun', 'src/index.ts'], {
  cwd: apiDir,
  env: commonEnv,
});

const app = spawnChild('expo-web', ['bun', 'run', 'dev:web'], {
  cwd: appDir,
  env: {
    ...appEnvBase,
    CI: '1',
    PORT: appPort,
    EXPO_PUBLIC_API_URL: apiBaseUrl,
    EXPO_PUBLIC_BETTER_AUTH_URL: `${apiBaseUrl}/api/auth`,
  },
});

async function shutdown() {
  const pending = Array.from(children);

  for (const child of pending) {
    child.kill();
  }

  await Promise.allSettled(pending.map((child) => child.exited));
}

function handleSignal(signal: NodeJS.Signals) {
  console.log(`[qa:e2e] received ${signal}, stopping child processes`);
  void shutdown().finally(() => {
    process.exit(signal === 'SIGINT' ? 130 : 143);
  });
}

process.on('SIGINT', handleSignal);
process.on('SIGTERM', handleSignal);

const exitCode = await Promise.race([api.exited, app.exited]);
await shutdown();
process.exit(exitCode);
