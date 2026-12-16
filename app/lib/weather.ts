/**
 * What the weather in London is right now, from Open-Meteo (open-meteo.com).
 *
 * The one rule: show the weather only when the answer is complete and the
 * weather code is one we know. Anything else gives null, so the page shows no
 * weather at all. It never shows a guess.
 *
 * Codes are the WMO weather interpretation codes Open-Meteo returns.
 */

export type WeatherKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy-rain"
  | "showers"
  | "sleet"
  | "snow"
  | "storm";

export type LondonNow = {
  code: number;
  kind: WeatherKind;
  /** 1 light, 2 moderate, 3 heavy: how many drops or flakes to draw. */
  intensity: 1 | 2 | 3;
  isDay: boolean;
  label: string;
  /** Whole degrees C. */
  temp: number;
  feelsLike: number;
};

type Entry = { kind: WeatherKind; intensity: 1 | 2 | 3; label: string; night?: string };

const CODES: Record<number, Entry> = {
  0: { kind: "clear", intensity: 1, label: "Sunny", night: "Clear" },
  1: { kind: "partly", intensity: 1, label: "Mostly sunny", night: "Mostly clear" },
  2: { kind: "partly", intensity: 2, label: "Partly cloudy" },
  3: { kind: "cloudy", intensity: 2, label: "Cloudy" },
  45: { kind: "fog", intensity: 2, label: "Fog" },
  48: { kind: "fog", intensity: 3, label: "Freezing fog" },
  51: { kind: "drizzle", intensity: 1, label: "Light drizzle" },
  53: { kind: "drizzle", intensity: 2, label: "Drizzle" },
  55: { kind: "drizzle", intensity: 3, label: "Heavy drizzle" },
  56: { kind: "sleet", intensity: 1, label: "Light freezing drizzle" },
  57: { kind: "sleet", intensity: 2, label: "Freezing drizzle" },
  61: { kind: "rain", intensity: 1, label: "Light rain" },
  63: { kind: "rain", intensity: 2, label: "Rain" },
  65: { kind: "heavy-rain", intensity: 3, label: "Heavy rain" },
  66: { kind: "sleet", intensity: 2, label: "Light freezing rain" },
  67: { kind: "sleet", intensity: 3, label: "Freezing rain" },
  71: { kind: "snow", intensity: 1, label: "Light snow" },
  73: { kind: "snow", intensity: 2, label: "Snow" },
  75: { kind: "snow", intensity: 3, label: "Heavy snow" },
  77: { kind: "snow", intensity: 1, label: "Snow grains" },
  80: { kind: "showers", intensity: 1, label: "Light showers" },
  81: { kind: "showers", intensity: 2, label: "Showers" },
  82: { kind: "showers", intensity: 3, label: "Heavy showers" },
  85: { kind: "snow", intensity: 1, label: "Light snow showers" },
  86: { kind: "snow", intensity: 3, label: "Snow showers" },
  95: { kind: "storm", intensity: 2, label: "Thunderstorm" },
  96: { kind: "storm", intensity: 3, label: "Thunderstorm with hail" },
  99: { kind: "storm", intensity: 3, label: "Thunderstorm with heavy hail" },
};

export const KNOWN_CODES = Object.keys(CODES).map(Number);

export function describeWeather(code: number, isDay: boolean) {
  const e = CODES[code];
  if (!e) return null;
  return { kind: e.kind, intensity: e.intensity, label: !isDay && e.night ? e.night : e.label };
}

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
// Round to whole degrees, and never show "-0".
const whole = (n: number) => Math.round(n) + 0;

/**
 * Reads an Open-Meteo response. Returns null unless every field we use is
 * present and sensible.
 */
export function parseCurrent(json: unknown): LondonNow | null {
  const c = (json as { current?: Record<string, unknown> } | null)?.current;
  if (!c || typeof c !== "object") return null;
  const { temperature_2m, apparent_temperature, weather_code, is_day } = c;
  if (!finite(temperature_2m) || !finite(apparent_temperature) || !finite(weather_code)) return null;
  if (is_day !== 0 && is_day !== 1) return null;
  if (temperature_2m < -30 || temperature_2m > 50) return null; // not a London reading
  if (apparent_temperature < -50 || apparent_temperature > 60) return null;
  const isDay = is_day === 1;
  const d = describeWeather(weather_code, isDay);
  if (!d) return null;
  return {
    code: weather_code,
    kind: d.kind,
    intensity: d.intensity,
    isDay,
    label: d.label,
    temp: whole(temperature_2m),
    feelsLike: whole(apparent_temperature),
  };
}

/** The sentence for the tooltip. */
export function sayWeather(w: LondonNow) {
  return `Right now in London: ${w.label}, ${w.temp}° (feels like ${w.feelsLike}°).`;
}

/** The sentence for screen readers, which already know the place from the words before it. */
export function sayWeatherForReaders(w: LondonNow) {
  return `Right now: ${w.label}, ${w.temp} degrees, feels like ${w.feelsLike}.`;
}
