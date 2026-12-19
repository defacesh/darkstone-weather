import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  BackHandler,
  ActivityIndicator,
  StatusBar,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";

import AppLogo from "../components/AppLogo";
import { requestForegroundLocationDetailed } from "../services/locationService";
import { DARK_THEME, RADIUS, ELEVATION } from "../utils/theme";

// ==================================================
// CONSTANTS
// Onboarding her zaman koyu temayla gösterilir
// ==================================================

const T = DARK_THEME.colors;

const C = {
  background: T.background,
  surface: T.surface,
  surfaceLight: T.surfaceVariant,
  border: T.border,

  white: T.textPrimary,
  muted: T.textSecondary,

  primary: T.primary,
  lilac: T.secondary,
  gold: T.tertiary,
  sun: T.sun,
  moon: T.moon,

  green: "#34D399",
  coral: T.accentCoral,
};

const GLASS = "rgba(255,255,255,0.06)";
const GLASS_BORDER = "rgba(255,255,255,0.12)";

const FALLBACK_CITY = {
  name: "İstanbul",
  city: "İstanbul",
  district: "Merkez",
  plate: "34",
  latitude: 41.0082,
  longitude: 28.9784,
  type: "city",
  source: "default",
};

function isValidCoord(lat, lon) {
  const latitude = Number(lat);
  const longitude = Number(lon);

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function deriveCityAndDistrict(place, fallbackName) {
  const explicitCity =
    typeof place?.city === "string" ? place.city.trim() : "";
  const explicitDistrict =
    typeof place?.district === "string" ? place.district.trim() : "";

  if (explicitCity || explicitDistrict) {
    return {
      city: explicitCity || explicitDistrict || fallbackName,
      district: explicitDistrict || "",
    };
  }

  const rawName = typeof fallbackName === "string" ? fallbackName.trim() : "";
  if (rawName.includes("/")) {
    const parts = rawName
      .split("/")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return {
        district: parts[0],
        city: parts[parts.length - 1],
      };
    }
  }

  return {
    city: rawName || "Mevcut Konum",
    district: "",
  };
}

// ==================================================
// MAIN SCREEN
// ==================================================

export default function OnboardingScreen({
  settings,
  onUpdateSettings,
  onFinish,
}) {
  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [step, setStep] = useState(0);

  const [unit, setUnit] = useState(
    settings?.unit || "metric"
  );

  const [themeMode, setThemeMode] = useState(
    settings?.themeMode || "dark"
  );

  const [verifiedPlace, setVerifiedPlace] = useState(null);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  // --------------------------------------------------
  // LIFECYCLE REFERENCES
  // --------------------------------------------------

  const mounted = useRef(true);

  const locationRequestId = useRef(0);

  const transitionRunning = useRef(false);

  // --------------------------------------------------
  // SCENE ANIMATIONS
  // --------------------------------------------------

  const [sceneOpacity] = useState(() => new Animated.Value(1));

  const [sceneY] = useState(() => new Animated.Value(0));

  // --------------------------------------------------
  // AMBIENT BACKGROUND ANIMATION
  // --------------------------------------------------

  const [orbScale] = useState(() => new Animated.Value(1));

  const [orbOpacity] = useState(() => new Animated.Value(0.45));

  const [orbPosition] = useState(() => new Animated.Value(0));

  // --------------------------------------------------
  // INTRO ANIMATION
  // --------------------------------------------------

  const [introOpacity] = useState(() => new Animated.Value(0));

  const [introY] = useState(() => new Animated.Value(24));

  // --------------------------------------------------
  // SUCCESS ANIMATION
  // --------------------------------------------------

  const [successScale] = useState(() => new Animated.Value(0.5));

  const [successOpacity] = useState(() => new Animated.Value(0));

  // --------------------------------------------------
  // MOUNT / UNMOUNT
  // --------------------------------------------------

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      locationRequestId.current += 1;
    };
  }, []);

  // ==================================================
  // AMBIENT ANIMATION
  // ==================================================

  useEffect(() => {
    const ambient = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(orbScale, {
            toValue: 1.08,
            duration: 4200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),

          Animated.timing(orbScale, {
            toValue: 1,
            duration: 4200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),

        Animated.sequence([
          Animated.timing(orbOpacity, {
            toValue: 0.6,
            duration: 4200,
            useNativeDriver: true,
          }),

          Animated.timing(orbOpacity, {
            toValue: 0.38,
            duration: 4200,
            useNativeDriver: true,
          }),
        ]),

        Animated.sequence([
          Animated.timing(orbPosition, {
            toValue: 1,
            duration: 5000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),

          Animated.timing(orbPosition, {
            toValue: 0,
            duration: 5000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    ambient.start();

    return () => ambient.stop();
  }, [orbScale, orbOpacity, orbPosition]);

  // ==================================================
  // INTRO ANIMATION
  // ==================================================

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(introOpacity, {
        toValue: 1,
        duration: 1000,
        delay: 250,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),

      Animated.spring(introY, {
        toValue: 0,
        delay: 200,
        damping: 18,
        stiffness: 75,
        mass: 0.8,
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, [introOpacity, introY]);

  // ==================================================
  // SCENE TRANSITION
  // ==================================================

  const changeStep = useCallback((nextStep) => {
    if (
      busy ||
      transitionRunning.current ||
      nextStep === step ||
      nextStep < 0 ||
      nextStep > 2
    ) {
      return;
    }

    transitionRunning.current = true;

    const direction = nextStep > step ? 1 : -1;

    Animated.parallel([
      Animated.timing(sceneOpacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),

      Animated.timing(sceneY, {
        toValue: direction * -12,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished || !mounted.current) {
        transitionRunning.current = false;
        return;
      }

      setStep(nextStep);

      setMessage("");
      setMessageType("info");
      setVerifiedPlace(null);

      sceneY.setValue(direction * 18);

      Animated.parallel([
        Animated.timing(sceneOpacity, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),

        Animated.spring(sceneY, {
          toValue: 0,
          damping: 20,
          stiffness: 100,
          useNativeDriver: true,
        }),
      ]).start(() => {
        transitionRunning.current = false;
      });
    });
  }, [busy, step, sceneOpacity, sceneY]);

  // ==================================================
  // ANDROID BACK BUTTON
  // ==================================================

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (busy || transitionRunning.current) {
          return true;
        }

        if (step > 0) {
          changeStep(step - 1);
          return true;
        }

        return false;
      }
    );

    return () => subscription.remove();
  }, [step, busy, changeStep]);

  // ==================================================
  // LOCATION VERIFICATION
  // ==================================================

  const verifyLocation = async () => {
    if (busy) return;

    const requestId = ++locationRequestId.current;

    setBusy(true);

    setVerifiedPlace(null);

    setMessage("Konumun belirleniyor...");
    setMessageType("info");

    successScale.setValue(0.5);
    successOpacity.setValue(0);

    try {
      const response =
        await requestForegroundLocationDetailed();

      if (
        !mounted.current ||
        requestId !== locationRequestId.current
      ) {
        return;
      }

      if (
        response.status !== "granted" ||
        !response.location
      ) {
        const messages = {
          denied:
            "Konum izni verilmedi. İstersen İstanbul ile devam edebilirsin.",

          unavailable:
            "Konum servisi şu anda kullanılamıyor. GPS ayarlarını kontrol edebilirsin.",

          timeout:
            "Konum belirleme zaman aşımına uğradı. Tekrar deneyebilirsin.",

          error:
            "Konum alınırken bir sorun oluştu. Lütfen tekrar dene.",
        };

        setMessage(
          messages[response.status] ||
            "Konum belirlenemedi. İstanbul ile devam edebilirsin."
        );

        setMessageType(
          response.status === "denied"
            ? "warning"
            : "error"
        );

        return;
      }

      const place = response.location;

      const latitude = Number(place.latitude);
      const longitude = Number(place.longitude);

      if (!isValidCoord(latitude, longitude)) {
        throw new Error("Geçersiz koordinat.");
      }

      const resolvedName =
        typeof place.name === "string" && place.name.trim()
          ? place.name.trim()
          : "Mevcut Konumum";

      const { city, district } = deriveCityAndDistrict(
        place,
        resolvedName
      );

      const result = {
        ...place,
        name: resolvedName,
        city,
        district,
        latitude,
        longitude,
        type: "gps",
        source: "gps",
      };

      if (
        !mounted.current ||
        requestId !== locationRequestId.current
      ) {
        return;
      }

      setVerifiedPlace(result);

      setMessage("Konumun başarıyla doğrulandı.");
      setMessageType("success");

      Animated.parallel([
        Animated.spring(successScale, {
          toValue: 1,
          damping: 9,
          stiffness: 150,
          useNativeDriver: true,
        }),

        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (_error) {
      if (
        !mounted.current ||
        requestId !== locationRequestId.current
      ) {
        return;
      }

      setMessage(
        "Konum alınamadı. İzinlerini ve GPS ayarlarını kontrol edip tekrar deneyebilirsin."
      );

      setMessageType("error");
    } finally {
      if (
        mounted.current &&
        requestId === locationRequestId.current
      ) {
        setBusy(false);
      }
    }
  };

  // ==================================================
  // FINISH ONBOARDING
  // ==================================================

  const finish = async (city) => {
    if (busy) return;

    const latitude = Number(city?.latitude);
    const longitude = Number(city?.longitude);

    if (!isValidCoord(latitude, longitude)) {
      setMessage("Geçerli bir şehir veya konum seçmelisin.");
      setMessageType("error");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      if (typeof onUpdateSettings !== "function") {
        throw new Error(
          "Ayar kaydetme fonksiyonu bulunamadı."
        );
      }

      const saved = await onUpdateSettings({
        ...(settings || {}),
        onboardingCompleted: true,

        selectedCity: {
          ...city,
          latitude,
          longitude,
        },

        unit,
        themeMode,
      });

      if (saved === false) {
        throw new Error("Ayarlar kaydedilemedi.");
      }

      if (mounted.current) {
        await onFinish?.();
      }
    } catch (_error) {
      if (mounted.current) {
        setMessage(
          "Ayarların kaydedilemedi. Lütfen tekrar dene."
        );

        setMessageType("error");
      }
    } finally {
      if (mounted.current) {
        setBusy(false);
      }
    }
  };

  // ==================================================
  // DERIVED VALUES
  // ==================================================

  const orbTranslate = orbPosition.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 18],
  });

  const messageColor =
    messageType === "success"
      ? C.green
      : messageType === "error"
        ? C.coral
        : messageType === "warning"
          ? C.gold
          : C.lilac;

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={C.background}
      />

      {/* ATMOSPHERIC BACKGROUND */}

      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <LinearGradient
          colors={[T.gradientStart, C.background, C.background]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Görseldeki büyük ay */}
        <Animated.View
          style={[
            styles.glowOrb,
            {
              opacity: orbOpacity,
              transform: [
                { scale: orbScale },
                { translateY: orbTranslate },
              ],
            },
          ]}
        />

        <View style={styles.bottomGlow} />
      </View>

      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <AppLogo size={34} dark={true} showWordmark={false} />

          <View>
            <Text style={styles.brandName}>
              Darkstone Weather
            </Text>

            <Text style={styles.brandSubtitle}>
              WEATHER EXPERIENCE
            </Text>
          </View>
        </View>

        <View style={styles.stepIndicator}>
          <Text style={styles.stepIndicatorText}>
            0{step + 1}
          </Text>

          <Text style={styles.stepIndicatorDivider}>
            /
          </Text>

          <Text style={styles.stepIndicatorMuted}>
            03
          </Text>
        </View>
      </View>

      {/* PROGRESS */}

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${((step + 1) / 3) * 100}%`,
            },
          ]}
        />
      </View>

      {/* SCENE */}

      <Animated.View
        style={[
          styles.scene,
          {
            opacity: sceneOpacity,
            transform: [{ translateY: sceneY }],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.sceneContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 0 && (
            <WelcomeScene
              introOpacity={introOpacity}
              introY={introY}
            />
          )}

          {step === 1 && (
            <PreferencesScene
              unit={unit}
              setUnit={setUnit}
              themeMode={themeMode}
              setThemeMode={setThemeMode}
            />
          )}

          {step === 2 && (
            <LocationScene
              verifiedPlace={verifiedPlace}
              busy={busy}
              message={message}
              messageColor={messageColor}
              successScale={successScale}
              successOpacity={successOpacity}
              verifyLocation={verifyLocation}
            />
          )}
        </ScrollView>
      </Animated.View>

      {/* FOOTER */}

      <View style={styles.footer}>
        {step === 0 && (
          <PrimaryButton
            title="Deneyime Başla"
            onPress={() => changeStep(1)}
            icon="↗"
            disabled={busy}
          />
        )}

        {step === 1 && (
          <View style={styles.footerActions}>
            <SecondaryButton
              title="Geri"
              onPress={() => changeStep(0)}
              flex={0.75}
              disabled={busy}
            />

            <PrimaryButton
              title="Devam Et"
              onPress={() => changeStep(2)}
              flex={1.5}
              icon="→"
              disabled={busy}
            />
          </View>
        )}

        {step === 2 && (
          <>
            {verifiedPlace ? (
              <PrimaryButton
                title="Konumumu Onayla"
                onPress={() => finish(verifiedPlace)}
                disabled={busy}
                loading={busy}
                icon="✓"
              />
            ) : (
              <PrimaryButton
                title="Konumumu Bul"
                onPress={verifyLocation}
                disabled={busy}
                loading={busy}
                icon="⌖"
              />
            )}

            <SecondaryButton
              title="İstanbul ile devam et"
              onPress={() => finish(FALLBACK_CITY)}
              disabled={busy}
            />

            <Pressable
              onPress={() => changeStep(1)}
              disabled={busy}
              style={styles.backLink}
            >
              <Text style={styles.backLinkText}>
                ← Tercihlerime dön
              </Text>
            </Pressable>
          </>
        )}

        <Text style={styles.footerCaption}>
          GÖKYÜZÜNE BİR BAKIŞ
        </Text>
      </View>
    </View>
  );
}

// ==================================================
// WELCOME SCENE
// ==================================================

function WelcomeScene({
  introOpacity,
  introY,
}) {
  const [cloudFloat] = useState(() => new Animated.Value(0));

  const [sunPulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const cloudAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudFloat, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),

        Animated.timing(cloudFloat, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const sunAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sunPulse, {
          toValue: 1.08,
          duration: 2400,
          useNativeDriver: true,
        }),

        Animated.timing(sunPulse, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    );

    cloudAnimation.start();
    sunAnimation.start();

    return () => {
      cloudAnimation.stop();
      sunAnimation.stop();
    };
  }, [cloudFloat, sunPulse]);

  const cloudTranslate = cloudFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -13],
  });

  return (
    <View style={styles.welcome}>
      {/* HERO ILLUSTRATION: altın güneş + mor cam bulut */}

      <View style={styles.skyArtwork}>
        <View style={styles.skyRingOuter} />
        <View style={styles.skyRingInner} />

        <View style={styles.heroSunGlow} />

        <Animated.View
          style={[
            styles.heroSun,
            {
              transform: [{ scale: sunPulse }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.heroCloud,
            {
              transform: [
                { translateY: cloudTranslate },
              ],
            },
          ]}
        >
          <View style={styles.cloudPartOne} />
          <View style={styles.cloudPartTwo} />
          <View style={styles.cloudPartThree} />
        </Animated.View>

        <View style={styles.skyStarOne} />
        <View style={styles.skyStarTwo} />
        <View style={styles.skyStarThree} />
      </View>

      {/* HERO COPY (sola hizalı, görseldeki gibi) */}

      <Animated.View
        style={{
          opacity: introOpacity,
          transform: [{ translateY: introY }],
          alignItems: "flex-start",
          alignSelf: "stretch",
        }}
      >
        <Text style={styles.eyebrow}>
          ≋  HAVA DURUMUNA YENİ BİR BAKIŞ
        </Text>

        <Text style={styles.heroTitle}>
          Gökyüzü{"\n"}
          <Text style={styles.heroTitleAccent}>
            hep yanında.
          </Text>
        </Text>

        <Text style={styles.heroDescription}>
          Yaşadığın anın havasını keşfet.
          {"\n"}
          Sade, anlaşılır ve sana özel.
        </Text>

        <View style={styles.featureLine}>
          <Feature label="Anlık hava" />

          <View style={styles.featureDivider} />

          <Feature label="7 günlük tahmin" />

          <View style={styles.featureDivider} />

          <Feature label="Sade deneyim" />
        </View>
      </Animated.View>
    </View>
  );
}

// ==================================================
// PREFERENCES SCENE
// ==================================================

function PreferencesScene({
  unit,
  setUnit,
  themeMode,
  setThemeMode,
}) {
  return (
    <View style={styles.preferences}>
      <View style={styles.sceneHeading}>
        <Text style={styles.eyebrow}>
          SANA ÖZEL DENEYİM
        </Text>

        <Text style={styles.sceneTitle}>
          Nasıl görmek{"\n"}istersin?
        </Text>

        <Text style={styles.sceneDescription}>
          Küçük tercihlerin, daha kişisel bir deneyim yaratır.
        </Text>
      </View>

      {/* UNIT */}

      <View style={styles.preferenceGroup}>
        <View style={styles.groupHeading}>
          <Text style={styles.groupTitle}>
            Sıcaklık birimi
          </Text>

          <Text style={styles.groupHint}>
            01 / 02
          </Text>
        </View>

        <View style={styles.selectionRow}>
          <SelectionCard
            selected={unit === "metric"}
            onPress={() => setUnit("metric")}
            symbol="°C"
            title="Santigrat"
            subtitle="Celsius"
          />

          <SelectionCard
            selected={unit === "imperial"}
            onPress={() => setUnit("imperial")}
            symbol="°F"
            title="Fahrenheit"
            subtitle="Fahrenheit"
          />
        </View>
      </View>

      {/* THEME */}

      <View style={styles.preferenceGroup}>
        <View style={styles.groupHeading}>
          <Text style={styles.groupTitle}>
            Görünüm
          </Text>

          <Text style={styles.groupHint}>
            02 / 02
          </Text>
        </View>

        <View style={styles.selectionRow}>
          <ThemeSelection
            selected={themeMode === "light"}
            onPress={() => setThemeMode("light")}
            mode="light"
          />

          <ThemeSelection
            selected={themeMode === "dark"}
            onPress={() => setThemeMode("dark")}
            mode="dark"
          />
        </View>
      </View>

      <Text style={styles.preferenceNote}>
        Bu tercihleri istediğin zaman ayarlardan değiştirebilirsin.
      </Text>
    </View>
  );
}

// ==================================================
// LOCATION SCENE
// ==================================================

function LocationScene({
  verifiedPlace,
  busy,
  message,
  messageColor,
  successScale,
  successOpacity,
  verifyLocation,
}) {
  return (
    <View style={styles.locationScene}>
      {/* LOCATION ARTWORK */}

      <View style={styles.locationArtwork}>
        <View style={styles.locationOrbitOne} />
        <View style={styles.locationOrbitTwo} />

        <View style={styles.locationCore}>
          <Text style={styles.locationPin}>
            ⌖
          </Text>
        </View>

        <View style={styles.locationPulseDot} />
      </View>

      {/* HEADING */}

      <View style={styles.sceneHeading}>
        <Text style={styles.eyebrow}>
          SON BİR ADIM
        </Text>

        <Text style={styles.sceneTitle}>
          Hangi gökyüzüne{"\n"}
          <Text style={styles.heroTitleAccent}>
            bakıyoruz?
          </Text>
        </Text>

        <Text style={styles.sceneDescription}>
          Bulunduğun konumu belirleyelim ve sana uygun hava durumu
          bilgisini gösterelim.
        </Text>
      </View>

      {/* LOCATION RESULT */}

      {verifiedPlace ? (
        <Animated.View
          style={[
            styles.verifiedCard,
            {
              opacity: successOpacity,
              transform: [{ scale: successScale }],
            },
          ]}
        >
          <View style={styles.verifiedIcon}>
            <Text style={styles.verifiedCheck}>
              ✓
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.verifiedLabel}>
              KONUM DOĞRULANDI
            </Text>

            <Text style={styles.verifiedName}>
              {verifiedPlace.name}
            </Text>

            <Text style={styles.verifiedCoordinates}>
              {verifiedPlace.latitude.toFixed(4)},{" "}
              {verifiedPlace.longitude.toFixed(4)}
            </Text>
          </View>
        </Animated.View>
      ) : (
        <View style={styles.locationInfo}>
          <Text style={styles.locationInfoIcon}>
            ◎
          </Text>

          <View style={{ flex: 1 }}>
            <Text style={styles.locationInfoTitle}>
              Konumunu kullan
            </Text>

            <Text style={styles.locationInfoDescription}>
              Şehrini belirlemek için konum izni gerekir.
            </Text>
          </View>
        </View>
      )}

      {/* MESSAGE */}

      {message ? (
        <View style={styles.messageContainer}>
          {busy ? (
            <ActivityIndicator
              color={C.lilac}
              size="small"
            />
          ) : (
            <View
              style={[
                styles.messageDot,
                { backgroundColor: messageColor },
              ]}
            />
          )}

          <Text style={styles.messageText}>
            {message}
          </Text>
        </View>
      ) : null}

      {/* RETRY */}

      {verifiedPlace && (
        <Pressable
          onPress={verifyLocation}
          disabled={busy}
          style={styles.retryLocation}
        >
          <Text style={styles.retryLocationText}>
            Konumu yeniden kontrol et
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ==================================================
// FEATURE COMPONENT
// ==================================================

function Feature({ label }) {
  return (
    <Text style={styles.featureText}>
      {label}
    </Text>
  );
}

// ==================================================
// SELECTION CARD
// ==================================================

function SelectionCard({
  selected,
  onPress,
  symbol,
  title,
  subtitle,
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.selectionCard,
        selected && styles.selectionCardActive,
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={styles.selectionTop}>
        <Text
          style={[
            styles.selectionSymbol,
            selected && { color: C.lilac },
          ]}
        >
          {symbol}
        </Text>

        <View
          style={[
            styles.selectionRadio,
            selected && styles.selectionRadioActive,
          ]}
        >
          {selected && (
            <View style={styles.selectionRadioDot} />
          )}
        </View>
      </View>

      <Text style={styles.selectionTitle}>
        {title}
      </Text>

      <Text style={styles.selectionSubtitle}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

// ==================================================
// THEME SELECTION
// ==================================================

function ThemeSelection({
  selected,
  onPress,
  mode,
}) {
  const light = mode === "light";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.themeSelection,
        selected && styles.themeSelectionActive,
        pressed && { opacity: 0.8 },
      ]}
    >
      <View
        style={[
          styles.themePreview,
          {
            backgroundColor: light
              ? "#F6F5FC"
              : "#0C0C14",
          },
        ]}
      >
        <View
          style={[
            styles.themePreviewTop,
            {
              backgroundColor: light
                ? "#FFFFFF"
                : "#2B2559",
            },
          ]}
        >
          <View
            style={[
              styles.themePreviewSun,
              {
                backgroundColor: light
                  ? "#E0A91F"
                  : C.gold,
              },
            ]}
          />

          <View
            style={[
              styles.themePreviewLine,
              {
                backgroundColor: light
                  ? "#D6D2F0"
                  : "#6A5CC8",
              },
            ]}
          />
        </View>

        <View style={styles.themePreviewBottom}>
          <View
            style={[
              styles.themePreviewSmall,
              {
                backgroundColor: light
                  ? "#FFFFFF"
                  : "#23233A",
              },
            ]}
          />

          <View
            style={[
              styles.themePreviewSmall,
              {
                backgroundColor: light
                  ? "#FFFFFF"
                  : "#23233A",
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.themeSelectionFooter}>
        <View style={{ flex: 1 }}>
          <Text style={styles.selectionTitle}>
            {light ? "Açık" : "Koyu"}
          </Text>

          <Text style={styles.selectionSubtitle}>
            {light ? "Gündüz" : "Gece"}
          </Text>
        </View>

        <View
          style={[
            styles.selectionRadio,
            selected && styles.selectionRadioActive,
          ]}
        >
          {selected && (
            <View style={styles.selectionRadioDot} />
          )}
        </View>
      </View>
    </Pressable>
  );
}

// ==================================================
// PRIMARY BUTTON
// ==================================================

function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  icon,
  flex,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.primaryButton,
        flex ? { flex } : null,

        pressed &&
          !disabled && {
            opacity: 0.85,
            transform: [{ scale: 0.985 }],
          },

        disabled && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <>
          <Text style={styles.primaryButtonText}>
            {title}
          </Text>

          {icon ? (
            <Text style={styles.primaryButtonIcon}>
              {icon}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

// ==================================================
// SECONDARY BUTTON
// ==================================================

function SecondaryButton({
  title,
  onPress,
  disabled,
  flex,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.secondaryButton,
        flex ? { flex } : null,
        pressed && !disabled && { opacity: 0.7 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={styles.secondaryButtonText}>
        {title}
      </Text>
    </Pressable>
  );
}

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
    paddingTop: 54,
  },

  // Üstten sarkan büyük ay
  glowOrb: {
    position: "absolute",
    top: -150,
    alignSelf: "center",
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: C.moon,
    shadowColor: C.moon,
    shadowOpacity: 0.8,
    shadowRadius: 100,
    elevation: 20,
  },

  bottomGlow: {
    position: "absolute",
    bottom: -150,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: C.primary,
    opacity: 0.1,
  },

  header: {
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  brandName: {
    color: C.white,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 2,
  },

  brandSubtitle: {
    color: C.muted,
    fontSize: 8,
    letterSpacing: 1.7,
    marginTop: 3,
  },

  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  stepIndicatorText: {
    color: C.white,
    fontSize: 14,
    fontWeight: "700",
  },

  stepIndicatorDivider: {
    color: "#4A4A66",
  },

  stepIndicatorMuted: {
    color: C.muted,
    fontSize: 13,
  },

  progressTrack: {
    height: 2,
    backgroundColor: "rgba(255,255,255,0.09)",
    marginHorizontal: 28,
    marginTop: 22,
    overflow: "hidden",
  },

  progressFill: {
    height: 2,
    backgroundColor: C.primary,
    borderRadius: 2,
  },

  scene: {
    flex: 1,
  },

  sceneContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 24,
  },

  welcome: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 10,
  },

  skyArtwork: {
    width: 300,
    height: 270,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },

  skyRingOuter: {
    position: "absolute",
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: "rgba(169,155,255,0.14)",
  },

  skyRingInner: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: "rgba(169,155,255,0.22)",
  },

  heroSun: {
    position: "absolute",
    width: 105,
    height: 105,
    borderRadius: 53,
    backgroundColor: C.sun,
    top: 40,
    right: 64,
    ...ELEVATION.glowWarm,
  },

  heroSunGlow: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    top: 12,
    right: 36,
    backgroundColor: "rgba(252,217,122,0.10)",
  },

  heroCloud: {
    position: "absolute",
    bottom: 72,
    left: 58,
    width: 175,
    height: 60,
  },

  // Koyu mor, buzlu cam hissi veren bulut
  cloudPartOne: {
    position: "absolute",
    width: 105,
    height: 48,
    borderRadius: 30,
    backgroundColor: "#4B4290",
    bottom: 0,
    left: 0,
  },

  cloudPartTwo: {
    position: "absolute",
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#6A5CC8",
    bottom: 8,
    left: 38,
  },

  cloudPartThree: {
    position: "absolute",
    width: 74,
    height: 52,
    borderRadius: 30,
    backgroundColor: "#3A3375",
    bottom: 0,
    right: 0,
  },

  skyStarOne: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.lilac,
    top: 68,
    left: 54,
  },

  skyStarTwo: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.white,
    top: 130,
    right: 45,
  },

  skyStarThree: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.gold,
    bottom: 55,
    right: 66,
  },

  // Altın sarısı küçük başlık (görseldeki ikon rengi)
  eyebrow: {
    color: C.gold,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2.5,
    marginBottom: 17,
  },

  heroTitle: {
    color: C.white,
    fontSize: 40,
    lineHeight: 48,
    fontWeight: "700",
    letterSpacing: -1.6,
    textAlign: "left",
  },

  heroTitleAccent: {
    color: C.lilac,
  },

  heroDescription: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "left",
    marginTop: 16,
  },

  featureLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    marginTop: 26,
    gap: 10,
    flexWrap: "wrap",
  },

  featureText: {
    color: "#CBD5E1",
    fontSize: 10,
    letterSpacing: 0.2,
  },

  featureDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: C.gold,
  },

  preferences: {
    flex: 1,
    paddingTop: 32,
  },

  sceneHeading: {
    marginBottom: 34,
  },

  sceneTitle: {
    color: C.white,
    fontSize: 36,
    lineHeight: 44,
    fontWeight: "700",
    letterSpacing: -1.5,
  },

  sceneDescription: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 13,
    maxWidth: 310,
  },

  preferenceGroup: {
    marginBottom: 30,
  },

  groupHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },

  groupTitle: {
    color: C.white,
    fontSize: 15,
    fontWeight: "600",
  },

  groupHint: {
    color: C.muted,
    fontSize: 10,
    letterSpacing: 1,
  },

  selectionRow: {
    flexDirection: "row",
    gap: 12,
  },

  selectionCard: {
    flex: 1,
    minHeight: 135,
    backgroundColor: GLASS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS_BORDER,
    borderRadius: RADIUS.lg,
    padding: 17,
    justifyContent: "space-between",
  },

  selectionCardActive: {
    backgroundColor: "rgba(124,108,240,0.16)",
    borderColor: C.primary,
    borderWidth: 1,
  },

  selectionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  selectionSymbol: {
    color: C.white,
    fontSize: 34,
    fontWeight: "600",
    letterSpacing: -1,
  },

  selectionTitle: {
    color: C.white,
    fontSize: 14,
    fontWeight: "600",
  },

  selectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    marginTop: 4,
  },

  selectionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#4A4A66",
    alignItems: "center",
    justifyContent: "center",
  },

  selectionRadioActive: {
    borderColor: C.primary,
    backgroundColor: C.primary,
  },

  selectionRadioDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },

  themeSelection: {
    flex: 1,
    backgroundColor: GLASS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS_BORDER,
    borderRadius: RADIUS.lg,
    padding: 11,
  },

  themeSelectionActive: {
    borderColor: C.primary,
    borderWidth: 1,
    backgroundColor: "rgba(124,108,240,0.14)",
  },

  themePreview: {
    height: 105,
    borderRadius: 13,
    padding: 8,
    gap: 7,
  },

  themePreviewTop: {
    height: 54,
    borderRadius: 8,
    padding: 8,
    justifyContent: "space-between",
  },

  themePreviewSun: {
    width: 15,
    height: 15,
    borderRadius: 8,
  },

  themePreviewLine: {
    width: "65%",
    height: 4,
    borderRadius: 2,
  },

  themePreviewBottom: {
    flexDirection: "row",
    gap: 6,
    flex: 1,
  },

  themePreviewSmall: {
    flex: 1,
    borderRadius: 5,
  },

  themeSelectionFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    paddingHorizontal: 4,
  },

  preferenceNote: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 2,
  },

  locationScene: {
    flex: 1,
    paddingTop: 18,
  },

  locationArtwork: {
    height: 205,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  locationOrbitOne: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: "rgba(169,155,255,0.16)",
  },

  locationOrbitTwo: {
    position: "absolute",
    width: 135,
    height: 135,
    borderRadius: 68,
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.25)",
  },

  locationCore: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    ...ELEVATION.glow,
  },

  locationPin: {
    color: C.white,
    fontSize: 47,
    fontWeight: "300",
  },

  locationPulseDot: {
    position: "absolute",
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: C.gold,
    top: 34,
    right: 85,
  },

  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    backgroundColor: GLASS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS_BORDER,
    borderRadius: RADIUS.lg,
  },

  locationInfoIcon: {
    color: C.gold,
    fontSize: 31,
  },

  locationInfoTitle: {
    color: C.white,
    fontSize: 14,
    fontWeight: "600",
  },

  locationInfoDescription: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 4,
  },

  verifiedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    padding: 18,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(6,78,59,0.22)",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.35)",
  },

  verifiedIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(52,211,153,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  verifiedCheck: {
    color: C.green,
    fontSize: 25,
    fontWeight: "700",
  },

  verifiedLabel: {
    color: C.green,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.4,
  },

  verifiedName: {
    color: C.white,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 5,
  },

  verifiedCoordinates: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },

  messageContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    paddingHorizontal: 3,
  },

  messageDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  messageText: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    flex: 1,
  },

  retryLocation: {
    alignSelf: "center",
    padding: 15,
  },

  retryLocationText: {
    color: C.lilac,
    fontSize: 12,
    fontWeight: "600",
  },

  footer: {
    paddingHorizontal: 28,
    paddingTop: 15,
    paddingBottom: 20,
    gap: 11,
    backgroundColor: "rgba(12,12,20,0.97)",
  },

  // Görseldeki mor "Continue" butonu
  primaryButton: {
    minHeight: 54,
    borderRadius: RADIUS.sm,
    backgroundColor: C.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
    gap: 13,
    shadowColor: C.primary,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  },

  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  primaryButtonIcon: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "600",
  },

  secondaryButton: {
    minHeight: 50,
    borderRadius: RADIUS.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS_BORDER,
    backgroundColor: GLASS,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 15,
  },

  secondaryButtonText: {
    color: "#E4E0FF",
    fontSize: 13,
    fontWeight: "600",
  },

  footerActions: {
    flexDirection: "row",
    gap: 10,
  },

  backLink: {
    alignItems: "center",
    paddingVertical: 8,
  },

  backLinkText: {
    color: C.muted,
    fontSize: 12,
  },

  footerCaption: {
    color: "#4A4A66",
    textAlign: "center",
    fontSize: 9,
    letterSpacing: 2.2,
    marginTop: 5,
  },
});