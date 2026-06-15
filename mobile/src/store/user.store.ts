import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  token: string;
}

interface UserState {
  user: LocalUser | null;
  isHydrated: boolean;
  setUser: (user: LocalUser) => void;
  clear: () => void;
  _setHydrated: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      isHydrated: false,
      setUser: (user) => set({ user }),
      clear: () => set({ user: null }),
      _setHydrated: () => set({ isHydrated: true }),
    }),
    {
      name: 'f1ar-user',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?._setHydrated();
      },
    },
  ),
);
