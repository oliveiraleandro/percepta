import { expect, test } from "bun:test";
import { prerender } from "../paletas/prerender";
import { amostras } from "../paletas/render";
import { monocromatica, semRepetidas } from "../paletas/geracao";
import { hexParaHsl, simular, avaliar } from "../paletas/cor";

const pagina = await Bun.file(new URL("../paletas/index.html", import.meta.url)).text();

test("a coluna edita o mesmo HEX de origem mesmo sob protanopia", () => {
  const lista = semRepetidas(monocromatica(hexParaHsl("#263DED")).cores);
  const hexes = lista.map(c => c.hex);
  const simuladas = hexes.map(hex => simular(hex, "protanopia"));
  const html = amostras(lista, simuladas);
  const { matriz } = avaliar(hexes, "protanopia");
  for (const [i, hex] of hexes.entries()) {
    expect(html).toContain(`style="background:${simuladas[i]}"`);
    expect(html).toContain(`data-indice="${i}" value="${hex}"`);
  }
  const medidas = [...html.matchAll(/ΔE ([0-9.]+)/g)].map(m => m[1]);
  const niveis = [...html.matchAll(/data-nivel="(.*?)"/g)].map(m => m[1]);
  expect(niveis).toEqual(matriz.slice(1).map((linha, i) =>
    linha[i] < 5 ? "critico" : linha[i] < 10 ? "atencao" : "ok"
  ));
  expect(medidas).toEqual(matriz.slice(1).map((linha, i) => linha[i].toFixed(1)));
});

test("o HTML inicial inclui as cinco paletas, gráficos e comparações antes do JavaScript", () => {
  const html = prerender(pagina);
  const descricoes = [...html.matchAll(/<p class="descricao">([^<]+)<\/p>/g)];
  expect(descricoes).toHaveLength(5);
  for (const [, texto] of descricoes) expect(texto.trim().split(/\s+/).length).toBeLessThanOrEqual(10);
  expect(html.match(/class="amostra"/g)).toHaveLength(60);
  expect(html.match(/class="coluna-cores"/g)).toHaveLength(60);
  expect(html.match(/role="img"/g)).toHaveLength(20);
  expect(html.match(/class="visao-compacta"/g)).toHaveLength(5);
  for (const nome of ["monocromatica", "complementar", "sequencial", "triadica", "adaptativa"]) {
    expect(html.match(new RegExp(`name="visao-${nome}"`, "g"))).toHaveLength(4);
  }
  expect(html).not.toContain("alternar-pares");
  expect(html.match(/data-original[^>]*style="background:#263DED"/gi)).toHaveLength(5);
  const pares = [...html.matchAll(/data-par="(.*?)"/g)].map(m => m[1]);
  const vizinhos = Array.from({length: 11}, (_, i) => `${i+1}-${i+2}`);
  expect(pares).toEqual(Array(5).fill(vizinhos).flat());
});

test("a pré-renderização acompanha a cor inicial definida no seletor", () => {
  const html = prerender(pagina.replace(/#263ded/gi, "#808080"));
  expect(html.match(/data-original[^>]*style="background:#808080"/g)).toHaveLength(5);
  expect(html.match(/class="coluna-cores"/g)).toHaveLength(30);
  expect(html.match(/class="amostra"/g)).toHaveLength(30);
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
  expect(html.match(/<main>[\s\S]*?<\/main>/)?.[0].match(/<section /g)).toHaveLength(5);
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
    ["complementar", "Complementary", "Complementary"],
    ["triadica", "Triadic", "Triadic"],
    ["adaptativa", "Adaptive", "Adaptive"],
    ["sequencial", "Color Wheel", "Sequence of colors that goes around the color wheel. Each step"],
  ]) {
    expect(html).toContain(`popovertarget="resumo-${id}"><span>${titulo}</span>`);
    expect(html).toContain(`id="resumo-${id}">${inicio}`);
  }
});
