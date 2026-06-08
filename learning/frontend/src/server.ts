const hostname = '127.0.0.1';
const port = 4110;

Bun.serve({
  hostname,
  port,
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = Bun.file(`${import.meta.dir}${pathname}`);

    if (await file.exists()) {
      return new Response(file);
    }

    return new Response('Not found', { status: 404 });
  },
});

console.log(`Frontend running at http://${hostname}:${port}`);
