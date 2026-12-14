// Tudo que muda no dia a dia fica aqui: preço, ingrediente, unidade e horário.
// Preços em centavos: 2400 = R$ 24,00. Assim a soma do carrinho nunca erra por arredondamento.

export type Camada =
  | "pao-de-baixo"
  | "molho"
  | "molho-alho"
  | "tomate"
  | "alface"
  | "queijo"
  | "carne"
  | "carne-smash"
  | "bacon"
  | "cebola"
  | "picles"
  | "pao-de-cima";

/** O nome que aparece gigante enquanto a parte cai. */
export const nomesDasCamadas: Record<Camada, string> = {
  "pao-de-baixo": "pão",
  molho: "molho",
  "molho-alho": "alho",
  tomate: "tomate",
  alface: "alface",
  queijo: "queijo",
  carne: "carne",
  "carne-smash": "smash",
  bacon: "bacon",
  cebola: "cebola",
  picles: "picles",
  "pao-de-cima": "pão",
};

export interface Burger {
  id: string;
  nome: string;
  precoCentavos: number;
  descricao: string;
  /** De baixo para cima, na ordem em que o hambúrguer é montado. */
  camadas: Camada[];
}

export interface Unidade {
  id: string;
  nome: string;
  endereco: string;
}

export const cardapio: Burger[] = [
  {
    id: "x-salada",
    nome: "X-Salada",
    precoCentavos: 2400,
    descricao: "Carne, queijo, alface, tomate e molho.",
    camadas: ["pao-de-baixo", "molho", "tomate", "alface", "queijo", "carne", "pao-de-cima"],
  },
  {
    id: "x-bacon",
    nome: "X-Bacon",
    precoCentavos: 2500,
    descricao: "Carne, queijo, bacon e molho.",
    camadas: ["pao-de-baixo", "molho", "carne", "queijo", "bacon", "pao-de-cima"],
  },
  {
    id: "hamburguer",
    nome: "Hambúrguer",
    precoCentavos: 2000,
    descricao: "Carne, queijo, picles e molho.",
    camadas: ["pao-de-baixo", "molho", "carne", "queijo", "picles", "pao-de-cima"],
  },
  {
    id: "ultra-smash",
    nome: "Ultra Smash",
    precoCentavos: 2400,
    descricao: "Duas carnes finas, queijo em dobro, cebola, picles e molho.",
    camadas: ["pao-de-baixo", "molho", "carne-smash", "queijo", "carne-smash", "queijo", "cebola", "picles", "pao-de-cima"],
  },
];

export interface Ingrediente {
  id: string;
  nome: string;
  precoCentavos: number;
  camada: Camada;
}

/** Pão de baixo e de cima, montagem e embalagem. Entra em todo hambúrguer montado. */
export const precoDoPao = 800;

/** Quantos ingredientes cabem entre os pães. */
export const maximoDeIngredientes = 10;

// referência: montar um X-Salada igual ao do cardápio (R$ 24,00) dá R$ 26,00
export const ingredientes: Ingrediente[] = [
  { id: "carne", nome: "Carne", precoCentavos: 1200, camada: "carne" },
  { id: "smash", nome: "Carne smash", precoCentavos: 500, camada: "carne-smash" },
  { id: "queijo", nome: "Queijo", precoCentavos: 200, camada: "queijo" },
  { id: "bacon", nome: "Bacon", precoCentavos: 300, camada: "bacon" },
  { id: "alface", nome: "Alface", precoCentavos: 100, camada: "alface" },
  { id: "tomate", nome: "Tomate", precoCentavos: 100, camada: "tomate" },
  { id: "cebola", nome: "Cebola", precoCentavos: 100, camada: "cebola" },
  { id: "picles", nome: "Picles", precoCentavos: 100, camada: "picles" },
  { id: "ketchup", nome: "Ketchup", precoCentavos: 200, camada: "molho" },
  { id: "alho", nome: "Molho de alho", precoCentavos: 200, camada: "molho-alho" },
];

export const unidades: Unidade[] = [
  { id: "papicu", nome: "Papicu", endereco: "Rua Fictícia, 100" },
  { id: "aldeota", nome: "Aldeota", endereco: "Rua Fictícia, 200" },
  { id: "meireles", nome: "Meireles", endereco: "Rua Fictícia, 300" },
];

export const loja = {
  nome: "4burgers",
  cidade: "Fortaleza",
  dias: "Terça a domingo",
  horas: "18h às 23h30",
  // número falso de propósito: aparece como texto, e o botão abre o WhatsApp sem destinatário
  telefone: "(85) 90000-0000",
};
