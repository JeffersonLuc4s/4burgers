// Tudo que muda no dia a dia fica aqui: preço, ingrediente, unidade e horário.
// Preços em centavos: 2400 = R$ 24,00. Assim a soma do carrinho nunca erra por arredondamento.

export type Camada =
  | "pao-de-baixo"
  | "molho"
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
    precoCentavos: 2200,
    descricao: "Pão, carne e molho.",
    camadas: ["pao-de-baixo", "molho", "carne", "pao-de-cima"],
  },
  {
    id: "ultra-smash",
    nome: "Ultra Smash",
    precoCentavos: 2400,
    descricao: "Duas carnes finas, queijo em dobro, cebola, picles e molho.",
    camadas: ["pao-de-baixo", "molho", "carne-smash", "queijo", "carne-smash", "queijo", "cebola", "picles", "pao-de-cima"],
  },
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
