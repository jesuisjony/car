import net from 'node:net';

type CheckResult = {
  name: string;
  ok: boolean;
  detail: string;
};

type HttpCheckTarget = {
  kind: 'http';
  name: string;
  url: string;
};

type TcpCheckTarget = {
  kind: 'tcp';
  name: string;
  host: string;
  port: number;
};

type CheckTarget = HttpCheckTarget | TcpCheckTarget;

const mode = process.argv[2] ?? 'infra';

type HostPort = {
  host: string;
  port: number;
};

function parseUrlHostPort(urlValue: string, fallbackPort: number): HostPort {
  try {
    const parsed = new URL(urlValue);
    return {
      host: parsed.hostname || '127.0.0.1',
      port: parsed.port ? Number(parsed.port) : fallbackPort,
    };
  } catch {
    return {
      host: '127.0.0.1',
      port: fallbackPort,
    };
  }
}

const devDatabaseHostPort = parseUrlHostPort(
  process.env.DATABASE_URL ?? 'postgres://car:car@127.0.0.1:5432/car',
  5432,
);

const testDatabaseHostPort = parseUrlHostPort(
  process.env.TEST_DATABASE_URL ??
    process.env.DATABASE_URL ??
    'postgres://car:car@127.0.0.1:5432/car_test',
  5432,
);

const redisHostPort = parseUrlHostPort(process.env.REDIS_URL ?? 'redis://127.0.0.1:6379', 6379);

const routingHostPort = parseUrlHostPort(
  process.env.ROUTING_BASE_URL ?? 'http://127.0.0.1:5000',
  5000,
);

const targetsByMode: Record<string, CheckTarget[]> = {
  infra: [
    {
      kind: 'tcp',
      name: 'postgres',
      host: devDatabaseHostPort.host,
      port: devDatabaseHostPort.port,
    },
    {
      kind: 'tcp',
      name: 'redis',
      host: redisHostPort.host,
      port: redisHostPort.port,
    },
  ],
  test: [
    {
      kind: 'tcp',
      name: 'postgres-test',
      host: testDatabaseHostPort.host,
      port: testDatabaseHostPort.port,
    },
    {
      kind: 'tcp',
      name: 'redis-test',
      host: redisHostPort.host,
      port: redisHostPort.port,
    },
  ],
  full: [
    {
      kind: 'tcp',
      name: 'postgres',
      host: devDatabaseHostPort.host,
      port: devDatabaseHostPort.port,
    },
    {
      kind: 'tcp',
      name: 'redis',
      host: redisHostPort.host,
      port: redisHostPort.port,
    },
    { kind: 'http', name: 'api-health', url: 'http://127.0.0.1:3007/health' },
    { kind: 'tcp', name: 'app-web', host: '127.0.0.1', port: 8083 },
    { kind: 'tcp', name: 'marketing-web', host: '127.0.0.1', port: 5173 },
  ],
};

function isKnownMode(value: string): value is keyof typeof targetsByMode {
  return value in targetsByMode;
}

async function checkTcp(target: TcpCheckTarget): Promise<CheckResult> {
  const timeoutMs = 1_500;

  return await new Promise<CheckResult>((resolve) => {
    const socket = new net.Socket();

    const finalize = (ok: boolean, detail: string): void => {
      socket.destroy();
      resolve({
        name: target.name,
        ok,
        detail,
      });
    };

    socket.setTimeout(timeoutMs);

    socket.once('connect', () => finalize(true, `${target.host}:${target.port} reachable`));
    socket.once('timeout', () => finalize(false, `${target.host}:${target.port} timed out`));
    socket.once('error', (error) =>
      finalize(false, `${target.host}:${target.port} ${error.message}`),
    );

    socket.connect(target.port, target.host);
  });
}

async function checkHttp(target: HttpCheckTarget): Promise<CheckResult> {
  try {
    const response = await fetch(target.url, {
      method: 'GET',
      headers: {
        accept: 'application/json, text/plain, */*',
      },
    });

    if (response.ok) {
      return {
        name: target.name,
        ok: true,
        detail: `${target.url} responded ${response.status}`,
      };
    }

    return {
      name: target.name,
      ok: false,
      detail: `${target.url} responded ${response.status}`,
    };
  } catch (error) {
    return {
      name: target.name,
      ok: false,
      detail: `${target.url} ${(error as Error).message}`,
    };
  }
}

async function runChecks(targets: CheckTarget[]): Promise<CheckResult[]> {
  const checks = targets.map(async (target) => {
    if (target.kind === 'tcp') {
      return await checkTcp(target);
    }

    return await checkHttp(target);
  });

  return await Promise.all(checks);
}

if (!isKnownMode(mode)) {
  console.error(`Unknown mode: ${mode}`);
  console.error('Expected one of: infra, test, full');
  process.exit(1);
}

const results = await runChecks(targetsByMode[mode]);
const hasFailure = results.some((result) => !result.ok);

for (const result of results) {
  const status = result.ok ? 'OK' : 'FAIL';
  console.log(`${status}  ${result.name}  ${result.detail}`);
}

// Optional geo checks (Valhalla / Nominatim) — warn only, do not fail
const geoChecks: CheckTarget[] = [];
if (
  process.env.ROUTING_BASE_URL?.startsWith('http://127.0.0.1') ||
  process.env.ROUTING_BASE_URL?.startsWith('http://localhost')
) {
  geoChecks.push({
    kind: 'tcp',
    name: 'osrm',
    host: routingHostPort.host,
    port: routingHostPort.port,
  });
}
if (
  process.env.GEOCODING_BASE_URL?.startsWith('http://127.0.0.1') ||
  process.env.GEOCODING_BASE_URL?.startsWith('http://localhost')
) {
  geoChecks.push({
    kind: 'http',
    name: 'nominatim',
    url: `${process.env.GEOCODING_BASE_URL}/status`,
  });
}

if (geoChecks.length > 0) {
  const geoResults = await runChecks(geoChecks);
  for (const result of geoResults) {
    const status = result.ok ? 'OK' : 'WARN';
    console.log(`${status}  ${result.name}  ${result.detail}`);
  }
}

if (hasFailure) {
  console.error(`Local stack check failed for mode: ${mode}`);
  process.exit(1);
}

console.log(`Local stack check passed for mode: ${mode}`);
