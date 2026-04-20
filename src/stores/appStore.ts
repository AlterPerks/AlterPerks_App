import { create } from 'zustand';
import type { Profile } from '@/types/database';

interface AppState {
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
  bumpPoints: (delta: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
  bumpPoints: (delta) =>
    set((state) =>
      state.profile
        ? { profile: { ...state.profile, total_points: state.profile.total_points + delta } }
        : state,
    ),
}));
