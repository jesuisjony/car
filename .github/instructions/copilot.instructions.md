# Copilot Project Instructions

## Stack

- Monorepo manager: Turborepo + Bun workspaces.
- App folders: `app` (Expo mobile + web), `api` (Elysia backend), `web` (Vite marketing site).
- Shared packages: `packages/shared`, `packages/ui`, `packages/integrations`.

## Rules

- Use strict TypeScript and avoid `any` unless explicitly justified.
- Validate input with Zod at API boundaries.
- Keep all business logic in English and comments in English.
- Prefer reusable contracts from `@car/shared` over duplicate local types.
- For country-specific features, add adapters in `@car/integrations` using modular country/provider folders instead of hardcoding providers inside `api` or `app`.

## Architecture Preferences

- Mobile and web user app must maximize code sharing through Expo Router and shared packages.
- API remains modular by domain (`auth`, `rides`, `payments`, `ws`, `health`).
- Payments default to Mercado Pago; Stripe is fallback.
- Manual verification workflows (DNI/selfie/vehicle/plate) must stay explicit and auditable.

## Internationalization

- Supported languages: es-AR (default), en-US, pt-BR, ru.
- Use `t('key')` from `useTranslation()` for all UI copy.
- Formatting must go through the i18n helpers.
- Keep all 4 locale files in sync.

## Quality Bar

- Keep changes scoped and maintain backward compatibility for API contracts when possible.
- Add test placeholders when adding major new modules.
- Update README and env docs for any new integration.
