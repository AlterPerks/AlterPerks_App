import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, MapPin, UserCog, ChevronRight } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';

export default function SettingsIndex() {
  const router = useRouter();
  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-2">
        <Row label="Notifications" icon={<Bell color="#00A54F" size={20} />}
             onPress={() => router.push('/(stack)/settings/notifications')} />
        <Row label="Commute defaults" icon={<MapPin color="#00A54F" size={20} />}
             onPress={() => router.push('/(stack)/settings/commute')} />
        <Row label="Account" icon={<UserCog color="#00A54F" size={20} />}
             onPress={() => router.push('/(stack)/settings/account')} />
      </View>
    </Screen>
  );
}

function Row({ label, icon, onPress }: { label: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card style={{ paddingVertical: 14 }}>
        <View className="flex-row items-center gap-3">
          {icon}
          <Text className="flex-1 font-semibold text-dark">{label}</Text>
          <ChevronRight color="#9CA3AF" size={20} />
        </View>
      </Card>
    </Pressable>
  );
}
