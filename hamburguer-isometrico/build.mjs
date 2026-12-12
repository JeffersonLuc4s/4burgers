// node build.mjs [--light]  ->  hamburguer.html / hamburguer-claro.html
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as B from "./burger.mjs";

const SKILL = process.env.ANATOMY ?? join(homedir(), ".claude", "skills", "anatomy");
const k = await import(pathToFileURL(join(SKILL, "kit", "iso-kit.mjs")).href);
const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const WIDTH = 600, HEIGHT = 680;

// ---------- mesa ----------
const TOP = { x: -112, y: -81, w: 224, d: 162, r: 3 };
const THICK = 9, FLOOR = -66;
const P = k.fitProjection([...k.boxCorners(TOP, FLOOR, 0), [0, 0, 222]], WIDTH, HEIGHT, { pad: 14, azimuth: 40 });
const C = B.cameraFor(P, k.iso);
const L = (d, tone = "lo", free) => k.lineSvg(d, { tone, free });
const S = (paths, style = {}) => k.solidSvg(paths, { tone: "hi", crease: "mid", ...style });
const at = (p) => k.iso(p, P);
const rand = (() => { let s = 11; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
const wood = (shift, body) => {
  const tones = ["#4d2c15", "#68401f", "#85552b", "#9a6636"], top = ["#b57f49", "#bb864f", "#ae7842", "#c08c55", "#b27c46", "#b88350"][shift % 6];
  return `<g style="${tones.map((c, i) => `--anatomy-shade-${i}:${c}`).join(";")};--anatomy-paper:${tones[1]};--anatomy-top:${top};--anatomy-hi:#3a1f0d;--anatomy-mid:#dcae78;--anatomy-lo:#94602f;--anatomy-faint:#a5703c">${body}</g>`;
};

// veios: linhas de ponta a ponta que desviam dos nós
function grain(x0, x1, y0, y1, z, knots, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const base = y0 + ((i + 0.5 + (rand() - 0.5) * 0.5) / count) * (y1 - y0), p1 = rand() * 6, amp = 0.35 + rand() * 0.5, pts = [];
    for (let s = 0; s <= 48; s++) {
      const x = x0 + ((x1 - x0) * s) / 48;
      let y = base + Math.sin(x * 0.035 + p1) * amp + Math.sin(x * 0.09 + p1 * 2) * amp * 0.3;
      for (const [kx, ky, kr] of knots) { const side = base >= ky ? 1 : -1; y += side * kr * 1.25 * Math.exp(-(((x - kx) / (kr * 3)) ** 2)) * Math.exp(-Math.abs(base - ky) / (kr * 2.2)); }
      pts.push([x, Math.min(y1 - 0.5, Math.max(y0 + 0.5, y))]);
    }
    out.push(L(k.onTop(pts, z, P), i % 3 ? "faint" : "lo"));
  }
  for (const [kx, ky, kr] of knots) for (const f of [0.95, 0.6, 0.28]) {
    const ring = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [kx + Math.cos(a) * kr * 1.5 * f, ky + Math.sin(a) * kr * 0.8 * f]; });
    const d = k.onTop(ring, z, P, true);
    out.push(f < 0.3 ? `<path d="${d}" fill="#5b3214"/>` : L(d, "lo"));
  }
  return out.join("");
}

function tableTop() {
  const out = [], n = 6, w = (TOP.d - 4) / n, x0 = TOP.x + 15, x1 = TOP.x + TOP.w - 15;
  const knots = [[[-60, 4, 2.6]], [[62, 3, 2.2]], [], [[-78, -3, 2]], [[74, 2, 2.8]], [[-34, -2, 2.4]]];
  const board = (x, i) => {
    const plan = { x, y: TOP.y, w: 15, d: TOP.d, r: 1.6 }, b = [];
    b.push(S(k.slabOf(plan, -THICK, THICK, P, 4, 0.9)));
    for (let g = 0; g < 4; g++) { const gx = x + 2.6 + g * 3.2, ph = rand() * 6; b.push(L(k.onTop(Array.from({ length: 40 }, (_, s) => [gx + Math.sin(s * 0.16 + ph) * 0.5, TOP.y + 0.4 + ((TOP.d - 0.8) * s) / 39]), 0, P), g % 2 ? "faint" : "lo")); }
    for (let j = 0; j < n; j++) { const y = TOP.y + 2 + w * (j + 0.5), d = k.ring(x + 7.5, y, 2.1, 0, P, 18); b.push(`<path d="${d}" fill="#7a4a22"/>`, L(d, "hi"), L(k.lineOnTop([x + 7.5 - 2.1, y], [x + 7.5 + 2.1, y], 0, P), "lo")); }
    return wood(i, b.join(""));
  };
  out.push(board(TOP.x, 2));
  for (let j = 0; j < n; j++) {
    const y = TOP.y + 2 + w * j, plan = { x: x0, y, w: x1 - x0, d: w, r: 0.5 };
    const own = knots[j].map(([kx, ky, kr]) => [kx, y + w / 2 + ky, kr]);
    let body = S(k.slabOf(plan, -THICK, THICK, P, 2, 0.8)) + grain(x0 + 0.3, x1 - 0.3, y + 0.8, y + w - 0.8, 0, own, 9);
    if (j === n - 1) for (const z of [-2.8, -4.6, -6.6]) body += L(k.segment([x0, y + w, z], [x1, y + w, z], P), "faint");
    out.push(wood(j, body));
  }
  out.push(board(x1, 4));
  return out.join("");
}

function under() {
  const out = [], legW = 15, X = 88, Y = 60;
  const halo = `<path class="iso-halo" d="${k.haloOf({ x: -X - 10, y: -Y - 10, w: 2 * X + 20, d: 2 * Y + 20, r: 8 }, FLOOR, 1, P)}"/>`;
  const leg = (x, y) => {
    const box = (grow, z, h, bevel = 0) => S(k.slabOf({ x: x - legW / 2 - grow, y: y - legW / 2 - grow, w: legW + grow * 2, d: legW + grow * 2, r: 1.4 }, z, h, P, 4, bevel));
    const f = y + legW / 2, s = x + legW / 2;
    let b = box(-2.6, FLOOR, 3) + box(-1.4, FLOOR + 3, 13, 0.6) + box(0.8, FLOOR + 16, 3.4, 0.6) + box(0, FLOOR + 19.4, -THICK - FLOOR - 19.4);
    for (const dx of [-4.2, -0.6, 3.4]) b += L(k.segment([x + dx, f, FLOOR + 19.4], [x + dx, f, -THICK], P), "faint");
    for (const dy of [-3.6, 1, 4]) b += L(k.segment([s, y + dy, FLOOR + 19.4], [s, y + dy, -THICK], P), "faint");
    b += k.dotsSvg([at([s, y - 3, -17]), at([s, y + 3, -23]), at([x - 3, f, -17]), at([x + 3, f, -23])], { size: 1, tone: "hi" });
    return wood(1, b);
  };
  const rail = (plan, z, h, i = 0, inner = "") => wood(i, S(k.slabOf(plan, z, h, P, 2, 0.5)) + inner);
  out.push(halo, leg(-X, -Y));
  out.push(rail({ x: -X - 3, y: -Y + 7.5, w: 6, d: 2 * Y - 15, r: 0.6 }, FLOOR + 22, 7, 3));
  out.push(leg(-X, Y));
  // prateleira de ripas
  for (let i = 0; i < 5; i++) out.push(rail({ x: -X + 3, y: -38 + i * 16, w: 2 * X - 6, d: 12, r: 0.6 }, FLOOR + 25, 3, i));
  out.push(leg(X, -Y));
  out.push(rail({ x: X - 3, y: -Y + 7.5, w: 6, d: 2 * Y - 15, r: 0.6 }, FLOOR + 22, 7, 3));
  // saia, gaveta e puxador
  const apronZ = -THICK - 19;
  const f = Y + 4;
  out.push(rail({ x: -X + 7.5, y: f - 5, w: 2 * X - 15, d: 5, r: 0.4 }, apronZ, 19, 0, L(k.segment([-X + 7.5, f, apronZ + 2], [X - 7.5, f, apronZ + 2], P), "faint")));
  const D = { x: -42, y: f, w: 84, d: 1.8, r: 0.5 };
  let drawer = S(k.slabOf(D, apronZ + 3.4, 13.2, P, 2));
  for (const z of [3.2, 5.6, 8.4, 11]) drawer += L(k.segment([D.x, f + 1.8, apronZ + 3.4 + z], [D.x + D.w, f + 1.8, apronZ + 3.4 + z], P), "faint");
  out.push(wood(3, drawer));
  const knob = [0, f + 4, apronZ + 10];
  out.push(`<g style="--anatomy-shade-0:#5d4a22;--anatomy-shade-1:#8a6e33;--anatomy-shade-2:#b7954b;--anatomy-shade-3:#dcbd72;--anatomy-top:#f0d998;--anatomy-hi:#3b2c10;--anatomy-mid:#fff0c0">${S(k.slabOf({ x: -1.6, y: f + 1.8, w: 3.2, d: 3, r: 0.6 }, knob[2] - 1.6, 3.2, P, 2))}${S(k.slabOf({ x: -4, y: f + 4.8, w: 8, d: 4, r: 1.8 }, knob[2] - 3, 6, P, 5, 0.8))}</g>`);
  out.push(rail({ x: X - 1, y: -Y + 7.5, w: 5, d: 2 * Y - 15, r: 0.4 }, apronZ, 19, 0, [5, 10, 14].map((z) => L(k.segment([X + 4, -Y + 7.5, apronZ + z], [X + 4, Y - 7.5, apronZ + z], P), "faint")).join("")));
  out.push(leg(X, Y));
  return out.join("");
}

// gergelins e migalhas já caídos na mesa
function crumbs() {
  const out = [];
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.283, r = 62 + rand() * 24, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.82, w = rand() * 3, big = i % 3 === 0;
    const leaf = (z, g) => k.onTop(Array.from({ length: 9 }, (_, j) => { const q = (j / 9) * 6.283, u = Math.cos(q) * (big ? 1.9 : 0.9) * g, v = Math.sin(q) * (big ? 1.1 : 0.7) * g; return [x + u * Math.cos(w) - v * Math.sin(w), y + u * Math.sin(w) + v * Math.cos(w)]; }), z, P, true);
    out.push(`<path d="${leaf(0, 1.35)}" fill="#6a3f1c" opacity=".7"/><path d="${leaf(0.6, 1)}" fill="${big ? "#fbe9bd" : "#dda75c"}" stroke="#8a5a26" stroke-width=".5"/>`);
  }
  return out.join("");
}

const frame = B.frameAt(B.DONE, 0, C);
const layers = `<g data-layers>${frame.map((f) => `<path class="cast" d="${f.shade}" opacity="${f.dark}"/><g opacity="${f.alpha}" transform="${f.move}">${f.svg}</g>`).join("")}</g>`;
const table = [under(), tableTop(), crumbs()].join("");
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Um hambúrguer se montando sobre uma mesa de madeira. Cada camada cai girando no próprio eixo e pousa na pilha, nesta ordem: pão de baixo, molho, três rodelas de tomate, alface, queijo, carne e pão de cima com gergelim.",
  body: [table, layers],
});

const model = readFileSync(join(HERE, "burger.mjs"), "utf8").replace(/^export /gm, "");
const live = `
const C = ${JSON.stringify(C)};
const stage = document.querySelector(".iso-stage"), host = stage.querySelector("[data-layers]"), readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const slots = PARTS.map((_, i) => ({ cast: host.children[i * 2], body: host.children[i * 2 + 1], svg: null, shade: "" }));
const cache = [];
let t = 0, yaw = 0, goal = 0, id = 0, last = 0, visible = false, grabbed = null, held = 0;
const set = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
const STEPS = ["pão de baixo", "molho", "tomate", "alface", "queijo", "carne", "pão de cima"];
function words() {
  if (t >= LIFT) return "de novo";
  const next = PARTS.find((p) => t < p.land);
  if (!next) return "7/7 · completo";
  const h = poseAt(next, t).h * 0.12;
  return (STEPS.indexOf(next.name) + 1) + "/7 · " + next.name + " a " + h.toFixed(1).replace(".", ",") + " cm";
}
function draw() {
  frameAt(t, yaw, C, cache).forEach((f, n) => {
    const s = slots[n];
    if (s.svg !== f.svg) s.body.innerHTML = s.svg = f.svg;
    if (f.move) set(s.body, "transform", f.move);
    set(s.body, "opacity", f.alpha.toFixed(3));
    set(s.cast, "opacity", f.dark.toFixed(3));
    if (f.shade) set(s.cast, "d", f.shade);
  });
  const text = words();
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const before = t, was = yaw;
  if (!still.matches) {
    held = Math.max(0, held - dt);
    // com o hambúrguer pronto, espera enquanto alguém o gira
    if (!(t >= DONE && t < LIFT && (grabbed || held > 0))) t += dt;
    if (t >= LOOP) t = 0;
  }
  yaw += (goal - yaw) * (still.matches ? 1 : 1 - Math.exp(-dt / 0.12));
  if (Math.abs(goal - yaw) < 1e-3) yaw = goal;
  const resting = t > DONE && before > DONE && t < LIFT && yaw === was;
  if (!resting) draw();
  id = visible && !(still.matches && yaw === goal) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!id && visible) { last = 0; id = requestAnimationFrame(tick); } };
const replay = () => { if (still.matches) return; t = 0; run(); };
const rotate = (by) => { goal += by; held = 2.5; run(); };
if (still.matches) t = DONE;
stage.addEventListener("pointerdown", (e) => { grabbed = { x: e.clientX, moved: 0 }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => {
  if (!grabbed) return;
  const dx = e.clientX - grabbed.x;
  grabbed.x = e.clientX; grabbed.moved += Math.abs(dx);
  if (grabbed.moved > 4) rotate(-dx * 0.012);
});
stage.addEventListener("pointerup", () => { if (grabbed && grabbed.moved <= 4) replay(); grabbed = null; });
stage.addEventListener("pointercancel", () => { grabbed = null; });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") rotate(0.35);
  else if (e.key === "ArrowRight") rotate(-0.35);
  else if (e.key === " " || e.key === "Enter") replay();
  else return;
  e.preventDefault();
});
still.addEventListener("change", () => { t = still.matches ? DONE : 0; draw(); run(); });
new IntersectionObserver((list) => { visible = list[list.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
window.__burger = { seek(v) { t = v; visible = false; draw(); }, turn(v) { yaw = goal = v; draw(); } };
draw();
`;

const css = `<style>.iso-stage{cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline-offset:6px}.iso-stage:active{cursor:grabbing}.iso-svg{max-height:82vh}.cast{fill:#1c0a03;filter:blur(3.5px);pointer-events:none}.iso-page{margin-top:28px}</style>`;
const body = css + k.plateHtml({
  fig: "Fig 1", title: "Hambúrguer", hint: "Clique repete · arraste gira", readout: "7/7 · completo",
  caption: "De baixo para cima: pão, molho, tomate, alface, queijo, carne e pão. Cada parte cai em câmera lenta, gira no próprio eixo e se assenta na pilha, que cede um pouco a cada pouso.",
  body: `<div class="iso-stage" tabindex="0" role="button" aria-label="Hambúrguer em montagem: Enter repete a queda, setas esquerda e direita giram o hambúrguer">${svg}</div>`,
});
const name = theme === "light" ? "hamburguer-claro.html" : "hamburguer.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Hambúrguer em queda", theme, body, script: model + live }).replace('<html lang="en">', '<html lang="pt-BR">'));
console.log("gerado", name);

// node build.mjs --site  ->  ../public/img/mesa.svg (só a mesa) e x-salada.svg (hambúrguer pronto, para virar WebP)
if (process.argv.includes("--site")) {
  const out = join(HERE, "..", "public", "img");
  mkdirSync(out, { recursive: true });
  const look = "<style>.iso{--anatomy-halo:#12352c;--anatomy-halo-opacity:.3}.cast{fill:#1c0a03;filter:blur(3.5px)}</style>";
  const still = (parts, label) => k.figureSvg({ width: WIDTH, height: HEIGHT, standalone: "light", label, body: [look, ...parts] });
  writeFileSync(join(out, "mesa.svg"), still([table], "Mesa de madeira"));
  writeFileSync(join(HERE, "x-salada.svg"), still([table, layers.replace("<g data-layers>", "<g>")], "X-Salada sobre uma mesa de madeira"));
}
