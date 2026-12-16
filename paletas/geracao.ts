import { VISOES, deltaE2000, hexParaLab, simular, type Visao, girar, hslParaHex, type HSL } from "./cor";

export type CorPaleta = HSL & { original: boolean; mistura?: number };
export type Amostra = CorPaleta & { hex: string };
export type Paleta = { cores: CorPaleta[]; resumo: string };
const QUANTIDADE = 12;
export const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");

// ---------- Estratégias ----------

// Monocromática: mantém H e S e varia só o L, com passo fixo de 100 / 13 (≈ 7,7%),
// para caberem 12 cores entre o preto (L 0) e o branco (L 100), sem os extremos.
// Pela posição do L original, conta quantos passos cabem abaixo dele (mais escuras,
// sem chegar ao preto); o restante das 12 vira variações mais claras.
export function monocromatica(cor: HSL): Paleta {
  const extras = QUANTIDADE - 1;
  const passo = 100 / (QUANTIDADE + 1);
  const cabemEscuras = Math.max(0, Math.ceil(cor.l / passo) - 1);
  const escuras = Math.min(cabemEscuras, extras);
  const claras = extras - escuras;
  const cores = [];
  for (let k = -escuras; k <= claras; k++) {
    cores.push({ h: cor.h, s: cor.s, l: cor.l + k * passo, original: k === 0 });
  }
  return {
    cores,
    resumo: `Monochromatic colors share a hue and vary in lightness. Starting lightness: ${fmt(cor.l)}%. ${claras} lighter and ${escuras} darker shades, with ${fmt(passo)} percentage-point steps in HSL lightness.`,
  };
}

// Complementar: mistura a cor com o complemento (H + 180) em HSL, com grau de
// mistura de 0% a 100% em passos iguais. S e L dos dois extremos são iguais,
// então a mistura percorre o matiz de H até H + 180.
export function complementar(cor: HSL): Paleta {
  const comp = { h: girar(cor.h + 180), s: cor.s, l: cor.l };
  const cores = [];
  for (let k = 0; k < QUANTIDADE; k++) {
    const t = k / (QUANTIDADE - 1);
    cores.push({
      h: girar(cor.h + 180 * t),
      s: cor.s + (comp.s - cor.s) * t,
      l: cor.l + (comp.l - cor.l) * t,
      original: k === 0,
      mistura: t,
    });
  }
  return {
    cores,
    resumo: `Complementary colors sit opposite each other on the color wheel. This range moves from your starting hue to its complement (${fmt(comp.h)}°) in ${fmt(180 / (QUANTIDADE - 1))}° steps.`,
  };
}

// Sequencial: divide a roda em partes iguais a partir do H original.
export function sequencial(cor: HSL): Paleta {
  const passo = 360 / QUANTIDADE;
  const cores = [];
  for (let k = 0; k < QUANTIDADE; k++) {
    cores.push({ h: girar(cor.h + k * passo), s: cor.s, l: cor.l, original: k === 0 });
  }
  return { cores, resumo: `Sequence of colors that goes around the color wheel. Each step shifts the hue by ${fmt(passo)}° while keeping saturation and lightness constant. The colors do not indicate a ranking.` };
}

export function triadica(cor: HSL): Paleta {
  // Desloque a série inteira perto do preto e do branco para evitar repetições.
  const passo = 18;
  const inicio = Math.min(3, Math.round(cor.l * 3 / 100));
  const cores: CorPaleta[] = [];
  for (let grupo = 0; grupo < 3; grupo++) {
    for (let i = 0; i < 4; i++) {
      cores.push({
        h: girar(cor.h + grupo * 120), s: cor.s,
        l: cor.l + (i - inicio) * passo, original: grupo === 0 && i === inicio,
      });
    }
  }
  return {
    cores,
    resumo: "Triadic colors are 120° apart on the color wheel. Each hue has four lightness levels. For neutral colors the three groups coincide.",
  };
}

export function adaptativa(cor: HSL): Paleta {
  const modos = Object.keys(VISOES) as Visao[];
  const opcoes: HSL[] = [cor];
  for (const l of [12, 30, 48, 66, 84]) {
    for (let i = 0; i < 24; i++) {
      opcoes.push({ h: girar(cor.h + i * 15), s: Math.max(65, cor.s), l });
    }
    opcoes.push({ h: 0, s: 0, l });
  }
  const candidatos = opcoes.map(c => {
    const hex = hslParaHex(c);
    return { cor: c, labs: modos.map(v => hexParaLab(simular(hex, v))), minimo: Infinity };
  });
  // Maximin guloso. Cada prefixo é uma seleção válida para um número menor de séries.
  const cores: CorPaleta[] = [];
  let proxima = candidatos[0];
  while (cores.length < QUANTIDADE) {
    cores.push({ ...proxima.cor, original: cores.length === 0 });
    if (cores.length === QUANTIDADE) break;
    const ultima = proxima;
    let melhor = -1;
    for (const candidata of candidatos) {
      for (let i = 0; i < modos.length; i++) {
        candidata.minimo = Math.min(candidata.minimo, deltaE2000(ultima.labs[i], candidata.labs[i]));
      }
      if (candidata.minimo > melhor) {
        melhor = candidata.minimo;
        proxima = candidata;
      }
    }
  }
  return {
    cores,
    resumo: "Adaptive starts with your color. Each step picks the candidate whose closest match among the selected colors is farthest away across all four vision modes. Check the result in each mode.",
  };
}

export const ESTRATEGIAS = { monocromatica, complementar, sequencial, triadica, adaptativa };

// Remove cores que, arredondadas para HEX, ficam iguais (ex.: cinzas na sequencial).
export function semRepetidas(cores: CorPaleta[]): Amostra[] {
  const vistas = new Set<string>();
  return cores.map((c) => ({ ...c, hex: hslParaHex(c) })).filter((c) => {
    if (vistas.has(c.hex)) return false;
    vistas.add(c.hex);
    return true;
  });
}
