// The season weather calendar: a whole spring of forecasts fixed at season start by the seeded
// random source, so the player can plan watering around the rain that is coming.

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAINY = 'rainy';

export const WEATHER_LABELS = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rain' };

/** Build the forecast for every day of the season: mostly sun, some cloud, regular rain. */
export function buildSeasonForecast(random, totalDays) {
  const forecast = [];
  for (let day = 0; day < totalDays; day += 1) {
    const roll = random();
    forecast.push(roll < 0.52 ? WEATHER_SUNNY : roll < 0.78 ? WEATHER_CLOUDY : WEATHER_RAINY);
  }
  // Guarantee early rain so a new gardener sees beds watered by the sky at least once.
  if (!forecast.slice(0, 6).includes(WEATHER_RAINY)) forecast[3] = WEATHER_RAINY;
  return forecast;
}

export function weatherForDay(forecast, dayNumber) {
  return forecast[dayNumber - 1] ?? WEATHER_SUNNY;
}
