# AlterPerks · Phase C — Monetization Skill

## How to run

> `Run @SKILL-PHASE-C-MONETIZATION.md`

Run after Phases A & B. Adds prize draws, ticket booking flow, automated journey
logging via geofence, fare comparison, affiliate tracking, and the AI support
chatbot.

---

## 1. Prize draws

### Schema (`0013_prize_draws.sql`)
```sql
CREATE TABLE IF NOT EXISTS prize_draws (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  prize_value_gbp NUMERIC(10,2),
  entry_cost_points INTEGER NOT NULL CHECK (entry_cost_points > 0),
  max_entries_per_user INTEGER NOT NULL DEFAULT 10,
  opens_at TIMESTAMPTZ NOT NULL,
  closes_at TIMESTAMPTZ NOT NULL,
  drawn_at TIMESTAMPTZ,
  winner_id UUID REFERENCES profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prize_draw_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draw_id UUID NOT NULL REFERENCES prize_draws(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entries_count INTEGER NOT NULL DEFAULT 1,
  points_spent INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (draw_id, user_id)
);

ALTER TABLE prize_draws        ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_draw_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_draws"      ON prize_draws FOR SELECT USING (is_active = true);
CREATE POLICY "own_entries_read"  ON prize_draw_entries FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "admin_draws_write" ON prize_draws FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE OR REPLACE FUNCTION enter_prize_draw(
  p_draw_id UUID,
  p_entries INTEGER
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user UUID := auth.uid();
  v_draw prize_draws%ROWTYPE;
  v_cost INTEGER;
  v_existing INTEGER;
  v_balance INTEGER;
BEGIN
  IF v_user IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'unauthenticated'); END IF;
  IF p_entries <= 0 THEN RETURN jsonb_build_object('success', false, 'error', 'invalid_entries'); END IF;

  SELECT * INTO v_draw FROM prize_draws WHERE id = p_draw_id AND is_active = true;
  IF NOT FOUND OR NOW() < v_draw.opens_at OR NOW() > v_draw.closes_at THEN
    RETURN jsonb_build_object('success', false, 'error', 'draw_not_open');
  END IF;

  SELECT COALESCE(entries_count, 0) INTO v_existing FROM prize_draw_entries
   WHERE draw_id = p_draw_id AND user_id = v_user;
  IF v_existing + p_entries > v_draw.max_entries_per_user THEN
    RETURN jsonb_build_object('success', false, 'error', 'cap_exceeded');
  END IF;

  v_cost := p_entries * v_draw.entry_cost_points;
  SELECT total_points INTO v_balance FROM profiles WHERE id = v_user;
  IF v_balance < v_cost THEN
    RETURN jsonb_build_object('success', false, 'error', 'insufficient_points');
  END IF;

  UPDATE profiles SET total_points = total_points - v_cost WHERE id = v_user;
  INSERT INTO points_transactions (user_id, amount, type, description, balance_after)
  VALUES (v_user, -v_cost, 'redeemed', 'Prize draw entry', v_balance - v_cost);

  INSERT INTO prize_draw_entries (draw_id, user_id, entries_count, points_spent)
  VALUES (p_draw_id, v_user, p_entries, v_cost)
  ON CONFLICT (draw_id, user_id) DO UPDATE SET
    entries_count = prize_draw_entries.entries_count + EXCLUDED.entries_count,
    points_spent  = prize_draw_entries.points_spent  + EXCLUDED.points_spent;

  RETURN jsonb_build_object('success', true, 'entries_added', p_entries, 'new_balance', v_balance - v_cost);
END; $$;
```

### Screen
`app/(stack)/prize-draws/index.tsx` — list of active draws with countdown, CTA.
`app/(stack)/prize-draws/[id].tsx` — detail + entry slider.

---

## 2. Auto-log via geofence (the big one)

### Packages
```bash
npx expo install expo-location expo-task-manager expo-background-fetch
```

### Background location task

Create `src/services/geofence.ts`:
```ts
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { supabase } from './supabase';

export const GEOFENCE_TASK = 'alterperks-geofence-task';

// Minimum distance a user must move before we check for nearest station.
const MIN_DISTANCE_M = 250;

TaskManager.defineTask(GEOFENCE_TASK, async ({ data, error }) => {
  if (error) { console.error(error); return; }
  const { locations } = data as { locations: Location.LocationObject[] };
  if (!locations?.length) return;
  const { latitude, longitude } = locations[locations.length - 1].coords;

  // Use Haversine RPC to find nearest station
  const { data: station } = await supabase.rpc('find_nearest_station', {
    p_lat: latitude, p_lng: longitude, p_max_km: 0.25,
  });
  if (!station?.[0]) return;

  // If user has a committed journey starting at this station within +/- 30 min,
  // transition it to 'in_progress'.
  await supabase.rpc('auto_start_journey', {
    p_station_id: station[0].id,
    p_lat: latitude, p_lng: longitude,
  });
});

export async function startBackgroundLocationTracking() {
  const fg = await Location.requestForegroundPermissionsAsync();
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (fg.status !== 'granted' || bg.status !== 'granted') return false;

  await Location.startLocationUpdatesAsync(GEOFENCE_TASK, {
    accuracy: Location.Accuracy.Balanced,
    distanceInterval: MIN_DISTANCE_M,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'AlterPerks is tracking your journey',
      notificationBody: 'We log your off-peak commute to award points.',
      notificationColor: '#00A54F',
    },
  });
  return true;
}
```

### SQL support functions (`0014_geofence.sql`)

```sql
-- Haversine distance in km
CREATE OR REPLACE FUNCTION find_nearest_station(
  p_lat NUMERIC, p_lng NUMERIC, p_max_km NUMERIC DEFAULT 1.0
)
RETURNS TABLE (id UUID, name TEXT, distance_km NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.name,
         (2 * 6371 * asin(sqrt(
            power(sin(radians(p_lat - s.latitude) / 2), 2) +
            cos(radians(s.latitude)) * cos(radians(p_lat)) *
            power(sin(radians(p_lng - s.longitude) / 2), 2)
         )))::numeric AS distance_km
    FROM stations s
   WHERE s.latitude IS NOT NULL AND s.longitude IS NOT NULL
     AND (2 * 6371 * asin(sqrt(
            power(sin(radians(p_lat - s.latitude) / 2), 2) +
            cos(radians(s.latitude)) * cos(radians(p_lat)) *
            power(sin(radians(p_lng - s.longitude) / 2), 2)
         ))) <= p_max_km
   ORDER BY distance_km ASC
   LIMIT 5;
$$;
GRANT EXECUTE ON FUNCTION find_nearest_station(NUMERIC, NUMERIC, NUMERIC) TO authenticated;

-- Transition a committed journey to in_progress or completed based on user location
CREATE OR REPLACE FUNCTION auto_start_journey(
  p_station_id UUID, p_lat NUMERIC, p_lng NUMERIC
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user UUID := auth.uid();
  v_journey journeys%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RETURN '{}'; END IF;
  SELECT * INTO v_journey FROM journeys
   WHERE user_id = v_user
     AND status = 'committed'
     AND origin_station_id = p_station_id
     AND committed_departure_time BETWEEN NOW() - INTERVAL '30 minutes'
                                      AND NOW() + INTERVAL '30 minutes'
   ORDER BY committed_departure_time LIMIT 1;
  IF NOT FOUND THEN RETURN '{}'; END IF;

  UPDATE journeys SET status = 'in_progress', actual_departure_time = NOW(),
    verification_method = 'geofence'
   WHERE id = v_journey.id;

  RETURN jsonb_build_object('started', true, 'journey_id', v_journey.id);
END; $$;
```

### Android manifest
Expo prebuild will inject `ACCESS_BACKGROUND_LOCATION` based on plugin config.
Add to `app.config.js` plugins array:
```js
['expo-location', {
  locationAlwaysAndWhenInUsePermission:
    'AlterPerks uses your location to auto-verify off-peak journeys and award points.',
  isAndroidBackgroundLocationEnabled: true,
}]
```

---

## 3. Ticket booking + fare comparison

### Schema (`0015_ticketing.sql`)

```sql
CREATE TABLE IF NOT EXISTS ticketing_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  api_base_url TEXT,
  affiliate_id TEXT,
  commission_pct NUMERIC(5,2),
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS fare_comparisons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  origin_station_id UUID REFERENCES stations(id),
  destination_station_id UUID REFERENCES stations(id),
  partner_id UUID REFERENCES ticketing_partners(id),
  fare_type TEXT NOT NULL,
  price_gbp NUMERIC(10,2) NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ
);
CREATE INDEX idx_fare_origin_dest ON fare_comparisons (origin_station_id, destination_station_id, fetched_at DESC);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  partner_id UUID REFERENCES ticketing_partners(id),
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT                         -- 'tickets_screen', 'fare_card', etc.
);

CREATE TABLE IF NOT EXISTS affiliate_conversions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  click_id UUID REFERENCES affiliate_clicks(id),
  external_order_id TEXT,
  amount_gbp NUMERIC(10,2),
  commission_gbp NUMERIC(10,2),
  commission_status TEXT CHECK (commission_status IN ('pending','confirmed','paid','refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Screens

- `app/(stack)/tickets/index.tsx` — select origin/destination via StationPicker → fare comparison cards
- `app/(stack)/tickets/checkout.tsx` — chosen fare → "Continue with <Partner>" (deep link or WebView to partner's affiliate URL)

### Edge function: `fetch-ticket-fares`

Polls partner APIs and caches into `fare_comparisons`. Cache TTL: 30 min.

### Edge function: `affiliate-conversion-webhook`

Partner posts to `POST /v1/.../functions/affiliate-conversion-webhook`
→ matches `external_order_id` → inserts conversion record.

---

## 4. AI support chat

### Schema (`0016_support.sql`)
```sql
CREATE TABLE IF NOT EXISTS agent_knowledge (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tags TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_at TIMESTAMPTZ,
  escalated_to_human BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'agent', 'human')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Seed some agent_knowledge entries
```sql
INSERT INTO agent_knowledge (topic, question, answer, tags) VALUES
('points', 'How do I earn points?',
 'Commit to a tomorrow off-peak journey (before 07:30, 10:00–15:00, or after 19:00). Off-peak gives 1.5–2× multiplier. Streaks add bonus multipliers.', ARRAY['points','earn']),
('peak',   'What are peak hours?',
 'Peak (no points): 07:30–09:30 and 16:00–19:00 on weekdays. Weekends are always super off-peak (2×).', ARRAY['peak','hours']),
('rewards','How do I redeem rewards?',
 'Go to Rewards tab, pick a reward you can afford, tap Redeem. You get a code to show at the till.', ARRAY['rewards','redeem']);
```

### Edge function: `support-chat`

Input: user question + optional session_id.
1. Vector-search `agent_knowledge` (or LIKE-based for MVP)
2. Send question + top-3 matches to AI provider (OpenAI/Anthropic) with a
   grounded prompt
3. Stream response back; persist user + agent messages to `chat_messages`

### Screen
`app/(stack)/help/index.tsx` — chat interface with FlashList of messages +
input bar. Use Supabase Realtime on `chat_messages` filtered by session.

---

## Acceptance criteria

- [ ] User can enter a prize draw; entry count capped per `max_entries_per_user`
- [ ] Geofence auto-start: a committed journey transitions to `in_progress` when
      user physically enters the origin station's 250m radius at the committed time
- [ ] Haversine `find_nearest_station` returns within 100ms for ≤1km queries
- [ ] Tickets screen shows at least 2 partner fares for a known O-D pair
- [ ] Affiliate click → conversion webhook flow logs both rows with matching IDs
- [ ] Support chat answers "How do I earn points?" in < 3s with grounded reply
