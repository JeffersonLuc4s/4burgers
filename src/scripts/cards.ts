// Cards do cardápio: cada hambúrguer gira devagar, e dá para girar arrastando ou com as setas.
import { cardapio } from "../dados/loja";
import { limitar } from "../motor/malhas";
import { pegarPintor } from "../motor/pintor";
import { empilhar, posicionar } from "../motor/pilha";

const CALMO = matchMedia("(prefers-reduced-motion: reduce)");
const GIRO_INICIAL = 0.35;
const VELOCIDADE = 0.45; // radianos por segundo

const pintor = pegarPintor();
const observador = pintor && new IntersectionObserver((lista) => {
  for (const e of lista) vitrines.get(e.target)?.mostrar(e.isIntersecting);
}, { rootMargin: "80px 0px" });
const vitrines = new Map<Element, ReturnType<typeof criar>>();

if (pintor && observador) {
  for (const el of document.querySelectorAll<HTMLElement>("[data-vitrine]")) {
    const burger = cardapio.find((b) => b.id === el.dataset.vitrine);
    const canvas = el.querySelector("canvas"), destino = canvas?.getContext("2d");
    if (!burger || !canvas || !destino) continue;
    vitrines.set(el, criar(el, canvas, destino, empilhar(burger.camadas)));
    observador.observe(el);
  }
}

function criar(el: HTMLElement, canvas: HTMLCanvasElement, destino: CanvasRenderingContext2D, partes: ReturnType<typeof empilhar>) {
  let giro = GIRO_INICIAL, embalo = 0, pegou: number | null = null;
  let visivel = false, quadro = 0, antes = 0, lado = 0;

  function medir() {
    lado = Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (canvas.width !== lado) canvas.width = canvas.height = lado;
  }

  function desenhar() {
    if (!lado || pintor!.perdido) return;
    const { objetos, chao } = posicionar(partes, giro);
    chao.forEach((s) => Object.assign(s, { x: 3, y: -2, forca: 0.4 }));
    pintor!.pintar(destino, { largura: lado, altura: lado, x: lado / 2, y: lado * 0.755, escala: lado / 128, elevacao: 18 }, objetos, chao, "#12352c");
    el.dataset.pronta = "";
  }

  function passo(agora: number) {
    quadro = 0;
    const dt = antes ? Math.min((agora - antes) / 1000, 1 / 20) : 1 / 60;
    antes = agora;
    if (pegou === null) {
      giro += (embalo + (CALMO.matches ? 0 : VELOCIDADE)) * dt;
      embalo *= Math.exp(-dt / 0.45);
      if (Math.abs(embalo) < 0.01) embalo = 0;
    }
    desenhar();
    if (visivel && (!CALMO.matches || embalo || pegou !== null)) quadro = requestAnimationFrame(passo);
  }
  const rodar = () => {
    if (!quadro && visivel) {
      antes = 0;
      quadro = requestAnimationFrame(passo);
    }
  };

  let ultimoX = 0, ultimoT = 0;
  el.addEventListener("pointerdown", (e) => {
    pegou = e.pointerId;
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
    embalo = 0;
    el.setPointerCapture(e.pointerId);
    rodar();
  });
  el.addEventListener("pointermove", (e) => {
    if (pegou !== e.pointerId) return;
    const delta = -(e.clientX - ultimoX) * 0.014;
    giro += delta;
    embalo = limitar(delta / Math.max(0.008, (e.timeStamp - ultimoT) / 1000), -9, 9);
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
  });
  const soltar = (e: PointerEvent) => {
    if (pegou !== e.pointerId) return;
    if (e.timeStamp - ultimoT > 80 || CALMO.matches) embalo = 0;
    pegou = null;
    contar();
  };
  el.addEventListener("pointerup", soltar);
  el.addEventListener("pointercancel", soltar);

  const contar = () => {
    const graus = Math.round((((giro * 180) / Math.PI) % 360 + 360) % 360);
    el.setAttribute("aria-valuenow", String(graus));
    el.setAttribute("aria-valuetext", `${graus} graus`);
  };
  el.addEventListener("keydown", (e) => {
    const sentido = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
    if (!sentido) return;
    e.preventDefault();
    giro += sentido * 0.26;
    contar();
    rodar();
  });

  // ao entrar na sacola, o hambúrguer dá uma volta rápida
  el.addEventListener("comemorar", () => {
    if (CALMO.matches) return;
    embalo = 13;
    rodar();
  });

  new ResizeObserver(() => {
    medir();
    if (visivel) desenhar();
  }).observe(el);
  CALMO.addEventListener("change", rodar);

  return {
    mostrar(sim: boolean) {
      visivel = sim;
      if (sim) {
        medir();
        rodar();
      } else {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
    },
  };
}
