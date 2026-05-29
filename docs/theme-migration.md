# Theme migration inventory

Single source of truth: [`packages/ui/src/theme/tokens.ts`](../packages/ui/src/theme/tokens.ts).

| Status         | Meaning                                                               |
| -------------- | --------------------------------------------------------------------- |
| `done`         | Uses `designTokens` via Tailwind `dark:` and/or `useAppThemeColors()` |
| `integral`     | In scope; migration complete for this route                           |
| `paper-frozen` | Paper offer/request deep flow — light palette re-export only          |

## Consumption rules

- **JSX:** Tailwind + `dark:` (`bg-cream-50 dark:bg-dark-bg`, `dark:bg-dark-surface`, etc.)
- **StyleSheet / native color:** `useAppThemeColors()` from [`app/src/lib/themeColors.ts`](../app/src/lib/themeColors.ts)
- **No new raw hex** outside `tokens.ts`

## Tab stacks

| Route             | Status   |
| ----------------- | -------- |
| `(tabs)/profile`  | done     |
| `(tabs)/messages` | integral |
| `(tabs)/trips`    | integral |
| `(tabs)/explore`  | done     |
| `messages/*`      | integral |
| `trips/*`         | integral |
| `payments/*`      | integral |

## Profile / onboarding / verification

| Route            | Status   |
| ---------------- | -------- |
| `profile/*`      | integral |
| `onboarding/*`   | integral |
| `verification/*` | integral |

## Auth

| Route      | Status                                 |
| ---------- | -------------------------------------- |
| `(auth)/*` | integral (via PaperAuthFlow + screens) |

## Paper (frozen)

| Route                                   | Status       |
| --------------------------------------- | ------------ |
| `request/*` (deep)                      | paper-frozen |
| `offer/*` (deep)                        | paper-frozen |
| `OfferHomeScreen` / `RequestHomeScreen` | done         |

## Shared components

| Component                                                     | Status   |
| ------------------------------------------------------------- | -------- |
| `AppHeader`, `TabBar`, `GlassChrome`                          | done     |
| `OfferTripBanners`, `RequestTripBanners`                      | done     |
| `TripResultRow`, `BusTripResultRow`                           | done     |
| `AppOverlayProvider`, `RequestSheets`, `BusSeatMap`           | integral |
| `PaperAuthFlow`, `PhoneInput`, `NavigationButton`, `RouteMap` | integral |

## QA checklist (light + dark + system)

Manual smoke after theme changes:

- [ ] Tab bar + header on explore, profile, trips, messages, payments
- [ ] One trip detail (`trips/[tripId]`) and wallet screen
- [ ] One auth screen (sign-in) and one onboarding step
- [ ] Home banners on offer/request home shells
- [ ] Calendar/city sheets opened from non-Paper flows (`RequestSheets`)
- [ ] Toggle system theme in profile settings; no flash on cold start (`ThemeProvider`)

## CI guard

[`app/tests/design-tokens.test.ts`](../app/tests/design-tokens.test.ts) fails on new `#RRGGBB` in `app/app` and `app/src` outside paper-frozen paths (`request/*`, `offer/*`, Paper flow files, dev overlay, Didit SDK config).
