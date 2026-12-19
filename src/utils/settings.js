export const DEFAULT_SELECTED_CITY = {
  name: "İstanbul",
  city: "İstanbul",
  district: "Merkez",
  plate: "34",
  latitude: 41.0082,
  longitude: 28.9784,
  type: "city",
  source: "default",
};

export const DEFAULT_SETTINGS = {
  onboardingCompleted: false,
  unit: "metric",
  themeMode: "dark",
  windUnit: "kmh",
  pressureUnit: "hpa",
  locationDisplay: "district_city",
  refreshInterval: "manual",
  dynamicAtmosphere: true,
  showHourlyForecast: true,
  showDailyForecast: true,
  showWeatherDetails: true,
  autoLocationOnOpen: false,
  selectedCity: { ...DEFAULT_SELECTED_CITY },
};

export function isValidCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function normalizeCity(city, fallback = DEFAULT_SELECTED_CITY) {
  if (!city || typeof city !== "object") {
    return { ...fallback };
  }

  const latitude = Number(city.latitude);
  const longitude = Number(city.longitude);

  if (!isValidCoordinates(latitude, longitude)) {
    return { ...fallback };
  }

  const name =
    typeof city.name === "string" && city.name.trim()
      ? city.name.trim()
      : fallback.name;

  const cityName =
    typeof city.city === "string" && city.city.trim()
      ? city.city.trim()
      : name;

  const districtName =
    typeof city.district === "string" ? city.district.trim() : "";

  const normalized = {
    ...fallback,
    ...city,
    name,
    city: cityName,
    district: districtName,
    plate:
      city.plate !== undefined && city.plate !== null && String(city.plate).trim()
        ? String(city.plate)
        : fallback.plate || "",
    latitude,
    longitude,
    type:
      typeof city.type === "string" && city.type.trim()
        ? city.type.trim()
        : fallback.type || "city",
    source:
      typeof city.source === "string" && city.source.trim()
        ? city.source.trim()
        : fallback.source || "manual",
  };

  if (city.matchedLocation && typeof city.matchedLocation === "object") {
    normalized.matchedLocation = { ...city.matchedLocation };
  }

  return normalized;
}

export function getDefaultSettings() {
  return {
    ...DEFAULT_SETTINGS,
    selectedCity: { ...DEFAULT_SELECTED_CITY },
  };
}

export function normalizeSettings(saved) {
  const defaults = getDefaultSettings();

  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    return defaults;
  }

  const merged = {
    ...defaults,
    ...saved,
  };

  merged.onboardingCompleted = Boolean(merged.onboardingCompleted);
  merged.unit = merged.unit === "imperial" ? "imperial" : "metric";
  merged.themeMode = merged.themeMode === "light" ? "light" : "dark";
  merged.windUnit = ["kmh", "ms", "mph"].includes(merged.windUnit)
    ? merged.windUnit
    : merged.unit === "imperial"
      ? "mph"
      : "kmh";
  merged.pressureUnit = ["hpa", "mmhg"].includes(merged.pressureUnit)
    ? merged.pressureUnit
    : "hpa";
  merged.locationDisplay = ["district_city", "city_only", "district_only"].includes(
    merged.locationDisplay
  )
    ? merged.locationDisplay
    : "district_city";
  merged.refreshInterval = ["manual", "30m", "1h"].includes(merged.refreshInterval)
    ? merged.refreshInterval
    : "manual";
  merged.dynamicAtmosphere = merged.dynamicAtmosphere !== false;
  merged.showHourlyForecast = merged.showHourlyForecast !== false;
  merged.showDailyForecast = merged.showDailyForecast !== false;
  merged.showWeatherDetails = merged.showWeatherDetails !== false;
  merged.autoLocationOnOpen = Boolean(merged.autoLocationOnOpen);
  merged.selectedCity =
    saved.selectedCity === null
      ? null
      : normalizeCity(saved.selectedCity, defaults.selectedCity);

  return merged;
}
