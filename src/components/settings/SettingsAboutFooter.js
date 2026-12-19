import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { RADIUS } from "../../utils/theme";

export function SettingsAbout({ colors, isDark, version = "1.0.0" }) {
  return (
    <View style={styles.about}>
      <Image
        source={require("../../../assets/icon.png")}
        style={[
          styles.aboutLogo,
          {
            borderColor: isDark
              ? "rgba(255,255,255,0.12)"
              : "rgba(0,0,0,0.08)",
          },
        ]}
        resizeMode="cover"
      />
      <Text style={[styles.aboutName, { color: colors.textPrimary }]}>
        Darkstone Weather
      </Text>
      <Text style={[styles.version, { color: colors.textSecondary }]}>
        Sürüm {version}
      </Text>
    </View>
  );
}

export function SettingsFooter() {
  return <View style={styles.footer} />;
}

const styles = StyleSheet.create({
  about: {
    alignItems: "center",
    paddingTop: 32,
    paddingBottom: 8,
  },
  aboutLogo: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aboutName: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
  },
  version: {
    fontSize: 12,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  footer: {
    height: 24,
  },
});