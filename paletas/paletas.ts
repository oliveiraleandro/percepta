import { criarExportacao } from "./modal-exportacao";
import { recomendacoes } from "./graficos";
import { criarSeletor } from "./seletor-graficos";
import { hexParaHsl, simular, type Visao } from "./cor";
import { amostras, marca, seletorVisao } from "./render";
import { ESTRATEGIAS, semRepetidas, type Paleta } from "./geracao";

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

const seletorGraficos = criarSeletor();
let visaoSelecionada: Visao = "normal";
let corBase = "";
const exportacao = criarExportacao(() => ({ corBase, visao: visaoSelecionada }));
const edicoes = new Map<string, Map<number, string>>();
const exportar = elemento("exportar");
const tituloExportar = exportar.title;
for (const nome of Object.keys(ESTRATEGIAS)) {
  const comparacao = elemento(`visao-${nome}`);
  if (!comparacao.childElementCount) comparacao.innerHTML = seletorVisao(nome);
  const estado = el("span", "estado-paleta");
  estado.id = `estado-${nome}`;
  estado.setAttribute("role", "status");
  elemento(`resumo-${nome}`).parentElement!.querySelector(".descricao")!.append(estado);
}

const geradas = new Map<string, Paleta>();

function desenhar(inicial = false, apenas?: string) {
  const hex = entrada("cor-seletor").value;
  const visao = visaoSelecionada;
  const cor = hexParaHsl(hex);
  if (hex !== corBase) {
    edicoes.clear();
    geradas.clear();
    corBase = hex;
  }

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    if (apenas && nome !== apenas) continue;
    if (!geradas.has(nome)) geradas.set(nome, gerar(cor));
    const { cores, resumo } = geradas.get(nome)!;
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
    const atualizar = !inicial || !grade.childElementCount ||
      hex !== entrada("cor-seletor").defaultValue;
    const { ids } = recomendacoes(nome);
    seletorGraficos.registrar(elemento(`graficos-${nome}`), exibidas, ids, atualizar);
    if (atualizar) {
      grade.innerHTML = amostras(lista, exibidas);
    }
  }
  const editada = edicoes.size > 0;
  reset.disabled = !editada;
  const ponto = elemento("ponto-exportacao");
  ponto.hidden = !editada;
  if (editada) exportar.setAttribute("aria-describedby", "estado-exportacao");
  else exportar.removeAttribute("aria-describedby");
  exportar.title = editada ? "Your color edits are ready to export" : tituloExportar;
  elemento("estado-exportacao").hidden = !editada;
  if (apenas && edicoes.has(apenas) && !ponto.getAnimations().length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ponto.animate([{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" });
  }
}

// O Safari mantém o painel HSB ligado ao input que o abriu. Use o mesmo
// editor mesmo quando uma amostra é recriada.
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
  desenhar(false, nome);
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
  const escuro = tema.getAttribute("aria-checked") !== "true";
  tema.setAttribute("aria-checked", String(escuro));
  tema.title = escuro ? "Switch to light mode" : "Switch to dark mode";
});

const reset = document.querySelector<HTMLButtonElement>("#reset-paletas")!;
reset.addEventListener("click", () => {
  edicoes.clear();
  campo.value = seletor.value.toUpperCase();
  desenhar();
});

function atualizarCorInicial() {
  campo.value = seletor.value.toUpperCase();
  desenhar();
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

const compactos = document.querySelectorAll<HTMLSelectElement>(".visao-compacta");
const seletoresVisao = document.querySelectorAll<HTMLInputElement>("input[data-visao]");
for (const seletor of [...seletoresVisao, ...compactos]) {
  seletor.addEventListener("change", () => {
    const valor = seletor.value;
    if (valor !== "normal" && valor !== "protanopia" && valor !== "deuteranopia" && valor !== "tritanopia") return;
    visaoSelecionada = valor;
    compactos.forEach((outro) => { outro.value = valor; });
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
