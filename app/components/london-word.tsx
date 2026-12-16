"use client";

import { useEffect, useState } from "react";
import { parseCurrent, sayWeather, sayWeatherForReaders, type LondonNow } from "app/lib/weather";
import { WeatherIcon } from "./weather-icons";

/**
 * The word "London", and beside it the weather in London right now: an icon and
 * the temperature.
 *
 * It asks Open-Meteo (open-meteo.com) from the visitor's own browser, so there is
 * no key and no server to keep up. The answer is checked before anything shows
 * (see parseCurrent), and if the lookup fails, is slow, or isn't something we
 * recognise, the weather is simply left out and you see the word on its own.
 * Never a guess. It's asked again every ten minutes.
 */
const URL =
  "https://api.open-meteo.com/v1/forecast?latitude=51.5072&longitude=-0.1276&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=Europe%2FLondon";
const STORE = "london-weather";
const FRESH_MS = 10 * 60 * 1000;
const GIVE_UP_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 6000;

type Reading = { now: LondonNow; at: number };

// The raw answer is kept for ten minutes and checked again each time it's read.
function readStored(): Reading | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (!raw) return null;
    const { at, json } = JSON.parse(raw);
    if (typeof at !== "number" || Date.now() - at > FRESH_MS) return null;
    const now = parseCurrent(json);
    return now ? { now, at } : null;
  } catch {
    return null;
  }
}

async function ask(): Promise<Reading | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(URL, { signal: ctl.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const now = parseCurrent(json);
    if (!now) return null;
    const at = Date.now();
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ at, json }));
    } catch {}
    return { now, at };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function LondonWord() {
  const [reading, setReading] = useState<Reading | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const fresh = await ask();
      if (!alive) return;
      // Keep the last good reading for a while if one lookup fails, but not for long.
      setReading((old) => fresh ?? (old && Date.now() - old.at < GIVE_UP_MS ? old : null));
    };
    const stored = readStored();
    if (stored) setReading(stored);
    else refresh();
    const timer = setInterval(refresh, FRESH_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const w = reading?.now;
  return (
    <>
      London
      {w && (
        <span
          className="wx-chip ml-2 inline-flex items-center gap-1 whitespace-nowrap align-[-3px]"
          title={`${sayWeather(w)} Weather data by Open-Meteo.com`}
        >
          <WeatherIcon kind={w.kind} isDay={w.isDay} className="h-[18px] w-[18px] stroke-[1.7]" />
          <span aria-hidden="true" className="tabular-nums">
            {w.temp}°
          </span>
          <span className="sr-only">{sayWeatherForReaders(w)}</span>
        </span>
      )}
    </>
  );
}
