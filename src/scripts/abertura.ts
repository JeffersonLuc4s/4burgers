// Abertura: a rolagem é o tempo da montagem. Descer faz as partes caírem, subir faz elas voltarem.
import { cardapio } from "../dados/loja";
import { limitar, suave } from "../motor/malhas";
import { pegarPintor, type Vista } from "../motor/pintor";
import { empilhar, posicionar, type Parte, type Pose } from "../motor/pilha";

// precisa ser igual à condição do CSS e do <source> da imagem
const ANIMA = matchMedia("(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 480px)");

// câmera usada para desenhar mesa.svg, em que a cena tem 600 x 680
const MESA = { largura: 600, x: 300, y: 407.759, escala: 2.04808, elevacao: 30 };

const QUEDA = 0.95; // duração de cada queda, em "ingredientes" rolados
const POUSO = 0.8;
const ESPERA = 92; // altura do pão de baixo antes de rolar

const trilho = document.querySelector<HTMLElement>("[data-trilho]");
const palco = document.querySelector<HTMLElement>("[data-palco]");
const mesa = document.querySelector<HTMLImageElement>("[data-mesa]");
const canvas = document.querySelector<HTMLCanvasElement>("[data-cena]");
const destino = canvas?.getContext("2d");
const pintor = trilho && palco && mesa && destino ? pegarPintor() : null;

if (trilho && palco && mesa && canvas && destino) {
  if (pintor) iniciar(trilho, palco, mesa, canvas, destino);
  else {
    // sem WebGL: volta para a foto do hambúrguer pronto
    trilho.dataset.parado = "";
    mesa.parentElement?.querySelector("source")?.remove();
  }
}

function iniciar(trilho: HTMLElement, palco: HTMLElement, mesa: HTMLImageElement, canvas: HTMLCanvasElement, destino: CanvasRenderingContext2D) {
  const receita = cardapio[0].camadas;
  const partes = empilhar(receita);
  const total = receita.length;
  const FIM = total + 1.1;
  const palavras = [...palco.querySelectorAll<HTMLElement>("[data-palavra]")];

  // as três rodelas de tomate caem uma atrás da outra
  const pousoDe = (p: Parte) => {
    const irmas = partes.filter((q) => q.ordem === p.ordem);
    return p.ordem + POUSO - (irmas.length - 1 - irmas.indexOf(p)) * 0.12;
  };
  const vivas = partes.map((parte) => ({ parte, pouso: pousoDe(parte), extra: 0, caiu: false }));

  let vista: Vista = { largura: 0, altura: 0, x: 0, y: 0, escala: 1, elevacao: MESA.elevacao };
  let alto = 300, alvo = 0, t = 0, relogio = 0;
  let giro = 0, embalo = 0, pegou: number | null = null;
  let aperto = 0, velocidade = 0;
  let quadro = 0, antes = 0, visivel = false, palavraAtual = "";

  function medir() {
    const caixa = palco.getBoundingClientRect(), m = mesa.getBoundingClientRect();
    const ppp = Math.min(devicePixelRatio || 1, 2), k = m.width / MESA.largura;
    canvas.width = Math.round(caixa.width * ppp);
    canvas.height = Math.round(caixa.height * ppp);
    vista = {
      largura: canvas.width,
      altura: canvas.height,
      x: (m.left - caixa.left + MESA.x * k) * ppp,
      y: (m.top - caixa.top + MESA.y * k) * ppp,
      escala: MESA.escala * k * ppp,
      elevacao: MESA.elevacao,
    };
    // altura em que qualquer parte já saiu por cima da tela
    alto = (vista.y + 10) / (vista.escala * Math.cos(Math.PI / 6)) + 36;
    ler();
  }

  function ler() {
    const curso = trilho.offsetHeight - palco.offsetHeight;
    alvo = curso > 0 ? limitar(-trilho.getBoundingClientRect().top / curso) * FIM : FIM;
  }

  function poseDe(i: number): Pose | null {
    const { parte, pouso, extra } = vivas[i], s = t - pouso;
    if (s >= 0) {
      const assenta = 1 - Math.exp(-s / (parte.camada.startsWith("molho") ? 0.1 : 0.22));
      return { h: 0, giro: parte.giro + extra + (1 - Math.exp(-s / 0.07)) * 0.5, inclina: 0, rumo: 0, estado: assenta };
    }
    const primeiro = parte.ordem === 0;
    const u = primeiro ? limitar(t / pouso) : (s + QUEDA) / QUEDA;
    if (u <= 0 && !primeiro) return null;
    const topo = primeiro ? ESPERA : alto - parte.z;
    const boia = primeiro ? Math.sin(relogio * 1.6) * 2.4 * (1 - u) : 0;
    return { h: topo * (1 - u * u) + boia, giro: parte.giro + extra + s * 4, inclina: 0.34 * (1 - u), rumo: parte.ordem * 1.9 + relogio * 0.9, estado: 0 };
  }

  function falar() {
    const i = Math.floor(t + 0.12);
    const nova = t < 0.1 ? "marca" : i >= total ? "pronto" : String(i);
    if (nova === palavraAtual) return;
    palavraAtual = nova;
    for (const p of palavras) p.toggleAttribute("data-ativa", p.dataset.palavra === nova);
    palco.toggleAttribute("data-pronto", nova === "pronto");
  }

  function desenhar() {
    const { objetos, chao } = posicionar(partes, giro, (_, i) => poseDe(i), aperto);
    pintor!.pintar(destino, vista, objetos, chao);
    falar();
  }

  function passo(agora: number) {
    quadro = 0;
    if (pintor!.perdido) return parar();
    const dt = antes ? Math.min((agora - antes) / 1000, 1 / 20) : 1 / 60;
    antes = agora;
    relogio += dt;
    t += (alvo - t) * (1 - Math.exp(-dt / 0.11));
    if (Math.abs(alvo - t) < 1e-4) t = alvo;

    for (const v of vivas) {
      const noChao = t >= v.pouso;
      if (noChao && !v.caiu) velocidade += 44 * v.parte.impacto;
      v.caiu = noChao;
      if (!noChao) v.extra += dt * 1.5; // gira no ar mesmo com a página parada
    }
    for (let i = 0; i < 4; i++) {
      velocidade += (-497 * aperto - 15 * velocidade) * (dt / 4);
      aperto = limitar(aperto + velocidade * (dt / 4), -0.05, 0.1);
    }
    if (pegou === null) {
      giro += (embalo + 0.3 * suave(total, total + 0.4, t)) * dt;
      embalo *= Math.exp(-dt / 0.5);
    }
    desenhar();
    if (visivel) quadro = requestAnimationFrame(passo);
  }

  const rodar = () => {
    if (!quadro && visivel && ANIMA.matches) {
      antes = 0;
      quadro = requestAnimationFrame(passo);
    }
  };
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    if (pintor!.perdido) {
      trilho.dataset.parado = "";
      mesa.parentElement?.querySelector("source")?.remove();
    }
  };

  // arrastar para os lados gira; para cima e para baixo a página continua rolando (touch-action no CSS)
  let ultimoX = 0, ultimoT = 0;
  mesa.addEventListener("pointerdown", (e) => {
    if (!ANIMA.matches) return;
    pegou = e.pointerId;
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
    embalo = 0;
    mesa.setPointerCapture(e.pointerId);
  });
  mesa.addEventListener("pointermove", (e) => {
    if (pegou !== e.pointerId) return;
    const delta = -(e.clientX - ultimoX) * 0.011;
    giro += delta;
    embalo = limitar(delta / Math.max(0.008, (e.timeStamp - ultimoT) / 1000), -9, 9);
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
  });
  const soltar = (e: PointerEvent) => {
    if (pegou !== e.pointerId) return;
    if (e.timeStamp - ultimoT > 80) embalo = 0;
    pegou = null;
  };
  mesa.addEventListener("pointerup", soltar);
  mesa.addEventListener("pointercancel", soltar);

  const ligar = () => {
    if (!ANIMA.matches) return parar();
    medir();
    rodar();
  };
  addEventListener("scroll", ler, { passive: true });
  new ResizeObserver(ligar).observe(palco);
  mesa.addEventListener("load", ligar);
  ANIMA.addEventListener("change", ligar);
  new IntersectionObserver((lista) => {
    visivel = lista[lista.length - 1].isIntersecting;
    if (visivel) rodar();
    else parar();
  }).observe(palco);

  medir();
  t = alvo; // quem recarrega no meio da página não vê a queda inteira de uma vez
  for (const v of vivas) v.caiu = t >= v.pouso;
  if (ANIMA.matches) {
    desenhar();
    const adiantar = () => pintor!.aquecer(partes.map((p) => p.forma));
    "requestIdleCallback" in window ? requestIdleCallback(adiantar, { timeout: 1500 }) : setTimeout(adiantar, 300);
  }
}
