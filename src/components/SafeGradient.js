import React from "react";
import { LinearGradient } from "expo-linear-gradient";

// Native LinearGradient, geçersiz renk (null/undefined/boş) içeren bir
// "colors" dizisinde çökebiliyor. Bu sarmalayıcı diziyi doğrular:
// - Dizi değilse şeffaf gradyana düşer.
// - Geçersiz her öğe şeffaf ile değiştirilir (uzunluk korunur; locations eşleşsin).
const TRANSPARENT = "rgba(0,0,0,0)";
const FALLBACK = [TRANSPARENT, TRANSPARENT];

function sanitizeColors(colors) {
  if (!Array.isArray(colors) || colors.length < 2) return FALLBACK;

  let changed = false;
  const clean = colors.map((color) => {
    if (typeof color === "string" && color.trim().length > 0) return color;
    changed = true;
    return TRANSPARENT;
  });

  return changed ? clean : colors;
}

function SafeGradient({ colors, ...props }) {
  const safeColors = sanitizeColors(colors);

  if (__DEV__ && safeColors !== colors) {
    console.warn("[SafeGradient] Geçersiz colors düzeltildi:", colors);
  }

  return <LinearGradient {...props} colors={safeColors} />;
}

export default SafeGradient;
