import { expect, test } from "bun:test";
import { catalogo, grafico, graficos, padrao } from "../paletas/graficos";
import { exemplos } from "../paletas/exemplos";
import { filtrar } from "../paletas/seletor-graficos";

test("cada tipo do catálogo produz um desenho distinto, inclusive com uma só cor", () => {
  expect(new Set(catalogo.map(tipo => tipo.id)).size).toBe(36);
  const desenhos = catalogo.map(({ id, nomeEn }) => {
    const svg = grafico(id, ["#336699"]);
    expect(svg).toContain(`aria-label="${nomeEn}"`);
    expect(svg).toContain("#336699");
    expect(svg).not.toMatch(/undefined|NaN|Infinity|(?:height|width)="-/);
    return svg.replace(/aria-label="[^"]+"/, "");
  });
  expect(new Set(desenhos).size).toBe(catalogo.length);
});

test("a troca afeta apenas a posição escolhida e usa as cores de cada paleta", () => {
  const ids = [...padrao];
  ids[2] = "bump";
  for (const cor of ["#263DED", "#DAB321", "#808080"]) {
    expect(graficos([cor], ids)).toBe(
      graficos([cor]).replace("Change chart 3: Heatmap", "Change chart 3: Bump chart")
        .replace(grafico("mapa-de-calor", [cor]), grafico("bump", [cor]))
    );
  }
  expect(padrao).toEqual(["rosca", "histograma", "mapa-de-calor", "area-empilhada"]);
});

test("o propósito e a quantidade de variáveis filtram em conjunto", () => {
  expect(filtrar("", "")).toHaveLength(36);
  expect(filtrar("Geography", "2")).toHaveLength(3);
  expect(filtrar("Geography", "1")).toHaveLength(0);
  expect(filtrar("", "1")).toHaveLength(5);
  expect(filtrar("Indicator", "1").map(t => t.id)).toEqual(["medidor", "big-number"]);
  expect(filtrar("Indicator", "2").map(t => t.id)).toEqual([
    "kpi-comparison", "kpi-trend", "kpi-progress",
  ]);
});

test("todos os exemplos têm arquivo, crédito, licença e limitação em inglês", async () => {
  for (const { imagem, limitacaoEn } of catalogo) {
    expect(await Bun.file(exemplos[imagem.arquivo]).exists()).toBe(true);
    expect(imagem.fonte).toStartWith("https://");
    expect(imagem.urlLicenca).toStartWith("https://");
    expect(imagem.autor).toBeTruthy();
    expect(limitacaoEn).toBeTruthy();
  }
});
