import { avaliar, hexParaHsl, simular, VISOES, type Visao } from "./cor";
import { paresComAtencao } from "./comparacao";
import { ESTRATEGIAS, fmt, semRepetidas, type Amostra } from "./geracao";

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

// Cada par aparece uma vez, com as amostras na condição de visão selecionada.
function pares(hexes: string[], visao: Visao) {
  const problemas = paresComAtencao(avaliar(hexes, visao).matriz);
  if (problemas.length === 0) {
    return el("p", "texto-suave", "No pairs below ΔE 10 in this vision mode.");
  }
  const lista = el("ul", "pares");
  for (const { i, j, de } of problemas) {
    const item = el("li", "par");
    const cores = el("div", "par__cores");
    for (const indice of [j, i]) {
      const cor = el("div", "par__cor");
      cor.append(
        blocoCor("par__amostra", simular(hexes[indice], visao)),
        el("span", "amostra__numero", `Color ${indice + 1}`),
        el("span", "amostra__hex", hexes[indice])
      );
      cores.append(cor);
    }
    const critico = de < 5;
    item.append(cores, el("span", `etiqueta etiqueta--${critico ? "critico" : "atencao"}`,
      `ΔE ${fmtDE(de)} · ${critico ? "Very similar" : "Similar"}`));
    lista.append(item);
  }
  return lista;
}

let visaoSelecionada: Visao = "normal";

function desenhar() {
  const hex = entrada("cor-seletor").value;
  const visao = visaoSelecionada;
  const cor = hexParaHsl(hex);

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    const { cores, resumo } = gerar(cor);
    const lista = semRepetidas(cores);
    const hexes = lista.map((c) => c.hex);
    if (nome === "monocromatica") {
      // Três posições distribuídas pela paleta, do escuro ao claro.
      document.querySelectorAll<HTMLElement>(".marca span").forEach((faixa, indice) => {
        const posicao = Math.round((lista.length - 1) * [0.2, 0.55, 0.9][indice]);
        faixa.style.backgroundColor = simular(hexes[posicao], visao);
      });
    }
    elemento(`resumo-${nome}`).textContent = resumo;
    elemento(`quantidade-${nome}`).textContent =
      `${lista.length} ${lista.length === 1 ? "color" : "colors"}`;
    elemento(`grade-${nome}`).replaceChildren(...lista.map((c, i) => amostra(c, i + 1, visao)));
    const avaliacao = elemento(`avaliacao-${nome}`);
    if (hexes.length < 2) {
      avaliacao.replaceChildren(el("p", "texto-suave", "Only one color: no pairs to compare."));
    } else {
      avaliacao.replaceChildren(
        el("p", "texto-suave", `Comparison: ${VISOES[visao].nome}.`),
        pares(hexes, visao)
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

// Abertura explícita: o popover nativo cuida de clique fora, Escape e exclusividade.
const informativos = document.querySelectorAll<HTMLElement>(".info-paleta");
informativos.forEach((info) => {
  const botao = info.querySelector<HTMLButtonElement>(".info-paleta__gatilho")!;
  const conteudo = info.querySelector<HTMLElement>(".info-paleta__conteudo")!;
  const titulo = botao.querySelector("span")!.textContent;
  const posicionar = () => {
    if (!conteudo.matches(":popover-open")) return;
    const ancora = botao.getBoundingClientRect();
    const margem = 12;
    const espaco = 8;
    const abaixo = window.innerHeight - ancora.bottom - espaco - margem;
    const acima = ancora.top - espaco - margem;
    conteudo.style.maxHeight = `${window.innerHeight - margem * 2}px`;
    const altura = conteudo.getBoundingClientRect().height;
    const usarAcima = altura > abaixo && acima > abaixo;
    conteudo.style.maxHeight = `${Math.max(0, usarAcima ? acima : abaixo)}px`;
    const caixa = conteudo.getBoundingClientRect();
    conteudo.style.left = `${Math.max(margem, Math.min(ancora.left, window.innerWidth - caixa.width - margem))}px`;
    conteudo.style.top = `${Math.max(margem, usarAcima ? ancora.top - espaco - caixa.height : ancora.bottom + espaco)}px`;
  };
  const sincronizar = () => {
    const aberto = conteudo.matches(":popover-open");
    botao.setAttribute("aria-expanded", String(aberto));
    botao.setAttribute("aria-label", `${aberto ? "Close information" : "About"}: ${titulo}`);
    posicionar();
  };
  conteudo.addEventListener("toggle", sincronizar);
  window.addEventListener("resize", posicionar);
  window.addEventListener("scroll", posicionar, { capture: true, passive: true });
  sincronizar();
});
