import React, { memo, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  Keyboard,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import {
  DARK_THEME,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
} from '../utils/theme';

import { searchCities } from '../services/cityService';
import BottomNavBar from '../components/BottomNavBar';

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

const SearchScreen = ({
  onSelectCity,
  onBack,
  onHome,
  onOpenSettings,
  selectedCity,
  theme,
  onUseCurrentLocation,
  locationLoading = false,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const safeTheme = theme?.colors ? theme : DARK_THEME;
  const colors = safeTheme.colors;
  const isDark = safeTheme.mode !== 'light';

  const glass = isDark
    ? 'rgba(15, 29, 32, 0.72)'
    : 'rgba(255, 255, 255, 0.84)';

  const glassBorder = isDark
    ? 'rgba(210, 240, 235, 0.13)'
    : 'rgba(26, 23, 64, 0.10)';

  const accent = colors.primary || (isDark ? '#8FD3C7' : '#2F8F84');

  const searchResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return searchCities(trimmed, 40);
  }, [query]);

  const commitLocation = useCallback(
    (item) => {
      if (!item || !isValidCoord(item.latitude, item.longitude)) return;

      Keyboard.dismiss();
      onSelectCity?.({
        name: item.type === 'city' ? item.city : item.district || item.name,
        city: item.city,
        district: item.district || 'Merkez',
        plate: item.plate || '',
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        type: item.type || 'city',
        source: 'manual',
      });
    },
    [onSelectCity]
  );

  const handleGPS = useCallback(() => {
    if (locationLoading || typeof onUseCurrentLocation !== 'function') return;
    Keyboard.dismiss();
    onUseCurrentLocation();
  }, [locationLoading, onUseCurrentLocation]);

  const clearSearch = useCallback(() => {
    setQuery('');
  }, []);

  const hasQuery = query.trim().length > 0;

  const activeLocationLabel = selectedCity
    ? selectedCity.district &&
      selectedCity.district !== 'Merkez' &&
      selectedCity.district !== selectedCity.city
      ? `${selectedCity.district}, ${selectedCity.city}`
      : selectedCity.city || selectedCity.name
    : null;

  const renderResultItem = useCallback(
    ({ item }) => {
      const isSelected =
        selectedCity?.city === item.city &&
        (selectedCity?.district || 'Merkez') === (item.district || 'Merkez') &&
        (selectedCity?.plate || '') === (item.plate || '');

      return (
        <Pressable
          onPress={() => commitLocation(item)}
          style={({ pressed }) => [
            styles.rowCard,
            {
              backgroundColor: isSelected
                ? isDark
                  ? 'rgba(143, 211, 199, 0.14)'
                  : colors.primaryContainer
                : glass,
              borderColor: isSelected ? accent : glassBorder,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: isSelected
                  ? accent
                  : isDark
                    ? 'rgba(255,255,255,0.07)'
                    : colors.surfaceVariant,
              },
            ]}
          >
            <Ionicons
              name={item.type === 'city' ? 'business-outline' : 'location-outline'}
              size={18}
              color={isSelected ? (isDark ? '#0B1718' : '#FFFFFF') : accent}
            />
          </View>

          <View style={styles.rowBody}>
            <Text
              numberOfLines={1}
              style={[
                TYPOGRAPHY.titleMedium,
                { color: colors.textPrimary },
              ]}
            >
              {item.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                TYPOGRAPHY.bodySmall,
                { color: colors.textSecondary },
              ]}
            >
              {item.subtitle || (item.type === 'city' ? 'İl' : item.city)}
            </Text>
          </View>

          <Ionicons
            name={isSelected ? 'checkmark-circle' : 'chevron-forward'}
            size={19}
            color={isSelected ? accent : colors.textSecondary}
          />
        </Pressable>
      );
    },
    [accent, colors, commitLocation, glass, glassBorder, isDark, selectedCity]
  );

  const keyExtractor = useCallback(
    (item, index) => `${item.id || item.plate || 'loc'}-${item.name}-${index}`,
    []
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View pointerEvents="none" style={styles.ambientLayer}>
        <LinearGradient
          colors={
            isDark
              ? ['#163A3D', '#122628', colors.background || '#0A0F18']
              : [
                  colors.gradientStart || '#E6E2FF',
                  colors.gradientEnd || '#F6F5FC',
                  colors.background,
                ]
          }
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={
            isDark
              ? ['rgba(143, 211, 199, 0.12)', 'transparent']
              : ['rgba(232, 195, 116, 0.16)', 'transparent']
          }
          start={{ x: 0.85, y: 0 }}
          end={{ x: 0.25, y: 0.55 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: glass,
              borderColor: glassBorder,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={colors.textPrimary}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={[TYPOGRAPHY.headlineMedium, { color: colors.textPrimary }]}>
            Konum ara
          </Text>
          <Text
            style={[
              TYPOGRAPHY.bodySmall,
              { color: colors.textSecondary, marginTop: 2 },
            ]}
          >
            Gökyüzünü görmek istediğin yeri seç
          </Text>
        </View>
      </View>

      <View style={styles.searchSection}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: isDark
                ? 'rgba(13, 26, 28, 0.86)'
                : colors.surface,
              borderColor: isFocused || hasQuery ? accent : glassBorder,
            },
          ]}
        >
          <Ionicons
            name="search"
            size={19}
            color={isFocused || hasQuery ? accent : colors.textSecondary}
          />

          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="İl, ilçe veya plaka kodu yaz..."
            placeholderTextColor={colors.textSecondary}
            style={[
              TYPOGRAPHY.bodyLarge,
              styles.searchInput,
              { color: colors.textPrimary },
            ]}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="words"
          />

          {query.length > 0 && (
            <Pressable
              onPress={clearSearch}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Aramayı temizle"
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={colors.textSecondary}
              />
            </Pressable>
          )}
        </View>
      </View>

      {hasQuery ? (
        <FlatList
          data={searchResults}
          keyExtractor={keyExtractor}
          renderItem={renderResultItem}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            searchResults.length > 0 ? (
              <Text
                style={[
                  TYPOGRAPHY.labelMedium,
                  { color: colors.textSecondary, marginBottom: SPACING.sm },
                ]}
              >
                {searchResults.length} KONUM BULUNDU
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: glass, borderColor: glassBorder },
              ]}
            >
              <View
                style={[
                  styles.emptyIconWrap,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : colors.surfaceVariant,
                  },
                ]}
              >
                <Ionicons name="compass-outline" size={26} color={accent} />
              </View>
              <Text
                style={[
                  TYPOGRAPHY.titleMedium,
                  { color: colors.textPrimary, textAlign: 'center' },
                ]}
              >
                Sonuç bulunamadı
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.bodyMedium,
                  { color: colors.textSecondary, textAlign: 'center' },
                ]}
              >
                “{query.trim()}” için eşleşen bir il veya ilçe yok.
              </Text>
            </View>
          }
        />
      ) : (
        <View style={styles.idleContent}>
          <Pressable
            onPress={handleGPS}
            disabled={locationLoading || typeof onUseCurrentLocation !== 'function'}
            style={({ pressed }) => [
              styles.gpsCard,
              {
                borderColor: glassBorder,
                opacity: pressed || locationLoading ? 0.8 : 1,
              },
            ]}
          >
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(143, 211, 199, 0.16)', 'rgba(13, 26, 28, 0.88)']
                  : [colors.primaryContainer, colors.surface]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <View
              style={[
                styles.gpsIcon,
                {
                  backgroundColor: isDark
                    ? 'rgba(232, 195, 116, 0.14)'
                    : colors.tertiaryContainer,
                },
              ]}
            >
              {locationLoading ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? '#E8C374' : colors.tertiary}
                />
              ) : (
                <Ionicons
                  name="navigate"
                  size={21}
                  color={isDark ? '#E8C374' : colors.tertiary}
                />
              )}
            </View>

            <View style={styles.rowBody}>
              <Text style={[TYPOGRAPHY.titleMedium, { color: colors.textPrimary }]}>
                {locationLoading
                  ? 'Konumun belirleniyor...'
                  : 'Mevcut konumumu kullan'}
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.bodySmall,
                  { color: colors.textSecondary, marginTop: 2 },
                ]}
              >
                GPS ile bulunduğun noktayı otomatik algıla
              </Text>
            </View>

            <View
              style={[
                styles.gpsArrow,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : colors.surfaceVariant,
                },
              ]}
            >
              <Ionicons
                name="arrow-forward"
                size={16}
                color={colors.textPrimary}
              />
            </View>
          </Pressable>

          {activeLocationLabel && (
            <View
              style={[
                styles.activeCard,
                { backgroundColor: glass, borderColor: glassBorder },
              ]}
            >
              <View style={[styles.activeDot, { backgroundColor: accent }]} />
              <Text
                style={[TYPOGRAPHY.bodySmall, { color: colors.textSecondary }]}
              >
                Aktif konum:
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  TYPOGRAPHY.titleMedium,
                  { color: colors.textPrimary, flex: 1 },
                ]}
              >
                {activeLocationLabel}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.guideCard,
              { backgroundColor: glass, borderColor: glassBorder },
            ]}
          >
            <View
              style={[
                styles.guideIconRing,
                {
                  backgroundColor: isDark
                    ? 'rgba(143, 211, 199, 0.12)'
                    : colors.primaryContainer,
                  borderColor: glassBorder,
                },
              ]}
            >
              <Ionicons name="planet-outline" size={28} color={accent} />
            </View>

            <Text
              style={[
                TYPOGRAPHY.titleLarge,
                { color: colors.textPrimary, textAlign: 'center' },
              ]}
            >
              Türkiye genelinde anında ara
            </Text>

            <Text
              style={[
                TYPOGRAPHY.bodyMedium,
                {
                  color: colors.textSecondary,
                  textAlign: 'center',
                  maxWidth: 270,
                },
              ]}
            >
              İl adı, ilçe adı veya plaka kodu yazmaya başladığında sonuçlar anında listelenir.
            </Text>

            <View style={styles.hintRow}>
              {['81 İl', 'Tüm İlçeler', 'Plaka Kodu'].map((label, idx) => (
                <View
                  key={label}
                  style={[
                    styles.hintPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.06)'
                        : colors.surfaceVariant,
                      borderColor: glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TYPOGRAPHY.labelMedium,
                      { color: idx === 2 ? '#E8C374' : accent },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <BottomNavBar
        active="search"
        onHome={onHome || onBack}
        onSearch={() => {}}
        onSettings={onOpenSettings || (() => {})}
        theme={safeTheme}
        isDark={isDark}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  ambientLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  searchSection: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  searchBox: {
    height: 54,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 112,
  },
  idleContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 112,
    gap: SPACING.md,
  },
  gpsCard: {
    borderRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    overflow: 'hidden',
  },
  gpsIcon: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsArrow: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCard: {
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
  },
  guideCard: {
    borderRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  guideIconRing: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xxs,
  },
  hintRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  hintPill: {
    height: 30,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCard: {
    minHeight: 62,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    marginBottom: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  emptyBox: {
    borderRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  emptyIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xxs,
  },
});

export default memo(SearchScreen);