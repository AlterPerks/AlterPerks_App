-- Seed data for partners, rewards, badges, challenges.
-- Idempotent: uses ON CONFLICT where natural keys exist; deletes and re-inserts for
-- tables without a unique business key.

-- -----------------------------------------------------------------------------
-- Partners + Rewards
-- -----------------------------------------------------------------------------
-- partners.name isn't unique, so add one just for seeding idempotency.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_partners_name ON partners (name);

INSERT INTO partners (name, logo_url, category, description) VALUES
  ('Costa Coffee',   'https://example.com/costa.png',   'food_drink',    'Britain''s favourite coffee shop'),
  ('Pret A Manger',  'https://example.com/pret.png',    'food_drink',    'Fresh, organic food and coffee'),
  ('PureGym',        'https://example.com/puregym.png', 'fitness',       '24/7 gyms across the UK'),
  ('Greggs',         'https://example.com/greggs.png',  'food_drink',    'Britain''s leading bakery'),
  ('Leon',           'https://example.com/leon.png',    'food_drink',    'Naturally fast food'),
  ('Vue Cinema',     'https://example.com/vue.png',     'entertainment', 'Big screen entertainment')
ON CONFLICT (name) DO UPDATE
  SET logo_url = EXCLUDED.logo_url,
      category = EXCLUDED.category,
      description = EXCLUDED.description;

-- rewards don't have a natural unique key; clear and reinsert for each run.
DELETE FROM rewards WHERE partner_id IN (SELECT id FROM partners);

INSERT INTO rewards (partner_id, name, description, points_cost, category) VALUES
  ((SELECT id FROM partners WHERE name = 'Costa Coffee'),  'Free Medium Coffee', 'Any medium hot drink',          500,  'drink'),
  ((SELECT id FROM partners WHERE name = 'Costa Coffee'),  'Free Large Coffee',  'Any large hot drink',           700,  'drink'),
  ((SELECT id FROM partners WHERE name = 'Pret A Manger'), 'Free Sandwich',      'Any classic sandwich',          800,  'food'),
  ((SELECT id FROM partners WHERE name = 'Pret A Manger'), 'Coffee & Pastry',    'Any coffee with any pastry',    600,  'combo'),
  ((SELECT id FROM partners WHERE name = 'PureGym'),       'Day Pass',           'Full day access to any gym',    750,  'fitness'),
  ((SELECT id FROM partners WHERE name = 'Greggs'),        'Free Sausage Roll',  'Classic sausage roll',          250,  'food'),
  ((SELECT id FROM partners WHERE name = 'Greggs'),        'Free Breakfast',     'Breakfast meal deal',           400,  'food'),
  ((SELECT id FROM partners WHERE name = 'Leon'),          'Free Main',          'Any main from the menu',        900,  'food'),
  ((SELECT id FROM partners WHERE name = 'Vue Cinema'),    'Cinema Ticket',      'Standard 2D ticket',           1000, 'entertainment'),
  ((SELECT id FROM partners WHERE name = 'Vue Cinema'),    '50% Off Ticket',     'Half price any ticket',         500,  'entertainment');

-- -----------------------------------------------------------------------------
-- Badges
-- -----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uniq_badges_name ON badges (name);

INSERT INTO badges (name, description, icon_name, criteria_type, criteria_value, tier) VALUES
  ('First Journey',   'Complete your first off-peak journey',        'award',     'journeys', 1,   'bronze'),
  ('Ten Journeys',    'Complete 10 off-peak journeys',               'award',     'journeys', 10,  'silver'),
  ('Fifty Journeys',  'Complete 50 off-peak journeys',               'award',     'journeys', 50,  'gold'),
  ('Streak Starter',  '3-day off-peak streak',                       'flame',     'streak',   3,   'bronze'),
  ('Week Warrior',    '7-day off-peak streak',                       'flame',     'streak',   7,   'silver'),
  ('Fortnight Hero',  '14-day off-peak streak',                      'flame',     'streak',   14,  'gold'),
  ('Monthly Master',  '30-day off-peak streak',                      'flame',     'streak',   30,  'platinum'),
  ('Point Collector', 'Earn 1,000 lifetime points',                  'coins',     'points',   1000,'bronze'),
  ('Point Hoarder',   'Earn 10,000 lifetime points',                 'coins',     'points',   10000,'gold'),
  ('Green Starter',   'Save 1kg of CO2',                             'leaf',      'co2',      1,   'bronze'),
  ('Eco Champion',    'Save 10kg of CO2',                            'leaf',      'co2',      10,  'gold')
ON CONFLICT (name) DO UPDATE
  SET description = EXCLUDED.description,
      icon_name = EXCLUDED.icon_name,
      criteria_type = EXCLUDED.criteria_type,
      criteria_value = EXCLUDED.criteria_value,
      tier = EXCLUDED.tier;

-- -----------------------------------------------------------------------------
-- Challenges (always-on seed set)
-- -----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uniq_challenges_name ON challenges (name);

INSERT INTO challenges (name, description, type, target_value, reward_points) VALUES
  ('Off-Peak Daily',       'Make one off-peak journey today',   'daily',   1,   50),
  ('Weekly Commuter',      'Five off-peak journeys this week',  'weekly',  5,   500),
  ('Monthly Champion',     '20 off-peak journeys this month',   'monthly', 20,  2500)
ON CONFLICT (name) DO UPDATE
  SET description = EXCLUDED.description,
      target_value = EXCLUDED.target_value,
      reward_points = EXCLUDED.reward_points;
