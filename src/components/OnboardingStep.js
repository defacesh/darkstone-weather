import React, { useEffect, useMemo, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import LinearGradient from "./SafeGradient";

import { DARK_THEME, RADIUS, SPACING, GLASS } from "../utils/theme";
import AppLogo from "./AppLogo";

const T = DARK_THEME.colors;

export default function OnboardingStep({
  stepIndex = 0,
  totalSteps = 3,
  stepLabel,
  title,
  description,
  children,
  footer,
}) {
  const safeTotalSteps = Math.max(1, totalSteps);
  const safeStepIndex = Math.max(0, Math.min(stepIndex, safeTotalSteps - 1));

  // Adım sayısı değiştiğinde ref dizisini güvenli şekilde yeniden oluştur
  const progressRefs = useRef([]);
  if (progressRefs.current.length !== safeTotalSteps) {
    progressRefs.current = Array.from(
      { length: safeTotalSteps },
      (_, i) => progressRefs.current[i] || new Animated.Value(0)
    );
  }

  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslate = useRef(new Animated.Value(14)).current;

  // İlerleme çubukları: tamamlanan adımlar dolu kalır
  useEffect(() => {
    const animations = progressRefs.current.map((animation, index) =>
      Animated.timing(animation, {
        toValue: index <= safeStepIndex ? 1 : 0,
        duration: 420,
        delay: index <= safeStepIndex ? index * 65 : 0,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      })
    );

    const sequence = Animated.parallel(animations);
    sequence.start();

    return () => sequence.stop();
  }, [safeStepIndex, safeTotalSteps]);

  // İçerik, adım değiştiğinde bir kez yumuşakça gelir
  useEffect(() => {
    contentOpacity.setValue(0);
    contentTranslate.setValue(14);

    const entrance = Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslate, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    entrance.start();

    return () => entrance.stop();
  }, [safeStepIndex, title, contentOpacity, contentTranslate]);

  const badgeText = useMemo(
    () => stepLabel || `${safeStepIndex + 1} / ${safeTotalSteps}`,
    [stepLabel, safeStepIndex, safeTotalSteps]
  );

  return (
    <View style={styles.container}>
      {/* Sağ üstte mor, sol altta altın ışıma */}
      <View pointerEvents="none" style={styles.glowTop}>
        <LinearGradient
          colors={[
            "rgba(124,108,240,0.22)",
            "rgba(124,108,240,0.06)",
            "transparent",
          ]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      <View pointerEvents="none" style={styles.glowBottom}>
        <LinearGradient
          colors={[
            "rgba(245,196,81,0.10)",
            "rgba(245,196,81,0.03)",
            "transparent",
          ]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
        />
      </View>

      <View style={styles.topContent}>
        {/* Marka: uygulama logosuyla aynı bileşen */}
        <View style={styles.header}>
          <AppLogo
            size={42}
            showTagline
            theme={DARK_THEME}
            wordmarkSize={18}
          />

          <View
            style={styles.stepBadge}
            accessible
            accessibilityLabel={`Adım ${safeStepIndex + 1}, toplam ${safeTotalSteps}`}
          >
            <Text style={styles.stepLabel}>{badgeText}</Text>
          </View>
        </View>

        {/* İlerleme */}
        <View
          style={styles.progressRow}
          accessible
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 1,
            max: safeTotalSteps,
            now: safeStepIndex + 1,
          }}
        >
          {progressRefs.current.map((animation, index) => (
            <View key={index} style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: animation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* İçerik */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslate }],
            },
          ]}
        >
          <View style={styles.headingAccent} />

          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>

          {!!description && (
            <Text style={styles.description}>{description}</Text>
          )}

          <View style={styles.body}>{children}</View>
        </Animated.View>
      </View>

      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: T.background,
    paddingHorizontal: 26,
    paddingTop: 20,
    paddingBottom: 24,
    overflow: "hidden",
  },

  glowTop: {
    position: "absolute",
    top: -110,
    right: -120,
    width: 360,
    height: 360,
    borderRadius: 180,
    overflow: "hidden",
  },

  glowBottom: {
    position: "absolute",
    bottom: -140,
    left: -140,
    width: 340,
    height: 340,
    borderRadius: 170,
    overflow: "hidden",
  },

  topContent: {
    flexShrink: 1,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },

  stepBadge: {
    backgroundColor: GLASS.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },

  stepLabel: {
    color: T.secondary,
    fontSize: 13.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  progressRow: {
    flexDirection: "row",
    gap: 7,
    marginBottom: 40,
  },

  progressTrack: {
    flex: 1,
    height: 4.5,
    borderRadius: 2.5,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.10)",
  },

  progressFill: {
    height: "100%",
    borderRadius: 2.5,
    backgroundColor: T.secondary,
  },

  content: {
    flexShrink: 1,
  },

  headingAccent: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: T.tertiary,
    marginBottom: 18,
  },

  title: {
    color: T.textPrimary,
    fontSize: 36,
    lineHeight: 44,
    fontWeight: "800",
    letterSpacing: -1.5,
    marginBottom: 12,
  },

  description: {
    color: T.textSecondary,
    fontSize: 16,
    lineHeight: 25,
    maxWidth: 340,
  },

  body: {
    marginTop: SPACING.lg,
  },

  footer: {
    paddingTop: 20,
    gap: 11,
  },
});