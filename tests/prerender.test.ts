import { expect, test } from "bun:test";
import { prerender } from "../paletas/prerender";

const pagina = await Bun.file(new URL("../paletas/index.html", import.meta.url)).text();

test("o HTML inicial inclui as três paletas, gráficos e comparações antes do JavaScript", () => {
  const html = prerender(pagina);
  expect(html.match(/class="amostra"/g)).toHaveLength(36);
  expect(html.match(/role="img"/g)).toHaveLength(12);
  expect(html.match(/class="avaliacao inicial"/g)).toHaveLength(3);
  expect(html.match(/class="etiqueta etiqueta--original"/g)).toHaveLength(3);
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
