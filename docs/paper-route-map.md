# Paper Route Map

This document is the routing bridge between the Paper file and the codebase.
Its purpose is to define the route architecture for every Paper page before we
start implementing screens, so the screen work follows the real flow structure
instead of growing ad hoc.

This is intentionally route-first. Screen implementation should start only after
this structure is accepted.

## Principles

- Paper pages map to route groups first, then to individual screens.
- Not every Paper frame becomes its own route. Sheets and minor state variants
  stay as overlays or screen states.
- Global overlays, such as payment result sheets, should not be duplicated under
  every flow.
- Logged-out and logged-in entry paths should be represented explicitly in the
  route tree.

## App Route Groups

### Public entry and auth

These routes cover the public browsing path plus account entry.

```text
app/app/
  index.tsx
  (auth)/
    _layout.tsx
    sign-in.tsx
    sign-in-email.tsx
    sign-in-password.tsx
    sign-up.tsx
    sign-up-name.tsx
    sign-up-email.tsx
    sign-up-phone.tsx
    sign-up-code.tsx
    sign-up-password.tsx
```

### Request a Trip

This is the main logged-out discovery and logged-in passenger flow.

```text
app/app/
  request/
    _layout.tsx
    index.tsx
    calendar.tsx
    origin.tsx
    destination.tsx
    results.tsx
    [tripId].tsx
    driver-profile.tsx
    baggage.tsx
    payment-method.tsx
    status.tsx
    rating.tsx
```

Paper mapping:

- `04 · Request a Trip` -> `request/index.tsx`
- `04a · Próximo viaje · Detalle` -> state or detail variant of `request/[tripId].tsx`
- `04b · Solicitar · Calendario` -> `request/calendar.tsx`
- `04c · Solicitar · Origen` -> `request/origin.tsx` or sheet variant
- `04d · Solicitar · Destino` -> `request/destination.tsx` or sheet variant
- `04e · Solicitar · Resultados` -> `request/results.tsx`
- `04f · Solicitar · Detalle` -> `request/[tripId].tsx`
- `04g · Conductor · Perfil público` -> `request/driver-profile.tsx`
- `04h · Solicitar · Equipaje` -> `request/baggage.tsx`
- `04i · Solicitar · Elegir método` -> `request/payment-method.tsx`
- `04j · Solicitar · Estado` -> `request/status.tsx`
- `04k · Calificar persona` -> `request/rating.tsx`

### Onboarding and identity verification

This flow begins after account completion and must support resume-from-last-step.

```text
app/app/
  onboarding/
    _layout.tsx
    license-argentina.tsx
    license-document.tsx
    id-country.tsx
    id-document-type.tsx
    id-front.tsx
    id-back.tsx
    id-selfie.tsx
```

Paper mapping:

- `02 · Licencia Argentina` -> `onboarding/license-argentina.tsx`
- `02a · Licencia · Documento` -> `onboarding/license-document.tsx`
- `02b · ID · País` -> `onboarding/id-country.tsx`
- `02c · ID · Tipo de documento` -> `onboarding/id-document-type.tsx`
- `02d · ID · Frente` -> `onboarding/id-front.tsx`
- `02e · ID · Dorso` -> `onboarding/id-back.tsx`
- `02f · ID · Selfie` -> `onboarding/id-selfie.tsx`
- `02 · Home · Verificación pendiente` -> home/banner state, not a standalone route by default

### Offer a Ride

This is a dedicated driver flow and should not live inside the request route set.

```text
app/app/
  offer/
    _layout.tsx
    index.tsx
    license-front.tsx
    license-back.tsx
    background-check.tsx
    vehicle-brand.tsx
    vehicle-model.tsx
    vehicle-year.tsx
    vehicle-summary.tsx
    license-plate.tsx
    review-pending.tsx
    origin.tsx
    destination.tsx
    stops.tsx
    stop.tsx
    schedule.tsx
    meeting-point.tsx
    seats.tsx
    baggage.tsx
    price.tsx
    pickup-review.tsx
    rating.tsx
    upcoming-trip.tsx
    start-trip.tsx
    start-trip-detail.tsx
```

Sheet candidates from Paper to keep as overlays by default:

- `03j · Ofrecer · Origen sheet`
- `03k · Ofrecer · Destino sheet`
- `03m · Ofrecer · Parada sheet`
- `03o · Ofrecer · Punto de encuentro sheet`
- `03t · Ofrecer · Agregar saldo sheet`
- `03u · Ofrecer · Método de pago sheet`
- `03v · Ofrecer · Agregar tarjeta sheet`
- `03w · Ofrecer · Pago fallido sheet`
- `03x · Ofrecer · Pago procesado sheet`
- `03y · Ofrecer · Datos bancarios sheet`

### Trips and history

This should be owned by authenticated navigation, likely as a tab plus nested details.

```text
app/app/
  (root)/
    (tabs)/
      trips.tsx
  trips/
    [tripId].tsx
    in-progress.tsx
    completed.tsx
    history.tsx
```

Paper mapping:

- `05a · Viajes activos` -> `(root)/(tabs)/trips.tsx`
- `05b · Detalle del viaje` -> `trips/[tripId].tsx`
- `05c · Viaje en curso` -> `trips/in-progress.tsx` or state variant of trip detail
- `05d · Viaje completado` -> `trips/completed.tsx` or post-completion state
- `05e · Historial` -> `trips/history.tsx`

### Payments

Payment settings and wallet belong to a shared authenticated payment surface.

```text
app/app/
  payments/
    _layout.tsx
    wallet.tsx
    wallet-empty-driver.tsx
    methods.tsx
    add-card.tsx
    withdraw.tsx
    withdraw-sent.tsx
    choose-method.tsx
    confirm-payment.tsx
    receipt.tsx
```

### Profile and vehicle

```text
app/app/
  (root)/
    (tabs)/
      profile.tsx
  profile/
    edit.tsx
    verifications.tsx
    verify-phone.tsx
    public-passenger.tsx
    public-driver.tsx
    settings.tsx
    vehicle-summary.tsx
    vehicle-brand.tsx
    vehicle-model.tsx
    vehicle-year.tsx
```

### Messages

Messages should remain isolated enough to support inbox, thread, context, empty,
and action overlays.

```text
app/app/
  messages/
    _layout.tsx
    index.tsx
    [threadId].tsx
    trip-context.tsx
    empty.tsx
```

`08e · Mensajes · Acciones` should be a global action sheet, not its own route.

## Global Overlay Host

These overlays should be implemented once and opened from multiple flows:

- `04i2 · Solicitar · Pago fallido sheet`
- `04i3 · Solicitar · Pago procesado sheet`
- any equivalent payment result sheet from Offer a Ride
- message action sheet
- shared location selection sheets if they are truly overlays in Paper

Recommended implementation shape:

```text
app/src/
  providers/
    AppOverlayProvider.tsx
  components/
    overlays/
      PaymentResultSheet.tsx
      MessageActionsSheet.tsx
      LocationSelectionSheet.tsx
```

## Web Route Groups

`09 · Waitlist Landing` belongs in the Vite marketing app, not Expo Router.

```text
web/src/pages/
  WaitlistLanding.tsx
  About.tsx
  Contact.tsx
```

## Required State Before Screen Work

Before implementing Paper screens, these routing decisions must be treated as
locked enough to code against:

1. Public entry goes through Request a Trip before auth.
2. Account completion hands off to onboarding verification.
3. Onboarding progress must be resumable.
4. Offer a Ride is a distinct driver flow.
5. Payment result sheets are shared overlays, not duplicated routes.
6. Waitlist remains separate in `web`.

## Next Step

Once this route map is accepted, the next implementation phase should be:

1. scaffold the route tree without designing new screens yet
2. add resume-state storage for onboarding and offer flows
3. implement Paper screens route group by route group, starting from `01` and `02`
