import { criarExportacao } from "./modal-exportacao";
import { recomendacoes } from "./graficos";
import { criarSeletor } from "./seletor-graficos";
import { avaliar, hexParaHsl, simular, VISOES, type Visao } from "./cor";
import { amostras, fmtDE, marca, pares } from "./render";
import { LIMITE_ATENCAO, paresComAtencao } from "./comparacao";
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

  const estilo = getComputedStyle(painel);
  const limite = Number(estilo.getPropertyValue("--linhas-pares")) * Number(estilo.getPropertyValue("--colunas-pares"));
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
  // Reserva o espaço do botão mesmo quando só outro modo excede o limite.
  botao.hidden = !excede;
  botao.style.visibility = expandido || excedeAtual ? "visible" : "hidden";
  botao.textContent = expandido ? "Show less" : "Show more";
}

window.addEventListener("resize", () => {
  document.querySelectorAll<HTMLElement>(".resultados").forEach(limitarPares);
});

// Uma troca de simulação não é uma correção. Só viramos pares visíveis
// quando a edição de uma amostra cruza o limite no mesmo modo de visão.
function confirmarPares(painel: HTMLElement, resultado: HTMLElement, anteriores: HTMLElement[], matriz: number[][]) {
  const lista = resultado.querySelector("ul") ?? el("ul", "pares");
  const resolvidos: HTMLElement[] = [];
  anteriores.forEach((item, posicao) => {
    const [i, j] = item.dataset.par!.split("-").map(Number);
    const de = matriz[i][j];
    if (de < LIMITE_ATENCAO) return;
    const frente = el("div", "par__frente");
    frente.inert = true;
    frente.setAttribute("aria-hidden", "true");
    frente.append(...item.childNodes);
    const verso = el("div", "par__verso");
    verso.append(
      el("strong", "", `✓ Colors ${j + 1} & ${i + 1}`),
      el("span", "", `ΔE ${fmtDE.format(de)} · Out of alert range`),
    );
    item.classList.add("par--resolvido");
    item.append(frente, verso);
    lista.insertBefore(item, lista.children[posicao] ?? null);
    resolvidos.push(item);
  });
  if (!resolvidos.length) return;
  if (!lista.parentElement) {
    resultado.querySelector("p")!.hidden = true;
    resultado.prepend(lista);
  }
  window.setTimeout(() => {
    if (!resultado.isConnected) return;
    const primeiraSaida = [...lista.children].indexOf(resolvidos[0]);
    resolvidos.forEach(item => item.remove());
    if (!lista.childElementCount) {
      lista.remove();
      resultado.querySelector("p")!.hidden = false;
    }
    limitarPares(painel);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Apenas os pares que ocuparam novas posições recebem a transição.
    for (const item of [...lista.children].slice(primeiraSaida)) {
      item.animate([{ opacity: .4, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 240, easing: "ease-out" });
    }
  }, 2800);
}

function atualizarAvaliacao(painel: HTMLElement, hexes: string[], visao: Visao, edicao: boolean) {
  const chave = hexes.join(",");
  const anterior = painel.querySelector<HTMLElement>("[data-modo]:not([inert])");
  const mudouModo = anterior && anterior.dataset.modo !== visao;
  const anteriores = edicao && anterior
    ? [...anterior.querySelectorAll<HTMLElement>(".par:not([hidden], .par--resolvido)")] : [];
  if (painel.dataset.paleta !== chave || painel.querySelector(".par--resolvido")) {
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
      const { matriz } = avaliar(hexes, modo);
      resultado.innerHTML = pares(hexes, modo, paresComAtencao(matriz));
      if (modo === visao && anteriores.length) confirmarPares(painel, resultado, anteriores, matriz);
      return resultado;
    });
    botao.setAttribute("aria-controls", resultados.map((r) => r.id).join(" "));
    painel.replaceChildren(...resultados, botao);
  }
  for (const resultado of painel.querySelectorAll<HTMLElement>("[data-modo]")) {
    resultado.inert = resultado.dataset.modo !== visao;
    resultado.classList.toggle("avaliacao--mudou", !resultado.inert && !!mudouModo);
    if (!resultado.inert && anteriores.length) {
      const antigas = new Map(anteriores.map(item => [item.dataset.par, item.textContent]));
      for (const item of resultado.querySelectorAll<HTMLElement>(".par:not(.par--resolvido)")) {
        if (antigas.get(item.dataset.par) !== item.textContent) item.classList.add("par--mudou");
      }
    }
  }
  limitarPares(painel);
}

const seletorGraficos = criarSeletor();
let visaoSelecionada: Visao = "normal";
let corBase = "";
const exportacao = criarExportacao(() => ({ corBase, visao: visaoSelecionada }));
const edicoes = new Map<string, Map<number, string>>();
const exportar = elemento("exportar");
const tituloExportar = exportar.title;
for (const nome of Object.keys(ESTRATEGIAS)) {
  const estado = el("span", "estado-paleta");
  estado.id = `estado-${nome}`;
  estado.setAttribute("role", "status");
  elemento(`resumo-${nome}`).parentElement!.querySelector("h2")!.append(estado);
}

const avaliacoesPendentes = new Map<string, number>();

function desenhar(inicial = false, apenas?: string, ajustandoCor = false) {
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
    const estado = elemento(`estado-${nome}`);
    const mensagem = edicoes.has(nome) ? "Updated" : "";
    if (estado.textContent !== mensagem) estado.textContent = mensagem;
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
    window.clearTimeout(avaliacoesPendentes.get(nome));
    const avaliarPaleta = () => {
      avaliacoesPendentes.delete(nome);
      atualizarAvaliacao(elemento(`avaliacao-${nome}`), hexes, visao, !!apenas);
    };
    // Durante o arraste, evite reordenar e animar os pares a cada passo.
    if (ajustandoCor) {
      avaliacoesPendentes.set(nome, window.setTimeout(avaliarPaleta, 300));
    } else {
      avaliarPaleta();
    }
  }
  reset.disabled = edicoes.size === 0;
  const ponto = elemento("ponto-exportacao");
  ponto.hidden = edicoes.size === 0;
  if (edicoes.size) exportar.setAttribute("aria-describedby", "estado-exportacao");
  else exportar.removeAttribute("aria-describedby");
  exportar.title = edicoes.size ? "Your color edits are ready to export" : tituloExportar;
  elemento("estado-exportacao").hidden = edicoes.size === 0;
  if (apenas && edicoes.has(apenas) && !ponto.getAnimations().length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ponto.animate([{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" });
  }
}

// O Safari mantém o painel HSB ligado ao input que o abriu. Use o mesmo
// editor mesmo quando uma amostra é recriada ou um par deixa os alertas.
const editor = document.createElement("input");
editor.type = "color";
editor.className = "acao-cor editor-cor";
editor.tabIndex = -1;
editor.setAttribute("aria-hidden", "true");
document.body.append(editor);

const seletor = entrada("cor-seletor");
const campo = entrada("cor-hex");

function destinoAmostra(alvo: HTMLInputElement) {
  const grade = alvo.closest(".painel-paleta")!.querySelector(".amostras")!;
  const indice = Number(alvo.dataset.indice);
  const atual = grade.querySelector<HTMLInputElement>(`input[data-indice="${indice}"]`);
  return { nome: grade.id.slice("grade-".length), indice, atual };
}

document.addEventListener("click", (evento) => {
  const alvo = evento.target;
  if (!(alvo instanceof HTMLInputElement) || alvo === editor) return;
  if (alvo === seletor) {
    editor.value = seletor.value;
    editor.oninput = () => {
      seletor.value = editor.value;
      atualizarCorInicial();
    };
  } else if (alvo.matches(".acao-cor")) {
    const { nome, indice, atual } = destinoAmostra(alvo);
    // O ΔE pode ainda exibir a paleta anterior durante o ajuste da cor inicial.
    if (!atual) {
      evento.preventDefault();
      return;
    }
    editor.value = atual.value;
    editor.oninput = () => editarAmostra(nome, indice, editor.value);
  } else {
    return;
  }
  evento.preventDefault();
  // Ancore a grade simplificada do Safari sobre a cor clicada.
  const { left, top, width, height } = alvo.getBoundingClientRect();
  Object.assign(editor.style, {
    left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
  });
  // Sem recalcular o layout aqui, o Safari abre a grade na posição anterior.
  editor.getBoundingClientRect();
  editor.click();
});

function editarAmostra(nome: string, indice: number, valor: string) {
  const alteracoes = edicoes.get(nome) ?? new Map<number, string>();
  alteracoes.set(indice, valor.toUpperCase());
  edicoes.set(nome, alteracoes);
  desenhar(false, nome, true);
}

// Preserve edições diretas por tecnologias assistivas, sem evento de clique.
document.addEventListener("change", (evento) => {
  const alvo = evento.target;
  if (!(alvo instanceof HTMLInputElement) || alvo === editor || !alvo.matches(".acao-cor")) return;
  const { nome, indice, atual } = destinoAmostra(alvo);
  if (atual) editarAmostra(nome, indice, alvo.value);
});

const tema = elemento("tema");
tema.addEventListener("click", () => {
  tema.setAttribute("aria-checked", String(tema.getAttribute("aria-checked") !== "true"));
});

const reset = document.querySelector<HTMLButtonElement>("#reset-paletas")!;
reset.addEventListener("click", () => {
  edicoes.clear();
  campo.value = seletor.value.toUpperCase();
  desenhar();
});

function atualizarCorInicial() {
  campo.value = seletor.value.toUpperCase();
  desenhar(false, undefined, true);
}
seletor.addEventListener("input", atualizarCorInicial);

campo.addEventListener("input", () => {
  let v = campo.value.trim();
  if (!v.startsWith("#")) v = "#" + v;
  if (/^#[0-9a-fA-F]{6}$/.test(v)) {
    seletor.value = v.toLowerCase();
    desenhar();
  }
});

const seletorCompacto = document.querySelector<HTMLSelectElement>(".visao-compacta")!;
const seletoresVisao = document.querySelectorAll<HTMLInputElement>("input[data-visao]");
for (const seletor of [...seletoresVisao, seletorCompacto]) {
  seletor.addEventListener("change", () => {
    const valor = seletor.value;
    if (valor !== "normal" && valor !== "protanopia" && valor !== "deuteranopia" && valor !== "tritanopia") return;
    visaoSelecionada = valor;
    seletorCompacto.value = valor;
    seletoresVisao.forEach((outro) => { outro.checked = outro.value === valor; });
    desenhar();
  });
}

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
