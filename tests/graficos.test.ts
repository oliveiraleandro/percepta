import { expect, test } from "bun:test";
import { catalogo, grafico, graficos, recomendacoes } from "../paletas/graficos";
import { prerender } from "../paletas/prerender";
import { exemplos } from "../paletas/exemplos";
import { filtrar, perguntas } from "../paletas/seletor-graficos";

test("cada finalidade tem uma pergunta curta no subtítulo do explorador", () => {
  const categorias = [...new Set(catalogo.map(tipo => tipo.categoriaEn))].sort();
  expect(Object.keys(perguntas).sort()).toEqual(categorias);
  for (const pergunta of Object.values(perguntas)) {
    expect(pergunta.endsWith("?")).toBe(true);
    expect(pergunta.length).toBeLessThanOrEqual(56);
  }
});

test("cada tipo do catálogo produz um desenho distinto, inclusive com uma só cor", () => {
  expect(new Set(catalogo.map(tipo => tipo.id)).size).toBe(67);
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
  for (const nome of ["monocromatica", "complementar", "sequencial", "triadica", "adaptativa"]) {
    const { ids } = recomendacoes(nome);
    const alterados = [...ids];
    alterados[2] = "violino";
    for (const cor of ["#263DED", "#DAB321", "#808080"]) {
      const botoes = graficos([cor], alterados).split("</button>");
      ids.forEach((id, i) => expect(botoes[i]).toContain(grafico(i === 2 ? "violino" : id, [cor])));
    }
    expect(ids[2]).not.toBe("violino");
  }
});

test("o propósito e a quantidade de variáveis filtram em conjunto", () => {
  expect(filtrar("", "")).toHaveLength(67);
  expect(filtrar("Geography", "2")).toHaveLength(5);
  expect(filtrar("Geography", "1")).toHaveLength(0);
  expect(filtrar("", "1")).toHaveLength(8);
  expect(filtrar("Indicator", "1").map(t => t.id)).toEqual(["medidor", "big-number", "semaforo", "avaliacao"]);
  expect(filtrar("Indicator", "2").map(t => t.id)).toEqual([
    "kpi-comparison", "kpi-trend", "kpi-progress", "kpi-meta", "progresso-radial", "progresso-segmentado",
  ]);
});

test("cada visualização aparece nos filtros correspondentes aos seus campos", () => {
  for (const tipo of catalogo) {
    expect(tipo.quantidadeVariaveis).toBe(tipo.variaveis.length);
    expect([1, 2, 3, 5]).toContain(tipo.quantidadeVariaveis);
    expect(filtrar(tipo.categoriaEn, String(tipo.quantidadeVariaveis))).toContain(tipo);
    expect(tipo.usoPrincipal.trim()).toBeTruthy();
    expect(tipo.limitacao.trim()).toBeTruthy();
  }
});

test("todos os exemplos têm arquivo, crédito, licença, propósito e limitação em inglês", async () => {
  for (const { imagem, usoPrincipalEn, limitacaoEn } of catalogo) {
    expect(await Bun.file(exemplos[imagem.arquivo]).exists()).toBe(true);
    expect(imagem.fonte).toStartWith("https://");
    expect(imagem.urlLicenca).toStartWith("https://");
    expect(imagem.autor).toBeTruthy();
    expect(usoPrincipalEn.trim()).toBeTruthy();
    expect(limitacaoEn).toBeTruthy();
  }
});

test("Grid Map e Hex Map usam geometrias, fontes e orientações distintas", () => {
  const mapas = filtrar("Geography", "2");
  const grade = mapas.find(t => t.nomeEn === "Grid Map")!;
  const hex = mapas.find(t => t.nomeEn === "Hex Map")!;
  expect(grafico(grade.id, ["#336699"])).toContain("<rect ");
  expect(grafico(hex.id, ["#336699"])).toContain("<path ");
  expect(grade.imagem.arquivo).not.toBe(hex.imagem.arquivo);
  expect(grade.imagem.fonte).not.toBe(hex.imagem.fonte);
  expect(grade.limitacaoEn).not.toBe(hex.limitacaoEn);
});

test("cada paleta inicia com os quatro gráficos indicados nos títulos, na mesma ordem", async () => {
  const html = prerender(await Bun.file(new URL("../paletas/index.html", import.meta.url)).text());
  const paineis = [...html.matchAll(/<section class="painel painel-paleta">([\s\S]*?)<\/section>/g)];
  expect(paineis).toHaveLength(5);
  const previas = new Set<string>();
  for (const [, painel] of paineis) {
    const titulos = [...painel.matchAll(/title="Change chart"><span>([^<]+)<\/span>/g)].map(m => m[1]);
    const nomes = [...painel.matchAll(/aria-label="Change chart \d+: ([^"]+)"/g)].map(m => m[1]);
    expect(nomes).toHaveLength(4);
    const categorias = nomes.map(nome => catalogo.find(tipo => tipo.nomeEn === nome)?.categoriaEn);
    expect(new Set(categorias).size).toBe(4);
    expect(nomes).toEqual(titulos);
    expect(categorias).not.toContain(undefined);
    for (const nome of nomes) previas.add(nome);
  }
  expect(previas.size).toBe(20);
});

test("os mapas compartilham as regiões e a cascata identifica os dois totais com a mesma cor", () => {
  const cores = Array.from({ length: 12 }, (_, i) => `hsl(${i * 30} 75% 50%)`);
  const preenchimentos = (id: string) =>
    [...grafico(id, cores).matchAll(/fill="([^"]+)"/g)].map(m => m[1]);
  expect(preenchimentos("cartograma")).toEqual(preenchimentos("mapa-coropletico"));
  const cascata = preenchimentos("cascata");
  expect(cascata).toHaveLength(6);
  expect(cascata[0]).toBe(cascata[5]);
});
