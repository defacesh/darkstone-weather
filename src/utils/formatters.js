
const isValidNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

// --------------------------------------------------
// SICAKLIK
// --------------------------------------------------

export function formatTemp(value, unit = "metric") {
  if (!isValidNumber(value)) return "--";

  const suffix = unit === "imperial" ? "°F" : "°C";

  return `${Math.round(value)}${suffix}`;
}

// --------------------------------------------------
// SAAT
// --------------------------------------------------

export function formatHour(isoString) {
  if (!isoString || typeof isoString !== "string") {
    return "--:--";
  }

  // Open-Meteo saatlik verileri:
  // 2026-12-15T14:00
  // Bu formatta saat dilimi dönüşümü yapmadan saati alıyoruz.
  const timeMatch = isoString.match(/T(\d{2}):(\d{2})/);

  if (timeMatch) {
    return `${timeMatch[1]}:${timeMatch[2]}`;
  }

  // Yalnızca saat içeren değerler için
  const hourMatch = isoString.match(/^(\d{1,2}):(\d{2})$/);

  if (hourMatch) {
    return `${hourMatch[1].padStart(2, "0")}:${hourMatch[2]}`;
  }

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return `${String(date.getHours()).padStart(2, "0")}:00`;
}

// --------------------------------------------------
// GÜN
// --------------------------------------------------

export function formatDay(isoString) {
  if (!isoString || typeof isoString !== "string") {
    return "--";
  }

  // YYYY-MM-DD formatını doğrudan parçalayarak
  // UTC kaynaklı gün kaymasını önlüyoruz.
  const dateMatch = isoString.match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  let date;

  if (dateMatch) {
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]) - 1;
    const day = Number(dateMatch[3]);

    date = new Date(year, month, day, 12, 0, 0);
  } else {
    date = new Date(isoString);
  }

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleDateString("tr-TR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// --------------------------------------------------
// TARİH VE SAAT
// --------------------------------------------------

export function formatDateTime(isoString) {
  if (!isoString) return "--";

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// --------------------------------------------------
// GÜNÜN TARİHİ
// --------------------------------------------------

export function isToday(isoString) {
  if (!isoString) return false;

  const match = String(isoString).match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  const date = match
    ? new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        12
      )
    : new Date(isoString);

  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

// --------------------------------------------------
// YARIN MI?
// --------------------------------------------------

export function isTomorrow(isoString) {
  if (!isoString) return false;

  const match = String(isoString).match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  const date = match
    ? new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        12
      )
    : new Date(isoString);

  if (Number.isNaN(date.getTime())) return false;

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return (
    date.getFullYear() === tomorrow.getFullYear() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getDate() === tomorrow.getDate()
  );
}
