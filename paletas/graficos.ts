// Todos os gráficos usam a mesma escala de 200 unidades.
const RAIO = 5;
const contorno = { "stroke-width": 2 * RAIO, "stroke-linejoin": "round" };

// Perfil superior das áreas, baseado em Group 5.svg.
const perfil = "M5 0 L49 -9 Q54 -10 59 -9 L95 -1 Q99 0 103 -1 L149 -9 Q155 -10 161 -7 L175 -1 Q177 0 180 0 H195";

function svg(tag: string, atributos: Record<string, string | number>) {
  const props = Object.entries(atributos).map(([nome, valor]) => `${nome}="${valor}"`).join(" ");
  return `<${tag} ${props}/>`;
}

function quadro(nome: string, formas: string[], viewBox = "0 0 200 200") {
  return `<svg viewBox="${viewBox}" role="img" aria-label="${nome}">${formas.join("")}</svg>`;
}

// Coordenadas locais, com o centro da rosquinha na origem.
function fatia(inicio: number, fim: number) {
  const ponto = (raio: number, graus: number) => {
    const angulo = graus * Math.PI / 180;
    return `${raio * Math.cos(angulo)} ${raio * Math.sin(angulo)}`;
  };
  // Recua o contorno em um raio para que o traço arredonde os quatro cantos.
  const externo = 100 - RAIO;
  const interno = 47 + RAIO;
  const recuo = (r: number) => Math.asin(RAIO / r) * 180 / Math.PI;
  return `M ${ponto(externo, inicio + recuo(externo))}
    A ${externo} ${externo} 0 0 1 ${ponto(externo, fim - recuo(externo))}
    L ${ponto(interno, fim - recuo(interno))}
    A ${interno} ${interno} 0 0 0 ${ponto(interno, inicio + recuo(interno))} Z`;
}

const intensidades = [
  [1, 2, 3, 2, 1, 0, 1, 2, 3],
  [2, 4, 6, 5, 3, 2, 2, 4, 5],
  [3, 6, 9, 8, 5, 3, 4, 6, 7],
  [4, 8, 11, 10, 7, 5, 6, 8, 6],
  [3, 6, 9, 8, 6, 7, 9, 7, 4],
  [2, 4, 6, 5, 7, 9, 11, 8, 5],
  [1, 2, 4, 5, 6, 8, 10, 7, 3],
  [0, 1, 2, 3, 5, 6, 7, 5, 2],
  [1, 0, 1, 2, 3, 4, 4, 2, 1],
];

export function graficos(cores: string[]) {
  const areas: string[] = [];
  const anel: string[] = [];
  const barras: string[] = [];
  const mapa: string[] = [];

  // Mantém a composição estável mesmo quando a paleta perde cores repetidas.
  const cor = (i: number) => cores[i % cores.length];
  // As áreas compartilham a base e são sobrepostas de cima para baixo.
  const espessuras = [14, 7, 13, 29, 8, 18, 6, 22, 11, 27, 7, 18];
  let topo = 195;
  for (const [i, espessura] of espessuras.entries()) {
    topo -= espessura;
    areas.unshift(svg("path", {
      ...contorno, d: `${perfil} V${195 - topo} H5 Z`, transform: `translate(0 ${topo})`,
      fill: cor(i), stroke: cor(i),
    }));
  }

  const angulos = [67, 14, 22, 39, 15, 17, 58, 26, 14, 48, 15, 25];
  let inicio = -90;
  for (let i = 0; i < 12; i++) {
    const fim = inicio + angulos[i];
    anel.push(svg("path", { ...contorno, d: fatia(inicio + 1, fim - 1), fill: cor(i), stroke: cor(i) }));
    inicio = fim;

    const altura = 180 * Math.exp(-0.5 * ((i - 5.5) / 2.3) ** 2);
    barras.push(svg("rect", {
      x: 2 + i * 16.5, y: 190 - altura, width: 14.5, height: altura, rx: RAIO, fill: cor(i),
    }));
  }

  intensidades.forEach((linha, y) => {
    linha.forEach((valor, x) => {
      const indice = Math.round(valor / 11 * (cores.length - 1));
      mapa.push(svg("rect", {
        x: x * 22, y: y * 22, width: 20, height: 20, rx: RAIO, fill: cores[indice],
      }));
    });
  });
  return [
    quadro("Donut chart", anel, "-100 -100 200 200"),
    quadro("Histogram", barras),
    quadro("Heatmap", mapa, "-2 -2 200 200"),
    quadro("Stacked areas", areas),
  ].join("");
}
