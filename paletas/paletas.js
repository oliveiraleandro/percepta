// Gerador de paletas a partir de uma cor (prova de conceito).
// Tudo é calculado em HSL: a cor informada é convertida para HSL logo na entrada
// e só volta para HEX na hora de exibir. Os cálculos de cor estão em cor.js.

const QUANTIDADE = 12;

// Faixas de ΔE (CIEDE2000) para cores de gráfico. Pontos de partida, a calibrar.
const LIMITES = { critico: 5, atencao: 10 };

// ---------- Estratégias ----------

// Monocromática: mantém H e S e varia só o L, com passo fixo de 100 / 13 (≈ 7,7%),
// para caberem 12 cores entre o preto (L 0) e o branco (L 100), sem os extremos.
// Pela posição do L original, conta quantos passos cabem abaixo dele (mais escuras,
// sem chegar ao preto); o restante das 12 vira variações mais claras.
function monocromatica(cor) {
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
    resumo: `L original ${fmt(cor.l)}%: ${claras} mais ${claras === 1 ? "clara" : "claras"} e ${escuras} mais ${escuras === 1 ? "escura" : "escuras"}, passo de ${fmt(passo)}% em L.`,
  };
}

// Complementar: mistura a cor com o complemento (H + 180) em HSL, com grau de
// mistura de 0% a 100% em passos iguais. S e L dos dois extremos são iguais,
// então a mistura percorre o matiz de H até H + 180.
function complementar(cor) {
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
    resumo: `Complemento em H ${fmt(comp.h)}°. Mistura de 0% a 100%, passo de ${fmt(100 / (QUANTIDADE - 1))}%.`,
  };
}

// Sequencial: divide a roda em partes iguais a partir do H original.
function sequencial(cor) {
  const passo = 360 / QUANTIDADE;
  const cores = [];
  for (let k = 0; k < QUANTIDADE; k++) {
    cores.push({ h: girar(cor.h + k * passo), s: cor.s, l: cor.l, original: k === 0 });
  }
  return { cores, resumo: `Passo de ${fmt(passo)}° em H, mantendo S e L.` };
}

const ESTRATEGIAS = { monocromatica, complementar, sequencial };

// Remove cores que, arredondadas para HEX, ficam iguais (ex.: cinzas na sequencial).
function semRepetidas(cores) {
  const vistas = new Set();
  return cores.filter((c) => {
    c.hex = hslParaHex(c);
    if (vistas.has(c.hex)) return false;
    vistas.add(c.hex);
    return true;
  });
}

// ---------- Tela ----------

const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString("pt-BR");
const fmtDE = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function blocoCor(classe, hex) {
  const b = el("div", classe);
  b.style.background = hex;
  return b;
}

function situacao(de) {
  if (de < LIMITES.critico) return { nome: "critico", icone: "×" };
  if (de < LIMITES.atencao) return { nome: "atencao", icone: "!" };
  return { nome: "ok", icone: "✓" };
}

function amostra(c, n, visao) {
  const item = el("div", "amostra");
  item.append(
    blocoCor("amostra__cor", simular(c.hex, visao)),
    el("p", "amostra__numero", `Cor ${n}`),
    el("p", "amostra__hex", c.hex),
    el("p", "amostra__info", `hsl(${Math.round(c.h)}, ${Math.round(c.s)}%, ${Math.round(c.l)}%)`)
  );
  if (c.mistura !== undefined) {
    item.append(el("p", "amostra__info", `mistura ${fmt(c.mistura * 100)}%`));
  }
  if (c.original) item.append(el("span", "etiqueta etiqueta--original", "original"));
  return item;
}

// Menor ΔE da paleta em cada tipo de visão.
function resumoVisoes(hexes) {
  const linha = el("div", "indicadores");
  for (const [chave, { nome }] of Object.entries(VISOES)) {
    const { menor } = avaliar(hexes, chave);
    const s = situacao(menor.de);
    const indicador = el("div", `indicador indicador--${s.nome}`);
    const icone = el("span", "indicador__icone", s.icone);
    icone.setAttribute("aria-hidden", "true");
    const texto = el("div", "indicador__texto");
    texto.append(
      el("span", "indicador__valor", `ΔE ${fmtDE(menor.de)}`),
      el("span", "indicador__rotulo", `${nome} · cores ${menor.j + 1} e ${menor.i + 1}`)
    );
    indicador.append(icone, texto);
    linha.append(indicador);
  }
  return linha;
}

// Matriz de ΔE entre todos os pares (só a metade de baixo, que é simétrica).
function matriz(hexes, visao) {
  const { matriz: m } = avaliar(hexes, visao);
  const tabela = el("table", "matriz");
  const cabeca = el("tr");
  cabeca.append(el("th", "", "Cor"));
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

function visaoAtual() {
  return document.querySelector('input[name="visao"]:checked').value;
}

function desenhar() {
  const hex = document.getElementById("cor-seletor").value;
  const visao = visaoAtual();
  const cor = hexParaHsl(hex);
  document.getElementById("cor-hsl").textContent =
    `HSL da cor: ${fmt(cor.h)}°, ${fmt(cor.s)}%, ${fmt(cor.l)}%`;

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    const { cores, resumo } = gerar(cor);
    const lista = semRepetidas(cores);
    const hexes = lista.map((c) => c.hex);
    document.getElementById(`resumo-${nome}`).textContent =
      `${resumo} ${lista.length} ${lista.length === 1 ? "cor" : "cores"}.`;
    document.getElementById(`grade-${nome}`).replaceChildren(...lista.map((c, i) => amostra(c, i + 1, visao)));
    const avaliacao = document.getElementById(`avaliacao-${nome}`);
    if (hexes.length < 2) {
      avaliacao.replaceChildren(el("p", "texto-suave", "Só uma cor: não há pares para comparar."));
    } else {
      avaliacao.replaceChildren(
        el("h3", "", "Diferença percebida entre as cores (ΔE)"),
        resumoVisoes(hexes),
        el("p", "texto-suave", `Matriz em: ${VISOES[visao].nome.toLowerCase()}.`),
        matriz(hexes, visao)
      );
    }
  }
}

const seletor = document.getElementById("cor-seletor");
const campo = document.getElementById("cor-hex");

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

document.querySelectorAll('input[name="visao"]').forEach((r) => r.addEventListener("change", desenhar));

desenhar();
