import { View, Text, Alert } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { signOut } from '@/services/auth';
import { useAuth } from '@/providers/AuthProvider';

export default function AccountSettings() {
  const { user } = useAuth();

  const onSignOut = () => {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-4">
        <Card>
          <Text className="text-black/50 text-xs uppercase tracking-wider">Email</Text>
          <Text className="text-dark font-semibold mt-1">{user?.email}</Text>
        </Card>

        <Card>
          <Text className="text-black/50 text-xs uppercase tracking-wider">User ID</Text>
          <Text className="text-dark text-xs mt-1">{user?.id}</Text>
        </Card>

        <Button variant="danger" fullWidth onPress={onSignOut}>
          Sign out
        </Button>
      </View>
    </Screen>
  );
}
