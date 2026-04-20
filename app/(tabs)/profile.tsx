import { View, Text, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Award, Clock, Settings, LogOut, ChevronRight } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import { signOut } from '@/services/auth';

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile } = useProfile();

  const onSignOut = () => {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  return (
    <Screen scroll edges={['top']} backgroundColor="#F6F7F5">
      <View className="px-6 pt-4 pb-6 gap-6">
        <View className="items-center gap-2">
          <View className="w-20 h-20 rounded-full bg-primary items-center justify-center">
            <Text className="text-white text-2xl font-bold">
              {(profile?.name ?? user?.email ?? '?').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text className="text-dark text-xl font-bold">{profile?.name ?? 'Commuter'}</Text>
          <Text className="text-black/60 text-sm">{user?.email}</Text>
        </View>

        <Card>
          <View className="flex-row items-center justify-around py-1">
            <StatCol label="Points" value={(profile?.total_points ?? 0).toLocaleString()} />
            <View className="h-8 w-px bg-black/10" />
            <StatCol label="Streak" value={`${profile?.current_streak ?? 0}d`} />
            <View className="h-8 w-px bg-black/10" />
            <StatCol label="CO2" value={`${(profile?.total_co2_saved ?? 0).toFixed(1)}kg`} />
          </View>
        </Card>

        <View className="gap-2">
          <Row icon={<Award color="#00A54F" size={20} />} label="Badges" onPress={() => router.push('/(stack)/badges')} />
          <Row icon={<Clock color="#00A54F" size={20} />} label="Journey history" onPress={() => router.push('/(stack)/history')} />
          <Row icon={<Settings color="#00A54F" size={20} />} label="Settings" onPress={() => router.push('/(stack)/settings')} />
          <Row icon={<LogOut color="#EF4444" size={20} />} label="Sign out" onPress={onSignOut} destructive />
        </View>
      </View>
    </Screen>
  );
}

function StatCol({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center gap-1 flex-1">
      <Text className="text-dark text-lg font-bold">{value}</Text>
      <Text className="text-black/50 text-xs uppercase tracking-wider">{label}</Text>
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card style={{ paddingVertical: 14 }}>
        <View className="flex-row items-center gap-3">
          {icon}
          <Text className={`flex-1 font-semibold ${destructive ? 'text-error' : 'text-dark'}`}>
            {label}
          </Text>
          {destructive ? null : <ChevronRight color="#9CA3AF" size={20} />}
        </View>
      </Card>
    </Pressable>
  );
}
