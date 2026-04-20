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
import { signInWithEmail, signInWithGoogle } from '@/services/auth';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
});
type Form = z.infer<typeof schema>;

export default function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: Form) => {
    setLoading(true);
    const { error } = await signInWithEmail(values.email, values.password);
    setLoading(false);
    if (error) Alert.alert('Sign in failed', error.message);
  };

  const onGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    setGoogleLoading(false);
    if (error && error.message !== 'Sign in cancelled') {
      Alert.alert('Google sign in failed', error.message);
    }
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
            <Text className="text-dark text-3xl font-bold">Welcome back</Text>
            <Text className="text-black/60 text-base">Sign in to keep earning perks</Text>
          </View>

          <View className="gap-4">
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

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Password"
                  placeholder="Your password"
                  secureTextEntry
                  autoComplete="current-password"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  error={errors.password?.message}
                />
              )}
            />

            <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8}>
              <Text className="text-primary font-medium text-sm self-end">Forgot password?</Text>
            </Pressable>
          </View>

          <Button fullWidth loading={loading} onPress={handleSubmit(onSubmit)}>
            Sign in
          </Button>

          <View className="flex-row items-center gap-3">
            <View className="flex-1 h-px bg-black/10" />
            <Text className="text-black/40 text-xs">OR</Text>
            <View className="flex-1 h-px bg-black/10" />
          </View>

          <Button variant="outline" fullWidth loading={googleLoading} onPress={onGoogle}>
            Continue with Google
          </Button>
        </View>

        <View className="px-6 pb-8 flex-row justify-center gap-1">
          <Text className="text-black/60">No account yet?</Text>
          <Pressable onPress={() => router.replace('/register')} hitSlop={8}>
            <Text className="text-primary font-semibold">Sign up</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
