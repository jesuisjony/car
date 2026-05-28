# PostHog Tracking Plan

Last reviewed: 2026-05-26 (PostHog bus + waitlist events + failure paths added)

## Free Tier Budget

PostHog Cloud's free tier currently includes 1M product analytics events, 1M
feature flag requests, 100K exceptions, 5K web session recordings, 2.5K mobile
session recordings, 1 project, 1-year retention, unlimited team members, and
community support. Support is still marked beta and is available through the
embeddable widget and unified inbox.

Sources:

- https://posthog.com/pricing
- https://posthog.com/docs/product-analytics
- https://posthog.com/docs/error-tracking
- https://posthog.com/docs/feature-flags
- https://posthog.com/docs/support

## Event Rules

- Track high-signal product actions, not every tap.
- Keep page and screen views automatic unless a view starts a core conversion funnel.
- Include `environment` on emitted events so dashboards can filter `development` and `production`
  traffic in the same PostHog project.
- Never send DNI, phone numbers, payment provider tokens, raw emails, addresses, or chat message
  bodies as event properties.
- Prefer booleans and counts over sensitive raw values, such as `hasPhone` instead of `phone`.
- Use backend events for trusted conversion states: account creation, verification, ride publish,
  payment, payout, webhook, and support-critical failures.
- Use client events for intent and UI funnel steps: sign-in start, sign-up step completion, screen
  view, selected auth provider, and form submission attempts.
- Prefer camelCase for event property names in new code (for consistency with the JS/TS client). A small
  number of early bus events use snake_case (`origin_provided`, `result_count`, etc.); these are left
  as-is to avoid breaking any dashboards that already reference them.

## Core Events

| Event                                       | Surface | Why it matters                                   | Key properties                                       |
| ------------------------------------------- | ------- | ------------------------------------------------ | ---------------------------------------------------- |
| `waitlist lead submitted`                   | API     | Earliest demand signal and city expansion input. | `source`, `hasCity`, `hasPhone`, `hasName`           |
| `user registered`                           | API     | Account creation conversion.                     | `authProvider`, `hasPhoneNumber`                     |
| `user logged in`                            | API     | Activation and retention.                        | `authProvider`                                       |
| `entry account sign up completed`           | App     | Client funnel completion before app entry.       | `source`                                             |
| `entry account sign in completed`           | App     | Returning-user entry.                            | `source`                                             |
| `phone otp sent`                            | App     | Phone verification funnel start.                 | `source`, `channel`                                  |
| `phone otp verified`                        | App     | Trust funnel progress.                           | `source`, `channel`                                  |
| `verification started`                      | API     | KYC/driver trust funnel start.                   | `provider`, `purpose`, `hasArgentineDriversLicense`  |
| `mercadopago oauth started`                 | API     | Mercado Pago identity path start.                | `provider`, `providerEnvironment`                    |
| `mercadopago identity validation completed` | API     | Best-effort DNI/name validation outcome.         | `provider`, `providerEnvironment`, `result`          |
| `didit capacity exceeded`                   | API     | Monthly free Didit quota guard.                  | `provider`, `quota`                                  |
| `kyc waitlist lead submitted`               | API     | Authenticated KYC-specific waitlist demand.      | `source`, `reason`, `status`                         |
| `kyc session created`                       | API     | Didit session creation success.                  | `provider`                                           |
| `kyc webhook processed`                     | API     | Verification provider completion signal.         | `provider`, `signatureVerified`, `isTestWebhook`     |
| `manual driver license submitted`           | API     | Manual trust/safety workload.                    | `status`, `canDrive`                                 |
| `rides searched`                            | API     | Marketplace demand and liquidity signal.         | `radiusMeters`, `resultCount`, `hasLimit`            |
| `ride created`                              | API     | Marketplace supply signal.                       | `originCity`, `destinationCity`, `seatPriceArsCents` |
| `checkout created`                          | API     | Monetization funnel start.                       | `quantity`, `unitPriceArsCents`                      |
| `payment webhook received`                  | API     | Provider-side payment confirmation path.         | `provider`, `signatureVerified`                      |
| `payment webhook rejected`                  | API     | Security and integration health.                 | `provider`, `signatureVerified`                      |
| `api request failed`                        | App     | Client-visible API failure rate.                 | `path`, `method`, `statusCode`                       |

### Bus & Experimental Flows (added 2026-05)

| Event                                         | Surface | Why it matters                                                      | Key properties                                                                         |
| --------------------------------------------- | ------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `bus trips searched`                          | API     | Demand signal for experimental bus-ticket discovery                 | `provider`, `origin_provided`, `destination_provided`, `date_provided`, `result_count` |
| `bus trips blocked by feature flag`           | API     | Measures `busTrips` flag effectiveness                              | `provider`                                                                             |
| `bus price reference requested`               | API     | Price transparency / comparison intent                              | `provider`, `origin_provided`, `destination_provided`, `date_provided`, `result_count` |
| `bus price reference blocked by feature flag` | API     | Measures `busTrips` flag on price reference flow                    | `provider`                                                                             |
| `bus trips search failed`                     | API     | Reliability of P10 provider integration                             | `provider`                                                                             |
| `bus price reference search failed`           | API     | Reliability of P10 provider integration                             | `provider`                                                                             |
| `waitlist form submitted`                     | Web     | Intent to join waitlist (hero + contact surfaces)                   | `form`, `has_city`, `has_phone`, `has_message`                                         |
| `waitlist form succeeded` / `failed`          | Web     | Conversion funnel for waitlist leads                                | `form`                                                                                 |
| `waitlist form rejected`                      | Web     | Validation / UX friction on waitlist form                           | `form`, `reason`                                                                       |
| `kyc entry opened`                            | App     | Entry into identity or driver-license verification                  | `entryPoint`, `purpose`                                                                |
| `kyc verification method selected`            | App     | Choice between Mercado Pago and Didit; driver license is Didit-only | `entryPoint`, `purpose`, `method`                                                      |
| `kyc dni submitted`                           | App     | Mercado Pago DNI step attempt                                       | `entryPoint`, `dniLength`                                                              |
| `kyc fallback shown`                          | App     | Mercado Pago fallback to Didit                                      | `fromProvider`, `toProvider`, `reason`                                                 |
| `kyc didit waitlist joined`                   | App     | User joins authenticated KYC waitlist                               | `entryPoint`, `status`                                                                 |

## First-Stage Product Metrics

- Waitlist leads by source and city.
- Waitlist lead conversion rate from landing page visits.
- Account registration conversion rate.
- Sign-in success and API failure rates.
- Phone OTP send-to-verify conversion rate by channel.
- KYC method choice, Mercado Pago validation success/fallback rate, Didit start-to-processed rate.
- Manual review volume and approval rate.
- Nearby ride searches, no-result rate, and result-count distribution.
- Published rides by route, price band, and driver eligibility status.
- Checkout creation count, payment webhook success count, rejected webhook count.
- Exceptions by route, service, and release environment.
- Bus ticket search and price-reference volume + success rate (P10 vs demo).
- Waitlist form submission → success conversion rate by surface (`hero_waitlist` vs `contact`).

## Investor Metrics

- Demand: weekly waitlist leads, city concentration, and route intent.
- Activation: registered users, verified phone users, KYC-started users, KYC-approved users.
- Marketplace liquidity: searches, no-result rate, published rides, route coverage, seats offered.
- Monetization: checkouts created, completed payment webhooks, gross booking value proxy from seat
  price and quantity.
- Trust and safety: manual reviews pending/approved/rejected, webhook rejection rate, exception rate
  on verification and payment flows.
- Retention: weekly active users, returning users, screen/session activity, repeated searchers, and
  repeated ride publishers once real ride persistence is live.

## Feature Flag Created In PostHog

| Flag       | Runtime           | Default rollout | Purpose                                                                                             |
| ---------- | ----------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| `busTrips` | Client and Server | 100%            | Gate bus-ticket discovery, price reference, and bus entry points while provider behavior is tested. |

## Dashboard Plan

Create these PostHog dashboards after live traffic starts:

- Acquisition: landing visits, waitlist leads, leads by city, lead conversion.
- Activation: registrations, logins, phone verification, KYC starts and completions.
- Marketplace: searches, no-result searches, ride publishes, top routes.
- Trust and payments: KYC webhook outcomes, manual review load, checkouts, payment webhooks.
- Reliability: API request failures, exceptions by route, webhook rejection events.
- Bus & waitlist experiments: bus searches + price references (success/failure by provider), waitlist form funnel by surface (`hero_waitlist` vs `contact`).

## User-Side Setup

1. Put the same PostHog project token in `POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_KEY`, and
   `VITE_PUBLIC_POSTHOG_TOKEN`.
2. Keep `POSTHOG_HOST`, `EXPO_PUBLIC_POSTHOG_HOST`, and `VITE_PUBLIC_POSTHOG_HOST` pointed at the
   correct cloud region, currently `https://us.i.posthog.com` for this project.
3. Set `POSTHOG_ENVIRONMENT`, `EXPO_PUBLIC_POSTHOG_ENVIRONMENT`, and
   `VITE_PUBLIC_POSTHOG_ENVIRONMENT` to `development` locally and `production` in hosted production.
4. Build dashboard filters and breakdowns around the `environment` event property when comparing
   local development traffic with production traffic.
5. Keep only `busTrips` as a PostHog feature flag. Product flows such as rides, KYC, and dLocal
   payments should emit analytics but should not be gated by PostHog flags.
6. Keep session replay off or sampled low on mobile until the free recording budget is needed for a
   specific support or onboarding investigation.
7. Use billing limits in PostHog before increasing rollout or enabling high-volume captures.
