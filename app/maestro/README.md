# Native E2E (Maestro)

This folder contains native mobile E2E flows for the Expo app.

## Prerequisites

1. Install Maestro CLI:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

2. Export your app id and deep-link base. For Expo Go this is usually
   `host.exp.Exponent` on iOS and `host.exp.exponent` on Android. For a dev
   client, use the app bundle/package id.

```bash
export MAESTRO_APP_ID=host.exp.Exponent
export MAESTRO_DEEP_LINK_BASE=car://
```

3. Start the app on a simulator/emulator. For Expo Go, set
   `MAESTRO_DEEP_LINK_BASE` to the running Expo URL with the router separator,
   for example `exp://127.0.0.1:8083/--`.

## Commands

From the repository root:

```bash
bun run test:e2e:native
```

Or from the app workspace:

```bash
bun run test:e2e:native
bun run test:e2e:native:ios
bun run test:e2e:native:android
bun run test:e2e:native:auth
```

## Flows

- `auth-sign-in.yaml`: passenger login flow using seeded demo credentials
- `navigation-trips.yaml`: tab navigation smoke across explore, trips, and messages
- `passenger-request.yaml`: passenger request/results flow
- `driver-offer.yaml`: verified driver offer entry flow
- `profile-wallet.yaml`: profile language and wallet surfaces
- `logout.yaml`: logout and return to unauthenticated request mode
- `sandbox-providers.yaml`: opt-in provider boundary smoke for sandbox runs
