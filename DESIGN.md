# Design System — Carpooling App

A pastel-purple design system for a calm, friendly long-distance carpooling app.
Designed for both light and dark mode, WCAG AA compliant, and ready for
Tailwind CSS / NativeWind out of the box.

---

## 0. Design Principles

### 0.0 Example Content & Locale

When creating or editing screens, use Argentina as the default example locale.
Default city and region examples should come from Buenos Aires and nearby
common routes.

**Default example people:**
- Cecilia Greirson
- Manuel Belgrano

**Default language:**
- Spanish for all user-facing screen copy, labels, buttons, empty states,
  status messages, validation text, and navigation items.
- Keep code identifiers, token names, and component names in English unless
  they are visible in the UI.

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
- Lowers cognitive load — the user sees one thing, decides one thing.
- Each step gets an honest, helpful microcopy line ("We'll only use this to
  send your booking confirmations").
- Per-step validation is clearer; errors don't crowd a single form.
- Mobile keyboards already eat half the viewport — a single field above the
  fold reads more focused than a stacked form pushed under the keyboard.

**Apply this when:**
- Sign up, log in, password reset
- ID verification (country → ID type → front photo → back photo → selfie)
- Vehicle registration (plate → make/model → year → photos)
- Trip creation (origin → destination → date → time → seats → price)

**Don't apply this when:**
- The field is a single small toggle/choice that pairs naturally with a
  larger input on the same screen (e.g. seat count next to the route — these
  are the same conceptual decision).
- The form is for editing settings/profile after onboarding, where users
  want to scan and tap to edit one thing without a step wizard.

**Per-step screen anatomy:**

```
┌──────────────────────────────────┐
│ ◀  Step 2 of 5                   │  Back + minimal step indicator
├──────────────────────────────────┤
│                                  │
│  What's your email?              │  Heading — the question itself
│  We'll only use it for booking   │  One line of supporting context
│  confirmations.                  │
│                                  │
│  ┌────────────────────────────┐  │  ONE input field, big touch target
│  │ ✉  you@example.com         │  │  Auto-focus on screen entry
│  └────────────────────────────┘  │
│                                  │
│  ─ flexible spacer ─             │
│                                  │
│  ┌────────────────────────────┐  │
│  │          Continuar         │  │  Disabled until the field is valid
│  └────────────────────────────┘  │
│                                  │
└──────────────────────────────────┘
```

### 0.2 Minimalist but understandable

Every screen earns its content. Default to *less*: less chrome, less ornament,
less text — but never at the cost of clarity.

**Concrete rules:**

- **One primary action per screen.** A screen that asks "where to?" must not
  also offer wallet, history, profile, and notifications competing for the
  same attention. Secondary actions live in a tab bar, an overflow menu, or
  the next screen.
- **Use the system, not new patterns.** Reach for an existing component
  (button, chip, list row, sheet) before designing a new one. Visual
  surprises are reserved for moments that benefit from them — success states,
  earnings, milestones.
- **Strip decorative copy.** Remove instructional sentences whose meaning is
  already carried by the field label, placeholder, or icon. If the heading
  asks "What's your email?", do not also caption the input "Your email
  address".
- **Whitespace is not wasted space.** Leave generous breathing room around
  the primary action and the heading. Crowding signals "lots of work to do";
  space signals "one easy step".
- **No icon-only labels for non-obvious actions.** If a user might pause to
  guess what an icon does, give it a text label. Common shorthand
  (back arrow, close X, search) is fine alone.
- **Show the next step, not all the steps.** A 5-step flow shows progress
  ("Step 2 of 5") but doesn't list step titles upfront — the next screen
  reveals itself when the user is ready for it.
- **Errors are part of the screen, not a popup.** Inline, near the field that
  caused them, in `error` color, with one short line that says what's wrong
  *and* what to do.

**The understandability check:** before shipping a screen, ask — "could a
first-time user, holding the phone with one hand, on a noisy bus, finish
this step in under five seconds without re-reading anything?" If no, simplify.

---

## 1. Palette Overview

### 1.1 Primary — Navy

Primary action and trust hue. Use navy for primary buttons, main headlines,
high-emphasis text, selected outlines, and strong iconography. The product can
still use lavender as a soft brand surface, but navy is the default when an
element needs to feel decisive or structural.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `primary-50`  | `#F4F7FB` | `244, 247, 251` | Cool page tint, hover surfaces |
| `primary-100` | `#E7EDF5` | `231, 237, 245` | Soft chips, subtle selected bg |
| `primary-200` | `#CCD7E5` | `204, 215, 229` | Dividers on light surfaces |
| `primary-300` | `#9FAFC5` | `159, 175, 197` | Disabled navy-adjacent UI |
| `primary-400` | `#627894` | `98, 120, 148`  | Secondary icons and metadata |
| `primary-500` | `#314A67` | `49, 74, 103`   | Quiet filled controls |
| `primary-600` | `#14213D` | `20, 33, 61`    | **Action primary** — buttons, outlines, main text |
| `primary-700` | `#101A30` | `16, 26, 48`    | Pressed buttons, active icons |
| `primary-800` | `#0B1224` | `11, 18, 36`    | Display text, dark surfaces |
| `primary-900` | `#070C18` | `7, 12, 24`     | Highest emphasis |

### 1.1a Brand Soft — Pastel Purple (Lavender)

Lavender remains the friendly brand accent for soft surfaces, badges, moments
of delight, and low-emphasis decorative washes. Do not use lavender as the
default primary button color when navy can provide stronger contrast and
continuity with the rest of the app.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `brand-50`  | `#FAF7FE` | `250, 247, 254` | Page tint, large pastel washes |
| `brand-100` | `#F0E9FB` | `240, 233, 251` | Hover surfaces, soft chips |
| `brand-200` | `#DCC9F6` | `220, 201, 246` | Decorative accents, pills |
| `brand-300` | `#C3A5EE` | `195, 165, 238` | Illustrations, brand mascot |
| `brand-400` | `#A87FE0` | `168, 127, 224` | Hero backgrounds, large display |
| `brand-500` | `#8B73CC` | `139, 115, 204` | Large UI accents only |
| `brand-600` | `#6F58B5` | `111, 88, 181`  | Secondary accent |
| `brand-700` | `#574694` | `87, 70, 148`   | Pressed / active accent |
| `brand-800` | `#3F3370` | `63, 51, 112`   | Accent headings |
| `brand-900` | `#2A2150` | `42, 33, 80`    | Purple dark surfaces |

### 1.2 Secondary — Mint

Used for success states, "going green" copy (carbon savings), quiet positive
accents, progress completion, and selected option indicators. When a choice is
selected, use green for the selected dot/check and selected border. Keep navy
for the primary button and main text.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `mint-50`  | `#F0FBF6` | `240, 251, 246` | Success toast bg |
| `mint-100` | `#DAF5E5` | `218, 245, 229` | Eco chips |
| `mint-200` | `#B0EAC8` | `176, 234, 200` | Status pill backgrounds |
| `mint-300` | `#82DAA9` | `130, 218, 169` | Decorative |
| `mint-400` | `#5BC68B` | `91, 198, 139`  | Success icon (large) |
| `mint-500` | `#3DA970` | `61, 169, 112`  | **Selection / success** (4.7:1) |
| `mint-600` | `#2E885A` | `46, 136, 90`   | Pressed |
| `mint-700` | `#226A46` | `34, 106, 70`   | Dark text on light |

### 1.3 Accent — Peach

Warmth and energy: pricing highlights, promotional CTAs, "earned a badge"
moments.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `peach-50`  | `#FFF6F0` | `255, 246, 240` | Pricing card tint |
| `peach-100` | `#FFEAD6` | `255, 234, 214` | Banner bg |
| `peach-200` | `#FFD0A8` | `255, 208, 168` | Decorative accents |
| `peach-300` | `#FFB37A` | `255, 179, 122` | Illustrations |
| `peach-400` | `#FB9657` | `251, 150, 87`  | Highlight icon |
| `peach-500` | `#ED7A3F` | `237, 122, 63`  | Pricing emphasis |
| `peach-600` | `#C7613E` | `199, 97, 62`   | Pressed |

### 1.4 Cream

Warm neutral wash. Used as the alternative app background to pure white —
gives that "soft pastel" feel without going gray.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `cream-50`  | `#FBF8F2` | `251, 248, 242` | Default app background |
| `cream-100` | `#F6EFDD` | `246, 239, 221` | Section dividers |
| `cream-200` | `#EDE0BE` | `237, 224, 190` | Decorative accents |

### 1.5 Warm Gray

Neutral text and chrome. Has a subtle warm bias to harmonize with the
pastel hues.

| Token | Hex | RGB | Usage |
|---|---|---|---|
| `gray-50`  | `#FAFAF8` | `250, 250, 248` | Surface light alt |
| `gray-100` | `#F4F2EE` | `244, 242, 238` | Disabled bg |
| `gray-200` | `#E5E2DA` | `229, 226, 218` | Borders, dividers |
| `gray-300` | `#C9C4B8` | `201, 196, 184` | Disabled text |
| `gray-400` | `#A8A294` | `168, 162, 148` | Placeholder text |
| `gray-500` | `#847D6E` | `132, 125, 110` | Tertiary text (4.6:1) |
| `gray-600` | `#635D52` | `99, 93, 82`    | Secondary text (7.0:1) |
| `gray-700` | `#423E37` | `66, 62, 55`    | Body text |
| `gray-800` | `#292621` | `41, 38, 33`    | **Primary text** |
| `gray-900` | `#181613` | `24, 22, 19`    | High emphasis headings |

### 1.6 Semantic Tokens

| Token | Hex | Usage |
|---|---|---|
| `success` | `#3DA970` | Trip confirmed, verified, earnings paid |
| `warning` | `#E8A93B` | Document expiring, low rating, pending |
| `error`   | `#C75370` | Trip cancelled, validation failure |
| `info`    | `#6F58B5` | Tips, informational banners |

---

## 2. Light Mode (default)

| Token | Hex | Notes |
|---|---|---|
| `bg.app`              | `#FBF8F2` | cream-50 — primary canvas |
| `bg.surface`          | `#FFFFFF` | cards, modals |
| `bg.surface-elevated` | `#FFFFFF` | + shadow `0 8px 24px rgba(63, 51, 112, 0.08)` |
| `bg.muted`            | `#F4F2EE` | disabled fields |
| `text.primary`        | `#14213D` | primary headings, high-emphasis body |
| `text.secondary`      | `#635D52` | metadata |
| `text.tertiary`       | `#847D6E` | placeholder |
| `text.inverse`        | `#FFFFFF` | on navy primary actions |
| `border.default`      | `#E5E2DA` | inputs, cards |
| `border.subtle`       | `#F4F2EE` | dividers |
| `border.focus`        | `#14213D` | focus ring / selected outline before confirmation |
| `border.selected`     | `#3DA970` | selected choice outline |
| `action.primary`      | `#14213D` | primary buttons and strong commands |
| `selection`           | `#3DA970` | selected option dot/check/progress |

---

## 3. Dark Mode

Shifted toward warm-purple darks. Navy remains the anchor, with lighter navy
and lavender available for contrast on dark surfaces.

| Token | Hex | Notes |
|---|---|---|
| `bg.app`              | `#1C1A24` | warm purple-black |
| `bg.surface`          | `#28253A` | cards |
| `bg.surface-elevated` | `#322E48` | modals |
| `bg.muted`            | `#221F30` | disabled |
| `text.primary`        | `#F4F2EE` | body |
| `text.secondary`      | `#C9C4B8` | metadata |
| `text.tertiary`       | `#A8A294` | placeholder |
| `text.inverse`        | `#1C1A24` | on light buttons |
| `border.default`      | `#3F3958` | inputs, cards |
| `border.subtle`       | `#2E2A3F` | dividers |
| `border.focus`        | `#9FAFC5` | focus ring |
| `primary` (dark mode) | `#9FAFC5` | primary-300 — buttons, links |
| `success` (dark mode) | `#5BC68B` | mint-400 |
| `warning` (dark mode) | `#F2C56E` | softer amber |
| `error` (dark mode)   | `#E78298` | softer pink-red |

---

## 4. Gradients

Used sparingly — hero surfaces, splash, "earned a badge" moments. Primary
buttons should be solid navy unless a specific celebratory moment needs a
gradient.

```css
/* Navy action — primary buttons */
background: #14213D;

/* Primary brand gradient — hero / celebratory surfaces */
background: linear-gradient(135deg, #A87FE0 0%, #6F58B5 100%);

/* Soft hero — onboarding screens */
background: linear-gradient(160deg, #F0E9FB 0%, #FFE9F4 50%, #FFF6F0 100%);

/* Earnings / pricing accent */
background: linear-gradient(135deg, #FFB37A 0%, #ED7A3F 100%);

/* Success moment */
background: linear-gradient(135deg, #82DAA9 0%, #3DA970 100%);

/* Glass card overlay (on imagery) */
background: linear-gradient(180deg, rgba(255,255,255,0.0) 0%, rgba(28,26,36,0.7) 100%);
```

---

## 5. Tailwind Config

```ts
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "#F4F7FB",
          100: "#E7EDF5",
          200: "#CCD7E5",
          300: "#9FAFC5",
          400: "#627894",
          500: "#314A67",
          600: "#14213D",
          700: "#101A30",
          800: "#0B1224",
          900: "#070C18",
          DEFAULT: "#14213D",
        },
        brand: {
          50:  "#FAF7FE",
          100: "#F0E9FB",
          200: "#DCC9F6",
          300: "#C3A5EE",
          400: "#A87FE0",
          500: "#8B73CC",
          600: "#6F58B5",
          700: "#574694",
          800: "#3F3370",
          900: "#2A2150",
        },
        mint: {
          50:  "#F0FBF6",
          100: "#DAF5E5",
          200: "#B0EAC8",
          300: "#82DAA9",
          400: "#5BC68B",
          500: "#3DA970",
          600: "#2E885A",
          700: "#226A46",
        },
        peach: {
          50:  "#FFF6F0",
          100: "#FFEAD6",
          200: "#FFD0A8",
          300: "#FFB37A",
          400: "#FB9657",
          500: "#ED7A3F",
          600: "#C7613E",
        },
        cream: {
          50:  "#FBF8F2",
          100: "#F6EFDD",
          200: "#EDE0BE",
        },
        gray: {
          50:  "#FAFAF8",
          100: "#F4F2EE",
          200: "#E5E2DA",
          300: "#C9C4B8",
          400: "#A8A294",
          500: "#847D6E",
          600: "#635D52",
          700: "#423E37",
          800: "#292621",
          900: "#181613",
        },
        success: "#3DA970",
        warning: "#E8A93B",
        error:   "#C75370",
        info:    "#14213D",
        selection: "#3DA970",

        // Semantic surfaces (light)
        bg:          "#FBF8F2",
        surface:     "#FFFFFF",
        muted:       "#F4F2EE",

        // Dark-mode (use class strategy: dark:bg-bg-dark)
        "bg-dark":      "#1C1A24",
        "surface-dark": "#28253A",
      },
      fontFamily: {
        sans:    ["'Plus Jakarta Sans'", "Inter", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
      borderRadius: {
        sm:  "8px",
        md:  "12px",
        lg:  "16px",
        xl:  "20px",
        "2xl": "24px",
        pill: "999px",
      },
      boxShadow: {
        card:    "0 4px 16px rgba(20, 33, 61, 0.06)",
        elevated:"0 8px 24px rgba(20, 33, 61, 0.10)",
        button:  "0 4px 12px rgba(20, 33, 61, 0.25)",
      },
      backgroundImage: {
        "primary-gradient": "linear-gradient(135deg, #314A67 0%, #14213D 100%)",
        "brand-gradient":   "linear-gradient(135deg, #A87FE0 0%, #6F58B5 100%)",
        "hero-gradient":    "linear-gradient(160deg, #F0E9FB 0%, #FFE9F4 50%, #FFF6F0 100%)",
        "peach-gradient":   "linear-gradient(135deg, #FFB37A 0%, #ED7A3F 100%)",
        "mint-gradient":    "linear-gradient(135deg, #82DAA9 0%, #3DA970 100%)",
      },
    },
  },
};

export default config;
```

---

## 6. Typography

- **Family:** Plus Jakarta Sans (weights 400/500/600/700)
- **Display:** 32–40 px, weight 700, letter-spacing -0.02em
- **Title:** 24–28 px, weight 700
- **Heading:** 18–20 px, weight 600
- **Body:** 16 px, weight 400, line-height 1.5
- **Small:** 14 px, weight 500
- **Caption:** 12 px, weight 500, letter-spacing 0.02em

---

## 7. Usage Examples

### 7.1 Primary Button

```tsx
<button className="
  bg-primary
  text-white font-semibold text-base
  h-12 px-6 rounded-xl
  shadow-button
  active:translate-y-px
  hover:brightness-105
">
  Ofrecer viaje
</button>
```

Hover: `brightness(1.05)`. Pressed: shift to `primary-700`. Disabled: replace
background with `gray-200`, text `gray-400`.

### 7.1a Choice Selection

Use navy for text and default outlines; use green only when an option is
selected or a step is completed.

```tsx
<button className="
  border border-gray-200 bg-surface
  text-primary rounded-xl px-4 py-3
  data-[selected=true]:border-selection
">
  <span className="font-semibold">DNI argentino</span>
  <span className="h-5 w-5 rounded-full border border-gray-300
                   data-[selected=true]:border-selection
                   data-[selected=true]:bg-selection" />
</button>
```

### 7.2 Trip Card

```tsx
<article className="
  bg-surface rounded-2xl p-4
  border border-gray-200
  shadow-card
  flex flex-col gap-3
">
  <header className="flex items-center justify-between">
    <span className="text-xs font-semibold tracking-wide text-primary-700
                     bg-primary-100 px-2 py-1 rounded-pill">
      HOY · 06:00
    </span>
    <span className="text-xs text-gray-500">3 asientos</span>
  </header>

  <div className="flex flex-col gap-2 text-gray-800">
    <RouteRow from="Palermo" to="Retiro" />
  </div>

  <footer className="flex items-center justify-between pt-2 border-t border-gray-100">
    <DriverChip name="Cecilia Greirson" rating={4.9} />
    <span className="text-lg font-bold text-peach-600">ARS 2.500</span>
  </footer>
</article>
```

### 7.3 Success State

```tsx
<div className="bg-mint-50 border border-mint-200 rounded-xl p-4 flex gap-3">
  <CheckIcon className="text-mint-500" />
  <div>
    <p className="text-mint-700 font-semibold">Viaje completado</p>
    <p className="text-gray-600 text-sm">Ganancias de ARS 2.500 acreditadas.</p>
  </div>
</div>
```

### 7.4 Pricing Highlight

```tsx
<div className="bg-peach-gradient text-white rounded-2xl p-5">
  <p className="text-xs uppercase tracking-wider opacity-80">Ganaste</p>
  <p className="text-3xl font-bold">ARS 12.400</p>
  <p className="text-sm opacity-90">esta semana · 4 viajes</p>
</div>
```

### 7.5 Bottom Navigation

```tsx
<nav className="
  bg-surface border-t border-gray-200
  h-20 px-6
  flex items-center justify-around
">
  <NavItem icon={HomeIcon} label="Inicio" active />  {/* primary-600 */}
  <NavItem icon={MapIcon}  label="Viajes" />         {/* gray-500 */}
  <NavItem icon={MessageIcon} label="Mensajes" />
  <NavItem icon={WalletIcon} label="Billetera" />
  <NavItem icon={UserIcon}   label="Perfil" />
</nav>
```

Active item: icon + label in `primary-600`, with `primary-100` pill behind
the icon. Inactive: `gray-500`.

---

## 8. Spacing & Radius Scale

- **Spacing:** 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 56 / 80
- **Radius:**  8 (chips) / 12 (input) / 16 (button) / 20 (card) / 24 (sheet) / pill
- **Touch target:** 44 px minimum

---

## 9. Accessibility Cheat-Sheet

| Pair | Ratio | Use |
|---|---|---|
| `gray-800` on `cream-50`     | 13.5:1 | Body text on app bg |
| `white` on `primary-600`     | 5.8:1  | Primary button |
| `white` on `primary-700`     | 8.1:1  | Pressed button |
| `primary-700` on `primary-100` | 7.4:1 | Filled chip |
| `mint-700` on `mint-50`      | 8.0:1  | Success text |
| `peach-600` on `cream-50`    | 4.6:1  | Pricing emphasis |
| `gray-500` on `cream-50`     | 4.6:1  | Tertiary metadata (AA only) |

White text on `primary-500` (`#8B73CC`) is **3.9:1** — use only for large
display text (≥18 px bold or ≥24 px regular) or decorative surfaces, never
body copy.
