import { criarExportacao } from "./modal-exportacao";
import { recomendacoes } from "./graficos";
import { criarSeletor } from "./seletor-graficos";
import { hexParaHsl, simular, VISOES, type Visao } from "./cor";
import { amostras, comparar, marca, pares } from "./render";
import { ESTRATEGIAS, semRepetidas } from "./geracao";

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

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

const modos = Object.keys(VISOES) as Visao[];

function limitarPares(painel: HTMLElement) {
  const botao = painel.querySelector<HTMLButtonElement>(".alternar-pares");
  if (!botao) return;

  const limite = 2 * Number(getComputedStyle(painel).getPropertyValue("--colunas-pares"));
  const resultados = painel.querySelectorAll<HTMLElement>("[data-modo]");
  const expandido = botao.getAttribute("aria-expanded") === "true";
  let excede = false;
  let excedeAtual = false;
  for (const resultado of resultados) {
    const itens = resultado.querySelectorAll<HTMLElement>(".par");
    itens.forEach((item, i) => { item.hidden = !expandido && i >= limite; });
    if (itens.length > limite) {
      excede = true;
      if (!resultado.inert) excedeAtual = true;
    }
  }
  // Reserva o espaço do botão mesmo quando só outro modo tem mais de duas linhas.
  botao.hidden = !excede;
  botao.style.visibility = expandido || excedeAtual ? "visible" : "hidden";
  botao.textContent = expandido ? "Show less" : "Show more";
}

window.addEventListener("resize", () => {
  document.querySelectorAll<HTMLElement>(".resultados").forEach(limitarPares);
});

function atualizarAvaliacao(painel: HTMLElement, hexes: string[], visao: Visao) {
  const chave = hexes.join(",");
  if (painel.dataset.paleta !== chave) {
    painel.dataset.paleta = chave;
    if (hexes.length < 2) {
      painel.replaceChildren(el("p", "texto-suave", "Only one color: no pairs to compare."));
      return;
    }
    const botao = el("button", "alternar-pares");
    botao.type = "button";
    const expandido = painel.querySelector('.alternar-pares[aria-expanded="true"]');
    botao.setAttribute("aria-expanded", String(!!expandido));
    botao.addEventListener("click", () => {
      botao.setAttribute("aria-expanded", String(botao.getAttribute("aria-expanded") !== "true"));
      limitarPares(painel);
    });
    const resultados = modos.map((modo) => {
      const resultado = el("div", "avaliacao");
      resultado.dataset.modo = modo;
      resultado.id = `${painel.id}-${modo}`;
      resultado.innerHTML = pares(hexes, modo, comparar(hexes, modo));
      return resultado;
    });
    botao.setAttribute("aria-controls", resultados.map((r) => r.id).join(" "));
    painel.replaceChildren(...resultados, botao);
  }
  for (const resultado of painel.querySelectorAll<HTMLElement>("[data-modo]")) {
    resultado.inert = resultado.dataset.modo !== visao;
  }
  limitarPares(painel);
}

const seletorGraficos = criarSeletor();
let visaoSelecionada: Visao = "normal";
let corBase = "";
const exportacao = criarExportacao(() => ({ corBase, visao: visaoSelecionada }));
const edicoes = new Map<string, Map<number, string>>();

function desenhar(inicial = false, apenas?: string) {
  const hex = entrada("cor-seletor").value;
  const visao = visaoSelecionada;
  const cor = hexParaHsl(hex);
  if (hex !== corBase) {
    edicoes.clear();
    corBase = hex;
  }

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    if (apenas && nome !== apenas) continue;
    const { cores, resumo } = gerar(cor);
    const lista = semRepetidas(cores);
    // A marca usa a paleta gerada. Edições locais não alteram a Starting color.
    if (nome === "monocromatica") elemento("marca").innerHTML = marca(lista, visao);
    // Aplicar depois da deduplicação mantém os índices até quando duas cores coincidem.
    const alteracoes = edicoes.get(nome);
    for (const [indice, valor] of alteracoes ?? []) {
      const amostra = lista[indice];
      if (amostra.hex === valor) {
        alteracoes?.delete(indice);
        continue;
      }
      lista[indice] = { ...hexParaHsl(valor), hex: valor, original: false };
    }
    if (alteracoes?.size === 0) edicoes.delete(nome);
    const hexes = lista.map((c) => c.hex);
    elemento(`resumo-${nome}`).textContent = resumo;
    const grade = elemento(`grade-${nome}`);
    const exibidas = hexes.map((hex) => simular(hex, visao));
    exportacao.set(nome, { hexes, exibidas });
    const atualizar = !inicial || !grade.childElementCount || hex !== entrada("cor-seletor").defaultValue;
    const { ids, legenda } = recomendacoes(nome);
    if (inicial) elemento(`recomendacoes-${nome}`).textContent = legenda;
    seletorGraficos.registrar(elemento(`graficos-${nome}`), exibidas, ids, atualizar);
    if (atualizar) {
      grade.innerHTML = amostras(lista, exibidas);
    }
    elemento(`modo-${nome}`).textContent = hexes.length > 1 ? `Comparison: ${VISOES[visao].nome}.` : "";
    atualizarAvaliacao(elemento(`avaliacao-${nome}`), hexes, visao);
  }
  reset.disabled = edicoes.size === 0;
}

// O seletor nativo cobre apenas a cor. A etiqueta fica acima dele e permite selecionar o texto.
document.querySelectorAll<HTMLElement>(".painel-paleta").forEach((painel) => {
  const nome = painel.querySelector(".amostras")!.id.slice("grade-".length);
  painel.addEventListener("change", (evento) => {
    const alvo = evento.target;
    if (!(alvo instanceof HTMLInputElement) || !alvo.matches(".acao-cor")) return;
    const indice = Number(alvo.dataset.indice);
    const alteracoes = edicoes.get(nome) ?? new Map<number, string>();
    alteracoes.set(indice, alvo.value.toUpperCase());
    edicoes.set(nome, alteracoes);
    desenhar(false, nome);
  });
});

const tema = elemento("tema");
tema.addEventListener("click", () => {
  tema.setAttribute("aria-checked", String(tema.getAttribute("aria-checked") !== "true"));
});

const seletor = entrada("cor-seletor");
const campo = entrada("cor-hex");

const reset = document.querySelector<HTMLButtonElement>("#reset-paletas")!;
reset.addEventListener("click", () => {
  edicoes.clear();
  campo.value = seletor.value.toUpperCase();
  desenhar();
});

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

desenhar(true);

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
