import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DARK_THEME, RADIUS, SPACING } from "../utils/theme";

function formatValue(value, unit = "", decimals = 0) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return "--";
  }
  const formatted = Number(value).toFixed(decimals);
  return unit ? `${formatted} ${unit}` : formatted;
}

function convertWindSpeed(value, dataUnit, targetWindUnit) {
  if (!Number.isFinite(Number(value))) return null;
  const n = Number(value);
  const kmh = dataUnit === "imperial" ? n * 1.609344 : n;
  if (targetWindUnit === "ms") return kmh / 3.6;
  if (targetWindUnit === "mph") return kmh / 1.609344;
  return kmh;
}

function windUnitLabel(targetWindUnit) {
  if (targetWindUnit === "ms") return "m/sn";
  if (targetWindUnit === "mph") return "mph";
  return "km/sa";
}

function parseTimeToMinutes(value) {
  if (typeof value !== "string") return null;
  const m = value.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function WeatherDetailsGrid({
  details = {},
  unit = "metric",
  windUnit,
  theme = DARK_THEME,
  accentColor,
}) {
  const safeTheme = theme?.colors ? theme : DARK_THEME;
  const colors = safeTheme.colors;
  const accent = accentColor || colors.primary;
  const isDark = safeTheme.mode !== "light";

  const resolvedWindUnit = windUnit || (unit === "imperial" ? "mph" : "kmh");
  const windValue = convertWindSpeed(details.windSpeed, unit, resolvedWindUnit);
  const windDecimals = resolvedWindUnit === "ms" ? 1 : 0;

  const sunriseMin = parseTimeToMinutes(details.sunrise);
  const sunsetMin = parseTimeToMinutes(details.sunset);
  const daylight =
    sunriseMin !== null && sunsetMin !== null && sunsetMin > sunriseMin
      ? `${Math.floor((sunsetMin - sunriseMin) / 60)} sa ${((sunsetMin - sunriseMin) % 60)} dk`
      : null;

  const cardBg = isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.72)";
  const cardBorder = isDark ? "rgba(255,255,255,0.10)" : "rgba(26,23,64,0.10)";

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>BUGÜNÜN ÖZETİ</Text>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Detaylar</Text>
      </View>

      <View style={styles.topGrid}>
        <MetricCard
          icon="water-outline"
          label="Nem"
          value={formatValue(details.humidity, "%")}
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
        />
        <MetricCard
          icon="speedometer-outline"
          label="Rüzgar"
          value={formatValue(windValue, windUnitLabel(resolvedWindUnit), windDecimals)}
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
        />
        <MetricCard
          icon="sunny-outline"
          label="UV İndeksi"
          value={formatValue(details.uvIndex)}
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
        />
      </View>

      <View style={[styles.sunCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
        <View style={styles.sunHeader}>
          <View style={[styles.sunIconWrap, { backgroundColor: `${accent}18` }]}>
            <Ionicons name="partly-sunny-outline" size={20} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sunTitle, { color: colors.textPrimary }]}>Gün doğuşu ve batışı</Text>
            {daylight ? (
              <Text style={[styles.sunSubtitle, { color: colors.textSecondary }]}>Gündüz süresi: {daylight}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.sunRow}>
          <View style={styles.sunItem}>
            <Ionicons name="sunny-outline" size={18} color={accent} />
            <Text style={[styles.sunLabel, { color: colors.textSecondary }]}>Gün doğuşu</Text>
            <Text style={[styles.sunValue, { color: colors.textPrimary }]}>{details.sunrise || "--"}</Text>
          </View>

          <View style={[styles.sunDivider, { backgroundColor: cardBorder }]} />

          <View style={styles.sunItem}>
            <Ionicons name="moon-outline" size={18} color={accent} />
            <Text style={[styles.sunLabel, { color: colors.textSecondary }]}>Gün batımı</Text>
            <Text style={[styles.sunValue, { color: colors.textPrimary }]}>{details.sunset || "--"}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function MetricCard({ icon, label, value, colors, accent, cardBg, cardBorder }) {
  return (
    <View style={[styles.metricCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      <View style={[styles.iconWrap, { backgroundColor: `${accent}18` }]}>
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

export default memo(WeatherDetailsGrid);

const styles = StyleSheet.create({
  section: { marginBottom: SPACING.xl },
  headingRow: { marginBottom: SPACING.md },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 2, marginBottom: 5 },
  heading: { fontSize: 23, fontWeight: "700", letterSpacing: -0.7 },
  topGrid: { flexDirection: "row", gap: 10, marginBottom: 10 },
  metricCard: {
    flex: 1,
    minHeight: 118,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  metricLabel: { fontSize: 12, fontWeight: "600", marginBottom: 6 },
  metricValue: { fontSize: 26, fontWeight: "700", letterSpacing: -0.6 },
  sunCard: {
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
  },
  sunHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  sunIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sunTitle: { fontSize: 16, fontWeight: "700" },
  sunSubtitle: { fontSize: 12, marginTop: 3 },
  sunRow: { flexDirection: "row", alignItems: "center" },
  sunItem: { flex: 1, alignItems: "flex-start", gap: 6 },
  sunDivider: { width: 1, height: 56, marginHorizontal: 14 },
  sunLabel: { fontSize: 12, fontWeight: "500" },
  sunValue: { fontSize: 24, fontWeight: "700", letterSpacing: -0.5 },
});
