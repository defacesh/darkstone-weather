import React, { useEffect, useState } from "react";
import { Animated, Pressable, View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function GroupedList({ children, colors, isDark }) {
  return (
    <View
      style={[
        styles.group,
        {
          backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.78)",
          borderColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(26,23,64,0.10)",
        },
      ]}
    >
      {children}
    </View>
  );
}

export function RowDivider({ isDark, inset = 16 }) {
  return (
    <View
      style={[
        styles.divider,
        {
          marginLeft: inset,
          backgroundColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(26,23,64,0.08)",
        },
      ]}
    />
  );
}

export function ValueRow({ label, value, onPress, disabled, colors, showChevron = true }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.row, pressed && !disabled && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.rowLabel, { color: colors?.textPrimary }]}>{label}</Text>
      <View style={styles.rowRight}>
        <Text style={[styles.rowValue, { color: colors?.textSecondary }]} numberOfLines={1}>
          {value}
        </Text>
        {showChevron && <Ionicons name="chevron-forward" size={18} color={colors?.textSecondary} />}
      </View>
    </Pressable>
  );
}

export function CheckRow({ label, hint, selected, onPress, disabled, colors }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.row, pressed && !disabled && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={[styles.rowLabel, { color: colors?.textPrimary }]}>{label}</Text>
        {!!hint && <Text style={[styles.rowHint, { color: colors?.textSecondary }]}>{hint}</Text>}
      </View>
      <Ionicons
        name={selected ? "checkmark-circle" : "ellipse-outline"}
        size={22}
        color={selected ? colors?.primary : colors?.textSecondary}
      />
    </Pressable>
  );
}

export function SwitchRow({ title, description, value, onValueChange, disabled, colors, isDark }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={[styles.rowLabel, { color: colors?.textPrimary }]}>{title}</Text>
        {!!description && <Text style={[styles.rowHint, { color: colors?.textSecondary }]}>{description}</Text>}
      </View>
      <IosToggle
        value={!!value}
        onValueChange={onValueChange}
        disabled={disabled}
        activeColor={colors?.primary}
        isDark={isDark}
      />
    </View>
  );
}

export function ThemePickerRow({ mode, selected, onPress, disabled, colors }) {
  const label = mode === "dark" ? "Koyu" : "Aydınlık";
  const icon = mode === "dark" ? "moon-outline" : "sunny-outline";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.row, pressed && !disabled && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
    >
      <View style={styles.themeLeft}>
        <Ionicons name={icon} size={20} color={colors?.textPrimary} />
        <Text style={[styles.rowLabel, { color: colors?.textPrimary }]}>{label}</Text>
      </View>
      <Ionicons
        name={selected ? "checkmark-circle" : "ellipse-outline"}
        size={22}
        color={selected ? colors?.primary : colors?.textSecondary}
      />
    </Pressable>
  );
}

export function IosToggle({ value, onValueChange, disabled, activeColor, isDark = true }) {
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [value, progress]);

  const trackBg = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [isDark ? "rgba(255,255,255,0.18)" : "rgba(60,60,67,0.18)", activeColor || "#7DD3C7"],
  });
  const knobTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 22],
  });

  return (
    <Pressable
      onPress={() => !disabled && onValueChange?.(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: !!value, disabled: !!disabled }}
      hitSlop={8}
    >
      <Animated.View style={[styles.toggleTrack, { backgroundColor: trackBg, opacity: disabled ? 0.5 : 1 }]}>
        <Animated.View style={[styles.toggleKnob, { transform: [{ translateX: knobTranslateX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: 14,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: "500",
  },
  rowHint: {
    fontSize: 12,
    marginTop: 4,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "55%",
  },
  rowValue: {
    fontSize: 15,
  },
  themeLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
});
