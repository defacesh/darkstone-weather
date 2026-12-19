import * as Location from "expo-location";

const LOCATION_TIMEOUT = 15000;
const LAST_KNOWN_MAX_AGE_MS = 60000;
const LAST_KNOWN_MAX_DISTANCE_M = 1500;
const GEOCODE_TIMEOUT = 8000;

/**
 * Bir işlemi belirlenen süre sonunda sonlandırır.
 */
function withTimeout(promise, timeout, errorCode) {
  let timer;

  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorCode));
    }, timeout);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

/**
 * Koordinatları doğrular.
 */
function isValidCoordinates(latitude, longitude) {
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

/**
 * Reverse geocode adresinden il, ilçe ve görünen ad üretir.
 */
function parseAddressDetails(place) {
  if (!place) {
    return {
      name: "Mevcut Konum",
      city: "",
      district: "",
      address: null,
    };
  }

  const rawDistrict = cleanPart(place.district);
  const rawSubregion = cleanPart(place.subregion);
  const rawCity = cleanPart(place.city);
  const rawRegion = cleanPart(place.region);

  const city = rawCity || rawRegion || "";

  // İlçe için önce district/subregion değerini al; şehirle aynıysa boş bırak
  const candidateDistrict = rawDistrict || rawSubregion || "";
  const district =
    candidateDistrict &&
    candidateDistrict.toLocaleLowerCase("tr-TR") !==
      city.toLocaleLowerCase("tr-TR")
      ? candidateDistrict
      : "";

  const name =
    district && city
      ? `${district}, ${city}`
      : city || district || "Mevcut Konum";

  return {
    name,
    city,
    district,
    address: {
      district: rawDistrict || null,
      subregion: rawSubregion || null,
      city: rawCity || null,
      region: rawRegion || null,
    },
  };
}

/**
 * Ayrıntılı konum izni kontrolü.
 */
async function requestLocationPermission() {
  const existingPermission =
    await Location.getForegroundPermissionsAsync();

  if (existingPermission.status === "granted") {
    return "granted";
  }

  if (!existingPermission.canAskAgain) {
    return "denied";
  }

  const requestedPermission =
    await Location.requestForegroundPermissionsAsync();

  return requestedPermission.status;
}

/**
 * Ayrıntılı konum sonucu:
 *
 * status:
 * - granted
 * - denied
 * - unavailable
 * - timeout
 * - error
 *
 * location:
 * - name
 * - city
 * - district
 * - latitude
 * - longitude
 * - accuracy
 * - timestamp
 * - address
 */
export async function requestForegroundLocationDetailed() {
  try {
    // 1. İzin kontrolü
    const permissionStatus =
      await requestLocationPermission();

    if (permissionStatus !== "granted") {
      return {
        status: "denied",
        location: null,
      };
    }

    // 2. Güncel konumu al
    let position = null;

    try {
      position = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        }),
        LOCATION_TIMEOUT,
        "LOCATION_TIMEOUT"
      );
    } catch (freshError) {
      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: LAST_KNOWN_MAX_AGE_MS,
        requiredAccuracy: LAST_KNOWN_MAX_DISTANCE_M,
      }).catch(() => null);

      const lastLat = Number(lastKnown?.coords?.latitude);
      const lastLon = Number(lastKnown?.coords?.longitude);

      if (
        lastKnown?.coords &&
        isValidCoordinates(lastLat, lastLon) &&
        typeof lastKnown.timestamp === "number" &&
        Date.now() - lastKnown.timestamp <= LAST_KNOWN_MAX_AGE_MS
      ) {
        position = lastKnown;
      } else {
        throw freshError;
      }
    }

    if (!position?.coords) {
      return {
        status: "unavailable",
        location: null,
      };
    }

    const latitude = Number(position.coords.latitude);
    const longitude = Number(position.coords.longitude);

    if (!isValidCoordinates(latitude, longitude)) {
      return {
        status: "unavailable",
        location: null,
      };
    }

    const accuracy = Number.isFinite(Number(position.coords.accuracy))
      ? Number(position.coords.accuracy)
      : null;

    // 3. Koordinatları başlangıçta koru
    const location = {
      name: "Mevcut Konum",
      city: "",
      district: "",
      latitude,
      longitude,
      accuracy,
      timestamp: position.timestamp || Date.now(),
      address: null,
    };

    // 4. Adres çözümleme
    try {
      const places = await withTimeout(
        Location.reverseGeocodeAsync({
          latitude,
          longitude,
        }),
        GEOCODE_TIMEOUT,
        "GEOCODE_TIMEOUT"
      );

      if (places?.length > 0) {
        const parsed = parseAddressDetails(places[0]);
        location.name = parsed.name;
        location.city = parsed.city;
        location.district = parsed.district;
        location.address = parsed.address;
      }
    } catch (error) {
      console.warn(
        "Adres bilgisi alınamadı:",
        error?.message
      );
    }

    return {
      status: "granted",
      location,
    };
  } catch (error) {
    if (error?.message === "LOCATION_TIMEOUT") {
      return {
        status: "timeout",
        location: null,
      };
    }

    console.warn("Konum alınamadı:", error);

    return {
      status: "error",
      location: null,
    };
  }
}

/**
 * Eski fonksiyonla geriye dönük uyumluluk.
 *
 * Başarılı: { name, latitude, longitude }
 * Başarısız: null
 */
export async function requestForegroundLocation() {
  const result = await requestForegroundLocationDetailed();

  if (!result.location) return null;

  return {
    name: result.location.name,
    latitude: result.location.latitude,
    longitude: result.location.longitude,
  };
}