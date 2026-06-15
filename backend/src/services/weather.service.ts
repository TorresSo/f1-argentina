import axios from 'axios';
import { env } from '../config/env';
import { cached } from '../utils/cache';
import type { WeatherSnapshot } from '../types/f1';

const http = axios.create({
  baseURL: env.OPENWEATHER_BASE_URL,
  timeout: 8_000,
});

export async function getWeatherAt(lat: number, lng: number): Promise<WeatherSnapshot | null> {
  if (!env.OPENWEATHER_API_KEY) return null;

  return cached(`weather:${lat.toFixed(2)}:${lng.toFixed(2)}`, env.CACHE_TTL_WEATHER, async () => {
    const { data } = await http.get('/weather', {
      params: { lat, lon: lng, appid: env.OPENWEATHER_API_KEY, units: 'metric', lang: 'es' },
    });

    return {
      tempC: Math.round(data.main.temp),
      feelsLikeC: Math.round(data.main.feels_like),
      description: data.weather?.[0]?.description ?? '',
      icon: data.weather?.[0]?.icon ?? '',
      humidity: data.main.humidity,
      windKph: Math.round(data.wind.speed * 3.6),
    };
  });
}
