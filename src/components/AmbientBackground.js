import React, { useMemo } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { getWeatherAtmosphere } from "../utils/theme";

const ATMOSPHERE_MAP = {
  sunny: "sunny",
  cloudy: "cloudy",
  foggy: "foggy",
  rainy: "rainy",
  snowy: "snowy",
  stormy: "stormy",
};

function resolveAtmosphereKey(weatherCode) {
  if (weatherCode === 0 || weatherCode === 1) return "sunny";
  if (weatherCode === 2 || weatherCode === 3) return "cloudy";
  if ([45, 48].includes(weatherCode)) return "foggy";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) {
    return "rainy";
  }
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return "snowy";
  if ([95, 96, 99].includes(weatherCode)) return "stormy";
  return "cloudy";
}

const LIGHT_ATMOSPHERE_GRADIENTS = {
  sunny: ["#FFF0BF", "#DCEEFF"],
  cloudy: ["#E2E8F2", "#F2F4F8"],
  rainy: ["#D7E8F7", "#EDF3F8"],
  stormy: ["#DDD8EE", "#F0EFF6"],
  snowy: ["#EAF4FF", "#F6FAFF"],
  foggy: ["#E6EAEE", "#F4F6F8"],
};

const STARS = [
  { top: 70, right: 70, size: 2, opacity: 0.9 },
  { top: 110, right: 140, size: 1.5, opacity: 0.7 },
  { top: 95, left: 60, size: 2.5, opacity: 0.8 },
  { top: 150, left: 110, size: 1.5, opacity: 0.6 },
  { top: 180, right: 40, size: 2, opacity: 0.75 },
  { top: 55, left: 150, size: 1.5, opacity: 0.65 },
  { top: 210, left: 45, size: 2, opacity: 0.55 },
  { top: 130, right: 200, size: 1.5, opacity: 0.5 },
  { top: 38, left: 240, size: 1.5, opacity: 0.55 },
];

export default function AmbientBackground({
  theme,
  weatherCode = null,
  dynamicAtmosphere = true,
  isNight = false,
  scrollY,
}) {
  const isDark = theme?.mode !== "light";
  const c = theme?.colors || {};
  const bgColor = c.background || "#0A0F18";
  const nightCutoutColor = isDark ? "#122628" : "#DCE4F3";

  const atmosphereKey = useMemo(() => {
    if (!dynamicAtmosphere) return null;
    if (isNight) return "night";
    if (weatherCode === null || weatherCode === undefined) return null;
    return resolveAtmosphereKey(weatherCode);
  }, [dynamicAtmosphere, weatherCode, isNight]);

  const atmosphere = useMemo(() => {
    if (!atmosphereKey) return null;
    return getWeatherAtmosphere(atmosphereKey);
  }, [atmosphereKey]);

  const gradientColors = useMemo(() => {
    if (isDark) {
      if (isNight) return ["#163A3D", nightCutoutColor, bgColor];
      if (atmosphere) return [atmosphere.start, atmosphere.end, bgColor];
      return [c.gradientStart || "#18302D", "#101A1A", bgColor];
    }

    const endColor = c.gradientEnd || "#F6F5FC";
    if (isNight) return ["#D7DFF2", "#EDF1F8", endColor];
    if (atmosphereKey && LIGHT_ATMOSPHERE_GRADIENTS[atmosphereKey]) {
      return [...LIGHT_ATMOSPHERE_GRADIENTS[atmosphereKey], endColor];
    }
    const startColor = c.gradientStart || "#E6E2FF";
    return [startColor, endColor, endColor];
  }, [
    isDark,
    isNight,
    nightCutoutColor,
    atmosphere,
    atmosphereKey,
    bgColor,
    c.gradientStart,
    c.gradientEnd,
  ]);

  const veilColors = useMemo(() => {
    if (isDark) {
      if (isNight) {
        return [
          "rgba(120,220,200,0.07)",
          "rgba(5,12,12,0.0)",
          "rgba(170,220,210,0.04)",
        ];
      }
      return [
        "rgba(255,220,140,0.07)",
        "rgba(10,18,18,0.0)",
        "rgba(120,210,190,0.05)",
      ];
    }
    if (isNight) {
      return [
        "rgba(120,140,190,0.10)",
        "rgba(255,255,255,0.0)",
        "rgba(160,180,220,0.08)",
      ];
    }
    return [
      "rgba(255,210,120,0.12)",
      "rgba(255,255,255,0.0)",
      "rgba(120,170,255,0.08)",
    ];
  }, [isDark, isNight]);

  const celestialOpacity = scrollY
    ? scrollY.interpolate({
        inputRange: [0, 80, 160],
        outputRange: [1, 0.35, 0],
        extrapolate: "clamp",
      })
    : 1;

  const celestialTranslateY = scrollY
    ? scrollY.interpolate({
        inputRange: [0, 160],
        outputRange: [0, -40],
        extrapolate: "clamp",
      })
    : 0;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={gradientColors}
        locations={[0, 0.42, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: celestialOpacity,
            transform: [{ translateY: celestialTranslateY }],
          },
        ]}
      >
        {isNight ? (
          <>
            <View style={styles.moonGlow} />
            {STARS.map((s, i) => (
              <View
                key={`star-${i}`}
                style={{
                  position: "absolute",
                  top: s.top,
                  left: s.left,
                  right: s.right,
                  width: s.size,
                  height: s.size,
                  borderRadius: s.size / 2,
                  backgroundColor: "#FFFFFF",
                  opacity: s.opacity,
                }}
              />
            ))}
            <View style={styles.moonWrap}>
              <View style={styles.moon} />
              <View
                style={[
                  styles.moonShadow,
                  { backgroundColor: nightCutoutColor },
                ]}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.sunGlowOuter} />
            <View style={styles.sunGlowInner} />
            <View style={styles.sunCore} />
          </>
        )}
      </Animated.View>

      <LinearGradient
        colors={veilColors}
        locations={[0, 0.55, 1]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  moonWrap: {
    position: "absolute",
    top: 58,
    right: 34,
    width: 54,
    height: 54,
  },
  moon: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#F4F1D8",
    opacity: 0.96,
  },
  moonShadow: {
    position: "absolute",
    top: -4,
    left: 14,
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  moonGlow: {
    position: "absolute",
    top: 20,
    right: 0,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(170, 230, 215, 0.10)",
  },
  sunGlowOuter: {
    position: "absolute",
    top: 20,
    right: 10,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(255, 210, 120, 0.10)",
  },
  sunGlowInner: {
    position: "absolute",
    top: 48,
    right: 38,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255, 220, 140, 0.16)",
  },
  sunCore: {
    position: "absolute",
    top: 68,
    right: 58,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFD978",
    opacity: 0.95,
  },
});
