import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function ActiveJourney() {
  const router = useRouter();

  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-5">
        <View className="items-center gap-3 py-6">
          <View className="w-16 h-16 rounded-full bg-primary-light items-center justify-center">
            <Check color="#00A54F" size={32} />
          </View>
          <Text className="text-dark text-xl font-bold">Journey committed</Text>
          <Text className="text-black/60 text-center text-sm px-4">
            We'll verify your journey when you tap in off-peak. Travel safely.
          </Text>
        </View>

        <Card>
          <Text className="text-dark font-bold">What's next</Text>
          <Text className="text-black/60 text-sm mt-2">
            1. Travel during your committed off-peak window.{'\n'}
            2. Journey is auto-verified via location + tap-in.{'\n'}
            3. Points credited within 5 minutes of arrival.
          </Text>
        </Card>

        <Button fullWidth onPress={() => router.replace('/(tabs)')}>
          Back to dashboard
        </Button>
      </View>
    </Screen>
  );
}
