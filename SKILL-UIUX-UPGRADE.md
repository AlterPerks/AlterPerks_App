# AlterPerks · UI/UX World-Class Upgrade Skill

## How to run this skill

In a new Claude Code session say:

> `Run @SKILL-UIUX-UPGRADE.md`

Claude must apply the upgrades in the phases listed below, running the app on a
connected device between phases and visually verifying each change. **Run the
admin portal skill first** — the admin portal reuses many of these components.

---

## North-star references

Design bar: **Monzo**, **Citymapper**, **Revolut**, **Duolingo** for motion and
celebration moments. Not Material Design defaults, not stock Expo UI.

---

## Phase 1 · Design system foundation

### 1.1 Typography scale

Install **Inter** (variable) + **JetBrains Mono** (for numerics like points):

```bash
npx expo install expo-font
npm install @expo-google-fonts/inter @expo-google-fonts/jetbrains-mono
```

Preload in `app/_layout.tsx`:

```tsx
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

const [loaded] = useFonts({
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold,
  JetBrainsMono_700Bold,
});

useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
if (!loaded) return null;
```

Add to `tailwind.config.js`:
```js
fontFamily: {
  sans: ['Inter_400Regular'],
  medium: ['Inter_500Medium'],
  semibold: ['Inter_600SemiBold'],
  bold: ['Inter_700Bold'],
  extrabold: ['Inter_800ExtraBold'],
  mono: ['JetBrainsMono_700Bold'],
}
```

Typography scale (apply via className, not ad-hoc Text):
- Display XL: `text-[44px] leading-[48px] font-extrabold tracking-[-0.02em]`
- Display L:  `text-[34px] leading-[40px] font-bold tracking-[-0.02em]`
- Heading:    `text-[22px] leading-[28px] font-bold`
- Title:      `text-[17px] leading-[22px] font-semibold`
- Body:       `text-[15px] leading-[22px]`
- Caption:    `text-[13px] leading-[18px]`
- Micro:      `text-[11px] leading-[14px] tracking-[0.08em] uppercase`
- Number:     `font-mono text-[28px]` for points readouts

Create `src/components/ui/Typography.tsx` with `<Display>`, `<Heading>`, `<Body>`,
`<Caption>`, `<Number>` components so the scale isn't re-typed everywhere.

### 1.2 Color tokens (semantic, not raw)

Extend `tailwind.config.js`:
```js
colors: {
  primary:  { DEFAULT: '#00A54F', 50: '#E6F7EE', 100: '#B8E6CC', 500: '#00A54F', 600: '#008A42', 700: '#006A33' },
  ink:      { 900: '#0A0A0A', 800: '#1D1D1B', 600: '#4B4B4A', 400: '#9CA3AF', 200: '#E5E7EB', 100: '#F3F4F6', 50: '#FAFAF9' },
  gold:     { DEFAULT: '#FFD700', 600: '#CCA900' },
  success:  '#10B981',
  warning:  '#F59E0B',
  danger:   '#EF4444',
  info:     '#3B82F6',
  surface:  { DEFAULT: '#FFFFFF', alt: '#F6F7F5' },
}
```

Never reference raw hex in components after this phase — always use tokens.

### 1.3 Spacing & radii

4pt grid enforced. Use Tailwind's default `p-1`-`p-10`. Custom radii:
```js
borderRadius: { 'xl': '16px', '2xl': '20px', '3xl': '28px', pill: '9999px' }
```
Cards always `rounded-2xl`. Buttons `rounded-2xl` (standard) or `rounded-pill`
(chips/tags).

### 1.4 Shadows

Platform-aware shadow helpers in `src/components/ui/shadow.ts`:
```ts
export const shadow = {
  sm: Platform.select({ ios: { shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.04, shadowRadius:4 }, android: { elevation: 1 } }),
  md: Platform.select({ ios: { shadowColor:'#000', shadowOffset:{width:0,height:4}, shadowOpacity:0.06, shadowRadius:12 }, android: { elevation: 3 } }),
  lg: Platform.select({ ios: { shadowColor:'#000', shadowOffset:{width:0,height:12}, shadowOpacity:0.10, shadowRadius:24 }, android: { elevation: 8 } }),
};
```

---

## Phase 2 · Motion & haptics

### 2.1 Standard transitions

Install: already have `react-native-reanimated` and `react-native-gesture-handler`.

Define motion tokens in `src/utils/motion.ts`:
```ts
import { withSpring, withTiming, Easing } from 'react-native-reanimated';
export const spring = { damping: 16, stiffness: 180, mass: 0.8 };
export const springFast = { damping: 18, stiffness: 260, mass: 0.6 };
export const ease = (dur = 220) => ({ duration: dur, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
```

Every interactive element uses `withSpring` for press feedback, never
`TouchableOpacity` default. Wrap `Pressable` in a reusable `<PressableScale>`:
```tsx
// Scales from 1.0 → 0.96 on press-in, springs back on release.
```

### 2.2 Haptics

`npx expo install expo-haptics`. Fire on:
- Button press (`ImpactFeedbackStyle.Light`)
- Successful journey commit (`NotificationFeedbackType.Success`)
- Reward redemption (`NotificationFeedbackType.Success`)
- Streak milestone (3/7/14/30 days) — heavy + success combo
- Error / validation fail (`NotificationFeedbackType.Error`)

Wrap in `src/utils/haptics.ts` so calls are one line: `tap()`, `success()`, `error()`,
`celebrate()`. Honor OS reduce-motion setting via `AccessibilityInfo.isReduceMotionEnabled()`.

### 2.3 Celebration moments

Three big moments deserve a full-screen animation:

1. **First journey completed**: confetti + "You earned your first perks" bottom sheet
2. **Streak milestone**: fire icon growing + count-up animation on streak number
3. **Reward redemption**: gold coin sliding out of pocket + "Show this at the till"

Use `react-native-confetti-cannon` for confetti (one-time dep) OR build a small
particle system with Reanimated. Lottie is an alternative if you want designer-
authored JSON animations.

---

## Phase 3 · Screen-by-screen polish

### 3.1 Welcome screen

Current: solid green, centered logo, two buttons.

Upgraded:
- Background: subtle animated gradient (green 500 → green 600 → green 700) that
  slowly shifts with `useAnimatedStyle` + sinusoidal progress
- 3-page carousel hero above buttons: "Earn off-peak perks" / "Skip the rush" /
  "Save the planet" — each with a custom SVG illustration (see 3.7)
- Dots pagination
- Buttons at bottom with translucent card behind for legibility over gradient

### 3.2 Login / Register

- Inline validation on blur (not just on submit)
- Password strength meter on register (zxcvbn is overkill; ship a 4-tier
  length+class heuristic)
- Password visibility toggle (`eye` / `eye-off` from lucide)
- "Continue with Google" button with Google G icon (SVG, not emoji)
- Smooth keyboard avoidance: use `react-native-keyboard-controller` for true
  instant follow (better than `KeyboardAvoidingView`'s lag)

### 3.3 Dashboard (`(tabs)/index.tsx`)

Upgrade the hero card:
- Points total in mono font, huge (32px), with number count-up animation when it
  changes (`react-native-reanimated-count`)
- Streak row: flame icon whose color deepens with streak length
  (orange 100 → orange 500 → red 500 → purple 500 at 30+)
- CO2 row: tree icon, show "equivalent to X trees planted" microcopy

Add below the "Travel now" card:
- Weekly heat-strip: 7 mini-cells showing points earned each day of the current week
- Featured challenge card with progress bar
- Nearest-station crowding widget (uses location permission; fallback to default
  commute from profile)

Pull-to-refresh everywhere with custom indicator (AlterPerks green spinner).

### 3.4 Crowding tab

- Group by status severity (Severe/Minor first, then Good Service) — not alphabetical
- Sticky header filter chips: All / Running / Disrupted
- Line color swatches matching official TfL line colors (add `src/config/lineColors.ts`)
- Each line tap → detail sheet with full `reason`, affected stations, updated-at

### 3.5 Rewards tab

- Top: "Filter by points you have" toggle — when on, greys out unaffordable rewards
- Tabbed partner sections (horizontal scroll of partner chips)
- Each reward card: partner logo (expo-image, memory-disk cache) + reward name
  + points chip. Unaffordable cards get a padlock icon overlay.
- Empty state when no rewards: illustration + "New rewards added weekly"

### 3.6 Profile tab

- Avatar upload flow: tap avatar → action sheet → camera / photo library →
  `expo-image-picker` + Supabase Storage bucket `avatars` (create in migration)
- Stats grid: 4 up (Points / Streak / Longest streak / CO2), each tappable to
  drill into history filtered by that dimension
- Settings rows with chevrons, section headers, destructive "Sign out" in its own
  section

### 3.7 Custom illustrations

Commission or source 3–5 SVG illustrations (UnDraw has a clean set, free, edit
colors to AlterPerks green). Targets:
- Empty journey history
- Empty rewards (no redemptions)
- Error boundary fallback
- Welcome carousel (3 scenes)

Store in `assets/illustrations/` and render with `react-native-svg`.

---

## Phase 4 · Empty / loading / error states

Every list view gets three paths:

1. **Skeleton** (not spinner) for first-load: grey pulsing rects matching the
   shape of real rows, 3–5 items. `src/components/ui/Skeleton.tsx` with a
   Reanimated opacity loop.
2. **Empty**: illustration + message + optional CTA
3. **Error**: illustration + terse message + "Try again" button

Replace every `<ActivityIndicator>` in list contexts with skeleton rows.

---

## Phase 5 · Dark mode

1. `useColorScheme()` from `react-native` + manual override in profile settings
2. Color tokens extended with dark variants in tailwind config
3. Screen backgrounds:
   - Light: `#FAFAF9`
   - Dark: `#0A0A0A`
4. Cards:
   - Light: `#FFFFFF`
   - Dark: `#1C1C1E`
5. Status bar style switches with theme
6. Splash + icon stay green (brand)

Test every screen in both themes; the Crowding live-status dots must be equally
legible on both backgrounds.

---

## Phase 6 · Accessibility pass

### Requirements

- Every `Pressable` has `accessibilityLabel` + `accessibilityRole`
- Every Image has `accessibilityLabel` or `accessibilityRole="image"` + caption
- Colors meet WCAG AA: 4.5:1 for normal text, 3:1 for large text
  - Primary green on white: 4.59:1 ✓
  - White on primary green: passes ✓
  - Ink/600 (#4B4B4A) on surface/alt (#F6F7F5): 8.6:1 ✓
- Touch targets minimum 44×44 (enforced at Button, Chip, IconButton level)
- Dynamic Type: font scales with OS setting (use `allowFontScaling` properly;
  cap at 1.3× for layout-critical elements)
- Screen reader order matches visual order
- All interactive images/icons paired with text labels

Run `accessibilityAuditor` (manual checklist + simulator VoiceOver / TalkBack
pass on every screen).

---

## Phase 7 · Onboarding flow

First-run only, tracked in profile via new column `onboarding_completed_at`:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
```

Flow (5 screens, dismissable skip on screen 1):
1. Welcome w/ app summary
2. Permissions: push + location (request in context with explanation)
3. Set default commute: two StationPicker rows
4. Preview: "Here's what you could earn" — shows calculated points for user's
   default departure time tomorrow morning
5. Complete — "You're in. See your dashboard" CTA

Skip logic: `if profile.onboarding_completed_at IS NULL → route to /onboarding`.

---

## Phase 8 · Referral system

- New table `referrals(id, referrer_user_id, referee_user_id, created_at, bonus_awarded bool)`
- Each user has a shareable referral code (6 alphanumeric chars, stored on
  profile). Share via `expo-sharing`.
- On registration, check URL params or input field for `?ref=CODE`; link
  accounts + award both users 200 points on referee's first completed journey.

---

## Acceptance criteria

- [ ] Inter + JetBrains Mono load on splash; no font flash on launch
- [ ] Design system tokens used everywhere; zero raw hex in new code
- [ ] Every press has haptic + scale feedback
- [ ] Pull-to-refresh on dashboard, crowding, rewards, history
- [ ] Skeleton loaders everywhere (no bare spinners in lists)
- [ ] Empty + error states illustrated on every list
- [ ] Dark mode toggles cleanly; zero layout jumps
- [ ] WCAG AA contrast passes on every screen (verify with Stark or manual)
- [ ] TalkBack / VoiceOver reads every screen end-to-end without confusion
- [ ] Onboarding appears first launch, doesn't on subsequent launches
- [ ] Celebration animations trigger on journey complete, streak milestones,
      redemption success
- [ ] Admin portal (from `SKILL-ADMIN-PORTAL.md`) inherits the same typography
      scale, spacing, tokens
