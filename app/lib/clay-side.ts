// The Code view: the pot tips onto its side, and its outline is a graph of speed over time.
import { TOP, along, clamp, packed } from "./clay.ts";
import type { Glaze, Pot } from "./clay.ts";
import { BARE, RAW, cloud, ditherAt, sine, tone } from "./clay-paint.ts";
import type { Spot } from "./clay-paint.ts";

const INK = { light: packed("#171717")[0], dark: packed("#fafafa")[0] };
const FAINT = { light: packed("#a3a3a3")[0], dark: packed("#737373")[0] };

export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where it lies: under the shelf, with `below` kept clear under it for the marks and the words. */
export function lying(width: number, height: number, { floor, reach, shelf }: Spot, below: number) {
  const left = Math.round(width * 0.05);
  const base = Math.round(Math.min(floor - reach * 0.12, height - below));
  return { left, wide: width - left * 2, base, high: (base - shelf - reach * 0.15) / 0.96 };
}
type Lying = ReturnType<typeof lying>;

/** One side of the pot as it tips over: 0 is standing on the wheel, 1 is lying down, foot to the left. */
export function tipped(pot: Pot, up: Spot, down: Lying, amount: number): [number, number][] {
  const turn = (smooth(amount) * Math.PI) / 2;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const settle = smooth(amount);
  return pot.r.map((r, i) => {
    const out = -r * up.reach;
    const high = (i / TOP) * pot.h * up.tallest;
    const x = up.cx + out * cos + high * sin;
    const y = up.floor + out * sin - high * cos;
    return [x + (down.left + (i / TOP) * down.wide - x) * settle, y + (down.base - r * down.high - y) * settle];
  });
}

/**
 * Draw the pot on its side. Under it, a square moves at the speed the outline says, past marks that are
 * one even beat apart: far apart where it's quick, close where it's slow.
 */
export function drawSide(px: Uint32Array, width: number, height: number, pot: Pot, glaze: Glaze, dark: boolean, up: Spot, down: Lying, curve: number[], amount: number, beat: number) {
  if (amount <= 0) return;
  const ink = dark ? INK.dark : INK.light;
  const faint = dark ? FAINT.dark : FAINT.light;
  const dot = (x: number, y: number, size: number, c: number) => {
    for (let yy = Math.round(y); yy < Math.round(y) + size; yy++) {
      for (let xx = Math.round(x); xx < Math.round(x) + size; xx++) {
        if (xx >= 0 && yy >= 0 && xx < width && yy < height) px[yy * width + xx] = c;
      }
    }
  };
  const { left, wide, base, high } = down;
  const here = clamp((amount - 0.55) / 0.45, 0, 1);

  // The body, filling in once the outline has nearly settled.
  if (here > 0) {
    for (let x = left; x < left + wide; x++) {
      const share = (x + 0.5 - left) / wide;
      const at = share * TOP;
      const k = Math.min(TOP - 1, Math.floor(at));
      const r = (pot.r[k] + (pot.r[k + 1] - pot.r[k]) * (at - k)) * high;
      for (let y = Math.max(0, Math.round(base - r)); y < base && y < height; y++) {
        if (ditherAt(x, y) > here) continue;
        const n = (base - y) / r;
        const over = share - BARE - (sine(n * 7 + 1) * 0.6 + sine(n * 15) * 0.4) * 0.012; // past where the glaze stopped
        const groove = sine(share * 74 + n * 0.6) * 0.02 + cloud(share * 1.5, n * 0.5) * 0.05;
        const shine = over < 0 ? 0 : over < 0.006 ? -0.26 : n > 0.68 && n < 0.8 ? 0.24 : 0;
        px[y * width + x] = tone(over < 0 ? RAW : glaze.tones, x, y, 0.1 + n * 0.6 + groove + shine);
      }
    }
  }

  // The outline.
  const points = tipped(pot, up, down, amount);
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let s = 0; s <= n; s++) dot(x1 + ((x2 - x1) * s) / n - 1, y1 + ((y2 - y1) * s) / n - 1, 2, ink);
  }
  if (amount < 1) return;

  // The marks, the square that runs past them, and the line that shows the moment on the pot.
  const track = base + 8;
  for (const v of curve) for (let i = 0; i < 4; i++) dot(left + v * (wide - 1), track + i, 1, faint);
  const now = clamp(beat, 0, 1);
  const at = left + now * (wide - 1);
  const r = pot.r[Math.round(now * TOP)] * high;
  for (let y = Math.round(base - r) - 4; y < base + 2; y++) dot(at, y, 1, ink);
  dot(left + along(curve, now) * (wide - 1) - 4, track - 2, 8, dark ? glaze.tones[3] : glaze.tones[2]);
}
