import { describe, expect, test } from "bun:test";
import { avaliar, deltaE2000, hexParaHsl, hexParaLab, hslParaHex, simular, VISOES, type Visao } from "../paletas/cor";
import { ESTRATEGIAS, semRepetidas } from "../paletas/geracao";

describe("conversões e diferenças de cor", () => {
  test("preserva as cores ao converter HEX → HSL → HEX", () => {
    for (const hex of ["#000000", "#FFFFFF", "#3366CC", "#FF0000", "#808080"]) {
      expect(hslParaHex(hexParaHsl(hex))).toBe(hex);
    }
  });
  test("CIEDE2000 corresponde ao primeiro par de referência de Sharma, Wu e Dalal", () => {
    // https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/
    expect(deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4);
  });
  test("cores iguais têm diferença zero", () => {
    const lab = hexParaLab("#3366CC");
    expect(deltaE2000(lab, lab)).toBe(0);
  });
  test("matrizes são simétricas e identificam o menor par em todos os modos", () => {
    const cores = ["#3366CC", "#3366CC", "#FFFFFF"];
    for (const visao of Object.keys(VISOES) as Visao[]) {
      const { matriz, menor } = avaliar(cores, visao);
      expect(menor).toEqual({ de: 0, i: 1, j: 0 });
      for (let i = 0; i < cores.length; i++) {
        expect(matriz[i][i]).toBe(0);
        for (let j = 0; j < cores.length; j++) {
          expect(matriz[i][j]).toBe(matriz[j][i]);
          expect(Number.isFinite(matriz[i][j])).toBe(true);
        }
      }
    }
  });
  test("visão normal preserva o HEX e as simulações produzem cores válidas", () => {
    expect(simular("#3366cc", "normal")).toBe("#3366CC");
    for (const visao of Object.keys(VISOES) as Visao[]) {
      expect(simular("#3366CC", visao)).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});

describe("paletas", () => {
  test("as cinco estratégias geram 12 posições e preservam a cor original", () => {
    for (const gerar of Object.values(ESTRATEGIAS)) {
      const { cores } = gerar(hexParaHsl("#3366CC"));
      expect(cores).toHaveLength(12);
      const amostras = semRepetidas(cores);
      expect(amostras.find((c) => c.original)?.hex).toBe("#3366CC");
      expect(cores.some((c) => "hex" in c)).toBe(false);
    }
  });
  test("cinza resulta em uma única cor nas estratégias de variação de matiz", () => {
    for (const gerar of [ESTRATEGIAS.complementar, ESTRATEGIAS.sequencial]) {
      expect(semRepetidas(gerar(hexParaHsl("#808080")).cores)).toHaveLength(1);
    }
  });
});

test("Triadic separa os matizes por 120° e repete a escala de luminosidade", () => {
  const { cores } = ESTRATEGIAS.triadica(hexParaHsl("#263DED"));
  for (let i = 0; i < 8; i++) {
    expect((cores[i + 4].h - cores[i].h + 360) % 360).toBeCloseTo(120);
    expect(cores[i + 4].l).toBe(cores[i].l);
  }
  expect(semRepetidas(ESTRATEGIAS.triadica(hexParaHsl("#808080")).cores)).toHaveLength(4);
});

test("Adaptive preserva a base e separa todos os pares nos quatro modos para a cor inicial", () => {
  const hexes = semRepetidas(ESTRATEGIAS.adaptativa(hexParaHsl("#263DED")).cores).map(c => c.hex);
  expect(hexes[0]).toBe("#263DED");
  expect(hexes).toHaveLength(12);
  for (const visao of Object.keys(VISOES) as Visao[]) {
    expect(avaliar(hexes, visao).menor.de).toBeGreaterThan(10);
  }
});
