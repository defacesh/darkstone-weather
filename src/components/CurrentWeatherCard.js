import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { formatTemp } from "../utils/formatters";
import { getWeatherLabel } from "../utils/weatherIcons";
import { THEME, RADIUS, SPACING, GLASS } from "../utils/theme";
import WeatherConditionIcon, { getIconCondition } from "./WeatherConditionIcon";

function formatWindSpeed(value, dataUnit, targetWindUnit) {
  if (!Number.isFinite(Number(value))) return "--";
  const kmh = dataUnit === "imperial" ? Number(value) * 1.609344 : Number(value);
  if (targetWindUnit === "ms") return `${(kmh / 3.6).toFixed(1)} m/sn`;
  if (targetWindUnit === "mph") return `${Math.round(kmh / 1.609344)} mph`;
  return `${Math.round(kmh)} km/sa`;
}

function getCardAtmosphere(weatherCode, isDark, isNight) {
  if (!isDark) {
    return {
      gradient: ["#F7F9FC", "#EBF0F6"],
      topWash: "rgba(232, 195, 116, 0.16)",
      highlight: "#C98A12",
      border: "rgba(26, 23, 64, 0.10)",
      surface: "rgba(255, 255, 255, 0.62)",
      surfaceBorder: "rgba(26, 23, 64, 0.08)",
      textPrimary: "#1A1740",
      textSecondary: "rgba(26, 23, 64, 0.68)",
      rangeBg: "rgba(26, 23, 64, 0.06)",
    };
  }

  if (isNight) {
    return {
      gradient: ["#162E32", "#0C181A"],
      topWash: "rgba(143, 211, 199, 0.12)",
      highlight: "#8FD3C7",
      border: "rgba(210, 240, 235, 0.13)",
      surface: "rgba(255, 255, 255, 0.055)",
      surfaceBorder: "rgba(210, 240, 235, 0.10)",
      textPrimary: "#F3F7F7",
      textSecondary: "rgba(218, 236, 233, 0.72)",
      rangeBg: "rgba(255, 255, 255, 0.075)",
    };
  }

  const isRainOrStorm = [
    51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
  ].includes(weatherCode);
  const isSnow = [71, 73, 75, 77, 85, 86].includes(weatherCode);

  if (isRainOrStorm) {
    return {
      gradient: ["#1C303A", "#101B21"],
      topWash: "rgba(143, 199, 255, 0.12)",
      highlight: "#8FC7FF",
      border: "rgba(205, 228, 245, 0.13)",
      surface: "rgba(255, 255, 255, 0.055)",
      surfaceBorder: "rgba(205, 228, 245, 0.10)",
      textPrimary: "#F3F7FA",
      textSecondary: "rgba(216, 230, 240, 0.72)",
      rangeBg: "rgba(255, 255, 255, 0.075)",
    };
  }

  if (isSnow) {
    return {
      gradient: ["#22323D", "#121C23"],
      topWash: "rgba(184, 225, 255, 0.13)",
      highlight: "#B8E1FF",
      border: "rgba(225, 240, 250, 0.14)",
      surface: "rgba(255, 255, 255, 0.065)",
      surfaceBorder: "rgba(225, 240, 250, 0.11)",
      textPrimary: "#F6FAFC",
      textSecondary: "rgba(226, 238, 246, 0.74)",
      rangeBg: "rgba(255, 255, 255, 0.075)",
    };
  }

  return {
    gradient: ["#223137", "#111A1E"],
    topWash: "rgba(232, 195, 116, 0.12)",
    highlight: "#E8C374",
    border: "rgba(220, 234, 232, 0.13)",
    surface: "rgba(255, 255, 255, 0.055)",
    surfaceBorder: "rgba(220, 234, 232, 0.10)",
    textPrimary: "#F5F7F8",
    textSecondary: "rgba(225, 232, 234, 0.72)",
    rangeBg: "rgba(255, 255, 255, 0.075)",
  };
}

function CurrentWeatherCard({
  current,
  unit = "metric",
  windUnit,
  theme,
  isNight = false,
}) {
  if (!current) return null;
  const isDark = theme?.mode !== "light";

  const temperature = formatTemp(current.temperature, unit);
  const feelsLike = formatTemp(current.feelsLike, unit);

  const resolvedWindUnit = windUnit || (unit === "imperial" ? "mph" : "kmh");
  const windSpeed = formatWindSpeed(current.windSpeed, unit, resolvedWindUnit);

  const humidity = Number.isFinite(current.humidity)
    ? `%${Math.round(current.humidity)}`
    : null;

  const hasRange =
    Number.isFinite(current.tempMax) && Number.isFinite(current.tempMin);

  const condition = getWeatherLabel(current.weatherCode);
  const iconCondition = getIconCondition(current.weatherCode);
  const palette = getCardAtmosphere(current.weatherCode, isDark, isNight);
  const cityName = current.cityName || "Mevcut konum";

  return (
    <View
      style={[styles.card, { borderColor: palette.border }]}
      accessible
      accessibilityLabel={`${cityName}, ${temperature}, ${condition}`}
    >
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <LinearGradient
        colors={[palette.topWash, "transparent"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.58 }}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topBar}>
        <View style={[styles.locationPill, { backgroundColor: palette.rangeBg }]}>
          <Ionicons name="location-sharp" size={13} color={palette.highlight} />
          <Text
            style={[styles.city, { color: palette.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {cityName}
          </Text>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <WeatherConditionIcon condition={iconCondition} size={84} />
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.temperature, { color: palette.textPrimary }]}
          >
            {temperature}
          </Text>
        </View>

        <Text style={[styles.condition, { color: palette.textSecondary }]}>
          {condition}
        </Text>

        {hasRange && (
          <View style={[styles.range, { backgroundColor: palette.rangeBg }]}>
            <View style={styles.rangeItem}>
              <Ionicons name="arrow-up" size={13} color={palette.highlight} />
              <Text style={[styles.rangeText, { color: palette.textPrimary }]}>
                {formatTemp(current.tempMax, unit)}
              </Text>
            </View>
            <View
              style={[
                styles.rangeDivider,
                { backgroundColor: palette.surfaceBorder },
              ]}
            />
            <View style={styles.rangeItem}>
              <Ionicons
                name="arrow-down"
                size={13}
                color={palette.textSecondary}
              />
              <Text style={[styles.rangeText, { color: palette.textPrimary }]}>
                {formatTemp(current.tempMin, unit)}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.metrics}>
        <Metric
          icon="thermometer-outline"
          label="Hissedilen"
          value={feelsLike}
          tint={palette.highlight}
          palette={palette}
        />
        <Metric
          icon="speedometer-outline"
          label="Rüzgâr"
          value={windSpeed}
          tint={palette.highlight}
          palette={palette}
        />
        {humidity && (
          <Metric
            icon="water-outline"
            label="Nem"
            value={humidity}
            tint={palette.highlight}
            palette={palette}
          />
        )}
      </View>
    </View>
  );
}

function Metric({ icon, label, value, tint, palette }) {
  return (
    <View
      style={[
        styles.metric,
        {
          backgroundColor: palette.surface,
          borderColor: palette.surfaceBorder,
        },
      ]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={styles.metricHeader}>
        <Ionicons name={icon} size={14} color={tint} />
        <Text
          numberOfLines={1}
          style={[styles.metricLabel, { color: palette.textSecondary }]}
        >
          {label}
        </Text>
      </View>
      <Text
        style={[styles.metricValue, { color: palette.textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {value}
      </Text>
    </View>
  );
}

export default memo(CurrentWeatherCard);

const { colors } = THEME;

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xxl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topBar: {
    alignItems: "center",
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "92%",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  city: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  hero: {
    alignItems: "center",
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
    width: "100%",
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  temperature: {
    fontSize: 88,
    lineHeight: 96,
    fontWeight: "200",
    letterSpacing: -3.5,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  condition: {
    fontSize: 17,
    fontWeight: "500",
    marginTop: 4,
  },
  range: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  rangeItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rangeText: {
    fontSize: 13.5,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  rangeDivider: {
    width: StyleSheet.hairlineWidth,
    height: 13,
    marginHorizontal: 10,
  },
  metrics: {
    flexDirection: "row",
    gap: SPACING.xs,
  },
  metric: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  metricValue: {
    fontSize: 19,
    fontWeight: "600",
    letterSpacing: -0.3,
    marginTop: 6,
    fontVariant: ["tabular-nums"],
  },
});
