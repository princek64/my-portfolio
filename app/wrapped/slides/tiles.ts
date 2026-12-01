/** The cream wall behind every slide: a few tiles glossier, dirtier or replaced, as on a real platform. */
export type WallTile = { left: number; top: number; fill: string };

const TILE = 36;

export function wallTiles(seed: number): WallTile[] {
  let state = seed;
  const rand = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
  const tiles: WallTile[] = [];
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 15; col++) {
      const x = col * TILE;
      const y = row * TILE;
      // The header band and the platform edge cover the rest.
      if (y + TILE > 34 && y < 134) continue;
      if (y + TILE > 540) continue;
      const v = rand();
      let fill: string | null = null;
      if (v < 0.03) fill = "#E0D6BA";
      else if (v < 0.06) fill = "#F4EFE2";
      else if (v < 0.16) fill = "rgba(255,255,255,0.32)";
      else if (v < 0.24) fill = "rgba(110,90,50,0.09)";
      if (fill) tiles.push({ left: x + 2, top: y + 2, fill });
    }
  }
  return tiles;
}

/** A small seeded random generator, so tile colours are the same on every render. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
