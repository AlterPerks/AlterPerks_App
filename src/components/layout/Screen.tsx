import { View, ViewProps, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

type Edge = 'top' | 'bottom' | 'left' | 'right';

interface ScreenProps extends ViewProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  statusBarStyle?: 'auto' | 'light' | 'dark';
  backgroundColor?: string;
}

export function Screen({
  children,
  scroll = false,
  edges = ['top', 'bottom'],
  statusBarStyle = 'auto',
  backgroundColor = '#FFFFFF',
  style,
  ...props
}: ScreenProps) {
  const insets = useSafeAreaInsets();

  const paddingStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };

  const Container: any = scroll ? ScrollView : View;

  return (
    <>
      <StatusBar style={statusBarStyle} />
      <Container
        style={[{ flex: 1, backgroundColor }, paddingStyle, style]}
        contentContainerStyle={scroll ? { flexGrow: 1 } : undefined}
        showsVerticalScrollIndicator={false}
        {...props}
      >
        {children}
      </Container>
    </>
  );
}
