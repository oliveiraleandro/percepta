import { avaliar, hexParaHsl, simular, VISOES, type Visao } from "./cor";
import { ESTRATEGIAS, fmt, semRepetidas, type Amostra } from "./geracao";

// Faixas orientativas, sujeitas a calibração.
const LIMITES = { critico: 5, atencao: 10 };

function elemento(id: string): HTMLElement {
  const encontrado = document.getElementById(id);
  if (!encontrado) throw new Error(`Missing element: ${id}`);
  return encontrado;
}

function entrada(id: string): HTMLInputElement {
  const encontrado = elemento(id);
  if (!(encontrado instanceof HTMLInputElement)) throw new Error(`Invalid input: ${id}`);
  return encontrado;
}

// ---------- Tela ----------

const fmtDE = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function blocoCor(classe: string, hex: string) {
  const b = el("div", classe);
  b.style.background = hex;
  return b;
}

function situacao(de: number) {
  if (de < LIMITES.critico) return { nome: "critico", icone: "×" };
  if (de < LIMITES.atencao) return { nome: "atencao", icone: "!" };
  return { nome: "ok", icone: "✓" };
}

function amostra(c: Amostra, n: number, visao: Visao) {
  const item = el("div", "amostra");
  item.append(
    blocoCor("amostra__cor", simular(c.hex, visao)),
    el("p", "amostra__numero", `Color ${n}`),
    el("p", "amostra__hex", c.hex),
    el("p", "amostra__info", `hsl(${Math.round(c.h)}, ${Math.round(c.s)}%, ${Math.round(c.l)}%)`)
  );
  if (c.mistura !== undefined) {
    item.append(el("p", "amostra__info", `blend ${fmt(c.mistura * 100)}%`));
  }
  if (c.original) item.append(el("span", "etiqueta etiqueta--original", "original"));
  return item;
}

// Menor ΔE da paleta na condição de visão selecionada.
function resumoVisoes(hexes: string[], visao: Visao) {
  const linha = el("div", "indicadores");
  const { nome } = VISOES[visao];
  const { menor } = avaliar(hexes, visao);
  const s = situacao(menor.de);
  const indicador = el("div", `indicador indicador--${s.nome}`);
  const icone = el("span", "indicador__icone", s.icone);
  icone.setAttribute("aria-hidden", "true");
  const texto = el("div", "indicador__texto");
  texto.append(
    el("span", "indicador__valor", `ΔE ${fmtDE(menor.de)}`),
    el("span", "indicador__rotulo", `${nome} · colors ${menor.j + 1} and ${menor.i + 1}`)
  );
  indicador.append(icone, texto);
  linha.append(indicador);
  return linha;
}

// Matriz de ΔE entre todos os pares (só a metade de baixo, que é simétrica).
function matriz(hexes: string[], visao: Visao) {
  const { matriz: m } = avaliar(hexes, visao);
  const tabela = el("table", "matriz");
  const cabeca = el("tr");
  cabeca.append(el("th", "", "Color"));
  for (let j = 0; j < hexes.length - 1; j++) {
    const th = el("th");
    const conteudo = el("div", "matriz__cabecalho");
    conteudo.append(blocoCor("matriz__cor", simular(hexes[j], visao)), el("span", "", String(j + 1)));
    th.append(conteudo);
    cabeca.append(th);
  }
  const thead = el("thead");
  thead.append(cabeca);
  const tbody = el("tbody");
  for (let i = 1; i < hexes.length; i++) {
    const tr = el("tr");
    const rotulo = el("th");
    const conteudo = el("div", "matriz__linha");
    conteudo.append(blocoCor("matriz__cor", simular(hexes[i], visao)), el("span", "", String(i + 1)));
    rotulo.append(conteudo);
    tr.append(rotulo);
    for (let j = 0; j < hexes.length - 1; j++) {
      const td = el("td");
      if (j < i) td.append(el("span", `etiqueta etiqueta--${situacao(m[i][j]).nome}`, fmtDE(m[i][j])));
      tr.append(td);
    }
    tbody.append(tr);
  }
  tabela.append(thead, tbody);
  const rolagem = el("div", "matriz-rolagem");
  rolagem.append(tabela);
  return rolagem;
}

let visaoSelecionada: Visao = "normal";

function desenhar() {
  const hex = entrada("cor-seletor").value;
  const visao = visaoSelecionada;
  const cor = hexParaHsl(hex);
  elemento("cor-hsl").textContent =
    `Color HSL: ${fmt(cor.h)}°, ${fmt(cor.s)}%, ${fmt(cor.l)}%`;

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    const { cores, resumo } = gerar(cor);
    const lista = semRepetidas(cores);
    const hexes = lista.map((c) => c.hex);
    elemento(`resumo-${nome}`).textContent = resumo;
    elemento(`quantidade-${nome}`).textContent =
      `${lista.length} ${lista.length === 1 ? "color" : "colors"}`;
    elemento(`grade-${nome}`).replaceChildren(...lista.map((c, i) => amostra(c, i + 1, visao)));
    const avaliacao = elemento(`avaliacao-${nome}`);
    if (hexes.length < 2) {
      avaliacao.replaceChildren(el("p", "texto-suave", "Only one color: no pairs to compare."));
    } else {
      avaliacao.replaceChildren(
        el("h3", "", "Perceived color difference (ΔE)"),
        resumoVisoes(hexes, visao),
        el("p", "texto-suave", `Comparison: ${VISOES[visao].nome}.`),
        matriz(hexes, visao)
      );
    }
  }
}

const seletor = entrada("cor-seletor");
const campo = entrada("cor-hex");

seletor.addEventListener("input", () => {
  campo.value = seletor.value.toUpperCase();
  desenhar();
});

campo.addEventListener("input", () => {
  let v = campo.value.trim();
  if (!v.startsWith("#")) v = "#" + v;
  if (/^#[0-9a-fA-F]{6}$/.test(v)) {
    seletor.value = v.toLowerCase();
    desenhar();
  }
});

const seletoresVisao = document.querySelectorAll<HTMLInputElement>("input[data-visao]");
seletoresVisao.forEach((seletor) => {
  seletor.addEventListener("change", () => {
    const valor = seletor.value;
    if (valor !== "normal" && valor !== "protanopia" && valor !== "deuteranopia" && valor !== "tritanopia") return;
    visaoSelecionada = valor;
    seletoresVisao.forEach((outro) => { outro.checked = outro.value === valor; });
    desenhar();
  });
});

desenhar();

// Fecha a explicação sem tirar o foco do controle de informação.
document.querySelectorAll<HTMLDetailsElement>(".info-paleta").forEach((info) => {
  info.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") info.open = false;
  });
});
