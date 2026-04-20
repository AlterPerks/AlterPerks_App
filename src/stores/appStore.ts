import { create } from 'zustand';
import type { Profile } from '@/types/database';

interface PendingCommute {
  originId: string;
  destinationId: string;
}

interface AppState {
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
  bumpPoints: (delta: number) => void;
  pendingCommute: PendingCommute | null;
  setPendingCommute: (commute: PendingCommute | null) => void;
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
  pendingCommute: null,
  setPendingCommute: (pendingCommute) => set({ pendingCommute }),
}));
