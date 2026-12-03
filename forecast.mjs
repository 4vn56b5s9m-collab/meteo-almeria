export const farms = [
  { id: 'mateo', name: 'Finca Cortijo Mateo', location: 'Venta Gaspar · 04120 Almería', latitude: 36.8673, longitude: -2.386 },
  { id: 'nijar', name: 'Finca Níjar', location: 'El Viso · cerca del Mesón Hotel El 21', latitude: 36.86959, longitude: -2.22968 },
];

export const thresholds = { gust: 50, rain: 10, probability: 70 };
const dailyFields = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'wind_direction_10m_dominant', 'wind_speed_10m_max', 'wind_gusts_10m_max',
  'rain_sum', 'showers_sum', 'precipitation_probability_max',
];
const hourlyFields = ['relative_humidity_2m', 'cloud_cover'];

export async function fetchForecast(farm) {
  const params = new URLSearchParams({
    latitude: farm.latitude, longitude: farm.longitude,
    daily: dailyFields.join(','), hourly: hourlyFields.join(','),
    forecast_days: '7', timezone: 'Europe/Madrid', wind_speed_unit: 'kmh',
  });
  const result = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
    signal: AbortSignal.timeout(12000), cache: 'no-store',
  });
  if (!result.ok) throw new Error('Open-Meteo HTTP ' + result.status);
  return parseForecast(await result.json());
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function parseForecast({ daily, hourly }) {
  if (daily?.time?.length !== 7 || !hourly?.time?.length ||
      !dailyFields.every(field => daily[field]?.length === 7) ||
      !hourlyFields.every(field => hourly[field]?.length === hourly.time.length)) {
    throw new Error('Previsión incompleta');
  }
  const byDay = new Map(daily.time.map(date => [date, { humidity: [], clouds: [] }]));
  hourly.time.forEach((time, index) => {
    const day = byDay.get(time.slice(0, 10));
    if (!day) return;
    if (Number.isFinite(hourly.relative_humidity_2m[index])) day.humidity.push(hourly.relative_humidity_2m[index]);
    if (Number.isFinite(hourly.cloud_cover[index])) day.clouds.push(hourly.cloud_cover[index]);
  });
  return daily.time.map((date, index) => ({
    date, code: daily.weather_code[index],
    max: daily.temperature_2m_max[index], min: daily.temperature_2m_min[index],
    direction: daily.wind_direction_10m_dominant[index],
    wind: daily.wind_speed_10m_max[index], gust: daily.wind_gusts_10m_max[index],
    humidity: mean(byDay.get(date).humidity), clouds: mean(byDay.get(date).clouds),
    rain: [daily.rain_sum[index], daily.showers_sum[index]].every(Number.isFinite)
      ? daily.rain_sum[index] + daily.showers_sum[index] : null,
    probability: daily.precipitation_probability_max[index],
  }));
}

export function dayAlerts(day) {
  const alerts = [];
  if (day.gust >= thresholds.gust) alerts.push('Rachas de ' + Math.round(day.gust) + ' km/h');
  if (day.rain >= thresholds.rain) alerts.push('Lluvia de ' + formatNumber(day.rain, 1) + ' mm');
  if (day.probability >= thresholds.probability) alerts.push(day.probability + ' % de prob. máx. de precipitación');
  return alerts;
}

export function direction(degrees) {
  return Number.isFinite(degrees)
    ? ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(degrees / 45) % 8] : '—';
}

export function weather(code) {
  const types = [
    [[0], '☀️', 'Despejado'], [[1, 2], '⛅', 'Parcialmente nuboso'], [[3], '☁️', 'Cubierto'],
    [[45, 48], '🌫️', 'Niebla'], [[51, 53, 55, 56, 57], '🌦️', 'Llovizna'],
    [[61, 63, 65, 66, 67, 80, 81, 82], '🌧️', 'Lluvia o chubascos'],
    [[71, 73, 75, 77, 85, 86], '❄️', 'Nieve'], [[95, 96, 99], '⛈️', 'Tormenta'],
  ];
  const match = types.find(([codes]) => codes.includes(code));
  return match ? match.slice(1) : ['—', 'Sin datos'];
}

export function formatNumber(value, decimals = 0) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat('es-ES', { maximumFractionDigits: decimals }).format(value) : '—';
}
