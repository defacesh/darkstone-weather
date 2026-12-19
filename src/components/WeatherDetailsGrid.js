import React, { memo, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import LinearGradient from "./SafeGradient";
import { DARK_THEME, RADIUS, SPACING } from "../utils/theme";

function formatValue(value, unit = "", decimals = 0) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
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

function getHumidityInfo(humidity, isDark) {
  if (!Number.isFinite(Number(humidity))) {
    return { note: "Veri yok", ratio: 0, tone: null };
  }
  const h = Math.max(0, Math.min(100, Number(humidity)));
  if (h < 30) {
    return {
      note: "Kuru hava",
      ratio: h / 100,
      tone: isDark ? "#E8C374" : "#9A5E00",
    };
  }
  if (h <= 60) {
    return {
      note: "Konforlu",
      ratio: h / 100,
      tone: isDark ? "#7DD3C7" : "#186E65",
    };
  }
  if (h <= 75) {
    return {
      note: "Biraz nemli",
      ratio: h / 100,
      tone: isDark ? "#8FC7FF" : "#1E4E7A",
    };
  }
  return {
    note: "Yüksek nem",
    ratio: h / 100,
    tone: isDark ? "#60A5FA" : "#1D4ED8",
  };
}

function getWindInfo(value, dataUnit, targetWindUnit, isDark) {
  const speed = convertWindSpeed(value, dataUnit, targetWindUnit);
  if (speed === null) {
    return { value: null, note: "Veri yok", ratio: 0, tone: null };
  }

  const kmh = dataUnit === "imperial" ? Number(value) * 1.609344 : Number(value);
  const ratio = Math.max(0.08, Math.min(1, kmh / 65));

  if (kmh >= 50) {
    return {
      value: speed,
      note: "Fırtınamsı",
      ratio,
      tone: isDark ? "#FB7185" : "#BE123C",
    };
  }
  if (kmh >= 30) {
    return {
      value: speed,
      note: "Kuvvetli",
      ratio,
      tone: isDark ? "#F59E0B" : "#B45309",
    };
  }
  if (kmh >= 15) {
    return {
      value: speed,
      note: "Orta",
      ratio,
      tone: isDark ? "#7DD3C7" : "#186E65",
    };
  }
  return {
    value: speed,
    note: "Sakin",
    ratio,
    tone: isDark ? "#8FC7FF" : "#1E4E7A",
  };
}

function getUvLevel(uvIndex, isDark) {
  if (!Number.isFinite(Number(uvIndex))) {
    return { label: "Yok", note: "Veri yok", tone: null };
  }
  const v = Number(uvIndex);
  if (v < 3) {
    return {
      label: "Düşük",
      note: "Koruma yok",
      tone: isDark ? "#7DD3C7" : "#186E65",
    };
  }
  if (v < 6) {
    return {
      label: "Orta",
      note: "Gözlük/şapka",
      tone: isDark ? "#E8C374" : "#9A5E00",
    };
  }
  if (v < 8) {
    return {
      label: "Yüksek",
      note: "SPF 30+",
      tone: isDark ? "#F59E0B" : "#B45309",
    };
  }
  if (v < 11) {
    return {
      label: "Çok yüksek",
      note: "Gölge/SPF 50",
      tone: isDark ? "#FB7185" : "#BE123C",
    };
  }
  return {
    label: "Aşırı",
    note: "Dışarı çıkma",
    tone: isDark ? "#EF4444" : "#B91C1C",
  };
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
  const isDark = safeTheme.mode !== "light";
  const accent = accentColor || (isDark ? colors.primary : "#186E65");

  const sunriseColor = isDark ? "#F5C451" : "#A65E09";
  const sunsetColor = isDark ? "#8FC7FF" : "#1E4E7A";

  const resolvedWindUnit = windUnit || (unit === "imperial" ? "mph" : "kmh");
  const windInfo = useMemo(
    () => getWindInfo(details.windSpeed, unit, resolvedWindUnit, isDark),
    [details.windSpeed, unit, resolvedWindUnit, isDark]
  );
  const windDecimals = resolvedWindUnit === "ms" ? 1 : 0;

  const humidityInfo = useMemo(
    () => getHumidityInfo(details.humidity, isDark),
    [details.humidity, isDark]
  );

  const uvInfo = useMemo(
    () => getUvLevel(details.uvIndex, isDark),
    [details.uvIndex, isDark]
  );

  const { daylight, progress } = useMemo(() => {
    const sunriseMin = parseTimeToMinutes(details.sunrise);
    const sunsetMin = parseTimeToMinutes(details.sunset);
    if (sunriseMin === null || sunsetMin === null || sunsetMin <= sunriseMin) {
      return { daylight: null, progress: null };
    }

    const total = sunsetMin - sunriseMin;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const clamped = Math.max(0, Math.min(1, (nowMin - sunriseMin) / total));

    return {
      daylight: `${Math.floor(total / 60)} sa ${total % 60} dk`,
      progress: clamped,
    };
  }, [details.sunrise, details.sunset]);

  const cardBg = colors.surface;
  const cardBorder = colors.border;
  const iconBadgeBg = isDark ? `${accent}26` : `${accent}1C`;
  const trackBg = isDark ? "rgba(255,255,255,0.14)" : "rgba(21,36,35,0.16)";
  const progressPercent = progress !== null ? Math.round(progress * 100) : 0;

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
          BUGÜNÜN ÖZETİ
        </Text>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          Detaylar
        </Text>
      </View>

      <View style={styles.topGrid}>
        <MetricCard
          icon="water-outline"
          label="Nem"
          value={formatValue(details.humidity, "%")}
          note={humidityInfo.note}
          tint={humidityInfo.tone || accent}
          iconBadgeBg={
            humidityInfo.tone
              ? `${humidityInfo.tone}${isDark ? "26" : "1E"}`
              : iconBadgeBg
          }
          barRatio={humidityInfo.ratio}
          trackBg={trackBg}
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
        />
        <MetricCard
          icon="speedometer-outline"
          label="Rüzgar"
          value={formatValue(
            windInfo.value,
            windUnitLabel(resolvedWindUnit),
            windDecimals
          )}
          note={windInfo.note}
          tint={windInfo.tone || accent}
          iconBadgeBg={
            windInfo.tone
              ? `${windInfo.tone}${isDark ? "26" : "1E"}`
              : iconBadgeBg
          }
          barRatio={windInfo.ratio}
          trackBg={trackBg}
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
        />
        <MetricCard
          icon="shield-checkmark-outline"
          label="UV İndeksi"
          value={uvInfo.label}
          note={uvInfo.note}
          tint={uvInfo.tone || accent}
          iconBadgeBg={
            uvInfo.tone
              ? `${uvInfo.tone}${isDark ? "26" : "1E"}`
              : iconBadgeBg
          }
          colors={colors}
          accent={accent}
          cardBg={cardBg}
          cardBorder={cardBorder}
          isTextValue
        />
      </View>

      <View
        style={[
          styles.sunCard,
          { backgroundColor: cardBg, borderColor: cardBorder },
        ]}
      >
        <View style={styles.sunHeader}>
          <View
            style={[styles.sunIconWrap, { backgroundColor: `${sunriseColor}22` }]}
          >
            <Ionicons name="partly-sunny-outline" size={22} color={sunriseColor} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sunTitle, { color: colors.textPrimary }]}>
              Gün doğuşu ve batışı
            </Text>
            {daylight ? (
              <Text
                style={[styles.sunSubtitle, { color: colors.textSecondary }]}
              >
                Gündüz süresi: {daylight}
              </Text>
            ) : null}
          </View>
        </View>

        {progress !== null && (
          <View style={styles.progressWrap}>
            <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
              >
                <LinearGradient
                  colors={[sunriseColor, sunsetColor]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={StyleSheet.absoluteFill}
                />
              </View>
              <View
                style={[
                  styles.progressKnob,
                  {
                    left: `${progressPercent}%`,
                    backgroundColor:
                      progressPercent < 55 ? sunriseColor : sunsetColor,
                    borderColor: cardBg,
                  },
                ]}
              />
            </View>
          </View>
        )}

        <View style={styles.sunRow}>
          <View style={styles.sunItem}>
            <View style={styles.sunMetaRow}>
              <Ionicons name="sunny-outline" size={18} color={sunriseColor} />
              <Text style={[styles.sunLabel, { color: colors.textSecondary }]}>
                Gün doğuşu
              </Text>
            </View>
            <Text style={[styles.sunValue, { color: colors.textPrimary }]}>
              {details.sunrise || "--"}
            </Text>
          </View>

          <View style={[styles.sunDivider, { backgroundColor: cardBorder }]} />

          <View style={styles.sunItem}>
            <View style={styles.sunMetaRow}>
              <Ionicons name="moon-outline" size={18} color={sunsetColor} />
              <Text style={[styles.sunLabel, { color: colors.textSecondary }]}>
                Gün batımı
              </Text>
            </View>
            <Text style={[styles.sunValue, { color: colors.textPrimary }]}>
              {details.sunset || "--"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
  note,
  tint,
  colors,
  accent,
  iconBadgeBg,
  barRatio,
  trackBg,
  cardBg,
  cardBorder,
  isTextValue = false,
}) {
  const iconTint = tint || accent;

  return (
    <View
      style={[
        styles.metricCard,
        { backgroundColor: cardBg, borderColor: cardBorder },
      ]}
    >
      <View>
        <View style={[styles.iconWrap, { backgroundColor: iconBadgeBg }]}>
          <Ionicons name={icon} size={20} color={iconTint} />
        </View>
        <Text
          style={[styles.metricLabel, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>

      <View style={styles.metricBottom}>
        <Text
          style={[
            styles.metricValue,
            isTextValue && styles.metricTextValue,
            { color: colors.textPrimary },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {value}
        </Text>

        {typeof barRatio === "number" ? (
          <View style={[styles.miniTrack, { backgroundColor: trackBg }]}>
            <View
              style={[
                styles.miniFill,
                {
                  width: `${Math.round(barRatio * 100)}%`,
                  backgroundColor: iconTint,
                },
              ]}
            />
          </View>
        ) : null}

        <Text
          style={[styles.metricNote, { color: colors.textSecondary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.86}
        >
          {note || " "}
        </Text>
      </View>
    </View>
  );
}

export default memo(WeatherDetailsGrid);

const styles = StyleSheet.create({
  section: { marginBottom: SPACING.xl },
  headingRow: { marginBottom: SPACING.md },
  eyebrow: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  heading: { fontSize: 25, fontWeight: "700", letterSpacing: -0.6 },
  topGrid: { flexDirection: "row", gap: 10, marginBottom: 12 },
  metricCard: {
    flex: 1,
    minHeight: 146,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "space-between",
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  metricLabel: { fontSize: 13.5, fontWeight: "600" },
  metricBottom: { marginTop: 10, gap: 6 },
  metricValue: {
    fontSize: 22.5,
    lineHeight: 27,
    fontWeight: "700",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  metricTextValue: {
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.25,
  },
  miniTrack: {
    height: 4.5,
    borderRadius: RADIUS.full,
    overflow: "hidden",
  },
  miniFill: {
    height: "100%",
    borderRadius: RADIUS.full,
  },
  metricNote: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
  },
  sunCard: {
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sunHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  sunIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sunTitle: { fontSize: 17.5, fontWeight: "700" },
  sunSubtitle: { fontSize: 14, marginTop: 3, fontWeight: "500" },
  progressWrap: {
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  progressTrack: {
    height: 6,
    borderRadius: RADIUS.full,
    position: "relative",
    justifyContent: "center",
  },
  progressFill: {
    height: "100%",
    borderRadius: RADIUS.full,
    overflow: "hidden",
  },
  progressKnob: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: RADIUS.full,
    marginLeft: -7,
    borderWidth: 2,
  },
  sunRow: { flexDirection: "row", alignItems: "center" },
  sunItem: { flex: 1, alignItems: "flex-start", gap: 6 },
  sunMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sunDivider: {
    width: StyleSheet.hairlineWidth,
    height: 56,
    marginHorizontal: 14,
  },
  sunLabel: { fontSize: 14, fontWeight: "600" },
  sunValue: {
    fontSize: 24.5,
    fontWeight: "700",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
});