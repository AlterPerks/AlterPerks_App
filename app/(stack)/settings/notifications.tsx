import { View, Text, Switch } from 'react-native';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';

const keys = [
  { key: 'journey_reminders', label: 'Journey reminders' },
  { key: 'streak_alerts',     label: 'Streak alerts' },
  { key: 'rewards',           label: 'New rewards' },
  { key: 'weekly_summary',    label: 'Weekly summary' },
] as const;

export default function NotificationsSettings() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const prefs = profile?.notification_preferences;

  const toggle = async (key: string, value: boolean) => {
    if (!user || !prefs) return;
    const next = { ...prefs, [key]: value };
    await supabase.from('profiles').update({ notification_preferences: next }).eq('id', user.id);
    qc.invalidateQueries({ queryKey: ['profile'] });
  };

  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-3">
        {keys.map(({ key, label }) => (
          <Card key={key} style={{ paddingVertical: 12 }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-dark font-semibold">{label}</Text>
              <Switch
                value={Boolean(prefs?.[key as keyof typeof prefs])}
                onValueChange={(v) => toggle(key, v)}
                trackColor={{ true: '#00A54F', false: '#D1D5DB' }}
              />
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
