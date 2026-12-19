import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import LinearGradient from "./SafeGradient";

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
const NOOP = () => {};

function BottomNavBar({
  active = "home",
  onHome,
  onSearch,
  onSettings,
  theme,
  isDark = true,
}) {
  const [layoutWidth, setLayoutWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const hasMeasuredRef = useRef(false);
  const prevIndexRef = useRef(0);

  const activeIndex = useMemo(() => {
    const idx = TABS.findIndex((t) => t.key === active);
    return idx >= 0 ? idx : 0;
  }, [active]);

  const indicatorX = useRef(new Animated.Value(INNER_PAD)).current;
  const indicatorScaleX = useRef(new Animated.Value(1)).current;
  const indicatorScaleY = useRef(new Animated.Value(1)).current;

  const innerWidth = Math.max(0, layoutWidth - INNER_PAD * 2);
  const slotWidth = innerWidth > 0 ? innerWidth / TABS.length : 0;
  const indicatorWidth = Math.max(0, slotWidth - INDICATOR_GAP);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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
    const stretchPeak = distance > 1 ? 1.07 : 1.04;

    indicatorX.stopAnimation();
    indicatorScaleX.stopAnimation();
    indicatorScaleY.stopAnimation();

    Animated.parallel([
      Animated.spring(indicatorX, {
        toValue: targetX,
        useNativeDriver: true,
        damping: 26,
        stiffness: 230,
        mass: 0.9,
      }),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(indicatorScaleX, {
            toValue: stretchPeak,
            duration: 130,
            useNativeDriver: true,
          }),
          Animated.timing(indicatorScaleY, {
            toValue: 0.96,
            duration: 130,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.spring(indicatorScaleX, {
            toValue: 1,
            useNativeDriver: true,
            damping: 24,
            stiffness: 220,
            mass: 0.9,
          }),
          Animated.spring(indicatorScaleY, {
            toValue: 1,
            useNativeDriver: true,
            damping: 24,
            stiffness: 220,
            mass: 0.9,
          }),
        ]),
      ]),
    ]).start();
  }, [activeIndex, slotWidth, indicatorX, indicatorScaleX, indicatorScaleY]);

  const handlers = useMemo(
    () => ({
      home: typeof onHome === "function" ? onHome : NOOP,
      search: typeof onSearch === "function" ? onSearch : NOOP,
      settings: typeof onSettings === "function" ? onSettings : NOOP,
    }),
    [onHome, onSearch, onSettings]
  );

  if (keyboardVisible) {
    return null;
  }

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

  return (
    <View pointerEvents="box-none" style={styles.bottomNavWrap}>
      <View
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && w !== layoutWidth) setLayoutWidth(w);
        }}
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
          />
        ))}
      </View>
    </View>
  );
}

const TabButton = memo(function TabButton({
  tab,
  active,
  onPress,
  activeColor,
  inactiveColor,
}) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    progress.stopAnimation();
    Animated.spring(progress, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      damping: 24,
      stiffness: 240,
      mass: 0.85,
    }).start();
  }, [active, progress]);

  const handlePressIn = () => {
    pressScale.stopAnimation();
    Animated.timing(pressScale, {
      toValue: 0.94,
      duration: 110,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    pressScale.stopAnimation();
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 20,
      stiffness: 280,
      mass: 0.75,
    }).start();
  };

  const iconScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.08],
  });

  const iconLift = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, -1.5],
  });

  const labelOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.74, 1],
  });

  const labelScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1.02],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: Boolean(active) }}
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
              transform: [{ scale: labelScale }],
            },
          ]}
        >
          {tab.label}
        </Animated.Text>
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
    minHeight: 54,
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
    fontSize: 11.5,
    letterSpacing: -0.1,
    marginTop: 3,
  },
});

export default memo(BottomNavBar);