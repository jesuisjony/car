# AR Integrations Prompt

Implement a new Argentina-specific integration using this contract style:

- Add types and validation schemas in `packages/shared` when shared externally.
- Add provider adapter in `packages/integrations-ar/<feature>` with pure input/output functions.
- Add API endpoint in `api/src/modules/<domain>/routes.ts` and keep provider details out of route handlers where possible.
- Add app-facing utility or hook in `app/src/lib` for consumption.
- Document required env variables in `.env.example`.

Security requirements:

- Verify webhook signatures.
- Ensure idempotency keys for payment updates.
- Log audit-friendly metadata for manual reviews.
