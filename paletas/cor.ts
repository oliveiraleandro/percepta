export type HSL = { h: number; s: number; l: number };
export type Tripla = [number, number, number];
export type Matriz3 = [number, number, number, number, number, number, number, number, number];
export type Visao = "normal" | "protanopia" | "deuteranopia" | "tritanopia";
export type Avaliacao = {
  matriz: number[][];
  menor: { de: number; i: number; j: number };
};

function mapTripla(v: Tripla, fn: (valor: number, indice: number) => number): Tripla {
  return [fn(v[0], 0), fn(v[1], 1), fn(v[2], 2)];
}

// Cálculos de cor, sem tela: conversões HSL/HEX, CIELAB, ΔE (CIEDE2000) e
// simulação de daltonismo. Usado por paletas.ts; testável fora do navegador.

// ---------- HSL e HEX ----------

export function hexParaRgb(hex: string): Tripla {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbParaHex(rgb: Tripla): string {
  const canal = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0");
  return ("#" + rgb.map(canal).join("")).toUpperCase();
}

export function hexParaHsl(hex: string): HSL {
  const [r, g, b] = hexParaRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslParaHex({ h, s, l }: HSL): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return rgbParaHex([f(0), f(8), f(4)]);
}

export const girar = (h: number) => ((h % 360) + 360) % 360;

// ---------- sRGB linear e CIELAB (D65) ----------

const paraLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const deLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function multiplicar(m: Matriz3, v: Tripla): Tripla {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

const RGB_PARA_XYZ: Matriz3 = [
  0.4124564, 0.3575761, 0.1804375,
  0.2126729, 0.7151522, 0.072175,
  0.0193339, 0.119192, 0.9503041,
];
const BRANCO_D65: Tripla = [0.95047, 1, 1.08883];

export function hexParaLab(hex: string): Tripla {
  const xyz = multiplicar(RGB_PARA_XYZ, mapTripla(hexParaRgb(hex), paraLinear));
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = mapTripla(xyz, (v, i) => f(v / BRANCO_D65[i]!));
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

// ---------- ΔE CIEDE2000 (Sharma, Wu e Dalal, 2005) ----------

export function deltaE2000([L1, a1, b1]: Tripla, [L2, a2, b2]: Tripla): number {
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const hp = (a: number, b: number) => (a === 0 && b === 0 ? 0 : girar(Math.atan2(b, a) / rad));
  const h1p = hp(a1p, b1);
  const h2p = hp(a2p, b2);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);

  const Lm = (L1 + L2) / 2;
  const Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hm /= 2;
    else hm = hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2;
  }
  const T =
    1 -
    0.17 * Math.cos((hm - 30) * rad) +
    0.24 * Math.cos(2 * hm * rad) +
    0.32 * Math.cos((3 * hm + 6) * rad) -
    0.2 * Math.cos((4 * hm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hm - 275) / 25) ** 2));
  const RC = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2);
  const SC = 1 + 0.045 * Cmp;
  const SH = 1 + 0.015 * Cmp * T;
  const RT = -Math.sin(2 * dTheta * rad) * RC;

  return Math.sqrt(
    (dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH)
  );
}

// ---------- Simulação de daltonismo (Machado, Oliveira e Fernandes, 2009) ----------
// Matrizes de severidade máxima, aplicadas em sRGB linear.

export const VISOES: Record<Visao, { nome: string; matriz: Matriz3 | null }> = {
  normal: { nome: "Typical color vision", matriz: null },
  protanopia: {
    nome: "Red-blind (protanopia)",
    matriz: [
      0.152286, 1.052583, -0.204868,
      0.114503, 0.786281, 0.099216,
      -0.003882, -0.048116, 1.051998,
    ],
  },
  deuteranopia: {
    nome: "Green-blind (deuteranopia)",
    matriz: [
      0.367322, 0.860646, -0.227968,
      0.280085, 0.672501, 0.047413,
      -0.01182, 0.04294, 0.968881,
    ],
  },
  tritanopia: {
    nome: "Blue-blind (tritanopia)",
    matriz: [
      1.255528, -0.076749, -0.178779,
      -0.078411, 0.930809, 0.147602,
      0.004733, 0.691367, 0.3039,
    ],
  },
};

export function simular(hex: string, visao: Visao): string {
  const m = VISOES[visao].matriz;
  if (!m) return hex.toUpperCase();
  const lin = multiplicar(m, mapTripla(hexParaRgb(hex), paraLinear));
  return rgbParaHex(mapTripla(lin, (c) => deLinear(Math.min(1, Math.max(0, c)))));
}

// ΔE entre todas as cores de uma lista, depois de simular a visão escolhida.
// Devolve a matriz simétrica e o par de menor diferença.
export function avaliar(hexes: string[], visao: Visao): Avaliacao {
  const labs = hexes.map((h) => hexParaLab(simular(h, visao)));
  const matriz: number[][] = labs.map(() => []);
  let menor = { de: Infinity, i: -1, j: -1 };
  for (let i = 0; i < labs.length; i++) {
    matriz[i][i] = 0;
    for (let j = 0; j < i; j++) {
      const de = deltaE2000(labs[i], labs[j]);
      matriz[i][j] = matriz[j][i] = de;
      if (de < menor.de) menor = { de, i, j };
    }
  }
  return { matriz, menor };
}
