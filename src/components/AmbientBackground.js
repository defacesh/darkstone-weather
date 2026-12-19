
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import LinearGradient from "./SafeGradient";

// ============================================
// WEATHER
// ============================================

function resolveAtmosphereKey(weatherCode) {
  if (weatherCode === 0 || weatherCode === 1) return "sunny";

  if (weatherCode === 2 || weatherCode === 3) return "cloudy";

  if ([45, 48].includes(weatherCode)) return "foggy";

  if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(
      weatherCode
    )
  ) {
    return "rainy";
  }

  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) {
    return "snowy";
  }

  if ([95, 96, 99].includes(weatherCode)) {
    return "stormy";
  }

  return "cloudy";
}

// ============================================
// TIME PERIOD
// ============================================

function getTimePeriod(hour) {
  if (hour >= 5 && hour < 9) return "dawn";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  if (hour >= 20 && hour < 22) return "evening";

  return "night";
}

// ============================================
// TEMPERATURE
// ============================================

function getTemperatureFactor(temperature) {
  if (temperature <= 0) return -35;
  if (temperature <= 10) return -22;
  if (temperature <= 20) return -8;
  if (temperature <= 25) return 5;
  if (temperature <= 30) return 18;

  return 30;
}

// ============================================
// COLOR UTILITIES
// ============================================

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const k = (n) => (n + h / 30) % 12;

  const a = s * Math.min(l, 1 - l);

  const f = (n) =>
    Math.round(
      255 *
        (l -
          a *
            Math.max(
              -1,
              Math.min(k(n) - 3, 9 - k(n), 1)
            ))
    );

  return (
    "#" +
    [f(0), f(8), f(4)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// ============================================
// ATMOSPHERE COLOR ENGINE
// ============================================

function createAtmospherePalette({
  weather,
  temperature,
  timePeriod,
  isDark,
  variation = 0,
}) {
  const weatherHue = {
    sunny: 35,
    cloudy: 215,
    rainy: 210,
    stormy: 265,
    snowy: 195,
    foggy: 225,
  };

  const timeHue = {
    dawn: 15,
    day: 195,
    sunset: 12,
    evening: 235,
    night: 255,
  };

  const weatherSaturation = {
    sunny: 68,
    cloudy: 30,
    rainy: 42,
    stormy: 48,
    snowy: 25,
    foggy: 16,
  };

  const baseHue = weatherHue[weather] ?? 215;
  const periodHue = timeHue[timePeriod] ?? 195;

  const temperatureShift = getTemperatureFactor(temperature);

  // Weather, time and temperature are combined.
  const hue =
    baseHue * 0.55 +
    periodHue * 0.45 +
    temperatureShift +
    variation;

  const saturation =
    (weatherSaturation[weather] ?? 35) +
    (temperature > 25 ? 8 : 0) +
    variation * 0.15;

  let topLightness;
  let middleLightness;
  let bottomLightness;

  if (isDark) {
    topLightness = 13;
    middleLightness = 9;
    bottomLightness = 5;
  } else {
    topLightness = 91;
    middleLightness = 96;
    bottomLightness = 99;
  }

  // Weather-specific adjustments.
  if (weather === "sunny") {
    topLightness += isDark ? 3 : 2;
  }

  if (weather === "stormy") {
    topLightness -= isDark ? 4 : 3;
  }

  if (weather === "snowy") {
    saturation -= 10;
  }

  if (weather === "foggy") {
    saturation -= 8;
  }

  // Time-specific adjustments.
  if (timePeriod === "sunset" || timePeriod === "dawn") {
    saturation += 8;
  }

  if (timePeriod === "night") {
    topLightness -= isDark ? 1 : 0;
  }

  // Slight variations create different atmospheres.
  topLightness += variation * 0.08;
  middleLightness += variation * 0.04;

  const top = hslToHex(
    hue,
    clamp(saturation, 5, 90),
    clamp(topLightness, 3, 98)
  );

  const middle = hslToHex(
    hue + 12,
    clamp(saturation - 8, 5, 90),
    clamp(middleLightness, 3, 99)
  );

  const bottom = hslToHex(
    hue + 22,
    clamp(saturation - 15, 5, 90),
    clamp(bottomLightness, 3, 100)
  );

  return [top, middle, bottom];
}

// ============================================
// ATMOSPHERIC VEIL
// ============================================

function getVeilColors(timePeriod, weather, isDark) {
  const timeVeils = {
    dawn: [
      "rgba(255,160,120,0.16)",
      "rgba(255,255,255,0)",
      "rgba(180,130,220,0.08)",
    ],
    day: [
      "rgba(130,210,255,0.12)",
      "rgba(255,255,255,0)",
      "rgba(255,220,140,0.07)",
    ],
    sunset: [
      "rgba(255,120,80,0.18)",
      "rgba(255,255,255,0)",
      "rgba(160,100,210,0.12)",
    ],
    evening: [
      "rgba(100,140,220,0.12)",
      "rgba(0,0,0,0)",
      "rgba(120,180,190,0.06)",
    ],
    night: [
      "rgba(80,160,190,0.09)",
      "rgba(0,0,0,0)",
      "rgba(110,120,210,0.08)",
    ],
  };

  const weatherOpacity = {
    sunny: 1,
    cloudy: 0.8,
    rainy: 0.7,
    stormy: 0.5,
    snowy: 0.9,
    foggy: 0.6,
  };

  const opacity = weatherOpacity[weather] ?? 0.8;

  return (timeVeils[timePeriod] ?? timeVeils.day).map((color) => {
    if (color === "rgba(255,255,255,0)" ||
        color === "rgba(0,0,0,0)") {
      return color;
    }

    const match = color.match(/rgba\([^)]*?0\.(\d+)\)/);
    const alpha = match ? Number(`0.${match[1]}`) : 0.1;

    return color.replace(/0\.\d+\)/, `${(alpha * opacity).toFixed(3)})`);
  });
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function AmbientBackground({
  theme,
  weatherCode = null,
  temperature = 20,
  dynamicAtmosphere = true,
  isNight = false,
  hour,
  seed,
}) {
  const isDark = theme?.mode !== "light";

  const backgroundColor =
    theme?.colors?.background ||
    (isDark ? "#080E16" : "#F6F5FC");

  const resolvedHour = Number.isFinite(hour)
    ? hour
    : new Date().getHours();

  const timePeriod = getTimePeriod(resolvedHour);

  const weatherKey = useMemo(() => {
    if (
      !dynamicAtmosphere ||
      weatherCode === null ||
      weatherCode === undefined
    ) {
      return "cloudy";
    }

    return resolveAtmosphereKey(weatherCode);
  }, [dynamicAtmosphere, weatherCode]);

  const safeTemperature = Number.isFinite(temperature)
    ? temperature
    : 20;

  const isActuallyDark = isNight || timePeriod === "night" ||
    timePeriod === "evening";

  const [variation, setVariation] = useState(
    () => Number.isFinite(seed) ? seed % 360 : Math.random() * 360
  );

  const [currentColors, setCurrentColors] = useState(() =>
    dynamicAtmosphere
      ? createAtmospherePalette({
          weather: weatherKey,
          temperature: safeTemperature,
          timePeriod,
          isDark: isDark || isActuallyDark,
          variation: Number.isFinite(seed) ? seed % 360 : 0,
        })
      : [
          theme?.colors?.gradientStart || "#18302D",
          theme?.colors?.gradientEnd || "#101A1A",
          backgroundColor,
        ]
  );

  const [nextColors, setNextColors] = useState(currentColors);

  const fade = useRef(new Animated.Value(0)).current;
  const animationRef = useRef(null);

  const variationRef = useRef(variation);

  const veilColors = useMemo(() => {
    if (!dynamicAtmosphere) {
      return isDark
        ? [
            "rgba(120,210,190,0.05)",
            "rgba(0,0,0,0)",
            "rgba(120,210,190,0.03)",
          ]
        : [
            "rgba(120,170,255,0.06)",
            "rgba(255,255,255,0)",
            "rgba(255,210,120,0.04)",
          ];
    }

    return getVeilColors(
      timePeriod,
      weatherKey,
      isDark
    );
  }, [dynamicAtmosphere, timePeriod, weatherKey, isDark]);

  // ============================================
  // UPDATE PALETTE WHEN WEATHER / TIME CHANGES
  // ============================================

  useEffect(() => {
    const nextVariation = Number.isFinite(seed)
      ? seed % 360
      : Math.random() * 360;

    variationRef.current = nextVariation;

    const palette = dynamicAtmosphere
      ? createAtmospherePalette({
          weather: weatherKey,
          temperature: safeTemperature,
          timePeriod,
          isDark: isDark || isActuallyDark,
          variation: nextVariation,
        })
      : [
          theme?.colors?.gradientStart || "#18302D",
          theme?.colors?.gradientEnd || "#101A1A",
          backgroundColor,
        ];

    animationRef.current?.stop();

    fade.stopAnimation();
    fade.setValue(0);

    setNextColors(palette);

    animationRef.current = Animated.timing(fade, {
      toValue: 1,
      duration: 4500,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });

    animationRef.current.start(({ finished }) => {
      if (finished) {
        setCurrentColors(palette);
        fade.setValue(0);
      }
    });

    setVariation(nextVariation);

    return () => {
      animationRef.current?.stop();
    };
  }, [
    weatherKey,
    safeTemperature,
    timePeriod,
    isDark,
    isActuallyDark,
    dynamicAtmosphere,
    seed,
    backgroundColor,
    theme?.colors?.gradientStart,
    theme?.colors?.gradientEnd,
    fade,
  ]);

  // ============================================
  // AUTOMATIC COLOR VARIATION
  // ============================================

  useEffect(() => {
    if (!dynamicAtmosphere) return;

    const interval = setInterval(() => {
      const nextVariation =
        Math.random() * 360;

      variationRef.current = nextVariation;

      const palette = createAtmospherePalette({
        weather: weatherKey,
        temperature: safeTemperature,
        timePeriod,
        isDark: isDark || isActuallyDark,
        variation: nextVariation,
      });

      animationRef.current?.stop();

      fade.stopAnimation();
      fade.setValue(0);

      setNextColors(palette);

      animationRef.current = Animated.timing(fade, {
        toValue: 1,
        duration: 5000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });

      animationRef.current.start(({ finished }) => {
        if (finished) {
          setCurrentColors(palette);
          fade.setValue(0);
        }
      });

      setVariation(nextVariation);
    }, 20000);

    return () => {
      clearInterval(interval);
      animationRef.current?.stop();
    };
  }, [
    dynamicAtmosphere,
    weatherKey,
    safeTemperature,
    timePeriod,
    isDark,
    isActuallyDark,
    fade,
  ]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFillObject,
        { backgroundColor },
      ]}
    >
      {/* Main gradient */}
      <LinearGradient
        colors={currentColors}
        locations={[0, 0.48, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Animated gradient transition */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          { opacity: fade },
        ]}
      >
        <LinearGradient
          colors={nextColors}
          locations={[0, 0.48, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Atmospheric color veil */}
      <LinearGradient
        colors={veilColors}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
}
