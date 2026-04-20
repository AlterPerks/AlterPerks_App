import { useState } from 'react';
import { View, Text, Alert, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { resetPassword } from '@/services/auth';

const schema = z.object({ email: z.string().email('Enter a valid email') });
type Form = z.infer<typeof schema>;

export default function ForgotPassword() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }: Form) => {
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) {
      Alert.alert('Reset failed', error.message);
      return;
    }
    Alert.alert('Check your email', 'We sent you a password reset link.');
    router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View className="px-6 pt-2">
          <Pressable
            onPress={() => router.back()}
            hitSlop={16}
            accessibilityLabel="Back"
            className="w-10 h-10 items-center justify-center -ml-2"
          >
            <ChevronLeft size={28} color="#1D1D1B" />
          </Pressable>
        </View>

        <View className="flex-1 px-6 pt-6 gap-6">
          <View className="gap-2">
            <Text className="text-dark text-3xl font-bold">Reset password</Text>
            <Text className="text-black/60 text-base">
              We'll email you a link to set a new password.
            </Text>
          </View>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                onChangeText={onChange}
                onBlur={onBlur}
                value={value}
                error={errors.email?.message}
              />
            )}
          />

          <Button fullWidth loading={loading} onPress={handleSubmit(onSubmit)}>
            Send reset link
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
