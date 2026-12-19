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
  glow: {
    elevation: 8,
    shadowColor: "#7DD3C7",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 32,
  },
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
    fontSize: 19,
    lineHeight: 27,
  },

  titleMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 17,
    lineHeight: 25,
  },

  bodyLarge: {
    fontFamily: "Outfit_500Medium",
    fontSize: 16.5,
    lineHeight: 25,
  },

  bodyMedium: {
    fontFamily: "Outfit_400Regular",
    fontSize: 15,
    lineHeight: 22.5,
  },

  bodySmall: {
    fontFamily: "Outfit_400Regular",
    fontSize: 13.5,
    lineHeight: 20,
  },

  labelLarge: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: 0.3,
  },

  labelMedium: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 13.5,
    lineHeight: 19,
    letterSpacing: 0.35,
  },
};

export const LIGHT_THEME = {
  mode: "light",

  colors: {
    primary: "#3D968A",
    onPrimary: "#F3F8F7",
    primaryContainer: "#D2EAE5",
    onPrimaryContainer: "#182436",

    secondary: "#6EA9A0",
    onSecondary: "#F3F8F7",
    secondaryContainer: "#DFECEA",
    onSecondaryContainer: "#1A2E2B",

    tertiary: "#C98E16",
    onTertiary: "#261B00",
    tertiaryContainer: "#EFE3C2",
    onTertiaryContainer: "#4E3800",

    error: "#C93B3B",
    onError: "#FAF4F4",
    errorContainer: "#F2D7D7",

    // Saf beyaz yerine lavanta-taş kırık zeminler
    background: "#EAE8F2",
    surface: "#F2F1F7",
    surfaceVariant: "#E2E0EC",
    surfaceContainer: "#D8D5E4",

    textPrimary: "#1A1740",
    textSecondary: "#5A5A78",

    outline: "#9B98B8",
    outlineVariant: "#D2CFE4",

    border: "#D2CFE4",
    muted: "#5A5A78",
    accentText: "#338479",

    accentCoral: "#D9566B",
    atmosphericViolet: "#7DD3C7",

    gradientStart: "#D7E6E4",
    gradientEnd: "#EAE8F2",
    gold: "#C98E16",
    sun: "#E8B84B",
    moon: "#8CC4BC",

    overlay: "rgba(26, 23, 64, 0.35)",
    shadow: "#1A1740",
  },
};

export const DARK_THEME = {
  mode: "dark",

  colors: {
    primary: "#7DD3C7",
    onPrimary: "#0A1B19",
    primaryContainer: "#1C3A36",
    onPrimaryContainer: "#E4E0FF",

    secondary: "#B7E7DF",
    onSecondary: "#0F2A27",
    secondaryContainer: "#24504A",
    onSecondaryContainer: "#E4E0FF",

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
    textSecondary: "#B4B4CC",

    outline: "#4A4A66",
    outlineVariant: "#2A2A40",

    border: "rgba(169, 155, 255, 0.16)",
    muted: "#B4B4CC",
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

export const GLASS = {
  fill: "rgba(255,255,255,0.06)",
  fillStrong: "rgba(255,255,255,0.12)",
  fillActive: "rgba(124,108,240,0.24)",
  border: "rgba(255,255,255,0.10)",
  borderStrong: "rgba(255,255,255,0.18)",
  hairline: "rgba(255,255,255,0.10)",
  track: "rgba(255,255,255,0.14)",
};

export const TEMPERATURE_GRADIENT = [
  "#6CB6FF",
  "#B7E7DF",
  "#F5C451",
  "#FF9B6A",
];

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

  button: {
    height: 54,
    radius: RADIUS.sm,
    horizontalPadding: SPACING.xl,
  },

  chip: {
    height: 40,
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

  timeline: {
    dotSize: 10,
    lineWidth: 2,
    gap: SPACING.lg,
  },
};

export const THEME = DARK_THEME;

export const getTheme = (mode = "dark") => {
  return mode === "light" ? LIGHT_THEME : DARK_THEME;
};

export const getWeatherAtmosphere = (condition = "cloudy") => {
  return WEATHER_ATMOSPHERE[condition] || WEATHER_ATMOSPHERE.cloudy;
};