# API error codes

All HTTP error responses use:

```json
{
  "message": "Human-readable summary",
  "code": "MACHINE_READABLE_CODE",
  "requestId": "optional-correlation-id",
  "issues": "optional structured details (validation, quota, retryAfterSeconds, etc.)"
}
```

## Common codes

| Code                                     | HTTP    | Meaning                                                |
| ---------------------------------------- | ------- | ------------------------------------------------------ |
| `UNAUTHORIZED`                           | 401     | Missing or invalid session                             |
| `VALIDATION_ERROR`                       | 400     | Zod/body validation failed (`issues` has details)      |
| `INTERNAL_SERVER_ERROR`                  | 500     | Unhandled exception                                    |
| `DIDIT_CAPACITY_EXCEEDED`                | 429     | Didit monthly quota full (`issues.quota`)              |
| `EMAIL_OTP_COOLDOWN_ACTIVE`              | 429     | Email OTP resend cooldown (`issues.retryAfterSeconds`) |
| `PAYMENTS_CHECKOUT_DEPRECATED`           | 410     | Legacy Mercado Pago checkout removed                   |
| `TRIP_COORDINATES_REQUIRED`              | 400     | Trip publish missing coordinate pair                   |
| `ADMIN_UNAUTHORIZED` / `ADMIN_FORBIDDEN` | 401/403 | AdminJS gate                                           |

Domain-specific codes live on `ApiError` subclasses in `api/src/lib/http-error.ts`.
