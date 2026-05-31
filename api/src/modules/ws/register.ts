import { captureApiException } from '../../lib/analytics';
import { getSessionFromRequest } from '../auth/session';
import { assertUserCanAccessBookingChat } from '../chat/service';

type SocketLike = {
  send: (message: string) => void;
  close: () => void;
  data: unknown;
};

type SocketState = {
  bookingId: string;
  userId: string;
};

type WebSocketCapableApp = {
  ws: (path: string, handlers: Record<string, unknown>) => unknown;
};

const bookingSubscribers = new Map<string, Set<SocketLike>>();
const socketState = new WeakMap<SocketLike, SocketState>();

function extractBookingId(data: unknown): string | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const params = (data as { params?: unknown }).params;

  if (!params || typeof params !== 'object') {
    return null;
  }

  const bookingId = (params as { bookingId?: unknown }).bookingId;
  return typeof bookingId === 'string' ? bookingId : null;
}

function extractHeaders(data: unknown): Headers {
  if (!data || typeof data !== 'object') {
    return new Headers();
  }

  const candidate = (data as { headers?: unknown }).headers;

  if (candidate instanceof Headers) {
    return candidate;
  }

  if (!candidate || typeof candidate !== 'object') {
    return new Headers();
  }

  const headers = new Headers();

  for (const [key, value] of Object.entries(candidate as Record<string, unknown>)) {
    if (typeof value === 'string') {
      headers.set(key, value);
    }
  }

  return headers;
}

function addSubscriber(bookingId: string, ws: SocketLike): void {
  const set = bookingSubscribers.get(bookingId) ?? new Set<SocketLike>();
  set.add(ws);
  bookingSubscribers.set(bookingId, set);
}

function removeSubscriber(ws: SocketLike): void {
  const state = socketState.get(ws);

  if (!state) {
    return;
  }

  const set = bookingSubscribers.get(state.bookingId);

  if (!set) {
    socketState.delete(ws);
    return;
  }

  set.delete(ws);

  if (set.size === 0) {
    bookingSubscribers.delete(state.bookingId);
  }

  socketState.delete(ws);
}

export function broadcastBookingChatEvent(bookingId: string, payload: unknown): void {
  const subscribers = bookingSubscribers.get(bookingId);

  if (!subscribers || subscribers.size === 0) {
    return;
  }

  const serialized = JSON.stringify(payload);

  for (const subscriber of subscribers) {
    subscriber.send(serialized);
  }
}

export function registerWebSocket(app: WebSocketCapableApp): void {
  app.ws('/ws/trips', {
    message(ws: SocketLike, message: unknown) {
      ws.send(
        JSON.stringify({
          event: 'trip:update',
          echo: message,
          at: new Date().toISOString(),
        }),
      );
    },
  });

  app.ws('/ws/chat/:bookingId', {
    async open(ws: SocketLike) {
      const bookingId = extractBookingId(ws.data);

      if (!bookingId) {
        ws.send(
          JSON.stringify({
            event: 'chat:error',
            code: 'INVALID_BOOKING_ID',
          }),
        );
        ws.close();
        return;
      }

      try {
        const headers = extractHeaders(ws.data);
        const session = await getSessionFromRequest(new Request('http://local', { headers }));

        if (!session?.user.id) {
          ws.send(
            JSON.stringify({
              event: 'chat:error',
              code: 'UNAUTHORIZED',
            }),
          );
          ws.close();
          return;
        }

        await assertUserCanAccessBookingChat(bookingId, session.user.id);

        socketState.set(ws, {
          bookingId,
          userId: session.user.id,
        });
        addSubscriber(bookingId, ws);

        ws.send(
          JSON.stringify({
            event: 'chat:subscribed',
            bookingId,
            at: new Date().toISOString(),
          }),
        );
      } catch (error) {
        captureApiException(error, 'ws-chat-open', {
          route: '/ws/chat/:bookingId',
        });
        ws.send(
          JSON.stringify({
            event: 'chat:error',
            code: 'FORBIDDEN',
          }),
        );
        ws.close();
      }
    },
    message(ws: SocketLike, message: unknown) {
      const state = socketState.get(ws);

      if (!state) {
        ws.send(
          JSON.stringify({
            event: 'chat:error',
            code: 'UNAUTHORIZED',
          }),
        );
        ws.close();
        return;
      }

      if (message === 'ping') {
        ws.send(
          JSON.stringify({
            event: 'chat:pong',
            at: new Date().toISOString(),
          }),
        );
      }
    },
    close(ws: SocketLike) {
      removeSubscriber(ws);
    },
  });
}
