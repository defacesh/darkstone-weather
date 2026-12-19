import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_SETTINGS,
  getDefaultSettings,
  isValidCoordinates,
  normalizeCity,
  normalizeSettings,
} from "../utils/settings";

// Storage anahtarları
const SETTINGS_KEY = "@darkstone_weather_settings_v1";
const LEGACY_SETTINGS_KEY = "@weather_app_settings_v1";
const WEATHER_CACHE_KEY = "@darkstone_weather_cache_v1";

const CACHE_VERSION = 2;

// Ayarları yükle
export async function getAppSettings() {
  try {
    let raw = await AsyncStorage.getItem(SETTINGS_KEY);

    // Yeni anahtar boşsa eski anahtarı kontrol et
    if (!raw) {
      const legacyRaw = await AsyncStorage.getItem(LEGACY_SETTINGS_KEY);

      if (legacyRaw) {
        const legacySettings = normalizeSettings(JSON.parse(legacyRaw));

        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(legacySettings));

        return legacySettings;
      }

      return getDefaultSettings();
    }

    return normalizeSettings(JSON.parse(raw));
  } catch (error) {
    console.warn("Darkstone Weather ayarları okunamadı:", error);
    return getDefaultSettings();
  }
}

// Ayar kayıtlarını sıraya al
let settingsWriteQueue = Promise.resolve();

export function saveAppSettings(settings) {
  const normalized = normalizeSettings(settings);

  settingsWriteQueue = settingsWriteQueue
    .catch(() => {})
    .then(async () => {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
    });

  return settingsWriteQueue
    .then(() => true)
    .catch((error) => {
      console.warn("Darkstone Weather ayarları kaydedilemedi:", error);
      return false;
    });
}

// Şehir karşılaştırması
function isSameCity(first, second) {
  if (!first || !second) return false;

  const firstLatitude = Number(first.latitude);
  const firstLongitude = Number(first.longitude);
  const secondLatitude = Number(second.latitude);
  const secondLongitude = Number(second.longitude);

  if (
    !isValidCoordinates(firstLatitude, firstLongitude) ||
    !isValidCoordinates(secondLatitude, secondLongitude)
  ) {
    return false;
  }

  return (
    Math.abs(firstLatitude - secondLatitude) < 0.002 &&
    Math.abs(firstLongitude - secondLongitude) < 0.002
  );
}

// Önbellek verisini doğrula
function normalizeCache(cache) {
  if (!cache || typeof cache !== "object") {
    return null;
  }

  // Eski format: doğrudan forecast nesnesi
  if (!cache.forecast) {
    return {
      version: 1,
      forecast: cache,
      unit: null,
      savedAt: cache.fetchedAt || null,
    };
  }

  if (
    typeof cache.forecast !== "object" ||
    !cache.forecast.current ||
    !Array.isArray(cache.forecast.hourly) ||
    !Array.isArray(cache.forecast.daily)
  ) {
    return null;
  }

  return cache;
}

// Hava durumu verisini kaydet
export async function setCachedWeather(forecast, options = {}) {
  try {
    if (!forecast || typeof forecast !== "object") {
      return false;
    }

    const cache = {
      version: CACHE_VERSION,
      forecast,
      unit:
        options.unit === "imperial"
          ? "imperial"
          : options.unit === "metric"
            ? "metric"
            : null,
      savedAt: Date.now(),
    };

    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));

    return true;
  } catch (error) {
    console.warn("Hava durumu önbelleğe kaydedilemedi:", error);
    return false;
  }
}

// Hava durumu verisini getir
export async function getCachedWeather(options = {}) {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);

    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const cache = normalizeCache(parsed);

    if (!cache) return null;

    const forecast = cache.forecast;

    // Şehir kontrolü
    if (options.city && !isSameCity(forecast.city, options.city)) {
      return null;
    }

    // Birim kontrolü
    if (options.unit && cache.unit && cache.unit !== options.unit) {
      return null;
    }

    return {
      ...forecast,
      isCached: true,
      cacheSavedAt: cache.savedAt,
      cacheVersion: cache.version,
    };
  } catch (error) {
    console.warn("Hava durumu önbelleği okunamadı:", error);
    return null;
  }
}

// Önbelleği temizle
export async function clearWeatherCache() {
  try {
    await AsyncStorage.removeItem(WEATHER_CACHE_KEY);
    return true;
  } catch (error) {
    console.warn("Önbellek temizlenemedi:", error);
    return false;
  }
}

// Ayarları sıfırla
export async function resetAppSettings() {
  const defaults = getDefaultSettings();
  const success = await saveAppSettings(defaults);
  return success ? defaults : null;
}

// Shared helpers (ihtiyaç duyan modüller için yeniden dışa aktar)
export { DEFAULT_SETTINGS, getDefaultSettings, isValidCoordinates, normalizeCity, normalizeSettings };
