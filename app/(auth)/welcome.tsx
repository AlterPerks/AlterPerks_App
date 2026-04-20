import { View, Text, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';

export default function Welcome() {
  const router = useRouter();

  return (
    <Screen edges={['top', 'bottom']} backgroundColor="#00A54F" statusBarStyle="light">
      <LinearGradient
        colors={['#00A54F', '#008A42']}
        style={{ flex: 1 }}
      >
        <View className="flex-1 items-center justify-center px-6">
          <View className="items-center gap-3">
            <View className="w-24 h-24 rounded-full bg-white/20 items-center justify-center border border-white/30">
              <Text className="text-gold text-4xl font-bold">P</Text>
            </View>
            <Text className="text-white text-4xl font-bold tracking-tight">AlterPerks</Text>
            <Text className="text-white/80 text-center text-base leading-6 max-w-xs mt-2">
              Earn rewards. Beat the rush. Save the planet.
            </Text>
          </View>
        </View>

        <View className="px-6 pb-8 gap-3">
          <Button variant="secondary" fullWidth onPress={() => router.push('/register')}>
            Get started
          </Button>
          <Button variant="outline" fullWidth onPress={() => router.push('/login')}>
            I already have an account
          </Button>
        </View>
      </LinearGradient>
    </Screen>
  );
}
