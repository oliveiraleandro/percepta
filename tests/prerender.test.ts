import { expect, test } from "bun:test";
import { prerender } from "../paletas/prerender";
import { amostras, comparar, pares } from "../paletas/render";
import { monocromatica, semRepetidas } from "../paletas/geracao";
import { hexParaHsl, simular } from "../paletas/cor";

const pagina = await Bun.file(new URL("../paletas/index.html", import.meta.url)).text();

test("a coluna e o par editam o mesmo HEX de origem mesmo sob protanopia", () => {
  const lista = semRepetidas(monocromatica(hexParaHsl("#263DED")).cores);
  const hexes = lista.map(c => c.hex);
  const simuladas = hexes.map(hex => simular(hex, "protanopia"));
  const problemas = comparar(hexes, "protanopia");
  const i = problemas[0].i;
  expect(simuladas[i]).not.toBe(hexes[i]);
  for (const html of [amostras(lista, simuladas), pares(hexes, "protanopia", problemas)]) {
    expect(html).toContain(`style="background:${simuladas[i]}"><input class="acao-cor" type="color" data-indice="${i}" value="${hexes[i]}"`);
  }
});

test("o HTML inicial inclui as três paletas, gráficos e comparações antes do JavaScript", () => {
  const html = prerender(pagina);
  expect(html.match(/class="amostra"/g)).toHaveLength(36);
  expect(html.match(/class="coluna-cores"/g)).toHaveLength(18);
  expect(html.match(/role="img"/g)).toHaveLength(12);
  expect(html.match(/class="avaliacao inicial"/g)).toHaveLength(3);
  expect(html.match(/data-original[^>]*style="background:#263DED"/gi)).toHaveLength(3);
  const listas = [...html.matchAll(/<ul class="pares">(.*?)<\/ul>/gs)];
  expect(listas).toHaveLength(3);
  for (const [, lista] of listas) {
    expect(lista.match(/<li /g)).toHaveLength(8);
    const valores = [...lista.matchAll(/ΔE ([\d.]+)/g)].map(m => Number(m[1]));
    expect(valores.length).toBeGreaterThan(0);
    expect(valores).toEqual([...valores].sort((a, b) => a - b));
  }
});

test("a pré-renderização acompanha a cor inicial definida no seletor", () => {
  const html = prerender(pagina.replace(/#263ded/gi, "#808080"));
  expect(html.match(/data-original[^>]*style="background:#808080"/g)).toHaveLength(3);
  expect(html.match(/class="coluna-cores"/g)).toHaveLength(8);
  expect(html.match(/class="amostra"/g)).toHaveLength(14);
  expect(html).toContain("Only one color: no pairs to compare.");
  expect(html).toContain('class="amostra__hex">#808080');
});

test("a página, o cartão social e o aplicativo descrevem o mesmo endereço público", () => {
  const html = prerender(pagina);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  expect(canonical).toBe("https://oliveiraleandro.github.io/percepta/");
  const dados = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  expect(dados["@type"]).toBe("WebApplication");
  expect(dados.url).toBe(canonical);
  expect(dados.image).toBe(new URL("percepta.png", dados.url).href);
  expect(html).toContain(`<meta property="og:url" content="${canonical}">`);
  expect(html).toContain(`<meta property="og:image" content="${dados.image}">`);
  expect(html).toContain(`<meta name="twitter:image" content="${dados.image}">`);
  expect(html).toContain(`<meta name="description" content="${dados.description}">`);
  expect(html.match(/<main>[\s\S]*?<\/main>/)?.[0].match(/<section /g)).toHaveLength(3);
});

test("a marca inicial usa dois planos e acompanha a cor do seletor", () => {
  for (const cor of ["#263DED", "#000000", "#FFFFFF"]) {
    const html = prerender(pagina.replace(/#263ded/gi, cor));
    const simbolo = html.match(/id="marca"[^>]*>(.*?)<\/span>/s)?.[1] ?? "";
    expect(simbolo.match(/<path /g)).toHaveLength(2);
    expect(simbolo).toContain(`fill="${cor}"`);
    expect(simbolo).not.toContain("NaN");
  }
});

test("os títulos e os textos iniciais dos informativos aparecem na página", () => {
  const html = prerender(pagina);
  for (const [id, titulo, inicio] of [
    ["monocromatica", "Monochromatic", "Monochromatic"],
    ["complementar", "Complementary Range", "Complementary"],
    ["sequencial", "Color Wheel", "Sequence of colors that goes around the color wheel. Each step"],
  ]) {
    expect(html).toContain(`popovertarget="resumo-${id}"><span>${titulo}</span>`);
    expect(html).toContain(`id="resumo-${id}">${inicio}`);
  }
});
