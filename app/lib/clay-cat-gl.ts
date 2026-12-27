// Puts the cat on the screen. Its pictures are bent into place on the graphics card, on a canvas of its
// own that sits over the pot. The eyes and their lids are drawn here, so they can look anywhere and shut in one go.
import { ARM, BALL, BODY, CELL, GRID, NECKLINE, PITCHES, SHADE, YAWS, armAt, bodyAt, eyesDown, headAt } from "./clay-cat.ts";
import type { Mouth, Move, Pose, Room } from "./clay-cat.ts";
import { TILT } from "./clay-paint.ts";
import sheet from "./clay-cat-sheet.webp";
import eyes from "./clay-cat-eyes.webp";

/**
 * The sheet: heads at the top, five across, with their eyes shut. Under them the chest, the arms, one under the
 * other, and next to each arm the shadow it leaves on the pot. `eyes` says where an eye can show in each head.
 */
const GAP = 12; // between one kind of picture and the next, so nothing leaks across when they're drawn small
const SHEET = { w: CELL.w * CELL.px * YAWS.length, h: 0, heads: CELL.h * CELL.px * PITCHES.length, rest: 0 };
SHEET.rest = SHEET.heads + GAP;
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
uniform int kind; uniform float much, fade, pupil, lids, brow, fine; uniform vec2 sheetSize, headSize;
uniform vec2 eyeAt[2], eyeOut[2], ballAt[2]; uniform vec4 eyeOnto[2]; uniform mat3 eyeUndo[2];
uniform vec4 mouth; uniform bool clip, behind; uniform vec3 sides; // middle, height, hole, one clay pixel, and how wide the pot is

/** The ball: grey green, paler near the middle, with threads running out from the pupil. */
vec3 ball(vec2 q, mat3 undo) {
  vec3 n = vec3(q / ${BALL.toFixed(2)}, 0.); float d = dot(n.xy, n.xy); n.z = sqrt(max(0., 1. - d));
  vec3 e = undo * n; vec2 f = e.xy * ${BALL.toFixed(2)}; float r = length(f), a = atan(e.y, e.x);
  vec3 col = mix(vec3(.65, .65, .49), vec3(.49, .50, .385), smoothstep(.9, 2.3, r));
  col *= .95 + .03 * sin(a * 23. + sin(a * 7.) * 3.) + .22 * smoothstep(-.6, 1., dot(f / max(r, .001), vec2(.45, -.85)));
  col = mix(col, vec3(.06, .055, .05), smoothstep(2.3, 2.6, r));
  vec2 hole = vec2(mix(.22, 1.74, pupil), mix(1.12, 1.78, pupil));
  return e.z > 0. ? mix(vec3(.03, .028, .032), col, smoothstep(.84, 1.14, length(f / hole))) : vec3(.06, .055, .05);
}
/** The window, in the eye. */
float shine(vec2 q) {
  q -= vec2(-.78, .86); q = vec2(q.x * .94 - q.y * .34, q.x * .34 + q.y * .94); vec2 s = max(abs(q) - vec2(.1, .27), 0.);
  return .9 * (1. - smoothstep(.06, .3, length(s)));
}

/** From the page onto the eye: how far along it from the nose outwards, and how far up. It's round, so that takes a few goes. */
vec2 onto(vec2 q, int i) {
  vec2 s = vec2(0.);
  for (int k = 0; k < 5; k++) { vec2 g = q - eyeOut[i] * (s.y * (.052 * s.x + .0535 * s.y) - .0046 * s.x * s.x); s = clamp(vec2(dot(eyeOnto[i].xz, g), dot(eyeOnto[i].yw, g)), -6., 6.); }
  return s;
}
/** The edges of an open eye, above and below the line from corner to corner. Traced off a photo. */
float over(float u) { float s = clamp((u - .64) / (u < .64 ? -4.16 : 2.88), 0., 1.); return 3.02 * (u < .64 ? pow(1. - pow(s, 1.29), .68) : pow(1. - pow(s, 2.73), .36)); }
float under(float u) { float s = clamp((u - .72) / (u < .72 ? -4.35 : 2.76), 0., 1.); return -1.64 * (u < .72 ? pow(1. - pow(s, 1.47), 1.6) : pow(1. - pow(s, 2.39), .62)); }

/** An eye on the fur: a black rim, the ball inside it, and lids that slide. The top one does the work. */
vec3 eye(vec3 fur, int i, float seen) {
  vec2 s = onto(p - eyeAt[i], i); float u = clamp(s.x, -3.52, 3.52), room = 1. - u * u / 12.4, soft = max(fine * .8, .07);
  float line = -.6 * room - .13 * (u + 3.52);                   // where they meet: low, and curved like a smile
  float top = over(u) + .06, low = under(u) - .06;
  // The top one comes down level, with a soft arch. Leaning to the nose it's a frown, and leaning out it's sad.
  // An eye sits at a tilt, so level on the page leans here. Only the last bit turns into the smile it shuts in.
  float last = smoothstep(.62, 1., lids);
  float cap = mix(mix(4.7, -.8, lids) - mix(.16, .44, min(1., lids * 1.6)) * u - .1 * u * u, line + .16 * room, last), k = clamp(.5 + (cap - top) / 1.1, 0., 1.);
  float t = mix(cap, top, k) - .275 * k * (1. - k) * (1. - lids), b = mix(low, line - .16 * room, lids * lids * (3. - 2. * lids));
  float shut_ = smoothstep(.03, .35, lids), inside = min(t - s.y, s.y - b), side = 3.5 - abs(s.x);
  // The fur by the edge of a lid is pale, and it comes along.
  fur = mix(fur, vec3(.78, .775, .76) * (.55 + .6 * fur.g), .35 * shut_ * room * exp(-abs(s.y - (t + b) * .5) * .9));
  float open = min(t - s.y - mix(.32, .2, lids), s.y - b - mix(.34, .2, lids));
  vec2 q = p - ballAt[i];
  vec3 col = ball(q, eyeUndo[i]) * mix(.42, 1.04, smoothstep(-.1, 1.3, t - s.y - .3)) + shine(q) * smoothstep(.0, .25, open);
  col += vec3(.10, .08, .09) * exp(-dot(s - vec2(-1.9, .1), s - vec2(-1.9, .1)) * 2.);   // the pink of the corner, in the shade
  col = mix(vec3(.05, .044, .044), col, smoothstep(-soft, soft, open));
  return mix(fur, col, smoothstep(-soft, soft, min(inside, side * 2.)) * seen);
}

void main() {
  if (kind == 0) {
    vec4 c = texture(sheet, uv / sheetSize); float seen = smoothstep(.3, .75, texture(eyes, uv / headSize).r);
    if (seen > 0.) c.rgb = eye(c.rgb, distance(p, eyeAt[0]) < distance(p, eyeAt[1]) ? 0 : 1, seen * c.a);
    // Behind the others goes only the top of the head: the whiskers would show twice.
    ink = c * much * (behind ? 1. - smoothstep(0., ${(5 * CELL.px).toFixed(1)}, uv.y - brow) : 1.); return;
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
    const names = ["box", "sheet", "eyes", "head", "kind", "much", "fade", "pupil", "lids", "brow", "fine", "sheetSize", "headSize", "eyeAt", "eyeOut", "ballAt", "eyeOnto", "eyeUndo", "mouth", "clip", "behind", "sides"];
    const u = Object.fromEntries(names.map((n) => [n, g.getUniformLocation(program, n)]));
    [u.sheet, u.eyes, u.head].forEach((where, i) => g.uniform1i(where, i));
    g.uniform2f(u.sheetSize, SHEET.w, SHEET.h);
    g.uniform2f(u.headSize, SHEET.w, SHEET.heads);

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
      g.uniform1f(u.lids, pose.lids);
      g.uniform1f(u.fine, 1 / (unit * cell * dpr));
      g.uniform2fv(u.eyeAt, balls.flatMap((e) => e.at));
      g.uniform2fv(u.eyeOut, balls.flatMap((e) => e.out));
      g.uniform2fv(u.ballAt, balls.flatMap((e) => e.ball));
      g.uniform4fv(u.eyeOnto, balls.flatMap((e) => e.onto));
      g.uniformMatrix3fv(u.eyeUndo, true, balls.flatMap((e) => e.undo.flat()));
      const uv = new Float32Array(from.length);
      const head = (behind: boolean) => {
        g.uniform1i(u.behind, behind ? 1 : 0);
        g.blendFunc(behind ? g.ONE_MINUS_DST_ALPHA : g.ONE, g.ONE);
        for (const { view: [i, j], much, under, to } of views) {
          const strong = behind ? (much > 0.996 ? 0 : under) : much;
          if (!strong) continue;
          const [cx, cy] = [i * CELL.w * CELL.px, j * CELL.h * CELL.px];
          for (let k = 0; k < uv.length; k += 2) [uv[k], uv[k + 1]] = [cx + from[k], cy + from[k + 1]];
          g.uniform1f(u.brow, cy + eyesDown(i, j) - 8.5 * CELL.px);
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
