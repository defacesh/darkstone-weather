import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import LinearGradient from "./SafeGradient";
import { Ionicons } from "@expo/vector-icons";

import { formatTemp } from "../utils/formatters";
import { getWeatherLabel } from "../utils/weatherIcons";
import { THEME, RADIUS, SPACING } from "../utils/theme";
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
      gradient: ["#FFFFFF", "#EDF2F7"],
      topWash: "rgba(232, 195, 116, 0.14)",
      highlight: "#B47A0E",
      border: "rgba(26, 23, 64, 0.10)",
      surface: "rgba(26, 23, 64, 0.04)",
      surfaceBorder: "rgba(26, 23, 64, 0.08)",
      textPrimary: "#15192B",
      textSecondary: "rgba(21, 25, 43, 0.68)",
      rangeBg: "rgba(21, 25, 43, 0.06)",
    };
  }

  if (isNight) {
    return {
      gradient: ["#162E32", "#0B1618"],
      topWash: "rgba(143, 211, 199, 0.13)",
      highlight: "#8FD3C7",
      border: "rgba(210, 240, 235, 0.14)",
      surface: "rgba(255, 255, 255, 0.06)",
      surfaceBorder: "rgba(210, 240, 235, 0.11)",
      textPrimary: "#F4F8F7",
      textSecondary: "rgba(218, 236, 233, 0.78)",
      rangeBg: "rgba(255, 255, 255, 0.08)",
    };
  }

  const isRainOrStorm = [
    51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
  ].includes(weatherCode);
  const isSnow = [71, 73, 75, 77, 85, 86].includes(weatherCode);

  if (isRainOrStorm) {
    return {
      gradient: ["#1B2F3A", "#0E181F"],
      topWash: "rgba(143, 199, 255, 0.13)",
      highlight: "#8FC7FF",
      border: "rgba(205, 228, 245, 0.14)",
      surface: "rgba(255, 255, 255, 0.06)",
      surfaceBorder: "rgba(205, 228, 245, 0.11)",
      textPrimary: "#F4F8FB",
      textSecondary: "rgba(216, 230, 240, 0.78)",
      rangeBg: "rgba(255, 255, 255, 0.08)",
    };
  }

  if (isSnow) {
    return {
      gradient: ["#21323E", "#101A22"],
      topWash: "rgba(184, 225, 255, 0.14)",
      highlight: "#B8E1FF",
      border: "rgba(225, 240, 250, 0.15)",
      surface: "rgba(255, 255, 255, 0.07)",
      surfaceBorder: "rgba(225, 240, 250, 0.12)",
      textPrimary: "#F7FAFC",
      textSecondary: "rgba(226, 238, 246, 0.80)",
      rangeBg: "rgba(255, 255, 255, 0.08)",
    };
  }

  return {
    gradient: ["#203037", "#0F181C"],
    topWash: "rgba(232, 195, 116, 0.13)",
    highlight: "#E8C374",
    border: "rgba(220, 234, 232, 0.14)",
    surface: "rgba(255, 255, 255, 0.06)",
    surfaceBorder: "rgba(220, 234, 232, 0.11)",
    textPrimary: "#F5F7F8",
    textSecondary: "rgba(225, 232, 234, 0.78)",
    rangeBg: "rgba(255, 255, 255, 0.08)",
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
  const iconCondition = getIconCondition(current.weatherCode, isNight);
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
        end={{ x: 0.5, y: 0.55 }}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topBar}>
        <View style={[styles.locationPill, { backgroundColor: palette.rangeBg }]}>
          <Ionicons name="location-sharp" size={14} color={palette.highlight} />
          <Text
            style={[styles.city, { color: palette.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {cityName}
          </Text>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <View style={styles.iconBox}>
            <WeatherConditionIcon condition={iconCondition} size={76} />
          </View>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.temperature, { color: palette.textPrimary }]}
          >
            {temperature}
          </Text>
        </View>

        <Text
          numberOfLines={1}
          style={[styles.condition, { color: palette.textSecondary }]}
        >
          {condition}
        </Text>

        {hasRange && (
          <View style={[styles.range, { backgroundColor: palette.rangeBg }]}>
            <View style={styles.rangeItem}>
              <Ionicons name="arrow-up" size={14} color={palette.highlight} />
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
                size={14}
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
        minimumFontScale={0.78}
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
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md + 4,
    marginBottom: SPACING.lg,
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topBar: {
    alignItems: "center",
    justifyContent: "center",
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "94%",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  city: {
    flexShrink: 1,
    fontSize: 15.5,
    fontWeight: "600",
    letterSpacing: -0.2,
    textAlign: "center",
    includeFontPadding: false,
  },
  hero: {
    alignItems: "center",
    marginTop: SPACING.md + 4,
    marginBottom: SPACING.lg,
    width: "100%",
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  iconBox: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
  },
  temperature: {
    fontSize: 78,
    lineHeight: 84,
    fontWeight: "700",
    letterSpacing: -2.8,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  condition: {
    fontSize: 17.5,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 6,
    letterSpacing: -0.2,
  },
  range: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.sm + 2,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  rangeItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 48,
    gap: 4,
  },
  rangeText: {
    fontSize: 14.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  rangeDivider: {
    width: StyleSheet.hairlineWidth,
    height: 14,
    marginHorizontal: 12,
  },
  metrics: {
    flexDirection: "row",
    gap: 8,
  },
  metric: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  metricLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
  },
  metricValue: {
    fontSize: 17.5,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
    marginTop: 5,
    fontVariant: ["tabular-nums"],
  },
});