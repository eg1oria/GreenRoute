import * as Location from 'expo-location';

import type { Place } from '@/types';

import { reverseGeocode } from './geocoding';

const LAST_KNOWN_MAX_AGE_MS = 60_000;
const LAST_KNOWN_ACCURACY_M = 200;

// Сколько ждать спутники и сколько — адрес найденной точки: без адреса маршрут строится и так
const POSITION_TIMEOUT_MS = 20_000;
const ADDRESS_TIMEOUT_MS = 4_000;

export class LocationDeniedError extends Error {}

export async function hasLocationPermission(): Promise<boolean> {
  const { granted } = await Location.getForegroundPermissionsAsync();
  return granted;
}

/** Запрашивает доступ (если нужно) и возвращает текущее положение как точку маршрута. */
export async function getCurrentPlace(): Promise<Place> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new LocationDeniedError();

  // Свежая сохранённая позиция приходит сразу, а новое определение на Android может занять несколько секунд
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS, requiredAccuracy: LAST_KNOWN_ACCURACY_M })) ??
    (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), POSITION_TIMEOUT_MS));
  const coord = { latitude: position.coords.latitude, longitude: position.coords.longitude };
  const address = await withTimeout(reverseGeocode(coord), ADDRESS_TIMEOUT_MS).catch(() => undefined);
  return { id: 'me', name: '', subtitle: address?.name, coord };
}

/** У expo-location нет своего таймаута: в помещении определение может не закончиться никогда */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
