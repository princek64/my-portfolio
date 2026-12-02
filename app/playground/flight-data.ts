// A small, made-up flight set so the layouts have something to show. Same
// shape as the thesis data (London to Europe), but about 4,000 rows instead of
// 81,000, and none of the fares are real.

export type Flight = {
  id: string;
  airline: string;
  number: string;
  city: string;
  country: string;
  from: string;
  to: string;
  date: string; // YYYY-MM-DD
  departs: string;
  arrives: string;
  minutes: number;
  stops: number;
  price: number;
};

const places = [
  { city: "Paris", country: "France", to: "CDG", mins: 80, base: 38 },
  { city: "Amsterdam", country: "Netherlands", to: "AMS", mins: 75, base: 36 },
  { city: "Barcelona", country: "Spain", to: "BCN", mins: 135, base: 48 },
  { city: "Rome", country: "Italy", to: "FCO", mins: 160, base: 56 },
  { city: "Lisbon", country: "Portugal", to: "LIS", mins: 170, base: 60 },
  { city: "Madrid", country: "Spain", to: "MAD", mins: 145, base: 52 },
  { city: "Berlin", country: "Germany", to: "BER", mins: 110, base: 44 },
  { city: "Athens", country: "Greece", to: "ATH", mins: 215, base: 70 },
  { city: "Prague", country: "Czechia", to: "PRG", mins: 105, base: 42 },
  { city: "Dublin", country: "Ireland", to: "DUB", mins: 85, base: 34 },
  { city: "Milan", country: "Italy", to: "MXP", mins: 120, base: 50 },
  { city: "Vienna", country: "Austria", to: "VIE", mins: 130, base: 50 },
  { city: "Copenhagen", country: "Denmark", to: "CPH", mins: 105, base: 46 },
  { city: "Reykjavik", country: "Iceland", to: "KEF", mins: 190, base: 92 },
];

const airlines = ["easyJet", "Ryanair", "Wizz Air", "Vueling", "Jet2", "British Airways", "Transavia"];
const origins = ["LGW", "STN", "LTN", "LHR"];

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (mins: number) => `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;

function build(): Flight[] {
  const out: Flight[] = [];
  const start = new Date(Date.UTC(2026, 9, 1));
  places.forEach((p, pi) => {
    const rand = rng(1000 + pi * 77);
    for (let d = 0; d < 92; d++) {
      const day = new Date(start.getTime() + d * 86400000);
      const date = day.toISOString().slice(0, 10);
      const dow = day.getUTCDay();
      const weekend = dow === 5 || dow === 6 || dow === 0;
      for (let k = 0; k < 3; k++) {
        const stops = k === 2 ? 1 : 0;
        const minutes = p.mins + Math.round(rand() * 14) + (stops ? 90 + Math.round(rand() * 60) : 0);
        const dep = (6 + Math.floor(rand() * 15)) * 60 + Math.floor(rand() * 4) * 15;
        let price = p.base * (0.75 + rand() * 0.7) * (weekend ? 1.22 : 1) * (stops ? 0.82 : 1);
        price = Math.round(price * 100) / 100;
        const ai = Math.floor(rand() * airlines.length);
        out.push({
          id: `${p.to}-${date}-${k}`,
          airline: airlines[ai],
          number: `${airlines[ai].slice(0, 2).toUpperCase()}${1000 + Math.floor(rand() * 8999)}`,
          city: p.city,
          country: p.country,
          from: origins[Math.floor(rand() * origins.length)],
          to: p.to,
          date,
          departs: clock(dep),
          arrives: clock(dep + minutes),
          minutes,
          stops,
          price,
        });
      }
    }
  });
  return out;
}

export const flights = build();
export const cityNames = places.map((p) => p.city);
