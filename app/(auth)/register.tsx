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
import { signUpWithEmail, signInWithGoogle } from '@/services/auth';

const schema = z.object({
  name: z.string().min(2, 'Tell us your name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});
type Form = z.infer<typeof schema>;

export default function Register() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values: Form) => {
    setLoading(true);
    const { data, error } = await signUpWithEmail(values.email, values.password, values.name);
    setLoading(false);
    if (error) {
      Alert.alert('Sign up failed', error.message);
      return;
    }
    if (data.session == null) {
      Alert.alert(
        'Check your email',
        'We sent you a confirmation link to finish creating your account.',
      );
      router.replace('/login');
    }
  };

  const onGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    setGoogleLoading(false);
    if (error && error.message !== 'Sign in cancelled') {
      Alert.alert('Google sign up failed', error.message);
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
            <Text className="text-dark text-3xl font-bold">Create account</Text>
            <Text className="text-black/60 text-base">Start earning perks on your commute</Text>
          </View>

          <View className="gap-4">
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Name"
                  placeholder="What should we call you?"
                  autoCapitalize="words"
                  autoComplete="name"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  error={errors.name?.message}
                />
              )}
            />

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
                  placeholder="At least 8 characters"
                  secureTextEntry
                  autoComplete="new-password"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  error={errors.password?.message}
                />
              )}
            />
          </View>

          <Button fullWidth loading={loading} onPress={handleSubmit(onSubmit)}>
            Create account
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
          <Text className="text-black/60">Already have an account?</Text>
          <Pressable onPress={() => router.replace('/login')} hitSlop={8}>
            <Text className="text-primary font-semibold">Sign in</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
