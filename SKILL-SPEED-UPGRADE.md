# AlterPerks · Speed & Performance Upgrade Skill

## How to run this skill

In a new Claude Code session say:

> `Run @SKILL-SPEED-UPGRADE.md`

Claude must execute the measurement phase first, apply the tuning in order, and
re-measure after each change so wins are attributable. **Run this skill after
the admin portal and UI/UX skills** — you don't optimize screens that are about
to be rewritten.

---

## Measurement first (no blind optimization)

Before changing anything, record baselines:

### 1. Cold start (native)

Add to `app/_layout.tsx` top-level:
```ts
import { setPerfLogsEnabled } from 'react-native';
if (__DEV__) setPerfLogsEnabled(true);
```

Use `adb shell am start -W com.alterperks.app/.MainActivity` on Android and
record `ThisTime` and `TotalTime` (ms) — run 5 times, take median.

Target: **< 1800ms cold start** on a mid-range device (Samsung A-series, Pixel 6a).

### 2. JS bundle size

```bash
cd d:/Apps/AlterPerks
npx expo export --platform ios --dump-sourcemap --output-dir dist-audit
du -sh dist-audit/_expo/static/js/
```

Target: **< 4 MB** for the production Hermes bundle (uncompressed). Keep the
sourcemaps — you'll need them for the next step.

### 3. Bundle composition

```bash
npx source-map-explorer dist-audit/_expo/static/js/ios/*.js \
    dist-audit/_expo/static/js/ios/*.map --html bundle-report.html
```

Open the HTML report. Document the top 10 modules by size — these are your
optimization targets.

### 4. Per-screen mount time

Add `src/utils/perf.ts`:
```ts
import { InteractionManager } from 'react-native';
export function measureMount(name: string) {
  const t0 = Date.now();
  return () => {
    InteractionManager.runAfterInteractions(() => {
      const ms = Date.now() - t0;
      if (__DEV__) console.log(`[mount] ${name}: ${ms}ms`);
      // In prod, post to a perf endpoint.
    });
  };
}
```

Call at top of every screen:
```tsx
useEffect(measureMount('Dashboard'), []);
```

Target: **dashboard < 250 ms, lists < 350 ms** to first usable paint.

### 5. List scroll FPS

Enable dev menu → Performance Monitor. Scroll each list (crowding, rewards,
history, admin users). Record FPS during normal scroll AND fast-fling.

Target: **steady 60 FPS normal, dips ≥ 55 on fling**. React Native new
architecture + FlashList should get this easily; if you see < 50, investigate.

---

## Phase 1 · Bundle size wins

### 1.1 Route-level lazy imports

Expo Router lazy-loads routes automatically. Audit that no `(stack)` route is
imported eagerly anywhere — search for `import.*stack/` outside `_layout.tsx`.

### 1.2 Icon tree-shaking

`lucide-react-native` is ~3 MB if imported wrong. Ensure:
```ts
// GOOD — tree-shakes to just that icon
import { MapPin } from 'lucide-react-native';

// BAD — imports everything
import * as Icons from 'lucide-react-native';
```

Add to `metro.config.js`:
```js
config.resolver.unstable_enablePackageExports = true;
```

This enables package `exports` field resolution which lucide uses for better
tree-shaking.

### 1.3 Date library audit

`date-fns` is fine **if** you use named imports from specific files:
```ts
// GOOD
import format from 'date-fns/format';
import formatRelative from 'date-fns/formatRelative';

// BAD — pulls locales + whole API surface
import { format, formatRelative } from 'date-fns';
```

Grep for the bad pattern and fix. Consider `@formkit/tempo` or `dayjs` as
lighter alternatives (40KB vs 200KB for used subset).

### 1.4 Avoid moment, lodash, axios

None should be in the graph. `grep -l "'moment'\|'lodash'\|'axios'" node_modules`
— if any of your direct deps depend on them, replace the dep.

### 1.5 SVG strategy

`react-native-svg` inline SVGs compile to bytecode in Hermes. But large
illustration SVGs bloat the bundle. For illustrations > 20KB source, convert to
PNG at 2× / 3× and use `expo-image`.

Rule: inline SVG for icons (< 5KB each), `expo-image` PNG for illustrations.

---

## Phase 2 · React Query tuning

### 2.1 Global defaults

`app/_layout.tsx`:
```ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,       // 5 min — most app data isn't volatile
      gcTime: 1000 * 60 * 30,         // 30 min — keep warm in RAM
      retry: 2,
      refetchOnWindowFocus: false,    // false on native (no concept of focus)
      refetchOnReconnect: 'always',   // but DO refresh on network reconnect
    },
  },
});
```

### 2.2 Per-query overrides

- `useStations`: `staleTime: 1000 * 60 * 60` (1 h) — data barely changes
- `useProfile`: `staleTime: 1000 * 30` (30 s) — points update frequently
- `useRewards`: `staleTime: 1000 * 60 * 10` (10 min)
- TfL line status (`useQuery(['tfl-line-status'])`): `staleTime: 60_000` +
  `refetchInterval: 60_000` — live data

### 2.3 Prefetch on hover/focus

When user is on `(tabs)/index`, prefetch rewards + crowding so tab switch is
instant:
```ts
useEffect(() => {
  queryClient.prefetchQuery({ queryKey: ['rewards'], queryFn: fetchRewards });
  queryClient.prefetchQuery({ queryKey: ['tfl-line-status'], queryFn: ... });
}, []);
```

### 2.4 Optimistic mutations

Journey commit, reward redemption, avatar upload — all should be optimistic:
```ts
useMutation({
  mutationFn: commitJourney,
  onMutate: async (newJourney) => {
    await queryClient.cancelQueries({ queryKey: ['journeys', user.id] });
    const prev = queryClient.getQueryData(['journeys', user.id]);
    queryClient.setQueryData(['journeys', user.id], (old) => [newJourney, ...(old ?? [])]);
    return { prev };
  },
  onError: (err, _, ctx) => {
    if (ctx?.prev) queryClient.setQueryData(['journeys', user.id], ctx.prev);
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys', user.id] }),
});
```

UI reflects the change before the network round-trip finishes.

---

## Phase 3 · Supabase query discipline

### 3.1 Select only what you render

Every `supabase.from('...').select('*')` is a bandwidth + memory tax. Replace
with explicit column lists. Example:

```ts
// BEFORE
supabase.from('rewards').select('*, partner:partners(*)')

// AFTER — drop columns you never display
supabase.from('rewards').select(`
  id, name, description, points_cost, category, image_url,
  partner:partners(id, name, logo_url, category)
`)
```

Sweep `src/hooks/*.ts` + every screen. Typical savings: 20–40% on response size.

### 3.2 Pagination on lists

- History screen: `.range(0, 49)`, load more on scroll end
- Admin user list: same pattern, 50 per page
- FlashList: use `onEndReached` with `onEndReachedThreshold={0.6}`

### 3.3 Indexes (DB side)

Already applied in migration 0001. Verify with `EXPLAIN (ANALYZE)` against the
hottest queries (profile loads, points history, rewards list). Add more indexes
if you see Seq Scans on tables > 1000 rows.

---

## Phase 4 · Rendering optimization

### 4.1 Memoization

Every list row component: `React.memo` with custom comparator on the key fields
that actually affect visual output.

```tsx
export const JourneyRow = memo(function JourneyRow({ journey }) { ... },
  (a, b) => a.journey.id === b.journey.id &&
            a.journey.status === b.journey.status &&
            a.journey.points_earned === b.journey.points_earned);
```

### 4.2 Avoid inline objects/functions in lists

Every `renderItem={({ item }) => <Foo onPress={() => doThing(item)} />}` creates
a new function per render. Hoist:
```tsx
const renderItem = useCallback(({ item }) => <Foo item={item} onPress={handler} />, [handler]);
```

### 4.3 useMemo for expensive derivations

`matches` in `StationPicker` is already `useMemo`'d — verify this pattern
throughout (filter/sort/aggregate operations).

### 4.4 InteractionManager for post-commit work

When a user commits a journey, don't block the navigation with the points-
transaction insert. Navigate immediately, then:
```ts
InteractionManager.runAfterInteractions(() => {
  // write points_transactions, invalidate queries, etc.
});
```

---

## Phase 5 · Image pipeline

### 5.1 expo-image everywhere

Already in `package.json`. Audit that every `<Image>` usage is from `expo-image`,
not `react-native`.

### 5.2 Blurhash placeholders

For partner logos (which come from Supabase Storage), precompute blurhashes on
upload (use `blurhash-python-utils` or a Supabase Edge Function). Store in the
partners row as `logo_blurhash`.

```tsx
<Image
  source={{ uri: partner.logo_url }}
  placeholder={{ blurhash: partner.logo_blurhash }}
  contentFit="cover"
  cachePolicy="memory-disk"
  transition={180}
/>
```

### 5.3 Server-side image transforms

Supabase Storage supports query-param transforms:
```
<bucket-url>/avatar.png?width=96&height=96&resize=cover
```

Request the exact size you'll render. Don't ship 2048×2048 avatars to 48dp slots.

---

## Phase 6 · Native-side wins

### 6.1 Hermes precompile

Already on (Expo SDK 52 default). Verify:
```bash
grep '"jsEngine"' app.json 2>&1 || grep -R "jsEngine" app.config.js
```

No output = Hermes (default). Release builds already use `.hbc` bytecode.

### 6.2 Proguard / R8 (Android)

Currently disabled in `android/app/build.gradle`:
```gradle
def enableProguardInReleaseBuilds = false
```

Flip to `true` AFTER you've added Proguard keep-rules for:
- `react-native-reanimated`
- `@react-native-google-signin`
- `expo-modules-core`

Expected win: 3–5 MB off the release APK, 5–10% faster cold start (smaller dex).

### 6.3 Enable resource shrinking

```gradle
def enableShrinkResourcesInReleaseBuilds = true
```

Requires Proguard on. Prunes unused drawables/strings.

### 6.4 ABI splits (optional)

Build per-ABI APKs instead of one fat APK. Each user downloads only their
architecture (arm64-v8a for 99% of modern devices). Saves ~50% install size.

```gradle
android {
  splits {
    abi {
      enable true
      reset()
      include 'arm64-v8a', 'armeabi-v7a'
      universalApk false
    }
  }
}
```

Caveat: Google Play Bundle already does this automatically. Only worth it for
sideloaded APKs.

---

## Phase 7 · Network & offline

### 7.1 Connection quality detection

`npx expo install @react-native-community/netinfo`. Surface a banner if offline.
Show last-cached data with "Stale" chip rather than spinner.

### 7.2 Request batching

Dashboard loads 4 queries concurrently (profile, rewards, crowding, next
challenge). Already parallel via independent `useQuery`s — verify Network tab
shows them starting at the same timestamp.

### 7.3 Realtime subscriptions (selective)

Supabase realtime is cheap per-row but adds WebSocket overhead. Only subscribe
on screens that need it:
- Profile screen: subscribe to `profiles` for live points updates
- Admin dashboard: subscribe to `journeys` inserts for live counter
- Elsewhere: poll / refetchInterval

Unsubscribe on unmount.

---

## Phase 8 · Admin portal specifics

Reference `SKILL-ADMIN-PORTAL.md`. Extra tuning:
- CSV exports: stream with `res.writer` rather than building the whole string
  in memory (for 10k+ row exports)
- Charts: `recharts` on web only, lazy-loaded via dynamic import:
  ```ts
  const Chart = lazy(() => import('./AdminChart'));
  ```
- Aggregate queries use the `admin_daily_metrics` view (not raw group-by on
  journeys every dashboard load)

---

## Phase 9 · Monitoring in production

Wire Sentry (token already in `.env.local` → `SENTRY_AUTH_TOKEN`):

```bash
npx expo install @sentry/react-native
```

```ts
// App entry
import * as Sentry from '@sentry/react-native';
Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.2,
  profilesSampleRate: 0.1,
  enableAutoPerformanceTracing: true,
});
```

Sourcemap upload on build:
```bash
npx sentry-expo-upload-sourcemaps dist
```

Metrics to alert on:
- Cold start P95 > 3000 ms
- Any screen mount P95 > 800 ms
- JS error rate > 1% of sessions
- Supabase 5xx rate > 0.5%

---

## Acceptance criteria

Measured against baseline recorded in Phase 0:

- [ ] Cold start P50 reduced by ≥ 30%
- [ ] JS bundle size reduced by ≥ 25%
- [ ] Dashboard mount < 250 ms (P95)
- [ ] All lists scroll at 60 FPS median, ≥ 55 FPS fling
- [ ] No `select('*')` in any user-facing query
- [ ] Every list paginates (no unbounded `.limit()`)
- [ ] Optimistic mutations on journey commit + reward redeem + profile updates
- [ ] Proguard + resource shrinking enabled on release build; APK < 30 MB
- [ ] Sentry catches errors in production; sourcemaps resolve to original lines
- [ ] Sentry dashboard shows P50/P95 for cold start + top 5 screens
