# Bootstrap Prompt

Create a production-ready feature slice for this monorepo while respecting existing architecture:

1. Define contracts in `packages/shared` first.
2. Implement provider adapters in `packages/integrations-ar` if external systems are needed.
3. Implement backend route/service in `api` using Elysia + Zod validation.
4. Consume API in `app` and optionally in `web`.
5. Keep low-cost and Argentina-first constraints visible in UX copy and business rules.
6. Provide migrations if schema changes are required.

Always return:

- files changed,
- env variables added/modified,
- local commands to test,
- risk notes (payments, trust/safety, geospatial logic).
