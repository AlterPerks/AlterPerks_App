import { Redirect } from 'expo-router';

// AuthGate in _layout.tsx handles the real redirect. This is the fallback for a
// direct hit on /; send to welcome and let the gate bounce to tabs if signed in.
export default function Index() {
  return <Redirect href="/welcome" />;
}
