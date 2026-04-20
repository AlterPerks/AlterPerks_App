import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import { supabase } from './supabase';

export const configureGoogleSignIn = async (): Promise<boolean> => {
  try {
    const webClientId =
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
      (Constants.expoConfig?.extra as any)?.googleWebClientId;

    if (!webClientId) {
      console.error('Google Web Client ID not configured');
      return false;
    }

    GoogleSignin.configure({
      webClientId,
      offlineAccess: true,
      forceCodeForRefreshToken: true,
    });

    return true;
  } catch (error) {
    console.error('Google Sign-In configuration error:', error);
    return false;
  }
};

type AuthResult<T> = { data: T | null; error: { message: string } | null };

export const signInWithGoogle = async (): Promise<AuthResult<unknown>> => {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    const userInfo: any = await GoogleSignin.signIn();
    // google-signin v13 returns { data: { idToken, ... } }; v10/11 return { idToken } directly.
    const idToken: string | undefined = userInfo?.data?.idToken ?? userInfo?.idToken;

    if (!idToken) {
      return { data: null, error: { message: 'No ID token received from Google' } };
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });

    if (error) return { data: null, error: { message: error.message } };
    return { data, error: null };
  } catch (error: any) {
    if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
      return { data: null, error: { message: 'Sign in cancelled' } };
    }
    if (error?.code === statusCodes.IN_PROGRESS) {
      return { data: null, error: { message: 'Sign in already in progress' } };
    }
    if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return { data: null, error: { message: 'Play services not available' } };
    }
    if (error?.code === 10) {
      // DEVELOPER_ERROR — SHA-1 mismatch in Google Cloud Console.
      console.error('DEVELOPER_ERROR: check SHA-1 certificates in Google Cloud Console');
      return { data: null, error: { message: 'Configuration error. Please contact support.' } };
    }
    return { data: null, error: { message: error?.message ?? 'Google sign in failed' } };
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
};

export const signUpWithEmail = async (email: string, password: string, name: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  return { data, error };
};

export const resetPassword = async (email: string) => {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email);
  return { data, error };
};

export const signOut = async () => {
  try {
    // GoogleSignin throws if user never signed in with Google — swallow.
    await GoogleSignin.signOut();
  } catch {
    // intentionally ignored
  }
  const { error } = await supabase.auth.signOut();
  return { error };
};
