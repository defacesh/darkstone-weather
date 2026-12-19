import { useCallback, useEffect, useRef, useState } from "react";
import { fetchWeatherForecast } from "../services/weatherService";
import { getCachedWeather, setCachedWeather } from "../services/storageService";

export function useWeatherForecast({ name, latitude, longitude, unit }) {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [isCached, setIsCached] = useState(false);

  const requestId = useRef(0);
  const mounted = useRef(true);
  const hasForecastRef = useRef(false);

  useEffect(() => {
    hasForecastRef.current = Boolean(forecast);
  }, [forecast]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      const currentRequest = ++requestId.current;
      const target = { name, latitude, longitude };

      if (isRefresh) {
        setRefreshing(true);
      } else if (!hasForecastRef.current) {
        setLoading(true);
      }

      setError("");

      try {
        const data = await fetchWeatherForecast(target, unit);

        if (!mounted.current || currentRequest !== requestId.current) return;

        setForecast(data);
        setIsCached(false);
        setError("");

        setCachedWeather(data, { unit }).catch((cacheError) => {
          console.warn("Hava durumu önbelleğe kaydedilemedi:", cacheError);
        });
      } catch (fetchError) {
        if (!mounted.current || currentRequest !== requestId.current) return;

        console.warn("Hava durumu alınamadı:", fetchError?.message);

        try {
          const cached = await getCachedWeather({ city: target, unit });

          if (!mounted.current || currentRequest !== requestId.current) return;

          if (cached) {
            setForecast(cached);
            setIsCached(true);
            setError("Güncel hava durumu alınamadı. Son kayıtlı bilgiler gösteriliyor.");
          } else if (!hasForecastRef.current) {
            setForecast(null);
            setIsCached(false);
            setError(
              "Hava durumu bilgilerine şu anda ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyebilirsiniz."
            );
          } else {
            setError("Güncel hava durumu alınamadı. Mevcut veriler gösteriliyor.");
          }
        } catch (_cacheError) {
          if (!mounted.current || currentRequest !== requestId.current) return;

          if (!hasForecastRef.current) {
            setForecast(null);
            setIsCached(false);
          }

          setError("Hava durumu bilgilerine şu anda ulaşılamıyor.");
        }
      } finally {
        if (mounted.current && currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [name, latitude, longitude, unit]
  );

  useEffect(() => {
    const timerId = setTimeout(() => {
      loadData(false);
    }, 0);

    return () => {
      clearTimeout(timerId);
      requestId.current += 1;
    };
  }, [loadData]);

  return { forecast, loading, refreshing, error, isCached, loadData };
}
