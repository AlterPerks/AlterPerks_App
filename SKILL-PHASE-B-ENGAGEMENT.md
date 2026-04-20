# AlterPerks · Phase B — Engagement Skill

## How to run

> `Run @SKILL-PHASE-B-ENGAGEMENT.md`

Run after Phase A. Adds challenges, charity donations, virtual forest,
week-ahead crowding predictions, and annual carbon certificates.

---

## 1. Challenges UI + team chat

### Schema extensions (`0008_challenges.sql`)

```sql
-- challenge_teams
CREATE TABLE IF NOT EXISTS challenge_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  captain_id UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (challenge_id, name)
);

CREATE TABLE IF NOT EXISTS challenge_team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES challenge_teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (team_id, user_id)
);

CREATE TABLE IF NOT EXISTS challenge_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL,      -- user_id OR team_id
  participant_type TEXT NOT NULL CHECK (participant_type IN ('user', 'team')),
  current_value INTEGER NOT NULL DEFAULT 0,
  current_rank INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (challenge_id, participant_id, participant_type)
);

CREATE TABLE IF NOT EXISTS challenge_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES challenge_teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_chat_team_time ON challenge_chat_messages (team_id, created_at DESC);

-- Generators
CREATE OR REPLACE FUNCTION generate_team_code()
RETURNS TEXT LANGUAGE sql AS $$
  SELECT upper(substr(md5(random()::text), 1, 8));
$$;

-- RLS (public-read challenges stay public; team data scoped to members)
ALTER TABLE challenge_teams         ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_team_members  ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_progress      ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "member_team_read" ON challenge_teams
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_team_members m
             WHERE m.team_id = challenge_teams.id AND m.user_id = auth.uid())
    OR is_admin()
  );

CREATE POLICY "member_chat_read" ON challenge_chat_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_team_members m
             WHERE m.team_id = challenge_chat_messages.team_id AND m.user_id = auth.uid())
  );
CREATE POLICY "own_chat_write" ON challenge_chat_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE challenge_chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE challenge_progress;
```

### Screens (new `app/(stack)/challenges/`)

- `index.tsx` — list of active challenges (global + joined)
- `[id].tsx` — challenge detail: leaderboard, progress bar, join/leave buttons
- `[id]/team/[teamId].tsx` — team chat with Supabase Realtime subscription

Use `react-native-gifted-chat` or roll your own FlashList-based chat. Realtime
subscription pattern:
```ts
const channel = supabase.channel(`team-${teamId}`)
  .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'challenge_chat_messages', filter: `team_id=eq.${teamId}` },
      (payload) => { setMessages(prev => [...prev, payload.new]); })
  .subscribe();
return () => { channel.unsubscribe(); };
```

---

## 2. Charity donations

### Schema (`0009_charity.sql`)

```sql
CREATE TABLE IF NOT EXISTS charity_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  category TEXT,
  website_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS charity_donations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  charity_id UUID NOT NULL REFERENCES charity_partners(id),
  points_donated INTEGER NOT NULL CHECK (points_donated > 0),
  gbp_equivalent NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_charity_donations_user ON charity_donations (user_id, created_at DESC);

-- Monthly budget cap (platform-level)
CREATE TABLE IF NOT EXISTS charity_budget (
  year_month TEXT PRIMARY KEY,              -- '2026-04'
  cap_gbp NUMERIC(10,2) NOT NULL DEFAULT 1000,
  spent_gbp NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- 100 points = £1 (tunable)
CREATE OR REPLACE FUNCTION process_charity_donation(
  p_charity_id UUID,
  p_points INTEGER
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user UUID := auth.uid();
  v_balance INTEGER;
  v_gbp NUMERIC(10,2) := (p_points::numeric / 100);
  v_ym TEXT := to_char(now(), 'YYYY-MM');
  v_cap NUMERIC; v_spent NUMERIC;
BEGIN
  IF v_user IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'unauthenticated'); END IF;
  IF p_points <= 0 THEN RETURN jsonb_build_object('success', false, 'error', 'invalid_amount'); END IF;

  SELECT total_points INTO v_balance FROM profiles WHERE id = v_user;
  IF v_balance < p_points THEN
    RETURN jsonb_build_object('success', false, 'error', 'insufficient_points');
  END IF;

  INSERT INTO charity_budget (year_month) VALUES (v_ym) ON CONFLICT DO NOTHING;
  SELECT cap_gbp, spent_gbp INTO v_cap, v_spent FROM charity_budget WHERE year_month = v_ym FOR UPDATE;
  IF v_spent + v_gbp > v_cap THEN
    RETURN jsonb_build_object('success', false, 'error', 'monthly_budget_exhausted');
  END IF;

  UPDATE profiles SET total_points = total_points - p_points WHERE id = v_user;

  INSERT INTO points_transactions (user_id, amount, type, description, balance_after)
  VALUES (v_user, -p_points, 'redeemed',
          'Charity donation', v_balance - p_points);

  INSERT INTO charity_donations (user_id, charity_id, points_donated, gbp_equivalent)
  VALUES (v_user, p_charity_id, p_points, v_gbp);

  UPDATE charity_budget SET spent_gbp = spent_gbp + v_gbp WHERE year_month = v_ym;

  RETURN jsonb_build_object('success', true, 'gbp_equivalent', v_gbp, 'new_balance', v_balance - p_points);
END; $$;
```

### Screens
- `app/(stack)/charity/index.tsx` — list partners + "Your total donated" summary
- `app/(stack)/charity/[id].tsx` — detail + "Donate X points" slider

---

## 3. Virtual forest

### Schema (`0010_forest.sql`)

```sql
-- Every 500 points earned = 1 virtual tree; every 10 virtual = 1 real tree
CREATE TABLE IF NOT EXISTS trees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('virtual', 'real')),
  planted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  location_name TEXT,
  species TEXT,
  real_tree_provider TEXT,           -- e.g. 'ecologi', 'mossy-earth'
  real_tree_external_id TEXT
);
CREATE INDEX idx_trees_user ON trees (user_id);

CREATE OR REPLACE FUNCTION plant_tree_if_eligible(p_user_id UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_lifetime INTEGER;
  v_virtual_count INTEGER;
  v_planted INTEGER := 0;
BEGIN
  SELECT COALESCE(SUM(amount) FILTER (WHERE amount > 0), 0) INTO v_lifetime
    FROM points_transactions WHERE user_id = p_user_id;
  SELECT COUNT(*) INTO v_virtual_count FROM trees
   WHERE user_id = p_user_id AND kind = 'virtual';

  WHILE (v_virtual_count + v_planted) * 500 + 500 <= v_lifetime LOOP
    INSERT INTO trees (user_id, kind, species) VALUES (p_user_id, 'virtual', 'Oak');
    v_planted := v_planted + 1;
  END LOOP;

  RETURN v_planted;
END; $$;

-- Trigger after points_transactions INSERT to check eligibility
CREATE OR REPLACE FUNCTION trg_plant_trees()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.amount > 0 THEN PERFORM plant_tree_if_eligible(NEW.user_id); END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_points_tx_plant_trees ON points_transactions;
CREATE TRIGGER trg_points_tx_plant_trees
  AFTER INSERT ON points_transactions FOR EACH ROW EXECUTE FUNCTION trg_plant_trees();
```

### Screen
`app/(stack)/forest.tsx` — grid of tree SVG icons, count of virtual + real,
"Next tree at X points" progress indicator.

---

## 4. Week-ahead predictions

Requires an **edge function** to generate predictions (too heavy for RLS/SQL).

### Schema (`0011_predictions.sql`)
```sql
CREATE TABLE IF NOT EXISTS crowding_historical (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  station_id UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL,
  percentage_of_baseline NUMERIC(5,2) NOT NULL,
  source TEXT NOT NULL
);
CREATE INDEX idx_crowding_hist_station_time ON crowding_historical (station_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS crowding_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  station_id UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  predicted_for TIMESTAMPTZ NOT NULL,
  predicted_level TEXT NOT NULL CHECK (predicted_level IN ('low', 'medium', 'high')),
  confidence NUMERIC(3,2),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (station_id, predicted_for)
);

ALTER TABLE crowding_historical  ENABLE ROW LEVEL SECURITY;
ALTER TABLE crowding_predictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_hist"  ON crowding_historical  FOR SELECT USING (true);
CREATE POLICY "public_read_pred"  ON crowding_predictions FOR SELECT USING (true);
```

### Edge functions
- `collect-crowding-data` (cron every 5 min) — polls TfL, inserts into `crowding_historical`
- `generate-crowding-predictions` (cron daily) — 7-day forecast per station using
  historical averages + day-of-week patterns

Minimal predictor (moving average by hour-of-week):
```sql
-- SQL alternative (no edge function required) — call from a pg_cron job
CREATE OR REPLACE FUNCTION generate_predictions_sql()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_count INTEGER;
BEGIN
  DELETE FROM crowding_predictions WHERE predicted_for < NOW();

  INSERT INTO crowding_predictions (station_id, predicted_for, predicted_level, confidence)
  SELECT
    ch.station_id,
    d::timestamptz                                                         AS predicted_for,
    CASE
      WHEN avg(ch.percentage_of_baseline) >= 100 THEN 'high'
      WHEN avg(ch.percentage_of_baseline) >= 60  THEN 'medium'
      ELSE                                             'low'
    END,
    0.75
  FROM generate_series(
        date_trunc('hour', NOW()),
        date_trunc('hour', NOW()) + INTERVAL '7 days',
        INTERVAL '1 hour') d
  CROSS JOIN stations s
  LEFT JOIN crowding_historical ch
    ON ch.station_id = s.id
   AND extract(dow from ch.recorded_at)  = extract(dow from d)
   AND extract(hour from ch.recorded_at) = extract(hour from d)
  WHERE s.id IS NOT NULL
  GROUP BY ch.station_id, d
  HAVING count(ch.id) >= 1
  ON CONFLICT (station_id, predicted_for) DO UPDATE
    SET predicted_level = EXCLUDED.predicted_level,
        confidence      = EXCLUDED.confidence,
        generated_at    = NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END; $$;
```

### Screen
`app/(stack)/predictions/week-ahead.tsx` — 7-day heatmap: rows = hours,
columns = days; cells colored by `predicted_level`.

---

## 5. Annual carbon certificate

### Schema (`0012_certificates.sql`)

```sql
CREATE TABLE IF NOT EXISTS annual_certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  certificate_code TEXT UNIQUE NOT NULL,
  total_journeys INTEGER NOT NULL,
  total_co2_saved NUMERIC(10,2) NOT NULL,
  total_points_earned INTEGER NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, year)
);
CREATE OR REPLACE FUNCTION generate_certificate_code()
RETURNS TEXT LANGUAGE sql AS $$
  SELECT 'AP-CERT-' || upper(substr(md5(random()::text), 1, 10));
$$;
```

### Client (native)

Install `expo-print` + `expo-sharing`. `app/(stack)/certificate/[year].tsx`:
- Render certificate HTML in a `<View>` using brand colors
- Button: "Download PDF" → `expo-print.printToFileAsync(html)` → `Sharing.shareAsync(uri)`

---

## Acceptance criteria

- [ ] Challenge team chat works with realtime on 2+ devices
- [ ] `process_charity_donation` enforces monthly budget, deducts points, logs tx
- [ ] Virtual trees plant automatically every 500 lifetime points
- [ ] `/predictions/week-ahead` heatmap renders 7×24 grid with TfL-based data
- [ ] User can download PDF certificate for any calendar year they were active
