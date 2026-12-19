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

const FALLBACK_CITY = {
  name: "İstanbul",
  latitude: 41.0082,
  longitude: 28.9784,
};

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

function cleanPart(value) {
  return typeof value === "string" ? value.trim() : "";
}

function pushUniquePart(target, value) {
  const cleaned = cleanPart(value);
  if (!cleaned) return;
  const key = cleaned.toLocaleLowerCase("tr-TR");
  if (!target.some((item) => item.toLocaleLowerCase("tr-TR") === key)) {
    target.push(cleaned);
  }
}

function formatDisplayLocation(rawName, cityObj, mode = "full") {
  const neighborhood = cleanPart(
    cityObj?.neighborhood || cityObj?.subLocality || cityObj?.districtArea
  );
  const explicitCity = cleanPart(cityObj?.city);
  const explicitDistrict = cleanPart(cityObj?.district);
  const text = cleanPart(rawName);

  const parts = [];
  if (text.includes("/")) {
    for (const part of text.split("/")) {
      pushUniquePart(parts, part);
    }
  } else {
    pushUniquePart(parts, neighborhood);
    pushUniquePart(parts, explicitDistrict);
    pushUniquePart(parts, explicitCity || text);
  }

  const cityPart = explicitCity || parts[parts.length - 1] || FALLBACK_CITY.name;
  const districtPart =
    explicitDistrict ||
    (parts.length >= 2 ? parts[parts.length - 2] : "");
  const hasDistrict =
    Boolean(districtPart) &&
    districtPart.toLocaleLowerCase("tr-TR") !==
      cityPart.toLocaleLowerCase("tr-TR") &&
    districtPart.toLocaleLowerCase("tr-TR") !== "merkez";

  if (mode === "city_only") return cityPart;
  if (mode === "district_only") return hasDistrict ? districtPart : cityPart;
  if (mode === "district_city") {
    return hasDistrict ? `${districtPart}, ${cityPart}` : cityPart;
  }

  if (parts.length > 0) {
    return parts.join(" / ");
  }

  return text || FALLBACK_CITY.name;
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

function parseHHMM(value) {
  if (typeof value !== "string") return null;
  const m = value.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
  return h * 60 + min;
}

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
    "full",
    "district_city",
    "city_only",
    "district_only",
  ].includes(settings?.locationDisplay)
    ? settings.locationDisplay
    : "full";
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
  const rawCityName = cleanPart(rawCity?.name) || FALLBACK_CITY.name;

  const selectedCity = useMemo(
    () =>
      normalizeCity({
        ...rawCity,
        name: rawCityName,
        latitude: cityLatitude,
        longitude: cityLongitude,
      }),
    [rawCity, rawCityName, cityLatitude, cityLongitude]
  );

  const todayLabel = useMemo(() => formatToday(), []);

  const { forecast, loading, refreshing, error, isCached, loadData } =
    useWeatherForecast({
      name: selectedCity.name,
      latitude: selectedCity.latitude,
      longitude: selectedCity.longitude,
      unit,
    });

  useEffect(() => {
    if (refreshInterval === "manual") return undefined;

    const minutes = refreshInterval === "30m" ? 30 : 60;
    const intervalId = setInterval(() => {
      loadData(true);
    }, minutes * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [refreshInterval, loadData]);

  const handleRefresh = useCallback(() => {
    if (!refreshing) {
      loadData(true);
    }
  }, [loadData, refreshing]);

  const weatherDetails = useMemo(
    () => extractWeatherDetails(forecast),
    [forecast]
  );

  const weatherCode = forecast?.current?.weatherCode;
  const sunriseMin = parseHHMM(weatherDetails.sunrise);
  const sunsetMin = parseHHMM(weatherDetails.sunset);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isDayApi =
    typeof forecast?.current?.isDay === "boolean"
      ? forecast.current.isDay
      : null;
  const isNight =
    isDayApi !== null
      ? !isDayApi
      : sunriseMin !== null && sunsetMin !== null
        ? nowMin < sunriseMin || nowMin >= sunsetMin
        : nowMin < 360 || nowMin >= 1080;

  const atmosphere = useMemo(() => {
    if (isNight) return getWeatherAtmosphere("night");
    if (weatherCode === 0 || weatherCode === 1)
      return getWeatherAtmosphere("sunny");
    if (weatherCode === 2 || weatherCode === 3)
      return getWeatherAtmosphere("cloudy");
    if ([45, 48].includes(weatherCode)) return getWeatherAtmosphere("foggy");
    if (
      [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(
        weatherCode
      )
    ) {
      return getWeatherAtmosphere("rainy");
    }
    if ([71, 73, 75, 77, 85, 86].includes(weatherCode))
      return getWeatherAtmosphere("snowy");
    if ([95, 96, 99].includes(weatherCode))
      return getWeatherAtmosphere("stormy");
    return getWeatherAtmosphere("cloudy");
  }, [isNight, weatherCode]);

  const accentColor = dynamicAtmosphere
    ? atmosphere.highlight || c.primary
    : c.primary;

  const mergedCityObj = useMemo(
    () => ({
      ...(rawCity || {}),
      ...(forecast?.city || {}),
    }),
    [rawCity, forecast?.city]
  );

  const displayedCityName = useMemo(
    () =>
      formatDisplayLocation(
        forecast?.city?.name || rawCityName,
        mergedCityObj,
        locationDisplay
      ),
    [forecast?.city?.name, rawCityName, mergedCityObj, locationDisplay]
  );

  const current = forecast?.current;
  const todayForecast = forecast?.daily?.[0] || {};
  const currentForCard = current
    ? {
        ...current,
        tempMax: current.tempMax ?? todayForecast.maxTemp,
        tempMin: current.tempMin ?? todayForecast.minTemp,
        humidity: current.humidity ?? weatherDetails.humidity,
      }
    : null;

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

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={c.background}
      />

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
        <View style={styles.header}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[styles.brandTitle, { color: c.textPrimary }]}
          >
            Darkstone Weather
          </Text>
          <Text
            numberOfLines={1}
            accessibilityLabel={`Bugün ${todayLabel}`}
            style={[TYPOGRAPHY.bodyLarge, styles.dateLabel, { color: c.textSecondary }]}
          >
            {todayLabel}
          </Text>
        </View>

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

            <Text style={[TYPOGRAPHY.titleLarge, { color: c.textPrimary }]}>
              Gökyüzüne bakıyoruz...
            </Text>

            <Text style={[TYPOGRAPHY.bodyLarge, { color: c.textSecondary }]}>
              Hava durumu bilgileri hazırlanıyor.
            </Text>
          </View>
        )}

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

              <Text style={[TYPOGRAPHY.titleLarge, { color: c.textPrimary }]}>
                Bilgilendirme
              </Text>
            </View>

            <Text
              style={[
                TYPOGRAPHY.bodyLarge,
                { color: c.textSecondary, lineHeight: 23 },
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
                  style={[TYPOGRAPHY.labelLarge, { color: c.onPrimary }]}
                >
                  Yeniden dene
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {forecast && (
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: translateAnim }],
            }}
          >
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
                  size={16}
                  color={accentColor}
                />

                <Text
                  style={[styles.statusPillText, { color: c.textSecondary }]}
                >
                  Son kayıtlı veri
                </Text>
              </View>
            )}

            <CurrentWeatherCard
              current={{ ...currentForCard, cityName: displayedCityName }}
              unit={unit}
              windUnit={windUnit}
              theme={theme}
              isNight={isNight}
            />

            {showHourlyForecast && (
              <HourlyForecastList
                items={forecast.hourly || []}
                unit={unit}
                theme={theme}
                sunrise={weatherDetails.sunrise}
                sunset={weatherDetails.sunset}
              />
            )}

            {showDailyForecast && (
              <DailyForecastList
                items={forecast.daily || []}
                unit={unit}
                theme={theme}
                isNight={isNight}
              />
            )}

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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 108,
  },

  header: {
    alignItems: "flex-start",
    paddingTop: SPACING.xs,
  },

  brandTitle: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.6,
    marginBottom: 2,
  },

  dateLabel: {
    fontSize: 15,
    fontWeight: "500",
    textTransform: "capitalize",
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },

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
    height: COMPONENTS.button.height + 2,
    paddingHorizontal: COMPONENTS.button.horizontalPadding,
    borderRadius: COMPONENTS.button.radius,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xxs,
  },

  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: SPACING.xs,
    minHeight: COMPONENTS.chip.height + 4,
    paddingHorizontal: COMPONENTS.chip.horizontalPadding + 2,
    borderRadius: COMPONENTS.chip.radius,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: SPACING.sm,
  },

  statusPillText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
});