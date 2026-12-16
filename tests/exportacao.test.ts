import { expect, test } from "bun:test";
import { unzipSync, strFromU8 } from "fflate";
import { simular, VISOES, type Visao } from "../paletas/cor";
import { arquivo, nomeArquivo, preparar } from "../paletas/exportacao";

const corBase = "#3366CC";

test("nomes de download usam a cor inicial e identificam o Power BI", () => {
  expect(nomeArquivo("tableau", corBase)).toBe("percepta-tableau-3366cc.zip");
  expect(nomeArquivo("zip", corBase)).toBe("percepta-powerbi-3366cc.zip");
  for (const formato of ["css", "json", "csv", "svg", "png"] as const) {
    expect(nomeArquivo(formato, "#ABCDEF")).toBe(`percepta-abcdef.${formato}`);
  }
});

for (const visao of Object.keys(VISOES) as Visao[]) {
  test(`exportação em ${visao} mantém ordem, repetições e paletas reduzidas`, async () => {
    const cores = (hexes: string[]) => ({ hexes, exibidas: hexes.map(hex => simular(hex, visao)) });
    const estado = new Map([
      ["adaptativa", cores(["#012345", "#ABCDEF", "#CAFE00", "#BEADED"])],
      ["triadica", cores(["#040404", "#151515", "#262626"])],
      ["sequencial", cores(["#888888"])],
      ["monocromatica", cores(["#3366CC", "#3366CC", "#000000"])],
      ["complementar", cores(["#FF0000", "#AAAAAA"])],
    ]);
    const dados = preparar(estado, visao);
    const esperadas = ["monocromatica", "complementar", "sequencial", "triadica", "adaptativa"]
      .flatMap(id => estado.get(id)!.exibidas);
    expect(preparar(estado, "normal").palettes[0].colors[0]).toBe("#3366CC");
    if (visao === "protanopia") expect(dados.palettes[0].colors[0]).toBe("#2872D0");

    const json = JSON.parse(await (await arquivo("json", dados, corBase)).text());
    expect(json.vision).toBe(visao);
    expect(dados.palettes.map(p => p.name)).toEqual(["Monochromatic", "Complementary Range", "Color Wheel", "Triadic", "Adaptive"]);
    expect(dados.palettes.map(p => p.id)).toEqual(["monochromatic", "complementary", "sequential", "triadic", "adaptive"]);
    expect(json.palettes.flatMap((p: { colors: string[] }) => p.colors)).toEqual(esperadas);

    const css = await (await arquivo("css", dados, corBase)).text();
    expect(Array.from(css.match(/#[\da-f]{6}/gi) ?? [])).toEqual(esperadas);
    expect(css).toContain("--percepta-monochromatic-02:");
    const svg = await (await arquivo("svg", dados, corBase)).text();
    expect(svg).toContain('viewBox="0 0 1776 1496"');
    expect([...svg.matchAll(/<rect x="[^"]+"[^>]*fill="([^"]+)"/g)].map(m => m[1])).toEqual(esperadas);
    const csv = await (await arquivo("csv", dados, corBase)).text();
    const linhas = csv.trim().split("\r\n").slice(1).map(l => l.split(","));
    expect(linhas.map(l => l[2])).toEqual(esperadas);
    for (const [, , hex, r, g, b, modo] of linhas) {
      expect((Number(r) << 16) + (Number(g) << 8) + Number(b)).toBe(parseInt(hex.slice(1), 16));
      expect(modo).toBe(visao);
    }
    const pacote = await arquivo("tableau", dados, corBase);
    expect(pacote.type).toBe("application/zip");
    const tableau = unzipSync(new Uint8Array(await pacote.arrayBuffer()));
    const listas = ["monochromatic", "complementary", "color-wheel", "triadic", "adaptive"]
      .map(id => `percepta-tableau-${id}-3366cc.txt`);
    const modelo = "percepta-tableau-3366cc.tps";
    const guia = "percepta-tableau-guide-3366cc.txt";
    expect(Object.keys(tableau).sort()).toEqual([...listas, modelo, guia].sort());
    expect(strFromU8(tableau[guia])).toContain("Paste Swatches");
    const xml = strFromU8(tableau[modelo]);
    const grupos = [...xml.matchAll(/<color-palette name="([^"]+)" type="regular">([\s\S]*?)<\/color-palette>/g)];
    expect(grupos).toHaveLength(5);
    for (const [i, { name, colors }] of dados.palettes.entries()) {
      expect(strFromU8(tableau[listas[i]]).split(", ").map(hex => "#" + hex)).toEqual(colors);
      expect(grupos[i][1]).toBe(`Percepta 3366cc - ${name}`);
      expect([...grupos[i][2].matchAll(/<color>(.*?)<\/color>/g)].map(m => m[1])).toEqual(colors);
    }

    const zip = unzipSync(new Uint8Array(await (await arquivo("zip", dados, corBase)).arrayBuffer()));
    const nomes = [
      "percepta-powerbi-monochromatic-3366cc.json",
      "percepta-powerbi-complementary-3366cc.json",
      "percepta-powerbi-color-wheel-3366cc.json",
      "percepta-powerbi-triadic-3366cc.json",
      "percepta-powerbi-adaptive-3366cc.json",
    ];
    expect(Object.keys(zip)).toEqual(nomes);
    for (const [indice, { name, colors }] of dados.palettes.entries()) {
      const tema = JSON.parse(strFromU8(zip[nomes[indice]]));
      expect(tema).toEqual({ name: `Percepta - ${name} (${visao})`, dataColors: colors });
    }
  });
}
