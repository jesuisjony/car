# Cursor Project Instructions

## Goal

Build a carpooling platform with Argentina-first flows and low fixed costs.

## Repository Layout

- `app`: Expo app (mobile + web)
- `api`: Elysia API with Drizzle/PostGIS
- `web`: Marketing site for Cloudflare Pages
- `packages/shared`: contracts/schemas/types
- `packages/ui`: cross-platform UI primitives
- `packages/integrations`: Mercado Pago, Stripe fallback, manual transfers, WhatsApp links, OTP, manual verification, Expo notifications

## Coding Conventions

- All code, comments, and docs in English.
- Prefer small pure functions and explicit return types for exported APIs.
- Keep provider-specific side effects isolated to integration modules.
- Keep integrations country-modular under `packages/integrations` so adding new countries does not require new top-level packages.
- Never leak secrets into source code or committed files.

## Delivery Checklist for PRs

- `bun run lint`
- `bun run typecheck`
- `bun run build`
- Update `.env.example` and README when env variables change
- If database changes, include Drizzle migration and note PostGIS impact
