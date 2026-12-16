import { hexParaHsl } from "./cor";
import { ESTRATEGIAS, semRepetidas } from "./geracao";
import { graficos, recomendacoes } from "./graficos";
import { amostras, marca, seletorVisao } from "./render";

export function prerender(html: string) {
  const inicial = html.match(/id="cor-seletor"[^>]*value="(#[a-f0-9]{6})"/i)?.[1];
  if (!inicial) throw new Error("Missing initial color");
  const cor = hexParaHsl(inicial);
  const pagina = new HTMLRewriter();
  function preencher(id: string, conteudo: string) {
    pagina.on("#" + id, { element(e) { e.setInnerContent(conteudo, { html: true }); } });
  }

  for (const [nome, gerar] of Object.entries(ESTRATEGIAS)) {
    const { cores, resumo } = gerar(cor);
    const lista = semRepetidas(cores);
    const hexes = lista.map(c => c.hex);
    if (nome === "monocromatica") preencher("marca", marca(lista, "normal"));
    preencher(`visao-${nome}`, seletorVisao(nome));
    preencher(`resumo-${nome}`, Bun.escapeHTML(resumo));
    preencher(`grade-${nome}`, amostras(lista, hexes));
    const { ids } = recomendacoes(nome);
    preencher(`graficos-${nome}`, graficos(hexes, ids));
  }
  return pagina.transform(html);
}

if (import.meta.main) {
  const arquivo = Bun.file("dist/index.html");
  const html = prerender(await arquivo.text());
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) throw new Error("Missing canonical URL");
  await Bun.write(arquivo, html);
  for (const fonte of ["bricolage-grotesque", "ibm-plex-mono"]) {
    await Bun.write(`dist/${fonte}-OFL.txt`, Bun.file(`paletas/fontes/${fonte}-OFL.txt`));
  }
  await Bun.write("dist/licencas/fflate.txt", Bun.file("node_modules/fflate/LICENSE"));
  await Bun.write("dist/percepta.png", Bun.file("paletas/percepta.png"));
  for (const nome of new Bun.Glob("*.txt").scanSync("graficos/licencas")) {
    await Bun.write(`dist/licencas/${nome}`, Bun.file(`graficos/licencas/${nome}`));
  }
  await Bun.write("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${Bun.escapeHTML(canonical)}</loc></url>
</urlset>
`);
}
