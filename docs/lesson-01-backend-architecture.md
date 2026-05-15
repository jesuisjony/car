# Backend Lesson 1: Understanding the Car Architecture

> Goal: Understand how the backend (`api/`) is structured, how requests flow through the system, and where each piece lives.

---

## 1. The Big Picture: Monorepo Layout

This project is a **Turborepo** monorepo managed by **Bun workspaces**.

```
car/
├── app/                    # Expo (React Native + Web) — frontend
├── api/                    # Elysia backend — THIS IS OUR FOCUS
├── web/                    # Vite marketing site
├── packages/
│   ├── shared/             # Zod schemas, types, utilities (shared contracts)
│   ├── ui/                 # Cross-platform UI primitives
│   └── integrations-ar/    # Argentina-specific provider adapters
├── turbo.json              # Task orchestration (build, lint, test, dev)
└── package.json            # Root workspace definition
```

**Why this matters:**

- Code in `packages/shared` is imported by both `api` and `app` — this guarantees the API and frontend speak the same language.
- Code in `packages/integrations-ar` isolates Argentina-specific side effects (dLocal, Mercado Pago, Didit identity verification, etc.) from the core API.

---

## 2. API Stack Overview (`api/`)

| Layer                 | Technology                             | Purpose                                                        |
| --------------------- | -------------------------------------- | -------------------------------------------------------------- |
| Web framework         | [Elysia](https://elysiajs.com)         | Fast Bun-native HTTP server                                    |
| Validation            | Elysia `t` + Zod                       | Type-safe request/response validation                          |
| Database ORM          | Drizzle ORM + PostGIS                  | Type-safe SQL, geospatial queries                              |
| Auth library          | Better Auth                            | Session-based auth with social login (Google, Apple, Telegram) |
| WebSockets            | Elysia built-in                        | Real-time chat between driver and passenger                    |
| Payments              | dLocal (primary), Mercado Pago, Stripe | Argentina-first payment processing                             |
| Identity verification | Didit (primary), Manual review         | KYC / driver license verification                              |
| Analytics             | PostHog                                | Event tracking, feature flags                                  |

---

## 3. Request Lifecycle: How a Request Flows

Let's trace a real request through the system using **POST /rides** (publish a new trip) as our example.

### Step-by-step flow:

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │───▶│   Elysia    │───▶│   Routes    │───▶│   Service   │
│  (app/web)  │    │   Server    │    │  (routes.ts)│    │  (service.ts│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                    ┌─────────────────────────┘
                                    ▼
                              ┌─────────────┐    ┌─────────────┐
                              │   Drizzle   │───▶│  PostgreSQL │
                              │  (lib/db)   │    │  + PostGIS  │
                              └─────────────┘    └─────────────┘
```

**Detailed walkthrough:**

1. **Request hits Elysia** (`api/src/index.ts`)

   ```ts
   const app = await createApiApp({ bootstrapDatabase: true });
   app.listen({ hostname: '0.0.0.0', port: 3007 });
   ```

2. **CORS + Swagger + Middleware are applied** (`api/src/app.ts`)
   - CORS allows requests from `app` and `web` origins
   - Swagger generates interactive docs at `/docs`
   - Request logging (dev only) and error capture are attached

3. **Route matching** — Elysia prefixes routes:

   ```ts
   .use(ridesRoutes)  // prefix: /rides
   ```

4. **Auth check in the route** (`api/src/modules/rides/routes.ts`):

   ```ts
   const actorUserId = await resolveSessionUserId(request);
   if (!actorUserId) return status(401, { message: 'Unauthorized' });
   ```

   The session comes from Better Auth cookies/tokens.

5. **Validation** — Elysia's `t` object validates the body:

   ```ts
   body: t.Object({
     originCity: t.String({ minLength: 2 }),
     destinationCity: t.String({ minLength: 2 }),
     seatPriceArsCents: t.Number({ minimum: 1 }),
     availableSeats: t.Number({ minimum: 1, maximum: 8 }),
   });
   ```

6. **Business logic** — The route handler checks if the user can publish:
   - Feature flag check (`enableRidePublishFlow`)
   - Driver verification check (`computeCanDrive`)
   - Schema validation with Zod from `@car/shared`

7. **Data access** — Could be Drizzle ORM or raw SQL (both available):

   ```ts
   // Drizzle ORM (type-safe)
   import { db } from '../../lib/db';
   await db.insert(rides).values({ ... });

   // Raw SQL (for complex geospatial queries)
   import { sql } from '../../lib/db';
   const results = await sql`SELECT ... ST_DWithin(...)`;
   ```

8. **Response** — JSON goes back through Elysia, logging middleware captures timing.

---

## 4. Module Structure: How Code Is Organized

Every domain in `api/src/modules/` follows a consistent pattern:

```
api/src/modules/
├── auth/
│   ├── routes.ts          # HTTP route definitions (Elysia)
│   ├── service.ts         # Business logic helpers
│   ├── better-auth.ts     # Better Auth instance config
│   ├── plugin.ts          # Better Auth Elysia plugin
│   ├── telegram-oidc.ts   # Telegram-specific auth flow
│   └── twilio-verify.ts   # SMS/WhatsApp OTP
├── rides/
│   └── routes.ts          # Ride listing, publishing, geospatial search
├── payments/
│   ├── routes.ts          # Payment + webhook endpoints
│   ├── payment.service.ts # Orchestration layer
│   ├── dlocal.service.ts  # dLocal-specific logic
│   ├── dlocal.repository.ts # DB operations for payments
│   └── dlocal.webhook.handler.ts # Webhook processing
├── chat/
│   ├── routes.ts          # Send/receive messages
│   ├── service.ts         # Message persistence
│   ├── crypto.ts          # E2E encryption helpers
│   └── storage.ts         # File upload (R2) handling
├── verification/
│   ├── routes.ts          # Start/check verification sessions
│   └── service.ts         # Can-drive / verification logic
├── notifications/
│   ├── routes.ts
│   ├── service.ts
│   ├── email-provider.ts
│   ├── push-provider.ts
│   └── catalog.ts         # Event definitions
├── health/
│   └── routes.ts          # Health check endpoint
├── car-catalog/
│   ├── routes.ts
│   └── service.ts
├── waitlist/
│   ├── routes.ts
│   ├── service.ts
│   └── types.ts
└── ws/
    └── register.ts        # WebSocket registration for real-time chat
```

**Pattern to remember:**

- `routes.ts` = HTTP interface (Elysia routes + validation)
- `service.ts` = Business logic (pure-ish functions, no HTTP)
- Integration-specific files = Anything touching an external API (dLocal, Didit, Twilio, etc.)

---

## 5. The Database Layer: Drizzle + PostGIS

### Schema definition (`api/src/db/schema.ts`)

All tables are defined as TypeScript objects using Drizzle ORM:

```ts
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  email: varchar('email', { length: 120 }).notNull().unique(),
  verificationStatus: verificationStatusEnum('verification_status').notNull().default('unverified'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

**Key concepts:**

- Every column is typed — no raw SQL strings in your business code
- Enums are PostgreSQL-native enums (`pgEnum`)
- Custom types exist for PostGIS geographies:
  ```ts
  const geographyPoint = customType<{ data: { longitude: number; latitude: number } }>({...});
  ```

### Migrations (`api/src/db/migrations/`)

Migrations are SQL files generated by Drizzle Kit. They are numbered sequentially:

```
0000_initial.sql
0001_verification_sessions.sql
0002_car_catalog.sql
...
0008_waitlist_contacts.sql
```

Run with: `bun run db:migrate`

### DB connection (`api/src/lib/db.ts`)

```ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const queryClient = postgres(env.DATABASE_URL);
export const db = drizzle(queryClient);
export { sql } from 'drizzle-orm'; // raw SQL tagged template
```

You have **two tools**:

1. `db` — Drizzle ORM for type-safe queries
2. `sql` — Raw SQL for complex expressions (especially PostGIS)

---

## 6. Shared Contracts: `@car/shared`

This package is the **contract layer** between frontend and backend. It prevents drift.

### What's inside:

```
packages/shared/src/
├── schemas/
│   ├── auth.ts           # signInSchema, signUpSchema, phoneOtpSendSchema, ...
│   ├── rides.ts          # ridePublishSchema
│   ├── payments.ts       # Payment DTOs
│   ├── verification.ts   # Verification schemas
│   ├── chat.ts           # Chat schemas
│   ├── car-catalog.ts    # Car catalog schemas
│   └── phone.ts          # Phone normalization schemas
├── types/
│   ├── domain.ts         # Core domain types (User, Ride, Booking, ...)
│   └── feature-flags.ts  # Feature flag definitions
└── utils/
    ├── money.ts          # Money arithmetic helpers
    └── phone.ts          # Phone normalization utilities
```

**Example from `packages/shared/src/schemas/rides.ts`:**

```ts
import { z } from 'zod';

export const ridePublishSchema = z.object({
  originCity: z.string().min(2),
  destinationCity: z.string().min(2),
  departureAt: z.string().datetime(),
  availableSeats: z.number().int().min(1).max(8),
  seatPriceArsCents: z.number().int().min(1),
});

export type RidePublishInput = z.infer<typeof ridePublishSchema>;
```

The API imports this schema and uses it for body validation. The app imports it to know what shape to send. **One source of truth.**

---

## 7. Argentina Integrations: `@car/integrations-ar`

This package isolates all Argentina-specific third-party interactions:

```
packages/integrations-ar/src/
├── dlocal/               # Payments (payins + payouts + webhooks)
├── mercadopago/          # Mercado Pago checkout + webhooks
├── stripe/               # Stripe fallback
├── didit/                # Identity verification (KYC, driver license)
├── api-ninjas/           # Car catalog data import
├── twilio-verify/        # (via api/src/modules/auth/twilio-verify.ts)
├── evolution/            # WhatsApp Business API (waitlist messages)
├── whatsapp/             # WhatsApp deep-link generation
├── email-otp/            # Email OTP service
├── notifications/        # Expo push notifications
└── verification/         # Manual verification workflows
```

**Rule from AGENTS.md:** _"Keep provider-specific side effects isolated in `@car/integrations-ar`, not hardcoded in `api` or `app`."_

This means:

- If Mercado Pago changes their API, you change code in one place.
- If you expand to another country, you can add a new integration package without touching core business logic.

---

## 8. Auth Architecture: Better Auth

Auth is not built from scratch — it uses [Better Auth](https://www.better-auth.com), an open-source auth framework.

### How it works:

1. **Better Auth instance** (`api/src/modules/auth/better-auth.ts`) configures:
   - Database adapter (Drizzle)
   - Social providers (Google, Apple, Telegram)
   - Session strategy
   - Email/password

2. **Elysia plugin** (`api/src/modules/auth/plugin.ts`) mounts Better Auth's internal routes:

   ```ts
   .use(betterAuthPlugin)  // handles /api/auth/* internally
   ```

3. **Custom routes** (`api/src/modules/auth/routes.ts`) add:
   - `/auth/login` — email/password with auto-signup
   - `/auth/register` — full registration with DNI/phone
   - `/auth/profile` — profile updates
   - `/auth/phone/send-otp` — Twilio SMS/WhatsApp OTP
   - `/auth/telegram` — Telegram OIDC flow
   - `/auth/google`, `/auth/apple` — Social login initiation

4. **Session resolution** (used in any route):
   ```ts
   const session = await auth.api.getSession({ headers: request.headers });
   const userId = session?.user.id;
   ```

---

## 9. Configuration: Environment Variables

All env vars are centralized in `api/src/config/env.ts`.

**What's special about it:**

- Loads `.env` and `.env.local` automatically
- **Validates every variable with Zod** — the server won't start if config is wrong
- Treats empty strings as `undefined` to prevent placeholder values from passing
- Exposes a typed `env` object used everywhere:
  ```ts
  import { env } from './config/env';
  console.log(env.API_PORT); // number, guaranteed
  console.log(env.DATABASE_URL); // string, guaranteed present
  ```

**Key env categories:**
| Prefix | Purpose |
|--------|---------|
| `DATABASE_URL`, `REDIS_URL` | Infrastructure |
| `BETTER_AUTH_*` | Auth configuration |
| `DLOCAL_*` | Payment provider |
| `DIDIT_*` | Identity verification |
| `TWILIO_*` | SMS/WhatsApp |
| `POSTHOG_*` | Analytics |
| `CHAT_R2_*` | File storage for chat |

---

## 10. Feature Flags

The app uses **PostHog** for feature flags. Example from rides:

```ts
const publishEnabled = await getApiBooleanFeatureFlag('enableRidePublishFlow', actorUserId);
if (!publishEnabled) {
  return status(503, { message: 'Ride publish flow is temporarily disabled' });
}
```

This lets you:

- Gradually roll out features
- Kill-switch broken features without deploying
- A/B test flows

---

## 11. WebSockets: Real-Time Chat

When a booking is confirmed, driver and passenger need a chat. This uses Elysia's built-in WebSocket support.

File: `api/src/modules/ws/register.ts`

```ts
app.ws('/ws/chat/:threadId', {
  async beforeHandle({ params, request }) {
    /* auth check */
  },
  message(ws, message) {
    /* broadcast to thread members */
  },
});
```

Messages are **end-to-end encrypted** on the client, but the server stores encrypted blobs for delivery and audit.

---

## Knowledge Check

Before you move to Lesson 2, make sure you can answer these:

1. **Why does the API import schemas from `@car/shared` instead of defining them locally?**
2. **What is the difference between `db` and `sql` from `api/src/lib/db.ts`? When would you use each?**
3. **If you need to integrate a new Brazilian payment provider, where does that code go?**
4. **What happens if `DATABASE_URL` is missing when the server starts?**
5. **How does the `/rides/nearby` endpoint use PostGIS?**
6. **What is the purpose of `api/src/config/env.ts`? Why not just use `process.env` directly?**

---

## Next Lesson Preview

**Lesson 2: Building Your First Module**
We will add a new domain module following the existing patterns: schema → shared schema → route → integration. You'll implement a `reviews` system where passengers rate drivers after a trip.

---

## Quick Reference Cheat Sheet

| Task                 | Command                           |
| -------------------- | --------------------------------- |
| Start API dev server | `bun run dev:api`                 |
| Run migrations       | `bun run db:migrate`              |
| Generate migration   | `cd api && bun run db:generate`   |
| Type check           | `bun run typecheck`               |
| Lint                 | `bun run lint`                    |
| Run API tests        | `bun run test:api`                |
| View API docs        | Open `http://localhost:3007/docs` |

| File                               | Purpose                                         |
| ---------------------------------- | ----------------------------------------------- |
| `api/src/index.ts`                 | Server bootstrap, graceful shutdown             |
| `api/src/app.ts`                   | Elysia instance, middleware, route registration |
| `api/src/config/env.ts`            | Environment validation                          |
| `api/src/lib/db.ts`                | Database connection (Drizzle + postgres.js)     |
| `api/src/db/schema.ts`             | All table definitions                           |
| `packages/shared/src/schemas/*.ts` | Input/output contracts                          |
| `packages/integrations-ar/src/`    | Argentina third-party integrations              |
