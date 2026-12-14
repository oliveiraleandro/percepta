import { girar, hslParaHex, type HSL } from "./cor";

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

export const ESTRATEGIAS = { monocromatica, complementar, sequencial };

// Remove cores que, arredondadas para HEX, ficam iguais (ex.: cinzas na sequencial).
export function semRepetidas(cores: CorPaleta[]): Amostra[] {
  const vistas = new Set<string>();
  return cores.map((c) => ({ ...c, hex: hslParaHex(c) })).filter((c) => {
    if (vistas.has(c.hex)) return false;
    vistas.add(c.hex);
    return true;
  });
}
