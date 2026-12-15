import { VISOES, type Visao } from "./cor";
import { arquivo, extensao, formatos, nomeArquivo, preparar, type Cores, type Dados } from "./exportacao";

export function criarExportacao(contexto: () => { corBase: string; visao: Visao }) {
  const estado = new Map<string, Cores>();
  const modal = document.querySelector<HTMLDialogElement>("#exportacao")!;
  const previa = modal.querySelector("#previa-paletas")!;
  const simulacao = modal.querySelector<HTMLInputElement>("#usar-simulacao")!;
  const erro = modal.querySelector("#erro-exportacao")!;
  const lista = modal.querySelector("#formatos")!;
  let dados: Dados;

  function atualizar() {
    dados = preparar(estado, simulacao.checked ? contexto().visao : "normal");
    previa.innerHTML = dados.palettes.map(({ name, colors }) => {
      const amostras = colors.map(hex =>
        `<span style="background:${hex}" role="img" aria-label="${hex}" title="${hex}"></span>`);
      return `<figure><figcaption>${name}</figcaption><div>${amostras.join("")}</div></figure>`;
    }).join("");
    erro.textContent = "";
  }

  document.querySelector("#exportar")!.addEventListener("click", () => {
    const { visao } = contexto();
    simulacao.checked = visao !== "normal";
    modal.querySelector<HTMLElement>("#opcao-simulacao")!.hidden = !simulacao.checked;
    modal.querySelector("#visao-exportacao")!.textContent =
      `${VISOES[visao].nome}. Uncheck to use the HEX labels.`;
    atualizar();
    modal.showModal();
    modal.scrollTop = 0;
  });
  simulacao.addEventListener("change", atualizar);
  modal.querySelector("#fechar-exportacao")!.addEventListener("click", () => modal.close());
  modal.addEventListener("click", evento => {
    if (evento.target === modal) modal.close();
  });

  for (const formato of Object.keys(formatos) as (keyof typeof formatos)[]) {
    const nome = formatos[formato];
    const botao = document.createElement("button");
    botao.type = "button";
    const tipo = extensao(formato);
    const dica = formato === "zip" ? "3 themes · Unzip and import one JSON"
      : formato === "tableau" ? "3 palettes · Paste Swatches or TPS template" : "";
    botao.setAttribute("aria-label", `Download ${nome}${formato === "zip" ? " themes" : ""}${tipo === "zip" ? " (ZIP)" : ""}`);
    botao.innerHTML = `<span>${nome}${dica ? `<small>${dica}</small>` : ""}</span>
      <code>.${tipo}</code>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#icone-download"/></svg>`;
    botao.addEventListener("click", async () => {
      erro.textContent = "";
      botao.disabled = true;
      try {
        const link = document.createElement("a");
        const { corBase } = contexto();
        link.download = nomeArquivo(formato, corBase);
        link.href = URL.createObjectURL(await arquivo(formato, dados, corBase));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      } catch {
        erro.textContent = `Could not create the ${nome} file. Please try again.`;
      } finally {
        botao.disabled = false;
      }
    });
    lista.append(botao);
  }
  return estado;
}
