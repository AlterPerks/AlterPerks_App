import { useMemo, useState } from 'react';
import { View, Text, Image, Pressable, ActivityIndicator } from 'react-native';
import { Trophy, Leaf, Coins } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { TierBadge, TIER_META } from '@/components/ui/TierBadge';
import { useProfile } from '@/hooks/useProfile';
import { useLeaderboard, useTierThresholds, type LeaderboardRange } from '@/hooks/useLeaderboard';
import type { LeaderboardWeeklyRow, LeaderboardRow, Tier } from '@/types/database';

const RANGE_OPTIONS: Array<{ key: LeaderboardRange; label: string }> = [
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'all', label: 'All time' },
];

function nextTier(currentTier: Tier): Tier | null {
  const order: Tier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
  const idx = order.indexOf(currentTier);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
}

function getPointsField(row: LeaderboardRow | LeaderboardWeeklyRow): number {
  return 'points_this_week' in row ? row.points_this_week : row.total_points;
}

export default function ImpactScreen() {
  const [range, setRange] = useState<LeaderboardRange>('week');
  const { data: profile } = useProfile();
  const { data: thresholds = [] } = useTierThresholds();
  const { data: rows = [], isPending } = useLeaderboard(range);

  const { currentMin, nextMin, progressPct } = useMemo(() => {
    if (!profile || thresholds.length === 0) {
      return { currentMin: 0, nextMin: 0, progressPct: 0 };
    }
    const currentMinPts = thresholds.find((t) => t.tier === profile.tier)?.min_points ?? 0;
    const next = nextTier(profile.tier);
    const nextMinPts = next ? thresholds.find((t) => t.tier === next)?.min_points ?? 0 : currentMinPts;
    const lifetime = profile.tier_progress_points ?? 0;
    const span = Math.max(nextMinPts - currentMinPts, 1);
    const pct = next ? Math.min(100, Math.max(0, ((lifetime - currentMinPts) / span) * 100)) : 100;
    return { currentMin: currentMinPts, nextMin: nextMinPts, progressPct: pct };
  }, [profile, thresholds]);

  const upcomingTier = profile ? nextTier(profile.tier) : null;

  return (
    <Screen scroll edges={['top']} backgroundColor="#F6F7F5">
      <View className="px-6 pt-4 pb-10 gap-6">
        <View className="gap-1">
          <Text className="text-black/60 text-sm">Your impact</Text>
          <Text className="text-dark text-2xl font-bold">Progress & leaderboard</Text>
        </View>

        <Card>
          <View className="flex-row items-center justify-between">
            <View className="gap-1">
              <Text className="text-black/50 text-xs uppercase tracking-wider">Current tier</Text>
              {profile ? <TierBadge tier={profile.tier} /> : <Text className="text-black/40">—</Text>}
            </View>
            <View className="items-end">
              <View className="flex-row items-center gap-1.5">
                <Coins color="#D4A309" size={16} />
                <Text className="text-dark font-bold">{(profile?.total_points ?? 0).toLocaleString()}</Text>
              </View>
              <View className="flex-row items-center gap-1.5 mt-1">
                <Leaf color="#00A54F" size={16} />
                <Text className="text-black/70 text-xs">{(profile?.total_co2_saved ?? 0).toFixed(1)} kg saved</Text>
              </View>
            </View>
          </View>

          {upcomingTier ? (
            <View className="mt-4">
              <View style={{ height: 8, borderRadius: 4, backgroundColor: '#E5E7EB', overflow: 'hidden' }}>
                <View
                  style={{
                    width: `${progressPct}%`,
                    height: '100%',
                    backgroundColor: TIER_META[upcomingTier].color,
                  }}
                />
              </View>
              <Text className="text-black/60 text-xs mt-2">
                {Math.max(nextMin - (profile?.tier_progress_points ?? 0), 0)} more lifetime points to{' '}
                <Text style={{ color: TIER_META[upcomingTier].color, fontWeight: '700' }}>
                  {TIER_META[upcomingTier].label}
                </Text>
              </Text>
            </View>
          ) : (
            <Text className="text-black/60 text-xs mt-4">You've reached the top tier. Keep flying!</Text>
          )}
        </Card>

        <View className="gap-3">
          <View className="flex-row items-center gap-2">
            <Trophy color="#D4A309" size={18} />
            <Text className="text-dark font-bold text-base">Leaderboard</Text>
          </View>

          <View className="flex-row bg-white rounded-2xl border border-black/5 p-1">
            {RANGE_OPTIONS.map((opt) => {
              const active = opt.key === range;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setRange(opt.key)}
                  className={`flex-1 py-2 rounded-xl items-center ${active ? 'bg-primary' : ''}`}
                >
                  <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-black/60'}`}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {isPending ? (
            <View className="py-10 items-center">
              <ActivityIndicator color="#00A54F" />
            </View>
          ) : rows.length === 0 ? (
            <Card>
              <Text className="text-black/60 text-sm text-center py-6">
                No one's on the board yet. Be the first to commit a journey!
              </Text>
            </Card>
          ) : (
            <View className="gap-2">
              {rows.map((row, i) => (
                <LeaderboardItem
                  key={row.id}
                  rank={i + 1}
                  row={row}
                  isSelf={row.id === profile?.id}
                  points={getPointsField(row)}
                />
              ))}
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

interface LeaderboardItemProps {
  rank: number;
  row: LeaderboardRow | LeaderboardWeeklyRow;
  isSelf: boolean;
  points: number;
}

function LeaderboardItem({ rank, row, isSelf, points }: LeaderboardItemProps) {
  return (
    <View
      className={`flex-row items-center gap-3 rounded-2xl px-4 py-3 border ${
        isSelf ? 'bg-primary-light border-primary/40' : 'bg-white border-black/5'
      }`}
    >
      <Text className="text-black/50 font-bold w-6">{rank}</Text>
      {row.avatar_url ? (
        <Image source={{ uri: row.avatar_url }} style={{ width: 36, height: 36, borderRadius: 18 }} />
      ) : (
        <View className="w-9 h-9 rounded-full bg-primary-light items-center justify-center">
          <Text className="text-primary font-bold">{row.display_name.charAt(0)}</Text>
        </View>
      )}
      <View className="flex-1">
        <Text className="text-dark font-semibold" numberOfLines={1}>
          {row.display_name}
        </Text>
        <TierBadge tier={row.tier} size="sm" />
      </View>
      <Text className="text-dark font-bold">{points.toLocaleString()}</Text>
    </View>
  );
}
