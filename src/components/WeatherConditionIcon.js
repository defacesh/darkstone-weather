import React, {
  memo,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  AccessibilityInfo,
} from "react-native";

import Svg, {
  Circle,
  Path,
  Rect,
  G,
  Line,
  Defs,
  Mask,
} from "react-native-svg";

// --------------------------------------------------
// ORTAK YARDIMCILAR
// Daha önce üç dosyada kopyalanan eşleştirme burada tek yerde.
// Kullanım: import WeatherConditionIcon, { getIconCondition }
// --------------------------------------------------

export function getIconCondition(code, isNight = false) {
  const condition = getBaseIconCondition(code);

  if (!isNight) return condition;

  // Gece: açık/parçalı bulutlu gökyüzünde güneş yerine ay gösterilir.
  if (condition === "sunny") return "clear_night";
  if (condition === "partly_cloudy" || condition === "mostly_clear") {
    return "partly_cloudy_night";
  }

  return condition;
}

function getBaseIconCondition(code) {
  if (typeof code === "string") {
    const value = code.toLowerCase();

    if (value.includes("thunder")) return "stormy";
    if (value.includes("snow")) return "snowy";
    if (value.includes("rain") || value.includes("sleet")) return "rainy";
    if (value.includes("fog")) return "foggy";
    if (value.includes("partly")) return "partly_cloudy";
    if (value.includes("cloud")) return "overcast";
    if (value.includes("clear") || value.includes("fair")) return "sunny";

    return "overcast";
  }

  if (code === 0) return "sunny";
  if (code === 1 || code === 2) return "partly_cloudy";
  if (code === 3) return "overcast";

  if ([45, 48].includes(code)) return "foggy";

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "rainy";
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snowy";

  if ([95, 96, 99].includes(code)) return "stormy";

  return "overcast";
}

export function getAtmosphereKey(iconCondition) {
  if (iconCondition === "clear_night" || iconCondition === "partly_cloudy_night") {
    return "night";
  }
  if (iconCondition === "partly_cloudy" || iconCondition === "overcast") {
    return "cloudy";
  }
  return iconCondition;
}

const CONDITION_LABELS_TR = {
  sunny: "Açık",
  mostly_clear: "Çoğunlukla açık",
  partly_cloudy: "Parçalı bulutlu",
  overcast: "Kapalı",
  rainy: "Yağmurlu",
  heavy_rain: "Sağanak yağış",
  snowy: "Karlı",
  stormy: "Fırtınalı",
  foggy: "Sisli",
  windy: "Rüzgârlı",
  clear_night: "Açık (gece)",
  partly_cloudy_night: "Parçalı bulutlu (gece)",
};

// --------------------------------------------------
// RENK PALETİ (adaçayı/buz mavisi + altın + yumuşak gölge)
// --------------------------------------------------

const PALETTE = {
  sun: "#E8C374",
  sunSoft: "#F7DC9C",
  cloud: "#D5E2E6",
  cloudDark: "#9EB3BC",
  cloudStorm: "#6C8292",
  cloudShadow: "#1D2C34",
  highlight: "#FFFFFF",
  rain: "#8FC7FF",
  rainAlt: "#7DD3C7",
  snow: "#F4FAFF",
  fog: "#C5D4D6",
  wind: "#C5D4D6",
  windAlt: "#8FD3C7",
  bolt: "#E8C374",
  boltFlash: "#FCE6A8",
};

const CLOUD_PATH =
  "M12 32h23a8 8 0 0 0 .4-16A11 11 0 0 0 14 13a7 7 0 0 0-2 19Z";

const SUN_CLOUD_CONDITIONS = ["partly_cloudy", "mostly_clear"];

const CLOUD_CONDITIONS = [
  "partly_cloudy",
  "mostly_clear",
  "partly_cloudy_night",
  "overcast",
  "rainy",
  "heavy_rain",
  "snowy",
  "stormy",
];

// --------------------------------------------------
// TEK KATMAN: tam boyutlu SVG, animasyonlu sarmalayıcı içinde
// --------------------------------------------------

function Layer({ size, style, children }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {children}
      </Svg>
    </Animated.View>
  );
}

// --------------------------------------------------
// ANİMASYONLU HAVA DURUMU İKONLARI
// --------------------------------------------------

function WeatherConditionIcon({
  condition = "sunny",
  size = 36,
  animated = true,
}) {
  const reduceMotion = useRef(false);

  const [sunRotation] = useState(() => new Animated.Value(0));
  const [sunPulse] = useState(() => new Animated.Value(0));
  const [cloudFloat] = useState(() => new Animated.Value(0));
  const [rainAnimation] = useState(() => new Animated.Value(0));
  const [snowAnimation] = useState(() => new Animated.Value(0));
  const [lightningOpacity] = useState(() => new Animated.Value(0.3));
  const [fogAnimation] = useState(() => new Animated.Value(0));
  const [windAnimation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let mounted = true;
    const animations = [];

    const motionSubscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        reduceMotion.current = enabled;
      }
    );

    const startAnimations = () => {
      if (!animated || reduceMotion.current || !mounted) return;

      // 0 → 1 → 0 şeklinde sürekli gidip gelen animasyon
      const loop = (value, duration) => {
        const animation = Animated.loop(
          Animated.sequence([
            Animated.timing(value, {
              toValue: 1,
              duration,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(value, {
              toValue: 0,
              duration,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ])
        );

        animations.push(animation);
        animation.start();
      };

      if (condition === "sunny") {
        const rotation = Animated.loop(
          Animated.timing(sunRotation, {
            toValue: 1,
            duration: 18000,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        );

        animations.push(rotation);
        rotation.start();
      }

      if (
        condition === "sunny" ||
        SUN_CLOUD_CONDITIONS.includes(condition) ||
        condition === "clear_night" ||
        condition === "partly_cloudy_night"
      ) {
        loop(sunPulse, 1800);
      }

      if (CLOUD_CONDITIONS.includes(condition)) {
        loop(cloudFloat, 2200);
      }

      if (condition === "rainy" || condition === "heavy_rain") {
        loop(rainAnimation, 700);
      }

      if (condition === "snowy") {
        loop(snowAnimation, 1800);
      }

      if (condition === "stormy") {
        const lightning = Animated.loop(
          Animated.sequence([
            Animated.delay(1800),
            Animated.timing(lightningOpacity, {
              toValue: 1,
              duration: 90,
              useNativeDriver: true,
            }),
            Animated.timing(lightningOpacity, {
              toValue: 0.25,
              duration: 130,
              useNativeDriver: true,
            }),
            Animated.timing(lightningOpacity, {
              toValue: 0.9,
              duration: 70,
              useNativeDriver: true,
            }),
            Animated.timing(lightningOpacity, {
              toValue: 0.25,
              duration: 500,
              useNativeDriver: true,
            }),
          ])
        );

        animations.push(lightning);
        lightning.start();
      }

      if (condition === "foggy") {
        loop(fogAnimation, 2600);
      }

      if (condition === "windy") {
        loop(windAnimation, 1400);
      }
    };

    // Hareket azaltma tercihini öğrendikten sonra başlat
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled?.())
      .then((enabled) => {
        if (mounted) {
          reduceMotion.current = Boolean(enabled);
        }
      })
      .catch(() => {})
      .finally(startAnimations);

    return () => {
      mounted = false;
      motionSubscription?.remove?.();
      animations.forEach((animation) => animation.stop());
    };
  }, [
    animated,
    condition,
    sunRotation,
    sunPulse,
    cloudFloat,
    rainAnimation,
    snowAnimation,
    lightningOpacity,
    fogAnimation,
    windAnimation,
  ]);

  // Hareket birimleri (viewBox 48 → piksel)
  const k = size / 48;

  const rotation = sunRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const sunScale = sunPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  const sunOpacity = sunPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });

  const cloudTranslate = cloudFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [-1.5 * k, 1.5 * k],
  });

  const rainTranslate = rainAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-2 * k, 3 * k],
  });

  const snowTranslate = snowAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-3 * k, 3 * k],
  });

  const fogTranslate = fogAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-4 * k, 4 * k],
  });

  const windTranslate = windAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-5 * k, 5 * k],
  });

  const isSunny = condition === "sunny";
  const isClearNight = condition === "clear_night";
  const isPartlyCloudyNight = condition === "partly_cloudy_night";
  const hasMoon = isClearNight || isPartlyCloudyNight;
  const hasSunBehindCloud = SUN_CLOUD_CONDITIONS.includes(condition);
  const hasCloud = CLOUD_CONDITIONS.includes(condition);
  const isRain = condition === "rainy" || condition === "heavy_rain";
  const isStorm = condition === "stormy";

  const cloudFill = isStorm
    ? PALETTE.cloudStorm
    : condition === "overcast"
      ? PALETTE.cloudDark
      : PALETTE.cloud;

  // Güneşli bulutlu hava için bulutu sağ alta kaydır
  const cloudTransform =
    hasSunBehindCloud || isPartlyCloudyNight
      ? "translate(5 9) scale(0.85)"
      : undefined;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Hava durumu: ${
        CONDITION_LABELS_TR[condition] || condition
      }`}
      style={{ width: size, height: size }}
    >
      {/* GÜNEŞ: merkezde, ışınlarla (açık hava) */}
      {isSunny && (
        <>
          <Layer
            size={size}
            style={
              animated
                ? { transform: [{ scale: sunScale }] }
                : undefined
            }
          >
            <Circle cx="24" cy="24" r="18" fill={PALETTE.sun} opacity="0.12" />
            <Circle cx="24" cy="24" r="13" fill={PALETTE.sun} opacity="0.22" />
            <Circle cx="24" cy="24" r="9" fill={PALETTE.sun} />
            <Path
              d="M18 21a7 7 0 0 1 10-3"
              stroke={PALETTE.sunSoft}
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
              opacity="0.8"
            />
          </Layer>

          <Layer
            size={size}
            style={
              animated
                ? { transform: [{ rotate: rotation }] }
                : undefined
            }
          >
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <G key={angle} rotation={angle} origin="24,24">
                <Line
                  x1="24"
                  y1="3.5"
                  x2="24"
                  y2="8"
                  stroke={PALETTE.sunSoft}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </G>
            ))}
          </Layer>
        </>
      )}

      {/* GÜNEŞ: bulutun arkasında */}
      {hasSunBehindCloud && (
        <Layer
          size={size}
          style={animated ? { opacity: sunOpacity } : undefined}
        >
          <Circle cx="17" cy="17" r="13" fill={PALETTE.sun} opacity="0.14" />
          <Circle cx="17" cy="17" r="10" fill={PALETTE.sun} opacity="0.26" />
          <Circle cx="17" cy="17" r="7" fill={PALETTE.sun} />
        </Layer>
      )}

      {/* AY: açık gece */}
      {hasMoon && (
        <Layer
          size={size}
          style={animated ? { opacity: sunOpacity } : undefined}
        >
          <Circle cx="24" cy="24" r="16" fill="#B8C7E6" opacity="0.10" />
          <Circle cx="24" cy="24" r="11" fill="#DCE4F5" opacity="0.18" />

          {/* Hilal (maske ile gerçek kesim) */}
          <Defs>
            <Mask id="moonCut">
              <Circle cx="24" cy="24" r="8.5" fill="#FFFFFF" />
              <Circle cx="28" cy="21" r="7.5" fill="#000000" />
            </Mask>
          </Defs>
          <Circle cx="24" cy="24" r="8.5" fill="#E9EEF9" mask="url(#moonCut)" />

          {/* Yıldızlar */}
          <Circle cx="12" cy="12" r="1.1" fill="#FFFFFF" opacity="0.9" />
          <Circle cx="37" cy="13" r="0.9" fill="#FFFFFF" opacity="0.7" />
          <Circle cx="14" cy="34" r="0.8" fill="#FFFFFF" opacity="0.6" />
          <Circle cx="36" cy="33" r="1" fill="#FFFFFF" opacity="0.75" />
        </Layer>
      )}

      {/* SİS */}
      {condition === "foggy" && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateX: fogTranslate }] }
              : undefined
          }
        >
          {[15, 23, 31].map((y, index) => (
            <Rect
              key={y}
              x={index === 1 ? 14 : 8}
              y={y}
              width={index === 1 ? 27 : 32}
              height="3"
              rx="1.5"
              fill={PALETTE.fog}
              opacity={index === 1 ? 0.6 : 0.9}
            />
          ))}
        </Layer>
      )}

      {/* RÜZGÂR */}
      {condition === "windy" && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateX: windTranslate }] }
              : undefined
          }
        >
          <Path
            d="M8 19h25a4 4 0 1 0-4-4"
            stroke={PALETTE.wind}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M8 28h29a4 4 0 1 1-4 4"
            stroke={PALETTE.windAlt}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        </Layer>
      )}

      {/* YAĞMUR */}
      {isRain && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateY: rainTranslate }] }
              : undefined
          }
        >
          {[17, 25, 33].map((x, index) => (
            <Line
              key={x}
              x1={x}
              y1={35}
              x2={x - 2}
              y2={42}
              stroke={index === 1 ? PALETTE.rain : PALETTE.rainAlt}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
        </Layer>
      )}

      {/* KAR */}
      {condition === "snowy" && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateY: snowTranslate }] }
              : undefined
          }
        >
          {[15, 24, 33].map((x, index) => (
            <G key={x}>
              <Circle
                cx={x}
                cy={index === 1 ? 41 : 38}
                r="3.6"
                fill={PALETTE.snow}
                opacity="0.22"
              />
              <Circle
                cx={x}
                cy={index === 1 ? 41 : 38}
                r="2"
                fill={PALETTE.snow}
              />
            </G>
          ))}
        </Layer>
      )}

      {/* ŞİMŞEK */}
      {isStorm && (
        <Layer
          size={size}
          style={{ opacity: animated ? lightningOpacity : 1 }}
        >
          <Path
            d="M25 29l-5 9h5l-2 8 9-12h-6l3-5Z"
            fill={animated ? PALETTE.boltFlash : PALETTE.bolt}
          />
        </Layer>
      )}

      {/* KAPALI HAVA: arka bulut */}
      {condition === "overcast" && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateX: cloudTranslate }] }
              : undefined
          }
        >
          <G transform="translate(14 -4) scale(0.78)">
            <Path d={CLOUD_PATH} fill={PALETTE.cloudStorm} opacity="0.9" />
          </G>
        </Layer>
      )}

      {/* BULUT */}
      {hasCloud && (
        <Layer
          size={size}
          style={
            animated
              ? { transform: [{ translateX: cloudTranslate }] }
              : undefined
          }
        >
          <G transform={cloudTransform}>
            {/* gölge */}
            <Path
              d={CLOUD_PATH}
              fill={PALETTE.cloudShadow}
              opacity="0.35"
              transform="translate(0 3)"
            />

            <Path d={CLOUD_PATH} fill={cloudFill} />

            {/* üst kenar parlaması */}
            <Path
              d="M17 19a8 8 0 0 1 14-3"
              stroke={PALETTE.highlight}
              strokeWidth="1.5"
              opacity="0.6"
              fill="none"
              strokeLinecap="round"
            />
          </G>
        </Layer>
      )}
    </View>
  );
}

export default memo(WeatherConditionIcon);