import turkeyCities from '../data/turkeyCities.json';

function normalizeText(value = '') {
  return String(value)
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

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

function buildLocations(cities = []) {
  if (!Array.isArray(cities)) return [];

  return cities.flatMap((city) => {
    if (!city || !city.city) return [];

    const plate = String(city.plate ?? '').padStart(2, '0');
    const districts = Array.isArray(city.districts) ? city.districts : [];

    const merkezDistrict =
      districts.find((d) => normalizeText(d?.name) === 'merkez') ||
      districts[0];

    const locations = [];

    if (isValidCoord(merkezDistrict?.lat, merkezDistrict?.lon)) {
      locations.push({
        id: `city-${plate}`,
        name: city.city,
        city: city.city,
        district: 'Merkez',
        plate,
        latitude: Number(merkezDistrict.lat),
        longitude: Number(merkezDistrict.lon),
        type: 'city',
        subtitle: plate ? `İl · ${plate}` : 'İl',
      });
    }

    for (const district of districts) {
      if (!district?.name || !isValidCoord(district.lat, district.lon)) {
        continue;
      }

      locations.push({
        id: `district-${plate}-${normalizeText(district.name)}`,
        name: district.name,
        city: city.city,
        district: district.name,
        plate,
        latitude: Number(district.lat),
        longitude: Number(district.lon),
        type: 'district',
        subtitle: plate ? `${city.city} · ${plate}` : city.city,
      });
    }

    return locations;
  });
}

const allLocations = buildLocations(turkeyCities);

const indexedLocations = allLocations.map((location) => ({
  location,
  normName: normalizeText(location.name),
  normCity: normalizeText(location.city),
  normDistrict: normalizeText(location.district),
  normPlate: normalizeText(location.plate),
}));

export function searchCities(query = '', limit = 30) {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return allLocations.filter((item) => item.type === 'city').slice(0, limit);
  }

  const isPlateQuery = /^\d{1,2}$/.test(normalizedQuery);

  if (!isPlateQuery && normalizedQuery.length < 2) {
    return [];
  }

  return indexedLocations
    .map(({ location, normName, normCity, normDistrict, normPlate }) => {
      let score = 0;

      if (isPlateQuery) {
        const paddedQuery = normalizedQuery.padStart(2, '0');
        if (normPlate === paddedQuery) {
          score = location.type === 'city' ? 95 : 65;
        }
      } else if (normName === normalizedQuery) {
        score = 100;
      } else if (normName.startsWith(normalizedQuery)) {
        score = 80;
      } else if (normDistrict.startsWith(normalizedQuery)) {
        score = 70;
      } else if (normCity.startsWith(normalizedQuery)) {
        score = 60;
      } else if (
        normName.includes(normalizedQuery) ||
        normCity.includes(normalizedQuery)
      ) {
        score = 40;
      }

      return { location, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.location.type !== b.location.type) {
        return a.location.type === 'city' ? -1 : 1;
      }
      return a.location.name.localeCompare(b.location.name, 'tr-TR');
    })
    .slice(0, Math.max(1, limit))
    .map((entry) => entry.location);
}

export function getAllCities() {
  return turkeyCities;
}

export function getAllLocations() {
  return allLocations;
}