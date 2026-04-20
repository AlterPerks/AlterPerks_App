# AlterPerks React Native Build Skill

## CRITICAL: READ THIS ENTIRE DOCUMENT BEFORE WRITING ANY CODE

This is a comprehensive instruction document for building AlterPerks - a London commuter rewards mobile app. You are Claude Code operating within VS Code. Follow these instructions precisely to build a production-ready, investor-grade React Native application.

---

## PROJECT IDENTITY

**App Name:** AlterPerks
**Tagline:** "Earn rewards. Beat the rush. Save the planet."
**Mission:** Reward London commuters for traveling off-peak, reducing tube congestion while earning points redeemable at popular retailers.

### Brand Colors (FINAL - DO NOT CHANGE)

| Name | Hex | Usage |
|------|-----|-------|
| Primary Green | `#00A54F` | Main brand color, CTAs, success states |
| Dark | `#1D1D1B` | Text, headers |
| White | `#FFFFFF` | Backgrounds, text on dark |
| Gold Coin | `#FFD700` | Points/perks icon, rewards emphasis |
| Light Green | `#E6F7EE` | Success backgrounds, highlights |
| Error Red | `#EF4444` | Errors, warnings |
| Warning Amber | `#F59E0B` | Caution states |
| Crowding Low | `#10B981` | Low crowding indicator |
| Crowding Medium | `#F59E0B` | Medium crowding indicator |
| Crowding High | `#EF4444` | High crowding indicator |

### App Icon Specification

Create an app icon with:
- **Background:** Primary Green (#00A54F)
- **Foreground:** "AlterPerks" text in white (use a clean sans-serif font like Inter or SF Pro)
- **Accent:** A gold coin (#FFD700) with a "P" inside, positioned subtly to indicate perks
- **Shape:** Rounded square (iOS) / Adaptive icon (Android)
- **Master size:** 1024x1024 PNG, no transparency

### Splash Screen Specification

Create a splash screen with:
- **Background:** Primary Green (#00A54F) - solid color
- **Center:** "AlterPerks" logo in white
- **Below logo:** A gold coin (#FFD700) with subtle shine animation
- **No text other than logo** - keep it clean and premium

---

## TECH STACK (MANDATORY - NO SUBSTITUTIONS)

| Layer | Technology | Version |
|-------|------------|---------|
| Framework | React Native | 0.76+ |
| Build System | Expo SDK | 52+ |
| Language | TypeScript | 5.3+ |
| Navigation | Expo Router | 4.0+ |
| Backend | Supabase | Latest |
| Database | PostgreSQL (via Supabase) | 15+ |
| Auth | Supabase Auth + Google Sign-In | See auth section |
| State (Local) | Zustand | 4.5+ |
| State (Server) | TanStack Query (React Query) | 5.x |
| Styling | NativeWind (Tailwind) | 4.x |
| Animations | React Native Reanimated | 3.x |
| Gestures | React Native Gesture Handler | 2.x |
| Icons | Lucide React Native | Latest |
| Forms | React Hook Form + Zod | Latest |
| Lists | FlashList (NOT FlatList for large lists) | Latest |
| Images | expo-image (NOT Image component) | Latest |

---

## PROJECT INITIALIZATION

Execute these commands in order. Do not skip any step.

```bash
# Step 1: Create Expo project with TypeScript
npx create-expo-app@latest alterperks --template expo-template-blank-typescript

# Step 2: Navigate to project
cd alterperks

# Step 3: Install Expo Router and dependencies
npx expo install expo-router expo-linking expo-constants expo-status-bar

# Step 4: Install NativeWind
npx expo install nativewind tailwindcss

# Step 5: Install Supabase
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill

# Step 6: Install Google Sign-In (CRITICAL - exact package)
npx expo install @react-native-google-signin/google-signin

# Step 7: Install state management
npx expo install zustand @tanstack/react-query

# Step 8: Install forms and validation
npx expo install react-hook-form @hookform/resolvers zod

# Step 9: Install UI essentials
npx expo install react-native-reanimated react-native-gesture-handler react-native-safe-area-context react-native-screens

# Step 10: Install performance optimizations
npx expo install @shopify/flash-list expo-image

# Step 11: Install other utilities
npx expo install expo-secure-store expo-location expo-notifications expo-device expo-linear-gradient expo-blur lucide-react-native date-fns

# Step 12: Install dev dependencies
npm install -D @types/react tailwindcss postcss autoprefixer

# Step 13: Initialize Tailwind
npx tailwindcss init
```

---

## DIRECTORY STRUCTURE (CREATE EXACTLY AS SHOWN)

```
alterperks/
├── app/
│   ├── _layout.tsx              # Root layout with providers
│   ├── index.tsx                # Entry redirect
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx            # Dashboard/Home
│   │   ├── crowding.tsx
│   │   ├── rewards.tsx
│   │   └── profile.tsx
│   └── (stack)/
│       ├── _layout.tsx
│       ├── journey/
│       │   ├── plan.tsx
│       │   ├── commit.tsx
│       │   └── active.tsx
│       ├── reward/
│       │   └── [id].tsx
│       ├── redemption/
│       │   └── [id].tsx
│       ├── badges.tsx
│       ├── history.tsx
│       └── settings/
│           ├── index.tsx
│           ├── notifications.tsx
│           ├── commute.tsx
│           └── account.tsx
├── src/
│   ├── components/
│   │   ├── ui/                  # Reusable UI components
│   │   ├── forms/               # Form components
│   │   ├── layout/              # Layout components
│   │   └── domain/              # Business-specific components
│   ├── hooks/
│   ├── services/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   │   └── validation/
│   └── config/
├── assets/
│   ├── images/
│   │   ├── icon.png             # 1024x1024
│   │   ├── adaptive-icon.png    # 1024x1024
│   │   ├── splash.png           # 1284x2778
│   │   ├── favicon.png          # 48x48
│   │   └── notification-icon.png # 96x96
│   └── fonts/
├── supabase/
│   ├── migrations/
│   └── functions/
└── docs/
```

---

## AUTHENTICATION SETUP (CRITICAL - PREVENTS CRASHES)

### Why Google Sign-In Crashes Happen

Google Sign-In crashes occur due to:
1. Missing or incorrect SHA-1 certificates
2. Nonce mismatch on iOS
3. Incorrect client ID configuration
4. Not using development builds (Expo Go doesn't work)

### Step-by-Step Google Sign-In Configuration

#### 1. Google Cloud Console Setup

```
1. Go to https://console.cloud.google.com
2. Create a new project: "AlterPerks"
3. Enable "Google Sign-In" API
4. Go to Credentials → Create Credentials → OAuth 2.0 Client IDs

Create THREE client IDs:
- Web application (for Supabase)
- Android (with SHA-1 from EAS)
- iOS (with bundle ID)
```

#### 2. Get SHA-1 Certificates for Android

```bash
# For development builds with EAS
eas credentials -p android

# This will show your SHA-1 certificate fingerprint
# Copy BOTH the debug and release SHA-1s
```

#### 3. Supabase Configuration

```
1. Go to Supabase Dashboard → Authentication → Providers
2. Enable Google
3. Add Web Client ID (from Google Cloud Console)
4. Add Web Client Secret
5. CRITICAL: Enable "Skip nonce check" for iOS
6. Add ALL client IDs to "Authorized Client IDs" separated by commas
```

#### 4. App Configuration (app.config.js)

```javascript
// app.config.js
export default ({ config }) => ({
  ...config,
  name: 'AlterPerks',
  slug: 'alterperks',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'alterperks',
  userInterfaceStyle: 'automatic',
  
  // CRITICAL: Splash screen configuration
  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#00A54F',
  },
  
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.alterperks.app',
    googleServicesFile: './GoogleService-Info.plist',
    infoPlist: {
      CFBundleURLTypes: [
        {
          CFBundleURLSchemes: [
            // Add your iOS URL scheme from Google Cloud Console
            'com.googleusercontent.apps.YOUR_IOS_CLIENT_ID'
          ]
        }
      ]
    }
  },
  
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#00A54F',
    },
    package: 'com.alterperks.app',
    googleServicesFile: './google-services.json',
  },
  
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: 'com.googleusercontent.apps.YOUR_IOS_CLIENT_ID'
      }
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: 'Allow AlterPerks to verify your journeys.',
      }
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#00A54F',
      }
    ],
  ],
  
  experiments: {
    typedRoutes: true,
  },
  
  extra: {
    eas: {
      projectId: 'your-eas-project-id',
    },
  },
});
```

#### 5. Auth Service Implementation (CRASH-PROOF)

```typescript
// src/services/auth.ts
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { supabase } from './supabase';
import Constants from 'expo-constants';

// Configure BEFORE any sign-in attempt
export const configureGoogleSignIn = async () => {
  try {
    // Use the WEB client ID, not Android/iOS client IDs
    const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
    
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

export const signInWithGoogle = async () => {
  try {
    // Step 1: Check Play Services (Android only)
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    
    // Step 2: Sign in with Google
    const userInfo = await GoogleSignin.signIn();
    
    // Step 3: Get ID token
    const { idToken } = userInfo;
    
    if (!idToken) {
      throw new Error('No ID token received from Google');
    }
    
    // Step 4: Sign in with Supabase using the ID token
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });
    
    if (error) {
      throw error;
    }
    
    return { data, error: null };
  } catch (error: any) {
    // Handle specific error codes
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      return { data: null, error: { message: 'Sign in cancelled' } };
    }
    if (error.code === statusCodes.IN_PROGRESS) {
      return { data: null, error: { message: 'Sign in already in progress' } };
    }
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return { data: null, error: { message: 'Play services not available' } };
    }
    // Code 10 = DEVELOPER_ERROR - SHA-1 mismatch
    if (error.code === 10) {
      console.error('DEVELOPER_ERROR: Check SHA-1 certificates in Google Cloud Console');
      return { data: null, error: { message: 'Configuration error. Please contact support.' } };
    }
    
    return { data: null, error: { message: error.message || 'Google sign in failed' } };
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
};

export const signUpWithEmail = async (email: string, password: string, name: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
    },
  });
  return { data, error };
};

export const signOut = async () => {
  // Sign out from both Google and Supabase
  try {
    await GoogleSignin.signOut();
  } catch (e) {
    // Google sign out may fail if user didn't sign in with Google
  }
  
  const { error } = await supabase.auth.signOut();
  return { error };
};
```

#### 6. Root Layout with Auth (PREVENTS INITIALIZATION CRASHES)

```typescript
// app/_layout.tsx
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { configureGoogleSignIn } from '@/services/auth';
import { AuthProvider } from '@/providers/AuthProvider';
import '../global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

export default function RootLayout() {
  const [isGoogleConfigured, setIsGoogleConfigured] = useState(false);

  useEffect(() => {
    // Configure Google Sign-In BEFORE app renders auth screens
    const initializeAuth = async () => {
      const configured = await configureGoogleSignIn();
      setIsGoogleConfigured(configured);
    };
    
    initializeAuth();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }} />
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

---

## SAFE AREA HANDLING (PREVENTS UI OVERLAP WITH SYSTEM BARS)

### CRITICAL RULES

1. **NEVER wrap entire app in SafeAreaView** - wastes screen space
2. **ALWAYS use useSafeAreaInsets hook** for granular control
3. **NEVER use SafeAreaView from 'react-native'** - only use from 'react-native-safe-area-context'
4. **Apply insets per-screen, not globally**

### Screen Component Template

```typescript
// src/components/layout/Screen.tsx
import { View, ViewProps, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

interface ScreenProps extends ViewProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  statusBarStyle?: 'auto' | 'light' | 'dark';
}

export function Screen({
  children,
  scroll = false,
  edges = ['top', 'bottom'],
  statusBarStyle = 'auto',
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

  const Container = scroll ? ScrollView : View;
  
  return (
    <>
      <StatusBar style={statusBarStyle} />
      <Container
        style={[{ flex: 1, backgroundColor: '#FFFFFF' }, paddingStyle, style]}
        contentContainerStyle={scroll ? { flexGrow: 1 } : undefined}
        showsVerticalScrollIndicator={false}
        {...props}
      >
        {children}
      </Container>
    </>
  );
}
```

### Tab Bar with Safe Area

```typescript
// Custom tab bar respects bottom inset
const insets = useSafeAreaInsets();

<View style={{ paddingBottom: insets.bottom }}>
  <TabBar />
</View>
```

---

## PERFORMANCE OPTIMIZATION (MANDATORY)

### 1. Use FlashList for All Lists

```typescript
// WRONG - causes janky scrolling
import { FlatList } from 'react-native';
<FlatList data={items} renderItem={...} />

// CORRECT - 60fps scrolling
import { FlashList } from '@shopify/flash-list';
<FlashList
  data={items}
  renderItem={...}
  estimatedItemSize={80}
  drawDistance={250}
/>
```

### 2. Use expo-image for All Images

```typescript
// WRONG - causes flickering and memory issues
import { Image } from 'react-native';
<Image source={{ uri: url }} />

// CORRECT - cached and performant
import { Image } from 'expo-image';
<Image
  source={{ uri: url }}
  style={{ width: 200, height: 200 }}
  contentFit="cover"
  transition={200}
  cachePolicy="memory-disk"
/>
```

### 3. Use Reanimated for Animations

```typescript
// WRONG - blocks JS thread
import { Animated } from 'react-native';

// CORRECT - runs on UI thread
import Animated, { 
  useAnimatedStyle, 
  withSpring,
  useSharedValue 
} from 'react-native-reanimated';

const scale = useSharedValue(1);
const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: withSpring(scale.value) }],
}));
```

### 4. Memoize Components

```typescript
// Memoize expensive components
const JourneyCard = memo(({ journey }) => {
  // Component code
});

// Use useCallback for event handlers
const handlePress = useCallback(() => {
  // Handler code
}, [dependency]);

// Use useMemo for expensive calculations
const sortedItems = useMemo(() => {
  return items.sort((a, b) => b.points - a.points);
}, [items]);
```

### 5. Remove Console Logs in Production

```javascript
// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'nativewind/babel',
      process.env.NODE_ENV === 'production' && 'transform-remove-console',
      'react-native-reanimated/plugin', // MUST be last
    ].filter(Boolean),
  };
};
```

### 6. Enable Hermes (Default in Expo SDK 52+)

Hermes is enabled by default. Verify in app.json:

```json
{
  "expo": {
    "jsEngine": "hermes"
  }
}
```

---

## SUPABASE DATABASE SCHEMA

Execute this SQL in Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  total_points INTEGER DEFAULT 0,
  redeemed_points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  total_co2_saved DECIMAL(10,2) DEFAULT 0,
  notification_preferences JSONB DEFAULT '{"journey_reminders": true, "streak_alerts": true, "rewards": true, "weekly_summary": true}'::jsonb,
  default_origin_station_id UUID,
  default_destination_station_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stations table
CREATE TABLE stations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  tfl_id TEXT UNIQUE NOT NULL,
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  lines TEXT[],
  zone INTEGER,
  has_wifi BOOLEAN DEFAULT false,
  has_toilets BOOLEAN DEFAULT false,
  step_free_access TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Journeys table
CREATE TABLE journeys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  origin_station_id UUID REFERENCES stations(id) NOT NULL,
  destination_station_id UUID REFERENCES stations(id) NOT NULL,
  status TEXT CHECK (status IN ('planned', 'committed', 'in_progress', 'completed', 'cancelled')) DEFAULT 'planned',
  committed_departure_time TIMESTAMPTZ,
  actual_departure_time TIMESTAMPTZ,
  actual_arrival_time TIMESTAMPTZ,
  points_earned INTEGER DEFAULT 0,
  time_multiplier DECIMAL(3,2) DEFAULT 1.0,
  streak_multiplier DECIMAL(3,2) DEFAULT 1.0,
  crowding_level TEXT CHECK (crowding_level IN ('low', 'medium', 'high')),
  co2_saved DECIMAL(10,2) DEFAULT 0,
  verification_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Partners table
CREATE TABLE partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  category TEXT CHECK (category IN ('food_drink', 'fitness', 'entertainment', 'retail', 'transport')),
  description TEXT,
  website_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rewards table
CREATE TABLE rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES partners(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL,
  category TEXT,
  image_url TEXT,
  terms_conditions TEXT,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  total_quantity INTEGER,
  remaining_quantity INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Redemptions table
CREATE TABLE redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reward_id UUID REFERENCES rewards(id) ON DELETE CASCADE NOT NULL,
  points_spent INTEGER NOT NULL,
  redemption_code TEXT UNIQUE NOT NULL,
  status TEXT CHECK (status IN ('pending', 'active', 'used', 'expired')) DEFAULT 'active',
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Points transactions table
CREATE TABLE points_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  journey_id UUID REFERENCES journeys(id),
  redemption_id UUID REFERENCES redemptions(id),
  amount INTEGER NOT NULL,
  type TEXT CHECK (type IN ('earned', 'redeemed', 'bonus', 'expired', 'adjustment')) NOT NULL,
  description TEXT,
  balance_after INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Badges table
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  icon_name TEXT NOT NULL,
  criteria_type TEXT CHECK (criteria_type IN ('journeys', 'streak', 'points', 'co2', 'time', 'special')),
  criteria_value INTEGER,
  tier TEXT CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User badges table
CREATE TABLE user_badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  badge_id UUID REFERENCES badges(id) ON DELETE CASCADE NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

-- Challenges table
CREATE TABLE challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT CHECK (type IN ('daily', 'weekly', 'monthly', 'special')),
  target_value INTEGER NOT NULL,
  reward_points INTEGER NOT NULL,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User challenges table
CREATE TABLE user_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE NOT NULL,
  progress INTEGER DEFAULT 0,
  status TEXT CHECK (status IN ('active', 'completed', 'failed', 'claimed')) DEFAULT 'active',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Push tokens table
CREATE TABLE push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  token TEXT NOT NULL,
  platform TEXT CHECK (platform IN ('ios', 'android', 'web')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, token)
);

-- Notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT,
  data JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Journeys policies
CREATE POLICY "Users can view own journeys" ON journeys
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own journeys" ON journeys
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own journeys" ON journeys
  FOR UPDATE USING (auth.uid() = user_id);

-- Similar policies for other user tables...

-- Public read access for reference tables
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view stations" ON stations FOR SELECT USING (true);
CREATE POLICY "Anyone can view active partners" ON partners FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active rewards" ON rewards FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active badges" ON badges FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can view active challenges" ON challenges FOR SELECT USING (is_active = true);

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Function to update streak
CREATE OR REPLACE FUNCTION update_user_streak(p_user_id UUID)
RETURNS void AS $$
DECLARE
  last_journey_date DATE;
  today DATE := CURRENT_DATE;
BEGIN
  SELECT DATE(actual_arrival_time) INTO last_journey_date
  FROM journeys
  WHERE user_id = p_user_id AND status = 'completed'
  ORDER BY actual_arrival_time DESC
  LIMIT 1;
  
  IF last_journey_date = today - INTERVAL '1 day' THEN
    UPDATE profiles
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        updated_at = NOW()
    WHERE id = p_user_id;
  ELSIF last_journey_date < today - INTERVAL '1 day' THEN
    UPDATE profiles
    SET current_streak = 1,
        updated_at = NOW()
    WHERE id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## POINTS CALCULATION SYSTEM

### Time Windows

```typescript
// src/config/points.ts
export const TIME_WINDOWS = {
  // Peak hours - NO points
  PEAK_MORNING: { start: '07:30', end: '09:30' },
  PEAK_EVENING: { start: '16:00', end: '19:00' },
  
  // Shoulder - 1.0x (base points)
  SHOULDER_MORNING: { start: '09:30', end: '10:00' },
  SHOULDER_EVENING: { start: '15:00', end: '16:00' },
  
  // Off-peak - 1.5x
  OFF_PEAK: { start: '10:00', end: '15:00' }, // Weekdays
  
  // Super off-peak - 2.0x (weekends, after 19:00)
};

export const POINTS_CONFIG = {
  BASE_POINTS: 50,
  
  MULTIPLIERS: {
    PEAK: 0,           // No points
    SHOULDER: 1.0,     // 50 points
    OFF_PEAK: 1.5,     // 75 points
    SUPER_OFF_PEAK: 2.0, // 100 points
  },
  
  STREAK_BONUSES: {
    3: 1.1,   // 10% bonus
    7: 1.25,  // 25% bonus
    14: 1.5,  // 50% bonus
    30: 2.0,  // 100% bonus
  },
};

export const CO2_EMISSIONS = {
  CAR_PER_KM: 170,    // grams
  TUBE_PER_KM: 30,    // grams
  SAVINGS_PER_KM: 140, // grams saved vs car
};
```

### Points Calculation Function

```typescript
// src/utils/calculatePoints.ts
import { POINTS_CONFIG, TIME_WINDOWS } from '@/config/points';

interface PointsResult {
  basePoints: number;
  timeMultiplier: number;
  streakMultiplier: number;
  totalPoints: number;
  isPeak: boolean;
}

export function calculatePoints(
  departureTime: Date,
  currentStreak: number
): PointsResult {
  const timeMultiplier = getTimeMultiplier(departureTime);
  const streakMultiplier = getStreakMultiplier(currentStreak);
  
  const basePoints = POINTS_CONFIG.BASE_POINTS;
  const totalPoints = Math.round(
    basePoints * timeMultiplier * streakMultiplier
  );
  
  return {
    basePoints,
    timeMultiplier,
    streakMultiplier,
    totalPoints,
    isPeak: timeMultiplier === 0,
  };
}

function getTimeMultiplier(date: Date): number {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const time = hours + minutes / 60;
  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
  
  // Weekends are always super off-peak
  if (isWeekend) {
    return POINTS_CONFIG.MULTIPLIERS.SUPER_OFF_PEAK;
  }
  
  // Morning peak: 07:30 - 09:30
  if (time >= 7.5 && time < 9.5) {
    return POINTS_CONFIG.MULTIPLIERS.PEAK;
  }
  
  // Morning shoulder: 09:30 - 10:00
  if (time >= 9.5 && time < 10) {
    return POINTS_CONFIG.MULTIPLIERS.SHOULDER;
  }
  
  // Off-peak: 10:00 - 15:00
  if (time >= 10 && time < 15) {
    return POINTS_CONFIG.MULTIPLIERS.OFF_PEAK;
  }
  
  // Afternoon shoulder: 15:00 - 16:00
  if (time >= 15 && time < 16) {
    return POINTS_CONFIG.MULTIPLIERS.SHOULDER;
  }
  
  // Evening peak: 16:00 - 19:00
  if (time >= 16 && time < 19) {
    return POINTS_CONFIG.MULTIPLIERS.PEAK;
  }
  
  // Super off-peak: before 07:30 or after 19:00
  return POINTS_CONFIG.MULTIPLIERS.SUPER_OFF_PEAK;
}

function getStreakMultiplier(streak: number): number {
  const bonuses = POINTS_CONFIG.STREAK_BONUSES;
  
  if (streak >= 30) return bonuses[30];
  if (streak >= 14) return bonuses[14];
  if (streak >= 7) return bonuses[7];
  if (streak >= 3) return bonuses[3];
  
  return 1.0;
}
```

---

## TFL API INTEGRATION

### Configuration

```typescript
// src/config/tfl.ts
export const TFL_CONFIG = {
  BASE_URL: 'https://api.tfl.gov.uk',
  ENDPOINTS: {
    LINE_STATUS: '/Line/Mode/tube/Status',
    ARRIVALS: '/StopPoint/{stopId}/Arrivals',
    CROWDING: '/crowding/{naptan}',
    JOURNEY_PLANNER: '/Journey/JourneyResults/{from}/to/{to}',
    STATIONS: '/StopPoint/Mode/tube',
  },
};
```

### TfL Service

```typescript
// src/services/tfl.ts
import { TFL_CONFIG } from '@/config/tfl';

const TFL_API_KEY = process.env.EXPO_PUBLIC_TFL_API_KEY;

async function tflFetch<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${TFL_CONFIG.BASE_URL}${endpoint}`);
  
  if (TFL_API_KEY) {
    url.searchParams.set('app_key', TFL_API_KEY);
  }
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }
  
  const response = await fetch(url.toString());
  
  if (!response.ok) {
    throw new Error(`TfL API error: ${response.status}`);
  }
  
  return response.json();
}

export const tflService = {
  async getLineStatus() {
    return tflFetch<TfLLineStatus[]>(TFL_CONFIG.ENDPOINTS.LINE_STATUS);
  },
  
  async getArrivals(stopId: string) {
    const endpoint = TFL_CONFIG.ENDPOINTS.ARRIVALS.replace('{stopId}', stopId);
    return tflFetch<TfLArrival[]>(endpoint);
  },
  
  async getCrowding(naptan: string, dayOfWeek?: string, hour?: number) {
    const endpoint = TFL_CONFIG.ENDPOINTS.CROWDING.replace('{naptan}', naptan);
    const params: Record<string, string> = {};
    
    if (dayOfWeek) params.dayOfWeek = dayOfWeek;
    if (hour !== undefined) params.hour = hour.toString();
    
    return tflFetch<TfLCrowding>(endpoint, params);
  },
  
  async planJourney(from: string, to: string, dateTime?: Date) {
    const endpoint = TFL_CONFIG.ENDPOINTS.JOURNEY_PLANNER
      .replace('{from}', encodeURIComponent(from))
      .replace('{to}', encodeURIComponent(to));
    
    const params: Record<string, string> = {
      mode: 'tube,dlr,overground,elizabeth-line',
    };
    
    if (dateTime) {
      params.date = dateTime.toISOString().split('T')[0];
      params.time = dateTime.toISOString().split('T')[1].substring(0, 5);
    }
    
    return tflFetch<TfLJourneyPlan>(endpoint, params);
  },
};
```

---

## PARTNER REWARDS (SEED DATA)

Insert this data after creating the database:

```sql
-- Insert Partners
INSERT INTO partners (name, logo_url, category, description) VALUES
('Costa Coffee', 'https://example.com/costa.png', 'food_drink', 'Britain''s favourite coffee shop'),
('Pret A Manger', 'https://example.com/pret.png', 'food_drink', 'Fresh, organic food and coffee'),
('PureGym', 'https://example.com/puregym.png', 'fitness', '24/7 gyms across the UK'),
('Greggs', 'https://example.com/greggs.png', 'food_drink', 'Britain''s leading bakery'),
('Leon', 'https://example.com/leon.png', 'food_drink', 'Naturally fast food'),
('Vue Cinema', 'https://example.com/vue.png', 'entertainment', 'Big screen entertainment');

-- Insert Rewards
INSERT INTO rewards (partner_id, name, description, points_cost, category) VALUES
((SELECT id FROM partners WHERE name = 'Costa Coffee'), 'Free Medium Coffee', 'Any medium hot drink', 500, 'drink'),
((SELECT id FROM partners WHERE name = 'Costa Coffee'), 'Free Large Coffee', 'Any large hot drink', 700, 'drink'),
((SELECT id FROM partners WHERE name = 'Pret A Manger'), 'Free Sandwich', 'Any classic sandwich', 800, 'food'),
((SELECT id FROM partners WHERE name = 'Pret A Manger'), 'Coffee & Pastry', 'Any coffee with any pastry', 600, 'combo'),
((SELECT id FROM partners WHERE name = 'PureGym'), 'Day Pass', 'Full day access to any gym', 750, 'fitness'),
((SELECT id FROM partners WHERE name = 'Greggs'), 'Free Sausage Roll', 'Classic sausage roll', 250, 'food'),
((SELECT id FROM partners WHERE name = 'Greggs'), 'Free Breakfast', 'Breakfast meal deal', 400, 'food'),
((SELECT id FROM partners WHERE name = 'Leon'), 'Free Main', 'Any main from the menu', 900, 'food'),
((SELECT id FROM partners WHERE name = 'Vue Cinema'), 'Cinema Ticket', 'Standard 2D ticket', 1000, 'entertainment'),
((SELECT id FROM partners WHERE name = 'Vue Cinema'), '50% Off Ticket', 'Half price any ticket', 500, 'entertainment');
```

---

## APP STORE SUBMISSION CHECKLIST

### Required Assets

| Asset | iOS Size | Android Size | Format |
|-------|----------|--------------|--------|
| App Icon | 1024x1024 | 512x512 | PNG, no transparency |
| Adaptive Icon Foreground | - | 1024x1024 | PNG |
| Splash Screen | 1284x2778 | 1920x1080 | PNG |
| Screenshots iPhone 6.7" | 1290x2796 | - | PNG/JPG |
| Screenshots iPhone 6.5" | 1284x2778 | - | PNG/JPG |
| Screenshots Phone | - | 1080x1920 | PNG/JPG |
| Feature Graphic | - | 1024x500 | PNG/JPG |

### Generate Icons with Expo

```bash
# Install icon generator
npm install -g sharp-cli

# Or use Expo's automatic icon generation
npx expo prebuild
```

### App Store Metadata

```yaml
App Name: AlterPerks
Subtitle: Earn rewards. Beat the rush.
Keywords: TfL, commute, rewards, off-peak, London, tube, points, perks
Category: Travel (primary), Lifestyle (secondary)
Age Rating: 4+
Privacy Policy URL: https://alterperks.com/privacy
Support URL: https://alterperks.com/support
```

### Privacy Declarations

Required disclosures for both stores:
- Location data (journey verification)
- Email address (account)
- Usage data (analytics)
- Identifiers (device ID for push notifications)

---

## EAS BUILD CONFIGURATION

```json
// eas.json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "distribution": "store",
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-apple-id@email.com",
        "ascAppId": "your-app-store-connect-app-id"
      },
      "android": {
        "serviceAccountKeyPath": "./google-play-key.json",
        "track": "internal"
      }
    }
  }
}
```

---

## BUILD COMMANDS

```bash
# Development build (for testing Google Sign-In)
eas build --profile development --platform all

# Preview build (internal testing)
eas build --profile preview --platform all

# Production build
eas build --profile production --platform all

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

---

## ACCESSIBILITY REQUIREMENTS (WCAG 2.2 AA)

Following TfL digital accessibility standards:

1. **Color Contrast:** Minimum 4.5:1 for normal text, 3:1 for large text
2. **Touch Targets:** Minimum 44x44 points
3. **Screen Reader:** All interactive elements have accessible labels
4. **Dynamic Type:** Support iOS Dynamic Type
5. **Reduce Motion:** Respect reduced motion preferences
6. **Focus States:** Visible focus indicators

```typescript
// Example accessible button
<TouchableOpacity
  accessibilityLabel="Redeem Costa Coffee reward for 500 points"
  accessibilityRole="button"
  accessibilityHint="Double tap to redeem this reward"
  style={{ minHeight: 44, minWidth: 44 }}
>
  <Text>Redeem</Text>
</TouchableOpacity>
```

---

## CRITICAL REMINDERS

1. **NEVER use Expo Go for testing** - Use development builds
2. **ALWAYS configure Google Sign-In before rendering auth screens**
3. **ALWAYS use useSafeAreaInsets, not SafeAreaView wrapper**
4. **ALWAYS use FlashList for lists with 20+ items**
5. **ALWAYS use expo-image, not Image**
6. **ALWAYS use Reanimated for animations**
7. **ALWAYS test on real devices before submission**
8. **ALWAYS handle all error states gracefully**
9. **ALWAYS provide offline fallbacks**
10. **ALWAYS request permissions in context with explanation**

---

## BUILD ORDER

Execute in this exact order:

### Phase 1: Foundation
1. Project initialization and dependencies
2. Directory structure
3. Tailwind/NativeWind configuration
4. Supabase client setup
5. Auth service with Google Sign-In
6. Root layout with providers
7. Auth screens (welcome, login, register)

### Phase 2: Core Features
1. Database schema deployment
2. Screen component with safe areas
3. Tab navigation
4. Dashboard screen
5. Station selection component
6. Journey planning flow
7. Points calculation

### Phase 3: Rewards
1. Partner/rewards data seeding
2. Rewards list screen
3. Reward detail screen
4. Redemption flow
5. Points transaction history

### Phase 4: Gamification
1. Badges system
2. Streak tracking
3. Challenges
4. CO2 tracking

### Phase 5: Polish
1. Push notifications
2. Settings screens
3. Onboarding flow
4. Error boundaries
5. Loading states
6. Empty states
7. Analytics
8. App icons and splash screen

### Phase 6: Store Submission
1. Generate all icon sizes
2. Capture screenshots
3. Write store descriptions
4. Submit for review

---

## SUCCESS METRICS

Before considering the app complete, verify:

- [ ] Cold start < 2 seconds
- [ ] 60 FPS during scrolling
- [ ] No crashes on auth flow
- [ ] Google Sign-In works on both platforms
- [ ] Email/password auth works
- [ ] Safe areas respected on all devices
- [ ] All text meets contrast requirements
- [ ] Touch targets are 44x44 minimum
- [ ] Offline mode shows appropriate states
- [ ] Push notifications work
- [ ] Deep links work
- [ ] App passes both store reviews

---

## SUPPORT

If you encounter issues:
1. Check SHA-1 certificates for Google Sign-In
2. Verify Supabase "Skip nonce check" is enabled for iOS
3. Use `eas build --clear-cache` for build issues
4. Test on real devices, not simulators
5. Check Expo docs: https://docs.expo.dev
6. Check Supabase docs: https://supabase.com/docs

---

**This document is your source of truth. Follow it precisely.**
