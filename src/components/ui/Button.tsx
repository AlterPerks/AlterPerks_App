import { Pressable, Text, ActivityIndicator, View, PressableProps } from 'react-native';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-primary active:opacity-80',
  secondary: 'bg-dark active:opacity-80',
  outline: 'border border-primary bg-white active:bg-primary-light',
  ghost: 'bg-transparent active:bg-primary-light',
  danger: 'bg-error active:opacity-80',
};

const textClasses: Record<Variant, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  outline: 'text-primary',
  ghost: 'text-primary',
  danger: 'text-white',
};

export function Button({
  children,
  variant = 'primary',
  loading = false,
  fullWidth = false,
  leftIcon,
  disabled,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={[
        'rounded-2xl px-5 py-4 items-center justify-center flex-row',
        variantClasses[variant],
        fullWidth ? 'w-full' : '',
        isDisabled ? 'opacity-50' : '',
      ].join(' ')}
      style={{ minHeight: 52 }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#00A54F' : '#FFFFFF'} />
      ) : (
        <View className="flex-row items-center gap-2">
          {leftIcon}
          <Text className={`font-semibold text-base ${textClasses[variant]}`}>{children}</Text>
        </View>
      )}
    </Pressable>
  );
}
