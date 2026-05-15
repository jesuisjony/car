# Paper → NativeWind Conversion Guide

Turn Paper's React/Tailwind exports into production React Native screens using the `@car/ui` design system.

## 1. Export from Paper

Use the Paper MCP `get_jsx` tool with `styleFormat: 'tailwind'`:

```python
# Example Python snippet to call the Paper MCP
payload = {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
        "name": "get_jsx",
        "arguments": {
            "nodeId": "309-0",        # Artboard node ID
            "styleFormat": "tailwind"
        }
    }
}
```

Save the output to a temporary file (e.g. `.tmp-paper-export.tsx`).

## 2. Element Mapping

Paper exports web React. Map each HTML element to the correct React Native primitive:

| Paper (web)              | NativeWind (RN)           | Notes                                                           |
| ------------------------ | ------------------------- | --------------------------------------------------------------- |
| `div`                    | `View`                    | Container, layout, cards                                        |
| `div` with text children | `Text`                    | **Every text node must be wrapped in `<Text>`**                 |
| `button`                 | `Pressable`               | Use `@car/ui` `PrimaryButton` / `SecondaryButton` when possible |
| `img`                    | `Image` from `expo-image` | Prefer `<Image source={...} className="..." />`                 |
| `input`                  | `TextInput`               | Use `@car/ui` `LabeledInputField` for forms                     |
| `nav`                    | `View`                    | Tab bars — prefer the custom `TabBar` component                 |
| `article`                | `View`                    | Cards — prefer `@car/ui` `SectionCard`                          |
| `span` / `p`             | `Text`                    | Inline text elements                                            |

**Critical rule:** In React Native, text cannot be a direct child of `View` unless it's inside a `<Text>` component. Paper exports often put raw text inside `div`s. You must wrap every text string in `<Text className="...">`.

## 3. Color Token Mapping

Replace Paper's hardcoded hex values with design system tokens:

| Paper Hex | Design Token           | NativeWind Class                      |
| --------- | ---------------------- | ------------------------------------- |
| `#FBF8F2` | `cream-50`             | `bg-cream-50` / `text-cream-50`       |
| `#14213D` | `primary-600`          | `bg-primary-600` / `text-primary-600` |
| `#635D52` | `gray-600`             | `text-gray-600`                       |
| `#847D6E` | `gray-500`             | `text-gray-500`                       |
| `#3DA970` | `success` / `mint-500` | `bg-success` / `text-success`         |
| `#E5E2DA` | `gray-200`             | `border-gray-200` / `bg-gray-200`     |
| `#FFFFFF` | `surface`              | `bg-surface`                          |
| `#F4F2EE` | `muted`                | `bg-muted`                            |
| `#DCC9F6` | `brand-200`            | `bg-brand-200`                        |
| `#F0E9FB` | `brand-100`            | `bg-brand-100`                        |
| `#574694` | `brand-700`            | `text-brand-700`                      |
| `#C7832B` | `peach-500`            | `bg-peach-500`                        |
| `#F0FBF6` | `mint-50`              | `bg-mint-50`                          |
| `#F4F7FB` | `primary-50`           | `bg-primary-50`                       |
| `#111111` | —                      | Status bar chrome, ignore             |

**When a hex isn't in the design system:**

1. Check if it's close to an existing token (e.g. `#EEF3F0` ≈ `mint-50`)
2. If not, use the hex directly (`bg-[#EEF3F0]`) and add a `TODO: add to DESIGN.md` comment
3. Never add arbitrary colors to `tailwind.config.ts` without updating `DESIGN.md`

## 4. Spacing & Sizing Mapping

Paper uses a 4px grid but exports decimal values (e.g. `w-97.5`, `h-15.5`). These are **not** standard Tailwind classes. Map them to semantic tokens:

| Paper Value       | Approximate px | NativeWind Token                        |
| ----------------- | -------------- | --------------------------------------- |
| `w-97.5`          | 390px          | `w-full` or leave as `w-[390px]`        |
| `h-15.5`          | 62px           | `h-16` (64px) or `h-[62px]`             |
| `pt-5.25`         | 21px           | `pt-5` (20px) or `pt-[21px]`            |
| `px-6`            | 24px           | `px-screen`                             |
| `px-4`            | 16px           | `px-card` or `px-4`                     |
| `gap-4`           | 16px           | `gap-stack`                             |
| `gap-2.5`         | 10px           | `gap-2.5` or `gap-stack-sm`             |
| `rounded-[999px]` | pill           | `rounded-pill`                          |
| `rounded-[20px]`  | 20px           | `rounded-xl`                            |
| `rounded-[14px]`  | 14px           | `rounded-xl` (20px) or `rounded-[14px]` |
| `rounded-[11px]`  | 11px           | `rounded-lg` (16px) or `rounded-[11px]` |

**Professional rule:** Prefer semantic tokens (`px-screen`, `gap-stack`, `rounded-2xl`) over arbitrary values. Only use arbitrary values when the design truly requires a non-token size.

## 5. Typography Mapping

| Paper Font Size             | Design Token  | NativeWind Class              |
| --------------------------- | ------------- | ----------------------------- |
| `text-[11px]`               | caption       | `text-caption`                |
| `text-[13px]`               | small         | `text-small`                  |
| `text-sm` / `text-[14px]`   | small         | `text-small`                  |
| `text-base` / `text-[16px]` | body          | `text-body`                   |
| `text-[15px]`               | —             | `text-[15px]` or `text-small` |
| `text-[17px]`               | heading       | `text-heading`                |
| `text-[19px]`               | heading       | `text-heading`                |
| `text-lg` / `text-[18px]`   | heading       | `text-heading`                |
| `text-xl` / `text-[20px]`   | heading/title | `text-title`                  |
| `text-[28px]`               | display       | `text-display`                |

**Font weights:**

- `font-extrabold` (800) → `font-bold` (700) — design system max is 700
- `font-bold` (700) → `font-bold`
- `font-semibold` (600) → `font-semibold`
- `font-medium` (500) → `font-medium`

**Remove explicit font families.** NativeWind uses the configured `fontFamily: sans` automatically. Do not copy `font-['Plus_Jakarta_Sans',system-ui,sans-serif]` from Paper exports.

## 6. Component Extraction Checklist

Before pasting raw Paper export code into a screen, ask: **"Have I seen this pattern before?"**

Extract a component when a visual group appears in **3+ screens** or when the design clearly defines it as a reusable element:

| Pattern                     | Existing Component | Location             |
| --------------------------- | ------------------ | -------------------- |
| Avatar + greeting + name    | `UserGreeting`     | `@car/ui`            |
| Big origin/destination card | `SearchCard`       | `@car/ui`            |
| Vertical dots + line route  | `RouteIndicator`   | `@car/ui`            |
| Green/orange/neutral badge  | `StatusBadge`      | `@car/ui`            |
| Section title + "Ver todos" | `SectionHeader`    | `@car/ui`            |
| List of routes with prices  | `RecentRoutesCard` | `@car/ui`            |
| Upcoming trip with status   | `UpcomingTripCard` | `@car/ui`            |
| Buscar / Ofrecer toggle     | `SegmentedControl` | `@car/ui`            |
| Primary navy CTA            | `PrimaryButton`    | `@car/ui`            |
| Secondary outline CTA       | `SecondaryButton`  | `@car/ui`            |
| White card with shadow      | `SectionCard`      | `@car/ui`            |
| One-field step screen       | `StepScreen`       | `@car/ui`            |
| Bottom tab bar              | `TabBar`           | `app/src/components` |

## 7. Screen Implementation Pattern

Every screen file should follow this structure:

```tsx
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UserGreeting, SearchCard, RecentRoutesCard } from '@car/ui';

export default function SomeScreen(): JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
      }}
    >
      <View className="gap-section px-screen">
        {/* Screen content using extracted components */}
      </View>
    </ScrollView>
  );
}
```

**Rules:**

- Root: `ScrollView` with `bg-cream-50`
- Content wrapper: `View` with `px-screen` and `gap-section`
- Safe areas: use `useSafeAreaInsets()` and add to `contentContainerStyle`
- Never hardcode `pt-12` or `pb-8` for safe areas
- Use `gap-section` (32px) between major sections
- Use `gap-stack` (16px) inside cards

## 8. Common Gotchas

### Images & Icons

Paper exports empty icon placeholders (`<div className="" />`). Replace with `@car/ui` `Icon`:

```tsx
import { Icon } from '@car/ui';

<Icon name="calendar" size={16} className="text-primary-600" strokeWidth={2.5} />;
```

### Status Bar

Paper includes a fake status bar (`9:41`, signal bars, battery). **Remove it.** The app uses the real system status bar.

### Home Indicator

Paper includes a fake home indicator bar at the bottom. **Remove it.** The app handles this via `useSafeAreaInsets()`.

### Shadows

Paper uses box-shadow syntax like `[box-shadow:#14213D14_0px_2px_8px]`. Use NativeWind shadow tokens:

- Cards: `shadow-card`
- Elevated modals: `shadow-elevated`
- Buttons: `shadow-button`

### Borders

Paper uses `border border-solid border-[#E5E2DA]`. In NativeWind:

```tsx
// Correct
className = 'border border-gray-200';

// Wrong — NativeWind doesn't need border-solid
className = 'border border-solid border-gray-200';
```

### Flexbox

Paper uses `grow shrink basis-[0%]`. In NativeWind:

```tsx
// Paper
className = 'grow shrink basis-[0%]';

// NativeWind
className = 'flex-1';
```

### Scroll vs Fixed Height

Paper artboards are fixed height (e.g. 980px). The app uses `ScrollView` with flexible height. **Never** hardcode `h-[980px]` on a screen. Let content scroll naturally.

## 9. Quick Conversion Script

For bulk replacements, save the Paper export to a file and run:

```bash
# Basic regex replacements (use with caution)
sed -i '' \
  -e 's/<div/<View/g' \
  -e 's/<\/div>/<\/View>/g' \
  -e 's/<span/<Text/g' \
  -e 's/<\/span>/<\/Text>/g' \
  -e 's/bg-\[#FBF8F2\]/bg-cream-50/g' \
  -e 's/text-\[#14213D\]/text-primary-600/g' \
  -e 's/bg-\[#14213D\]/bg-primary-600/g' \
  -e 's/text-\[#635D52\]/text-gray-600/g' \
  -e 's/border-\[#E5E2DA\]/border-gray-200/g' \
  -e 's/rounded-\[999px\]/rounded-pill/g' \
  -e 's/rounded-\[20px\]/rounded-xl/g' \
  .tmp-paper-export.tsx
```

**Always review manually after regex.** Automated replacement cannot handle semantic extraction, icon mapping, or interactivity.

## 10. Verification Checklist

Before committing a converted screen:

- [ ] No raw `div` or `span` elements remain
- [ ] All text is inside `<Text>`
- [ ] No hardcoded hex values (except with `TODO` comment)
- [ ] Uses semantic spacing tokens (`px-screen`, `gap-section`, `gap-stack`)
- [ ] Safe areas handled via `useSafeAreaInsets()`
- [ ] Interactive elements use `Pressable` or `@car/ui` buttons
- [ ] Scrollable content uses `ScrollView`, not fixed height
- [ ] Icons imported from `@car/ui` `Icon` component
- [ ] Reusable patterns extracted to `@car/ui` components
- [ ] `bun run lint` passes
- [ ] Screen tested in app (Expo Go or simulator)
