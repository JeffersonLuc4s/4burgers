// A sacola na tela. As regras ficam em lib/sacola.ts; aqui só se mostra e se escuta.
import { emReais } from "../lib/dinheiro";
import { adicionar, anotar, contar, detalheDe, escolherUnidade, guardar, ler, MAXIMO_POR_LINHA, mensagem, mudarQuantidade, nomeDe, precoDe, remover, totalDe, type Linha, type Produto, type Sacola } from "../lib/sacola";
import { linkDoWhatsApp } from "../lib/whatsapp";

const CHAVE = "4burgers:sacola";

const buscar = <T extends Element>(seletor: string) => document.querySelector<T>(seletor)!;
const secao = buscar<HTMLElement>("#pedido");
const lista = buscar<HTMLUListElement>("[data-linhas]");
const molde = buscar<HTMLTemplateElement>("[data-molde-linha]");
const barra = buscar<HTMLElement>("[data-barra]");
const enviar = buscar<HTMLAnchorElement>("[data-enviar]");
const falta = buscar<HTMLElement>("[data-falta-unidade]");
const voz = buscar<HTMLElement>("[data-voz]");
const unidades = [...document.querySelectorAll<HTMLInputElement>("input[name=unidade]")];

let sacola: Sacola = ler(abrirGaveta());
const naTela = new Map<number, HTMLElement>();

// o navegador pode bloquear o armazenamento (janela anônima, por exemplo); a sacola segue funcionando na memória
function abrirGaveta(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}
function fecharGaveta() {
  try {
    localStorage.setItem(CHAVE, guardar(sacola));
  } catch {
    /* segue só na memória */
  }
}

/** Avisa quem usa leitor de tela. */
export function anunciar(texto: string) {
  voz.textContent = "";
  setTimeout(() => (voz.textContent = texto), 60);
}

/** Devolve `false` quando a linha já está no máximo. */
export function adicionarNaSacola(produto: Produto): boolean {
  const antes = contar(sacola);
  mudar(adicionar(sacola, produto));
  const entrou = contar(sacola) > antes;
  anunciar(entrou ? `${nomeDe(produto)} na sacola. Total: ${emReais(totalDe(sacola))}.` : `Máximo de ${MAXIMO_POR_LINHA} por item.`);
  return entrou;
}

function mudar(nova: Sacola) {
  sacola = nova;
  fecharGaveta();
  mostrar();
}

function criarLinha(l: Linha): HTMLElement {
  const el = (molde.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
  const nome = nomeDe(l.produto), numero = l.numero;
  el.querySelector("[data-nome]")!.textContent = nome;
  el.querySelector("[data-detalhe]")!.textContent = detalheDe(l.produto);
  const obs = el.querySelector<HTMLInputElement>("[data-obs]")!;
  obs.value = l.observacao;
  obs.setAttribute("aria-label", `Observação para ${nome}`);
  obs.addEventListener("input", () => mudar(anotar(sacola, numero, obs.value)));
  const botao = (seletor: string, rotulo: string, acao: () => void) => {
    const b = el.querySelector<HTMLButtonElement>(seletor)!;
    b.setAttribute("aria-label", rotulo);
    b.addEventListener("click", acao);
  };
  botao("[data-menos]", `Tirar um ${nome}`, () => trocar(numero, -1));
  botao("[data-mais]", `Mais um ${nome}`, () => trocar(numero, 1));
  botao("[data-remover]", `Remover ${nome}`, () => sair(numero));
  return el;
}

function trocar(numero: number, quanto: number) {
  const linha = sacola.linhas.find((l) => l.numero === numero);
  if (!linha) return;
  if (linha.quantidade + quanto < 1) return sair(numero);
  mudar(mudarQuantidade(sacola, numero, quanto));
  const agora = sacola.linhas.find((l) => l.numero === numero)!;
  anunciar(`${agora.quantidade} ${nomeDe(agora.produto)}. Total: ${emReais(totalDe(sacola))}.`);
}

function sair(numero: number) {
  const i = sacola.linhas.findIndex((l) => l.numero === numero), nome = nomeDe(sacola.linhas[i].produto);
  mudar(remover(sacola, numero));
  // o foco não pode se perder junto com a linha removida
  const vizinha = sacola.linhas[Math.min(i, sacola.linhas.length - 1)];
  const foco = vizinha ? naTela.get(vizinha.numero)!.querySelector<HTMLElement>("[data-remover]")! : buscar<HTMLElement>("#titulo-pedido");
  foco.focus();
  anunciar(`${nome} saiu da sacola.`);
}

function mostrar() {
  const vivas = new Set(sacola.linhas.map((l) => l.numero));
  for (const [numero, el] of naTela) {
    if (vivas.has(numero)) continue;
    el.remove();
    naTela.delete(numero);
  }
  for (const l of sacola.linhas) {
    let el = naTela.get(l.numero);
    if (!el) {
      naTela.set(l.numero, (el = criarLinha(l)));
      lista.append(el);
    }
    el.querySelector("[data-quantidade]")!.textContent = String(l.quantidade);
    el.querySelector("[data-preco]")!.textContent = emReais(l.quantidade * precoDe(l.produto));
    el.querySelector<HTMLButtonElement>("[data-mais]")!.disabled = l.quantidade >= MAXIMO_POR_LINHA;
  }
  const quantos = contar(sacola), total = emReais(totalDe(sacola));
  secao.toggleAttribute("data-cheia", quantos > 0);
  document.body.toggleAttribute("data-com-sacola", quantos > 0);
  for (const el of document.querySelectorAll("[data-total-sacola]")) el.textContent = total;
  for (const el of document.querySelectorAll("[data-quantos]")) el.textContent = quantos === 1 ? "1 item" : `${quantos} itens`;
  for (const u of unidades) u.checked = u.value === sacola.unidade;
  if (sacola.unidade) falta.hidden = true;
  enviar.href = linkDoWhatsApp(mensagem(sacola));
}

for (const u of unidades) u.addEventListener("change", () => mudar(escolherUnidade(sacola, u.value)));

enviar.addEventListener("click", (e) => {
  if (sacola.unidade) return;
  e.preventDefault();
  falta.hidden = false;
  unidades[0].focus({ preventScroll: true });
  unidades[0].closest("fieldset")!.scrollIntoView({ block: "center" });
});

buscar<HTMLButtonElement>("[data-esvaziar]").addEventListener("click", () => {
  mudar({ ...sacola, linhas: [] });
  buscar<HTMLElement>("#titulo-pedido").focus();
  anunciar("Sacola vazia.");
});

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-adicionar]")) {
  const original = b.textContent;
  let volta = 0;
  b.addEventListener("click", () => {
    const entrou = adicionarNaSacola({ tipo: "cardapio", id: b.dataset.adicionar! });
    b.textContent = entrou ? "Na sacola" : `Máximo: ${MAXIMO_POR_LINHA}`;
    if (entrou) document.querySelector(`[data-vitrine="${b.dataset.adicionar}"]`)?.dispatchEvent(new Event("comemorar"));
    clearTimeout(volta);
    volta = window.setTimeout(() => (b.textContent = original), 1400);
  });
}

// a barra some na abertura, para não cobrir o botão, e quando a sacola já está na tela
const semBarra = new Set<Element>();
const vigia = new IntersectionObserver((lista) => {
  for (const e of lista) semBarra[e.isIntersecting ? "add" : "delete"](e.target);
  barra.toggleAttribute("data-escondida", semBarra.size > 0);
}, { rootMargin: "-25% 0px -25% 0px" });
vigia.observe(secao);
vigia.observe(buscar("[data-trilho]"));

// outra aba mexeu na sacola
addEventListener("storage", (e) => {
  if (e.key !== CHAVE) return;
  sacola = ler(e.newValue);
  for (const el of naTela.values()) el.remove();
  naTela.clear();
  mostrar();
});

mostrar();
