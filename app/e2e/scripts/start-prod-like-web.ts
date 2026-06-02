import { createConnection } from 'node:net';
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
const startupTimeoutMs = Number(process.env.QA_STARTUP_TIMEOUT_MS ?? 120_000);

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

async function resetDatabaseIfRequested(): Promise<void> {
  if (process.env.QA_RESET_DB !== '1') {
    return;
  }

  const reset = Bun.spawn(['bun', 'run', './scripts/reset-qa-test-db.ts'], {
    cwd: repoRoot,
    env: commonEnv,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const code = await reset.exited;

  if (code !== 0) {
    throw new Error(`QA database reset failed with exit code ${code}`);
  }
}

const appEnvBase = { ...commonEnv };
delete appEnvBase.PORT;
delete appEnvBase.API_PORT;

const children = new Set<ChildProcess>();
const exitedChildren = new Map<number, number>();

function isPortOpen(port: string): Promise<boolean> {
  return new Promise((resolvePortCheck) => {
    const socket = createConnection(Number(port), '127.0.0.1');

    socket.once('connect', () => {
      socket.destroy();
      resolvePortCheck(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolvePortCheck(false);
    });
    socket.setTimeout(1_000, () => {
      socket.destroy();
      resolvePortCheck(false);
    });
  });
}

async function assertPortAvailable(name: string, port: string): Promise<void> {
  if (await isPortOpen(port)) {
    throw new Error(`${name} port ${port} is already in use`);
  }
}

function spawnChild(name: string, command: string[], options: Parameters<typeof Bun.spawn>[1]) {
  const child = Bun.spawn(command, {
    ...options,
    stdout: 'inherit',
    stderr: 'inherit',
  });

  children.add(child);
  console.log(`[qa:e2e] started ${name} pid=${child.pid}`);
  void child.exited
    .then((code) => {
      exitedChildren.set(child.pid, code);
    })
    .finally(() => {
      children.delete(child);
    });

  return child;
}

async function waitForHttpOk(name: string, url: string): Promise<void> {
  const deadline = Date.now() + startupTimeoutMs;
  let lastError = 'not ready';

  while (Date.now() < deadline) {
    if (exitedChildren.size > 0) {
      const [pid, code] = Array.from(exitedChildren.entries())[0] ?? ['unknown', -1];
      throw new Error(`${name} startup aborted because child pid=${pid} exited with ${code}`);
    }

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });

      if (response.ok) {
        console.log(`[qa:e2e] ${name} ready at ${url}`);
        return;
      }

      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }

    await Bun.sleep(1_000);
  }

  throw new Error(`${name} did not become ready at ${url}: ${lastError}`);
}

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

try {
  await resetDatabaseIfRequested();
  await assertPortAvailable('API', apiPort);
  await assertPortAvailable('Expo web', appPort);

  const api = spawnChild('api', ['bun', 'src/index.ts'], {
    cwd: apiDir,
    env: commonEnv,
  });

  await waitForHttpOk('api', `${apiBaseUrl}/health`);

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

  await waitForHttpOk('expo-web', appBaseUrl);

  const exitCode = await Promise.race([api.exited, app.exited]);
  await shutdown();
  process.exit(exitCode);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  await shutdown();
  process.exit(1);
}
