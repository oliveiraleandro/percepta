import { catalogo, grafico, graficos } from "./graficos";

import { exemplos } from "./exemplos";

export const perguntas: Record<string, string> = {
  "Change over time": "How has the temperature changed this week?",
  Comparison: "Which products sold the most?",
  Composition: "What share of my budget goes to rent, food and travel?",
  Distribution: "How common are short and long commutes?",
  Flow: "Where does the money come from and where does it go?",
  Geography: "Which regions get the most rain?",
  Indicator: "How close am I to my savings goal?",
  Relationship: "Do people who sleep longer feel more rested?",
};

export function filtrar(categoria: string, variaveis: string) {
  return catalogo.filter(tipo =>
    (!categoria || tipo.categoriaEn === categoria) &&
    (!variaveis || tipo.quantidadeVariaveis === Number(variaveis))
  );
}

export function criarSeletor() {
  const dica = document.querySelector<HTMLElement>("#dica-graficos")!;
  const chave = "percepta.chartTipSeen";
  try {
    if (!localStorage.getItem(chave)) {
      dica.hidden = false;
      localStorage.setItem(chave, "1");
    }
  } catch {
    // O navegador pode bloquear o armazenamento local.
    dica.hidden = false;
  }
  dica.querySelector("button")!.addEventListener("click", () => {
    dica.hidden = true;
    document.querySelector<HTMLButtonElement>("#graficos-monocromatica button")?.focus({ preventScroll: true });
  });

  const dialogo = document.querySelector<HTMLDialogElement>("#seletor-graficos")!;
  const categoria = dialogo.querySelector<HTMLElement>("#categoria-graficos")!;
  const escopo = dialogo.querySelector<HTMLElement>("#escopo-grafico")!;
  const introducao = escopo.textContent;
  const previa = dialogo.querySelector<HTMLElement>(".previa-graficos")!;
  const exemplo = dialogo.querySelector<HTMLImageElement>("#exemplo-grafico")!;
  const detalhe = dialogo.querySelector<SVGSVGElement>("#detalhe-grafico")!;
  const fonte = dialogo.querySelector<HTMLAnchorElement>("#fonte-grafico")!;
  const licenca = dialogo.querySelector<HTMLAnchorElement>("#licenca-grafico")!;
  const voltar = dialogo.querySelector<HTMLButtonElement>("#voltar-graficos")!;
  const variaveis = dialogo.querySelector<HTMLSelectElement>("#variaveis-graficos")!;
  const galeria = dialogo.querySelector<HTMLElement>("#galeria-graficos")!;
  const aplicar = dialogo.querySelector<HTMLButtonElement>("#aplicar-grafico")!;
  const paletas = new Map<HTMLElement, { cores: string[]; ids: string[] }>();
  let origem: HTMLElement;
  let posicao: number;
  let escolhido: string;

  const grupos = [...new Set(catalogo.map(tipo => tipo.categoriaEn))].sort();
  for (const nome of ["", ...grupos]) {
    const rotulo = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "proposito";
    radio.value = nome;
    radio.checked = !nome;
    const texto = document.createElement("span");
    texto.textContent = nome || "All purposes";
    rotulo.className = "opcao";
    rotulo.dataset.rotulo = texto.textContent;
    rotulo.append(radio, texto);
    categoria.append(rotulo);
  }

  function selecionar(id: string) {
    escolhido = id;
    for (const item of galeria.querySelectorAll("button")) {
      item.setAttribute("aria-pressed", String(item.dataset.id === id));
    }
    const tipo = catalogo.find(t => t.id === id)!;
    const { imagem } = tipo;
    const arquivo = exemplos[imagem.arquivo];
    const descricao = `${tipo.nomeEn} example`;
    const recorte = "enquadramento" in imagem && imagem.enquadramento;
    exemplo.style.display = recorte ? "none" : "block";
    detalhe.style.display = recorte ? "block" : "none";
    if (recorte) {
      const [largura, altura, ...janela] = recorte;
      detalhe.setAttribute("viewBox", janela.join(" "));
      detalhe.setAttribute("role", "img");
      detalhe.setAttribute("aria-label", descricao);
      const limites = detalhe.querySelector("rect")!;
      ["x", "y", "width", "height"].forEach((atributo, i) =>
        limites.setAttribute(atributo, String(janela[i])));
      const figura = detalhe.querySelector("image")!;
      figura.setAttribute("width", String(largura));
      figura.setAttribute("height", String(altura));
      figura.setAttribute("href", arquivo);
    } else {
      exemplo.src = arquivo;
      exemplo.alt = descricao;
    }
    fonte.href = imagem.fonte;
    fonte.textContent = imagem.origem + (recorte ? " (detail)" : "");
    licenca.href = imagem.urlLicenca;
    licenca.textContent = imagem.licenca;
    const autor = ("autorEn" in imagem && imagem.autorEn) || imagem.autor;
    previa.querySelector("#autor-grafico")!.textContent =
      "tituloArtigo" in imagem && imagem.tituloArtigo ? autor + " " + imagem.tituloArtigo : autor;
    previa.querySelector("#uso-grafico")!.textContent = tipo.usoPrincipalEn;
    previa.querySelector("#limitacao-grafico")!.textContent = tipo.limitacaoEn;
    previa.scrollTop = 0;
    dialogo.querySelector("#nome-grafico")!.textContent = tipo.nomeEn;
    aplicar.disabled = id === paletas.get(origem)!.ids[posicao];
  }

  function listar() {
    const grupo = categoria.querySelector<HTMLInputElement>("input:checked")!;
    escopo.textContent = perguntas[grupo.value] ?? introducao;
    const tipos = filtrar(grupo.value, variaveis.value);
    galeria.replaceChildren(...tipos.map(tipo => {
      const item = document.createElement("button");
      item.type = "button";
      item.dataset.id = tipo.id;
      item.setAttribute("aria-label", tipo.nomeEn);
      item.innerHTML = grafico(tipo.id, paletas.get(origem)!.cores);
      item.append(tipo.nomeEn);
      item.addEventListener("click", () => {
        selecionar(tipo.id);
        if (matchMedia("(max-width: 700px)").matches) {
          dialogo.classList.add("detalhando");
          voltar.focus();
        }
      });
      return item;
    }));
    dialogo.querySelector<HTMLElement>("#sem-graficos")!.hidden = tipos.length > 0;
    galeria.parentElement!.scrollTop = 0;
    previa.hidden = !tipos.length;
    if (!tipos.length) {
      aplicar.disabled = true;
      return;
    }
    selecionar(tipos.some(t => t.id === escolhido) ? escolhido : tipos[0].id);
  }

  voltar.addEventListener("click", () => {
    dialogo.classList.remove("detalhando");
    galeria.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  });
  categoria.addEventListener("change", listar);
  variaveis.addEventListener("change", listar);
  dialogo.querySelector("#fechar-graficos")!.addEventListener("click", () => dialogo.close());
  dialogo.querySelector("#cancelar-graficos")!.addEventListener("click", () => dialogo.close());
  aplicar.addEventListener("click", () => {
    dialogo.close();
    // Só a posição alterada passa a ser compartilhada por todas as paletas.
    for (const [grade, { cores, ids }] of paletas) {
      ids[posicao] = escolhido;
      grade.innerHTML = graficos(cores, ids);
    }
    origem.querySelectorAll("button")[posicao].focus({ preventScroll: true });
  });

  function abrir(evento: MouseEvent) {
    const botao = evento.target instanceof Element && evento.target.closest("button[data-posicao]");
    if (!(botao instanceof HTMLButtonElement)) return;
    dica.hidden = true;
    origem = botao.parentElement!;
    posicao = Number(botao.dataset.posicao);
    escolhido = paletas.get(origem)!.ids[posicao];
    dialogo.classList.remove("detalhando");
    categoria.querySelector("input")!.checked = true;
    variaveis.value = "";
    listar();
    dialogo.showModal();
    galeria.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }

  return {
    registrar(grade: HTMLElement, cores: string[], iniciais: readonly string[], atualizar: boolean) {
      const anterior = paletas.get(grade);
      if (!anterior) grade.addEventListener("click", abrir);
      const ids = anterior?.ids ?? [...iniciais];
      paletas.set(grade, { cores, ids });
      if (atualizar) grade.innerHTML = graficos(cores, ids);
    },
  };
}
