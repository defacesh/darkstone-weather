const DEFAULT_TIMEOUT_MS = 10000;

const OPEN_METEO_URL =
  "https://api.open-meteo.com/v1/forecast";

const MET_NORWAY_URL =
  "https://api.met.no/weatherapi/locationforecast/2.0/compact";

// --------------------------------------------------
// GENEL YARDIMCILAR
// --------------------------------------------------

function validateLocation(location) {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Geçersiz konum koordinatları.");
  }

  return {
    name:
      typeof location?.name === "string" && location.name.trim()
        ? location.name.trim()
        : "Konum",
    latitude,
    longitude,
  };
}

async function fetchWithTimeout(
  url,
  options = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
) {
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Hava durumu isteği zaman aşımına uğradı.");
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeUnit(unit) {
  return unit === "imperial" ? "imperial" : "metric";
}

function toDisplayTemp(value, unit) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    return null;
  }

  return unit === "imperial"
    ? (value * 9) / 5 + 32
    : value;
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function normalizeWeatherCode(value) {
  const code = Number(value);

  return Number.isInteger(code) && code >= 0
    ? code
    : 3;
}

function formatTimeHHMM(isoString) {
  if (!isoString || typeof isoString !== "string") {
    return null;
  }

  const match = isoString.match(/T(\d{2}:\d{2})/);
  if (match) {
    return match[1];
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function normalizeForecastResult({
  location,
  source,
  unit,
  timezone = null,
  current,
  hourly,
  daily,
}) {
  return {
    source,
    unit,
    timezone,
    fetchedAt: Date.now(),

    city: {
      name: location.name,
      latitude: location.latitude,
      longitude: location.longitude,
    },

    current,
    hourly,
    daily,
  };
}

// --------------------------------------------------
// MET NORWAY SEMBOL -> WMO KODU
// --------------------------------------------------

function symbolToWmo(symbol = "") {
  const value = String(symbol)
    .toLowerCase()
    .replace(/_(day|night|polartwilight)$/g, "");

  if (value.includes("thunder")) return 95;

  if (value.includes("heavysleet")) return 86;
  if (value.includes("sleet")) return 68;

  if (value.includes("heavysnow")) return 75;
  if (value.includes("snow")) return 71;

  if (value.includes("heavyrain")) return 65;
  if (value.includes("rain")) return 61;

  if (value.includes("fog")) return 45;

  // partlycloudy, cloudy kontrolünden önce gelmeli.
  if (value.includes("partlycloudy")) return 2;
  if (value.includes("cloudy")) return 3;

  if (value.includes("clearsky")) return 0;
  if (value.includes("fair")) return 1;

  return 3;
}

// --------------------------------------------------
// OPEN-METEO
// --------------------------------------------------

async function fetchFromOpenMeteo(location, unit) {
  const temperatureUnit =
    unit === "imperial" ? "fahrenheit" : "celsius";

  const windSpeedUnit =
    unit === "imperial" ? "mph" : "kmh";

  const params = [
    `latitude=${location.latitude}`,
    `longitude=${location.longitude}`,
    "current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure,visibility",
    "hourly=temperature_2m,weather_code,precipitation_probability",
    "daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
    `temperature_unit=${temperatureUnit}`,
    `wind_speed_unit=${windSpeedUnit}`,
    "timezone=auto",
    "forecast_days=7",
  ];

  const url = `${OPEN_METEO_URL}?${params.join("&")}`;

  const response = await fetchWithTimeout(url);
  const raw = await response.json();

  if (
    !raw?.current ||
    !raw?.hourly?.time ||
    !raw?.daily?.time
  ) {
    throw new Error("Open-Meteo geçersiz veri döndürdü.");
  }

  const hourly = raw.hourly.time
    .slice(0, 24)
    .map((time, index) => ({
      time,

      temperature: toFiniteNumber(
        raw.hourly.temperature_2m?.[index]
      ),

      weatherCode: normalizeWeatherCode(
        raw.hourly.weather_code?.[index]
      ),

      precipitationProbability: toFiniteNumber(
        raw.hourly.precipitation_probability?.[index]
      ),
    }));

  const daily = raw.daily.time
    .slice(0, 7)
    .map((date, index) => ({
      date,

      minTemp: toFiniteNumber(
        raw.daily.temperature_2m_min?.[index]
      ),

      maxTemp: toFiniteNumber(
        raw.daily.temperature_2m_max?.[index]
      ),

      weatherCode: normalizeWeatherCode(
        raw.daily.weather_code?.[index]
      ),

      sunrise: formatTimeHHMM(raw.daily.sunrise?.[index]),
      sunset: formatTimeHHMM(raw.daily.sunset?.[index]),

      uvIndex: toFiniteNumber(
        raw.daily.uv_index_max?.[index]
      ),

      precipitationProbability: toFiniteNumber(
        raw.daily.precipitation_probability_max?.[index]
      ),
    }));

  const rawVisibility = toFiniteNumber(raw.current.visibility);
  const visibility =
    rawVisibility === null
      ? null
      : unit === "imperial"
        ? rawVisibility / 1609.344
        : rawVisibility / 1000;

  const humidity = toFiniteNumber(
    raw.current.relative_humidity_2m
  );

  const windSpeed = toFiniteNumber(
    raw.current.wind_speed_10m
  );

  const pressure = toFiniteNumber(
    raw.current.surface_pressure
  );

  const today = daily[0] || {};
  const precipitationProbability =
    today.precipitationProbability ?? null;
  const uvIndex = today.uvIndex ?? null;
  const sunrise = today.sunrise || null;
  const sunset = today.sunset || null;

  const current = {
    cityName: location.name,

    temperature: toFiniteNumber(
      raw.current.temperature_2m
    ),

    feelsLike: toFiniteNumber(
      raw.current.apparent_temperature
    ),

    weatherCode: normalizeWeatherCode(
      raw.current.weather_code
    ),

    windSpeed,
    humidity,
    pressure,
    visibility,
    precipitationProbability,
    uvIndex,
    sunrise,
    sunset,
    isDay: raw.current.is_day === 1 ? true : raw.current.is_day === 0 ? false : null,

    details: {
      humidity,
      windSpeed,
      precipitationProbability,
      uvIndex,
      visibility,
      pressure,
      sunrise,
      sunset,
    },
  };

  if (current.temperature === null) {
    throw new Error("Open-Meteo sıcaklık bilgisi eksik.");
  }

  return normalizeForecastResult({
    location,
    source: "Open-Meteo",
    unit,
    timezone: raw.timezone || null,
    current,
    hourly,
    daily,
  });
}

// --------------------------------------------------
// MET NORWAY YARDIMCILARI
// --------------------------------------------------

function getEntrySymbol(entry, fallback = "cloudy") {
  return (
    entry?.data?.next_1_hours?.summary?.symbol_code ||
    entry?.data?.next_6_hours?.summary?.symbol_code ||
    entry?.data?.next_12_hours?.summary?.symbol_code ||
    fallback
  );
}

function getDominantWeatherCode(counts) {
  let selectedCode = 3;
  let highestCount = 0;

  for (const [code, count] of counts.entries()) {
    if (count > highestCount) {
      selectedCode = code;
      highestCount = count;
    }
  }

  return selectedCode;
}

// --------------------------------------------------
// MET NORWAY
// --------------------------------------------------

async function fetchFromMetNorway(location, unit) {
  const lat = location.latitude.toFixed(4);
  const lon = location.longitude.toFixed(4);

  const url = `${MET_NORWAY_URL}?lat=${lat}&lon=${lon}`;

  const response = await fetchWithTimeout(url, {
    headers: {
      // Yayın öncesinde gerçek iletişim bilgisi eklenmeli.
      "User-Agent": "DarkstoneWeather/1.0 (contact: darkstone-weather@karakaya.local)",
    },
  });

  const raw = await response.json();
  const series = raw?.properties?.timeseries || [];

  if (!series.length) {
    throw new Error("MET Norway tahmin verisi bulunamadı.");
  }

  const first = series[0];
  const instant = first?.data?.instant?.details || {};

  const currentSymbol = getEntrySymbol(first);

  const currentTemperature = toDisplayTemp(
    toFiniteNumber(instant.air_temperature),
    unit
  );

  if (currentTemperature === null) {
    throw new Error("MET Norway sıcaklık bilgisi eksik.");
  }

  // Saatlik tahmin
  const hourly = series.slice(0, 24).map((entry) => {
    const details =
      entry?.data?.instant?.details || {};

    const next1h =
      entry?.data?.next_1_hours?.details ||
      entry?.data?.next_6_hours?.details ||
      {};

    return {
      time: entry.time,

      temperature: toDisplayTemp(
        toFiniteNumber(details.air_temperature),
        unit
      ),

      weatherCode: symbolToWmo(
        getEntrySymbol(entry, currentSymbol)
      ),

      precipitationProbability: toFiniteNumber(
        next1h.probability_of_precipitation
      ),
    };
  });

  // Günlük tahmin
  const byDay = new Map();

  for (const entry of series) {
    const date = String(entry.time || "").slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      continue;
    }

    const details =
      entry?.data?.instant?.details || {};

    const next1h =
      entry?.data?.next_1_hours?.details ||
      entry?.data?.next_6_hours?.details ||
      {};

    const temperature = toDisplayTemp(
      toFiniteNumber(details.air_temperature),
      unit
    );

    if (temperature === null) continue;

    const weatherCode = symbolToWmo(
      getEntrySymbol(entry, currentSymbol)
    );

    const pop = toFiniteNumber(
      next1h.probability_of_precipitation
    );

    const uv = toFiniteNumber(
      details.ultraviolet_clear_sky_index
    );

    if (!byDay.has(date)) {
      byDay.set(date, {
        date,
        minTemp: temperature,
        maxTemp: temperature,
        maxPop: pop,
        maxUv: uv,
        weatherCounts: new Map(),
      });
    }

    const day = byDay.get(date);

    day.minTemp = Math.min(day.minTemp, temperature);
    day.maxTemp = Math.max(day.maxTemp, temperature);

    if (pop !== null) {
      day.maxPop =
        day.maxPop === null ? pop : Math.max(day.maxPop, pop);
    }

    if (uv !== null) {
      day.maxUv =
        day.maxUv === null ? uv : Math.max(day.maxUv, uv);
    }

    day.weatherCounts.set(
      weatherCode,
      (day.weatherCounts.get(weatherCode) || 0) + 1
    );
  }

  const daily = Array.from(byDay.values())
    .slice(0, 7)
    .map((day) => ({
      date: day.date,
      minTemp: day.minTemp,
      maxTemp: day.maxTemp,
      weatherCode: getDominantWeatherCode(
        day.weatherCounts
      ),
      precipitationProbability: day.maxPop,
      uvIndex: day.maxUv,
      sunrise: null,
      sunset: null,
    }));

  // MET Norway rüzgâr hızını m/s olarak verir.
  const windSpeedMs = toFiniteNumber(instant.wind_speed);

  const convertedWindSpeed =
    windSpeedMs === null
      ? null
      : unit === "imperial"
        ? windSpeedMs * 2.23694
        : windSpeedMs * 3.6;

  const windSpeed =
    convertedWindSpeed === null
      ? null
      : Math.round(convertedWindSpeed * 10) / 10;

  const humidity = toFiniteNumber(
    instant.relative_humidity
  );

  const pressure = toFiniteNumber(
    instant.air_pressure_at_sea_level
  );

  const firstPop = toFiniteNumber(
    first?.data?.next_1_hours?.details?.probability_of_precipitation ??
      first?.data?.next_6_hours?.details?.probability_of_precipitation
  );

  const precipitationProbability =
    firstPop ?? daily[0]?.precipitationProbability ?? null;

  const uvIndex =
    toFiniteNumber(instant.ultraviolet_clear_sky_index) ??
    daily[0]?.uvIndex ??
    null;

  const current = {
    cityName: location.name,
    temperature: currentTemperature,
    feelsLike: currentTemperature,
    weatherCode: symbolToWmo(currentSymbol),
    windSpeed,
    humidity,
    pressure,
    visibility: null,
    precipitationProbability,
    uvIndex,
    sunrise: null,
    sunset: null,

    details: {
      humidity,
      windSpeed,
      precipitationProbability,
      uvIndex,
      visibility: null,
      pressure,
      sunrise: null,
      sunset: null,
    },
  };

  return normalizeForecastResult({
    location,
    source: "MET Norway",
    unit,
    timezone: null,
    current,
    hourly,
    daily,
  });
}

// --------------------------------------------------
// ANA API
// --------------------------------------------------

export async function fetchWeatherForecast(
  location,
  unit = "metric"
) {
  const validLocation = validateLocation(location);
  const validUnit = normalizeUnit(unit);

  try {
    return await fetchFromOpenMeteo(
      validLocation,
      validUnit
    );
  } catch (openMeteoError) {
    console.warn(
      "Open-Meteo başarısız, alternatif kaynak deneniyor:",
      openMeteoError?.message
    );

    try {
      return await fetchFromMetNorway(
        validLocation,
        validUnit
      );
    } catch (metNorwayError) {
      console.error(
        "Tüm hava durumu kaynakları başarısız:",
        metNorwayError?.message
      );

      throw new Error(
        "Hava durumu bilgileri şu anda alınamıyor. İnternet bağlantını kontrol edip tekrar deneyebilirsin."
      );
    }
  }
}
