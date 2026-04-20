import { View, Text } from 'react-native';
import type { Tier } from '@/types/database';

const TIER_META: Record<Tier, { label: string; color: string }> = {
  bronze:   { label: 'Bronze',   color: '#CD7F32' },
  silver:   { label: 'Silver',   color: '#9CA3AF' },
  gold:     { label: 'Gold',     color: '#D4A309' },
  platinum: { label: 'Platinum', color: '#7AA4B8' },
  diamond:  { label: 'Diamond',  color: '#3BA9C9' },
};

interface TierBadgeProps {
  tier: Tier;
  size?: 'sm' | 'md';
}

export function TierBadge({ tier, size = 'md' }: TierBadgeProps) {
  const meta = TIER_META[tier];
  const padding = size === 'sm' ? { paddingHorizontal: 8, paddingVertical: 2 } : { paddingHorizontal: 10, paddingVertical: 4 };
  const fontSize = size === 'sm' ? 10 : 12;

  return (
    <View
      style={{
        backgroundColor: `${meta.color}22`,
        borderColor: meta.color,
        borderWidth: 1,
        borderRadius: 999,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        ...padding,
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: meta.color }} />
      <Text style={{ color: meta.color, fontSize, fontWeight: '700', letterSpacing: 0.5 }}>
        {meta.label.toUpperCase()}
      </Text>
    </View>
  );
}

export { TIER_META };
