import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { ELEVATION } from "../utils/theme";

export default function AppLogo({
  size = 40,
  showWordmark = true,
  showTagline = false,
  dark = false,
  theme = null,
  style,
  wordmarkSize = 19,
}) {
  const isDark = theme?.mode ? theme.mode === "dark" : dark;

  const colors = {
    text: theme?.colors?.textPrimary || (isDark ? "#F8FAFC" : "#172554"),
    muted: theme?.colors?.textSecondary || (isDark ? "#94A3B8" : "#64748B"),
  };

  const radius = Math.round(size * 0.24);

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Darkstone Weather logosu"
    >
      {/* Mor ışımalı ikon: yalnızca koyu temada gölge verilir */}
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
          isDark && ELEVATION.glow,
          isDark && styles.glowSoft,
        ]}
      >
        <Image
          source={require("../../assets/icon.png")}
          style={{
            width: size,
            height: size,
            borderRadius: radius,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: isDark
              ? "rgba(255,255,255,0.18)"
              : "rgba(23,37,84,0.10)",
          }}
          resizeMode="cover"
        />
      </View>

      {showWordmark && (
        <View style={styles.wordmarkContainer}>
          <Text
            numberOfLines={1}
            style={[
              styles.wordmark,
              {
                color: colors.text,
                fontSize: wordmarkSize,
              },
            ]}
          >
            Darkstone Weather
          </Text>

          {showTagline && (
            <Text
              numberOfLines={1}
              style={[styles.tagline, { color: colors.muted }]}
            >
              Gökyüzüne bir bakış
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  glowSoft: {
    shadowOpacity: 0.32,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  wordmarkContainer: {
    justifyContent: "center",
    flexShrink: 1,
  },
  wordmark: {
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  tagline: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "500",
  },
});
