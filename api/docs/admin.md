# Admin privileged actions

AdminJS custom actions in `api/src/modules/admin/actions.ts` are gated by roles from `resources/access.ts`:

- **managerRoles** (`superadmin`, `admin`): most mutating actions
- **allAdminRoles** (+ `moderator`): read-oriented ops such as admin notes
- **superadminRoles** (`superadmin` only): configured on chat resources for decrypt/export

## High-privilege actions

| Action                                                           | Effect                                       | Typical role                |
| ---------------------------------------------------------------- | -------------------------------------------- | --------------------------- |
| `decryptChatMessageAction`                                       | Decrypt a single chat message for moderation | superadmin (resource layer) |
| `exportChatThreadAction`                                         | Legal export of a full booking chat thread   | superadmin (resource layer) |
| `releasePayoutAction`                                            | Release a held driver payout                 | manager                     |
| `revokeUserSessionsAction`                                       | Force logout (delete sessions)               | manager                     |
| `verifyIdentityAction` / `verifyDriverAction`                    | Manual verification overrides                | manager                     |
| `approveUserVerificationAction` / `rejectUserVerificationAction` | KYC decisions                                | manager                     |
| `approveDriverDocumentAction` / `rejectDriverDocumentAction`     | Document review                              | manager                     |
| `hideTripReviewAction` / `restoreTripReviewAction`               | Review moderation                            | manager                     |

All successful mutations run through `createAdminAuditAfterHook` via `resources/helpers.ts` where configured.

## Required audit context

Chat decrypt and legal export require a **reason** string (minimum length enforced in API routes and admin actions). Keep reasons specific and tied to a ticket or legal request id when possible.
