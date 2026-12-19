import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View, Text, FlatList, StyleSheet, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { formatHour, formatTemp } from "../utils/formatters";
import { getWeatherLabel } from "../utils/weatherIcons";
import { THEME, RADIUS, SPACING, GLASS } from "../utils/theme";
import WeatherConditionIcon, { getIconCondition } from "./WeatherConditionIcon";

const RAIN_COLOR = "#8FC7FF";
const ITEM_WIDTH = 66;
const ITEM_GAP = 4;
const LIST_PADDING_HORIZONTAL = SPACING.sm;

function parseForecastTime(value) {
  if (typeof value !== "string") return null;

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  ).getTime();
}

function getHourLabel(time, isActive) {
  return isActive ? "Şimdi" : formatHour(time);
}

function parseHHMM(value) {
  if (typeof value !== "string") return null;
  const m = value.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function isNightTime(time, sunrise, sunset) {
  if (typeof time !== "string") return false;
  const hm = time.match(/T(\d{2}):(\d{2})/);
  if (!hm) return false;
  const minutes = Number(hm[1]) * 60 + Number(hm[2]);
  const sunriseMin = parseHHMM(sunrise);
  const sunsetMin = parseHHMM(sunset);
  if (sunriseMin !== null && sunsetMin !== null) {
    return minutes < sunriseMin || minutes >= sunsetMin;
  }
  return minutes < 360 || minutes >= 1080;
}

const HourlyItem = memo(function HourlyItem({
  item,
  index,
  unit,
  isActive,
  colors,
  isDark,
  isLast,
  night = false,
}) {
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: 280,
      delay: Math.min(index * 30, 300),
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    });

    animation.start();
    return () => animation.stop();
  }, [opacity, index]);

  const temperature = Number.isFinite(item.temperature)
    ? formatTemp(item.temperature, unit)
    : "--";

  const condition = getWeatherLabel(item.weatherCode);
  const label = getHourLabel(item.time, isActive);

  const rainChance = Number.isFinite(item.precipitationProbability)
    ? Math.round(item.precipitationProbability)
    : null;

  const showRain = rainChance !== null && rainChance >= 20;

  const activeBg = isDark
    ? "rgba(143, 211, 199, 0.16)"
    : "rgba(47, 143, 132, 0.11)";
  const activeBorder = isDark
    ? "rgba(143, 211, 199, 0.36)"
    : "rgba(47, 143, 132, 0.28)";
  const activeText = isDark ? "#A9E5DA" : "#226F67";
  const tp = colors?.textPrimary || (isDark ? "#F3F6FB" : "#1A1740");

  return (
    <Animated.View style={{ opacity, marginRight: isLast ? 0 : ITEM_GAP }}>
      <View
        style={[
          styles.item,
          isActive && { backgroundColor: activeBg, borderColor: activeBorder },
        ]}
        accessible
        accessibilityLabel={`${label}, ${temperature}, ${condition}${
          showRain ? `, yağış ihtimali yüzde ${rainChance}` : ""
        }`}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.time,
            { color: isActive ? activeText : tp, opacity: isActive ? 1 : 0.82 },
            isActive && styles.activeText,
          ]}
        >
          {label}
        </Text>

        <View style={styles.iconContainer}>
          <WeatherConditionIcon
            condition={getIconCondition(item.weatherCode, night)}
            size={34}
            animated={false}
          />
        </View>

        <View style={styles.rainSlot}>
          {showRain && (
            <>
              <Ionicons name="water" size={11} color={RAIN_COLOR} />
              <Text style={styles.rainText}>{rainChance}%</Text>
            </>
          )}
        </View>

        <Text
          numberOfLines={1}
          style={[
            styles.temp,
            { color: isActive ? activeText : tp },
            isActive && styles.activeTemp,
          ]}
        >
          {temperature}
        </Text>
      </View>
    </Animated.View>
  );
});

function HourlyForecastList({
  items = [],
  unit = "metric",
  theme,
  sunrise,
  sunset,
}) {
  const activeTheme = theme?.colors ? theme : THEME;
  const colors = activeTheme.colors;
  const isDark = activeTheme.mode !== "light";

  const tp = colors?.textPrimary || (isDark ? "#F3F6FB" : "#1A1740");
  const cardBg = isDark ? "rgba(15, 29, 32, 0.72)" : "rgba(255, 255, 255, 0.78)";
  const cardBorder = isDark
    ? "rgba(210, 240, 235, 0.12)"
    : "rgba(26, 23, 64, 0.10)";
  const divider = isDark
    ? "rgba(210, 240, 235, 0.10)"
    : "rgba(26, 23, 64, 0.08)";

  const listRef = useRef(null);
  const lastScrolledKeyRef = useRef(null);
  const [referenceNow] = useState(() => Date.now());

  const validItems = useMemo(
    () =>
      Array.isArray(items)
        ? items.filter((item) => item && typeof item.time === "string")
        : [],
    [items]
  );

  const activeIndex = useMemo(() => {
    if (!validItems.length) return -1;

    let closestIndex = -1;
    let smallestDifference = Infinity;

    validItems.forEach((item, index) => {
      const timestamp = parseForecastTime(item.time);
      if (timestamp == null) return;

      const difference = timestamp - referenceNow;
      if (difference < -30 * 60 * 1000) return;

      const absDiff = Math.abs(difference);
      if (absDiff < smallestDifference) {
        smallestDifference = absDiff;
        closestIndex = index;
      }
    });

    return closestIndex;
  }, [validItems, referenceNow]);

  const scrollKey = useMemo(() => {
    if (activeIndex < 0 || !validItems.length) return null;
    return `${validItems[0]?.time}-${activeIndex}`;
  }, [validItems, activeIndex]);

  const getItemLayout = useCallback(
    (_, index) => ({
      length: ITEM_WIDTH + ITEM_GAP,
      offset:
        LIST_PADDING_HORIZONTAL +
        index * (ITEM_WIDTH + ITEM_GAP) -
        (index > 0 ? ITEM_GAP / 2 : 0),
      index,
    }),
    []
  );

  const scrollToActive = useCallback(() => {
    if (activeIndex <= 0 || !listRef.current) return;
    if (lastScrolledKeyRef.current === scrollKey) return;

    lastScrolledKeyRef.current = scrollKey;
    const offset = Math.max(0, activeIndex * (ITEM_WIDTH + ITEM_GAP));
    listRef.current.scrollToOffset({ offset, animated: false });
  }, [activeIndex, scrollKey]);

  useEffect(() => {
    if (activeIndex < 0) return;
    const timer = setTimeout(scrollToActive, 60);
    return () => clearTimeout(timer);
  }, [activeIndex, scrollToActive]);

  const handleScrollToIndexFailed = useCallback(
    (info) => {
      const offset = Math.max(
        0,
        info.index * (ITEM_WIDTH + ITEM_GAP) - LIST_PADDING_HORIZONTAL
      );
      listRef.current?.scrollToOffset({ offset, animated: false });
    },
    []
  );

  const keyExtractor = useCallback(
    (item, index) => `${item.time}-${index}`,
    []
  );

  const renderItem = useCallback(
    ({ item, index }) => (
      <HourlyItem
        item={item}
        index={index}
        unit={unit}
        isActive={index === activeIndex}
        colors={colors}
        isDark={isDark}
        isLast={index === validItems.length - 1}
        night={isNightTime(item.time, sunrise, sunset)}
      />
    ),
    [unit, activeIndex, colors, isDark, validItems.length, sunrise, sunset]
  );

  if (!validItems.length) return null;

  return (
    <View style={styles.section}>
      <View
        style={[
          styles.card,
          { backgroundColor: cardBg, borderColor: cardBorder },
        ]}
      >
        <View style={styles.headingRow}>
          <Ionicons
            name="time-outline"
            size={16}
            color={isDark ? "#E8C374" : "#D89A1A"}
          />
          <Text style={[styles.heading, { color: tp }]}>Saatlik tahmin</Text>
        </View>

        <View style={[styles.headingDivider, { backgroundColor: divider }]} />

        <FlatList
          ref={listRef}
          horizontal
          data={validItems}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          onContentSizeChange={scrollToActive}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={Math.min(Math.max(activeIndex + 6, 8), 24)}
          windowSize={5}
          removeClippedSubviews={false}
          renderItem={renderItem}
        />
      </View>
    </View>
  );
}

export default memo(HourlyForecastList);

const styles = StyleSheet.create({
  section: {
    marginBottom: SPACING.lg,
  },
  card: {
    borderRadius: RADIUS.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  heading: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  headingDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: GLASS.hairline,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  listContent: {
    paddingHorizontal: LIST_PADDING_HORIZONTAL,
  },
  item: {
    width: ITEM_WIDTH,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.sm,
    gap: 6,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  time: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  activeText: {
    fontWeight: "700",
  },
  iconContainer: {
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  rainSlot: {
    height: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  rainText: {
    color: RAIN_COLOR,
    fontSize: 12,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  temp: {
    fontSize: 18.5,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  activeTemp: {
    fontWeight: "700",
  },
});