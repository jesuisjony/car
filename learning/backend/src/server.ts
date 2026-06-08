import type { ApiError } from './models';
import { getConcepts, getLesson, getLessonSummaries } from './business';

const hostname = '127.0.0.1';
const port = 4111;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Content-Type': 'application/json',
    },
  });
}

function errorResponse(error: string, status = 400): Response {
  const body: ApiError = { error };
  return jsonResponse(body, status);
}

Bun.serve({
  hostname,
  port,
  fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return jsonResponse({});
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({ ok: true, app: 'learning' });
    }

    if (request.method === 'GET' && url.pathname === '/api/lessons') {
      return jsonResponse({ lessons: getLessonSummaries() });
    }

    if (request.method === 'GET' && url.pathname === '/api/concepts') {
      return jsonResponse({ concepts: getConcepts() });
    }

    const lessonMatch = url.pathname.match(/^\/api\/lessons\/([^/]+)$/);

    if (request.method === 'GET' && lessonMatch) {
      try {
        return jsonResponse({ lesson: getLesson(lessonMatch[1]) });
      } catch (error) {
        return errorResponse(error instanceof Error ? error.message : 'Unknown error.', 404);
      }
    }

    return errorResponse('Route was not found.', 404);
  },
});

console.log(`Learning backend running at http://${hostname}:${port}`);
