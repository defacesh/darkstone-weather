import React, {
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
} from "react-native";

import AmbientBackground from "../components/AmbientBackground";
import SettingsSectionHeader from "../components/settings/SettingsSectionHeader";
import {
  GroupedList,
  RowDivider,
  ValueRow,
  CheckRow,
  SwitchRow,
  ThemePickerRow,
} from "../components/settings/SettingsRowsAndCards";
import BottomNavBar from "../components/BottomNavBar";
import { DARK_THEME, SPACING } from "../utils/theme";

const SETTINGS_TABS = [
  { key: "general", label: "Genel" },
  { key: "display", label: "Görünüm" },
  { key: "system", label: "Sistem" },
];

const WIND_UNIT_OPTIONS = [
  { key: "kmh", label: "km/s", hint: "Kilometre/saat" },
  { key: "ms", label: "m/s", hint: "Metre/saniye" },
  { key: "mph", label: "mph", hint: "Mil/saat" },
];

const PRESSURE_UNIT_OPTIONS = [
  { key: "hpa", label: "hPa", hint: "Hektopaskal" },
  { key: "mmhg", label: "mmHg", hint: "Cıva sütunu" },
];

const LOCATION_FORMAT_OPTIONS = [
  { key: "district_city", label: "İlçe, İl" },
  { key: "city_only", label: "Yalnızca İl" },
  { key: "district_only", label: "Yalnızca İlçe" },
];

const REFRESH_INTERVAL_OPTIONS = [
  { key: "manual", label: "Manuel" },
  { key: "30m", label: "30 dk" },
  { key: "1h", label: "1 saat" },
];

function formatSelectedCity(selectedCity, displayMode = "district_city") {
  if (!selectedCity || typeof selectedCity === "string") {
    return typeof selectedCity === "string" && selectedCity.trim()
      ? selectedCity.trim()
      : "Gebze, Kocaeli";
  }

  const cityName =
    typeof selectedCity.city === "string" ? selectedCity.city.trim() : "";
  const districtName =
    typeof selectedCity.district === "string"
      ? selectedCity.district.trim()
      : "";
  const baseName =
    typeof selectedCity.name === "string" ? selectedCity.name.trim() : "";

  const hasValidDistrict =
    districtName &&
    cityName &&
    districtName.toLocaleLowerCase("tr-TR") !== "merkez" &&
    districtName.toLocaleLowerCase("tr-TR") !==
      cityName.toLocaleLowerCase("tr-TR");

  if (displayMode === "city_only") {
    return cityName || baseName || "Kocaeli";
  }

  if (displayMode === "district_only") {
    return hasValidDistrict ? districtName : cityName || baseName || "Gebze";
  }

  if (hasValidDistrict) {
    return `${districtName}, ${cityName}`;
  }

  return cityName || baseName || "Gebze, Kocaeli";
}

export default function SettingsScreen({
  settings = {},
  theme,
  onUpdateSettings,
  onChangeTheme,
  onChangeUnit,
  onResetOnboarding,
  onOpenSearch,
  onBack,
}) {
  const activeTheme = theme || DARK_THEME;
  const c = activeTheme.colors;
  const isDark = activeTheme.mode !== "light";

  const styles = useMemo(() => createStyles(c, isDark), [c, isDark]);

  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tabBarWidth, setTabBarWidth] = useState(0);

  const mountedRef = useRef(true);
  const scrollRef = useRef(null);
  const [scrollY] = useState(() => new Animated.Value(0));
  const [indicatorX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const tabIndex = SETTINGS_TABS.findIndex((t) => t.key === activeTab);
  const tabWidth = tabBarWidth > 0 ? tabBarWidth / SETTINGS_TABS.length : 0;
  const indicatorWidth = tabWidth > 24 ? tabWidth * 0.56 : tabWidth;
  const indicatorOffset = (tabWidth - indicatorWidth) / 2;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(indicatorX, {
      toValue: Math.max(0, tabIndex) * tabWidth + indicatorOffset,
      useNativeDriver: true,
      damping: 22,
      stiffness: 300,
      mass: 0.8,
    }).start();
  }, [tabIndex, tabWidth, indicatorOffset, indicatorX]);

  const handleSelectTab = (tabKey) => {
    setActiveTab(tabKey);
    setError("");
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const compactTitleOpacity = scrollY.interpolate({
    inputRange: [28, 52],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const compactTitleTranslate = scrollY.interpolate({
    inputRange: [28, 52],
    outputRange: [6, 0],
    extrapolate: "clamp",
  });

  const barDividerOpacity = scrollY.interpolate({
    inputRange: [36, 56],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const unit = settings?.unit === "imperial" ? "imperial" : "metric";
  const themeMode = settings?.themeMode === "light" ? "light" : "dark";
  const isNight =
    typeof settings?.isNight === "boolean" ? settings.isNight : isDark;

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
  const autoLocationOnOpen = Boolean(settings?.autoLocationOnOpen);

  const selectedCity = useMemo(
    () => formatSelectedCity(settings?.selectedCity, locationDisplay),
    [settings?.selectedCity, locationDisplay]
  );

  const activeSummary = useMemo(() => {
    const temp = unit === "imperial" ? "°F" : "°C";
    return `${temp} · ${windUnit} · ${pressureUnit}`;
  }, [unit, windUnit, pressureUnit]);

  const handleBack = () => {
    if (typeof onBack === "function") onBack();
  };

  const handleOpenSearch = () => {
    if (typeof onOpenSearch === "function") onOpenSearch();
  };

  const updateSetting = async (changes) => {
    if (saving) return;

    if (mountedRef.current) {
      setSaving(true);
      setError("");
    }

    try {
      let ok = false;

      if (
        changes.themeMode !== undefined &&
        typeof onChangeTheme === "function" &&
        Object.keys(changes).length === 1
      ) {
        const result = await onChangeTheme(changes.themeMode);
        ok = result !== false;
      } else if (
        changes.unit !== undefined &&
        typeof onChangeUnit === "function" &&
        Object.keys(changes).length === 1
      ) {
        const result = await onChangeUnit(changes.unit);
        ok = result !== false;
      } else if (typeof onUpdateSettings === "function") {
        const result = await onUpdateSettings(changes);
        ok = result !== false;
      } else {
        throw new Error("Ayar güncelleme fonksiyonu tanımlı değil.");
      }

      if (!ok) {
        throw new Error("Ayar kaydedilemedi.");
      }
    } catch (_err) {
      if (mountedRef.current) {
        setError("Ayar kaydedilemedi. Lütfen tekrar dene.");
      }
    } finally {
      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const applyPreset = (preset) => {
    if (preset === "metric_tr") {
      updateSetting({ unit: "metric", windUnit: "kmh", pressureUnit: "hpa" });
    } else {
      updateSetting({
        unit: "imperial",
        windUnit: "mph",
        pressureUnit: "hpa",
      });
    }
  };

  const runReset = async () => {
    if (saving) return;
    if (mountedRef.current) {
      setSaving(true);
      setError("");
    }

    try {
      if (typeof onResetOnboarding !== "function") {
        throw new Error("Sıfırlama fonksiyonu tanımlı değil.");
      }
      const result = await onResetOnboarding();
      if (result === false) {
        throw new Error("Sıfırlama başarısız.");
      }
    } catch (_err) {
      if (mountedRef.current) {
        setError("İşlem gerçekleştirilemedi. Tekrar deneyebilirsin.");
      }
    } finally {
      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const handleReset = () => {
    if (saving) return;
    Alert.alert(
      "İlk kurulumu sıfırla",
      "Karşılama ve tercih ekranları yeniden açılacak.",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Sıfırla", style: "destructive", onPress: runReset },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={c.background}
      />

      <AmbientBackground
        theme={activeTheme}
        isNight={isNight}
        dynamicAtmosphere={dynamicAtmosphere}
        scrollY={scrollY}
      />

      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          disabled={typeof onBack !== "function"}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={[styles.backChevron, { color: c.primary }]}>‹</Text>
          <Text style={[styles.backLabel, { color: c.primary }]}>Geri</Text>
        </Pressable>

        <Animated.Text
          numberOfLines={1}
          style={[
            styles.compactTitle,
            {
              opacity: compactTitleOpacity,
              transform: [{ translateY: compactTitleTranslate }],
            },
          ]}
        >
          Ayarlar
        </Animated.Text>

        <View style={styles.headerRight}>
          {saving && <ActivityIndicator size="small" color={c.textSecondary} />}
        </View>

        <Animated.View
          pointerEvents="none"
          style={[styles.headerHairline, { opacity: barDividerOpacity }]}
        />
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        contentContainerStyle={styles.content}
      >
        <View style={styles.heroHeader}>
          <Text style={styles.largeTitle}>Ayarlar</Text>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryText}>{activeSummary}</Text>
          </View>
        </View>

        <View
          style={styles.tabBar}
          onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}
        >
          <View style={styles.tabRow}>
            {SETTINGS_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => handleSelectTab(tab.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  style={styles.tabBtn}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabText,
                      isActive && styles.tabTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.tabBaseLine} />

          {indicatorWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.tabIndicator,
                {
                  width: indicatorWidth,
                  backgroundColor: c.primary,
                  transform: [{ translateX: indicatorX }],
                },
              ]}
            />
          )}
        </View>

        {activeTab === "general" && (
          <>
            <SettingsSectionHeader title="Konum" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <ValueRow
                label="Seçili konum"
                value={selectedCity}
                onPress={handleOpenSearch}
                disabled={saving || typeof onOpenSearch !== "function"}
                colors={c}
              />
            </GroupedList>

            <SettingsSectionHeader title="Hızlı Set" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <ValueRow
                label="Metrik (TR)"
                value={unit === "metric" ? "Aktif" : "°C · km/s · hPa"}
                onPress={() => applyPreset("metric_tr")}
                disabled={saving}
                colors={c}
                showChevron={false}
              />
              <RowDivider isDark={isDark} />
              <ValueRow
                label="İmparatorluk"
                value={unit === "imperial" ? "Aktif" : "°F · mph · hPa"}
                onPress={() => applyPreset("imperial")}
                disabled={saving}
                colors={c}
                showChevron={false}
              />
            </GroupedList>

            <SettingsSectionHeader title="Sıcaklık" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <CheckRow
                label="Santigrat (°C)"
                selected={unit === "metric"}
                onPress={() => updateSetting({ unit: "metric" })}
                disabled={saving}
                colors={c}
              />
              <RowDivider isDark={isDark} />
              <CheckRow
                label="Fahrenheit (°F)"
                selected={unit === "imperial"}
                onPress={() => updateSetting({ unit: "imperial" })}
                disabled={saving}
                colors={c}
              />
            </GroupedList>

            <SettingsSectionHeader title="Rüzgar" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              {WIND_UNIT_OPTIONS.map((opt, i) => (
                <React.Fragment key={opt.key}>
                  {i > 0 && <RowDivider isDark={isDark} />}
                  <CheckRow
                    label={opt.label}
                    hint={opt.hint}
                    selected={windUnit === opt.key}
                    onPress={() => updateSetting({ windUnit: opt.key })}
                    disabled={saving}
                    colors={c}
                  />
                </React.Fragment>
              ))}
            </GroupedList>

            <SettingsSectionHeader title="Basınç" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              {PRESSURE_UNIT_OPTIONS.map((opt, i) => (
                <React.Fragment key={opt.key}>
                  {i > 0 && <RowDivider isDark={isDark} />}
                  <CheckRow
                    label={opt.label}
                    hint={opt.hint}
                    selected={pressureUnit === opt.key}
                    onPress={() => updateSetting({ pressureUnit: opt.key })}
                    disabled={saving}
                    colors={c}
                  />
                </React.Fragment>
              ))}
            </GroupedList>

            <Text style={styles.metaNote}>Aktif birimler: {activeSummary}</Text>
          </>
        )}

        {activeTab === "display" && (
          <>
            <SettingsSectionHeader title="Tema" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <ThemePickerRow
                mode="light"
                selected={themeMode === "light"}
                onPress={() => updateSetting({ themeMode: "light" })}
                disabled={saving}
                colors={c}
              />
              <RowDivider isDark={isDark} inset={62} />
              <ThemePickerRow
                mode="dark"
                selected={themeMode === "dark"}
                onPress={() => updateSetting({ themeMode: "dark" })}
                disabled={saving}
                colors={c}
              />
            </GroupedList>

            <SettingsSectionHeader title="Konum Biçimi" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              {LOCATION_FORMAT_OPTIONS.map((opt, i) => (
                <React.Fragment key={opt.key}>
                  {i > 0 && <RowDivider isDark={isDark} />}
                  <CheckRow
                    label={opt.label}
                    hint={
                      opt.key === locationDisplay
                        ? `Önizleme: ${selectedCity}`
                        : undefined
                    }
                    selected={locationDisplay === opt.key}
                    onPress={() => updateSetting({ locationDisplay: opt.key })}
                    disabled={saving}
                    colors={c}
                  />
                </React.Fragment>
              ))}
            </GroupedList>

            <SettingsSectionHeader title="Ana Ekran" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <SwitchRow
                title="Dinamik atmosfer"
                description="Arka planı hava durumuna göre uyarla"
                value={dynamicAtmosphere}
                onValueChange={(val) =>
                  updateSetting({ dynamicAtmosphere: val })
                }
                disabled={saving}
                colors={c}
                isDark={isDark}
              />
              <RowDivider isDark={isDark} />
              <SwitchRow
                title="Saatlik tahmin"
                value={showHourlyForecast}
                onValueChange={(val) =>
                  updateSetting({ showHourlyForecast: val })
                }
                disabled={saving}
                colors={c}
                isDark={isDark}
              />
              <RowDivider isDark={isDark} />
              <SwitchRow
                title="Günlük tahmin"
                value={showDailyForecast}
                onValueChange={(val) =>
                  updateSetting({ showDailyForecast: val })
                }
                disabled={saving}
                colors={c}
                isDark={isDark}
              />
              <RowDivider isDark={isDark} />
              <SwitchRow
                title="Hava detayları"
                description="Nem, rüzgar, UV, basınç ve güneş saatleri"
                value={showWeatherDetails}
                onValueChange={(val) =>
                  updateSetting({ showWeatherDetails: val })
                }
                disabled={saving}
                colors={c}
                isDark={isDark}
              />
            </GroupedList>
          </>
        )}

        {activeTab === "system" && (
          <>
            <SettingsSectionHeader title="Yenileme Sıklığı" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              {REFRESH_INTERVAL_OPTIONS.map((opt, i) => (
                <React.Fragment key={opt.key}>
                  {i > 0 && <RowDivider isDark={isDark} />}
                  <CheckRow
                    label={opt.label}
                    selected={refreshInterval === opt.key}
                    onPress={() => updateSetting({ refreshInterval: opt.key })}
                    disabled={saving}
                    colors={c}
                  />
                </React.Fragment>
              ))}
            </GroupedList>

            <SettingsSectionHeader title="Konum" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <SwitchRow
                title="Açılışta GPS ile güncelle"
                value={autoLocationOnOpen}
                onValueChange={(val) =>
                  updateSetting({ autoLocationOnOpen: val })
                }
                disabled={saving}
                colors={c}
                isDark={isDark}
              />
            </GroupedList>

            <SettingsSectionHeader title="Kurulum" colors={c} />
            <GroupedList colors={c} isDark={isDark}>
              <ValueRow
                label="İlk kurulumu yeniden başlat"
                onPress={handleReset}
                disabled={saving}
                colors={c}
                destructive
              />
            </GroupedList>
          </>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <View style={{ height: 112 }} />
      </Animated.ScrollView>

      <BottomNavBar
        active="settings"
        onHome={handleBack}
        onSearch={handleOpenSearch}
        onSettings={() => {}}
        theme={activeTheme}
        isDark={isDark}
      />
    </View>
  );
}

function createStyles(c, isDark) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.background,
      paddingTop: 10,
    },
    header: {
      height: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: SPACING.md,
      zIndex: 10,
    },
    headerHairline: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: isDark
        ? "rgba(210,240,235,0.14)"
        : "rgba(60,60,67,0.18)",
    },
    backBtn: {
      minWidth: 72,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 4,
    },
    backChevron: {
      fontSize: 26,
      lineHeight: 28,
      fontWeight: "400",
      marginTop: -2,
    },
    backLabel: {
      fontSize: 17,
      fontWeight: "400",
      letterSpacing: -0.3,
    },
    compactTitle: {
      fontSize: 17,
      fontWeight: "600",
      letterSpacing: -0.35,
      color: c.textPrimary,
      textAlign: "center",
    },
    headerRight: {
      minWidth: 72,
      alignItems: "flex-end",
      justifyContent: "center",
    },
    heroHeader: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 12,
      paddingHorizontal: 4,
      marginTop: 4,
      marginBottom: 12,
    },
    largeTitle: {
      fontSize: 34,
      fontWeight: "700",
      letterSpacing: -0.6,
      color: c.textPrimary,
    },
    summaryPill: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      marginBottom: 5,
      borderWidth: StyleSheet.hairlineWidth,
      backgroundColor: isDark
        ? "rgba(15, 29, 32, 0.72)"
        : "rgba(255, 255, 255, 0.78)",
      borderColor: isDark
        ? "rgba(210, 240, 235, 0.14)"
        : "rgba(26, 23, 64, 0.10)",
    },
    summaryText: {
      fontSize: 11.5,
      fontWeight: "600",
      color: c.textSecondary,
      fontVariant: ["tabular-nums"],
    },
    tabBar: {
      position: "relative",
      marginBottom: 6,
    },
    tabRow: {
      flexDirection: "row",
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    tabText: {
      fontSize: 15,
      fontWeight: "500",
      letterSpacing: -0.2,
      color: c.textSecondary,
    },
    tabTextActive: {
      fontWeight: "600",
      color: c.textPrimary,
    },
    tabBaseLine: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: isDark
        ? "rgba(210,240,235,0.12)"
        : "rgba(60,60,67,0.16)",
    },
    tabIndicator: {
      position: "absolute",
      left: 0,
      bottom: 0,
      height: 2,
      borderRadius: 1,
    },
    content: {
      paddingHorizontal: SPACING.md,
      paddingBottom: 32,
    },
    metaNote: {
      marginTop: 10,
      paddingHorizontal: 4,
      fontSize: 12,
      color: c.textSecondary,
      fontVariant: ["tabular-nums"],
    },
    errorText: {
      color: c.error,
      fontSize: 13,
      marginTop: 14,
      paddingHorizontal: 4,
      lineHeight: 18,
    },
    pressed: {
      opacity: 0.65,
    },
  });
}