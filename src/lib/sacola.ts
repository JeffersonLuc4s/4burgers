// As regras da sacola, sem tela nenhuma: cada função recebe a sacola e devolve outra.
// Por não mexer na página, tudo aqui é testado em testes/sacola.test.ts.
import { cardapio, ingredientes, maximoDeIngredientes, precoDoPao, unidades } from "../dados/loja.ts";
import { emReais } from "./dinheiro.ts";

export type Produto = { tipo: "cardapio"; id: string } | { tipo: "montado"; ingredientes: string[] };

export interface Linha {
  numero: number;
  produto: Produto;
  quantidade: number;
  observacao: string;
}

export interface Sacola {
  linhas: Linha[];
  unidade: string | null;
}

export const MAXIMO_POR_LINHA = 20;
export const MAXIMO_OBSERVACAO = 80;

export const sacolaVazia = (): Sacola => ({ linhas: [], unidade: null });

const ingrediente = (id: string) => ingredientes.find((i) => i.id === id);

// ---------- produto ----------

export const precoMontado = (ids: string[]): number => ids.reduce((soma, id) => soma + (ingrediente(id)?.precoCentavos ?? 0), precoDoPao);

/** O preço sai sempre do arquivo de dados, nunca do que está salvo no navegador. */
export function precoDe(produto: Produto): number {
  if (produto.tipo === "montado") return precoMontado(produto.ingredientes);
  return cardapio.find((b) => b.id === produto.id)?.precoCentavos ?? 0;
}

export function nomeDe(produto: Produto): string {
  if (produto.tipo === "montado") return "Hambúrguer montado";
  return cardapio.find((b) => b.id === produto.id)?.nome ?? "";
}

/** Para o montado, a lista na ordem da montagem, de baixo para cima. */
export function detalheDe(produto: Produto): string {
  if (produto.tipo === "montado") return ["Pão", ...produto.ingredientes.map((id) => ingrediente(id)?.nome.toLowerCase() ?? "")].join(", ");
  return cardapio.find((b) => b.id === produto.id)?.descricao ?? "";
}

const mesmoProduto = (a: Produto, b: Produto): boolean =>
  a.tipo === "montado" ? b.tipo === "montado" && a.ingredientes.join() === b.ingredientes.join() : b.tipo === "cardapio" && a.id === b.id;

// ---------- mudanças ----------

/** Soma na linha igual que ainda não tem observação; se não houver, cria outra. */
export function adicionar(sacola: Sacola, produto: Produto): Sacola {
  const igual = sacola.linhas.find((l) => !l.observacao.trim() && mesmoProduto(l.produto, produto));
  if (igual) return mudarQuantidade(sacola, igual.numero, 1);
  const numero = Math.max(0, ...sacola.linhas.map((l) => l.numero)) + 1;
  return { ...sacola, linhas: [...sacola.linhas, { numero, produto, quantidade: 1, observacao: "" }] };
}

export function mudarQuantidade(sacola: Sacola, numero: number, quanto: number): Sacola {
  const linhas = sacola.linhas
    .map((l) => (l.numero === numero ? { ...l, quantidade: Math.min(MAXIMO_POR_LINHA, l.quantidade + quanto) } : l))
    .filter((l) => l.quantidade > 0);
  return { ...sacola, linhas };
}

export const remover = (sacola: Sacola, numero: number): Sacola => ({ ...sacola, linhas: sacola.linhas.filter((l) => l.numero !== numero) });

const umaLinha = (texto: string): string => texto.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").slice(0, MAXIMO_OBSERVACAO);

export const anotar = (sacola: Sacola, numero: number, texto: string): Sacola => ({
  ...sacola,
  linhas: sacola.linhas.map((l) => (l.numero === numero ? { ...l, observacao: umaLinha(texto) } : l)),
});

export const escolherUnidade = (sacola: Sacola, id: string): Sacola => (unidades.some((u) => u.id === id) ? { ...sacola, unidade: id } : sacola);

// ---------- contas e mensagem ----------

export const contar = (sacola: Sacola): number => sacola.linhas.reduce((soma, l) => soma + l.quantidade, 0);
export const totalDe = (sacola: Sacola): number => sacola.linhas.reduce((soma, l) => soma + l.quantidade * precoDe(l.produto), 0);

export function mensagem(sacola: Sacola): string {
  const texto = ["Olá, 4burgers! Quero fazer um pedido.", ""];
  for (const l of sacola.linhas) {
    texto.push(`${l.quantidade}x ${nomeDe(l.produto)}: ${emReais(l.quantidade * precoDe(l.produto))}`);
    if (l.produto.tipo === "montado") texto.push(`   ${detalheDe(l.produto)}`);
    if (l.observacao.trim()) texto.push(`   Obs.: ${l.observacao.trim()}`);
  }
  texto.push("", `Total: ${emReais(totalDe(sacola))}`);
  const unidade = unidades.find((u) => u.id === sacola.unidade);
  if (unidade) texto.push(`Retirada: unidade ${unidade.nome}`);
  return texto.join("\n").replace(/\xa0/g, " ");
}

// ---------- guardar e ler ----------

export const guardar = (sacola: Sacola): string => JSON.stringify(sacola);

const eObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

function lerProduto(v: unknown): Produto | null {
  if (!eObjeto(v)) return null;
  if (v.tipo === "cardapio") {
    const id = v.id;
    return typeof id === "string" && cardapio.some((b) => b.id === id) ? { tipo: "cardapio", id } : null;
  }
  if (v.tipo !== "montado" || !Array.isArray(v.ingredientes)) return null;
  const ids = v.ingredientes as unknown[];
  const valido = ids.length >= 1 && ids.length <= maximoDeIngredientes && ids.every((id) => typeof id === "string" && ingrediente(id));
  return valido ? { tipo: "montado", ingredientes: ids as string[] } : null;
}

/** O que vem do navegador pode estar velho, quebrado ou adulterado: só passa o que faz sentido. */
export function ler(texto: string | null): Sacola {
  let dados: unknown;
  try {
    dados = JSON.parse(texto ?? "");
  } catch {
    return sacolaVazia();
  }
  if (!eObjeto(dados) || !Array.isArray(dados.linhas)) return sacolaVazia();
  const linhas: Linha[] = [];
  for (const l of dados.linhas as unknown[]) {
    if (!eObjeto(l)) continue;
    const produto = lerProduto(l.produto), quantidade = l.quantidade;
    if (!produto || typeof quantidade !== "number" || !Number.isInteger(quantidade) || quantidade < 1) continue;
    linhas.push({ numero: linhas.length + 1, produto, quantidade: Math.min(quantidade, MAXIMO_POR_LINHA), observacao: typeof l.observacao === "string" ? umaLinha(l.observacao) : "" });
  }
  const unidade = unidades.some((u) => u.id === dados.unidade) ? (dados.unidade as string) : null;
  return { linhas, unidade };
}
