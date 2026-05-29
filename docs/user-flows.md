# User Flows

This document keeps the main product journeys aligned across Paper exports,
Mermaid diagrams, and the monorepo implementation.

Use it as the shared reference when a screen changes, a route is added, or a
backend dependency modifies the user path.

## Flow Index

- Onboarding
- Home
- Publish Trip
- Search & Book
- Driver Verification
- Payment
- Chat

## How To Use This File

Each flow section should stay short and repeat the same structure:

1. A purpose statement
2. A Mermaid diagram
3. Linked screen exports from `docs/screens/`
4. Technical notes for developers

When a flow changes, update the Mermaid logic and the screen links in the same
commit.

## Linking Screen Images

Use relative markdown links so the images render in GitHub:

```md
![Phone entry](./screens/app/app-onboarding-02-phone-entry.png)
![Results state](./screens/app/app-search-book-02-results-list.png)
![Waitlist hero](./screens/web/web-waitlist-01-hero-form.png)
```

Use one image when a single export explains the step. Use multiple images only
when the difference between states matters to the flow, for example empty,
error, review, or confirmation states.

---

## Onboarding

Purpose: capture the minimum information required to enter the product and
establish a verified session.

```mermaid
flowchart TD
  Start([App opened]) --> Welcome[Welcome screen]
  Welcome --> Choice{Existing account?}
  Choice -->|No| SignUp[Name and phone entry]
  Choice -->|Yes| SignIn[Phone sign-in]
  SignUp --> Otp[OTP verification]
  SignIn --> Otp
  Otp --> Profile{Profile complete?}
  Profile -->|No| Basics[Complete basic profile]
  Profile -->|Yes| Home
  Basics --> Home[Home screen]
```

Suggested screens:

- `![Welcome](./screens/app/app-onboarding-01-welcome.png)`
- `![Phone entry](./screens/app/app-onboarding-02-phone-entry.png)`
- `![OTP verification](./screens/app/app-onboarding-03-otp-verification.png)`
- `![Basic profile](./screens/app/app-onboarding-04-basic-profile.png)`

Technical notes:

- Expo routes will typically live under `app/app/(auth)/` and `app/app/(root)/`.
- Session and token logic usually touches `app/src/store/` and `api/src/modules/auth/`.
- Keep onboarding diagrams aligned with any one-field-per-screen decisions from
  `DESIGN.md`.

## Home

Purpose: give the user a clear starting point to search, publish, review trips,
and reach core account actions.

```mermaid
flowchart TD
  Open([Authenticated user opens app]) --> Home[Home dashboard]
  Home --> Search[Search trips]
  Home --> Publish[Publish trip]
  Home --> Inbox[Open chat inbox]
  Home --> Profile[Open profile or settings]
  Search --> Results[Search results]
  Publish --> Draft[Trip draft flow]
  Inbox --> ChatThread[Conversation thread]
```

Suggested screens:

- `![Home dashboard](./screens/app/app-home-01-dashboard.png)`
- `![Home search entry](./screens/app/app-home-02-search-entry.png)`
- `![Home shortcuts](./screens/app/app-home-03-shortcuts.png)`

Technical notes:

- The home flow usually spans the tab layout under `app/app/(root)/(tabs)/`.
- Reusable cards and buttons may live in `packages/ui/`.
- Any personalization or recommendation logic should mention its data source.

## Publish Trip

Purpose: let a driver create a ride offering with route, timing, seats, price,
and vehicle details.

```mermaid
flowchart TD
  Start([Driver chooses Publish]) --> Origin[Select origin]
  Origin --> Destination[Select destination]
  Destination --> Schedule[Pick date and time]
  Schedule --> Seats[Choose seats and price]
  Seats --> Vehicle{Vehicle already registered?}
  Vehicle -->|Yes| Review[Review trip draft]
  Vehicle -->|No| VehicleSetup[Register vehicle details]
  VehicleSetup --> Review
  Review --> Publish[Publish trip]
  Publish --> Confirmation[Trip published confirmation]
```

Suggested screens:

- `![Origin selection](./screens/app/app-publish-trip-01-origin-selection.png)`
- `![Destination selection](./screens/app/app-publish-trip-02-destination-selection.png)`
- `![Schedule](./screens/app/app-publish-trip-03-schedule.png)`
- `![Seats and price](./screens/app/app-publish-trip-04-seats-price.png)`
- `![Review](./screens/app/app-publish-trip-05-review.png)`

Technical notes:

- App routes may live under `app/app/(root)/` or a dedicated publish stack.
- Shared validation and price constraints should come from `packages/shared/`.
- Persisted trip creation logic should mention `api/src/modules/rides/`.

## Search & Book

Purpose: help passengers discover rides, compare options, and request or confirm
their booking.

```mermaid
flowchart TD
  Start([Passenger starts search]) --> SearchForm[Enter origin, destination, date]
  SearchForm --> Results{Trips found?}
  Results -->|No| Empty[Empty state]
  Results -->|Yes| List[Results list]
  List --> Detail[Trip detail]
  Detail --> Seats[Select seats]
  Seats --> Request[Send booking request]
  Request --> PaymentNeeded{Immediate payment required?}
  PaymentNeeded -->|Yes| Checkout[Payment flow]
  PaymentNeeded -->|No| Pending[Await driver confirmation]
  Checkout --> Confirmed[Booking confirmed]
  Pending --> Confirmed
```

Suggested screens:

- `![Search form](./screens/app/app-search-book-01-search-form.png)`
- `![Results list](./screens/app/app-search-book-02-results-list.png)`
- `![Results empty](./screens/app/app-search-book-02-results-list-empty.png)`
- `![Trip detail](./screens/app/app-search-book-03-trip-detail.png)`
- `![Seat selection](./screens/app/app-search-book-04-seat-selection.png)`

Technical notes:

- Route and nearby-search logic may touch `api/src/modules/rides/` and any map
  or geospatial helpers.
- Booking rules should remain consistent with shared schemas.
- If the payment branch changes, update both this section and the Payment flow.

## Driver Verification

Purpose: document the explicit and auditable steps required for identity and
vehicle trust before a driver can publish freely.

```mermaid
flowchart TD
  Start([Driver starts verification]) --> Identity[Choose ID type]
  Identity --> Front[Upload front of document]
  Front --> Back[Upload back of document]
  Back --> Selfie[Capture selfie]
  Selfie --> VehicleDocs[Upload vehicle details]
  VehicleDocs --> Review[Manual review queue]
  Review --> Outcome{Approved?}
  Outcome -->|Yes| Approved[Driver verified]
  Outcome -->|No| Retry[Request corrections]
```

Suggested screens:

- `![ID type](./screens/app/app-verification-01-id-type.png)`
- `![Document front](./screens/app/app-verification-02-document-front.png)`
- `![Selfie capture](./screens/app/app-verification-03-selfie-capture.png)`
- `![Vehicle details](./screens/app/app-verification-04-vehicle-details.png)`
- `![Review pending](./screens/app/app-verification-05-review-pending.png)`

Technical notes:

- This flow should stay aligned with explicit verification policies.
- Backend handling often lives in `api/src/modules/verification/`.
- Provider-specific behavior should stay isolated from app route logic.

## Payment

Purpose: show how a passenger completes payment and how the system handles
success, pending, and failure states.

```mermaid
flowchart TD
  Start([Booking enters payment]) --> Method[Choose payment method]
  Method --> Provider[Redirect or embed provider step]
  Provider --> Result{Provider result}
  Result -->|Approved| Success[Payment success]
  Result -->|Pending| Pending[Payment pending]
  Result -->|Rejected| Failed[Payment failed]
  Success --> Booking[Booking confirmed]
  Pending --> Booking
  Failed --> Retry[Retry or choose another method]
```

Suggested screens:

- `![Payment method](./screens/app/app-payment-01-method-selection.png)`
- `![Provider step](./screens/app/app-payment-02-provider-step.png)`
- `![Payment success](./screens/app/app-payment-03-success.png)`
- `![Payment pending](./screens/app/app-payment-04-pending.png)`
- `![Payment failed](./screens/app/app-payment-05-failed.png)`

Technical notes:

- Payment behavior often spans `api/src/modules/payments/` and `packages/integrations/src/ar/`.
- If webhooks or provider callbacks affect the user path, mention them in the
  notes below the diagram.
- Keep provider names explicit when the branch differs by integration.

## Chat

Purpose: document how passengers and drivers enter conversations, exchange
messages, and recover from blocked or unavailable messaging states.

```mermaid
flowchart TD
  Start([User opens chat]) --> Inbox[Conversation inbox]
  Inbox --> Thread[Open thread]
  Thread --> Send[Send message]
  Send --> Delivery{Delivered?}
  Delivery -->|Yes| Updated[Thread updated]
  Delivery -->|No| Retry[Retry or show error state]
  Updated --> BookingContext[Return to booking or trip context]
```

Suggested screens:

- `![Chat inbox](./screens/app/app-chat-01-inbox.png)`
- `![Conversation thread](./screens/app/app-chat-02-thread.png)`
- `![Send error](./screens/app/app-chat-03-send-error.png)`

Technical notes:

- Real-time behavior may involve `api/src/modules/chat/` and `api/src/modules/ws/`.
- Note any moderation, blocking, or notification dependencies when relevant.
- If push notifications affect the entry path, cross-check with notification docs.

---

## Technical Notes For Developers

Use this section to keep implementation mapping close to the product flow docs.

### What To Record

- Primary Expo route or route group affected by the flow
- Shared UI components or packages used by the flow
- Shared schemas or contracts that define payloads or validation
- Backend modules, providers, or webhooks that can change the flow
- Known edge cases or non-happy-path states that deserve exported screens

### Suggested Mapping Pattern

```md
Technical notes:

- App routes: `app/app/(auth)/phone-verify.tsx`
- Shared contracts: `packages/shared/src/...`
- API module: `api/src/modules/auth/...`
- External dependency: dLocal payin redirect or direct payment flow
- Known edge case: OTP retry cooldown after repeated failures
```

If this file becomes too large, split it into one markdown file per major flow
and keep this file as the index.
