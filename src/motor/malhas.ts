// As formas dos ingredientes, em 3D. Vêm do modelo original em hamburguer-isometrico/burger.mjs.
// Unidade: 1 = 1,2 mm (o pão tem 92 de largura, cerca de 11 cm). O eixo z aponta para cima.

export type Ponto = [number, number, number];
type Anel = (angulo: number) => Ponto;

/** Um detalhe plano colado na superfície: gergelim, semente, marca da grelha... */
interface Detalhe {
  pontos: Ponto[];
  normal: Ponto;
  cor: string;
  contorno?: string;
}

/** Uma pilha de anéis fechados. Entre dois anéis vizinhos há uma faixa de faces com a sua cor. */
interface Malha {
  aneis: Ponto[][];
  cor: (faixa: number, lado: number) => string;
  detalhes?: Detalhe[];
  /** o último anel se liga ao primeiro, como numa rosquinha */
  rosca?: boolean;
  /** superfície aberta, vista dos dois lados (alface) */
  folha?: boolean;
}

/** Números prontos para a placa de vídeo. */
export interface Geometria {
  /** por vértice: posição (3 float), normal (3 float), cor RGB + marca de detalhe (4 bytes) */
  faces: ArrayBuffer;
  totalFaces: number;
  /** casca usada para desenhar o contorno: posição (3) e normal suave (3) */
  casca: Float32Array;
  indices: Uint32Array;
  folha: boolean;
}

export const BYTES_POR_VERTICE = 28;
const VOLTA = Math.PI * 2;
const CIMA: Ponto = [0, 0, 1];

// ---------- ajudantes ----------

export const limitar = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const suave = (a: number, b: number, v: number) => {
  const t = limitar((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const rgb = (hex: string): Ponto => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Ponto;
const misturar = (a: string, b: string, t: number) => {
  const de = rgb(a), para = rgb(b);
  return "#" + de.map((v, i) => Math.round(entre(v, para[i], t)).toString(16).padStart(2, "0")).join("");
};

/** Sorteio com semente: o hambúrguer sai igual toda vez. */
function sorteio(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const anel = (raio: number, z: number, onda: (a: number, z: number) => number = () => 0): Anel => (a) => {
  const r = raio > 1 ? raio + onda(a, z) : raio;
  return [Math.cos(a) * r, Math.sin(a) * r, z];
};

const aneis = (formas: Anel[], lados: number) => formas.map((f) => Array.from({ length: lados }, (_, i) => f((i / lados) * VOLTA)));
const porFaixa = (cores: string[]) => (faixa: number) => cores[faixa];

/** Mancha oval num plano dado por dois vetores. `ponta` afina um dos lados, como numa semente. */
function mancha(centro: Ponto, plano: [Ponto, Ponto], rx: number, ry: number, lados = 8, ponta = 0): Ponto[] {
  return Array.from({ length: lados }, (_, i) => {
    const a = (i / lados) * VOLTA;
    const u = Math.cos(a) * rx, v = Math.sin(a) * ry * (1 - ponta * Math.cos(a));
    return centro.map((c, j) => c + plano[0][j] * u + plano[1][j] * v) as Ponto;
  });
}
const deitado = (giro: number): [Ponto, Ponto] => [[Math.cos(giro), Math.sin(giro), 0], [-Math.sin(giro), Math.cos(giro), 0]];

// ---------- ingredientes ----------

function paoDeBaixo(): Malha {
  const perfil = [[0, 0], [36, 0], [41, 1], [44.4, 3.6], [46, 7.4], [46, 11], [45, 14.2], [43.6, 15.6], [41.4, 16], [38, 16], [20, 16], [0, 16]];
  const onda = (a: number) => Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 5) * 0.25;
  const cores = ["#b86f2c", "#b86f2c", "#c07630", "#cd8438", "#dd9c4e", "#e9b76d", "#eec685", "#d99f58", "#e9bd80", "#f6dfb0", "#f8e6bf"];
  const detalhes: Detalhe[] = [];
  const s = sorteio(7);
  for (let i = 0; i < 120; i++) {
    const a = s() * VOLTA, r = Math.sqrt(s()) * 39, t = 0.3 + s() * 0.75;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, 16.06], deitado(s() * 3), t * 1.4, t, 7), normal: CIMA, cor: s() < 0.6 ? "#e2b877" : "#fdf1d4" });
  }
  return { aneis: aneis(perfil.map(([r, z]) => anel(r, z, onda)), 84), cor: porFaixa(cores), detalhes };
}

function paoDeCima(): Malha {
  const FAIXAS = 18;
  const perfil = [[0, 0], [40, 0], [44, 0.6], [47, 3], [48.4, 6.6]];
  for (let i = 1; i <= FAIXAS; i++) {
    const t = ((i / FAIXAS) * Math.PI) / 2;
    perfil.push([i === FAIXAS ? 0 : 48.4 * Math.cos(t) ** 0.86, 6.6 + 25 * Math.sin(t)]);
  }
  const cores = perfil.slice(1).map((_, i) => (i < 1 ? "#f3d9a6" : i < 3 ? "#eec27c" : misturar("#e3a050", "#bd6a22", suave(5, FAIXAS, i))));
  const onda = (a: number) => Math.sin(a * 2 + 0.6) * 0.4;
  const detalhes: Detalhe[] = [];
  const s = sorteio(21), usados: Ponto[] = [];
  for (let tentativa = 0; usados.length < 92 && tentativa < 6000; tentativa++) {
    const t = Math.asin(0.3 + s() * 0.69), a = s() * VOLTA;
    const r = 48.4 * Math.cos(t) ** 0.86, z = 6.6 + 25 * Math.sin(t);
    const p: Ponto = [Math.cos(a) * r, Math.sin(a) * r, z];
    if (usados.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 5)) continue;
    usados.push(p);
    const bruta = [(Math.cos(a) * Math.cos(t)) / 48, (Math.sin(a) * Math.cos(t)) / 48, Math.sin(t) / 25];
    const n = bruta.map((v) => v / Math.hypot(...bruta)) as Ponto;
    const e: Ponto = [-Math.sin(a), Math.cos(a), 0];
    const f: Ponto = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
    const giro = s() * VOLTA, c = Math.cos(giro), d = Math.sin(giro);
    const plano: [Ponto, Ponto] = [e.map((v, j) => v * c + f[j] * d) as Ponto, e.map((v, j) => -v * d + f[j] * c) as Ponto];
    const acima = (h: number) => p.map((v, j) => v + n[j] * h) as Ponto;
    detalhes.push({ pontos: mancha(acima(0.25), plano, 2.3, 1.45, 10, 0.3), normal: n, cor: "#8e4a14" });
    detalhes.push({ pontos: mancha(acima(0.5), plano, 1.95, 1.15, 10, 0.34), normal: n, cor: "#fbe9bd" });
    detalhes.push({ pontos: mancha(acima(0.75), plano, 1.0, 0.4, 7, 0.3), normal: n, cor: "#fff9e6" });
  }
  return { aneis: aneis(perfil.map(([r, z]) => anel(r, z, onda)), 84), cor: porFaixa(cores), detalhes };
}

const caroco = (a: number, z: number) => Math.sin(a * 7 + z) * 0.55 + Math.sin(a * 13 - z * 1.3) * 0.5 + Math.sin(a * 23 + z * 2.1) * 0.35;

function carne(): Malha {
  const perfil = [[0, 0], [40, 0], [44.6, 1.2], [46.8, 3.6], [47.6, 6.4], [47, 9.2], [45, 11.6], [42, 12.8], [38, 13], [0, 13]];
  const cores = ["#4a2413", "#4f2815", "#5b2e18", "#68361d", "#6d3a20", "#683720", "#6a3a22", "#73412a", "#784630"];
  const detalhes: Detalhe[] = [];
  const s = sorteio(5);
  for (let i = 0; i < 150; i++) {
    const a = s() * VOLTA, z = 2.6 + s() * 7.6, r = 47.75 + caroco(a, z) - Math.abs(z - 6.2) * 0.2, t = 0.5 + s() * 0.9;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, z], [[-Math.sin(a), Math.cos(a), 0], CIMA], t * 1.35, t * 0.8, 7, 0.3), normal: [Math.cos(a), Math.sin(a), 0], cor: s() < 0.6 ? "#3b1a0c" : "#945a38" });
  }
  for (let i = 0; i < 150; i++) {
    const a = s() * VOLTA, r = Math.sqrt(s()) * 37, t = 0.5 + s() * 0.9;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, 13.06], deitado(s() * 3), t * 1.3, t, 7, 0.3), normal: CIMA, cor: s() < 0.55 ? "#522a17" : "#94603f" });
  }
  for (const y of [-28, -14, 0, 14, 28]) {
    const meio = Math.sqrt(39 ** 2 - y * y), em: Ponto[] = [], volta: Ponto[] = [];
    for (let i = 0; i <= 14; i++) {
      const x = entre(-meio, meio, i / 14), w = 2.1 * Math.sin((i / 14) * Math.PI) ** 0.35;
      em.push([x, y + w, 13.12]);
      volta.unshift([x, y - w, 13.12]);
    }
    detalhes.push({ pontos: [...em, ...volta], normal: CIMA, cor: "#33160a" });
  }
  return { aneis: aneis(perfil.map(([r, z]) => anel(r, z, z > 12.9 ? undefined : caroco)), 110), cor: porFaixa(cores), detalhes };
}

/** Carne prensada na chapa: fina, larga e com a borda rendada e tostada. */
function carneSmash(semente: number): Malha {
  const perfil = [[0, 0], [41, 0], [46.2, 0.5], [48.6, 1.6], [47.8, 3], [44.6, 4.4], [40, 5], [30, 5.2], [0, 5.2]];
  const cores = ["#3c1c0f", "#3c1c0f", "#37190c", "#3f1d0e", "#532914", "#6a3a22", "#75432b", "#75432b"];
  const renda = (a: number) => Math.sin(a * 5 + semente) * 1.2 + Math.sin(a * 11 + semente * 2) * 1 + Math.sin(a * 19 - semente) * 0.8 + Math.sin(a * 31) * 0.5;
  const detalhes: Detalhe[] = [];
  const s = sorteio(40 + semente);
  for (let i = 0; i < 170; i++) {
    const a = s() * VOLTA, r = Math.sqrt(s()) * 39, t = 0.6 + s() * 1.3;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, 5.26], deitado(s() * 3), t * 1.4, t, 7, 0.3), normal: CIMA, cor: s() < 0.7 ? "#452110" : "#9a6443" });
  }
  for (let i = 0; i < 90; i++) {
    const a = s() * VOLTA, z = 1.2 + s() * 1.8, r = 48.7 + renda(a), t = 0.5 + s() * 0.7;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, z], [[-Math.sin(a), Math.cos(a), 0], CIMA], t * 1.5, t * 0.55, 7, 0.3), normal: [Math.cos(a), Math.sin(a), 0], cor: s() < 0.5 ? "#241006" : "#8a5230" });
  }
  return { aneis: aneis(perfil.map(([r, z]) => anel(r, z, (a) => renda(a) * suave(36, 47, r))), 150), cor: porFaixa(cores), detalhes };
}

const RAIO_TOMATE = 22.6;
function tomate(semente: number): Malha {
  const R = RAIO_TOMATE;
  const perfil = [[0, 0], [R - 1.2, 0], [R, 1], [R + 0.3, 2.5], [R, 4], [R - 1.2, 5], [R - 2.4, 5], [0, 5]];
  const cores = ["#c9372a", "#b3241b", "#c02a1f", "#c92f22", "#d23a2a", "#dd4a36", "#ec6a50"];
  const detalhes: Detalhe[] = [];
  const s = sorteio(31 + semente), GOMOS = 6;
  for (let g = 0; g < GOMOS; g++) {
    const meio = (g / GOMOS) * VOLTA + semente, abre = 0.36, pontos: Ponto[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = meio - abre + (i / 8) * abre * 2;
      pontos.push([Math.cos(a) * 17.4, Math.sin(a) * 17.4, 5.1]);
    }
    for (let i = 0; i <= 6; i++) {
      const a = meio + (abre - (i / 6) * abre * 2) * 0.62, r = 6.6 + Math.abs(i - 3) * 0.35;
      pontos.push([Math.cos(a) * r, Math.sin(a) * r, 5.1]);
    }
    detalhes.push({ pontos, normal: CIMA, cor: "#cf3c26", contorno: "#f39a7c" });
    for (let i = 0; i < 6; i++) {
      const a = meio + (i % 2 ? 0.19 : -0.19) * (0.7 + s() * 0.5), r = 9 + i * 1.25 + s() * 0.6;
      detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, 5.2], deitado(a), 1.25, 0.68, 9, -0.35), normal: CIMA, cor: "#f7d98a", contorno: "#b9542a" });
    }
  }
  detalhes.push({ pontos: mancha([0, 0, 5.1], deitado(0), 3.2, 2.8, 14), normal: CIMA, cor: "#f6a58a" });
  return { aneis: aneis(perfil.map(([r, z]) => anel(r, z, (a) => Math.cos(a * 5 + semente) * 0.35)), 56), cor: porFaixa(cores), detalhes };
}

function alface(): Malha {
  const borda = (r: number): Anel => (a) => {
    const k = suave(36, 53.5, r);
    const onda = Math.sin(a * 11 + Math.sin(a * 2) * 1.2) * 2.7 + Math.sin(a * 23 + 1.4) * 1.1;
    const q = r + k * (Math.sin(a * 5 + 0.7) * 1.5 + Math.cos(a * 17) * 1.1);
    return [Math.cos(a) * q, Math.sin(a) * q, 2 + k * (onda - 0.4)];
  };
  const cores = ["#b9d977", "#a9d060", "#93c44a", "#82b93e", "#6fac33", "#5f9f2b", "#4f9024", "#2f5f14"];
  return {
    aneis: aneis([0, 22, 38, 42.5, 46, 49, 51.5, 53.2, 53.9].map(borda), 196),
    cor: (faixa, lado) => (faixa < 5 && lado % 14 === 0 ? "#d6eaa0" : cores[faixa]),
    folha: true,
  };
}

const MEIA_FATIA = 41;
function queijo(derrete: number): Malha {
  const borda = (a: number) => MEIA_FATIA / (Math.abs(Math.cos(a)) ** 18 + Math.abs(Math.sin(a)) ** 18) ** (1 / 18);
  // o que passa do apoio escorre para baixo
  const anelDe = (fator: number, z: number): Anel => (a) => {
    const r = borda(a) * fator, sobra = Math.max(0, r - 40), aperto = 1 - sobra * 0.004 * derrete;
    return [Math.cos(a) * r * aperto, Math.sin(a) * r * aperto, z - derrete * (sobra * 0.2 + sobra * sobra * 0.035)];
  };
  const embaixo = [0, 0.6, 0.85, 1], emcima = [1, 0.94, 0.85, 0.75, 0.6, 0.35, 0];
  const cores = ["#e79a12", "#e79a12", "#e79a12", "#f0a517", "#ffbe2e", "#ffbe2e", "#ffc136", "#ffc136", "#ffc43d", "#ffc43d"];
  const detalhes: Detalhe[] = [];
  const s = sorteio(12);
  for (const [x, y, t] of [[-21, 14, 3.4], [16, -22, 2.6], [23, 17, 3.8], [-12, -25, 3], [2, 5, 2.2], [-30, -8, 2]]) {
    detalhes.push({ pontos: mancha([x, y, 2.68], deitado(s() * 3), t, t * 0.85, 16), normal: CIMA, cor: "#dd8f10", contorno: "#b86f0a" });
    detalhes.push({ pontos: mancha([x + 0.5, y + 0.5, 2.78], deitado(0), t * 0.7, t * 0.6, 14), normal: CIMA, cor: "#f0a820" });
  }
  return { aneis: aneis([...embaixo.map((f) => anelDe(f, 0)), ...emcima.map((f) => anelDe(f, 2.6))], 80), cor: porFaixa(cores), detalhes };
}

const PINGOS = [[0.35, 6.5], [1.25, 4], [2.0, 8], [3.1, 5], [4.1, 7], [5.2, 5.5], [5.75, 3]];
/** Até onde o molho chega em cada ângulo. Não muda durante a queda, então cada ângulo é calculado uma vez só. */
const alcances = new Map<number, Map<number, number>>();
function alcanceDoMolho(fase: number) {
  const feitos = alcances.get(fase) ?? new Map<number, number>();
  alcances.set(fase, feitos);
  return (a: number) => {
    let v = feitos.get(a);
    if (v === undefined) {
      v = 41.6 + Math.sin(a * 4) * 0.8 + PINGOS.reduce((soma, [em, tamanho]) => soma + tamanho * Math.exp(-((Math.atan2(Math.sin(a - em - fase), Math.cos(a - em - fase)) / 0.115) ** 4)), 0);
      feitos.set(a, v);
    }
    return v;
  };
}

/** Caindo, o molho é uma gota. Ao pousar, se espalha e escorre pela borda do pão. */
function molho(espalha: number, cores: string[], fase = 0, ervas = false): Malha {
  const alcance = alcanceDoMolho(fase);
  const linhas = [[0, 0, 0, -1], [0.7, 0, 9, 0.4], [1, 0.5, 14.4, 4], [0.985, 1.5, 15, 7], [0.955, 2.1, 14, 10], [0.88, 2, 11.6, 12.4], [0.6, 2, 8, 14.2], [0.3, 2, 4, 15.2], [0, 2, 0, 15.6]];
  const formas = linhas.map(([fator, z, raioGota, zGota]): Anel => (a) => {
    const largo = fator * alcance(a), sobra = Math.max(0, largo - 43.4);
    const r = entre(raioGota * (1 + 0.06 * Math.sin(a * 3)), Math.min(largo, 43.4 + Math.min(sobra, 2.6) + sobra * 0.08), espalha);
    return [Math.cos(a) * r, Math.sin(a) * r, entre(zGota, z - sobra * 1.15, espalha)];
  });
  const detalhes: Detalhe[] = [];
  const s = sorteio(77);
  for (let i = 0; ervas && espalha === 1 && i < 46; i++) {
    const a = s() * VOLTA, r = Math.sqrt(s()) * 35, t = 0.5 + s() * 0.5;
    detalhes.push({ pontos: mancha([Math.cos(a) * r, Math.sin(a) * r, 2.08], deitado(s() * 3), t * 1.5, t * 0.7, 6), normal: CIMA, cor: s() < 0.75 ? "#6f8f3a" : "#c9a75c" });
  }
  return { aneis: aneis(formas, 180), cor: porFaixa(cores), detalhes };
}
const KETCHUP = ["#a3170f", "#ad1a10", "#bb2013", "#c92717", "#d02c1a", "#d02c1a", "#d4311d", "#d4311d"];
const ALHO = ["#cbb57c", "#d6c38e", "#e4d3a3", "#efe2ba", "#f5eac9", "#f5eac9", "#f7eed3", "#f7eed3"];

function tiraDeBacon(y0: number, fase: number, comprimento: number): Malha {
  const LARGURA = 15.5, EMCIMA = 16, PASSOS = 64;
  const perfil: [number, number][] = [];
  for (let i = 0; i <= EMCIMA; i++) perfil.push([entre(-1, 1, i / EMCIMA), 1.5]);
  for (let i = 0; i <= 4; i++) perfil.push([entre(1, -1, i / 4), 0]);
  const corte = (x: number, abre: number): Ponto[] => {
    const sobra = Math.max(0, Math.abs(x) - 44);
    const z = 1.2 + Math.sin(x * 0.21 + fase) * 1.25 - sobra * 0.22 - sobra * sobra * 0.05;
    const y = y0 + Math.sin(x * 0.1 + fase) * 1.1;
    const larga = (LARGURA / 2) * (1 + Math.sin(x * 0.31 + fase) * 0.05);
    return perfil.map(([v, h]) => [x, y + v * larga * abre + Math.sin(x * 0.42 + v * 2 + fase) * 0.35, z + (h - 0.75) * abre + 0.75 + Math.sin(x * 0.33 + fase + v * 3) * 0.35 * Math.abs(v)]);
  };
  const linhas: Ponto[][] = [corte(-comprimento / 2, 0)];
  for (let i = 0; i <= PASSOS; i++) linhas.push(corte(entre(-comprimento / 2, comprimento / 2, i / PASSOS), 1));
  linhas.push(corte(comprimento / 2, 0));
  const cor = (faixa: number, lado: number) => {
    if (lado >= EMCIMA) return "#6e2115";
    const x = faixa * 0.16 + fase, v = (lado + 0.5) / EMCIMA;
    const gordura1 = Math.abs(v - (0.3 + Math.sin(x) * 0.05)) < 0.085 + Math.sin(x * 1.7) * 0.03;
    const gordura2 = Math.abs(v - (0.72 + Math.sin(x * 0.8 + 2) * 0.05)) < 0.07 + Math.sin(x * 2.3) * 0.03;
    if (gordura1 || gordura2) return "#efc094";
    return v < 0.08 || v > 0.92 ? "#7c2417" : "#a83a24";
  };
  return { aneis: linhas, cor };
}

function rodelaDeCebola(centro: [number, number], raio: number): Malha {
  const CORTE = 10;
  const formas = Array.from({ length: CORTE }, (_, j): Anel => {
    const c = (j / CORTE) * VOLTA, r = raio + Math.cos(c) * 1.7, z = 1.4 + Math.sin(c) * 1.4;
    return (a) => [centro[0] + Math.cos(a) * r, centro[1] + Math.sin(a) * r * 0.96, z];
  });
  return { aneis: aneis(formas, 36), cor: (faixa) => (faixa === 0 || faixa === 9 ? "#a8588f" : faixa === 1 || faixa === 8 ? "#d9a3c8" : "#f6eaf1"), rosca: true };
}

function rodelaDePicles(centro: [number, number], raio: number, semente: number): Malha {
  const perfil = [[0, 0], [raio - 0.4, 0], [raio, 0.6], [raio, 1.7], [raio - 0.5, 2.3], [raio - 1.6, 2.3], [0, 2.3]];
  const formas = perfil.map(([r, z]): Anel => (a) => {
    const q = r > 1 ? r + Math.cos(a * 16) * 0.32 : r;
    return [centro[0] + Math.cos(a) * q, centro[1] + Math.sin(a) * q, z];
  });
  const detalhes: Detalhe[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * VOLTA + semente, r = raio * (i % 2 ? 0.42 : 0.56);
    detalhes.push({ pontos: mancha([centro[0] + Math.cos(a) * r, centro[1] + Math.sin(a) * r, 2.38], deitado(a), 1.1, 0.5, 8, -0.3), normal: CIMA, cor: "#e6e6a2", contorno: "#7d9130" });
  }
  return { aneis: aneis(formas, 48), cor: porFaixa(["#5a7a22", "#46651a", "#4d6f1c", "#5a7a22", "#8fa53c", "#b4c357"]), detalhes };
}

const emRoda = (quantos: number, distancia: number, giro = 0) =>
  Array.from({ length: quantos }, (_, i): [number, number] => [Math.cos((i / quantos) * VOLTA + giro) * distancia, Math.sin((i / quantos) * VOLTA + giro) * distancia]);

// ---------- de malha para números ----------

const COS_QUINA = Math.cos((40 * Math.PI) / 180);

function converter(malhas: Malha[]): Geometria {
  let totalFaces = 0, totalCasca = 0, totalIndices = 0;
  for (const m of malhas) {
    const lados = m.aneis[0].length, faixas = m.rosca ? m.aneis.length : m.aneis.length - 1;
    totalFaces += faixas * lados * 6;
    for (const d of m.detalhes ?? []) totalFaces += (d.pontos.length - 2) * 3 * (d.contorno ? 2 : 1);
    if (!m.folha) {
      totalCasca += m.aneis.length * lados;
      totalIndices += faixas * lados * 6;
    }
  }
  const faces = new ArrayBuffer(totalFaces * BYTES_POR_VERTICE);
  const f32 = new Float32Array(faces), u8 = new Uint8Array(faces);
  const casca = new Float32Array(totalCasca * 6), indices = new Uint32Array(totalIndices);
  let v = 0, vc = 0, ic = 0;
  const cores = new Map<string, Ponto>();
  const vertice = (p: Ponto, nx: number, ny: number, nz: number, cor: string, detalhe: number) => {
    let c = cores.get(cor);
    if (!c) cores.set(cor, (c = rgb(cor)));
    const i = v * 7, b = v * BYTES_POR_VERTICE + 24;
    f32[i] = p[0]; f32[i + 1] = p[1]; f32[i + 2] = p[2];
    f32[i + 3] = nx; f32[i + 4] = ny; f32[i + 5] = nz;
    u8[b] = c[0]; u8[b + 1] = c[1]; u8[b + 2] = c[2]; u8[b + 3] = detalhe;
    v++;
  };

  for (const m of malhas) {
    const L = m.aneis[0].length, A = m.aneis.length, faixas = m.rosca ? A : A - 1;
    // normal de cada face, com tamanho proporcional à área
    const n = new Float64Array(faixas * L * 3), tam = new Float64Array(faixas * L);
    let volume = 0;
    for (let j = 0; j < faixas; j++) for (let i = 0; i < L; i++) {
      const a = m.aneis[j][i], b = m.aneis[j][(i + 1) % L], c = m.aneis[(j + 1) % A][(i + 1) % L], d = m.aneis[(j + 1) % A][i];
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], wx = d[0] - b[0], wy = d[1] - b[1], wz = d[2] - b[2];
      const q = (j * L + i) * 3, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      n[q] = nx; n[q + 1] = ny; n[q + 2] = nz;
      tam[j * L + i] = Math.hypot(nx, ny, nz) || 1;
      volume += m.folha ? nz : (a[0] + c[0]) * nx + (a[1] + c[1]) * ny + (a[2] + c[2]) * nz;
    }
    const lado = volume < 0 ? -1 : 1;
    // normal no vértice: média das quatro faces que se encontram nele (duas, nas pontas).
    // roda dezenas de milhares de vezes por malha, por isso não cria listas pelo caminho
    const soma = new Float64Array(3);
    const normalEm = (j: number, i: number, face: number) => {
      let sx = 0, sy = 0, sz = 0;
      const antes = i ? i - 1 : L - 1;
      for (let lado4 = 0; lado4 < 4; lado4++) {
        let k = lado4 < 2 ? j - 1 : j;
        if (m.rosca) k = (k + faixas) % faixas;
        if (k < 0 || k >= faixas) continue;
        const f = k * L + (lado4 % 2 ? i : antes), f3 = f * 3;
        if (face >= 0) {
          const cos = (n[f3] * n[face * 3] + n[f3 + 1] * n[face * 3 + 1] + n[f3 + 2] * n[face * 3 + 2]) / (tam[f] * tam[face]);
          if (cos < COS_QUINA) continue; // quina viva: não suaviza
        }
        const peso = face >= 0 ? 1 : 1 / tam[f];
        sx += n[f3] * peso; sy += n[f3 + 1] * peso; sz += n[f3 + 2] * peso;
      }
      const t = (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1) * lado;
      soma[0] = sx / t; soma[1] = sy / t; soma[2] = sz / t;
    };
    const ordem = lado > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const cantoN = new Float64Array(12);
    for (let j = 0; j < faixas; j++) {
      const deBaixo = m.aneis[j], proximo = (j + 1) % A, deCima = m.aneis[proximo];
      for (let i = 0; i < L; i++) {
        const cor = m.cor(j, i), ao = (i + 1) % L, face = j * L + i;
        const cantos = [deBaixo[i], deBaixo[ao], deCima[ao], deCima[i]];
        for (let o = 0; o < 4; o++) {
          normalEm(o < 2 ? j : proximo, o === 1 || o === 2 ? ao : i, face);
          cantoN.set(soma, o * 3);
        }
        for (const o of ordem) vertice(cantos[o], cantoN[o * 3], cantoN[o * 3 + 1], cantoN[o * 3 + 2], cor, 0);
      }
    }
    for (const d of m.detalhes ?? []) {
      const centro = [0, 1, 2].map((e) => d.pontos.reduce((t, p) => t + p[e], 0) / d.pontos.length);
      const leque = (pontos: Ponto[], cor: string) => {
        // o sentido do leque acompanha a normal do detalhe
        const [a, b, c] = [pontos[0], pontos[Math.floor(pontos.length / 3)], pontos[Math.floor((2 * pontos.length) / 3)]];
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
        const certo = (uy * wz - uz * wy) * d.normal[0] + (uz * wx - ux * wz) * d.normal[1] + (ux * wy - uy * wx) * d.normal[2] > 0;
        for (let i = 1; i < pontos.length - 1; i++) for (const p of certo ? [pontos[0], pontos[i], pontos[i + 1]] : [pontos[0], pontos[i + 1], pontos[i]]) vertice(p, d.normal[0], d.normal[1], d.normal[2], cor, 255);
      };
      if (d.contorno) {
        leque(d.pontos.map((p) => {
          const r = Math.hypot(p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]) || 1;
          return p.map((c, e) => centro[e] + (c - centro[e]) * (1 + 0.3 / r) - d.normal[e] * 0.04) as Ponto;
        }), d.contorno);
      }
      leque(d.pontos, d.cor);
    }
    if (!m.folha) {
      const base = vc;
      for (let j = 0; j < A; j++) for (let i = 0; i < L; i++) {
        normalEm(j, i, -1);
        const p = m.aneis[j][i], q = vc++ * 6;
        casca[q] = p[0]; casca[q + 1] = p[1]; casca[q + 2] = p[2];
        casca[q + 3] = soma[0]; casca[q + 4] = soma[1]; casca[q + 5] = soma[2];
      }
      for (let j = 0; j < faixas; j++) for (let i = 0; i < L; i++) {
        const c = [j * L + i, j * L + ((i + 1) % L), ((j + 1) % A) * L + ((i + 1) % L), ((j + 1) % A) * L + i];
        for (const o of ordem) indices[ic++] = base + c[o];
      }
    }
  }
  return { faces, totalFaces: v, casca, indices, folha: malhas.some((m) => m.folha) };
}

/** Monta a forma pedida. `estado` vai de 0 (caindo) a 1 (assentado) e só muda o molho e o queijo. */
export function criarForma(nome: string, estado = 1): Geometria {
  switch (nome) {
    case "pao-de-baixo": return converter([paoDeBaixo()]);
    case "pao-de-cima": return converter([paoDeCima()]);
    case "molho": return converter([molho(estado, KETCHUP)]);
    case "molho-alho": return converter([molho(estado, ALHO, 0.6, true)]);
    case "queijo": return converter([queijo(estado)]);
    case "alface": return converter([alface()]);
    case "carne": return converter([carne()]);
    case "carne-smash-0": return converter([carneSmash(0)]);
    case "carne-smash-1": return converter([carneSmash(3)]);
    case "tomate-0": return converter([tomate(0)]);
    case "tomate-1": return converter([tomate(2)]);
    case "tomate-2": return converter([tomate(4)]);
    case "bacon": return converter([tiraDeBacon(-18, 0.4, 106), tiraDeBacon(0, 2.6, 112), tiraDeBacon(18, 4.4, 105)]);
    case "cebola": return converter(emRoda(7, 35.5).map((c, i) => rodelaDeCebola(c, i % 2 ? 13.4 : 12)));
    case "picles": return converter(emRoda(7, 40.5, 0.4).map((c, i) => rodelaDePicles(c, i % 3 ? 10.6 : 9.6, i)));
    default: throw new Error(`Forma desconhecida: ${nome}`);
  }
}
