import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function SettingsSectionHeader({ title, colors }) {
  return (
    <View style={styles.sectionHeader}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: colors.textSecondary }]}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    paddingHorizontal: 16,
    marginTop: 22,
    marginBottom: 7,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.2,
    textTransform: "uppercase",
  },
});