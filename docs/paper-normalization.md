# Paper Normalization Matrix

This document turns the raw Paper page inventory into an implementation-ready
normalization pass. Its job is to prevent us from building one-off screens when
the design actually contains repeated templates, modal variants, or minor state
changes of the same surface.

Use this file before mapping Paper frames to Expo Router routes or web pages.
Once a pattern is stable, promote the reusable rule into `DESIGN.md` and map
the route-level decisions into `docs/user-flows.md`.

## Paper QA Rule

Paper is the primary design input, but it is not automatically correct.
Before implementing a frame, do a quick design audit and decide whether the
frame contains an actual product decision or a design mistake that should be
fixed upstream.

Typical Paper errors to catch before coding:

- inconsistent spacing, padding, or alignment compared with sibling screens
- repeated screens that drift visually without a product reason
- conflicting button hierarchy or more than one competing primary action
- components that break the rules in `DESIGN.md`
- modal or sheet behavior that looks like a route by accident, or the reverse
- copy, placeholder, or field choices that conflict with the intended flow
- states that appear visually different but do not represent meaningful logic

Implementation rule: when a frame appears incorrect, do not normalize the error
into the component system. First flag it as a Paper issue, then decide whether
to fix the design, ignore a cosmetic inconsistency temporarily, or encode a
real variant because the product behavior truly differs.

## Classification Model

Every Paper frame should be classified as one of these types before coding:

- `canonical-screen`: a unique screen with its own route responsibility
- `template-instance`: a screen using an existing layout template with changed
  field label, copy, or data source
- `modal-or-sheet`: an overlay entered from another screen, not a primary route
- `state-variant`: a loading, empty, success, pending, failure, or review state
  of an existing screen

## Canonical Screen Families

| Family                      | Inventory examples                                                                                                                                                                      | Default classification                                              | Likely reusable building blocks                                                             |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Entry step screen           | `Login · Email`, `Login · Contraseña`, `Cuenta · Nombre`, `Cuenta · Email`, `Cuenta · Teléfono`, `Cuenta · Código`, `Cuenta · Contraseña`                                               | template-instance                                                   | `StepScreen`, `StepHeader`, `LabeledInputField`, `InlineError`, `PrimaryActionBar`          |
| Account entry hub           | `Bienvenida`, `Iniciar sesión`, `Crear cuenta`                                                                                                                                          | canonical-screen                                                    | `HeroScreen`, `AuthOptionList`, `SecondaryButton`, `SocialAuthGroup`                        |
| Document capture screen     | `ID · Frente`, `ID · Dorso`, `ID · Selfie`, `Licencia · Frente`, `Licencia · Dorso`                                                                                                     | template-instance                                                   | `CaptureScreen`, `CaptureGuidelinesCard`, `UploadActionGroup`, `DocumentPreviewCard`        |
| One-field verification step | `ID · País`, `ID · Tipo de documento`, `Verificación · Marca nativa`, `Verificación · Modelo nativo`, `Verificación · Año nativo`, `Verificación · Patente`                             | template-instance                                                   | `StepScreen`, `OptionList`, `SearchableList`, `SingleFieldInput`                            |
| Verification status screen  | `Home · Verificación pendiente`, `Verificación · En revisión`                                                                                                                           | state-variant                                                       | `StatusScreen`, `StatusCard`, `SupportActionRow`                                            |
| Driver home and trip setup  | `Inicio conductor`, `Ofrecer · Horario`, `Ofrecer · Asientos`, `Ofrecer · Equipaje`, `Ofrecer · Precio`                                                                                 | canonical-screen for flow roots, template-instance for step screens | `FlowHomeCard`, `StepScreen`, `ChoiceSelector`, `PriceInput`, `SeatCounter`                 |
| Place selection overlay     | `Ofrecer · Origen sheet`, `Ofrecer · Destino sheet`, `Ofrecer · Parada sheet`, `Ofrecer · Punto de encuentro sheet`, `Solicitar · Origen`, `Solicitar · Destino`                        | modal-or-sheet or template-instance depending on Paper behavior     | `PlaceSearchSheet`, `RecentPlacesList`, `MapPreview`, `ConfirmLocationBar`                  |
| Trip review and detail      | `Ofrecer · Revisar punto de recogida`, `Próximo viaje · Detalle`, `Solicitar · Detalle`, `Detalle del viaje`                                                                            | canonical-screen with state/context variants                        | `TripDetailScreen`, `TripHeaderCard`, `StopsList`, `DriverSummary`, `TripMetaGrid`          |
| Payment entry               | `Ofrecer · Método de pago sheet`, `Solicitar · Elegir método`, `Pagos · Métodos`, `Pagos · Elegir método`                                                                               | canonical-screen or modal-or-sheet depending on entry point         | `PaymentMethodList`, `SavedCardRow`, `AddCardRow`, `FeeSummaryCard`                         |
| Card or bank entry          | `Ofrecer · Agregar tarjeta sheet`, `Solicitar · Agregar tarjeta sheet`, `Pagos · Agregar tarjeta`, `Ofrecer · Datos bancarios sheet`, `Pagos · Retirar`                                 | template-instance                                                   | `PaymentInstrumentForm`, `BankAccountForm`, `FieldGroup`, `SubmitFooter`                    |
| Payment result              | `Ofrecer · Pago fallido sheet`, `Ofrecer · Pago procesado sheet`, `Solicitar · Pago fallido sheet`, `Solicitar · Pago procesado sheet`, `Pagos · Retiro enviado`, `Pagos · Comprobante` | state-variant                                                       | `ResultSheet`, `ReceiptCard`, `RetryActionGroup`                                            |
| Trip status                 | `Viajes activos`, `Viaje en curso`, `Viaje completado`, `Historial`, `Solicitar · Estado`                                                                                               | canonical-screen with state variants                                | `TripsListScreen`, `TripStateBadge`, `TimelineCard`, `HistoryFilterBar`                     |
| Rating surface              | `Calificar pasajeros`, `Calificar persona`                                                                                                                                              | template-instance                                                   | `RatingScreen`, `StarSelector`, `FeedbackField`, `SubmitFooter`                             |
| Profile and public identity | `Perfil · Resumen`, `Perfil · Editar perfil`, `Perfil · Verificaciones`, `Perfil · Verificar teléfono`, `Perfil público · Pasajero`, `Perfil público · Conductor`                       | canonical-screen with role/state variants                           | `ProfileHeader`, `VerificationChecklist`, `EditableFieldList`, `PublicTrustCard`            |
| Vehicle profile             | `Vehículo · Resumen`, `Vehículo · Marca`, `Vehículo · Modelo`, `Vehículo · Año`                                                                                                         | canonical-screen plus step templates                                | `VehicleSummaryCard`, `StepScreen`, `SingleFieldInput`                                      |
| Messaging                   | `Messages · Inbox`, `Messages · Chat`, `Messages · Trip Context`, `Messages · Empty`, `Mensajes · Acciones`                                                                             | canonical-screen with state variants                                | `InboxList`, `ChatThread`, `MessageComposer`, `TripContextCard`, `ConversationActionsSheet` |
| Waitlist marketing          | `Waitlist Landing`, `About`, `Contacto`                                                                                                                                                 | canonical-screen                                                    | `MarketingHero`, `FeatureSection`, `ContactSection`, `LeadForm`                             |

## Duplicate And Variant Groups To Collapse

These groups should not become separate implementations by default.

### Group A: Entry And Account Step Screens

- `01b · Login · Email`
- `01c · Login · Contraseña`
- `01e · Cuenta · Nombre`
- `01f · Cuenta · Email`
- `01g · Cuenta · Teléfono`
- `01h · Cuenta · Código`
- `01i · Cuenta · Contraseña`

Implementation rule: one shared step-screen template with field-specific content,
validation strategy, keyboard behavior, and progression logic injected through
config.

### Group B: Document Capture Screens

- `02d · ID · Frente`
- `02e · ID · Dorso`
- `02f · ID · Selfie`
- `03a · Licencia · Frente`
- `03b · Licencia · Dorso`

Implementation rule: one capture template with variant props for title,
instruction copy, acceptable image rules, preview treatment, and upload/camera
behavior.

### Group C: Vehicle Data Steps

- `03d · Verificación · Marca nativa`
- `03e · Verificación · Modelo nativo`
- `03f · Verificación · Año nativo`
- `03h · Verificación · Patente`
- `07i · Vehículo · Marca`
- `07j · Vehículo · Modelo`
- `07k · Vehículo · Año`

Implementation rule: use one vehicle-step template and change only data source,
search behavior, validation, and whether the flow is onboarding or editing.

### Group D: Place Selection Surfaces

- `03j · Ofrecer · Origen sheet`
- `03k · Ofrecer · Destino sheet`
- `03m · Ofrecer · Parada sheet`
- `03o · Ofrecer · Punto de encuentro sheet`
- `04c · Solicitar · Origen`
- `04d · Solicitar · Destino`

Implementation rule: build one location search and selection pattern with route,
stop, and meeting-point modes. The main difference should be selected labels,
constraints, and confirmation copy.

### Group E: Payment Instrument Entry

- `03v · Ofrecer · Agregar tarjeta sheet`
- `04i1 · Solicitar · Agregar tarjeta sheet`
- `06c · Pagos · Agregar tarjeta`
- `03y · Ofrecer · Datos bancarios sheet`
- `06d · Pagos · Retirar`

Implementation rule: one payment-instrument form family with card and bank
variants. Context-specific entry points should be handled by wrappers, not by
forking the form.

### Group F: Payment Results

- `03w · Ofrecer · Pago fallido sheet`
- `03x · Ofrecer · Pago procesado sheet`
- `04i2 · Solicitar · Pago fallido sheet`
- `04i3 · Solicitar · Pago procesado sheet`
- `06e · Pagos · Retiro enviado`
- `06h · Pagos · Comprobante`

Implementation rule: one result-state pattern with variant icon, semantic
color, body copy, and next action set.

### Group G: Trip Detail Variants

- `03aa · Próximo viaje · Detalle`
- `04a · Próximo viaje · Detalle`
- `04f · Solicitar · Detalle`
- `05b · Detalle del viaje`
- `03ac · Iniciar viaje · Detalle`

Implementation rule: one trip-detail surface with role, status, and available
actions driving the differences.

### Group H: Rating Variants

- `03z · Ofrecer · Calificar pasajeros`
- `04k · Calificar persona`

Implementation rule: one rating template with subject type and post-trip
context injected.

## Proposed Route Ownership

This is the current best-fit mapping based on the inventory and existing repo
structure. It should be refined after the UX question pass for each page.

| Paper page                   | Surface | Proposed route home                                     |
| ---------------------------- | ------- | ------------------------------------------------------- |
| `01 · Entry & Account`       | `app`   | `app/app/(auth)/...`                                    |
| `02 · Identity Verification` | `app`   | `app/app/(root)/verification/...`                       |
| `03 · Offer a Trip`          | `app`   | `app/app/(root)/offer/...`                              |
| `04 · Request a Trip`        | `app`   | `app/app/(root)/request/...`                            |
| `05 · Trips & History`       | `app`   | `app/app/(root)/(tabs)/trips` plus nested detail routes |
| `06 · Payment Methods`       | `app`   | `app/app/(root)/payments/...`                           |
| `07 · Profile`               | `app`   | `app/app/(root)/(tabs)/profile` plus nested edit routes |
| `08 · Messages`              | `app`   | `app/app/(root)/messages/...` or a messages tab         |
| `09 · Waitlist Landing`      | `web`   | `web/src/pages/...`                                     |

## Shared Component Backlog

These are the reusable components most likely needed before broad Paper-to-code
implementation can move quickly.

### Core layout

- `ScreenContainer`
- `ScrollableScreen`
- `StepHeader`
- `StickyActionFooter`
- `SectionStack`

### Inputs and step flows

- `LabeledInputField`
- `PasswordField`
- `OtpCodeField`
- `PhoneField`
- `SingleSelectList`
- `CounterField`

### Domain templates

- `StepScreen`
- `CaptureScreen`
- `StatusScreen`
- `TripDetailCard`
- `ProfileSummaryCard`
- `VehicleSummaryCard`
- `PaymentMethodList`
- `ResultStateCard`

### Overlay patterns

- `BottomSheet`
- `SelectionSheet`
- `ActionSheet`
- `ConfirmationSheet`

### Lists and messaging

- `TripListItem`
- `ConversationListItem`
- `MessageBubble`
- `EmptyStateBlock`
- `RatingSelector`

## DESIGN.md Promotion Candidates

These rules look stable enough to promote into the shared design system and
keep updated as Paper evolves.

- Normalize repeated Paper frames into templates before implementation.
- Keep one-field step screens consistent across auth, identity, vehicle, and
  trip setup flows.
- Treat payment result screens as semantic state variants, not new page types.
- Treat trip detail as one surface with role and status variants.
- Keep bottom-sheet anatomy consistent across place selection, payment, and
  message action overlays.

## Immediate Next Pass

1. Annotate each inventory frame with one classification type.
2. Run a lightweight QA pass to flag obvious Paper design errors before route
   mapping starts.
3. Confirm which place selectors are true sheets versus full screens.
4. Confirm whether messages should live in a tab or a stacked route.
5. Confirm whether payments are embedded inside offer/request flows or have a
   shared standalone payment surface.
6. Once those decisions are made, map the normalized families to concrete Expo
   Router files and shared UI components.
