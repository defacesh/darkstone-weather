import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Modal,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  BackHandler,
  ActivityIndicator,
  StatusBar,
  Platform,
  Keyboard,
} from "react-native";
import LinearGradient from "../components/SafeGradient";
import { Ionicons } from "@expo/vector-icons";

import AppLogo from "../components/AppLogo";
import { requestForegroundLocationDetailed } from "../services/locationService";
import { searchCities } from "../services/cityService";
import { DARK_THEME, RADIUS, SPACING } from "../utils/theme";

const TOTAL_STEPS = 3;
const T = DARK_THEME.colors;

const UI = {
  canvas: "#070B12",
  card: "rgba(255,255,255,0.035)",
  cardActive: "rgba(255,255,255,0.08)",
  line: "rgba(255,255,255,0.09)",
  lineActive: "rgba(255,255,255,0.24)",
  ink: "#F4F6F9",
  sub: "rgba(244,246,249,0.68)",
  accent: T.primary || "#8AA7FF",
  accentTint: "rgba(138,167,255,0.12)",
  warm: T.tertiary || "#E8C374",
  ok: "#34D399",
  err: T.accentCoral || "#F87171",
  onLight: "#090D16",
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

function cleanPart(value) {
  return typeof value === "string" ? value.trim() : "";
}

function deriveCityAndDistrict(place, fallbackName) {
  const explicitCity = cleanPart(place?.city);
  const explicitDistrict = cleanPart(place?.district);

  if (explicitCity || explicitDistrict) {
    return {
      city: explicitCity || explicitDistrict || fallbackName,
      district: explicitDistrict || "",
    };
  }

  const rawName = cleanPart(fallbackName);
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

function formatFullPlaceTitle(place) {
  if (!place) return null;

  const neighborhood = cleanPart(
    place.neighborhood || place.subLocality || place.districtArea
  );
  const district = cleanPart(place.district);
  const city = cleanPart(place.city);
  const name = cleanPart(place.name);

  const parts = [];
  const pushUnique = (val) => {
    if (!val) return;
    const norm = val.toLocaleLowerCase("tr");
    if (!parts.some((p) => p.toLocaleLowerCase("tr") === norm)) {
      parts.push(val);
    }
  };

  if (neighborhood) pushUnique(neighborhood);
  if (district && district.toLocaleLowerCase("tr") !== "merkez") {
    pushUnique(district);
  }
  if (city) {
    pushUnique(city);
  } else if (name) {
    pushUnique(name);
  }

  return parts.length > 0 ? parts.join(" / ") : name || "Mevcut Konum";
}

function formatPlaceMeta(place) {
  if (!place) return "Konumun sadece sana özel tahmin için kullanılır.";

  const bits = [];
  const plate = cleanPart(place.plate);
  const region = cleanPart(place.region || place.country);
  if (plate) bits.push(`${plate} Plaka`);
  if (region) bits.push(region);
  bits.push(
    `${Number(place.latitude).toFixed(4)}, ${Number(place.longitude).toFixed(4)}`
  );

  return bits.join(" · ");
}

export default function OnboardingScreen({
  settings,
  onUpdateSettings,
  onFinish,
}) {
  const [step, setStep] = useState(0);
  const [unit, setUnit] = useState(
    settings?.unit === "imperial" ? "imperial" : "metric"
  );
  const [themeMode, setThemeMode] = useState(
    settings?.themeMode === "light" ? "light" : "dark"
  );
  const [verifiedPlace, setVerifiedPlace] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const transitioningRef = useRef(false);

  const stepOpacity = useRef(new Animated.Value(1)).current;
  const stepY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestSeqRef.current += 1;
    };
  }, []);

  const goToStep = useCallback(
    (nextStep) => {
      if (
        busy ||
        transitioningRef.current ||
        nextStep === step ||
        nextStep < 0 ||
        nextStep >= TOTAL_STEPS
      ) {
        return;
      }

      transitioningRef.current = true;
      const dir = nextStep > step ? 1 : -1;

      Animated.parallel([
        Animated.timing(stepOpacity, {
          toValue: 0,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(stepY, {
          toValue: dir * -10,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished || !mountedRef.current) {
          transitioningRef.current = false;
          return;
        }

        setStep(nextStep);
        setStatus(null);
        setVerifiedPlace(null);
        stepY.setValue(dir * 12);

        Animated.parallel([
          Animated.timing(stepOpacity, {
            toValue: 1,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(stepY, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          transitioningRef.current = false;
        });
      });
    },
    [busy, step, stepOpacity, stepY]
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (busy || transitioningRef.current) return true;
      if (step > 0) {
        goToStep(step - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step, busy, searchOpen, goToStep]);

  const verifyLocation = useCallback(async () => {
    if (busy) return;
    const reqId = ++requestSeqRef.current;

    setBusy(true);
    setVerifiedPlace(null);
    setStatus({ type: "info", text: "Bulunduğun yer alınıyor..." });

    try {
      const response = await requestForegroundLocationDetailed();
      if (!mountedRef.current || reqId !== requestSeqRef.current) return;

      if (response.status !== "granted" || !response.location) {
        const map = {
          denied: "Sorun değil, aşağıdan şehrini kolayca arayabilirsin.",
          unavailable:
            "Konum servisi kapalı. Aramadan dilediğin şehri seçebilirsin.",
          timeout: "Biraz uzun sürdü. Tekrar dene ya da şehrini ara.",
          error: "Konumu alamadık. Dilersen aramadan şehrini seçebilirsin.",
        };
        setStatus({
          type: response.status === "denied" ? "warning" : "error",
          text:
            map[response.status] ||
            "Aramadan şehrini seçerek hemen başlayabilirsin.",
        });
        return;
      }

      const place = response.location;
      const lat = Number(place.latitude ?? place.coords?.latitude);
      const lon = Number(place.longitude ?? place.coords?.longitude);
      if (!isValidCoord(lat, lon)) {
        throw new Error("Geçersiz koordinat");
      }

      const name = cleanPart(place.name) || "Mevcut Konum";
      const { city, district } = deriveCityAndDistrict(place, name);

      setVerifiedPlace({
        ...place,
        name,
        city,
        district,
        latitude: lat,
        longitude: lon,
        type: "gps",
        source: "gps",
      });
      setStatus({
        type: "success",
        text: "Hazırsın! Konumun başarıyla bulundu.",
      });
    } catch {
      if (!mountedRef.current || reqId !== requestSeqRef.current) return;
      setStatus({
        type: "error",
        text: "Konumu alamadık. Dilersen aramadan şehrini seçebilirsin.",
      });
    } finally {
      if (mountedRef.current && reqId === requestSeqRef.current) {
        setBusy(false);
      }
    }
  }, [busy]);

  const handlePickedSearchCity = useCallback((item) => {
    if (!item || !isValidCoord(item.latitude, item.longitude)) return;

    requestSeqRef.current += 1;
    setBusy(false);
    setVerifiedPlace({
      name: item.type === "city" ? item.city : item.district || item.name,
      city: item.city,
      district: item.district || "Merkez",
      plate: item.plate || "",
      region: item.region || item.country || "",
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      type: item.type || "city",
      source: "manual",
    });
    setStatus({
      type: "success",
      text: "Seçildi! Şimdi hava durumuna geçebilirsin.",
    });
    setSearchOpen(false);
  }, []);

  const finishOnboarding = useCallback(
    async (city) => {
      if (busy) return;
      const lat = Number(city?.latitude);
      const lon = Number(city?.longitude);
      if (!isValidCoord(lat, lon)) {
        setStatus({
          type: "error",
          text: "Devam etmek için bir şehir seçebilirsin.",
        });
        return;
      }

      setBusy(true);
      setStatus(null);

      try {
        if (typeof onUpdateSettings !== "function") {
          throw new Error("onUpdateSettings eksik");
        }

        const saved = await onUpdateSettings({
          ...(settings || {}),
          onboardingCompleted: true,
          selectedCity: { ...city, latitude: lat, longitude: lon },
          unit,
          themeMode,
        });

        if (saved === false) {
          throw new Error("Kayıt başarısız");
        }

        if (mountedRef.current) {
          await onFinish?.();
        }
      } catch {
        if (mountedRef.current) {
          setStatus({
            type: "error",
            text: "Ayarlar kaydedilemedi. Lütfen tekrar dene.",
          });
        }
      } finally {
        if (mountedRef.current) {
          setBusy(false);
        }
      }
    },
    [busy, onFinish, onUpdateSettings, settings, themeMode, unit]
  );

  const summary = useMemo(
    () =>
      `${unit === "imperial" ? "°F" : "°C"} · ${
        themeMode === "light" ? "Açık" : "Koyu"
      }`,
    [unit, themeMode]
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={UI.canvas} />

      <LinearGradient
        pointerEvents="none"
        colors={["#0F172A", UI.canvas, "#05080F"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerLabel}>Başlangıç</Text>
        <Text style={styles.stepIndex}>
          {step + 1} / {TOTAL_STEPS}
        </Text>
      </View>

      {/* BODY */}
      <Animated.View
        style={[
          styles.body,
          { opacity: stepOpacity, transform: [{ translateY: stepY }] },
        ]}
      >
        {step === 0 && <WelcomeStep summary={summary} />}
        {step === 1 && (
          <PreferencesStep
            unit={unit}
            setUnit={setUnit}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
          />
        )}
        {step === 2 && (
          <LocationStep
            verifiedPlace={verifiedPlace}
            busy={busy}
            status={status}
            onRetry={verifyLocation}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
      </Animated.View>

      {/* FOOTER */}
      <View style={styles.footer}>
        {step === 0 && (
          <PrimaryButton
            label="Hemen Başla"
            onPress={() => goToStep(1)}
            disabled={busy}
          />
        )}

        {step === 1 && (
          <View style={styles.footerRow}>
            <SecondaryButton
              label="Geri"
              onPress={() => goToStep(0)}
              disabled={busy}
              style={{ flex: 0.6 }}
            />
            <PrimaryButton
              label="Devam Et"
              onPress={() => goToStep(2)}
              disabled={busy}
              style={{ flex: 1.4 }}
            />
          </View>
        )}

        {step === 2 && (
          <>
            <PrimaryButton
              label={verifiedPlace ? "Uygulamaya Geç" : "Konumumu Bul"}
              loading={busy}
              disabled={busy}
              onPress={() =>
                verifiedPlace
                  ? finishOnboarding(verifiedPlace)
                  : verifyLocation()
              }
            />

            <SecondaryButton
              label="Başka bir il veya ilçe ara"
              icon="search"
              disabled={busy}
              onPress={() => setSearchOpen(true)}
            />

            <Pressable
              onPress={() => goToStep(1)}
              disabled={busy}
              style={styles.backLink}
            >
              <Text style={styles.backLinkText}>Tercihlere dön</Text>
            </Pressable>
          </>
        )}
      </View>

      <OnboardingCitySearchModal
        visible={searchOpen}
        selectedPlace={verifiedPlace}
        onClose={() => setSearchOpen(false)}
        onSelect={handlePickedSearchCity}
      />
    </View>
  );
}

function WelcomeStep({ summary }) {
  const logoEnter = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(logoEnter, {
      toValue: 1,
      damping: 18,
      stiffness: 170,
      mass: 0.9,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [logoEnter, breathe]);

  const logoScale = Animated.multiply(
    logoEnter.interpolate({
      inputRange: [0, 1],
      outputRange: [0.86, 1],
    }),
    breathe.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.035],
    })
  );

  const haloScale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.12],
  });

  const haloOpacity = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.5],
  });

  return (
    <View style={styles.step}>
      <View style={styles.heroCenter}>
        <View style={styles.heroLogoStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.heroHalo,
              {
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.heroLogoRing,
              {
                opacity: logoEnter,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <AppLogo size={136} dark showWordmark={false} />
          </Animated.View>
        </View>

        <Text style={styles.welcomeTag}>Hoş geldin</Text>
        <Text style={styles.heroAppName}>Darkstone Weather</Text>
        <Text style={styles.subtitleCenter}>
          Anlık, saatlik ve 7 günlük tahminler her an cebinde. Birkaç saniyede
          sana özel hale getirelim.
        </Text>
      </View>

      <View style={styles.table}>
        <TableRow label="Kapsam" value="Anlık · Saatlik · 7 Gün" />
        <TableRow label="Görünüm" value={summary} />
        <TableRow label="Konum" value="Otomatik veya 81 il" last />
      </View>
    </View>
  );
}

function TableRow({ label, value, last }) {
  return (
    <View style={[styles.tableRow, !last && styles.tableDivider]}>
      <Text style={styles.tableLabel}>{label}</Text>
      <Text style={styles.tableValue}>{value}</Text>
    </View>
  );
}

function PreferencesStep({ unit, setUnit, themeMode, setThemeMode }) {
  const isImperial = unit === "imperial";
  const isLight = themeMode === "light";

  const previewTemp = isImperial ? "72°F" : "22°C";
  const previewFeels = isImperial ? "Hissedilen 70°F" : "Hissedilen 21°C";
  const previewMeta = isImperial
    ? "Rüzgar 11 mph · Nem %58"
    : "Rüzgar 18 km/s · Nem %58";

  const themePulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    themePulse.setValue(0.85);
    Animated.timing(themePulse, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [unit, themeMode, themePulse]);

  return (
    <View style={styles.step}>
      <Text style={styles.title}>Sana göre</Text>
      <Text style={styles.subtitle}>
        Dokun ve farkı yukarıdaki kartta anında gör.
      </Text>

      <Animated.View
        style={[
          styles.previewCard,
          isLight ? styles.previewCardLight : styles.previewCardDark,
          { opacity: themePulse },
        ]}
      >
        <View style={styles.previewTop}>
          <View>
            <Text
              style={[
                styles.previewCity,
                isLight && styles.previewTextDark,
              ]}
            >
              İstanbul
            </Text>
            <Text
              style={[
                styles.previewSub,
                isLight && styles.previewSubDark,
              ]}
            >
              {isLight ? "Açık tema" : "Koyu tema"} · {isImperial ? "°F" : "°C"}
            </Text>
          </View>
          <Ionicons
            name={isLight ? "sunny" : "moon"}
            size={24}
            color={isLight ? "#D97706" : UI.warm}
          />
        </View>

        <View style={styles.previewBottom}>
          <Text
            style={[
              styles.previewTemp,
              isLight && styles.previewTextDark,
            ]}
          >
            {previewTemp}
          </Text>
          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={[
                styles.previewFeels,
                isLight && styles.previewTextDark,
              ]}
            >
              {previewFeels}
            </Text>
            <Text
              style={[
                styles.previewMeta,
                isLight && styles.previewSubDark,
              ]}
            >
              {previewMeta}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sıcaklık nasıl görünsün?</Text>
        <View style={styles.choiceGrid}>
          <ChoiceTile
            active={!isImperial}
            symbol="°C"
            title="Santigrat"
            hint="km/s · hPa"
            accentColor={UI.accent}
            activeTint={UI.accentTint}
            onPress={() => setUnit("metric")}
          />
          <ChoiceTile
            active={isImperial}
            symbol="°F"
            title="Fahrenheit"
            hint="mph · inHg"
            accentColor={UI.warm}
            activeTint="rgba(232,195,116,0.14)"
            onPress={() => setUnit("imperial")}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Hangi atmosfer daha iyi?</Text>
        <View style={styles.choiceGrid}>
          <ChoiceTile
            active={!isLight}
            icon="moon"
            title="Koyu"
            hint="Göz yormayan gece"
            accentColor={UI.accent}
            activeTint={UI.accentTint}
            onPress={() => setThemeMode("dark")}
          />
          <ChoiceTile
            active={isLight}
            icon="sunny"
            title="Açık"
            hint="Ferah gündüz"
            accentColor={UI.warm}
            activeTint="rgba(232,195,116,0.14)"
            onPress={() => setThemeMode("light")}
          />
        </View>
      </View>
    </View>
  );
}

function ChoiceTile({
  active,
  icon,
  symbol,
  title,
  hint,
  accentColor,
  activeTint,
  onPress,
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.choiceTile,
        active && {
          backgroundColor: activeTint || UI.cardActive,
          borderColor: accentColor,
          borderWidth: 1.5,
        },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.choiceTop}>
        {icon ? (
          <Ionicons
            name={icon}
            size={20}
            color={active ? accentColor : UI.sub}
          />
        ) : (
          <Text
            style={[
              styles.choiceSymbol,
              active && { color: accentColor },
            ]}
          >
            {symbol}
          </Text>
        )}
        <View
          style={[
            styles.radioDot,
            active && { borderColor: accentColor, backgroundColor: accentColor },
          ]}
        />
      </View>
      <View>
        <Text style={[styles.choiceTitle, active && { color: UI.ink }]}>
          {title}
        </Text>
        <Text style={styles.choiceHint}>{hint}</Text>
      </View>
    </Pressable>
  );
}

function LocationStep({
  verifiedPlace,
  busy,
  status,
  onRetry,
  onOpenSearch,
}) {
  const radarAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(radarAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [radarAnim]);

  const pingScale = radarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1.9],
  });

  const pingOpacity = radarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0],
  });

  const statusColor =
    status?.type === "success"
      ? UI.ok
      : status?.type === "error"
        ? UI.err
        : status?.type === "warning"
          ? UI.warm
          : UI.accent;

  const displayName = formatFullPlaceTitle(verifiedPlace);
  const metaText = formatPlaceMeta(verifiedPlace);

  return (
    <View style={styles.step}>
      <Text style={styles.title}>Şehrini seç</Text>
      <Text style={styles.subtitle}>
        Bulunduğun yerin havasını anında gösterelim. Dilersen arama ile başka
        bir yer seçebilirsin.
      </Text>

      <View
        style={[
          styles.radarStage,
          verifiedPlace && styles.radarStageActive,
        ]}
      >
        <View style={styles.radarVisual}>
          {!verifiedPlace && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.radarPing,
                {
                  borderColor: busy ? UI.accent : UI.warm,
                  opacity: pingOpacity,
                  transform: [{ scale: pingScale }],
                },
              ]}
            />
          )}
          <View
            style={[
              styles.radarCore,
              verifiedPlace && styles.radarCoreActive,
            ]}
          >
            <Ionicons
              name={
                verifiedPlace
                  ? "checkmark"
                  : busy
                    ? "radio-outline"
                    : "navigate"
              }
              size={22}
              color={verifiedPlace ? UI.onLight : UI.ink}
            />
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.radarTag,
              { color: verifiedPlace ? UI.ok : UI.accent },
            ]}
          >
            {verifiedPlace
              ? verifiedPlace.source === "manual"
                ? "HARİKA SEÇİM"
                : "KONUMUN BULUNDU"
              : busy
                ? "KONUMUN BULUNUYOR"
                : "TEK DOKUNUŞLA BUL"}
          </Text>
          <Text numberOfLines={2} style={styles.locationTitle}>
            {displayName || "Şehrini belirleyelim"}
          </Text>
          <Text numberOfLines={2} style={styles.locationCoords}>
            {metaText}
          </Text>
        </View>

        {verifiedPlace && (
          <Pressable
            onPress={
              verifiedPlace.source === "manual" ? onOpenSearch : onRetry
            }
            disabled={busy}
            hitSlop={10}
            style={styles.changeBtn}
          >
            <Text style={styles.changeBtnText}>Değiştir</Text>
          </Pressable>
        )}
      </View>

      {status?.text ? (
        <View style={styles.statusRow}>
          {busy ? (
            <ActivityIndicator size="small" color={UI.accent} />
          ) : (
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          )}
          <Text style={styles.statusText}>{status.text}</Text>
        </View>
      ) : null}
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled, loading, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        styles.btnPrimary,
        style,
        pressed && !disabled && { opacity: 0.88 },
        disabled && { opacity: 0.45 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={UI.onLight} />
      ) : (
        <Text style={styles.btnPrimaryText}>{label}</Text>
      )}
    </Pressable>
  );
}

function SecondaryButton({ label, icon, onPress, disabled, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        styles.btnSecondary,
        style,
        pressed && !disabled && { opacity: 0.78 },
        disabled && { opacity: 0.45 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={UI.ink} /> : null}
      <Text style={styles.btnSecondaryText}>{label}</Text>
    </Pressable>
  );
}

function OnboardingCitySearchModal({
  visible,
  selectedPlace,
  onClose,
  onSelect,
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!visible) {
      setQuery("");
      setFocused(false);
    }
  }, [visible]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return searchCities(trimmed, 40);
  }, [query]);

  const handlePick = useCallback(
    (item) => {
      Keyboard.dismiss();
      onSelect?.(item);
    },
    [onSelect]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalScreen}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.modalClose}>
            <Ionicons name="close" size={20} color={UI.ink} />
          </Pressable>
          <Text style={styles.modalTitle}>Şehir ara</Text>
        </View>

        <View style={styles.modalSearchWrap}>
          <View
            style={[
              styles.modalSearchBox,
              (focused || query.trim().length > 0) && {
                borderColor: UI.lineActive,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={UI.sub} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="İl, ilçe veya plaka yaz..."
              placeholderTextColor={UI.sub}
              style={styles.modalInput}
              autoFocus
              autoCorrect={false}
              autoCapitalize="words"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={UI.sub} />
              </Pressable>
            )}
          </View>
        </View>

        {query.trim().length === 0 ? (
          <View style={styles.modalEmpty}>
            <Text style={styles.modalEmptyTitle}>Nereye bakalım?</Text>
            <Text style={styles.modalEmptyCopy}>
              81 il ve tüm ilçeler arasında hızlıca ara.
            </Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item, idx) =>
              `${item.id || item.plate || "loc"}-${item.name}-${idx}`
            }
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalList}
            ListEmptyComponent={
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyTitle}>Bulunamadı</Text>
                <Text style={styles.modalEmptyCopy}>
                  “{query.trim()}” için sonuç yok. Farklı bir yazım dene.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isSelected =
                selectedPlace?.city === item.city &&
                (selectedPlace?.district || "Merkez") ===
                  (item.district || "Merkez");

              return (
                <Pressable
                  onPress={() => handlePick(item)}
                  style={({ pressed }) => [
                    styles.modalRow,
                    isSelected && styles.modalRowActive,
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={styles.modalRowTitle}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={1} style={styles.modalRowSub}>
                      {item.subtitle ||
                        (item.type === "city" ? "İl" : item.city)}
                    </Text>
                  </View>
                  {isSelected ? (
                    <Ionicons name="checkmark" size={18} color={UI.accent} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: UI.canvas,
    paddingTop: Platform.OS === "ios" ? 56 : 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
  },
  headerLabel: {
    color: UI.sub,
    fontSize: 14,
    fontWeight: "500",
  },
  stepIndex: {
    color: UI.sub,
    fontSize: 14,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  step: {
    gap: 16,
  },
  heroCenter: {
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  heroLogoStage: {
    width: 184,
    height: 184,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  heroHalo: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 52,
    backgroundColor: UI.accentTint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(138,167,255,0.28)",
  },
  heroLogoRing: {
    padding: 10,
    borderRadius: 42,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.lineActive,
  },
  welcomeTag: {
    color: UI.accent,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  heroAppName: {
    color: UI.ink,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -0.9,
    textAlign: "center",
  },
  subtitleCenter: {
    color: UI.sub,
    fontSize: 15.5,
    lineHeight: 22.5,
    textAlign: "center",
    maxWidth: 310,
    marginTop: 2,
  },
  title: {
    color: UI.ink,
    fontSize: 38,
    lineHeight: 44,
    fontWeight: "600",
    letterSpacing: -1.1,
  },
  subtitle: {
    color: UI.sub,
    fontSize: 15.5,
    lineHeight: 23,
  },
  previewCard: {
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewCardDark: {
    backgroundColor: "rgba(138,167,255,0.08)",
    borderColor: "rgba(138,167,255,0.26)",
  },
  previewCardLight: {
    backgroundColor: "#E9EEF6",
    borderColor: "rgba(255,255,255,0.85)",
  },
  previewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  previewCity: {
    color: UI.ink,
    fontSize: 16,
    fontWeight: "600",
  },
  previewSub: {
    color: UI.sub,
    fontSize: 13,
    marginTop: 2,
  },
  previewBottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  previewTemp: {
    color: UI.ink,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: "600",
    letterSpacing: -1.2,
    fontVariant: ["tabular-nums"],
  },
  previewFeels: {
    color: UI.ink,
    fontSize: 14,
    fontWeight: "500",
  },
  previewMeta: {
    color: UI.sub,
    fontSize: 13,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  previewTextDark: {
    color: "#0C1322",
  },
  previewSubDark: {
    color: "rgba(12,19,34,0.72)",
  },
  table: {
    marginTop: 6,
    borderRadius: RADIUS.lg,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  tableDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: UI.line,
  },
  tableLabel: {
    color: UI.sub,
    fontSize: 14,
  },
  tableValue: {
    color: UI.ink,
    fontSize: 14.5,
    fontWeight: "500",
  },
  section: {
    marginTop: 4,
    gap: 8,
  },
  sectionTitle: {
    color: UI.sub,
    fontSize: 13.5,
    fontWeight: "500",
  },
  choiceGrid: {
    flexDirection: "row",
    gap: 10,
  },
  choiceTile: {
    flex: 1,
    minHeight: 96,
    padding: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
    justifyContent: "space-between",
  },
  choiceTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  choiceSymbol: {
    color: UI.ink,
    fontSize: 19,
    fontWeight: "700",
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.28)",
  },
  choiceTitle: {
    color: UI.sub,
    fontSize: 15,
    fontWeight: "600",
  },
  choiceHint: {
    color: UI.sub,
    fontSize: 13,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  radarStage: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 6,
    padding: 16,
    borderRadius: RADIUS.lg,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
  },
  radarStageActive: {
    backgroundColor: "rgba(52,211,153,0.08)",
    borderColor: "rgba(52,211,153,0.4)",
  },
  radarVisual: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  radarPing: {
    position: "absolute",
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
  },
  radarCore: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.accentTint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  radarCoreActive: {
    backgroundColor: UI.ok,
    borderColor: UI.ok,
  },
  radarTag: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  locationTitle: {
    color: UI.ink,
    fontSize: 16.5,
    fontWeight: "600",
    lineHeight: 22,
    marginTop: 2,
  },
  locationCoords: {
    color: UI.sub,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
    fontVariant: ["tabular-nums"],
  },
  changeBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: UI.cardActive,
  },
  changeBtnText: {
    color: UI.ink,
    fontSize: 13,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    color: UI.sub,
    fontSize: 14,
    flex: 1,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
    gap: 10,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  btn: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
  },
  btnPrimary: {
    backgroundColor: UI.ink,
  },
  btnSecondary: {
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
  },
  btnPrimaryText: {
    color: UI.onLight,
    fontSize: 15.5,
    fontWeight: "600",
  },
  btnSecondaryText: {
    color: UI.ink,
    fontSize: 14.5,
    fontWeight: "500",
  },
  backLink: {
    alignItems: "center",
    paddingVertical: 8,
  },
  backLinkText: {
    color: UI.sub,
    fontSize: 14,
  },
  modalScreen: {
    flex: 1,
    backgroundColor: UI.canvas,
    paddingTop: Platform.OS === "ios" ? 20 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    color: UI.ink,
    fontSize: 18,
    fontWeight: "600",
  },
  modalSearchWrap: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  modalSearchBox: {
    height: 48,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
    backgroundColor: UI.card,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalInput: {
    flex: 1,
    color: UI.ink,
    fontSize: 15.5,
    paddingVertical: 0,
  },
  modalList: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 32,
    gap: 8,
  },
  modalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: UI.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.line,
  },
  modalRowActive: {
    backgroundColor: UI.cardActive,
    borderColor: UI.lineActive,
  },
  modalRowTitle: {
    color: UI.ink,
    fontSize: 15.5,
    fontWeight: "500",
  },
  modalRowSub: {
    color: UI.sub,
    fontSize: 13,
    marginTop: 2,
  },
  modalEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 6,
  },
  modalEmptyTitle: {
    color: UI.ink,
    fontSize: 17,
    fontWeight: "600",
  },
  modalEmptyCopy: {
    color: UI.sub,
    fontSize: 14,
    textAlign: "center",
  },
});