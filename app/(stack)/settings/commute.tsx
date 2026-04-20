import { View, Text } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';

export default function CommuteSettings() {
  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-3">
        <Card>
          <Text className="text-dark font-bold">Default stations</Text>
          <Text className="text-black/60 text-sm mt-1">
            Station preferences will be configurable here once TfL station data is imported.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
