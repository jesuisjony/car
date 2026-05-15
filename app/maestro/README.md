# Native E2E (Maestro)

This folder contains native mobile E2E flows for the Expo app.

## Prerequisites

1. Install Maestro CLI:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

2. Export your app id. For Expo Go this is usually `host.exp.Exponent`.

```bash
export MAESTRO_APP_ID=host.exp.Exponent
```

3. Start the app on a simulator/emulator.

## Commands

From the repository root:

```bash
bun run test:e2e:native
```

Or from the app workspace:

```bash
bun run test:e2e:native
bun run test:e2e:native:auth
```

## Flows

- `auth-sign-in.yaml`: login flow
- `navigation-rides.yaml`: switch to rides tab and validate rides screen
- `logout.yaml`: logout and return to sign-in
