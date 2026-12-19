import React, {
  memo,
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Animated,
  Easing,
  Pressable,
} from "react-native";

import LinearGradient from "./SafeGradient";
import { Ionicons } from "@expo/vector-icons";

import {
  formatTemp,
  isToday,
  isTomorrow,
} from "../utils/formatters";

import { getWeatherLabel } from "../utils/weatherIcons";
import {
  THEME,
  RADIUS,
  SPACING,
  TEMPERATURE_GRADIENT,
} from "../utils/theme";
import WeatherConditionIcon, {
  getIconCondition,
} from "./WeatherConditionIcon";

const TRACK_HEIGHT = 6;

// --------------------------------------------------
// GÜN ADI
// --------------------------------------------------

function parseDateParts(isoString) {
  if (!isoString || typeof isoString !== "string") return null;
  const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  }
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDayLabel(dateStr) {
  if (isToday(dateStr)) return "Bugün";
  if (isTomorrow(dateStr)) return "Yarın";
  const d = parseDateParts(dateStr);
  if (!d) return "--";
  return d.toLocaleDateString("tr-TR", { weekday: "long" });
}

function getDateLabel(dateStr) {
  const d = parseDateParts(dateStr);
  if (!d) return "";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

// --------------------------------------------------
// SICAKLIK ARALIĞI
// Gradyan tüm haftanın aralığına yayılır; her günün çubuğu
// bu şeridin ilgili kesitini gösterir (soğuk mavi → sıcak mercan).
// --------------------------------------------------

function TemperatureRange({ minTemp, maxTemp, globalMin, globalMax }) {
  const [trackWidth, setTrackWidth] = useState(0);

  const range = Math.max(globalMax - globalMin, 1);

  const left = Math.max(
    0,
    Math.min(100, ((minTemp - globalMin) / range) * 100)
  );

  const right = Math.max(
    left,
    Math.min(100, ((maxTemp - globalMin) / range) * 100)
  );

  const fillLeft = (left / 100) * trackWidth;
  const fillWidth = Math.max(
    Math.min(((right - left) / 100) * trackWidth, trackWidth - fillLeft),
    TRACK_HEIGHT
  );

  return (
    <View
      style={styles.rangeTrack}
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
    >
      {trackWidth > 0 && (
        <View
          style={[
            styles.rangeFill,
            { left: fillLeft, width: fillWidth },
          ]}
        >
          <LinearGradient
            colors={TEMPERATURE_GRADIENT}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: -fillLeft,
              width: trackWidth,
            }}
          />
        </View>
      )}
    </View>
  );
}

// --------------------------------------------------
// GÜNLÜK TAHMİN SATIRI
// --------------------------------------------------

function DailyRow({
  item,
  index,
  unit,
  globalMin,
  globalMax,
  colors,
  isDark,
  isNight = false,
}) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 45, 300),
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [opacity, index]);

  const validTemps =
    Number.isFinite(item.minTemp) && Number.isFinite(item.maxTemp);

  const dayLabel = getDayLabel(item.date);
  const dateLabel = getDateLabel(item.date);
  const condition = getWeatherLabel(item.weatherCode);

  const rainChance = Number.isFinite(item.precipitationProbability)
    ? Math.round(item.precipitationProbability)
    : null;

  const showRain = rainChance !== null && rainChance >= 20;
  const minText = validTemps ? formatTemp(item.minTemp, unit) : "--";
  const maxText = validTemps ? formatTemp(item.maxTemp, unit) : "--";
  const uvText = Number.isFinite(item.uvIndex) ? String(Math.round(item.uvIndex)) : "--";
  const sunrise = item.sunrise || "--";
  const sunset = item.sunset || "--";
  const rainText = rainChance !== null ? `%${rainChance}` : "--";

  const parseMinutes = (v) => {
    if (typeof v !== "string") return null;
    const m = v.match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const sr = parseMinutes(item.sunrise);
  const ss = parseMinutes(item.sunset);
  const daylight = sr !== null && ss !== null && ss > sr
    ? `${Math.floor((ss - sr) / 60)} sa ${(ss - sr) % 60} dk`
    : "--";

  const detailBg = isDark ? "rgba(210, 240, 235, 0.05)" : "rgba(26,23,64,0.04)";
  const detailBorder = isDark ? "rgba(210, 240, 235, 0.10)" : "rgba(26,23,64,0.08)";
  const tp = colors?.textPrimary || (isDark ? "#F3F6FB" : "#1A1740");
  const ts = colors?.textSecondary || (isDark ? "#B7C2D6" : "#5E587A");

  return (
    <Animated.View style={{ opacity }}>
      <Pressable
        onPress={() => setExpanded((v) => !v)}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
        accessibilityRole="button"
        accessibilityLabel={`${dayLabel} ${dateLabel}, ${condition}, en düşük ${minText}, en yüksek ${maxText}. Detayları ${expanded ? "gizle" : "göster"}.`}
        accessibilityState={{ expanded }}
      >
        <View style={styles.dayColumn}>
          <Text style={[styles.day, { color: tp }, index === 0 && styles.dayToday]} numberOfLines={1}>
            {dayLabel}
          </Text>
          {!!dateLabel && (
            <Text numberOfLines={1} style={[styles.dateText, { color: ts }]}>
              {dateLabel}
            </Text>
          )}
        </View>

        <View style={styles.weatherColumn}>
          <WeatherConditionIcon
            condition={getIconCondition(
              item.weatherCode,
              isNight && isToday(item.date)
            )}
            size={34}
            animated={false}
          />

          {/* Yağış ihtimali yalnızca anlamlı olduğunda görünür */}
          {showRain && (
            <View style={styles.rainBadge}>
              <Ionicons name="water" size={9} color={RAIN_COLOR} />
              <Text style={styles.rainText}>{rainChance}%</Text>
            </View>
          )}
        </View>

        <View style={styles.temperatureColumn}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.minTemp, { color: ts }]}
          >
            {minText}
          </Text>

          {validTemps ? (
            <TemperatureRange
              minTemp={item.minTemp}
              maxTemp={item.maxTemp}
              globalMin={globalMin}
              globalMax={globalMax}
            />
          ) : (
            <View style={styles.emptyRange} />
          )}

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.maxTemp, { color: tp }]}
          >
            {maxText}
          </Text>
        </View>

        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={ts}
          style={styles.chevron}
        />
      </Pressable>

      {expanded && (
        <View style={[styles.detailPanel, { backgroundColor: detailBg, borderColor: detailBorder }]}>
          <Text style={[styles.detailCondition, { color: tp }]}>{condition}</Text>
          <View style={styles.detailGrid}>
            <DetailChip icon="rainy-outline" label="Yağış" value={rainText} colors={colors} />
            <DetailChip icon="sunny-outline" label="UV indeksi" value={uvText} colors={colors} />
            <DetailChip icon="sunny-outline" label="Gün doğuşu" value={sunrise} colors={colors} />
            <DetailChip icon="moon-outline" label="Gün batımı" value={sunset} colors={colors} />
            <DetailChip icon="time-outline" label="Gündüz süresi" value={daylight} colors={colors} />
          </View>
        </View>
      )}
    </Animated.View>
  );
}

function DetailChip({ icon, label, value, colors }) {
  const isDark = (colors?.textPrimary || "#F3F6FB").toLowerCase() !== "#1a1740";
  const tp = colors?.textPrimary || (isDark ? "#F3F6FB" : "#1A1740");
  const ts = colors?.textSecondary || (isDark ? "#B7C2D6" : "#5E587A");
  return (
    <View style={styles.detailChip}>
      <Ionicons name={icon} size={14} color={ts} />
      <Text style={[styles.detailLabel, { color: ts }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: tp }]}>{value}</Text>
    </View>
  );
}

// --------------------------------------------------
// ANA BİLEŞEN
// --------------------------------------------------

function DailyForecastList({ items = [], unit = "metric", theme, isNight = false }) {
  const activeTheme = theme?.colors ? theme : THEME;
  const colors = activeTheme.colors;
  const isDark = activeTheme.mode !== "light";
  const cardBg = isDark ? "rgba(15, 29, 32, 0.68)" : "rgba(255,255,255,0.74)";
  const cardBorder = isDark ? "rgba(210, 240, 235, 0.12)" : "rgba(26,23,64,0.10)";
  const divider = isDark ? "rgba(210, 240, 235, 0.10)" : "rgba(26,23,64,0.08)";

  const validItems = items.filter(
    (item) => item && typeof item.date === "string"
  );

  if (!validItems.length) return null;

  const allTemps = validItems
    .flatMap((item) => [item.minTemp, item.maxTemp])
    .filter(Number.isFinite);

  const globalMin = allTemps.length > 0 ? Math.min(...allTemps) : 0;
  const globalMax = allTemps.length > 0 ? Math.max(...allTemps) : 1;

  return (
    <View style={styles.section}>
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
        <View style={styles.headingRow}>
          <Ionicons
            name="calendar-outline"
            size={15}
            color={colors.textSecondary}
          />
          <Text style={[styles.heading, { color: colors.textSecondary }]}>
            {validItems.length} günlük tahmin
          </Text>
        </View>

        <View style={[styles.headingDivider, { backgroundColor: divider }]} />

        <FlatList
          data={validItems}
          scrollEnabled={false}
          keyExtractor={(item, index) => item.date || String(index)}
          renderItem={({ item, index }) => (
            <DailyRow
              item={item}
              index={index}
              unit={unit}
              globalMin={globalMin}
              globalMax={globalMax}
              colors={colors}
              isDark={isDark}
              isNight={isNight}
            />
          )}
          ItemSeparatorComponent={() => <Separator color={divider} />}
        />
      </View>
    </View>
  );
}

function Separator({ color }) {
  return <View style={[styles.separator, color ? { backgroundColor: color } : null]} />;
}

export default memo(DailyForecastList);

// --------------------------------------------------
// STİLLER
// --------------------------------------------------


const RAIN_COLOR = "#8FC7FF";

const styles = StyleSheet.create({
  section: {
    marginBottom: SPACING.lg,
  },

  card: {
    borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxs,
    borderWidth: StyleSheet.hairlineWidth,
  },

  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: SPACING.xs,
  },

  heading: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.1,
  },

  headingDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(127,127,150,0.16)",
  },

  row: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },

  dayColumn: {
    width: 88,
  },

  day: {
    fontSize: 17,
    fontWeight: "500",
    letterSpacing: -0.2,
  },

  dayToday: {
    fontWeight: "700",
  },

  dateText: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: "500",
  },

  chevron: {
    marginLeft: 6,
  },

  detailPanel: {
    marginTop: -4,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },

  detailCondition: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 10,
  },

  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  detailChip: {
    minWidth: "45%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  detailLabel: {
    fontSize: 12,
  },

  detailValue: {
    fontSize: 13,
    fontWeight: "600",
    marginLeft: "auto",
  },

  condition: {
    fontSize: 12,
    marginTop: 2,
  },

  weatherColumn: {
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  rainBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
    marginTop: 2,
  },

  rainText: {
    color: RAIN_COLOR,
    fontSize: 10,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  temperatureColumn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    justifyContent: "flex-end",
  },

  minTemp: {
    width: 46,
    textAlign: "right",
    fontSize: 16,
    lineHeight: 20,
    includeFontPadding: false,
    textAlignVertical: "center",
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },

  maxTemp: {
    width: 46,
    textAlign: "left",
    fontSize: 16,
    lineHeight: 20,
    includeFontPadding: false,
    textAlignVertical: "center",
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  rangeTrack: {
    flex: 1,
    height: TRACK_HEIGHT,
    maxWidth: 96,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: "rgba(127,127,150,0.18)",
    overflow: "hidden",
  },

  rangeFill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: TRACK_HEIGHT / 2,
    overflow: "hidden",
  },

  emptyRange: {
    flex: 1,
    height: TRACK_HEIGHT,
    maxWidth: 96,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: "rgba(127,127,150,0.18)",
    opacity: 0.35,
  },

  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(127,127,150,0.16)",
  },
});
