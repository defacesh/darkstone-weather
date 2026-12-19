
const WMO_CONDITIONS = {
  0: {
    label: "Açık",
    icon: "sunny",
    description: "Gökyüzü açık",
  },
  1: {
    label: "Az Bulutlu",
    icon: "mostly_clear",
    description: "Az bulutlu",
  },
  2: {
    label: "Parçalı Bulutlu",
    icon: "partly_cloudy",
    description: "Parçalı bulutlu",
  },
  3: {
    label: "Kapalı",
    icon: "overcast",
    description: "Gökyüzü kapalı",
  },
  45: {
    label: "Sisli",
    icon: "foggy",
    description: "Sisli hava",
  },
  48: {
    label: "Yoğun Sis",
    icon: "foggy",
    description: "Kırağı bırakan sis",
  },
  51: {
    label: "Hafif Çisenti",
    icon: "rainy",
    description: "Hafif çisenti",
  },
  53: {
    label: "Çisenti",
    icon: "rainy",
    description: "Orta şiddette çisenti",
  },
  55: {
    label: "Yoğun Çisenti",
    icon: "heavy_rain",
    description: "Yoğun çisenti",
  },
  56: {
    label: "Dondurucu Çisenti",
    icon: "rainy",
    description: "Hafif dondurucu çisenti",
  },
  57: {
    label: "Yoğun Dondurucu Çisenti",
    icon: "heavy_rain",
    description: "Yoğun dondurucu çisenti",
  },
  61: {
    label: "Hafif Yağmur",
    icon: "rainy",
    description: "Hafif yağmur",
  },
  63: {
    label: "Yağmurlu",
    icon: "rainy",
    description: "Orta şiddette yağmur",
  },
  65: {
    label: "Kuvvetli Yağmur",
    icon: "heavy_rain",
    description: "Kuvvetli yağmur",
  },
  66: {
    label: "Dondurucu Yağmur",
    icon: "rainy",
    description: "Hafif dondurucu yağmur",
  },
  67: {
    label: "Kuvvetli Dondurucu Yağmur",
    icon: "heavy_rain",
    description: "Kuvvetli dondurucu yağmur",
  },
  71: {
    label: "Hafif Kar",
    icon: "snowy",
    description: "Hafif kar yağışı",
  },
  73: {
    label: "Kar Yağışlı",
    icon: "snowy",
    description: "Orta şiddette kar",
  },
  75: {
    label: "Yoğun Kar",
    icon: "snowy",
    description: "Yoğun kar yağışı",
  },
  77: {
    label: "Kar Taneleri",
    icon: "snowy",
    description: "Kar taneleri",
  },
  80: {
    label: "Hafif Sağanak",
    icon: "rainy",
    description: "Hafif sağanak yağış",
  },
  81: {
    label: "Sağanak Yağış",
    icon: "rainy",
    description: "Orta şiddette sağanak",
  },
  82: {
    label: "Kuvvetli Sağanak",
    icon: "heavy_rain",
    description: "Kuvvetli sağanak yağış",
  },
  85: {
    label: "Kar Sağanağı",
    icon: "snowy",
    description: "Hafif kar sağanağı",
  },
  86: {
    label: "Yoğun Kar Sağanağı",
    icon: "snowy",
    description: "Yoğun kar sağanağı",
  },
  95: {
    label: "Gök Gürültülü Fırtına",
    icon: "stormy",
    description: "Gök gürültülü fırtına",
  },
  96: {
    label: "Dolu Yağışlı Fırtına",
    icon: "stormy",
    description: "Hafif dolulu fırtına",
  },
  99: {
    label: "Kuvvetli Fırtına",
    icon: "stormy",
    description: "Şiddetli dolulu fırtına",
  },
};

// --------------------------------------------------
// MET NORWAY / STRING SEMBOLLERİ
// --------------------------------------------------

const SYMBOL_CONDITIONS = {
  clearsky: {
    label: "Açık",
    icon: "sunny",
    description: "Gökyüzü açık",
  },
  fair: {
    label: "Az Bulutlu",
    icon: "mostly_clear",
    description: "Az bulutlu",
  },
  partlycloudy: {
    label: "Parçalı Bulutlu",
    icon: "partly_cloudy",
    description: "Parçalı bulutlu",
  },
  cloudy: {
    label: "Kapalı",
    icon: "overcast",
    description: "Gökyüzü kapalı",
  },
  fog: {
    label: "Sisli",
    icon: "foggy",
    description: "Sisli hava",
  },
  lightrain: {
    label: "Hafif Yağmur",
    icon: "rainy",
    description: "Hafif yağmur",
  },
  rain: {
    label: "Yağmurlu",
    icon: "rainy",
    description: "Yağmurlu",
  },
  heavyrain: {
    label: "Kuvvetli Yağmur",
    icon: "heavy_rain",
    description: "Kuvvetli yağmur",
  },
  lightrainshowers: {
    label: "Hafif Sağanak",
    icon: "rainy",
    description: "Hafif sağanak",
  },
  rainshowers: {
    label: "Sağanak Yağış",
    icon: "rainy",
    description: "Sağanak yağış",
  },
  heavyrainshowers: {
    label: "Kuvvetli Sağanak",
    icon: "heavy_rain",
    description: "Kuvvetli sağanak",
  },
  lightsnow: {
    label: "Hafif Kar",
    icon: "snowy",
    description: "Hafif kar yağışı",
  },
  snow: {
    label: "Kar Yağışlı",
    icon: "snowy",
    description: "Kar yağışı",
  },
  heavysnow: {
    label: "Yoğun Kar",
    icon: "snowy",
    description: "Yoğun kar yağışı",
  },
  heavyrainandthunder: {
    label: "Gök Gürültülü Fırtına",
    icon: "stormy",
    description: "Gök gürültülü sağanak",
  },
  lightrainandthunder: {
    label: "Gök Gürültülü Yağmur",
    icon: "stormy",
    description: "Gök gürültülü yağmur",
  },
  rainandthunder: {
    label: "Gök Gürültülü Sağanak",
    icon: "stormy",
    description: "Gök gürültülü sağanak",
  },
  lightsnowandthunder: {
    label: "Gök Gürültülü Kar",
    icon: "stormy",
    description: "Gök gürültülü kar yağışı",
  },
  snowandthunder: {
    label: "Gök Gürültülü Kar",
    icon: "stormy",
    description: "Gök gürültülü kar yağışı",
  },
};

// --------------------------------------------------
// NORMALİZASYON
// --------------------------------------------------

function normalizeCondition(code) {
  if (typeof code === "number" && Number.isFinite(code)) {
    return WMO_CONDITIONS[code] || null;
  }

  if (typeof code !== "string") {
    return null;
  }

  const value = code.toLowerCase().trim();

  if (!value) return null;

  // MET Norway sembolünün gündüz/gece ve
  // twilight gibi son eklerini temizle.
  const symbol = value
    .replace(/_(day|night|polartwilight)$/, "")
    .replace(/_(day|night)$/, "")
    .replace(/_(day|night|polartwilight)$/g, "");

  if (SYMBOL_CONDITIONS[symbol]) {
    return SYMBOL_CONDITIONS[symbol];
  }

  // Daha genel sembol eşleştirmeleri.
  if (symbol.includes("thunder")) {
    return {
      label: "Gök Gürültülü Fırtına",
      icon: "stormy",
      description: "Gök gürültülü hava",
    };
  }

  if (symbol.includes("snow")) {
    return {
      label: "Kar Yağışlı",
      icon: "snowy",
      description: "Kar yağışı",
    };
  }

  if (symbol.includes("rain") || symbol.includes("sleet")) {
    return {
      label: "Yağmurlu",
      icon: "rainy",
      description: "Yağışlı hava",
    };
  }

  if (symbol.includes("fog")) {
    return {
      label: "Sisli",
      icon: "foggy",
      description: "Sisli hava",
    };
  }

  if (symbol.includes("cloudy")) {
    return {
      label: "Bulutlu",
      icon: "partly_cloudy",
      description: "Bulutlu hava",
    };
  }

  if (symbol.includes("clearsky") || symbol.includes("clear")) {
    return {
      label: "Açık",
      icon: "sunny",
      description: "Gökyüzü açık",
    };
  }

  if (symbol.includes("fair")) {
    return {
      label: "Az Bulutlu",
      icon: "mostly_clear",
      description: "Az bulutlu",
    };
  }

  return null;
}

// --------------------------------------------------
// DIŞA AÇIK FONKSİYONLAR
// --------------------------------------------------

export function getWeatherInfo(code) {
  return (
    normalizeCondition(code) || {
      label: "Bilinmiyor",
      icon: "overcast",
      description: "Hava durumu bilgisi bulunamadı",
    }
  );
}

export function getWeatherLabel(code) {
  return getWeatherInfo(code).label;
}

export function getWeatherIcon(code) {
  return getWeatherInfo(code).icon;
}

export function getWeatherDescription(code) {
  return getWeatherInfo(code).description;
}

export function getWeatherCondition(code) {
  return getWeatherInfo(code).icon;
}
