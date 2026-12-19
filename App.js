import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  StatusBar,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Alert,
  Image,
  BackHandler,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
} from "@expo-google-fonts/outfit";

import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import OnboardingScreen from "./src/screens/OnboardingScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SearchScreen from "./src/screens/SearchScreen";
import SettingsScreen from "./src/screens/SettingsScreen";

import {
  getAppSettings,
  saveAppSettings,
} from "./src/services/storageService";

import {
  requestForegroundLocationDetailed,
} from "./src/services/locationService";

import {
  LIGHT_THEME,
  DARK_THEME,
  SPACING,
  TYPOGRAPHY,
} from "./src/utils/theme";

import {
  DEFAULT_SETTINGS,
  getDefaultSettings,
  isValidCoordinates,
  normalizeCity,
  normalizeSettings,
} from "./src/utils/settings";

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
    city: rawName || "Mevcut konumum",
    district: "",
  };
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
  });
  const fontsReady = fontsLoaded || Boolean(fontError);

  const [ready, setReady] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeScreen, setActiveScreen] = useState("home");
  const [returnToSettings, setReturnToSettings] = useState(false);

  const [settings, setSettings] = useState(() => getDefaultSettings());
  const [locationLoading, setLocationLoading] = useState(false);

  const settingsRef = useRef(getDefaultSettings());
  const mountedRef = useRef(true);
  const autoLocationRanRef = useRef(false);

  const [loadingOpacity] = useState(() => new Animated.Value(0));
  const [loadingScale] = useState(() => new Animated.Value(0.92));

  const activeTheme =
    settings.themeMode === "light" ? LIGHT_THEME : DARK_THEME;
  const isDark = activeTheme.mode === "dark";
  const colors = activeTheme.colors;

  const updateSettings = useCallback(async (patch) => {
    if (!patch || typeof patch !== "object") {
      return false;
    }

    const nextSettings = normalizeSettings({
      ...settingsRef.current,
      ...patch,
      selectedCity:
        patch.selectedCity !== undefined
          ? normalizeCity(patch.selectedCity, settingsRef.current.selectedCity)
          : settingsRef.current.selectedCity,
    });

    settingsRef.current = nextSettings;

    if (mountedRef.current) {
      setSettings(nextSettings);
    }

    try {
      const saved = await saveAppSettings(nextSettings);
      if (!saved) {
        throw new Error("saveAppSettings false döndü");
      }
      return true;
    } catch (error) {
      console.warn("Ayarlar kaydedilemedi:", error);
      return false;
    }
  }, []);

  const handleUseCurrentLocation = useCallback(
    async ({ silent = false } = {}) => {
      if (locationLoading) return;

      setLocationLoading(true);

      try {
        const result = await requestForegroundLocationDetailed();

        if (!mountedRef.current) return;

        if (result.status !== "granted" || !result.location) {
          if (!silent) {
            const messages = {
              denied:
                "Konum izni verilmedi. Telefonunun ayarlarından Darkstone Weather için konum iznini açabilirsin.",
              unavailable:
                "Konum servisi şu anda kullanılamıyor. GPS ayarlarını kontrol edebilirsin.",
              timeout:
                "Konumun belirlenmesi zaman aşımına uğradı. Biraz daha açık bir alanda tekrar deneyebilirsin.",
              error: "Konum alınırken bir hata oluştu. Lütfen tekrar dene.",
            };

            Alert.alert(
              "Konum alınamadı",
              messages[result.status] || "Konum bilgisine erişilemedi."
            );
          }

          return;
        }

        const rawLat =
          result.location.latitude ?? result.location.coords?.latitude;
        const rawLon =
          result.location.longitude ?? result.location.coords?.longitude;

        const latitude = Number(rawLat);
        const longitude = Number(rawLon);

        if (!isValidCoordinates(latitude, longitude)) {
          if (!silent) {
            Alert.alert(
              "Konum hatası",
              "GPS geçerli koordinat bilgisi döndürmedi."
            );
          }
          return;
        }

        const resolvedName =
          typeof result.location.name === "string" && result.location.name.trim()
            ? result.location.name.trim()
            : "Mevcut konumum";

        const { city, district } = deriveCityAndDistrict(
          result.location,
          resolvedName
        );

        const selectedCity = normalizeCity({
          ...result.location,
          name: resolvedName,
          city,
          district,
          plate: "",
          latitude,
          longitude,
          type: "gps",
          source: "gps",
        });

        await updateSettings({ selectedCity });

        if (mountedRef.current && !silent) {
          if (returnToSettings) {
            setReturnToSettings(false);
            setActiveScreen("settings");
          } else {
            setActiveScreen("home");
          }
        }
      } catch (error) {
        console.warn("GPS konum hatası:", error);

        if (mountedRef.current && !silent) {
          Alert.alert(
            "Konum alınamadı",
            "Konum belirlenirken beklenmeyen bir hata oluştu."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLocationLoading(false);
        }
      }
    },
    [locationLoading, updateSettings, returnToSettings]
  );

  useEffect(() => {
    mountedRef.current = true;

    const initializeApp = async () => {
      try {
        const saved = await getAppSettings();
        if (!mountedRef.current) return;

        const mergedSettings = normalizeSettings(saved);
        settingsRef.current = mergedSettings;
        setSettings(mergedSettings);
        setShowOnboarding(!mergedSettings.onboardingCompleted);

        if (
          mergedSettings.onboardingCompleted &&
          mergedSettings.autoLocationOnOpen &&
          !autoLocationRanRef.current
        ) {
          autoLocationRanRef.current = true;
          handleUseCurrentLocation({ silent: true });
        }
      } catch (error) {
        console.warn("Ayarlar yüklenemedi:", error);

        if (mountedRef.current) {
          const fallback = normalizeSettings(DEFAULT_SETTINGS);
          settingsRef.current = fallback;
          setSettings(fallback);
          setShowOnboarding(true);
        }
      } finally {
        if (mountedRef.current) {
          setReady(true);
        }
      }
    };

    initializeApp();

    return () => {
      mountedRef.current = false;
    };
  }, [handleUseCurrentLocation]);

  useEffect(() => {
    if (ready) return;

    const animation = Animated.parallel([
      Animated.timing(loadingOpacity, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.spring(loadingScale, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]);

    animation.start();
    return () => animation.stop();
  }, [ready, loadingOpacity, loadingScale]);

  const handleFinishOnboarding = useCallback(async () => {
    const ok = await updateSettings({ onboardingCompleted: true });
    if (!ok) {
      throw new Error("Onboarding durumu kaydedilemedi.");
    }

    if (mountedRef.current) {
      setShowOnboarding(false);
      setReturnToSettings(false);
      setActiveScreen("home");
    }
  }, [updateSettings]);

  const handleRestartOnboarding = useCallback(async () => {
    const ok = await updateSettings({ onboardingCompleted: false });
    if (!ok) {
      throw new Error("Kurulum sıfırlanamadı.");
    }

    if (mountedRef.current) {
      setShowOnboarding(true);
      setReturnToSettings(false);
      setActiveScreen("home");
    }
  }, [updateSettings]);

  const handleOpenSearch = useCallback(() => {
    setReturnToSettings(false);
    setActiveScreen("search");
  }, []);

  const handleOpenSearchFromSettings = useCallback(() => {
    setReturnToSettings(true);
    setActiveScreen("search");
  }, []);

  const handleOpenSettings = useCallback(() => {
    setReturnToSettings(false);
    setActiveScreen("settings");
  }, []);

  const handleBackHome = useCallback(() => {
    setReturnToSettings(false);
    setActiveScreen("home");
  }, []);

  const handleBackFromSearch = useCallback(() => {
    if (returnToSettings) {
      setReturnToSettings(false);
      setActiveScreen("settings");
    } else {
      setActiveScreen("home");
    }
  }, [returnToSettings]);

  useEffect(() => {
    if (!ready || showOnboarding) return undefined;

    const onBackPress = () => {
      if (activeScreen === "search") {
        handleBackFromSearch();
        return true;
      }
      if (activeScreen === "settings") {
        handleBackHome();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [ready, showOnboarding, activeScreen, handleBackFromSearch, handleBackHome]);

  const handleSelectCity = useCallback(
    async (city) => {
      if (!city) return;

      const selectedCity = normalizeCity({
        ...city,
        source: "manual",
      });

      await updateSettings({ selectedCity });

      if (mountedRef.current) {
        if (returnToSettings) {
          setReturnToSettings(false);
          setActiveScreen("settings");
        } else {
          setActiveScreen("home");
        }
      }
    },
    [updateSettings, returnToSettings]
  );

  const handleChangeTheme = useCallback(
    async (themeMode) => {
      await updateSettings({ themeMode });
    },
    [updateSettings]
  );

  const handleChangeUnit = useCallback(
    async (unit) => {
      await updateSettings({ unit });
    },
    [updateSettings]
  );

  const splashGradient = isDark
    ? ["#163A3D", "#122628", colors.background]
    : [
        colors.gradientStart || colors.background,
        colors.gradientEnd || colors.background,
        colors.background,
      ];

  if (!ready || !fontsReady) {
    return (
      <SafeAreaProvider>
        <SafeAreaView
          style={[styles.container, { backgroundColor: colors.background }]}
          edges={["top", "bottom"]}
        >
          <StatusBar
            barStyle={isDark ? "light-content" : "dark-content"}
            backgroundColor={colors.background}
          />

          <LinearGradient
            colors={splashGradient}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />

          <Animated.View
            style={[
              styles.loadingScreen,
              {
                opacity: loadingOpacity,
                transform: [{ scale: loadingScale }],
              },
            ]}
          >
            <View
              style={[
                styles.iconFrame,
                {
                  borderColor: isDark
                    ? "rgba(210, 240, 235, 0.16)"
                    : "rgba(26, 23, 64, 0.10)",
                },
              ]}
            >
              <Image
                source={require("./assets/icon.png")}
                style={styles.splashIcon}
                resizeMode="cover"
              />
            </View>

            <Text
              style={[
                TYPOGRAPHY.headlineLarge,
                {
                  color: colors.textPrimary,
                  marginTop: SPACING.lg,
                  letterSpacing: 1.5,
                },
              ]}
            >
              Darkstone Weather
            </Text>

            <Text
              style={[
                TYPOGRAPHY.bodyMedium,
                {
                  color: colors.textSecondary,
                  marginTop: SPACING.xs,
                },
              ]}
            >
              Gökyüzüne bir bakış.
            </Text>

            <ActivityIndicator
              size="small"
              color={isDark ? "#8FD3C7" : colors.primary}
              style={{ marginTop: SPACING.xxl }}
            />
          </Animated.View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top", "bottom"]}
      >
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor={colors.background}
        />

        {showOnboarding ? (
          <OnboardingScreen
            settings={settings}
            theme={activeTheme}
            onUpdateSettings={updateSettings}
            onFinish={handleFinishOnboarding}
          />
        ) : (
          <>
            {activeScreen === "home" && (
              <HomeScreen
                settings={settings}
                theme={activeTheme}
                onOpenSearch={handleOpenSearch}
                onOpenSettings={handleOpenSettings}
              />
            )}

            {activeScreen === "search" && (
              <SearchScreen
                settings={settings}
                theme={activeTheme}
                selectedCity={settings.selectedCity}
                onBack={handleBackFromSearch}
                onHome={() => {
                  setReturnToSettings(false);
                  setSettingsOriginScreen("home");
                  navigate("home");
                }}
                onOpenSettings={() => {
                  setReturnToSettings(false);
                  setSettingsOriginScreen("search");
                  navigate("settings");
                }}
                onSelectCity={handleSelectCity}
                onUseCurrentLocation={() => handleUseCurrentLocation()}
                locationLoading={locationLoading}
              />
            )}

            {activeScreen === "settings" && (
              <SettingsScreen
                settings={settings}
                theme={activeTheme}
                onBack={handleBackHome}
                onOpenSearch={handleOpenSearchFromSettings}
                onUpdateSettings={updateSettings}
                onChangeTheme={handleChangeTheme}
                onChangeUnit={handleChangeUnit}
                onResetOnboarding={handleRestartOnboarding}
              />
            )}
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
  },
  iconFrame: {
    padding: 4,
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
  },
  splashIcon: {
    width: 112,
    height: 112,
    borderRadius: 28,
  },
});
