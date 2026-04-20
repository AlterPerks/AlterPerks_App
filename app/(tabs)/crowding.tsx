import { useQuery } from '@tanstack/react-query';
import { View, Text, ActivityIndicator } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { tflService, TfLLineStatus } from '@/services/tfl';

const severityColor = (s: number) => {
  if (s >= 10) return '#10B981'; // Good service
  if (s >= 6)  return '#F59E0B';
  return '#EF4444';
};

export default function CrowdingScreen() {
  const { data, isLoading, refetch, isRefetching } = useQuery<TfLLineStatus[]>({
    queryKey: ['tfl-line-status'],
    queryFn: () => tflService.getLineStatus(),
    staleTime: 60_000,
  });

  return (
    <Screen edges={['top']} backgroundColor="#F6F7F5">
      <View className="px-6 pt-4 pb-2 gap-1">
        <Text className="text-dark text-2xl font-bold">Live status</Text>
        <Text className="text-black/60 text-sm">Tube lines — refreshes every minute</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00A54F" />
        </View>
      ) : (
        <FlashList
          data={data ?? []}
          keyExtractor={(item) => item.id}
          estimatedItemSize={88}
          contentContainerStyle={{ padding: 24, paddingTop: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          onRefresh={refetch}
          refreshing={isRefetching}
          renderItem={({ item }) => {
            const status = item.lineStatuses[0];
            return (
              <Card>
                <View className="flex-row items-center gap-3">
                  <View
                    style={{ backgroundColor: severityColor(status?.statusSeverity ?? 0) }}
                    className="w-3 h-3 rounded-full"
                  />
                  <View className="flex-1">
                    <Text className="text-dark font-bold">{item.name}</Text>
                    <Text className="text-black/60 text-sm">
                      {status?.statusSeverityDescription ?? 'Unknown'}
                    </Text>
                  </View>
                </View>
                {status?.reason ? (
                  <Text className="text-black/50 text-xs mt-2">{status.reason}</Text>
                ) : null}
              </Card>
            );
          }}
          ListEmptyComponent={
            <View className="items-center pt-10">
              <Text className="text-black/60">No data — try again in a moment.</Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}
