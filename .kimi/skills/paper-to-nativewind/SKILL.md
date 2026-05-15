# Paper → NativeWind

Convert Paper design exports into production React Native screens using NativeWind and the `@car/ui` design system.

## When to use

- Implementing a new screen from a Paper artboard
- Refactoring an existing stub screen to match Paper designs
- Extracting reusable components from repeated Paper patterns

## Prerequisites

- Paper MCP is connected at `http://127.0.0.1:29979/mcp`
- The app uses Expo Router + React Native + NativeWind 4
- `@car/ui` contains shared primitives and composite components

## Workflow

### 1. Export from Paper

Call the Paper MCP `get_jsx` tool with the artboard node ID:

```bash
curl -s -N -X POST http://127.0.0.1:29979/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "get_jsx",
      "arguments": {
        "nodeId": "309-0",
        "format": "tailwind"
      }
    }
  }' | grep '^data:' | sed 's/^data: //' | jq -r '.result.content[0].text' | jq -r '.' > .tmp-paper-export.tsx
```

Get the node ID from `get_basic_info` first:

```bash
curl -s -N -X POST http://127.0.0.1:29979/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "get_basic_info",
      "arguments": {}
    }
  }' | grep '^data:' | sed 's/^data: //' | jq -r '.result.content[0].text' | jq -r '.artboards[] | "\(.id): \(.name)"'
```

### 2. Element mapping

| Paper (web)     | NativeWind (RN)           | Notes                                                |
| --------------- | ------------------------- | ---------------------------------------------------- |
| `div`           | `View`                    | Container, layout, cards                             |
| `div` with text | `Text`                    | **Every text node must be wrapped in `<Text>`**      |
| `button`        | `Pressable`               | Prefer `@car/ui` `PrimaryButton` / `SecondaryButton` |
| `img`           | `Image` from `expo-image` | Use `<Image source={...} className="..." />`         |
| `input`         | `TextInput`               | Prefer `@car/ui` `LabeledInputField`                 |
| `span` / `p`    | `Text`                    | Inline text elements                                 |

### 3. Color tokens

Replace hardcoded hex values:

| Paper Hex | Token         | NativeWind Class                      |
| --------- | ------------- | ------------------------------------- |
| `#FBF8F2` | `cream-50`    | `bg-cream-50`                         |
| `#14213D` | `primary-600` | `text-primary-600` / `bg-primary-600` |
| `#635D52` | `warm-600`    | `text-warm-600`                       |
| `#3DA970` | `mint-500`    | `text-mint-500` / `bg-mint-500`       |
| `#E5E2DA` | `warm-200`    | `border-warm-200`                     |
| `#DCC9F6` | `brand-200`   | `bg-brand-200`                        |
| `#C9852B` | `peach-500`   | `text-peach-500`                      |
| `#F0FBF6` | `mint-50`     | `bg-mint-50`                          |
| `#F4F7FB` | `primary-50`  | `bg-primary-50`                       |

### 4. Spacing & sizing

| Paper Value       | Approx px | NativeWind Token    |
| ----------------- | --------- | ------------------- |
| `w-97.5`          | 390px     | `w-full`            |
| `px-6`            | 24px      | `px-screen`         |
| `px-4`            | 16px      | `px-card` or `px-4` |
| `gap-4`           | 16px      | `gap-stack`         |
| `rounded-[999px]` | pill      | `rounded-full`      |
| `rounded-[20px]`  | 20px      | `rounded-2xl`       |
| `rounded-[14px]`  | 14px      | `rounded-xl`        |

### 5. Typography

| Paper Size                  | Token   | NativeWind Class |
| --------------------------- | ------- | ---------------- |
| `text-[11px]`               | caption | `text-caption`   |
| `text-[13px]`               | small   | `text-small`     |
| `text-base` / `text-[16px]` | body    | `text-base`      |
| `text-[17px]`               | heading | `text-heading`   |
| `text-[28px]`               | display | `text-display`   |

Remove explicit `font-['Plus_Jakarta_Sans',...]` — NativeWind uses the configured font family.

### 6. Component extraction

Extract to `@car/ui` when a pattern appears in 3+ screens:

| Pattern                 | Component          | Location             |
| ----------------------- | ------------------ | -------------------- |
| Avatar + greeting       | `UserGreeting`     | `@car/ui`            |
| Origin/destination card | `SearchCard`       | `@car/ui`            |
| Vertical dots route     | `RouteIndicator`   | `@car/ui`            |
| Status badge            | `StatusBadge`      | `@car/ui`            |
| Section title + action  | `SectionHeader`    | `@car/ui`            |
| Route list with prices  | `RecentRoutesCard` | `@car/ui`            |
| Upcoming trip card      | `UpcomingTripCard` | `@car/ui`            |
| Buscar/Ofrecer toggle   | `SegmentedControl` | `@car/ui`            |
| Trip result card        | `TripResultCard`   | `@car/ui`            |
| Filter chip             | `FilterChip`       | `@car/ui`            |
| Primary CTA             | `PrimaryButton`    | `@car/ui`            |
| Secondary CTA           | `SecondaryButton`  | `@car/ui`            |
| White card              | `SectionCard`      | `@car/ui`            |
| Step scaffold           | `StepScreen`       | `@car/ui`            |
| Bottom tab bar          | `TabBar`           | `app/src/components` |

### 7. Screen template

```tsx
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
      <View className="gap-section px-screen">{/* Screen content */}</View>
    </ScrollView>
  );
}
```

### 8. Common gotchas

- **Remove fake status bar** (`9:41`, signal bars, battery) — app uses real system status bar
- **Remove fake home indicator** — handled via `useSafeAreaInsets()`
- **Never put raw text in `View`** — always wrap in `<Text>`
- **Never hardcode `h-[980px]`** — use `ScrollView` with flexible height
- **No `border-solid`** — NativeWind borders are solid by default
- **`grow shrink basis-[0%]`** → `flex-1`
- **Shadows**: use `shadow-card`, `shadow-elevated`, or inline `style={{ shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation }}`

### 9. Verification

Before committing:

- [ ] No raw `div` or `span` elements remain
- [ ] All text is inside `<Text>`
- [ ] No hardcoded hex values (except with `TODO`)
- [ ] Uses semantic spacing tokens (`px-screen`, `gap-section`)
- [ ] Safe areas via `useSafeAreaInsets()`
- [ ] Interactive elements use `Pressable` or `@car/ui` buttons
- [ ] Scrollable content uses `ScrollView`
- [ ] `bun run lint` passes
