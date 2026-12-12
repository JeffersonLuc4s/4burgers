// Modelo do hambúrguer: malhas, tempo e desenho. Usado pelo build e embutido na página.
// Unidades: 1 = 1,2 mm (o pão tem 92 de diâmetro, 11 cm). z para cima, tampo da mesa em z = 0.

export const START = 192;
export const GRAVITY = 270;
export const SPIN = 5.4;
const TAU = Math.PI * 2;
const mixN = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
const blend = (a, b, t) => hexOf(rgb(a).map((v, i) => mixN(v, rgb(b)[i], t)));
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

// ---------- malhas ----------
// rows: uma função (ângulo) -> [x, y, z] por anel, de baixo para cima; mats: a cor de cada faixa entre anéis
const COUNT = 80;
function mesh(rows, mats, extra = {}) {
  const count = extra.count ?? COUNT;
  const points = rows.map((row) => Array.from({ length: count }, (_, i) => row((i / count) * TAU)));
  return { points, mats, count, decals: [], ...extra };
}
const turned = (r, z, wob = () => 0) => (a) => { const q = r + (r > 1 ? wob(a, z) : 0); return [Math.cos(a) * q, Math.sin(a) * q, z]; };
const blob = (at, frame, rx, ry, steps = 8, pinch = 0) =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * TAU;
    const u = Math.cos(a) * rx, v = Math.sin(a) * ry * (1 - pinch * Math.cos(a));
    return at.map((c, j) => c + frame[0][j] * u + frame[1][j] * v);
  });
const flat = (turn) => [[Math.cos(turn), Math.sin(turn), 0], [-Math.sin(turn), Math.cos(turn), 0]];
const UP = [0, 0, 1];

function heel() {
  const prof = [[0, 0], [36, 0], [41, 1], [44.4, 3.6], [46, 7.4], [46, 11], [45, 14.2], [43.6, 15.6], [41.4, 16], [38, 16], [20, 16], [0, 16]];
  const wob = (a) => Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 5) * 0.25;
  const mats = ["#b86f2c", "#b86f2c", "#c07630", "#cd8438", "#dd9c4e", "#e9b76d", "#eec685", "#d99f58", "#e9bd80", "#f6dfb0", "#f8e6bf"];
  const m = mesh(prof.map(([r, z]) => turned(r, z, wob)), mats, { gloss: 0.08, count: 120 });
  const rand = seeded(7);
  for (let i = 0; i < 120; i++) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * 39, s = 0.3 + rand() * 0.75;
    m.decals.push({ poly: blob([Math.cos(a) * r, Math.sin(a) * r, 16.02], flat(rand() * 3), s * 1.4, s, 7), n: UP, fill: rand() < 0.6 ? "#e2b877" : "#fdf1d4" });
  }
  return m;
}

function crown() {
  const prof = [[0, 0], [40, 0], [44, 0.6], [47, 3], [48.4, 6.6]];
  for (let i = 1; i <= 22; i++) {
    const t = (i / 22) * Math.PI / 2;
    prof.push([48.4 * Math.cos(t) ** 0.86, 6.6 + 25 * Math.sin(t)]);
  }
  prof[prof.length - 1][0] = 0;
  const mats = prof.slice(1).map((_, i) => (i < 1 ? "#f3d9a6" : i < 3 ? "#eec27c" : blend("#e3a050", "#bd6a22", smooth01(5, 22, i))));
  const wob = (a) => Math.sin(a * 2 + 0.6) * 0.4;
  const m = mesh(prof.map(([r, z]) => turned(r, z, wob)), mats, { gloss: 0.42, count: 120 });
  const rand = seeded(21), taken = [];
  for (let tries = 0; taken.length < 92 && tries < 6000; tries++) {
    const t = Math.asin(0.3 + rand() * 0.69), a = rand() * TAU;
    const r = 48.4 * Math.cos(t) ** 0.86, z = 6.6 + 25 * Math.sin(t);
    const p = [Math.cos(a) * r, Math.sin(a) * r, z];
    if (taken.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 5)) continue;
    taken.push(p);
    const n = [Math.cos(a) * Math.cos(t) / 48, Math.sin(a) * Math.cos(t) / 48, Math.sin(t) / 25];
    const L = Math.hypot(...n), N = n.map((v) => v / L);
    const e = [-Math.sin(a), Math.cos(a), 0];
    const f = [N[1] * e[2] - N[2] * e[1], N[2] * e[0] - N[0] * e[2], N[0] * e[1] - N[1] * e[0]];
    const w = rand() * TAU, c = Math.cos(w), s = Math.sin(w);
    const F = [e.map((v, j) => v * c + f[j] * s), e.map((v, j) => -v * s + f[j] * c)];
    const lift = (h) => p.map((v, j) => v + N[j] * h);
    m.decals.push({ poly: blob(lift(0.05), F, 2.3, 1.45, 10, 0.3), n: N, fill: "#8e4a14", drop: 0.5 });
    m.decals.push({ poly: blob(lift(0.35), F, 1.95, 1.15, 10, 0.34), n: N, fill: "#fbe9bd", shade: true, line: "#a7702f" });
    m.decals.push({ poly: blob(lift(0.6), F, 1.0, 0.4, 7, 0.3), n: N, fill: "#fff9e6" });
  }
  return m;
}

const lumps = (a, z) => Math.sin(a * 7 + z) * 0.55 + Math.sin(a * 13 - z * 1.3) * 0.5 + Math.sin(a * 23 + z * 2.1) * 0.35;
function patty() {
  const prof = [[0, 0], [40, 0], [44.6, 1.2], [46.8, 3.6], [47.6, 6.4], [47, 9.2], [45, 11.6], [42, 12.8], [38, 13], [0, 13]];
  const mats = ["#4a2413", "#4f2815", "#5b2e18", "#68361d", "#6d3a20", "#683720", "#6a3a22", "#73412a", "#784630"];
  const m = mesh(prof.map(([r, z]) => turned(r, z, z > 12.9 ? () => 0 : lumps)), mats, { gloss: 0.05, count: 120 });
  const rand = seeded(5);
  for (let i = 0; i < 150; i++) {
    const a = rand() * TAU, z = 2.6 + rand() * 7.6, r = 47.1 + lumps(a, z) - Math.abs(z - 6.2) * 0.16, s = 0.5 + rand() * 0.9;
    m.decals.push({ poly: blob([Math.cos(a) * r, Math.sin(a) * r, z], [[-Math.sin(a), Math.cos(a), 0], UP], s * 1.35, s * 0.8, 7, 0.3), n: [Math.cos(a), Math.sin(a), 0], fill: rand() < 0.6 ? "#3b1a0c" : "#945a38" });
  }
  for (let i = 0; i < 150; i++) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * 37, s = 0.5 + rand() * 0.9;
    m.decals.push({ poly: blob([Math.cos(a) * r, Math.sin(a) * r, 13.02], flat(rand() * 3), s * 1.3, s, 7, 0.3), n: UP, fill: rand() < 0.55 ? "#522a17" : "#94603f" });
  }
  for (const y of [-28, -14, 0, 14, 28]) {
    const h = Math.sqrt(39 ** 2 - y * y), top = [], low = [];
    for (let i = 0; i <= 14; i++) {
      const x = mixN(-h, h, i / 14), w = 2.1 * Math.sin((i / 14) * Math.PI) ** 0.35;
      top.push([x, y + w, 13.05]);
      low.unshift([x, y - w, 13.05]);
    }
    m.decals.push({ poly: [...top, ...low], n: UP, fill: "#33160a" });
  }
  return m;
}

const TOMATO_R = 22.6;
function tomato(seed) {
  const R = TOMATO_R, prof = [[0, 0], [R - 1.2, 0], [R, 1], [R + 0.3, 2.5], [R, 4], [R - 1.2, 5], [R - 2.4, 5], [0, 5]];
  const wob = (a) => Math.cos(a * 5 + seed) * 0.35;
  const m = mesh(prof.map(([r, z]) => turned(r, z, wob)), ["#c9372a", "#b3241b", "#c02a1f", "#c92f22", "#d23a2a", "#dd4a36", "#ec6a50"], { gloss: 0.4, count: 64 });
  const rand = seeded(31 + seed), lobes = 6;
  for (let l = 0; l < lobes; l++) {
    const mid = (l / lobes) * TAU + seed, half = 0.36, poly = [];
    for (let i = 0; i <= 8; i++) { const a = mid - half + (i / 8) * half * 2; poly.push([Math.cos(a) * 17.4, Math.sin(a) * 17.4, 5.03]); }
    for (let i = 0; i <= 6; i++) { const a = mid + (half - (i / 6) * half * 2) * 0.62; const r = 6.6 + Math.abs(i - 3) * 0.35; poly.push([Math.cos(a) * r, Math.sin(a) * r, 5.03]); }
    m.decals.push({ poly, n: UP, fill: "#cf3c26", line: "#f39a7c" });
    for (let i = 0; i < 6; i++) {
      const a = mid + (i % 2 ? 0.19 : -0.19) * (0.7 + rand() * 0.5), r = 9 + i * 1.25 + rand() * 0.6;
      m.decals.push({ poly: blob([Math.cos(a) * r, Math.sin(a) * r, 5.06], flat(a), 1.25, 0.68, 9, -0.35), n: UP, fill: "#f7d98a", line: "#b9542a" });
    }
  }
  m.decals.push({ poly: blob([0, 0, 5.04], flat(0), 3.2, 2.8, 14), n: UP, fill: "#f6a58a" });
  return m;
}

const leaf = (r) => (a) => {
  const k = smooth01(36, 53.5, r);
  const wave = Math.sin(a * 11 + Math.sin(a * 2) * 1.2) * 2.7 + Math.sin(a * 23 + 1.4) * 1.1;
  const q = r + k * (Math.sin(a * 5 + 0.7) * 1.5 + Math.cos(a * 17) * 1.1);
  return [Math.cos(a) * q, Math.sin(a) * q, 2 + k * (wave - 0.4)];
};
function lettuce() {
  const m = mesh([0, 22, 38, 42.5, 46, 49, 51.5, 53.5].map(leaf), ["#b9d977", "#a9d060", "#93c44a", "#82b93e", "#6fac33", "#5f9f2b", "#4f9024"], { count: 168, sheet: true, gloss: 0.1 });
  m.vein = (i, j) => j < 5 && i % 14 === 0;
  return m;
}

const HALF = 41;
const cheeseEdge = (a) => HALF / (Math.abs(Math.cos(a)) ** 18 + Math.abs(Math.sin(a)) ** 18) ** (1 / 18);
function cheese() {
  const under = [0, 0.6, 0.85, 1], over = [1, 0.94, 0.85, 0.75, 0.6, 0.35, 0];
  const row = (f, z) => (a) => { const r = cheeseEdge(a) * f; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  const m = mesh([...under.map((f) => row(f, 0)), ...over.map((f) => row(f, 2.6))], ["#e79a12", "#e79a12", "#e79a12", "#f0a517", "#ffbe2e", "#ffbe2e", "#ffc136", "#ffc136", "#ffc43d", "#ffc43d"], { gloss: 0.3 });
  const rand = seeded(12);
  for (const [x, y, s] of [[-21, 14, 3.4], [16, -22, 2.6], [23, 19, 3.8], [-12, -25, 3], [2, 5, 2.2], [-31, -8, 2]]) {
    m.decals.push({ poly: blob([x, y, 2.62], flat(rand() * 3), s, s * 0.85, 16), n: UP, fill: "#dd8f10", line: "#b86f0a" });
    m.decals.push({ poly: blob([x + 0.5, y + 0.5, 2.64], flat(0), s * 0.7, s * 0.6, 14), n: UP, fill: "#f0a820" });
  }
  // derretido: o que passa do apoio escorre para baixo
  m.bend = ([x, y, z], melt) => { const over = Math.max(0, Math.hypot(x, y) - 40); return [x * (1 - over * 0.004 * melt), y * (1 - over * 0.004 * melt), z - melt * (over * 0.2 + over * over * 0.035)]; };
  return m;
}

const DRIPS = [[0.35, 6.5], [1.25, 4], [2.0, 8], [3.1, 5], [4.1, 7], [5.2, 5.5], [5.75, 3]];
const reach = (a) => 41.6 + Math.sin(a * 4) * 0.8 + DRIPS.reduce((sum, [at, size]) => { const d = Math.atan2(Math.sin(a - at), Math.cos(a - at)); return sum + size * Math.exp(-((d / 0.115) ** 4)); }, 0);
function sauce() {
  const rows = [[0, 0], [0.7, 0], [1, 0.5], [0.985, 1.5], [0.955, 2.1], [0.88, 2], [0.6, 2], [0.3, 2], [0, 2]];
  const m = mesh(rows.map(([f, z]) => (a) => [f, a, z]), ["#a3170f", "#ad1a10", "#bb2013", "#c92717", "#d02c1a", "#d02c1a", "#d4311d", "#d4311d"], { count: 200, gloss: 0.6 });
  // caindo é uma gota; ao pousar ela se espalha e escorre pela borda do pão
  m.bend = ([f, a, z], spread) => {
    const drop = [0, 9, 14.4, 15, 14, 11.6, 8, 4, 0][m.level.get(f + ":" + z)];
    const tall = [-1, 0.4, 4, 7, 10, 12.4, 14.2, 15.2, 15.6][m.level.get(f + ":" + z)];
    const wide = f * reach(a), over = Math.max(0, wide - 43.4);
    const r = mixN(drop * (1 + 0.06 * Math.sin(a * 3)), Math.min(wide, 43.4 + Math.min(over, 2.6) + over * 0.08), spread);
    return [Math.cos(a) * r, Math.sin(a) * r, mixN(tall, z - over * 1.15, spread)];
  };
  m.level = new Map(rows.map(([f, z], i) => [f + ":" + z, i]));
  return m;
}

// ---------- montagem ----------
const slot = (i) => { const a = 0.5 + (i / 3) * TAU; return [Math.cos(a) * 28.6, Math.sin(a) * 28.6]; };
export const PARTS = [
  { name: "pão de baixo", make: heel, z: 0, land: 1.55, hit: 0.07, r: 46, line: "#6b3a14" },
  { name: "molho", make: sauce, z: 16, land: 2.4, hit: 0.015, r: 30, line: "#6e0d08", tilt: 0 },
  { name: "tomate", make: () => tomato(0), z: 17.8, land: 3.2, hit: 0.018, r: 22, at: slot(0), line: "#7a130c" },
  { name: "tomate", make: () => tomato(2), z: 17.8, land: 3.42, hit: 0.018, r: 22, at: slot(1), line: "#7a130c" },
  { name: "tomate", make: () => tomato(4), z: 17.8, land: 3.64, hit: 0.018, r: 22, at: slot(2), line: "#7a130c" },
  { name: "alface", make: lettuce, z: 22.4, land: 4.6, hit: 0.015, r: 52, line: "#2f5f14" },
  { name: "queijo", make: cheese, z: 25, land: 5.45, hit: 0.022, r: 44, line: "#9a5c06" },
  { name: "carne", make: patty, z: 27.6, land: 6.35, hit: 0.085, r: 46, line: "#260f06" },
  { name: "pão de cima", make: crown, z: 40.6, land: 7.45, hit: 0.07, r: 48, line: "#6b3411" },
].map((part, i) => ({ ...part, i, at: part.at ?? [0, 0], top: START - part.z, fall: Math.sqrt((2 * (START - part.z)) / GRAVITY), mesh: part.make() }));
export const DONE = PARTS[PARTS.length - 1].land + 1.4;
export const LIFT = DONE + 4.6;
const RISE = 0.95;
export const LOOP = LIFT + PARTS.length * 0.09 + RISE + 0.35;

// aperto da pilha: cada pouso é uma mola amortecida
export function squashAt(t) {
  if (t >= LIFT) return 0;
  return PARTS.reduce((sum, p) => { const s = t - p.land; return s > 0 ? sum + p.hit * 2.1 * Math.exp(-7.5 * s) * Math.sin(21 * s) : sum; }, 0);
}

export function poseAt(part, t) {
  const s = t - part.land, rest = part.i * 0.7;
  let h = 0, turn = rest, tilt = 0, melt = 1, alpha = 1, landed = s >= 0;
  const slide = SPIN * 0.16;
  if (s < 0) {
    const u = (s + part.fall) / part.fall;
    h = u <= 0 ? part.top : part.top * (1 - u * u);
    turn = rest - slide + SPIN * s;
    tilt = (part.tilt ?? 0.36) * (1 - clamp01(u));
    alpha = u <= 0 ? 0 : smooth01(0, 0.2, u);
    melt = 0;
  } else {
    turn = rest - slide * Math.exp(-s / 0.16);
    melt = 1 - Math.exp(-s / (part.name === "molho" ? 0.2 : 0.55));
  }
  const up = t - LIFT - (PARTS.length - 1 - part.i) * 0.09;
  if (up > 0) {
    const u = clamp01(up / RISE);
    h = part.top * u * u;
    turn = rest + (SPIN * up * up) / 2;
    tilt = 0.2 * u * (part.tilt === 0 ? 0 : 1);
    alpha = 1 - smooth01(0.75, 1, u);
    melt = 1 - smooth01(0, 0.7, u);
    landed = false;
  }
  return { h, turn, tilt, melt, alpha, landed, lean: part.i * 1.9 + t * 1.3 };
}

// ---------- desenho ----------
const TONES = 30;
const inks = new Map();
function ink(color, tone) {
  const key = color + tone;
  if (!inks.has(key)) {
    const t = tone / (TONES - 1);
    inks.set(key, t < 0.62 ? blend(blend(color, "#1d0b0a", 0.62), color, t / 0.62) : blend(color, "#fff4d8", ((t - 0.62) / 0.38) * 0.62));
  }
  return inks.get(key);
}
const num = (v) => Math.round(v * 100) / 100;

export function cameraFor(P, iso) {
  const o = iso([0, 0, 0], P), axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => { const q = iso(e, P); return [q[0] - o[0], q[1] - o[1]]; });
  const A = axes.map((q) => q[0]), B = axes.map((q) => q[1]);
  const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
  let see = unit([A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]);
  if (see[2] < 0) see = see.map((v) => -v);
  const right = unit(A);
  const light = unit([0, 1, 2].map((i) => -0.62 * right[i] + 0.28 * see[i] + (i === 2 ? 0.72 : 0)));
  const half = unit(light.map((v, i) => v + see[i]));
  return { o, A, B, see, light, half };
}

export function drawPart(part, pose, yaw, C, covered = false) {
  const M = part.mesh, base = part.z;
  const ct = Math.cos(pose.turn), st = Math.sin(pose.turn), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const lx = Math.cos(pose.lean), ly = Math.sin(pose.lean), cl = Math.cos(pose.tilt), sl = Math.sin(pose.tilt);
  const spin = ([x, y, z]) => {
    let X = x * ct - y * st, Y = x * st + y * ct, Z = z;
    if (sl) { const along = X * lx + Y * ly, d = along * (cl - 1) + Z * sl; Z = Z * cl - along * sl; X += lx * d; Y += ly * d; }
    return [X * cy - Y * sy, X * sy + Y * cy, Z];
  };
  const ax = part.at[0] * cy - part.at[1] * sy, ay = part.at[0] * sy + part.at[1] * cy;
  const place = (p) => { const b = M.bend ? M.bend(p, pose.melt) : p; const q = spin(b); return [q[0] + ax, q[1] + ay, q[2] + base]; };
  const { o, A, B, see, light, half } = C;
  const at = (p) => num(o[0] + p[0] * A[0] + p[1] * A[1] + p[2] * A[2]) + " " + num(o[1] + p[0] * B[0] + p[1] * B[1] + p[2] * B[2]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const W = M.points.map((row) => row.map(place)), S = W.map((row) => row.map(at));
  const toneOf = (n, gloss) => {
    const shine = gloss * Math.max(0, dot(n, half)) ** 26;
    return Math.round(clamp01(0.3 + 0.4 * dot(n, light) + shine * 0.6) * (TONES - 1));
  };
  const front = [], faces = [];
  for (let j = 0; j < W.length - 1; j++) {
    front.push([]);
    for (let i = 0; i < M.count; i++) {
      const k = (i + 1) % M.count, a = W[j][i], b = W[j][k], c = W[j + 1][k], d = W[j + 1][i];
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
      n[0] /= l; n[1] /= l; n[2] /= l;
      let faces1 = dot(n, see) > 0;
      if (M.sheet) { if (!faces1) n = n.map((q) => -q); }
      front[j].push(faces1);
      if (!M.sheet && (!faces1 || l < 1e-9)) continue;
      let mat = M.mats[j];
      if (M.sheet && M.vein(i, j)) mat = "#d6eaa0";
      if (M.sheet && !faces1 && j > 2) mat = blend(mat, "#cfe6a0", 0.35);
      faces.push({ d: `M${S[j][i]}L${S[j][k]}L${S[j + 1][k]}L${S[j + 1][i]}Z`, fill: ink(mat, toneOf(n, M.gloss)), key: M.sheet ? (dot(a, see) + dot(c, see)) : 0, rim: M.sheet && j === W.length - 2 ? `M${S[j + 1][i]}L${S[j + 1][k]}` : "" });
    }
  }
  const out = [];
  const paint = (d, fill) => out.push(`<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"/>`);
  if (M.sheet) {
    faces.sort((a, b) => a.key - b.key);
    let d = "", fill = "";
    for (const f of faces) {
      if (f.fill !== fill && d) { paint(d, fill); d = ""; }
      fill = f.fill;
      d += f.d;
      if (f.rim) { paint(d, fill); d = ""; out.push(`<path d="${f.rim}" fill="none" stroke="${part.line}" stroke-width=".9" stroke-linecap="round"/>`); }
    }
    if (d) paint(d, fill);
    return out.join("");
  }
  // contorno pintado antes das faces: só a metade de fora aparece, sem riscos internos
  let edge = "";
  for (let j = 0; j < front.length; j++) for (let i = 0; i < M.count; i++) {
    const k = (i + 1) % M.count;
    if (front[j][i] !== front[j][k]) edge += `M${S[j][k]}L${S[j + 1][k]}`;
    if (j + 1 < front.length && front[j][i] !== front[j + 1][i]) edge += `M${S[j + 1][i]}L${S[j + 1][k]}`;
  }
  out.push(`<path d="${edge}" fill="none" stroke="${part.line}" stroke-width="2.4" stroke-linecap="round"/>`);
  const groups = new Map();
  for (const f of faces) groups.set(f.fill, (groups.get(f.fill) ?? "") + f.d);
  for (const [fill, d] of groups) paint(d, fill);
  // detalhes presos à superfície, na ordem em que foram feitos
  let run = null;
  const flush = () => { if (run) out.push(`<path d="${run.d}" fill="${run.fill}"${run.line ? ` stroke="${run.line}" stroke-width=".5"` : ""}/>`); run = null; };
  for (const mark of M.decals) {
    if (covered && mark.n === UP) continue;
    const n = spin(mark.n);
    if (dot(n, see) < 0.06) continue;
    const fill = ink(mark.fill, Math.max(10, toneOf(n, 0)));
    const d = "M" + mark.poly.map((p) => at(place(p))).join("L") + "Z";
    if (run && run.fill === fill && run.line === mark.line) run.d += d;
    else { flush(); run = { d, fill, line: mark.line }; }
  }
  flush();
  return out.join("");
}

// sombra redonda num plano z, deslocada para o lado oposto à luz
export function shadowPath(cx, cy, r, z, C) {
  const p = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    p.push(num(C.o[0] + x * C.A[0] + y * C.A[1] + z * C.A[2]) + " " + num(C.o[1] + x * C.B[0] + y * C.B[1] + z * C.B[2]));
  }
  return "M" + p.join("L") + "Z";
}

// um quadro inteiro: [{ i, svg, alpha }] na ordem de pintura, e as sombras
// o desenho de uma camada só muda quando ela gira, inclina ou derrete; altura e aperto são uma transformação
export function frameAt(t, yaw, C, cache = []) {
  const squash = squashAt(t), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const items = PARTS.map((part) => ({ part, pose: poseAt(part, t), depth: 0 }));
  for (const it of items) { const [x, y] = it.part.at; it.depth = (x * cy - y * sy) * C.see[0] + (x * sy + y * cy) * C.see[1]; }
  items.sort((a, b) => (a.part.name === b.part.name ? a.depth - b.depth : a.part.i - b.part.i));
  const down = new Set(items.filter((it) => it.pose.landed).map((it) => it.part.i));
  return items.map(({ part, pose }) => {
    if (pose.alpha <= 0) return { i: part.i, svg: "", move: "", alpha: 0, shade: "", dark: 0 };
    const [x, y] = part.at, far = clamp01(pose.h / 150);
    const X = x * cy - y * sy + (part.i ? 0 : 5 + pose.h * 0.04), Y = x * sy + y * cy - (part.i ? 0 : 3);
    const covered = [6, 7].includes(part.i) && down.has(part.i) && down.has(part.i + 1);
    const key = [pose.turn.toFixed(3), pose.melt.toFixed(3), pose.tilt ? pose.tilt.toFixed(4) + pose.lean.toFixed(3) : 0, yaw.toFixed(4), covered].join();
    if (cache[part.i]?.key !== key) cache[part.i] = { key, svg: drawPart(part, pose, yaw, C, covered) };
    const near = clamp01(1 - pose.h / 18) * squash, rise = C.B[2];
    const px = C.o[0], py = C.o[1] + part.z * rise;
    const lift = (pose.h - part.z * squash) * rise;
    const sx = 1 + near * 0.5, sy2 = 1 - near * 0.6;
    return {
      i: part.i,
      svg: cache[part.i].svg,
      move: `matrix(${sx.toFixed(4)} 0 0 ${sy2.toFixed(4)} ${num(px - px * sx)} ${num(py - py * sy2 + lift)})`,
      alpha: pose.alpha,
      shade: shadowPath(X, Y, part.i ? Math.min(part.r, 40) * (0.94 - far * 0.3) : part.r * (1.06 - far * 0.2), part.i ? part.z * (1 - squash) + 0.3 : 0.1, C),
      dark: (part.i ? (pose.h > 0.5 ? 0.42 : 0) : 0.6) * (1 - far) ** 1.6 * pose.alpha,
    };
  });
}
