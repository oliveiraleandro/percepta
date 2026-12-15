import { avaliar, deltaE2000, hexParaLab, simular, type Visao } from "./cor";
import { paresComAtencao, type Par } from "./comparacao";
import type { Amostra } from "./geracao";

export function marca(monocromatica: Amostra[], visao: Visao) {
  // Quatro passos a partir da original, clareando se faltar espaço para escurecer.
  const original = monocromatica.findIndex((c) => c.original);
  const inicio = original >= 4 ? original - 4 : original;
  const a = simular(monocromatica[inicio].hex, visao);
  const b = simular(monocromatica[inicio + 4].hex, visao);
  const de = deltaE2000(hexParaLab(a), hexParaLab(b));
  // A abertura varia de 2 a 9 unidades sem deslocar as extremidades da marca.
  const recuo = 1 + 3.5 * Math.min(de / 50, 1);
  const topo = +(25 - recuo).toFixed(2);
  const base = +(15 - recuo).toFixed(2);
  const plano = `M11 1 H${topo - 2} q2 0 1.35 2 l-8.7 26 Q${base} 31 ${base - 2} 31 H4 Q1 31 1 28 V11 Q1 1 11 1Z`;
  return `<svg viewBox="0 0 40 32"><path fill="${a}" d="${plano}"/><path fill="${b}" transform="rotate(180 20 16)" d="${plano}"/></svg>`;
}

// O HTML só interpola números, rótulos fixos e HEX gerados pela paleta.
function controleCor(numero: number, hex: string, original = false) {
  const indicacao = original ? '<span class="amostra__original"> (original)</span>' : "";
  return `<input class="acao-cor" type="color" data-indice="${numero - 1}" value="${hex}" aria-label="Edit Color ${numero} (${hex})"><span class="amostra__rotulo"><span class="amostra__numero">Color ${numero}${indicacao}</span><span class="amostra__hex">${hex}</span></span>`;
}

export function amostras(lista: Amostra[], exibidas: string[]) {
  const colunas: string[] = [];
  for (let i = 0; i < lista.length; i += 2) {
    const faixas = lista.slice(i, i + 2).map((c, j) => {
      const numero = i + j + 1;
      const cor = exibidas[i + j];
      const rotulo = `Color ${numero}`;
      const marcador = c.original ? " data-original" : "";
      return `<div class="amostra"${marcador} title="${rotulo}${c.original ? " (original)" : ""}" style="background:${cor}">${controleCor(numero, c.hex, c.original)}</div>`;
    });
    colunas.push(`<div class="coluna-cores" style="--indice:${i / 2}">${faixas.join("")}</div>`);
  }
  return colunas.join("");
}

export function comparar(hexes: string[], visao: Visao) {
  return paresComAtencao(avaliar(hexes, visao).matriz);
}

export const fmtDE = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function pares(
  hexes: string[],
  visao: Visao,
  problemas: Par[],
  reservar = 0,
) {
  if (!problemas.length)
    return '<p class="texto-suave">No pairs below ΔE 10 in this vision mode.</p>';
  const cor = (i: number) =>
    `<div class="par__cor" style="background:${simular(hexes[i], visao)}">${controleCor(i + 1, hexes[i])}</div>`;
  const itens = problemas.map(({ i, j, de }) => {
    const critico = de < 5;
    return `<li class="par" data-par="${i}-${j}"><div class="par__cores">${cor(j)}${cor(i)}</div><span class="etiqueta etiqueta--${critico ? "critico" : "atencao"}">ΔE ${fmtDE.format(de)} :: ${critico ? "Very similar" : "Similar"}</span></li>`;
  });
  const reserva = '<li aria-hidden="true"></li>'.repeat(
    Math.max(0, reservar - itens.length),
  );
  return `<ul class="pares">${itens.join("")}${reserva}</ul>`;
}
