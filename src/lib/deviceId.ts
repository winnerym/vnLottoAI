import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = 'vnlotto:device-id';

function makeFallbackId(): string {
  const rand = Math.random().toString(36).slice(2, 12);
  const ts = Date.now().toString(36);
  return `dev_${ts}_${rand}`;
}

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = (await AsyncStorage.getItem(DEVICE_ID_KEY))?.trim();
  if (existing) return existing;

  const created = makeFallbackId();
  await AsyncStorage.setItem(DEVICE_ID_KEY, created);
  return created;
}

