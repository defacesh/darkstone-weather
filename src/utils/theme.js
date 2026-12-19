export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
};

export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  xxl: 32,
  full: 999,
};

export const ELEVATION = {
  none: {
    elevation: 0,
  },

  low: {
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },

  medium: {
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },

  // Ay / buton çevresindeki yumuşak ışıma
  glow: {
    elevation: 8,
    shadowColor: "#7DD3C7",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 32,
  },

  // Güneş çevresindeki sıcak sarı ışıma
  glowWarm: {
    elevation: 8,
    shadowColor: "#FCD97A",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 40,
  },
};

export const TYPOGRAPHY = {
  displayLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -1.5,
    fontVariant: ["tabular-nums"],
  },

  displayMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },

  headlineLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.4,
  },

  headlineMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 22,
    lineHeight: 28,
  },

  titleLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    lineHeight: 24,
  },

  titleMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    lineHeight: 22,
  },

  bodyLarge: {
    fontFamily: "Outfit_500Medium",
    fontSize: 16,
    lineHeight: 24,
  },

  bodyMedium: {
    fontFamily: "Outfit_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },

  bodySmall: {
    fontFamily: "Outfit_400Regular",
    fontSize: 12,
    lineHeight: 18,
  },

  labelMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
  },
};

// --------------------------------------------------
// KOYU TEMA (görseldeki ana tasarım)
// --------------------------------------------------

export const DARK_THEME = {
  mode: "dark",

  colors: {
    // Ana vurgu (turkuaz/yeşil-mavi)
    primary: "#7DD3C7",
    onPrimary: "#06201C",
    primaryContainer: "#1C3A36",
    onPrimaryContainer: "#D7FAF4",

    // İkincil vurgu (sıcak gri-mint)
    secondary: "#A8CFC8",
    onSecondary: "#10201D",
    secondaryContainer: "#263836",
    onSecondaryContainer: "#E3F2EF",

    // Sıcak vurgu (güneş/özel durum)
    tertiary: "#F2C86D",
    onTertiary: "#2E2100",
    tertiaryContainer: "#4A3D18",
    onTertiaryContainer: "#FCECC0",

    error: "#F87171",
    onError: "#450A0A",
    errorContainer: "#7F1D1D",

    // Koyu tema zeminleri (grafit-yeşil)
    background: "#0B1212",
    surface: "#131C1C",
    surfaceVariant: "#1A2626",
    surfaceContainer: "#223030",

    textPrimary: "#F2F7F6",
    textSecondary: "#B4C6C3",

    outline: "#5F7673",
    outlineVariant: "#334544",
    border: "#334544",

    accentCoral: "#FB7185",
    atmosphericViolet: "#8CCFC3",

    // Koyu tema arka plan geçişi
    gradientStart: "#18302D",
    gradientEnd: "#0B1212",
    gold: "#F2C86D",
    sun: "#FCD97A",
    moon: "#E6EAF2",
  },
};

// --------------------------------------------------
// AÇIK TEMA (aynı mor + altın kimliğiyle)
// --------------------------------------------------

export const LIGHT_THEME = {
  mode: "light",

  colors: {
    primary: "#2F8F84",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D9F3EE",
    onPrimaryContainer: "#0F2A27",

    secondary: "#5FA79C",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#E6F5F2",
    onSecondaryContainer: "#102A27",

    tertiary: "#D89A1A",
    onTertiary: "#2E2000",
    tertiaryContainer: "#FEF3C7",
    onTertiaryContainer: "#5C4300",

    error: "#DC2626",
    onError: "#FFFFFF",
    errorContainer: "#FEE2E2",

    background: "#F4FAF9",
    surface: "#FFFFFF",
    surfaceVariant: "#E8F1EF",
    surfaceContainer: "#EDF5F3",

    textPrimary: "#162625",
    textSecondary: "#5A6F6D",

    outline: "#AFC8C4",
    outlineVariant: "#D8E7E4",
    border: "#D8E7E4",

    accentCoral: "#E85D72",
    atmosphericViolet: "#4FAFA3",

    gradientStart: "#DCEFEA",
    gradientEnd: "#F4FAF9",
    gold: "#D89A1A",
    sun: "#F5C451",
    moon: "#8FBFB7",
  },
};

// --------------------------------------------------
// TEMA SEÇİMİ
// --------------------------------------------------

export function getTheme(mode = "dark") {
  return mode === "light" ? LIGHT_THEME : DARK_THEME;
}

// Varsayılan tema
export const THEME = DARK_THEME;

// --------------------------------------------------
// HAVA DURUMU ATMOSFERLERİ
// Üstte renkli ışıma, altta koyu zemine geçiş
// --------------------------------------------------

export const WEATHER_ATMOSPHERE = {
  // GÜNDÜZ paletleri
  sunny: {
    start: "#4C78B8",
    end: "#122033",
    highlight: "#FFD36A",
    foreground: "#FFFFFF",
    icon: "#FFE08A",
  },

  cloudy: {
    start: "#58708E",
    end: "#121C2A",
    highlight: "#C9D9EA",
    foreground: "#FFFFFF",
    icon: "#E1EAF3",
  },

  rainy: {
    start: "#3E628A",
    end: "#0F1B2A",
    highlight: "#8FC6FF",
    foreground: "#FFFFFF",
    icon: "#CFE7FF",
  },

  stormy: {
    start: "#4A4F7A",
    end: "#111427",
    highlight: "#C9BEFF",
    foreground: "#FFFFFF",
    icon: "#DDD6FF",
  },

  snowy: {
    start: "#6A8AA8",
    end: "#162233",
    highlight: "#F3FAFF",
    foreground: "#FFFFFF",
    icon: "#FFFFFF",
  },

  foggy: {
    start: "#6A7786",
    end: "#151C24",
    highlight: "#D7DEE5",
    foreground: "#FFFFFF",
    icon: "#EDF1F5",
  },

  // GECE paleti
  night: {
    start: "#16363A",
    end: "#071314",
    highlight: "#AEE6D8",
    foreground: "#F2FAF8",
    icon: "#D8F0EA",
  },
};

// Güvenli atmosfer seçimi
export function getWeatherAtmosphere(condition = "cloudy") {
  return WEATHER_ATMOSPHERE[condition] || WEATHER_ATMOSPHERE.cloudy;
}

export const TEMPERATURE_GRADIENT = ["#7EC8FF", "#A7D8A8", "#F5C451", "#FB8C6F"];

export const GLASS = {
  fill: "rgba(255,255,255,0.08)",
  fillStrong: "rgba(255,255,255,0.14)",
  border: "rgba(255,255,255,0.12)",
  borderStrong: "rgba(255,255,255,0.20)",
  hairline: "rgba(255,255,255,0.10)",
  track: "rgba(255,255,255,0.10)",
};

// --------------------------------------------------
// ORTAK BİLEŞEN ÖLÇÜLERİ
// --------------------------------------------------

export const COMPONENTS = {
  card: {
    radius: RADIUS.lg,
    padding: SPACING.lg,
    elevation: ELEVATION.none,
  },

  // Görseldeki buton: yumuşak köşeli dikdörtgen (pill değil)
  button: {
    height: 52,
    radius: RADIUS.sm,
    horizontalPadding: SPACING.lg,
  },

  chip: {
    height: 32,
    radius: RADIUS.full,
    horizontalPadding: SPACING.md,
  },

  iconButton: {
    size: 48,
    radius: RADIUS.full,
  },

  // Zaman çizgisi (Today / Day 2 / Day 3)
  timeline: {
    dotSize: 10,
    lineWidth: 2,
    gap: SPACING.lg,
  },

  navigationBar: {
    height: 80,
    radius: RADIUS.xl,
  },
};