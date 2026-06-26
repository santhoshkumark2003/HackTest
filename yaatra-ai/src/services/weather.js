import { geocode } from './maps.js';

const OWM_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

const CONDITIONS = {
  Thunderstorm: { icon: '⛈️', label: 'Thunderstorm' },
  Drizzle:      { icon: '🌦️', label: 'Drizzle' },
  Rain:         { icon: '🌧️', label: 'Rain' },
  Snow:         { icon: '❄️', label: 'Snow' },
  Clear:        { icon: '☀️', label: 'Clear' },
  Clouds:       { icon: '☁️', label: 'Cloudy' },
  Mist:         { icon: '🌫️', label: 'Misty' },
  Fog:          { icon: '🌫️', label: 'Foggy' },
  Haze:         { icon: '🌫️', label: 'Hazy' },
};

export async function getForecast(destination) {
  const { lat, lng } = await geocode(destination);

  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&units=metric&cnt=8&appid=${OWM_KEY}`
  );
  const data = await res.json();
  if (data.cod !== '200') throw new Error(`Weather: ${data.message}`);

  const items = data.list;
  const temps = items.map(i => i.main.temp);
  const main = items[0].weather[0].main;
  const condition = CONDITIONS[main] || { icon: '🌤️', label: main };

  const rainRisk = items.some(i =>
    ['Rain', 'Drizzle', 'Thunderstorm'].includes(i.weather[0].main)
  );

  return {
    temp: Math.round(items[0].main.temp),
    feelsLike: Math.round(items[0].main.feels_like),
    high: Math.round(Math.max(...temps)),
    low: Math.round(Math.min(...temps)),
    humidity: items[0].main.humidity,
    windSpeed: Math.round(items[0].wind.speed * 3.6), // m/s → km/h
    condition,
    rainRisk,
    city: data.city.name,
    description: items[0].weather[0].description,
  };
}
