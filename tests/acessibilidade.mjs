import { writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
import { PNG } from "pngjs";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const pasta = "test-results";
const resultados = [];
const navegador = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });

function luminancia(rgb) {
  const [r, g, b] = rgb.map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Mede texto e ícones sobre o fundo real, inclusive grade, transparência e blur.
// Duas máscaras isolam os pixels dos glifos, sem medir a antisserrilha como cor.
async function contraste(page, seletor, icones = false) {
  const alvos = await page.locator(seletor).evaluateAll(els => els.flatMap(el => {
    const estilo = getComputedStyle(el);
    if (estilo.clipPath !== "none" || parseFloat(estilo.fontSize) === 0) return [];
    const icone = el.matches(".olho, .icone-info, .tema svg, .icone-paleta");
    const cor = estilo.color.match(/[\d.]+/g).map(Number);
    const r = el.getBoundingClientRect();
    if (!el.closest(".cor-inicial") && r.top < document.querySelector(".cor-inicial").getBoundingClientRect().bottom) return [];
    if (!r.width || !r.height || r.top < 0 || r.bottom > innerHeight) return [];
    const tamanho = parseFloat(estilo.fontSize);
    const limite = icone || tamanho >= 24 || (Number(estilo.fontWeight) >= 700 && tamanho >= 14 * 96 / 72) ? 3 : 4.5;
    const controle = el.closest("button, label");
    const texto = icone ? controle.innerText.trim() || controle.getAttribute("aria-label") : el.innerText.trim();
    return [{ texto, icone, limite, cor, x: r.left, y: r.top, fimX: r.right, fimY: r.bottom }];
  }));
  async function captura(cor) {
    const content = icones
      ? `:is(${seletor}) { color: ${cor} !important; }`
      : `${seletor} { -webkit-text-fill-color: ${cor} !important; }`;
    const css = await page.addStyleTag({ content });
    const png = PNG.sync.read(await page.screenshot({ animations: "disabled" }));
    await css.evaluate(el => el.remove());
    return png;
  }
  const fundo = await captura("transparent");
  const preto = await captura("black");
  const branco = await captura("white");
  return alvos.map(({ texto, icone, limite, cor, x, y, fimX, fimY }) => {
    let minimo = Infinity;
    for (let j = Math.floor(y); j < fimY; j++) {
      for (let i = Math.floor(x); i < fimX; i++) {
        const k = 4 * (j * fundo.width + i);
        if (branco.data[k] - preto.data[k] < 64) continue;
        const rgb = Array.from(fundo.data.subarray(k, k + 3));
        const alpha = cor[3] ?? 1;
        const a = luminancia(rgb.map((c, canal) => c + alpha * (cor[canal] - c)));
        const b = luminancia(rgb);
        minimo = Math.min(minimo, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
      }
    }
    if (!Number.isFinite(minimo)) throw new Error(`Sem amostra de contraste para ${texto}`);
    return { texto, icone, limite, razao: +minimo.toFixed(3), passou: minimo >= limite };
  });
}

async function verificar(largura, escuro) {
  const page = await navegador.newPage({ viewport: { width: largura, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  // Usa somente os arquivos do build local, sem depender de servidor ou rede.
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://localhost" || !/^\/[\w.-]*$/.test(url.pathname)) return route.abort();
    return route.fulfill({ path: "dist/" + (url.pathname.slice(1) || "index.html") });
  });
  await page.goto("http://localhost/");
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: axe });
  const tema = escuro ? "escuro" : "claro";
  if (escuro) await page.locator("#tema").press("Space");
  await page.locator(`#tema[aria-checked="${escuro}"]`).waitFor();
  async function analisar(tela, contexto = "html", amostras = []) {
    const dados = await page.evaluate(async alvo => {
      const { violations, incomplete, passes } = await window.axe.run(document.querySelector(alvo), {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      const resumo = regras => regras.map(({ id, help, helpUrl, impact, nodes }) => ({
        id, help, helpUrl, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      }));
      return { aprovadas: passes.length, falhas: resumo(violations), revisar: resumo(incomplete) };
    }, contexto);
    const baixo = amostras.filter(a => !a.passou);
    console.log(largura, tema, tela, "axe:", dados.falhas.map(f => f.id + "(" + f.nodes.length + ")").join(", ") || "OK",
      "revisar:", dados.revisar.map(r => r.id).join(", ") || "—", "contraste baixo:", baixo.length);
    resultados.push({ largura, tema, tela, ...dados, amostras });
  }
  const topo = ".cabecalho h1, .cabecalho__categoria, #rotulo-cor, label[for=cor-hex], #exportar span";
  const textos = await contraste(page, topo + ", .descricao, .comparacao .opcao span, .nota-delta, .amostra__hex");
  const iconesTopo = escuro ? ".icone-sol, .icone-paleta" : ".icone-luna, .icone-paleta";
  const icones = await contraste(page, iconesTopo + ", .icone-info, .olho", true);
  await analisar("Paletas", "html", [...textos, ...icones]);
  await page.locator("#grade-monocromatica .amostra").first().evaluate(el => el.scrollIntoView({ block: "start" }));
  await analisar("Rolagem", ".cor-inicial", [
    ...await contraste(page, topo),
    ...await contraste(page, iconesTopo + ", .cor-inicial .icone-info", true),
  ]);
  await page.locator("#grade-monocromatica .distancia").last().evaluate(el => el.scrollIntoView({ block: "center" }));
  const regua = await contraste(page, "#grade-monocromatica .distancia, #grade-monocromatica .regua, #grade-monocromatica + .nota-delta");
  if (!regua.some(a => a.texto.startsWith("ΔE "))) throw new Error("Régua fora da janela");
  await analisar("Régua", "#grade-monocromatica", regua);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('[popovertarget="resumo-monocromatica"]').press("Enter");
  await analisar("Informações", "#resumo-monocromatica");
  await page.keyboard.press("Escape");
  if (largura < 890) await page.locator(".visao-compacta").first().selectOption("protanopia");
  else await page.locator('[data-visao][value="protanopia"]').first().check();
  for (const [gatilho, modal] of [["#exportar", "#exportacao"], [".graficos button", "#seletor-graficos"]]) {
    const botao = page.locator(gatilho).first();
    await botao.press("Enter");
    await page.locator(modal + "[open]").waitFor();
    await analisar(modal, modal);
    if (modal === "#seletor-graficos" && largura < 701) {
      await page.locator("#galeria-graficos button").first().press("Enter");
      await analisar("Detalhes", modal);
    }
    await page.keyboard.press("Escape");
    await page.locator(modal).waitFor({ state: "hidden" });
    if (!await botao.evaluate(el => el === document.activeElement)) throw new Error("Foco perdido ao fechar " + modal);
  }
  await page.close();
}

try {
  for (const largura of [1440, 390]) {
    for (const escuro of [false, true]) await verificar(largura, escuro);
  }
  await mkdir(pasta, { recursive: true });
  await writeFile(pasta + "/acessibilidade.json", JSON.stringify(resultados, null, 2) + "\n");
  console.log("Relatório: " + pasta + "/acessibilidade.json");
  if (resultados.some(r => r.falhas.length || r.amostras.some(a => !a.passou))) process.exitCode = 1;
} finally {
  await navegador.close();
}
