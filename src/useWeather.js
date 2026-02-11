import { useState, useEffect, useCallback } from 'react';

const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_API = 'https://api.open-meteo.com/v1/forecast';
const NWS_API = 'https://api.weather.gov';

// RNR Farms location: 25 Hessian Rd, Belle Mead, NJ 08502
const FARM_LAT = 40.4288;
const FARM_LON = -74.6386;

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
 * Fetches 10-day forecast + current conditions from Open-Meteo.
 */
async function fetchForecast(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    hourly: 'temperature_2m',
    daily: 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    precipitation_unit: 'inch',
    forecast_days: '10',
    timezone: 'auto',
  });

  const res = await fetch(`${FORECAST_API}?${params}`);
  if (!res.ok) throw new Error('Forecast request failed');
  return res.json();
}

/**
 * Haversine formula to calculate distance between two lat/lon points in miles.
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 3958.8; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Fetches the nearest NWS observation station and its latest observation.
 */
async function fetchNearestStation(lat, lon) {
  try {
    // Step 1: Get grid point info
    const pointRes = await fetch(`${NWS_API}/points/${lat},${lon}`, {
      headers: { 'User-Agent': 'RNR-Farms-Sugaring-Forecaster' },
    });
    if (!pointRes.ok) return null;
    const pointData = await pointRes.json();

    // Step 2: Get nearby stations
    const stationsUrl = pointData.properties?.observationStations;
    if (!stationsUrl) return null;

    const stationsRes = await fetch(stationsUrl, {
      headers: { 'User-Agent': 'RNR-Farms-Sugaring-Forecaster' },
    });
    if (!stationsRes.ok) return null;
    const stationsData = await stationsRes.json();

    const nearest = stationsData.features?.[0];
    if (!nearest) return null;

    const stationId = nearest.properties.stationIdentifier;
    const stationName = nearest.properties.name;
    const [stnLon, stnLat] = nearest.geometry.coordinates;
    const distanceMi = haversineDistance(FARM_LAT, FARM_LON, stnLat, stnLon);

    return {
      id: stationId,
      name: stationName,
      lat: stnLat,
      lon: stnLon,
      distanceMi: Math.round(distanceMi * 10) / 10,
    };
  } catch {
    return null;
  }
}

/**
 * Transforms raw API data into per-day objects with hourly temps + current conditions.
 */
function transformForecast(raw) {
  const { daily, hourly, current } = raw;
  const days = [];

  for (let i = 0; i < daily.time.length; i++) {
    const date = daily.time[i];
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

  // Extract current conditions
  const currentWeather = current
    ? {
        time: current.time,
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        precipitation: current.precipitation,
        weatherCode: current.weather_code,
        cloudCover: current.cloud_cover,
        windSpeed: current.wind_speed_10m,
        windDirection: current.wind_direction_10m,
        windGusts: current.wind_gusts_10m,
        isDay: current.is_day,
      }
    : null;

  // Grid point coordinates from API response (nearest model grid point)
  const gridPoint = {
    lat: raw.latitude,
    lon: raw.longitude,
    elevation: raw.elevation,
  };

  return { days, currentWeather, gridPoint };
}

/**
 * Custom hook for weather data fetching.
 * @param {string} zip - Zip code
 * @returns {{ days, location, currentWeather, station, gridPoint, loading, error, refetch }}
 */
export function useWeather(zip) {
  const [days, setDays] = useState([]);
  const [location, setLocation] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [station, setStation] = useState(null);
  const [gridPoint, setGridPoint] = useState(null);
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
      setDays(transformed.days);
      setCurrentWeather(transformed.currentWeather);
      setGridPoint(transformed.gridPoint);

      // Fetch station info in parallel (non-blocking — don't fail if NWS is down)
      fetchNearestStation(geo.lat, geo.lon).then((s) => {
        if (s) setStation(s);
      });
    } catch (err) {
      setError(err.message);
      setDays([]);
      setCurrentWeather(null);
    } finally {
      setLoading(false);
    }
  }, [zip]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { days, location, currentWeather, station, gridPoint, loading, error, refetch: fetchData };
}
