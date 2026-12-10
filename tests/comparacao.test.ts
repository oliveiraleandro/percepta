import { expect, test } from "bun:test";
import { paresComAtencao } from "../paletas/comparacao";

test("mostra apenas pares abaixo de 10, sem diagonal ou duplicatas, do menor para o maior ΔE", () => {
  expect(paresComAtencao([
    [0, 5, 10, 12],
    [5, 0, 4.9, 9.99],
    [10, 4.9, 0, 0],
    [12, 9.99, 0, 0],
  ])).toEqual([
    { i: 3, j: 2, de: 0 },
    { i: 2, j: 1, de: 4.9 },
    { i: 1, j: 0, de: 5 },
    { i: 3, j: 1, de: 9.99 },
  ]);
});

test("nenhum par quando todos atingem 10 ou há menos de duas cores", () => {
  expect(paresComAtencao([[0, 10], [10, 0]])).toEqual([]);
  expect(paresComAtencao([[0]])).toEqual([]);
  expect(paresComAtencao([])).toEqual([]);
});
