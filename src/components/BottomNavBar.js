import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

const TABS = [
  { key: "home", icon: "home-outline", activeIcon: "home", label: "Ana Sayfa" },
  { key: "search", icon: "search-outline", activeIcon: "search", label: "Ara" },
  {
    key: "settings",
    icon: "settings-outline",
    activeIcon: "settings",
    label: "Ayarlar",
  },
];

const INNER_PAD = 6;
const INDICATOR_GAP = 4;

function BottomNavBar({
  active = "home",
  onHome,
  onSearch,
  onSettings,
  theme,
  isDark = true,
}) {
  const [layoutWidth, setLayoutWidth] = useState(0);
  const hasMeasuredRef = useRef(false);
  const prevIndexRef = useRef(0);

  const activeIndex = useMemo(
    () => Math.max(0, TABS.findIndex((t) => t.key === active)),
    [active]
  );

  const indicatorX = useRef(new Animated.Value(INNER_PAD)).current;
  const indicatorScaleX = useRef(new Animated.Value(1)).current;
  const indicatorScaleY = useRef(new Animated.Value(1)).current;
  const barEnter = useRef(new Animated.Value(0)).current;

  const innerWidth = Math.max(0, layoutWidth - INNER_PAD * 2);
  const slotWidth = innerWidth > 0 ? innerWidth / TABS.length : 0;
  const indicatorWidth = Math.max(0, slotWidth - INDICATOR_GAP);

  useEffect(() => {
    Animated.spring(barEnter, {
      toValue: 1,
      useNativeDriver: true,
      damping: 22,
      stiffness: 240,
      mass: 0.85,
    }).start();
  }, [barEnter]);

  useEffect(() => {
    if (!slotWidth) return;

    const targetX = INNER_PAD + activeIndex * slotWidth + INDICATOR_GAP / 2;

    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true;
      prevIndexRef.current = activeIndex;
      indicatorX.setValue(targetX);
      indicatorScaleX.setValue(1);
      indicatorScaleY.setValue(1);
      return;
    }

    const distance = Math.abs(activeIndex - prevIndexRef.current);
    prevIndexRef.current = activeIndex;
    const stretchPeak = distance > 1 ? 1.16 : 1.1;

    indicatorX.stopAnimation();
    indicatorScaleX.stopAnimation();
    indicatorScaleY.stopAnimation();

    Animated.parallel([
      Animated.spring(indicatorX, {
        toValue: targetX,
        useNativeDriver: true,
        damping: 21,
        stiffness: 360,
        mass: 0.62,
      }),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(indicatorScaleX, {
            toValue: stretchPeak,
            duration: 95,
            useNativeDriver: true,
          }),
          Animated.timing(indicatorScaleY, {
            toValue: 0.91,
            duration: 95,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.spring(indicatorScaleX, {
            toValue: 1,
            useNativeDriver: true,
            damping: 16,
            stiffness: 340,
          }),
          Animated.spring(indicatorScaleY, {
            toValue: 1,
            useNativeDriver: true,
            damping: 18,
            stiffness: 380,
          }),
        ]),
      ]),
    ]).start();
  }, [activeIndex, slotWidth, indicatorX, indicatorScaleX, indicatorScaleY]);

  const handlers = {
    home: onHome,
    search: onSearch,
    settings: onSettings,
  };

  const accentColor =
    theme?.colors?.primary || (isDark ? "#8FD3C7" : "#2F8F84");
  const activeColor = isDark ? "#F4FBF9" : "#102122";
  const inactiveColor = isDark
    ? "rgba(218, 236, 233, 0.56)"
    : "rgba(16, 33, 34, 0.54)";

  const shellColors = isDark
    ? ["rgba(22, 42, 45, 0.95)", "rgba(12, 24, 27, 0.97)"]
    : ["rgba(255, 255, 255, 0.96)", "rgba(244, 249, 248, 0.96)"];

  const pillColors = isDark
    ? ["rgba(143, 211, 199, 0.22)", "rgba(143, 211, 199, 0.09)"]
    : ["rgba(47, 143, 132, 0.16)", "rgba(47, 143, 132, 0.06)"];

  const barTranslateY = barEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.bottomNavWrap,
        {
          opacity: barEnter,
          transform: [{ translateY: barTranslateY }],
        },
      ]}
    >
      <View
        onLayout={(e) => setLayoutWidth(e.nativeEvent.layout.width)}
        style={[
          styles.bottomNav,
          {
            borderColor: isDark
              ? "rgba(185, 232, 224, 0.18)"
              : "rgba(16, 33, 34, 0.10)",
          },
        ]}
      >
        <LinearGradient
          colors={shellColors}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <View
          pointerEvents="none"
          style={[
            styles.topSpecular,
            {
              backgroundColor: isDark
                ? "rgba(220, 248, 243, 0.14)"
                : "rgba(255, 255, 255, 0.85)",
            },
          ]}
        />

        {indicatorWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              {
                width: indicatorWidth,
                borderColor: isDark
                  ? "rgba(143, 211, 199, 0.30)"
                  : "rgba(47, 143, 132, 0.22)",
                transform: [
                  { translateX: indicatorX },
                  { scaleX: indicatorScaleX },
                  { scaleY: indicatorScaleY },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={pillColors}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}

        {TABS.map((tab, index) => (
          <TabButton
            key={tab.key}
            tab={tab}
            active={index === activeIndex}
            onPress={handlers[tab.key]}
            activeColor={activeColor}
            inactiveColor={inactiveColor}
            accentColor={accentColor}
          />
        ))}
      </View>
    </Animated.View>
  );
}

const TabButton = memo(function TabButton({
  tab,
  active,
  onPress,
  activeColor,
  inactiveColor,
  accentColor,
}) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    progress.stopAnimation();
    Animated.spring(progress, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      damping: 19,
      stiffness: 380,
      mass: 0.58,
    }).start();
  }, [active, progress]);

  const handlePressIn = () => {
    pressScale.stopAnimation();
    Animated.spring(pressScale, {
      toValue: 0.91,
      useNativeDriver: true,
      damping: 18,
      stiffness: 540,
    }).start();
  };

  const handlePressOut = () => {
    pressScale.stopAnimation();
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 15,
      stiffness: 420,
    }).start();
  };

  const iconScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.1],
  });

  const iconLift = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, -2.5],
  });

  const labelOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1],
  });

  const barWidth = progress.interpolate({
    inputRange: [0.35, 1],
    outputRange: [0.2, 1],
    extrapolate: "clamp",
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: !!active }}
      style={styles.navButton}
    >
      <Animated.View
        style={[styles.buttonInner, { transform: [{ scale: pressScale }] }]}
      >
        <Animated.View
          style={[
            styles.iconWrap,
            {
              transform: [{ scale: iconScale }, { translateY: iconLift }],
            },
          ]}
        >
          <Ionicons
            name={active ? tab.activeIcon : tab.icon}
            size={21}
            color={active ? activeColor : inactiveColor}
          />
        </Animated.View>

        <Animated.Text
          numberOfLines={1}
          style={[
            styles.navLabel,
            {
              color: active ? activeColor : inactiveColor,
              fontWeight: active ? "600" : "500",
              opacity: labelOpacity,
            },
          ]}
        >
          {tab.label}
        </Animated.Text>

        <Animated.View
          style={[
            styles.activeBar,
            {
              backgroundColor: accentColor,
              opacity: progress,
              transform: [{ scaleX: barWidth }],
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bottomNavWrap: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: Platform.OS === "ios" ? 22 : 16,
  },
  bottomNav: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    padding: INNER_PAD,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#040A0B",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 26,
    elevation: 12,
  },
  topSpecular: {
    position: "absolute",
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    borderRadius: 1,
  },
  indicator: {
    position: "absolute",
    left: 0,
    top: INNER_PAD,
    bottom: INNER_PAD,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  navButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  buttonInner: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 23,
  },
  navLabel: {
    fontSize: 10.5,
    letterSpacing: -0.1,
    marginTop: 3,
  },
  activeBar: {
    width: 14,
    height: 2.5,
    borderRadius: 999,
    marginTop: 3,
  },
});

export default memo(BottomNavBar);