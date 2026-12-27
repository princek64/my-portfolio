// Puts the cat on the screen. Its pictures are bent into place on the graphics card, on a canvas of its
// own that sits over the pot. The eyes are drawn here, not photographed, so they can look anywhere.
import { ARM, BALL, BODY, CELL, GRID, LIDS, NECKLINE, PITCHES, SHADE, STRIP, YAWS, armAt, bodyAt, headAt, stripAt } from "./clay-cat.ts";
import type { Mouth, Move, Pose, Room } from "./clay-cat.ts";
import { TILT } from "./clay-paint.ts";
import sheet from "./clay-cat-sheet.webp";
import eyes from "./clay-cat-eyes.webp";

/**
 * The sheet: heads at the top, five across. Under them the eyes with lower lids, ten across. Then the chest,
 * the arms, one under the other, and next to each arm the shadow it leaves on the pot.
 */
const GAP = 12; // between one kind of picture and the next, so nothing leaks across when they're drawn small
const SHEET = { w: CELL.w * CELL.px * YAWS.length, h: 0, strips: CELL.h * CELL.px * PITCHES.length + GAP, rest: 0 };
SHEET.rest = SHEET.strips + 5 * STRIP.h * CELL.px + GAP;
SHEET.h = SHEET.rest + BODY.h * CELL.px;
const ARMS = BODY.w * CELL.px;
const SHADES = ARMS + ARM.w * CELL.px + 10;

const VERT = `#version 300 es
in vec2 at; in vec2 from; uniform vec4 box; out vec2 uv; out vec2 p;
void main() { p = at; uv = from; gl_Position = vec4((at - box.xy) * box.zw * 2. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; in vec2 p; out vec4 ink;
uniform sampler2D sheet, eyes, head;
uniform int kind; uniform float much, fade, pupil; uniform vec2 sheetSize;
uniform vec4 strip, lower, upper; uniform float lids;   // where the eyes are in this picture, and the two sets of lids to mix
uniform vec2 eyeAt[2]; uniform mat3 eyeUndo[2];
uniform vec4 mouth; uniform bool clip, behind; uniform vec3 sides; // middle, height, hole, one clay pixel, and how wide the pot is

/** One eye: pale green, darker round the outside, with threads running out from the pupil. */
vec3 eye(vec2 q, mat3 undo) {
  vec3 n = vec3(q / ${BALL.toFixed(2)}, 0.); float d = dot(n.xy, n.xy); n.z = sqrt(max(0., 1. - d));
  vec3 e = undo * n; float r = length(e.xy) * ${BALL.toFixed(2)}, a = atan(e.y, e.x);
  vec3 col = mix(vec3(.63, .61, .39), vec3(.46, .45, .27), smoothstep(1.2, 2.6, r));
  col *= .92 + .07 * sin(a * 23. + sin(a * 7.) * 3.) + .28 * smoothstep(-.6, 1., dot(normalize(e.xy + 1e-4), vec2(.35, -.9)));
  col = mix(col, vec3(.08, .06, .04), smoothstep(2.5, 2.9, r));
  vec2 hole = vec2(mix(.3, 1.72, pupil), mix(1.45, 1.76, pupil));
  float in_ = length(e.xy * ${BALL.toFixed(2)} / hole);
  col = mix(vec3(.045, .04, .038) + .05 * smoothstep(.2, -1., n.y), col, smoothstep(.88, 1.1, in_));
  return e.z > 0. ? col : vec3(.09, .07, .05);
}
/** The window, in the eye. */
float shine(vec2 q) { vec2 s = abs(q - vec2(-.68, .74)); return (1. - smoothstep(.26, .5, s.x)) * (1. - smoothstep(.32, .6, s.y)) * .92 + .12 * (1. - smoothstep(.2, .9, length(q - vec2(.9, -1.)))); }

void main() {
  if (kind == 0) {
    vec4 c = texture(sheet, uv / sheetSize); float open = texture(eyes, uv / sheetSize).r;
    vec2 s = uv - strip.xy, room = min(s, strip.zw - s);
    if (lids > 0. && room.x > 0. && room.y > 0.) {
      float k = smoothstep(5., 11., min(room.x, room.y));
      vec4 a = lower.z > 0. ? texture(sheet, (lower.xy + s) / sheetSize) : c, b = texture(sheet, (upper.xy + s) / sheetSize);
      float oa = lower.z > 0. ? texture(eyes, (lower.xy + s) / sheetSize).r : open, ob = texture(eyes, (upper.xy + s) / sheetSize).r;
      c = mix(c, mix(a, b, lids), k); open = mix(open, mix(oa, ob, lids), k);
    }
    if (open > .02) {
      int i = distance(p, eyeAt[0]) < distance(p, eyeAt[1]) ? 0 : 1; vec2 q = p - eyeAt[i];
      float light = clamp(dot(c.rgb, vec3(.3, .6, .1)) / .74, 0., 1.35);
      c.rgb = mix(c.rgb, eye(q, eyeUndo[i]) * mix(.35, 1., light) + shine(q) * smoothstep(.35, .9, open), clamp(open * 1.15, 0., 1.) * c.a);
    }
    // Behind the others goes only the top of the head: the whiskers would show twice.
    ink = c * much * (behind ? 1. - smoothstep(-10., 15., s.y) : 1.); return;
  }
  if (clip) {
    // The same clay pixels the pot is made of, so the edge of the rim fits.
    vec2 c = (floor(p / mouth.w) + .5) * mouth.w; float u = (c.x - mouth.x) / mouth.z;
    if (c.y < mouth.y - (abs(u) < 1. ? sqrt(1. - u * u) * mouth.z * ${TILT.toFixed(3)} : 0.)) discard;
  }
  // A shadow can't fall further out than the clay.
  float down = clamp(-p.y / ${NECKLINE.toFixed(1)}, 0., 2.);
  if (kind == 3 && abs(p.x - mouth.x) > (down < 1. ? mix(sides.x, sides.y, down) : mix(sides.y, sides.z, down - 1.)) - mouth.w) discard;
  ink = (kind == 1 ? texture(head, uv) : texture(sheet, uv / sheetSize)) * fade;
}`;

const load = (src: string) =>
  new Promise<HTMLImageElement>((yes, no) => {
    const img = new Image();
    img.onload = () => yes(img);
    img.onerror = no;
    img.fetchPriority = "low"; // it's needed once the pot's done, not before
    img.src = src;
  });

/** How many screen pixels one of its own is. 1 is as sharp as the screen goes. */
export const GRAIN = 1;

/** Get the cat ready. `ready` runs when its pictures are in. Gives back null if this browser can't draw it. */
export function startCat(canvas: HTMLCanvasElement, ready: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  let loaded: HTMLImageElement[] | null = null;
  let gone = false;
  let kit: ReturnType<typeof build> | null = null;

  function build(images: HTMLImageElement[]) {
    const g = gl!;
    const program = g.createProgram()!;
    for (const [type, code] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = g.createShader(type)!;
      g.shaderSource(shader, code);
      g.compileShader(shader);
      g.attachShader(program, shader);
    }
    g.bindAttribLocation(program, 0, "at");
    g.bindAttribLocation(program, 1, "from");
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) return null;
    g.useProgram(program);
    const texture = (unit: number) => {
      const t = g.createTexture();
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, t);
      for (const side of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, side, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      return t;
    };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    images.forEach((img, i) => {
      texture(i);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    });
    const canvasOf = texture(2);
    const frame = g.createFramebuffer();
    const names = ["box", "sheet", "eyes", "head", "kind", "much", "fade", "pupil", "sheetSize", "strip", "lower", "upper", "lids", "eyeAt", "eyeUndo", "mouth", "clip", "behind", "sides"];
    const u = Object.fromEntries(names.map((n) => [n, g.getUniformLocation(program, n)]));
    [u.sheet, u.eyes, u.head].forEach((where, i) => g.uniform1i(where, i));
    g.uniform2f(u.sheetSize, SHEET.w, SHEET.h);

    // Where each grid point is in a picture, and the two triangles between every four of them.
    const from = new Float32Array(GRID.w * GRID.h * 2);
    for (let i = 0; i < GRID.w * GRID.h; i++) from.set([((i % GRID.w) / (GRID.w - 1)) * CELL.w * CELL.px, (Math.floor(i / GRID.w) / (GRID.h - 1)) * CELL.h * CELL.px], i * 2);
    const order: number[] = [];
    for (let y = 0; y < GRID.h - 1; y++) for (let x = 0; x < GRID.w - 1; x++) { const a = y * GRID.w + x; order.push(a, a + 1, a + GRID.w, a + 1, a + GRID.w + 1, a + GRID.w); }
    const [spots, froms, faces] = [g.createBuffer(), g.createBuffer(), g.createBuffer()];
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, faces);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.enableVertexAttribArray(1);
    const feed = (at: Float32Array, uv: Float32Array) => {
      [[spots, at], [froms, uv]].forEach(([buffer, data], i) => {
        g.bindBuffer(g.ARRAY_BUFFER, buffer as WebGLBuffer);
        g.bufferData(g.ARRAY_BUFFER, data as Float32Array, g.DYNAMIC_DRAW);
        g.vertexAttribPointer(i, 2, g.FLOAT, false, 0, 0);
      });
    };
    return { g, u, from, faces: order.length, feed, canvasOf, frame, made: [0, 0] };
  }

  Promise.all([sheet.src, eyes.src].map(load))
    .then((images) => {
      if (gone) return;
      loaded = images;
      kit = build(images);
      if (kit) ready();
    })
    .catch(() => {});
  // The browser can take the graphics card away and give it back.
  const lost = (e: Event) => {
    e.preventDefault();
    kit = null;
  };
  const found = () => {
    if (loaded) kit = build(loaded);
    if (kit) ready();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", found);

  let css = "";
  return {
    ready: () => !!kit,
    clear() {
      if (kit) kit.g.clear(kit.g.COLOR_BUFFER_BIT);
    },
    /** Draw it. `cell` is a clay pixel in css pixels, and `gone` is how much of it has faded. */
    draw(pose: Pose, room: Room, mouth: Mouth, cell: number, gone = 0) {
      if (!kit) return;
      const { g, u, from, faces, feed, canvasOf, frame, made } = kit;
      const { unit, left, right, up, down } = room;
      // The box starts on a clay pixel, so both canvases have the same grid.
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const [bx, by] = [Math.floor(mouth.cx + left * unit), Math.floor(mouth.front - up * unit)];
      const [bw, bh] = [Math.ceil((right - left) * unit), Math.ceil((up + down) * unit)];
      const [w, h] = [Math.round((bw * cell * dpr) / GRAIN), Math.round((bh * cell * dpr) / GRAIN)];
      const now = `width:${bw * cell}px;height:${bh * cell}px;transform:translate(${bx * cell}px,${by * cell}px)`;
      if (now !== css) canvas.style.cssText = css = now;
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      if (made[0] !== w || made[1] !== h) {
        g.activeTexture(g.TEXTURE2);
        g.bindTexture(g.TEXTURE_2D, canvasOf);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
        g.bindFramebuffer(g.FRAMEBUFFER, frame);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, canvasOf, 0);
        [made[0], made[1]] = [w, h];
      }
      const box = [(bx - mouth.cx) / unit, (mouth.front - by - bh) / unit, unit / bw, unit / bh] as const;
      g.viewport(0, 0, w, h);
      g.uniform4f(u.box, ...box);
      // In the cat's steps from the front of the mouth. `mouth.y` is the middle of the hole.
      g.uniform4f(u.mouth, 0, (mouth.front - mouth.y) / unit, mouth.hole / unit, 1 / unit);
      g.uniform3f(u.sides, mouth.sides[0] / unit, mouth.sides[1] / unit, mouth.sides[2] / unit);
      g.enable(g.BLEND);
      g.clearColor(0, 0, 0, 0);

      // The head, on its own first: the pictures it's between, mixed, and then the top of the head from each one behind that.
      g.bindFramebuffer(g.FRAMEBUFFER, frame);
      g.activeTexture(g.TEXTURE2);
      g.bindTexture(g.TEXTURE_2D, null);
      g.clear(g.COLOR_BUFFER_BIT);
      const { views, eyes: balls } = headAt(pose);
      g.uniform1i(u.kind, 0);
      g.uniform1i(u.clip, 0);
      g.uniform1f(u.pupil, pose.pupil);
      g.uniform2fv(u.eyeAt, balls.flatMap((e) => e.at));
      g.uniformMatrix3fv(u.eyeUndo, true, balls.flatMap((e) => e.undo.flat()));
      let low = 0;
      while (low < LIDS.length - 2 && pose.lids > LIDS[low + 1]) low++;
      g.uniform1f(u.lids, pose.lids < 0.01 ? 0 : Math.max(0.001, (pose.lids - LIDS[low]) / (LIDS[low + 1] - LIDS[low])));
      const [sw, sh] = [STRIP.w * CELL.px, STRIP.h * CELL.px];
      const lidAt = (set: number, n: number) => {
        const k = (set - 1) * YAWS.length * PITCHES.length + n;
        return [(k % 10) * sw, SHEET.strips + Math.floor(k / 10) * sh, set, 0] as const;
      };
      const uv = new Float32Array(from.length);
      const head = (behind: boolean) => {
        g.uniform1i(u.behind, behind ? 1 : 0);
        g.blendFunc(behind ? g.ONE_MINUS_DST_ALPHA : g.ONE, g.ONE);
        for (const { view: [i, j], much, under, to } of views) {
          const strong = behind ? (much > 0.996 ? 0 : under) : much;
          if (!strong) continue;
          const [cx, cy] = [i * CELL.w * CELL.px, j * CELL.h * CELL.px];
          for (let k = 0; k < uv.length; k += 2) [uv[k], uv[k + 1]] = [cx + from[k], cy + from[k + 1]];
          const [sx, sy] = stripAt(i, j);
          const n = j * YAWS.length + i;
          g.uniform4f(u.strip, cx + sx, cy + sy, sw, sh);
          g.uniform4f(u.lower, ...(low ? lidAt(low, n) : ([0, 0, 0, 0] as const)));
          g.uniform4f(u.upper, ...lidAt(low + 1, n));
          g.uniform1f(u.much, strong);
          feed(to, uv);
          g.drawElements(g.TRIANGLES, faces, g.UNSIGNED_SHORT, 0);
        }
      };
      head(false);
      head(true);

      // Then the whole cat, back to front.
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      g.activeTexture(g.TEXTURE2);
      g.bindTexture(g.TEXTURE_2D, canvasOf);
      g.clear(g.COLOR_BUFFER_BIT);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const shown = Math.max(0, 1 - gone);
      g.uniform1f(u.fade, shown);
      // One of the pictures under the heads, bent into place.
      const at = new Float32Array(from.length);
      const picture = (kind: number, clip: boolean, { left, top, w, h }: typeof BODY, x: number, y: number, move: Move) => {
        for (let k = 0; k < uv.length; k += 2) {
          const [across, along] = [from[k] / (CELL.w * CELL.px), from[k + 1] / (CELL.h * CELL.px)];
          [at[k], at[k + 1]] = move(left + across * w, top - along * h);
          [uv[k], uv[k + 1]] = [x + across * w * CELL.px, y + along * h * CELL.px];
        }
        g.uniform1i(u.kind, kind);
        g.uniform1i(u.clip, clip ? 1 : 0);
        feed(at, uv);
        g.drawElements(g.TRIANGLES, faces, g.UNSIGNED_SHORT, 0);
      };
      const mirrored = (box: typeof ARM, k: 0 | 1) => (k ? box : { ...box, left: -box.left - box.w });
      const arm = (k: 0 | 1) => {
        const over = pose.paws[k];
        const [move, y] = [armAt(pose, k, mouth, room), SHEET.rest + k * ARM.h * CELL.px];
        g.uniform1f(u.fade, shown * Math.min(1, Math.max(0, (over - 0.7) / 0.3)));
        if (over > 0.7) picture(3, false, mirrored(SHADE, k), SHADES, y, move);
        g.uniform1f(u.fade, shown);
        picture(2, over < 0.5, mirrored(ARM, k), ARMS, y, move);
      };
      const both = [0, 1] as const;
      picture(2, true, BODY, 0, SHEET.rest, bodyAt(pose, mouth, room));
      // An arm that's on its way over passes in front of the chin. After that the chin can lie on it.
      for (const k of both) if (pose.paws[k] >= 1) arm(k);
      const [l, t, r, d] = [box[0], box[1] + 1 / box[3], box[0] + 1 / box[2], box[1]];
      g.uniform1i(u.kind, 1);
      g.uniform1i(u.clip, 1);
      feed(new Float32Array([l, t, r, t, l, d, r, d]), new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]));
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      for (const k of both) if (pose.paws[k] > 0 && pose.paws[k] < 1) arm(k);
    },
    stop() {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", found);
    },
  };
}
