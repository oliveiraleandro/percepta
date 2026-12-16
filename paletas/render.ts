import selecionado from "./selecionado.svg" with { type: "text" };
import deselecionado from "./deselecionado.svg" with { type: "text" };
import { LIMITE_ATENCAO } from "./comparacao";
import { VISOES, deltaE2000, hexParaLab, simular, type Visao } from "./cor";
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

export function seletorVisao(paleta: string) {
  const opcoes = Object.entries(VISOES);
  const radios = opcoes.map(([valor, { nome }]) =>
    `<label class="opcao" data-rotulo="${nome}"><input type="radio" name="visao-${paleta}" data-visao value="${valor}"${valor === "normal" ? " checked" : ""}>${selecionado}${deselecionado}<span>${nome}</span></label>`
  ).join("");
  const compactas = opcoes.map(([valor, { nome }]) => `<option value="${valor}">${nome}</option>`).join("");
  return `<div class="opcoes" role="radiogroup" aria-label="Vision mode for all palettes">${radios}</div>
    <select class="visao-compacta" aria-label="Vision mode for all palettes">${compactas}</select>`;
}

const fmtDE = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Sete divisões por coluna. A haste central e os seis traços menores
// ficam a meio passo das bordas, sem duplicar marcas nas junções.
const escala = `<span class="escala" aria-hidden="true">${"<i></i>".repeat(7)}</span>`;

// A régua usa as cores exibidas. O editor sempre recebe o HEX de origem.
export function amostras(lista: Amostra[], exibidas: string[]) {
  const labs = exibidas.map(hexParaLab);
  const colunas = lista.map(({ hex, original }, i) => {
    const n = i + 1;
    const nome = `Color ${n}${original ? " (original)" : ""}`;
    const delta = n < labs.length ? deltaE2000(labs[i], labs[n]) : null;
    const intervalo = delta === null ? "" : `
      <span class="intervalo" data-par="${n}-${n + 1}">
        <span class="vizinhos">${n} → ${n + 1}</span>
        <span class="distancia" data-nivel="${delta < 5 ? "critico" : delta < LIMITE_ATENCAO ? "atencao" : "ok"}">ΔE ${fmtDE.format(delta)}</span>
      </span>`;
    // Normalize a posição após a remoção de cores repetidas.
    const posicao = lista.length === 1 ? 0.5 : i / (lista.length - 1);
    const sino = Math.exp(-0.5 * ((posicao - 0.5) / 0.22) ** 2);
    return `<div class="coluna-cores" style="--posicao:${posicao};--sino:${sino};--marcador:${labs[i][0] > 50 ? "#111" : "#fff"}">
      <div class="amostra"${original ? " data-original" : ""} title="${nome}" style="background:${exibidas[i]}">
        <input class="acao-cor" type="color" data-indice="${i}" value="${hex}" aria-label="Edit ${nome} (${hex})">
        <span class="amostra__hex">${hex}</span>
      </div>
      <span class="regua">${escala}${n}</span>${intervalo}
    </div>`;
  });
  if (lista.length === 1) colunas.push('<p class="texto-suave">Only one color: no pairs to compare.</p>');
  return colunas.join("");
}
