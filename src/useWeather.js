import { useState, useEffect, useCallback } from 'react';

const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_API = 'https://api.open-meteo.com/v1/forecast';

/**
 * Resolves a US zip code to lat/long using Open-Meteo geocoding.
 * Searches by postal code name match.
 */
async function geocodeZip(zip) {
  const res = await fetch(
    `${GEO_API}?name=${encodeURIComponent(zip)}&count=5&language=en&format=json&country_code=US`
  );
  if (!res.ok) throw new Error('Geocoding request failed');
  const data = await res.json();

  if (!data.results || data.results.length === 0) {
    throw new Error(`No location found for zip code "${zip}"`);
  }

  // Try to find a result matching the zip in the name or postcodes
  const match =
    data.results.find(
      (r) =>
        r.postcodes?.some((p) => p.startsWith(zip)) ||
        r.name === zip
    ) || data.results[0];

  return {
    lat: match.latitude,
    lon: match.longitude,
    name: match.name,
    admin1: match.admin1 || '',
  };
}

/**
 * Fetches 10-day forecast from Open-Meteo.
 */
async function fetchForecast(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    hourly: 'temperature_2m',
    daily: 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    temperature_unit: 'fahrenheit',
    forecast_days: '10',
    timezone: 'auto',
  });

  const res = await fetch(`${FORECAST_API}?${params}`);
  if (!res.ok) throw new Error('Forecast request failed');
  return res.json();
}

/**
 * Transforms raw API data into per-day objects with hourly temps.
 */
function transformForecast(raw) {
  const { daily, hourly } = raw;
  const days = [];

  for (let i = 0; i < daily.time.length; i++) {
    const date = daily.time[i];
    // Extract hourly temps for this day (24 hours per day)
    const startIdx = i * 24;
    const hourlyTemps = hourly.temperature_2m.slice(startIdx, startIdx + 24);

    days.push({
      date,
      minTemp: daily.temperature_2m_min[i],
      maxTemp: daily.temperature_2m_max[i],
      hourlyTemps,
      weatherCode: daily.weather_code[i],
      precipSum: daily.precipitation_sum[i],
      precipProb: daily.precipitation_probability_max[i],
      windMax: daily.wind_speed_10m_max[i],
    });
  }

  return days;
}

/**
 * Custom hook for weather data fetching.
 * @param {string} zip - Zip code
 * @returns {{ days, location, loading, error, refetch }}
 */
export function useWeather(zip) {
  const [days, setDays] = useState([]);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!zip || zip.length < 3) return;

    setLoading(true);
    setError(null);

    try {
      const geo = await geocodeZip(zip);
      setLocation(geo);

      const raw = await fetchForecast(geo.lat, geo.lon);
      const transformed = transformForecast(raw);
      setDays(transformed);
    } catch (err) {
      setError(err.message);
      setDays([]);
    } finally {
      setLoading(false);
    }
  }, [zip]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { days, location, loading, error, refetch: fetchData };
}
