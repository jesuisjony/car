import { join, resolve, sep } from 'node:path';

const distDir = resolve(import.meta.dir, '../dist');
const port = Number(process.env.DEMO_SERVE_PORT ?? 4173);
const host = process.env.DEMO_SERVE_HOST ?? '127.0.0.1';

function resolveFilePath(pathname: string): string | null {
  const normalizedPath = pathname === '/' ? '/index.html' : pathname;
  let relativePath: string;

  try {
    relativePath = decodeURIComponent(normalizedPath).replace(/^\/+/, '');
  } catch {
    return null;
  }

  const filePath = resolve(distDir, relativePath);

  if (filePath !== distDir && !filePath.startsWith(`${distDir}${sep}`)) {
    return null;
  }

  return filePath;
}

function getRawPath(requestUrl: string): string {
  const pathWithQuery = requestUrl.replace(/^https?:\/\/[^/]+/i, '') || '/';
  return pathWithQuery.split(/[?#]/)[0] || '/';
}

Bun.serve({
  hostname: host,
  port,
  async fetch(request) {
    const primaryPath = resolveFilePath(getRawPath(request.url));

    if (!primaryPath) {
      return new Response('Forbidden', { status: 403 });
    }

    const primaryFile = Bun.file(primaryPath);

    if (await primaryFile.exists()) {
      return new Response(primaryFile);
    }

    const spaFallback = Bun.file(join(distDir, '404.html'));

    if (await spaFallback.exists()) {
      return new Response(spaFallback, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    return new Response('Demo build not found. Run `bun run build:demo` first.', { status: 404 });
  },
});

console.log(`[demo] serving ${distDir}`);
console.log(`[demo] open http://${host}:${port}`);
