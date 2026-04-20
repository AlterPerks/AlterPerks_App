import { useRef, useState } from 'react';
import { View, Text, Dimensions, FlatList, ViewToken } from 'react-native';
import { useRouter } from 'expo-router';
import { Coins, Leaf, Sparkles } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SLIDES = [
  {
    icon: Coins,
    title: 'Earn points every journey',
    body: 'Travel off-peak on the Tube and collect Perk Points for each ride. Streaks stack your multiplier.',
  },
  {
    icon: Leaf,
    title: 'Lighter footprint, real rewards',
    body: 'Your CO₂ savings turn into discounts at partner cafés, gyms, and venues across London.',
  },
  {
    icon: Sparkles,
    title: 'Level up from Bronze to Diamond',
    body: 'Climb tiers as your lifetime points grow. Higher tiers unlock exclusive partner perks.',
  },
];

export default function OnboardingWelcome() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems[0]?.index != null) setIndex(viewableItems[0].index);
  }).current;

  const isLast = index === SLIDES.length - 1;

  const next = () => {
    if (isLast) {
      router.push('/(onboarding)/permissions');
    } else {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    }
  };

  return (
    <Screen edges={['top', 'bottom']} backgroundColor="#F6F7F5">
      <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 32 }}>
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(_, i) => `slide-${i}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          renderItem={({ item }) => {
            const Icon = item.icon;
            return (
              <View style={{ width: SCREEN_WIDTH, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' }}>
                <View className="w-24 h-24 rounded-full bg-primary-light items-center justify-center mb-8">
                  <Icon color="#00A54F" size={44} />
                </View>
                <Text className="text-dark text-2xl font-bold text-center mb-3">{item.title}</Text>
                <Text className="text-black/60 text-base text-center leading-6">{item.body}</Text>
              </View>
            );
          }}
        />

        <View className="px-8 gap-6">
          <View className="flex-row justify-center gap-2">
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={{
                  width: i === index ? 24 : 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: i === index ? '#00A54F' : '#D1D5DB',
                }}
              />
            ))}
          </View>
          <Button fullWidth onPress={next}>
            {isLast ? 'Get started' : 'Next'}
          </Button>
        </View>
      </View>
    </Screen>
  );
}
