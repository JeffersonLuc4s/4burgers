import assert from "node:assert/strict";
import { test } from "node:test";
import { cardapio, ingredientes } from "../src/dados/loja.ts";
import { adicionar, anotar, contar, escolherUnidade, guardar, ler, mensagem, mudarQuantidade, precoDe, precoMontado, remover, sacolaVazia, totalDe, type Produto } from "../src/lib/sacola.ts";

const xSalada: Produto = { tipo: "cardapio", id: "x-salada" };
const ultra: Produto = { tipo: "cardapio", id: "ultra-smash" };
const montado: Produto = { tipo: "montado", ingredientes: ["alho", "carne", "queijo", "bacon"] };

test("a mensagem sai igual ao modelo da especificação", () => {
  let s = adicionar(adicionar(sacolaVazia(), xSalada), xSalada);
  s = anotar(s, 1, "sem tomate");
  s = escolherUnidade(adicionar(adicionar(s, ultra), montado), "papicu");
  assert.equal(
    mensagem(s),
    `Olá, 4burgers! Quero fazer um pedido.

2x X-Salada: R$ 48,00
   Obs.: sem tomate
1x Ultra Smash: R$ 24,00
1x Hambúrguer montado: R$ 27,00
   Pão, molho de alho, carne, queijo, bacon

Total: R$ 99,00
Retirada: unidade Papicu`,
  );
});

test("montar igual ao cardápio custa o que está na tabela 2.4", () => {
  const porCamada = new Map(ingredientes.map((i) => [i.camada, i.id]));
  const montar = (id: string) => precoMontado(cardapio.find((b) => b.id === id)!.camadas.flatMap((c) => porCamada.get(c) ?? []));
  assert.deepEqual(["x-salada", "x-bacon", "hamburguer", "ultra-smash"].map(montar), [2600, 2700, 2200, 2600]);
});

test("montar nunca sai mais barato que pedir pronto", () => {
  const porCamada = new Map(ingredientes.map((i) => [i.camada, i.id]));
  for (const b of cardapio) assert.ok(precoMontado(b.camadas.flatMap((c) => porCamada.get(c) ?? [])) >= b.precoCentavos, b.nome);
});

test("item igual soma na mesma linha; com observação, fica separado", () => {
  let s = adicionar(adicionar(sacolaVazia(), xSalada), xSalada);
  assert.deepEqual(s.linhas.map((l) => l.quantidade), [2]);
  s = adicionar(anotar(s, 1, "sem molho"), xSalada);
  assert.deepEqual(s.linhas.map((l) => [l.quantidade, l.observacao]), [[2, "sem molho"], [1, ""]]);
  assert.equal(contar(s), 3);
  assert.equal(totalDe(s), 7200);
});

test("montados só se juntam com os mesmos ingredientes na mesma ordem", () => {
  let s = adicionar(adicionar(sacolaVazia(), montado), montado);
  assert.equal(s.linhas.length, 1);
  s = adicionar(s, { tipo: "montado", ingredientes: ["carne", "alho", "queijo", "bacon"] });
  assert.equal(s.linhas.length, 2);
});

test("a quantidade vai de 1 a 20, e abaixo de 1 a linha sai", () => {
  let s = adicionar(sacolaVazia(), xSalada);
  for (let i = 0; i < 30; i++) s = mudarQuantidade(s, 1, 1);
  assert.equal(s.linhas[0].quantidade, 20);
  for (let i = 0; i < 20; i++) s = mudarQuantidade(s, 1, -1);
  assert.equal(s.linhas.length, 0);
  assert.equal(remover(adicionar(sacolaVazia(), ultra), 1).linhas.length, 0);
});

test("a observação vira uma linha só, com até 80 caracteres", () => {
  const s = anotar(adicionar(sacolaVazia(), xSalada), 1, "sem\ntomate\r\n" + "x".repeat(200));
  assert.ok(!/[\r\n]/.test(s.linhas[0].observacao));
  assert.equal(s.linhas[0].observacao.length, 80);
});

test("o que foi salvo volta igual", () => {
  const s = escolherUnidade(adicionar(adicionar(sacolaVazia(), xSalada), montado), "meireles");
  assert.deepEqual(ler(guardar(s)), s);
});

test("dado salvo quebrado ou adulterado é descartado sem erro", () => {
  for (const lixo of [null, "", "{", "null", "[]", "42", '{"linhas":"x"}', '{"linhas":[null,1,{}]}']) assert.deepEqual(ler(lixo), sacolaVazia());
  const s = ler(JSON.stringify({
    unidade: "marte",
    linhas: [
      { produto: { tipo: "cardapio", id: "pizza" }, quantidade: 1 },
      { produto: { tipo: "cardapio", id: "x-bacon" }, quantidade: 999, precoCentavos: 1, observacao: 5 },
      { produto: { tipo: "cardapio", id: "x-bacon" }, quantidade: 1.5 },
      { produto: { tipo: "cardapio", id: "x-bacon" }, quantidade: -3 },
      { produto: { tipo: "montado", ingredientes: [] }, quantidade: 1 },
      { produto: { tipo: "montado", ingredientes: ["ouro"] }, quantidade: 1 },
      { produto: { tipo: "montado", ingredientes: Array(11).fill("queijo") }, quantidade: 1 },
    ],
  }));
  assert.equal(s.unidade, null);
  assert.deepEqual(s.linhas, [{ numero: 1, produto: { tipo: "cardapio", id: "x-bacon" }, quantidade: 20, observacao: "" }]);
  assert.equal(precoDe(s.linhas[0].produto), 2500);
});
