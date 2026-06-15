import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface NotificationPrefs {
  practice: boolean;
  qualifying: boolean;
  sprint: boolean;
  race: boolean;
  results: boolean;
  leaderChange: boolean;
}

interface SettingsState {
  pushToken: string | null;
  setPushToken: (token: string | null) => void;
  notifications: NotificationPrefs;
  toggleNotification: (key: keyof NotificationPrefs) => void;
  favoriteDriverId: string | null;
  setFavoriteDriverId: (id: string | null) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      pushToken: null,
      setPushToken: (token) => set({ pushToken: token }),

      notifications: {
        practice: true,
        qualifying: true,
        sprint: true,
        race: true,
        results: true,
        leaderChange: true,
      },
      toggleNotification: (key) =>
        set((state) => ({
          notifications: { ...state.notifications, [key]: !state.notifications[key] },
        })),

      favoriteDriverId: null,
      setFavoriteDriverId: (id) => set({ favoriteDriverId: id }),
    }),
    {
      name: 'f1ar-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
