import { VISOES, type Visao } from "./cor";

const paletas = {
  monocromatica: { id: "monochromatic", name: "Monochromatic" },
  complementar: { id: "complementary", name: "Complementary Range" },
  sequencial: { id: "sequential", name: "Color Wheel" },
} as const;

export type Cores = { hexes: string[]; exibidas: string[] };
export type Dados = {
  version: 1;
  vision: Visao;
  palettes: { id: string; name: string; colors: string[] }[];
};

export function preparar(estado: Map<string, Cores>, vision: Visao): Dados {
  const palettes = Object.entries(paletas).map(([chave, { id, name }]) => {
    const cores = estado.get(chave)!;
    const colors = vision === "normal" ? cores.hexes : cores.exibidas;
    return { id, name, colors };
  });
  return { version: 1, vision, palettes };
}

export function css({ palettes }: Dados) {
  const grupos = palettes.map(({ id, name, colors }) => {
    const linhas = colors.map((hex, i) =>
      `  --percepta-${id}-${String(i + 1).padStart(2, "0")}: ${hex};`);
    return [`  /* ${name} */`, ...linhas].join("\n");
  });
  return `:root {\n${grupos.join("\n\n")}\n}\n`;
}

export function csv({ palettes, vision }: Dados) {
  const linhas = palettes.flatMap(({ name, colors }) => colors.map((hex, i) => {
    const rgb = [1, 3, 5].map(pos => parseInt(hex.slice(pos, pos + 2), 16));
    return [name, i + 1, hex, ...rgb, vision].join(",");
  }));
  return ["palette,index,hex,r,g,b,vision", ...linhas, ""].join("\r\n");
}

function codigoBase(corBase: string) {
  return corBase.slice(1).toLowerCase();
}

export function nomeArquivo(formato: keyof typeof formatos, corBase: string) {
  const prefixo = formato === "zip" ? "percepta-powerbi" : "percepta";
  return `${prefixo}-${codigoBase(corBase)}.${formato}`;
}

export async function powerBI({ palettes, vision }: Dados, corBase: string) {
  const { zipSync, strToU8 } = await import("fflate");
  const temas = palettes.map(({ id, name, colors }) => {
    const tema = { name: `Percepta - ${name} (${vision})`, dataColors: colors };
    const paleta = id === "sequential" ? "color-wheel" : id;
    return [`percepta-powerbi-${paleta}-${codigoBase(corBase)}.json`, strToU8(JSON.stringify(tema, null, 2))];
  });
  return zipSync(Object.fromEntries(temas), { level: 0 });
}

// Os nomes vêm de constantes internas e as cores são HEX validados pela aplicação.
export function svg({ palettes, vision }: Dados) {
  const grupos = palettes.map(({ id, name, colors }, indice) => {
    const blocos = colors.map((hex, i) => {
      const x = i * 136;
      return `<rect x="${x}" y="24" width="136" height="138" fill="${hex}"/>
    <text x="${x + 68}" y="194" text-anchor="middle" font-family="monospace" font-size="21">${hex}</text>`;
    });
    return `<g id="${id}" transform="translate(72 ${176 + indice * 264})">
    <text font-size="32" font-weight="bold">${name}</text>
    ${blocos.join("\n    ")}
  </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1776" height="968" viewBox="0 0 1776 968" font-family="Arial, sans-serif" fill="#2b2f36">
  <rect width="1776" height="968" fill="#f7f7f4"/>
  <text x="72" y="86" font-size="52" font-weight="bold">Percepta</text>
  <text x="1704" y="82" text-anchor="end" font-size="26">${VISOES[vision].nome}</text>
  <path d="M72 116H1704" stroke="#dfe2e6" stroke-width="2"/>
  ${grupos.join("\n  ")}
</svg>`;
}

async function png(prancha: Blob) {
  const imagem = new Image();
  imagem.src = URL.createObjectURL(prancha);
  try {
    await imagem.decode();
    const tela = document.createElement("canvas");
    tela.width = imagem.naturalWidth;
    tela.height = imagem.naturalHeight;
    tela.getContext("2d", { colorSpace: "srgb" })!.drawImage(imagem, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      tela.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed")), "image/png"));
  } finally {
    URL.revokeObjectURL(imagem.src);
  }
}

export const formatos = {
  zip: "Power BI",
  css: "CSS",
  json: "JSON",
  csv: "CSV",
  svg: "SVG",
  png: "PNG",
};

export async function arquivo(formato: keyof typeof formatos, dados: Dados, corBase: string): Promise<Blob> {
  switch (formato) {
    case "zip": return new Blob([await powerBI(dados, corBase)], { type: "application/zip" });
    case "css": return new Blob([css(dados)], { type: "text/css;charset=utf-8" });
    case "json": return new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    case "csv": return new Blob([csv(dados)], { type: "text/csv;charset=utf-8" });
    case "svg": return new Blob([svg(dados)], { type: "image/svg+xml" });
    case "png": return png(await arquivo("svg", dados, corBase));
  }
}
