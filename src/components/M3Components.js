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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  medium: {
    elevation: 5,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
  },
  // Ay / buton çevresindeki mor ışıma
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
    letterSpacing: -2,
    fontVariant: ["tabular-nums"],
  },

  displayMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -1.5,
    fontVariant: ["tabular-nums"],
  },

  headlineLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.8,
  },

  headlineMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.4,
  },

  titleLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    lineHeight: 26,
  },

  titleMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    lineHeight: 24,
  },

  bodyLarge: {
    fontFamily: "Outfit_500Medium",
    fontSize: 16,
    lineHeight: 24,
  },

  bodyMedium: {
    fontFamily: "Outfit_400Regular",
    fontSize: 14,
    lineHeight: 21,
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

export const LIGHT_THEME = {
  mode: "light",

  colors: {
    primary: "#4FAFA3",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D9F3EE",
    onPrimaryContainer: "#1E1659",

    secondary: "#9FDAD1",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#EAF6F3",
    onSecondaryContainer: "#1C3A36",

    tertiary: "#E0A91F",
    onTertiary: "#2E2000",
    tertiaryContainer: "#FEF3C7",
    onTertiaryContainer: "#5C4300",

    error: "#DC2626",
    onError: "#FFFFFF",
    errorContainer: "#FEE2E2",

    background: "#F6F5FC",
    surface: "#FFFFFF",
    surfaceVariant: "#EFEEF8",
    surfaceContainer: "#E6E4F4",

    textPrimary: "#1A1740",
    textSecondary: "#6B6B88",

    outline: "#A5A3C2",
    outlineVariant: "#E1DFF0",

    border: "#E1DFF0",
    muted: "#6B6B88",
    accentText: "#4FAFA3",

    accentCoral: "#FB7185",
    atmosphericViolet: "#7DD3C7",

    gradientStart: "#DCEFEA",
    gradientEnd: "#F6F5FC",
    gold: "#E0A91F",
    sun: "#F5C451",
    moon: "#9FDAD1",

    overlay: "rgba(26, 23, 64, 0.35)",
    shadow: "#1A1740",
  },
};

export const DARK_THEME = {
  mode: "dark",

  colors: {
    // Mor ana renk (buton, aktif öğeler, zaman çizgisi)
    primary: "#7DD3C7",
    onPrimary: "#FFFFFF",
    primaryContainer: "#1C3A36",
    onPrimaryContainer: "#E4E0FF",

    // Açık mor (ay ışıması, ikincil vurgular)
    secondary: "#B7E7DF",
    onSecondary: "#0F2A27",
    secondaryContainer: "#24504A",
    onSecondaryContainer: "#E4E0FF",

    // Altın sarısı (ikonlar, güneş, elmas ikonu)
    tertiary: "#F5C451",
    onTertiary: "#2E2000",
    tertiaryContainer: "#4A3D18",
    onTertiaryContainer: "#FCE9B0",

    error: "#F87171",
    onError: "#450A0A",
    errorContainer: "#7F1D1D",

    background: "#0C0C14",
    surface: "#13131F",
    surfaceVariant: "#1B1B2B",
    surfaceContainer: "#23233A",

    textPrimary: "#FFFFFF",
    textSecondary: "#9B9BB4",

    outline: "#4A4A66",
    outlineVariant: "#2A2A40",

    border: "rgba(169, 155, 255, 0.16)",
    muted: "#9B9BB4",
    accentText: "#B7E7DF",

    accentCoral: "#FB7185",
    atmosphericViolet: "#8B7BFF",

    gradientStart: "#1B1A45",
    gradientEnd: "#0C0C14",
    gold: "#F5C451",
    sun: "#FCD97A",
    moon: "#9FDAD1",

    overlay: "rgba(0, 0, 0, 0.62)",
    shadow: "#000000",
  },
};

// Cam yüzey katmanları: tüm kartlar aynı dili konuşsun
export const GLASS = {
  fill: "rgba(255,255,255,0.06)",
  fillStrong: "rgba(255,255,255,0.12)",
  fillActive: "rgba(124,108,240,0.24)",
  border: "rgba(255,255,255,0.10)",
  borderStrong: "rgba(255,255,255,0.18)",
  hairline: "rgba(255,255,255,0.10)",
  track: "rgba(255,255,255,0.14)",
};

// Sıcaklık çubuğu: soğuk mavi → lila → altın → sıcak mercan
export const TEMPERATURE_GRADIENT = [
  "#6CB6FF",
  "#B7E7DF",
  "#F5C451",
  "#FF9B6A",
];

// Üstte renkli ışıma, altta koyu zemine geçiş
export const WEATHER_ATMOSPHERE = {
  sunny: {
    start: "#3A2F1A",
    end: "#0C0C14",
    highlight: "#FCD97A",
    foreground: "#FFFFFF",
    icon: "#FCD97A",
    glow: "rgba(252, 217, 122, 0.30)",
  },

  cloudy: {
    start: "#2E2A66",
    end: "#0C0C14",
    highlight: "#9FDAD1",
    foreground: "#FFFFFF",
    icon: "#C9C2FF",
    glow: "rgba(140, 123, 255, 0.28)",
  },

  rainy: {
    start: "#1F2F66",
    end: "#0C0C14",
    highlight: "#7DD3C7",
    foreground: "#FFFFFF",
    icon: "#B8C4FF",
    glow: "rgba(124, 108, 240, 0.26)",
  },

  stormy: {
    start: "#3A2A7A",
    end: "#0C0C14",
    highlight: "#F5C451",
    foreground: "#FFFFFF",
    icon: "#F5C451",
    glow: "rgba(245, 196, 81, 0.24)",
  },

  snowy: {
    start: "#3B3A80",
    end: "#0C0C14",
    highlight: "#FFFFFF",
    foreground: "#FFFFFF",
    icon: "#FFFFFF",
    glow: "rgba(255, 255, 255, 0.22)",
  },

  foggy: {
    start: "#2A2A40",
    end: "#0C0C14",
    highlight: "#9B9BB4",
    foreground: "#FFFFFF",
    icon: "#CBD5E1",
    glow: "rgba(155, 155, 180, 0.18)",
  },
};

export const COMPONENTS = {
  card: {
    radius: RADIUS.lg,
    padding: SPACING.lg,
    elevation: ELEVATION.none,
  },

  // Görseldeki buton: yumuşak köşeli dikdörtgen
  button: {
    height: 54,
    radius: RADIUS.sm,
    horizontalPadding: SPACING.xl,
  },

  chip: {
    height: 36,
    radius: RADIUS.full,
    horizontalPadding: SPACING.md,
  },

  iconButton: {
    size: 46,
    radius: RADIUS.full,
  },

  navigationBar: {
    height: 76,
    radius: RADIUS.xl,
  },

  input: {
    height: 54,
    radius: RADIUS.md,
  },

  bottomSheet: {
    radius: 30,
    padding: SPACING.lg,
  },

  // Zaman çizgisi (Today / Day 2 / Day 3)
  timeline: {
    dotSize: 10,
    lineWidth: 2,
    gap: SPACING.lg,
  },
};

// Aktif tema seçimi
export const THEME = DARK_THEME;

// Tema değiştirmek için:
export const getTheme = (mode = "dark") => {
  return mode === "light" ? LIGHT_THEME : DARK_THEME;
};

// Güvenli atmosfer seçimi
export const getWeatherAtmosphere = (condition = "cloudy") => {
  return WEATHER_ATMOSPHERE[condition] || WEATHER_ATMOSPHERE.cloudy;
};
