import { View, ViewProps } from 'react-native';

export function Card({ style, children, ...rest }: ViewProps) {
  return (
    <View
      className="bg-white rounded-2xl p-4 border border-black/5"
      style={[
        {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 2,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
