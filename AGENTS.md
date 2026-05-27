# Codex Instructions

## Project Goal

Build a peer-to-peer ride-sharing platform with Argentina-first flows and low fixed costs.

## Stack

- Monorepo manager: Turborepo + Bun workspaces.
- `app`: Expo app for mobile and web.
- `api`: Elysia backend with Drizzle/PostGIS.
- `web`: Vite marketing site.
- `packages/shared`: shared contracts, schemas, and types.
- `packages/ui`: cross-platform UI primitives.
- `packages/integrations`: provider adapters organized to support multiple countries over time.

## Coding Rules

- Use strict TypeScript.
- Avoid `any` unless explicitly justified.
- Validate API boundary input with Zod.
- Keep code, comments, and docs in English.
- Prefer contracts from `@car/shared` over duplicate local types.
- Keep provider-specific side effects isolated in `@car/integrations`.
- Never commit secrets or real credentials.

## Architecture Preferences

- Maximize code sharing through Expo Router and shared packages.
- Keep API modules organized by domain, such as `auth`, `rides`, `payments`, `ws`, and `health`.
- Payments default to dLocal for payins and payouts; Mercado Pago and Stripe are legacy/non-default integrations.
- Country-specific features belong in `@car/integrations` using modular country/provider folders, not hardcoded in `api` or `app`.
- Manual verification workflows for DNI, selfie, vehicle, and plate review must remain explicit and auditable.

## Internationalization (i18n)

- Supported languages: `es-AR` (default, Argentine Spanish), `en-US`, `pt-BR`, `ru`.
- Translation files live in `app/src/i18n/locales/`.
- Always use `useTranslation()` + `t('key.path')` for user-facing strings.
- First-run language is detected from device via `expo-localization` with smart fallback to `es-AR`.
- User can change language in Profile → Settings (persisted locally + to server via `/auth/profile`).
- Number/date formatting must go through `getCurrentNumberLocale()` / helpers in `src/lib/i18n/format.ts` — never hardcode `'es-AR'`.
- When adding new strings, add them to **all four** locale files (Spanish source of truth first).
- PrimaryButton and other shared UI components should accept `loadingLabel` / labels as props instead of hardcoding Spanish.
- Pluralization is configured (one/few/many/other for Russian). Use keys like `trips.count_one`.
- Current state (as of late May 2026): Core infrastructure + login sync + formatting + shared contract are solid. String extraction is still partial (core navigation + profile + auth basics are translated; most flows are not yet). Treat large extraction as a dedicated follow-up effort.

## Delivery Checklist

Before finishing meaningful code changes, run the relevant subset of:

- `bun run lint`
- `bun run typecheck`
- `bun run build`

Also update `.env.example`, README, and migrations when the change requires it.

## Codex Skills

Use these installed Codex skills when the user asks for the matching workflow:

- `$car-feature-bootstrap`: production-ready feature slices.
- `$car-ar-integration`: Argentina-specific provider integrations.
- `$github-issue-draft`: structured GitHub issue drafting.
- `$github-repo-scaffold`: GitHub repository support files.
- `$git-pr-command`: PR command generation from git history and diffs.

For Render deployment and operations, install Render's official skill pack locally with `render skills install` and use these when relevant:

- `$render-deploy`: deploy or update the Render backup API service from `render.yaml`.
- `$render-blueprints`: validate and refine Render Blueprints, preview environments, and service wiring.
- `$render-debug`: diagnose failed Render builds, startup errors, and runtime misconfiguration.
- `$render-monitor`: inspect Render deployment health, logs, and runtime signals.
- `$render-mcp`: use Render's MCP server for direct infrastructure inspection when credentials are configured locally.
