import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  StatusBar,
  Animated,
  Easing,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import AmbientBackground from "../components/AmbientBackground";
import CurrentWeatherCard from "../components/CurrentWeatherCard";
import HourlyForecastList from "../components/HourlyForecastList";
import DailyForecastList from "../components/DailyForecastList";
import WeatherDetailsGrid from "../components/WeatherDetailsGrid";
import WeatherConditionIcon from "../components/WeatherConditionIcon";
import BottomNavBar from "../components/BottomNavBar";

import { useWeatherForecast } from "../hooks/useWeatherForecast";

import {
  getTheme,
  getWeatherAtmosphere,
  SPACING,
  RADIUS,
  TYPOGRAPHY,
  COMPONENTS,
} from "../utils/theme";

// --------------------------------------------------
// SABİTLER
// --------------------------------------------------

const FALLBACK_CITY = {
  name: "İstanbul",
  latitude: 41.0082,
  longitude: 28.9784,
};

// --------------------------------------------------
// YARDIMCI FONKSİYONLAR
// --------------------------------------------------

function isValidCity(city) {
  const latitude = Number(city?.latitude);
  const longitude = Number(city?.longitude);

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * "İlçe / Mahalle / İl" veya "İlçe / İl" gibi ifadeleri
 * sade "İlçe, İl" (veya tekil "İl") biçimine dönüştürür.
 */
function formatDisplayLocation(rawName, cityObj, mode = "district_city") {
  const explicitCity =
    typeof cityObj?.city === "string" ? cityObj.city.trim() : "";
  const explicitDistrict =
    typeof cityObj?.district === "string" ? cityObj.district.trim() : "";

  if (explicitCity && explicitDistrict) {
    const isSame =
      explicitDistrict.toLocaleLowerCase("tr-TR") ===
      explicitCity.toLocaleLowerCase("tr-TR");
    const isCenter =
      explicitDistrict.toLocaleLowerCase("tr-TR") === "merkez";
    const hasDistrict = !isSame && !isCenter;

    if (mode === "city_only") return explicitCity;
    if (mode === "district_only") {
      return hasDistrict ? explicitDistrict : explicitCity;
    }
    if (hasDistrict) return `${explicitDistrict}, ${explicitCity}`;
    return explicitCity;
  }

  const text = typeof rawName === "string" ? rawName.trim() : "";
  if (!text) return FALLBACK_CITY.name;

  if (text.includes("/")) {
    const parts = text
      .split("/")
      .map((part) => part.trim())
      .filter(Boolean);

    const unique = [];
    const seen = new Set();

    for (const part of parts) {
      const key = part.toLocaleLowerCase("tr-TR");
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(part);
      }
    }

    if (unique.length >= 2) {
      // Genellikle [Mahalle/İlçe, ..., İl] geldiğinden ilçe ve il alınır
      const cityPart = unique[unique.length - 1];
      const districtPart = unique[0];
      const hasDistrict =
        districtPart.toLocaleLowerCase("tr-TR") !==
          cityPart.toLocaleLowerCase("tr-TR") &&
        districtPart.toLocaleLowerCase("tr-TR") !== "merkez";

      if (mode === "city_only") return cityPart;
      if (mode === "district_only") return hasDistrict ? districtPart : cityPart;
      if (hasDistrict) return `${districtPart}, ${cityPart}`;
      return cityPart;
    }

    if (unique.length === 1) {
      return unique[0];
    }
  }

  return text;
}

function normalizeCity(city) {
  if (!isValidCity(city)) {
    return FALLBACK_CITY;
  }

  const displayName = formatDisplayLocation(city.name, city);

  return {
    name: displayName,
    latitude: Number(city.latitude),
    longitude: Number(city.longitude),
  };
}

function formatToday() {
  return new Intl.DateTimeFormat("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

function extractWeatherDetails(forecast) {
  const current = forecast?.current || {};
  const dailyToday = forecast?.daily?.[0] || {};
  const nested = current.details || {};

  return {
    humidity: nested.humidity ?? current.humidity ?? null,
    windSpeed: nested.windSpeed ?? current.windSpeed ?? null,
    precipitationProbability:
      nested.precipitationProbability ??
      current.precipitationProbability ??
      dailyToday.precipitationProbability ??
      null,
    uvIndex: nested.uvIndex ?? current.uvIndex ?? dailyToday.uvIndex ?? null,
    visibility: nested.visibility ?? current.visibility ?? null,
    pressure: nested.pressure ?? current.pressure ?? null,
    sunrise: nested.sunrise ?? current.sunrise ?? dailyToday.sunrise ?? null,
    sunset: nested.sunset ?? current.sunset ?? dailyToday.sunset ?? null,
  };
}

// --------------------------------------------------
// ANA EKRAN
// --------------------------------------------------

export default function HomeScreen({
  settings = {},
  theme: propTheme,
  onOpenSearch,
  onOpenSettings,
}) {
  const themeMode =
    propTheme?.mode === "light" || propTheme?.mode === "dark"
      ? propTheme.mode
      : settings?.themeMode === "light"
        ? "light"
        : "dark";

  const theme = useMemo(
    () => (propTheme?.colors ? propTheme : getTheme(themeMode)),
    [propTheme, themeMode]
  );

  const c = theme.colors;
  const isDark = theme.mode === "dark";

  const glass = isDark
    ? "rgba(255, 255, 255, 0.07)"
    : "rgba(255, 255, 255, 0.78)";

  const glassBorder = isDark
    ? "rgba(255, 255, 255, 0.12)"
    : "rgba(26, 23, 64, 0.10)";

  const unit = settings?.unit === "imperial" ? "imperial" : "metric";
  const windUnit = ["kmh", "ms", "mph"].includes(settings?.windUnit)
    ? settings.windUnit
    : unit === "imperial"
      ? "mph"
      : "kmh";
  const pressureUnit = ["hpa", "mmhg"].includes(settings?.pressureUnit)
    ? settings.pressureUnit
    : "hpa";
  const locationDisplay = [
    "district_city",
    "city_only",
    "district_only",
  ].includes(settings?.locationDisplay)
    ? settings.locationDisplay
    : "district_city";
  const refreshInterval = ["manual", "30m", "1h"].includes(
    settings?.refreshInterval
  )
    ? settings.refreshInterval
    : "manual";
  const dynamicAtmosphere = settings?.dynamicAtmosphere !== false;
  const showHourlyForecast = settings?.showHourlyForecast !== false;
  const showDailyForecast = settings?.showDailyForecast !== false;
  const showWeatherDetails = settings?.showWeatherDetails !== false;

  const rawCity = settings?.selectedCity || FALLBACK_CITY;
  const cityLatitude = isValidCity(rawCity)
    ? Number(rawCity.latitude)
    : FALLBACK_CITY.latitude;
  const cityLongitude = isValidCity(rawCity)
    ? Number(rawCity.longitude)
    : FALLBACK_CITY.longitude;
  const rawCityName =
    typeof rawCity?.name === "string" && rawCity.name.trim()
      ? rawCity.name.trim()
      : FALLBACK_CITY.name;

  const selectedCity = useMemo(
    () =>
      normalizeCity({
        name: rawCityName,
        latitude: cityLatitude,
        longitude: cityLongitude,
      }),
    [rawCityName, cityLatitude, cityLongitude]
  );

  const todayLabel = useMemo(() => formatToday(), []);

  const { forecast, loading, refreshing, error, isCached, loadData } =
    useWeatherForecast({
      name: selectedCity.name,
      latitude: selectedCity.latitude,
      longitude: selectedCity.longitude,
      unit,
    });

  // --------------------------------------------------
  // OTOMATİK YENİLEME
  // --------------------------------------------------

  useEffect(() => {
    if (refreshInterval === "manual") return undefined;

    const minutes = refreshInterval === "30m" ? 30 : 60;
    const intervalId = setInterval(() => {
      loadData(true);
    }, minutes * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [refreshInterval, loadData]);

  // --------------------------------------------------
  // YENİLEME
  // --------------------------------------------------

  const handleRefresh = useCallback(() => {
    if (!refreshing) {
      loadData(true);
    }
  }, [loadData, refreshing]);

  const weatherDetails = useMemo(
    () => extractWeatherDetails(forecast),
    [forecast]
  );

  function parseHHMM(value) {
    if (typeof value !== "string") return null;
    const m = value.match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
    return h * 60 + min;
  }

  const weatherCode = forecast?.current?.weatherCode;
  const sunriseMin = parseHHMM(weatherDetails.sunrise);
  const sunsetMin = parseHHMM(weatherDetails.sunset);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isDayApi = typeof forecast?.current?.isDay === "boolean" ? forecast.current.isDay : null;
  const isNight =
    isDayApi !== null
      ? !isDayApi
      : sunriseMin !== null && sunsetMin !== null
        ? nowMin < sunriseMin || nowMin >= sunsetMin
        : nowMin < 360 || nowMin >= 1080; // 06:00-18:00 fallback

  const atmosphere = (() => {
    if (isNight) return getWeatherAtmosphere("night");
    if (weatherCode === 0 || weatherCode === 1) return getWeatherAtmosphere("sunny");
    if (weatherCode === 2 || weatherCode === 3) return getWeatherAtmosphere("cloudy");
    if ([45, 48].includes(weatherCode)) return getWeatherAtmosphere("foggy");
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) return getWeatherAtmosphere("rainy");
    if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return getWeatherAtmosphere("snowy");
    if ([95, 96, 99].includes(weatherCode)) return getWeatherAtmosphere("stormy");
    return getWeatherAtmosphere("cloudy");
  })();
  const accentColor = dynamicAtmosphere ? (atmosphere.highlight || c.primary) : c.primary;

  const displayedCityName = useMemo(
    () =>
      formatDisplayLocation(
        forecast?.city?.name || rawCityName,
        forecast?.city || rawCity,
        locationDisplay
      ),
    [forecast?.city, rawCityName, rawCity, locationDisplay]
  );

  // Kart; günlük tahminden bugünün en yüksek/en düşük değerlerini ve
  // nem bilgisini tamamlayarak alır.
  const current = forecast?.current;
  const todayForecast = forecast?.daily?.[0] || {};
  const currentForCard = current
    ? {
        ...current,
        tempMax: current.tempMax ?? todayForecast.maxTemp,
        tempMin: current.tempMin ?? todayForecast.minTemp,
        humidity: current.humidity ?? weatherDetails.humidity,
        cityName: displayedCityName,
      }
    : null;

  // --------------------------------------------------
  // GİRİŞ ANİMASYONU
  // Yalnızca ilk yüklemede ve şehir değişince oynar;
  // çekip yenilerken içerik yeniden belirmez.
  // --------------------------------------------------

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [translateAnim] = useState(() => new Animated.Value(14));
  const [scrollY] = useState(() => new Animated.Value(0));
  const animatedKey = useRef(null);

  const hasForecast = Boolean(forecast);
  const cityKey = `${selectedCity.latitude},${selectedCity.longitude}`;

  useEffect(() => {
    if (!hasForecast) {
      animatedKey.current = null;
      return undefined;
    }

    if (animatedKey.current === cityKey) return undefined;
    animatedKey.current = cityKey;

    fadeAnim.setValue(0);
    translateAnim.setValue(14);

    const animation = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();
    return () => animation.stop();
  }, [hasForecast, cityKey, fadeAnim, translateAnim]);

  // --------------------------------------------------
  // EKRAN
  // --------------------------------------------------

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={c.background}
      />

      {/* ATMOSFERİK ARKA PLAN */}
      <AmbientBackground
        theme={theme}
        weatherCode={forecast?.current?.weatherCode ?? null}
        dynamicAtmosphere={dynamicAtmosphere}
        isNight={isNight}
        scrollY={scrollY}
      />

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={c.textPrimary}
            colors={[c.primary, c.secondary]}
            progressBackgroundColor={c.surface}
          />
        }
      >
        {/* ÜST BAŞLIK */}

        <View style={styles.header}>
          <View style={styles.locationBlock}>
            <Text style={[styles.locationEyebrow, { color: c.textSecondary }]}>KONUM</Text>
            <Text style={[styles.locationName, { color: c.textPrimary }]} numberOfLines={1}>
              {displayedCityName}
            </Text>
            <Text
              numberOfLines={1}
              accessibilityLabel={`Bugün ${todayLabel}`}
              style={[styles.dateLabel, { color: c.textSecondary }]}
            >
              {todayLabel}
            </Text>
          </View>
        </View>



        {/* YÜKLENİYOR */}

        {loading && !forecast && (
          <View
            style={styles.loadingContainer}
            accessibilityLiveRegion="polite"
            accessible
            accessibilityLabel="Hava durumu yükleniyor"
          >
            <View
              style={[
                styles.loadingOrb,
                {
                  backgroundColor: glass,
                  borderColor: glassBorder,
                },
              ]}
            >
              <WeatherConditionIcon condition="partly_cloudy" size={56} />
            </View>

            <Text style={[TYPOGRAPHY.titleMedium, { color: c.textPrimary }]}>
              Gökyüzüne bakıyoruz...
            </Text>

            <Text style={[TYPOGRAPHY.bodyMedium, { color: c.textSecondary }]}>
              Hava durumu bilgileri hazırlanıyor.
            </Text>
          </View>
        )}

        {/* HATA / BİLGİLENDİRME */}

        {!!error && (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.messageCard,
              {
                backgroundColor: glass,
                borderColor: glassBorder,
              },
            ]}
          >
            <View style={styles.messageHeader}>
              <Ionicons
                name="information-circle-outline"
                size={22}
                color={c.tertiary}
              />

              <Text style={[TYPOGRAPHY.titleMedium, { color: c.textPrimary }]}>
                Bilgilendirme
              </Text>
            </View>

            <Text
              style={[
                TYPOGRAPHY.bodyMedium,
                { color: c.textSecondary, lineHeight: 22 },
              ]}
            >
              {error}
            </Text>

            {!forecast && (
              <TouchableOpacity
                onPress={() => loadData(false)}
                activeOpacity={0.78}
                accessibilityRole="button"
                accessibilityLabel="Hava durumunu yeniden yükle"
                style={[styles.retryButton, { backgroundColor: c.primary }]}
              >
                <Ionicons name="refresh" size={18} color={c.onPrimary} />
                <Text
                  style={[TYPOGRAPHY.labelMedium, { color: c.onPrimary }]}
                >
                  Yeniden dene
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* HAVA DURUMU İÇERİĞİ */}

        {forecast && (
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: translateAnim }],
            }}
          >
            {/* ÖNBELLEK DURUMU */}

            {isCached && (
              <View
                accessible
                accessibilityLabel="Son kayıtlı veri gösteriliyor"
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: glass,
                    borderColor: glassBorder,
                  },
                ]}
              >
                <Ionicons
                  name="cloud-offline-outline"
                  size={15}
                  color={accentColor}
                />

                <Text
                  style={[TYPOGRAPHY.labelMedium, { color: c.textSecondary }]}
                >
                  Son kayıtlı veri
                </Text>
              </View>
            )}

            {/* MEVCUT HAVA DURUMU */}

            <CurrentWeatherCard
              current={currentForCard}
              unit={unit}
              windUnit={windUnit}
              theme={theme}
              isNight={isNight}
            />

            {/* SAATLİK TAHMİN */}

            {showHourlyForecast && (
              <HourlyForecastList
                items={forecast.hourly || []}
                unit={unit}
                theme={theme}
              />
            )}

            {/* GÜNLÜK TAHMİN */}

            {showDailyForecast && (
              <DailyForecastList
                items={forecast.daily || []}
                unit={unit}
                theme={theme}
              />
            )}

            {/* GÜNLÜK DETAYLAR */}

            {showWeatherDetails && (
              <WeatherDetailsGrid
                details={weatherDetails}
                unit={unit}
                windUnit={windUnit}
                pressureUnit={pressureUnit}
                theme={theme}
                accentColor={accentColor}
              />
            )}
          </Animated.View>
        )}

      </Animated.ScrollView>

      <BottomNavBar
        active="home"
        onHome={() => {}}
        onSearch={onOpenSearch}
        onSettings={onOpenSettings}
        theme={theme}
        isDark={isDark}
      />
    </View>
  );
}



// --------------------------------------------------
// STİLLER
// Bölüm araları artık bileşenlerin kendi alt boşluklarından gelir;
// sarmalayıcı View'lerdeki çift boşluk kaldırıldı.
// --------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 108,
  },

  // ÜST BAŞLIK


  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: SPACING.xs,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },

  headerButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },

  dateLabel: {
    textTransform: "capitalize",
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    marginLeft: SPACING.xxs,
  },

  // YÜKLENİYOR

  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxxl * 2,
    gap: SPACING.sm,
  },

  loadingOrb: {
    width: 96,
    height: 96,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.xs,
  },

  // BİLGİLENDİRME

  messageCard: {
    padding: COMPONENTS.card.padding,
    borderRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: SPACING.lg,
    gap: SPACING.xs + 2,
  },

  messageHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },

  retryButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: SPACING.xs,
    height: COMPONENTS.button.height,
    paddingHorizontal: COMPONENTS.button.horizontalPadding,
    borderRadius: COMPONENTS.button.radius,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xxs,
  },

  // ÖNBELLEK

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: SPACING.xs - 2,
    height: COMPONENTS.chip.height,
    paddingHorizontal: COMPONENTS.chip.horizontalPadding,
    borderRadius: COMPONENTS.chip.radius,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: SPACING.sm,
  },
});
