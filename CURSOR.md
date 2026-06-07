# Cursor project instructions

Canonical AI guidance for this repo. Cursor loads the same content automatically from [`.cursor/rules/car-project.mdc`](.cursor/rules/car-project.mdc).

Source inputs: [`.github/instructions/cursor.instructions.md`](.github/instructions/cursor.instructions.md), [`.github/instructions/copilot.instructions.md`](.github/instructions/copilot.instructions.md), and [`AGENTS.md`](AGENTS.md).

## Goal

Build a peer-to-peer ride-sharing / carpooling platform with Argentina-first flows and low fixed costs.

## Repository layout

| Path                    | Role                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `app`                   | Expo app (mobile + web)                                                                                    |
| `api`                   | Elysia API with Drizzle + PostGIS                                                                          |
| `web`                   | Vite marketing site (Cloudflare Pages)                                                                     |
| `packages/shared`       | Contracts, schemas, types                                                                                  |
| `packages/ui`           | Cross-platform UI primitives                                                                               |
| `packages/integrations` | Country/provider adapters (Mercado Pago, Stripe, dLocal, OTP, WhatsApp, verification, notifications, etc.) |

Monorepo: Turborepo + Bun workspaces.

## Coding rules

- Strict TypeScript; avoid `any` unless justified.
- Validate API boundary input with Zod.
- Code, comments, and docs in English.
- Prefer `@car/shared` contracts over duplicate local types.
- Keep provider-specific side effects in `@car/integrations`, not in `api` or `app`.
- Country-specific features use modular folders under `packages/integrations`.
- Never commit secrets or real credentials.
- Prefer small pure functions and explicit return types on exported APIs.

## Architecture

- Maximize sharing via Expo Router and shared packages.
- API modules by domain: `auth`, `trips`, `payments`, `ws`, `health`, etc.
- Payments: **dLocal** is the default for payins/payouts; Mercado Pago and Stripe are legacy/non-default.
- Manual verification (DNI, selfie, vehicle, plate) must stay explicit and auditable.
- i18n: 4 languages (es-AR default). See AGENTS.md section on Internationalization.
- Keep API contract changes backward compatible when possible.

## Local development

```bash
bun run dev:bootstrap   # stack check + migrations + city seed (first-time / after pull)
bun run dev:api         # API only (applies pending migrations on startup)
bun run dev:app
bun run dev:web
bun run dev:demo      # static demo site (fixture data, no API)
```

Database migrations live in `api/src/db/migrations/`. Apply with `bun run db:migrate` or let the API apply them on bootstrap.

## Delivery checklist

Before finishing meaningful changes, run the relevant subset:

- `bun run lint`
- `bun run typecheck`
- `bun run build`

Also update `.env.example`, README, and migrations when the change requires it.

## Codex skills (when relevant)

- `$car-feature-bootstrap` — production-ready feature slices
- `$github-issue-draft` — GitHub issue drafting
- `$github-repo-scaffold` — repo support files
- `$git-pr-command` — PR command from git history

## Render skills (when relevant)

Install Render's official skill pack locally with `render skills install --tool cursor` or `npx skills add render-oss/skills`, then use:

- `render-deploy` — deploy or update the backup API service from `render.yaml`
- `render-blueprints` — validate and refine Blueprints, preview environments, and build filters
- `render-debug` — investigate Render build, startup, and runtime failures
- `render-monitor` — inspect deployment health, logs, and runtime signals
- `render-mcp` — connect Cursor to Render's MCP server for direct infrastructure inspection when credentials are configured locally
