import axios from 'axios';
import Constants from 'expo-constants';

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
  'http://localhost:4000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 12_000,
  headers: { Accept: 'application/json' },
});

// Inyecta el JWT de forma lazy (evita import circular con el store)
api.interceptors.request.use((config) => {
  const { useUserStore } = require('@/store/user.store');
  const token = useUserStore.getState().user?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (__DEV__) {
      console.warn('[api]', err.config?.url, err.response?.status, err.message);
    }
    return Promise.reject(err);
  },
);
