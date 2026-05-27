# Design System — Carpooling App

A warm, minimalist design system for an Argentina-first carpooling app. The
interface should feel calm, premium, and easy on the eyes: almost monochrome,
soft off-white backgrounds, white surfaces, black primary actions, pleasant
gray text, and one restrained warm accent.

---

## 0. Design Principles

### 0.0 Example Content & Locale

When creating or editing screens, use Argentina as the default example locale.
Default city and region examples should come from Buenos Aires and nearby
common routes.

**Default example people:**

- Cecilia Greirson
- Manuel Belgrano

**Default language & Internationalization:**

- Default / first-run: Argentine Spanish (`es-AR`).
- Full support for: Español (Argentina), English (US), Português do Brasil, Русский.
- All new user-facing copy must be added to `app/src/i18n/locales/` (Spanish source of truth).
- Use `t('key')` everywhere. Never hardcode strings in Spanish (or any language).
- Number and date formatting must respect the current app language via the i18n format helpers.
- The language switcher lives in Profile → Settings.

**Default example places:**

- Palermo
- Retiro
- Recoleta
- Belgrano
- Microcentro
- Aeroparque

**Default example phone numbers:**

- Use Argentinian mobile examples such as `+54 9 11 2345-6789`.
- For shorter field examples, use `11 2345-6789`.
- Avoid US, Nigerian, or generic international phone placeholders.

**Default example currency:**

- Argentine pesos, formatted as `ARS 2.500` in product copy and examples.

Use these defaults anywhere placeholder names, routes, identity country,
phone numbers, vehicle plates, fares, earnings, trip histories, navigation,
empty states, settings, messages, and profile details appear.

### 0.1 One field per screen (onboarding & data capture)

When collecting user data during onboarding, identity verification, or any
multi-step capture flow, **show one input per screen**. A separate screen for
the email, a separate screen for the phone, a separate screen for the password,
and so on.

**Why:**

- Lowers cognitive load: the user sees one thing, decides one thing.
- Each step gets one honest, helpful microcopy line.
- Per-step validation is clearer; errors do not crowd a single form.
- Mobile keyboards already eat half the viewport.

**Apply this when:**

- Sign up, log in, password reset
- ID verification (country -> ID type -> front photo -> back photo -> selfie)
- Vehicle registration (plate -> make/model -> year -> photos)
- Trip creation (origin -> destination -> date -> time -> seats -> price)

**Do not apply this when:**

- The field is a small toggle/choice that naturally pairs with a larger input.
- The form is for editing settings/profile after onboarding.

**Per-step screen anatomy:**

```text
Back / Step 2 of 5

What's your email?
We'll only use it for booking confirmations.

[ one large field ]

[ flexible space ]

[ Continuar ]
```

### 0.2 Minimalist but understandable

Every screen earns its content. Default to less: less chrome, less ornament,
less text, but never at the cost of clarity.

**Concrete rules:**

- **One primary action per screen.** Secondary actions live in a tab bar,
  overflow menu, link row, or next screen.
- **Use the system, not new patterns.** Reach for an existing button, chip,
  list row, card, or sheet before designing a new one.
- **Strip decorative copy.** If the heading asks "What's your email?", do not
  also caption the input "Your email address".
- **Whitespace is the product language.** Crowding signals work; space signals
  one easy step.
- **No icon-only labels for non-obvious actions.** Common back, close, and
  search icons are fine alone.
- **Show the next step, not all steps.** Progress can say "Step 2 of 5"; it
  should not list the full journey.
- **Errors are inline.** Place them near the field, in `error`, with one short
  line that says what is wrong and what to do.

**Understandability check:** could a first-time user, holding the phone with one
hand, on a noisy bus, finish this step in under five seconds without re-reading?
If no, simplify.

### 0.3 Scroll is better than compression

Do not force every flow to fit inside a single 390 x 844 Paper frame when the
content needs more room. The app viewport remains normal mobile height and the
user scrolls vertically; in Paper, the artboard may be taller so the full
scrollable screen can be reviewed at once.

**Professional rule:** preserve spacing tokens first, then let the screen
scroll if needed.

**Do this:**

- Keep screen padding, section gaps, field spacing, and action spacing intact.
- Use scroll containers for body content while keeping critical navigation and
  the primary action predictable.
- In Paper, increase the artboard height or switch to fit-content when spacing
  would otherwise be compromised.
- Keep sibling Paper frames in the same flow at a consistent height.

**Do not do this:**

- Reduce 32 px section gaps to arbitrary 10-18 px gaps to fit a frame.
- Shrink touch targets, helper copy, or card padding to avoid scrolling.
- Pin the CTA directly under dense content without breathing room.

### 0.4 Normalize repeated surfaces before implementation

Do not assume every Paper frame deserves its own component or route. Many frames
are the same surface with different labels, data, or state.

**Classify each frame first:**

- `canonical-screen`: unique route-level surface with distinct job ownership
- `template-instance`: same structure, different field or content
- `modal-or-sheet`: overlay, not a full route by default
- `state-variant`: empty, loading, pending, success, failure, or review state

Build the canonical surface or reusable template first, then layer in variants.

### 0.5 Design governance while exploring Paper

`DESIGN.md` is a living contract. Update it when a repeated pattern becomes
stable enough to reuse across multiple pages.

Typical triggers:

- A screen anatomy repeats in three or more places
- A spacing, padding, or hierarchy rule is used intentionally across a flow
- A bottom-sheet or overlay pattern becomes standard
- A component family gains a clear contract

Do not update `DESIGN.md` for one-off visual experiments or unresolved local
exceptions.

### 0.6 Paper is auditable, not infallible

Treat Paper as the main design source, but not as unquestionable truth. Paper
can contain layout drift, duplicate screens, stale copy, or overlay behavior
that does not match the intended product flow.

Before implementing a Paper frame, ask:

- Does this follow the spacing, hierarchy, and action rules here?
- Is this distinct, or a variant of an existing pattern?
- Is any visible difference tied to real logic?
- Would encoding it make the system cleaner, or hard-code a mistake?

---

## 1. Palette Overview

The palette is intentionally small. Avoid adding new hues. The product should
read as warm off-white, white, black, and calm gray, with `#ECF39E` used only
for quiet emphasis.

### 1.1 Core Colors

| Token            | Hex       | Usage                                      |
| ---------------- | --------- | ------------------------------------------ |
| `accent`         | `#ECF39E` | Warm accent, selected surface, soft signal |
| `bg.app`         | `#F8F6F0` | Default app background                     |
| `bg.surface`     | `#FFFFFF` | Cards, sheets, inputs, modals              |
| `text.primary`   | `#1C1C1C` | Headings, important body text              |
| `text.secondary` | `#555555` | Supporting copy and metadata               |
| `text.tertiary`  | `#8A8A8A` | Placeholders, quiet labels                 |
| `border.default` | `#E5E3D9` | Cards, dividers, fields                    |
| `action.primary` | `#111111` | Primary buttons and strongest commands     |
| `text.inverse`   | `#FFFFFF` | Text on black buttons                      |

### 1.2 Neutral Scale

Use these aliases to keep existing Tailwind and NativeWind code readable while
the visual system remains minimal.

| Token      | Hex       | Usage                               |
| ---------- | --------- | ----------------------------------- |
| `gray-50`  | `#FAF9F5` | Hover/pressed surface               |
| `gray-100` | `#F1EFE7` | Muted fields, subtle selected fills |
| `gray-200` | `#E5E3D9` | Borders and dividers                |
| `gray-300` | `#D6D2C8` | Disabled borders                    |
| `gray-400` | `#8A8A8A` | Placeholder and disabled text       |
| `gray-500` | `#8A8A8A` | Tertiary text                       |
| `gray-600` | `#555555` | Secondary text                      |
| `gray-700` | `#3A3A3A` | High-emphasis secondary text        |
| `gray-800` | `#1C1C1C` | Primary text                        |
| `gray-900` | `#111111` | Action black                        |

### 1.3 Accent Scale

The accent is warm and optimistic, but not a button color. It works best as a
small selected state, halo, badge fill, progress mark, or map route cue.

| Token        | Hex       | Usage                               |
| ------------ | --------- | ----------------------------------- |
| `accent-50`  | `#FCFDEB` | Very soft highlight surface         |
| `accent-100` | `#F7F9C7` | Selected option fill, quiet badge   |
| `accent-200` | `#ECF39E` | Primary warm accent                 |
| `accent-300` | `#DDEB6F` | Small icons, route dots             |
| `accent-700` | `#55610E` | Text only when needed on light fill |

### 1.4 Semantic Tokens

Keep semantic color quiet. Do not introduce saturated palettes unless the state
needs immediate attention.

| Token       | Hex       | Usage                                     |
| ----------- | --------- | ----------------------------------------- |
| `success`   | `#55610E` | Confirmed, verified, completed            |
| `warning`   | `#8A6A18` | Pending, review needed                    |
| `error`     | `#A13D3D` | Validation failure, cancellation          |
| `info`      | `#555555` | Informational notes                       |
| `selection` | `#111111` | Selected outline / selected radio control |

### 1.5 Banner accent vs product accent

Two greens are intentional in the shipped app:

| Token                   | Hex       | Usage                                                          |
| ----------------------- | --------- | -------------------------------------------------------------- |
| `accent` / `accent-200` | `#ECF39E` | Buttons, chips, tabs, selected pills, general emphasis         |
| `bannerAccent`          | `#E9F56E` | Home offer/request trip banner cards (brighter card fill cues) |
| `bannerAccentBorder`    | `#DCE979` | Banner card borders on full/completed variants                 |
| `bannerMuted`           | `#6D685F` | Muted banner metadata on light surfaces                        |
| `bannerMeta`            | `#77736A` | Section meta labels on banner lists                            |

Do not replace `bannerAccent` with `accent` globally; they serve different
surfaces.

### 1.6 Design tokens in code (single source of truth)

Implementation lives in one module:

- [`packages/ui/src/theme/tokens.ts`](packages/ui/src/theme/tokens.ts) — `designTokens`, `tailwindColorExtensions`, Paper palette re-exports
- [`app/tailwind.config.ts`](app/tailwind.config.ts) — NativeWind color keys derived from tokens
- [`app/src/lib/themeColors.ts`](app/src/lib/themeColors.ts) — `useAppThemeColors()`, `useResolvedAppTheme()`

**When to use which API:**

| Case                                     | Authority                                    |
| ---------------------------------------- | -------------------------------------------- |
| Layout and text in JSX                   | Tailwind classes + `dark:` variants          |
| `StyleSheet`, Lucide `color`, blur tints | `useAppThemeColors()`                        |
| New feature UI                           | Tokens above; no new raw hex in feature code |

**Paper request/offer flows (legacy):** `offerColors` / `requestColors` are thin
re-exports of `designTokens.light` for StyleSheet-heavy screens. They are not
themed for dark mode until those flows are redesigned; do not expand Paper styling
during unrelated work.

### 1.7 Compatibility Aliases

Existing code may still reference older token families. Until all screens are
normalized, map them into the minimalist palette instead of preserving old hues.

| Alias family | Maps to                          |
| ------------ | -------------------------------- |
| `primary-*`  | Black and warm neutral emphasis  |
| `cream-*`    | Warm app background and dividers |
| `brand-*`    | Accent tints                     |
| `mint-*`     | Accent and success tints         |
| `peach-*`    | Accent and warm neutral tints    |

---

## 2. Light Mode

Light mode is the default and primary product expression.

| Token                 | Hex       | Notes                             |
| --------------------- | --------- | --------------------------------- |
| `bg.app`              | `#F8F6F0` | warm off-white canvas             |
| `bg.surface`          | `#FFFFFF` | cards, sheets, inputs             |
| `bg.surface-elevated` | `#FFFFFF` | elevated cards with subtle shadow |
| `bg.muted`            | `#F1EFE7` | disabled fields, quiet fills      |
| `text.primary`        | `#1C1C1C` | headings and body emphasis        |
| `text.secondary`      | `#555555` | helper copy, metadata             |
| `text.tertiary`       | `#8A8A8A` | placeholders and quiet labels     |
| `text.inverse`        | `#FFFFFF` | on black buttons                  |
| `border.default`      | `#E5E3D9` | cards, inputs, dividers           |
| `border.subtle`       | `#F1EFE7` | soft separators                   |
| `border.focus`        | `#111111` | focused inputs, selected outlines |
| `action.primary`      | `#111111` | primary buttons                   |
| `selection`           | `#111111` | selected radio/check outline      |
| `selection.bg`        | `#ECF39E` | selected highlight when useful    |

---

## 3. Dark Mode

Dark mode is active in the app and should keep the same restraint as light
mode: warm black surfaces, off-white text, and the same accent for selected
states and small signals. Users can choose System, Light, or Dark from Perfil.

| Token                 | Hex       | Notes                |
| --------------------- | --------- | -------------------- |
| `bg.app`              | `#151512` | warm black canvas    |
| `bg.surface`          | `#20201C` | cards                |
| `bg.surface-elevated` | `#27261F` | modals               |
| `bg.muted`            | `#2E2D27` | disabled             |
| `text.primary`        | `#F8F6F0` | body                 |
| `text.secondary`      | `#D6D2C8` | metadata             |
| `text.tertiary`       | `#A9A59A` | placeholder          |
| `text.inverse`        | `#111111` | on light accent      |
| `border.default`      | `#3A3830` | cards, inputs        |
| `action.primary`      | `#F8F6F0` | dark-mode primary    |
| `accent`              | `#ECF39E` | selected states only |

---

## 4. Gradients

Avoid gradients in the product UI. This system is intentionally flat, quiet,
and tactile. Use solid fills and subtle shadows instead.

Allowed exceptions:

- A photo overlay may use a black transparency gradient for legibility.
- A map or route preview may use a very soft accent wash.
- Marketing art can explore beyond this file, but app surfaces should not.

```css
/* Primary button */
background: #111111;

/* App background */
background: #f8f6f0;

/* Accent wash */
background: #ecf39e;

/* Optional image overlay only */
background: linear-gradient(180deg, rgba(17, 17, 17, 0) 0%, rgba(17, 17, 17, 0.64) 100%);
```

---

## 5. Tailwind Config

```ts
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FAF9F5',
          100: '#F1EFE7',
          200: '#E5E3D9',
          300: '#D6D2C8',
          400: '#8A8A8A',
          500: '#555555',
          600: '#1C1C1C',
          700: '#111111',
          800: '#111111',
          900: '#0B0B0B',
          DEFAULT: '#111111',
        },
        accent: {
          50: '#FCFDEB',
          100: '#F7F9C7',
          200: '#ECF39E',
          300: '#DDEB6F',
          700: '#55610E',
          DEFAULT: '#ECF39E',
        },
        cream: {
          50: '#F8F6F0',
          100: '#F1EFE7',
          200: '#E5E3D9',
        },
        gray: {
          50: '#FAF9F5',
          100: '#F1EFE7',
          200: '#E5E3D9',
          300: '#D6D2C8',
          400: '#8A8A8A',
          500: '#8A8A8A',
          600: '#555555',
          700: '#3A3A3A',
          800: '#1C1C1C',
          900: '#111111',
        },
        success: '#55610E',
        warning: '#8A6A18',
        error: '#A13D3D',
        info: '#555555',
        selection: '#111111',
        bg: '#F8F6F0',
        surface: '#FFFFFF',
        muted: '#F1EFE7',
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", 'Inter', 'system-ui', 'sans-serif'],
        display: ["'Plus Jakarta Sans'", 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        pill: '999px',
      },
      spacing: {
        screen: '24px',
        'screen-sm': '16px',
        section: '32px',
        'section-lg': '48px',
        stack: '16px',
        'stack-sm': '8px',
        'stack-lg': '24px',
        card: '16px',
        'card-lg': '20px',
        field: '12px',
        cluster: '8px',
      },
      boxShadow: {
        card: '0 4px 16px rgba(17, 17, 17, 0.05)',
        elevated: '0 10px 28px rgba(17, 17, 17, 0.08)',
        button: '0 4px 12px rgba(17, 17, 17, 0.18)',
      },
    },
  },
};

export default config;
```

---

## 6. Typography

- **Family:** Plus Jakarta Sans (weights 400/500/600/700)
- **Display:** 32-40 px, weight 700, letter-spacing 0
- **Title:** 24-28 px, weight 700
- **Heading:** 18-20 px, weight 600
- **Body:** 16 px, weight 400, line-height 1.5
- **Small:** 14 px, weight 500
- **Caption:** 12 px, weight 500, letter-spacing 0.02em for metadata only

Keep type quiet. Avoid very heavy weights except for key numbers or route
results where fast scanning matters.

---

## 7. Usage Examples

### 7.1 Primary Button

Primary buttons are solid black with white text. They should feel decisive, not
decorative.

```tsx
<button
  className="
    h-12 rounded-lg bg-primary px-6
    text-base font-semibold text-white
    shadow-button
    active:bg-primary-800
    disabled:bg-gray-200 disabled:text-gray-400
  "
>
  Solicitar viaje
</button>
```

### 7.2 Secondary Button

Secondary buttons are white with a warm border. Use them for back, edit, and
view-details actions.

```tsx
<button
  className="
    h-12 rounded-lg border border-gray-200 bg-surface px-6
    text-base font-semibold text-gray-800
    active:bg-gray-50
  "
>
  Ver detalles
</button>
```

### 7.3 Choice Selection

Selected choices should use black for the control and, when helpful, a very
soft accent fill. Do not introduce a new success color just for selection.

```tsx
<button
  className="
    rounded-xl border border-gray-200 bg-surface p-3 text-left
    data-[selected=true]:border-selection
    data-[selected=true]:bg-accent-50
  "
>
  <span className="font-semibold text-gray-800">DNI argentino</span>
  <span className="text-sm text-gray-600">Documento nacional</span>
  <span
    className="
      h-5 w-5 rounded-full border border-gray-300
      data-[selected=true]:border-selection
      data-[selected=true]:bg-selection
    "
  />
</button>
```

### 7.4 Card

Cards are white, softly bordered, and lightly shadowed. They should not look
like decorative tiles.

```tsx
<article className="rounded-xl border border-gray-200 bg-surface p-4 shadow-card">
  <p className="text-sm font-medium text-gray-500">HOY · 08:30</p>
  <h3 className="mt-2 text-lg font-semibold text-gray-800">Palermo -> Retiro</h3>
  <p className="mt-1 text-sm text-gray-600">Cecilia Greirson · 4.9</p>
</article>
```

### 7.5 Input

Inputs should be clear but quiet. Labels use primary text; placeholders use
tertiary gray.

```tsx
<label className="grid gap-2">
  <span className="text-sm font-semibold text-gray-800">Punto de salida</span>
  <input
    className="
      h-12 rounded-md border border-gray-200 bg-surface px-3
      text-base text-gray-800 placeholder:text-gray-400
      focus:border-primary focus:outline-none
    "
    placeholder="Ej: Palermo, CABA"
  />
</label>
```

### 7.6 Trip Result Card

Use black and gray for the hierarchy. Reserve accent for selected or best-match
marks, not for price or large text.

```tsx
<article className="rounded-xl border border-gray-200 bg-surface p-4 shadow-card">
  <header className="flex items-center justify-between">
    <span className="rounded-pill bg-accent-100 px-2 py-1 text-xs font-semibold text-gray-800">
      MEJOR OPCION
    </span>
    <span className="text-sm text-gray-500">2 asientos</span>
  </header>

  <div className="mt-4 flex justify-between gap-4">
    <div>
      <p className="text-lg font-semibold text-gray-800">08:30 Palermo</p>
      <p className="text-sm text-gray-600">20 min</p>
      <p className="text-lg font-semibold text-gray-800">08:50 Retiro</p>
    </div>
    <p className="text-lg font-semibold text-gray-900">ARS 2.500</p>
  </div>
</article>
```

### 7.7 Success State

Success uses accent sparingly and black text for readability.

```tsx
<div className="rounded-xl border border-gray-200 bg-accent-50 p-4">
  <p className="font-semibold text-gray-800">Solicitud enviada</p>
  <p className="mt-1 text-sm text-gray-600">
    Te notificaremos cuando el conductor acepte el viaje.
  </p>
</div>
```

### 7.8 Bottom Navigation

Navigation stays monochrome. Active state uses black text and a soft accent
pill; inactive state uses tertiary gray.

```tsx
<nav className="flex h-20 items-center justify-around border-t border-gray-200 bg-surface px-6">
  <NavItem icon={HomeIcon} label="Inicio" active />
  <NavItem icon={MapIcon} label="Viajes" />
  <NavItem icon={MessageIcon} label="Mensajes" />
  <NavItem icon={UserIcon} label="Perfil" />
</nav>
```

---

## 8. Spacing, Radius & Layout Tokens

Spacing is part of the product language. Calm, focused screens need clear
breathing room and consistent rhythm.

### 8.1 Base Spacing Scale

Use the 4 px grid for all layout spacing.

| Token      | Value | Tailwind | Use                                     |
| ---------- | ----: | -------- | --------------------------------------- |
| `space-0`  |  0 px | `0`      | Remove spacing intentionally            |
| `space-px` |  1 px | `px`     | Hairlines, optical nudges               |
| `space-1`  |  4 px | `1`      | Tight label-to-helper spacing           |
| `space-2`  |  8 px | `2`      | Small gaps, icon-label gaps, chips      |
| `space-3`  | 12 px | `3`      | Field internals, compact rows           |
| `space-4`  | 16 px | `4`      | Default stack gap, card padding         |
| `space-5`  | 20 px | `5`      | Large card padding, list row padding    |
| `space-6`  | 24 px | `6`      | Default screen edge padding             |
| `space-8`  | 32 px | `8`      | Section gap, header-to-content gap      |
| `space-10` | 40 px | `10`     | Major vertical rhythm on detail screens |
| `space-12` | 48 px | `12`     | Large section gap, modal top space      |
| `space-16` | 64 px | `16`     | Empty-state vertical offset             |
| `space-20` | 80 px | `20`     | Full-screen hero breathing room         |

### 8.2 Semantic Spacing Tokens

| Token              | Value | Tailwind     | Use                                       |
| ------------------ | ----: | ------------ | ----------------------------------------- |
| `space.screen`     | 24 px | `screen`     | Default horizontal screen padding         |
| `space.screen-sm`  | 16 px | `screen-sm`  | Compact screens or very small phones      |
| `space.section`    | 32 px | `section`    | Gap between major screen sections         |
| `space.section-lg` | 48 px | `section-lg` | Gap before primary action or hero content |
| `space.stack`      | 16 px | `stack`      | Default vertical stack gap inside content |
| `space.stack-sm`   |  8 px | `stack-sm`   | Related label/helper groups               |
| `space.stack-lg`   | 24 px | `stack-lg`   | Form groups or card clusters              |
| `space.card`       | 16 px | `card`       | Default card internal padding             |
| `space.card-lg`    | 20 px | `card-lg`    | Prominent summary cards                   |
| `space.field`      | 12 px | `field`      | Input internals and choice rows           |
| `space.cluster`    |  8 px | `cluster`    | Inline chip/button clusters               |

### 8.3 Screen Layout Rules

- **Default screen padding:** `px-screen` (24 px) on mobile.
- **Screen top rhythm:** use 24 px below navigation/header, then 32 px between
  the title block and first interactive element.
- **Primary action placement:** keep at least 32 px above the primary button.
- **Section separation:** use `gap-section` between unrelated sections.
- **Content stacks:** default to `gap-stack`; use `gap-stack-sm` only for
  tightly related label/helper pairs.
- **Lists:** use 12 px vertical gap between list items.
- **Sheets and modals:** use 24 px horizontal padding, 20 px top padding, and
  32 px between body and final action area.
- **Safe areas:** add device safe-area insets on top/bottom in addition to
  spacing tokens.

### 8.4 Component Defaults

| Component    | Outer spacing                  | Inner spacing   | Notes                                     |
| ------------ | ------------------------------ | --------------- | ----------------------------------------- |
| Button       | `gap-cluster` in button groups | `h-12 px-6`     | Keep 44 px minimum touch target           |
| Input        | `gap-stack-sm`                 | `px-field py-3` | Error text sits 8 px below field          |
| Choice row   | `gap-3`                        | `p-field`       | Selected row can use accent-50            |
| Card         | `gap-stack`                    | `p-card`        | White surface, warm border, subtle shadow |
| Trip card    | 12 px between route rows       | `p-card`        | Price remains black, not accent           |
| Bottom nav   | n/a                            | `h-20 px-6`     | Respect bottom safe area on native        |
| Toast/banner | `mt-4`                         | `p-card`        | Use accent only for soft success fills    |
| Empty state  | `gap-stack`                    | `px-screen`     | Start around 64 px below top content      |

### 8.5 Radius Scale

- **Radius:** 8 (chips) / 12 (input) / 16 (button) / 20 (card) / 24 (sheet) / pill
- **Touch target:** 44 px minimum
- **Cards:** 20 px max unless the component is a sheet or modal

---

## 9. Accessibility Cheat-Sheet

| Pair                   | Use                         |
| ---------------------- | --------------------------- |
| `#1C1C1C` on `#F8F6F0` | Body text on app background |
| `#555555` on `#F8F6F0` | Secondary text              |
| `#8A8A8A` on `#FFFFFF` | Placeholder text only       |
| `#FFFFFF` on `#111111` | Primary button text         |
| `#1C1C1C` on `#ECF39E` | Accent badges and selection |
| `#A13D3D` on `#FFFFFF` | Error text                  |

Never use the accent as a full-width primary button fill. Black buttons are the
main action pattern.
