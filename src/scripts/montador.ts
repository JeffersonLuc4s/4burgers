// "Monte o seu": cada clique faz um ingrediente cair na pilha, com o mesmo motor da abertura.
import { ingredientes, maximoDeIngredientes, type Ingrediente } from "../dados/loja";
import { emReais } from "../lib/dinheiro";
import { precoMontado } from "../lib/sacola";
import { limitar } from "../motor/malhas";
import { pegarPintor, type Vista } from "../motor/pintor";
import { empilhar, posicionar, type Parte, type Pose } from "../motor/pilha";
import { adicionarNaSacola, anunciar } from "./sacola";

const CALMO = matchMedia("(prefers-reduced-motion: reduce)");
const GRAVIDADE = 1150; // unidades por segundo ao quadrado
const AZIMUTE = (40 * Math.PI) / 180;
const DIREITA = [Math.sin(AZIMUTE), -Math.cos(AZIMUTE)]; // direção do chão que aparece como "para a direita" na tela
const COS30 = Math.cos(Math.PI / 6);
// mesa.svg: 600 x 680, com o centro do hambúrguer em (300, 407.759) e 2.04808 por unidade
const MESA = { x: 300, y: 407.759, escala: 2.04808, largura: 1200 };
const AO_LADO = 100; // distância do pão de cima enquanto espera

const buscar = <T extends Element>(seletor: string) => document.querySelector<T>(seletor)!;
const area = buscar<HTMLElement>("#montar");
const abrir = buscar<HTMLButtonElement>("[data-abrir-montador]");
const palco = buscar<HTMLElement>("[data-palco-montador]");
const mesa = buscar<HTMLImageElement>("[data-mesa-montador]");
const canvas = buscar<HTMLCanvasElement>("[data-cena-montador]");
const fichas = buscar<HTMLElement>("[data-fichas]");
const vazio = buscar<HTMLElement>("[data-sem-fichas]");
const aviso = buscar<HTMLElement>("[data-aviso-montador]");
const total = buscar<HTMLElement>("[data-total-montador]");
const concluir = buscar<HTMLButtonElement>("[data-concluir]");
const recomecar = buscar<HTMLButtonElement>("[data-recomecar]");
const destino = canvas.getContext("2d")!;
const pintor = pegarPintor();

/** Uma parte com vida própria: cai, pousa, gira. */
interface Viva {
  parte: Parte;
  z: number;
  v: number;
  espera: number;
  giro: number;
  /** segundos desde o pouso; negativo enquanto cai pela primeira vez */
  pousou: number;
}
interface Item {
  numero: number;
  ingrediente: Ingrediente;
  vivas: Viva[];
  alvo: number;
  nivel: number;
  /** 0 a 1 enquanto o ingrediente retirado vai embora */
  saindo: number | null;
}

let itens: Item[] = [];
let proximo = 1;
let fase: "montando" | "fechando" | "levando" = "montando";
let tempoDaFase = 0;
let giro = 0, embalo = 0, pegou: number | null = null;
let aperto = 0, velocidade = 0, relogio = 0;
let vista: Vista = { largura: 0, altura: 0, x: 0, y: 0, escala: 1, elevacao: 30 };
let camera = { zoom: 0, meio: 0.66 };
let alto = 300, subida = 0;
let quadro = 0, antes = 0, visivel = false;

const viva = (parte: Parte, z: number, giroInicial: number, espera = 0): Viva => ({ parte, z, v: -160, espera, giro: giroInicial, pousou: -1 });
const base = viva(empilhar(["pao-de-baixo"])[0], 0, 0);
const tampa = viva(empilhar(["pao-de-cima"])[0], 60, 0);
let ladoDaTampa = AO_LADO;

const naPilha = () => itens.filter((i) => i.saindo === null);
const topo = () => naPilha().reduce((z, i) => z + i.vivas[0].parte.altura, base.parte.altura);

function arrumar() {
  let z = base.parte.altura;
  naPilha().forEach((item, i) => {
    item.alvo = z;
    item.nivel = i + 1;
    z += item.vivas[0].parte.altura;
  });
}

// ---------- ações ----------

function colocar(ingrediente: Ingrediente) {
  // o anterior ainda está indo para a sacola: já começa o próximo
  if (fase !== "montando") limpar();
  const atuais = naPilha();
  if (atuais.length >= maximoDeIngredientes) return avisar(`Já são ${maximoDeIngredientes} ingredientes. Tire um para trocar.`);
  const repetido = atuais.filter((i) => i.ingrediente.camada === ingrediente.camada).length;
  // repete a camada para alternar as variações (a segunda carne smash tem outra borda)
  const partes = empilhar(Array(repetido + 1).fill(ingrediente.camada)).filter((p) => p.ordem === repetido);
  const desvio = proximo * 0.9;
  const vivas = partes.map((p, i) => {
    const c = Math.cos(desvio), s = Math.sin(desvio), [a, b] = p.lugar;
    return viva({ ...p, lugar: [a * c - b * s, a * s + b * c] }, alto, desvio + i, i * 0.1);
  });
  itens.push({ numero: proximo++, ingrediente, vivas, alvo: 0, nivel: 0, saindo: null });
  arrumar();
  if (CALMO.matches) for (const v of vivas) Object.assign(v, { z: itens[itens.length - 1].alvo, espera: 0, pousou: 9 });
  aviso.hidden = true;
  mostrar();
  anunciar(`${ingrediente.nome} no hambúrguer. ${emReais(precoAtual())}.`);
  rodar();
}

function tirar(numero: number) {
  const item = itens.find((i) => i.numero === numero);
  if (!item || fase !== "montando") return;
  const i = naPilha().indexOf(item);
  item.saindo = 0;
  if (!pintor || CALMO.matches) itens = itens.filter((x) => x !== item);
  arrumar();
  if (CALMO.matches) for (const x of itens) for (const v of x.vivas) v.z = x.alvo;
  aviso.hidden = true;
  mostrar();
  const botoes = fichas.querySelectorAll<HTMLElement>("button");
  (botoes[Math.min(i, botoes.length - 1)] ?? buscar<HTMLElement>("[data-ingrediente]")).focus({ preventScroll: true });
  anunciar(`${item.ingrediente.nome} saiu. ${emReais(precoAtual())}.`);
  rodar();
}

function limpar() {
  itens = [];
  fase = "montando";
  tempoDaFase = subida = 0;
  ladoDaTampa = AO_LADO;
  Object.assign(base, { z: CALMO.matches ? 0 : alto, v: 0, pousou: CALMO.matches ? 9 : -1 });
  Object.assign(tampa, { z: base.parte.altura + (CALMO.matches ? 22 : 130), v: 0, pousou: -1 });
  aviso.hidden = true;
  mostrar();
  rodar();
}

function levar() {
  if (fase !== "montando") return;
  const ids = naPilha().map((i) => i.ingrediente.id);
  if (!ids.length) return avisar("Escolha pelo menos um ingrediente.");
  if (!adicionarNaSacola({ tipo: "montado", ingredientes: ids })) return avisar("Você já tem 20 iguais a este na sacola.");
  concluir.textContent = "Na sacola";
  setTimeout(() => (concluir.textContent = concluir.dataset.texto!), 2200);
  if (!pintor || CALMO.matches) return limpar();
  fase = "fechando";
  tempoDaFase = 0;
  tampa.v = 0;
  mostrar();
  rodar();
}

function avisar(texto: string) {
  aviso.textContent = texto;
  aviso.hidden = false;
  anunciar(texto);
}

const precoAtual = () => precoMontado(naPilha().map((i) => i.ingrediente.id));

// ---------- painel ----------

function mostrar() {
  const atuais = naPilha();
  total.textContent = emReais(precoAtual());
  vazio.hidden = atuais.length > 0;
  recomecar.hidden = atuais.length === 0;
  fichas.replaceChildren(
    ...atuais.map((item) => {
      const li = document.createElement("li"), b = document.createElement("button"), x = document.createElement("span");
      b.type = "button";
      b.className = "ficha";
      b.textContent = item.ingrediente.nome;
      b.setAttribute("aria-label", `Tirar ${item.ingrediente.nome}`);
      b.disabled = fase !== "montando";
      x.textContent = "×";
      x.setAttribute("aria-hidden", "true");
      b.append(x);
      b.addEventListener("click", () => tirar(item.numero));
      li.append(b);
      return li;
    }),
  );
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-ingrediente]")) {
    const quantos = atuais.filter((i) => i.ingrediente.id === b.dataset.ingrediente).length;
    const selo = b.querySelector<HTMLElement>("[data-vezes]")!;
    selo.textContent = quantos ? `${quantos}×` : "";
    selo.hidden = !quantos;
  }
}

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-ingrediente]")) {
  const ingrediente = ingredientes.find((i) => i.id === b.dataset.ingrediente)!;
  b.addEventListener("click", () => colocar(ingrediente));
}
concluir.addEventListener("click", levar);
recomecar.addEventListener("click", () => {
  limpar();
  anunciar("Hambúrguer vazio.");
});

// ---------- cena ----------

/** Enquadra a pilha: perto quando está baixa, longe quando cresce. */
function enquadrar(dt: number) {
  const L = palco.clientWidth, A = palco.clientHeight;
  if (!L || !A) return;
  const aberta = fase === "montando";
  const alturaTotal = ((topo() + (aberta ? 54 : 40)) * COS30 + 24) * MESA.escala + 20;
  const alvoZoom = Math.min(L / (aberta ? 485 : 380), A / (alturaTotal + 120));
  const passo = !camera.zoom || CALMO.matches ? 1 : 1 - Math.exp(-dt / 0.22);
  camera.zoom += (alvoZoom - camera.zoom) * passo;
  camera.meio += ((aberta ? 0.66 : 0.5) - camera.meio) * passo;
  const ppp = Math.min(devicePixelRatio || 1, 2), k = camera.zoom, x = camera.meio * L, y = A - 120 * k;
  if (canvas.width !== Math.round(L * ppp) || canvas.height !== Math.round(A * ppp)) {
    canvas.width = Math.round(L * ppp);
    canvas.height = Math.round(A * ppp);
  }
  vista = { largura: canvas.width, altura: canvas.height, x: x * ppp, y: y * ppp, escala: MESA.escala * k * ppp, elevacao: 30 };
  mesa.style.transform = `translate(${x - MESA.x * k}px, ${y - MESA.y * k}px) scale(${(k * 600) / MESA.largura})`;
  alto = (vista.y + 10) / (vista.escala * COS30) + 36;
}

function cair(v: Viva, alvo: number, dt: number) {
  if (v.espera > 0) {
    v.espera -= dt;
    return;
  }
  if (v.pousou >= 0) v.pousou += dt;
  if (v.z > alvo) {
    v.v -= GRAVIDADE * dt;
    v.z += v.v * dt;
    if (v.z <= alvo) {
      velocidade += 44 * v.parte.impacto * limitar(-v.v / 500);
      v.z = alvo;
      v.v = 0;
      if (v.pousou < 0) v.pousou = 0;
    }
    if (v.pousou < 0) v.giro += dt * 5;
  } else v.z = alvo;
}

function simular(dt: number) {
  relogio += dt;
  tempoDaFase += dt;
  cair(base, 0, dt);
  for (const item of itens) {
    if (item.saindo !== null) item.saindo += dt / 0.32;
    else for (const v of item.vivas) cair(v, item.alvo, dt);
  }
  itens = itens.filter((i) => i.saindo === null || i.saindo < 1);

  if (fase === "montando") {
    const alvo = topo() + (CALMO.matches ? 34 : 22 + Math.sin(relogio * 1.7) * 2.5);
    tampa.z += (alvo - tampa.z) * (CALMO.matches ? 1 : 1 - Math.exp(-dt / 0.25));
    tampa.giro += dt * 1.1;
  } else {
    ladoDaTampa *= Math.exp(-dt / 0.09);
    const todosPousaram = itens.every((i) => i.vivas.every((v) => v.pousou >= 0));
    if (ladoDaTampa > 1.5 || !todosPousaram) tampa.z += (topo() + 46 - tampa.z) * (1 - Math.exp(-dt / 0.12));
    else {
      ladoDaTampa = 0;
      cair(tampa, topo(), dt);
    }
    if (fase === "fechando" && tampa.pousou > 1.1) {
      fase = "levando";
      tempoDaFase = 0;
    }
    if (fase === "levando") {
      subida = 700 * tempoDaFase ** 2;
      if (subida > alto) limpar();
    }
  }
  for (let i = 0; i < 4; i++) {
    velocidade += (-497 * aperto - 15 * velocidade) * (dt / 4);
    aperto = limitar(aperto + velocidade * (dt / 4), -0.05, 0.1);
  }
  if (pegou === null) {
    giro += (embalo + (CALMO.matches ? 0 : 0.22)) * dt;
    embalo *= Math.exp(-dt / 0.5);
  }
}

function desenhar() {
  if (!pintor || pintor.perdido || !vista.largura) return;
  const partes: Parte[] = [], poses: Pose[] = [];
  const c = Math.cos(-giro), s = Math.sin(-giro);
  /** Deslocamento para o lado da tela, descontando o giro do hambúrguer. */
  const deLado = (d: number): [number, number] => [(DIREITA[0] * c - DIREITA[1] * s) * d, (DIREITA[0] * s + DIREITA[1] * c) * d];
  const por = (v: Viva, z: number, nivel: number, extra: Partial<Pose> = {}, lado = 0) => {
    const [x, y] = deLado(lado), h = Math.max(0, v.z - z);
    partes.push({ ...v.parte, z, ordem: nivel, nivel, lugar: [v.parte.lugar[0] + x, v.parte.lugar[1] + y] });
    const molhado = v.parte.camada.startsWith("molho");
    poses.push({ h: h + subida, giro: v.giro, inclina: v.pousou < 0 ? 0.32 * limitar(h / 110) : 0, rumo: nivel * 1.9 + relogio, estado: v.pousou < 0 ? 0 : 1 - Math.exp(-v.pousou / (molhado ? 0.13 : 0.3)), ...extra });
  };
  por(base, 0, 0);
  for (const item of itens) for (const v of item.vivas) {
    if (v.espera > 0) continue;
    const e = item.saindo;
    if (e === null) por(v, item.alvo, item.nivel);
    else por(v, item.alvo, item.nivel, { h: v.z - item.alvo + e * 22, tamanho: (1 - e) ** 0.7, inclina: e * 0.5 }, e * 95);
  }
  const ultima = maximoDeIngredientes + 1;
  por(tampa, topo(), ultima, fase === "montando" ? { inclina: 0.2, rumo: relogio * 0.6, estado: 1 } : { inclina: 0.2 * limitar(ladoDaTampa / AO_LADO), estado: 1 }, -ladoDaTampa);
  const { objetos, chao } = posicionar(partes, giro, (_, i) => poses[i], aperto);
  // o pão que espera ao lado faz a própria sombra na mesa
  if (ladoDaTampa > 1) chao.push({ x: -DIREITA[0] * ladoDaTampa + 5, y: -DIREITA[1] * ladoDaTampa - 3, raio: 44, forca: 0.3 * limitar(1 - tampa.z / 170) });
  pintor.pintar(destino, vista, objetos, chao);
}

function passo(agora: number) {
  quadro = 0;
  const dt = antes ? Math.min((agora - antes) / 1000, 1 / 30) : 1 / 60;
  antes = agora;
  enquadrar(dt);
  simular(dt);
  desenhar();
  // `simular` pode ter chamado `rodar` ao recomeçar; um quadro por vez basta
  if (!quadro && visivel && !area.hidden && (!CALMO.matches || pegou !== null)) quadro = requestAnimationFrame(passo);
}
function rodar() {
  if (quadro || !visivel || area.hidden || !pintor) return;
  antes = 0;
  quadro = requestAnimationFrame(passo);
}

let ultimoX = 0, ultimoT = 0;
palco.addEventListener("pointerdown", (e) => {
  pegou = e.pointerId;
  ultimoX = e.clientX;
  ultimoT = e.timeStamp;
  embalo = 0;
  palco.setPointerCapture(e.pointerId);
  rodar();
});
palco.addEventListener("pointermove", (e) => {
  if (pegou !== e.pointerId) return;
  const delta = -(e.clientX - ultimoX) * 0.012;
  giro += delta;
  embalo = limitar(delta / Math.max(0.008, (e.timeStamp - ultimoT) / 1000), -9, 9);
  ultimoX = e.clientX;
  ultimoT = e.timeStamp;
});
const soltar = (e: PointerEvent) => {
  if (pegou !== e.pointerId) return;
  if (e.timeStamp - ultimoT > 80 || CALMO.matches) embalo = 0;
  pegou = null;
};
palco.addEventListener("keydown", (e) => {
  const sentido = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
  if (!sentido) return;
  e.preventDefault();
  giro += sentido * 0.26;
  const graus = Math.round((((giro * 180) / Math.PI) % 360 + 360) % 360);
  palco.setAttribute("aria-valuenow", String(graus));
  palco.setAttribute("aria-valuetext", `${graus} graus`);
  rodar();
});
palco.addEventListener("pointerup", soltar);
palco.addEventListener("pointercancel", soltar);

// ---------- miniaturas dos botões e do card ----------

function miniaturas() {
  if (!pintor) return;
  for (const c of document.querySelectorAll<HTMLCanvasElement>("[data-miniatura]")) {
    const ingrediente = ingredientes.find((i) => i.id === c.dataset.miniatura)!, d = c.getContext("2d")!;
    const lado = (c.width = c.height = 128);
    const partes = empilhar([ingrediente.camada]).slice(0, 1).map((p) => ({ ...p, lugar: [0, 0] as [number, number] }));
    const raio = ingrediente.id === "tomate" ? 23 : 50;
    const { objetos } = posicionar(partes, 0.5);
    pintor.pintar(d, { largura: lado, altura: lado, x: lado / 2, y: lado * 0.54, escala: lado / (raio * 2.1), elevacao: 38 }, objetos, []);
  }
}

const desfile = buscar<HTMLCanvasElement>("[data-desfile]");
const FILA = empilhar(["pao-de-cima", "bacon", "alface", "queijo", "carne", "cebola", "tomate", "pao-de-baixo"]).filter((p) => p.forma !== "tomate-1" && p.forma !== "tomate-2");
let desfilando = false, quadroDesfile = 0;
function desfilar(agora: number) {
  quadroDesfile = 0;
  const ppp = Math.min(devicePixelRatio || 1, 2), L = Math.round(desfile.clientWidth * ppp), A = Math.round(desfile.clientHeight * ppp);
  if (!pintor || !L || !A) return;
  if (desfile.width !== L || desfile.height !== A) {
    desfile.width = L;
    desfile.height = A;
  }
  const t = CALMO.matches ? 0 : agora / 1000, quantos = limitar(Math.round(L / (A * 0.72)), 3, FILA.length);
  const escala = Math.min(A / 128, L / (quantos * 126)), passoX = L / quantos / escala;
  const partes = FILA.slice(0, quantos).map((p, i): Parte => {
    const d = (i - (quantos - 1) / 2) * passoX;
    return { ...p, z: 0, ordem: i, nivel: i, lugar: [DIREITA[0] * d, DIREITA[1] * d] };
  });
  const { objetos } = posicionar(partes, 0, (p, i) => ({ h: Math.sin(t * 1.3 + i * 1.1) * 4 - p.altura / 2, giro: t * 0.5 + i, inclina: 0.28, rumo: t * 0.5 + i * 2, estado: p.camada === "queijo" ? 0.25 : 1 }));
  objetos.forEach((o) => (o.sombras = []));
  pintor.pintar(desfile.getContext("2d")!, { largura: L, altura: A, x: L / 2, y: A / 2, escala, elevacao: 30 }, objetos, []);
  if (desfilando && !CALMO.matches) quadroDesfile = requestAnimationFrame(desfilar);
}
let aquecido = false;
/** Cria as malhas uma a uma, nas folgas do navegador, para o primeiro clique não engasgar. */
function aquecer() {
  if (aquecido || !pintor) return;
  aquecido = true;
  const formas = [...new Set(empilhar(["pao-de-baixo", "pao-de-cima", "carne-smash", ...ingredientes.map((i) => i.camada)]).map((p) => p.forma))];
  const folga = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 40));
  const proxima = () => {
    const forma = formas.shift();
    if (!forma) return;
    pintor!.aquecer([forma]);
    folga(proxima);
  };
  folga(proxima);
}
new IntersectionObserver((l) => {
  desfilando = l[l.length - 1].isIntersecting;
  if (!desfilando) return;
  aquecer();
  if (!quadroDesfile) quadroDesfile = requestAnimationFrame(desfilar);
}).observe(desfile);

// ---------- abrir e fechar ----------

let aberto = false;
function mostrarArea() {
  if (!aberto) {
    aberto = true;
    area.hidden = false;
    miniaturas();
    enquadrar(1);
    limpar();
    if (!CALMO.matches) {
      const altura = area.offsetHeight;
      area.animate([{ height: "0px", overflow: "clip" }, { height: `${altura}px`, overflow: "clip" }], { duration: 520, easing: "cubic-bezier(.3,.7,.2,1)" });
    }
  }
  area.scrollIntoView({ behavior: CALMO.matches ? "auto" : "smooth", block: "start" });
  buscar<HTMLElement>("#titulo-montar").focus({ preventScroll: true });
}
function esconderArea() {
  aberto = false;
  area.hidden = true;
  abrir.focus();
}
abrir.addEventListener("click", mostrarArea);
buscar<HTMLButtonElement>("[data-fechar-montador]").addEventListener("click", esconderArea);
for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href="#montar"]')) {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    mostrarArea();
  });
}
if (location.hash === "#montar") mostrarArea();

if (!pintor) {
  // sem WebGL, ficam a lista, o preço e o botão
  palco.hidden = desfile.hidden = true;
  area.dataset.sem3d = "";
}
new IntersectionObserver((l) => {
  visivel = l[l.length - 1].isIntersecting;
  if (visivel) rodar();
}).observe(palco);
new ResizeObserver(() => rodar()).observe(palco);
CALMO.addEventListener("change", rodar);
