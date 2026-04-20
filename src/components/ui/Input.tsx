import { forwardRef } from 'react';
import { TextInput, View, Text, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  { label, error, style, ...rest },
  ref,
) {
  return (
    <View className="w-full gap-1.5">
      {label ? <Text className="text-dark font-medium text-sm">{label}</Text> : null}
      <TextInput
        ref={ref}
        placeholderTextColor="#9CA3AF"
        className={[
          'w-full bg-white border rounded-2xl px-4 py-3.5 text-base text-dark',
          error ? 'border-error' : 'border-black/10',
        ].join(' ')}
        style={[{ minHeight: 52 }, style]}
        {...rest}
      />
      {error ? <Text className="text-error text-xs">{error}</Text> : null}
    </View>
  );
});
