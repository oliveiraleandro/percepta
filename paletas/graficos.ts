import dados from "../graficos/catalogo.json";
import contadores from "../graficos/contadores.json";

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

export const catalogo = [...dados, ...contadores];
const tipos = new Map(catalogo.map(tipo => [tipo.id, tipo]));

const recomendados: Record<string, readonly [string, string, string, string]> = {
  monocromatica: ["area", "mapa-coropletico", "mapa-hexagonal", "mapa-de-calor"],
  complementar: ["linhas", "colunas-agrupadas", "slope", "pareto"],
  sequencial: ["rosca", "barras-empilhadas", "treemap", "bump"],
};

export function recomendacoes(nome: string) {
  const ids = recomendados[nome];
  const legenda = "Recommended charts: " + ids.map(id => tipos.get(id)!.nomeEn).join(", ");
  return { ids, legenda };
}

export function graficos(cores: string[], ids: readonly string[]) {
  return ids.map((id, i) => {
    const nome = tipos.get(id)!.nomeEn;
    return `<button type="button" data-posicao="${i}" aria-haspopup="dialog" aria-label="Change chart ${i + 1}: ${nome}" title="Change chart">${grafico(id, cores)}</button>`;
  }).join("");
}

function polar(raio: number, graus: number) {
  const a = graus * Math.PI / 180;
  return `${(100 + raio * Math.cos(a)).toFixed(2)} ${(100 + raio * Math.sin(a)).toFixed(2)}`;
}

// Suaviza apenas as mudanças de direção entre trechos retos.
function perfilSuave(valores: number[], suavizacao = 0.25) {
  const passo = 188 / (valores.length - 1);
  let d = `M6 ${valores[0]}`;
  for (let j = 1; j < valores.length - 1; j++) {
    const x = 6 + passo * j;
    const y = valores[j];
    const entrada = y + (valores[j - 1] - y) * suavizacao;
    const saida = y + (valores[j + 1] - y) * suavizacao;
    d += ` L${x - passo * suavizacao} ${entrada} Q${x} ${y} ${x + passo * suavizacao} ${saida}`;
  }
  return `${d} L194 ${valores.at(-1)}`;
}

type Vertice = [number, number];

// O coroplético e o cartograma compartilham o mesmo território.
const regioes: Vertice[][] = [
  [[10, 53], [49, 18], [76, 30], [71, 80], [41, 91]],
  [[81, 31], [120, 10], [144, 41], [118, 68], [76, 79]],
  [[149, 43], [189, 58], [170, 103], [132, 92], [122, 71]],
  [[42, 96], [73, 85], [96, 116], [76, 149], [53, 126]],
  [[79, 85], [117, 73], [128, 96], [101, 113]],
  [[104, 118], [132, 98], [167, 109], [138, 148], [115, 143]],
  [[80, 154], [100, 122], [111, 147], [132, 154], [98, 191]],
];

function regiaoCartograma(vertices: Vertice[]) {
  // Desloca as divisas em conjunto para expandir o noroeste e o sudeste.
  const pontos = vertices.map(([x, y]) => {
    const dx = 22 * Math.sin(Math.PI * x / 200) * Math.cos(Math.PI * (y - 45) / 155);
    const dy = 20 * Math.sin(Math.PI * y / 200) * Math.cos(Math.PI * (x - 30) / 130);
    return [x + dx, y + dy];
  });
  // Curvas tangentes a cada lado, preservando a orientação dos polígonos.
  return pontos.map(([x, y], i) => {
    const [ax, ay] = pontos[(i + pontos.length - 1) % pontos.length];
    const [bx, by] = pontos[(i + 1) % pontos.length];
    const inicio = [x + (ax - x) * 0.32, y + (ay - y) * 0.32];
    const fim = [x + (bx - x) * 0.32, y + (by - y) * 0.32];
    return `${i ? "L" : "M"}${inicio} Q${x} ${y} ${fim}`;
  }).join(" ") + "Z";
}

export function grafico(id: string, cores: string[]) {
  const formas: string[] = [];
  const cor = (i: number) => cores[i % cores.length];
  const indiceTom = (i: number) => Math.round(i / 11 * (cores.length - 1));
  const tom = (i: number) => cores[indiceTom(i)];
  const ret = (x: number, y: number, width: number, height: number, i: number) =>
    formas.push(svg("rect", { x, y, width, height, rx: RAIO, fill: cor(i) }));
  const ponto = (cx: number, cy: number, r: number, i: number) =>
    formas.push(svg("circle", { cx, cy, r, fill: cor(i) }));
  const linha = (d: string, i: number, largura = 7) =>
    formas.push(svg("path", { d, fill: "none", stroke: cor(i), "stroke-width": largura,
      "stroke-linecap": "round", "stroke-linejoin": "round" }));
  const arco = (r: number, a: number, b: number, i: number, largura: number) =>
    linha(`M${polar(r, a)} A${r} ${r} 0 0 1 ${polar(r, b)}`, i, largura);
  const numero = (valor: string, y: number, tamanho: number, tomIndice = 5, x = 100) =>
    formas.push(`<text x="${x}" y="${y}" text-anchor="middle" font-size="${tamanho}" font-weight="750" fill="${tom(tomIndice)}">${valor}</text>`);
  let vista = "0 0 200 200";

  switch (id) {
    case "big-number":
      numero("128", 139, 112);
      break;
    case "kpi-comparison":
      numero("128", 102, 96);
      linha("M47 162 V130 M34 143 L47 130 L60 143", indiceTom(8), 8);
      numero("28%", 162, 46, 8, 121);
      break;
    case "kpi-trend": {
      numero("128", 96, 96);
      const serie = indiceTom(8);
      linha("M8 166 L39 144 L63 155 L94 121 L123 144 L149 132 L165 139 L188 111", serie, 8);
      ponto(188, 111, 10, serie);
      break;
    }
    case "kpi-progress":
      numero("75%", 115, 86);
      formas.push(svg("rect", {
        x: 8, y: 136, width: 184, height: 22, rx: RAIO,
        fill: tom(10), opacity: tom(10) === tom(5) ? 0.25 : 1,
      }));
      formas.push(svg("rect", { x: 8, y: 136, width: 138, height: 22, rx: RAIO, fill: tom(5) }));
      break;
    case "rosca": {
      vista = "-100 -100 200 200";
      let inicio = -90;
      [67,14,22,39,15,17,58,26,14,48,15,25].forEach((angulo, i) => {
        formas.push(svg("path", { ...contorno, d: fatia(inicio + 1, inicio + angulo - 1), fill: cor(i), stroke: cor(i) }));
        inicio += angulo;
      });
      break;
    }
    case "histograma":
      for (let i = 0; i < 12; i++) {
        const h = 180 * Math.exp(-0.5 * ((i - 5.5) / 2.3) ** 2);
        ret(2 + i * 16.5, 190 - h, 14.5, h, i);
      }
      break;
    case "mapa-de-calor":
      vista = "-2 -2 200 200";
      intensidades.forEach((fila, y) => fila.forEach((v, x) =>
        formas.push(svg("rect", { x: x * 22, y: y * 22, width: 20, height: 20, rx: RAIO, fill: tom(v) }))));
      break;
    case "area-empilhada": {
      let topo = 195;
      [14,7,13,29,8,18,6,22,11,27,7,18].forEach((h, i) => {
        topo -= h;
        formas.unshift(svg("path", { ...contorno, d: `${perfil} V${195 - topo} H5 Z`,
          transform: `translate(0 ${topo})`, fill: cor(i), stroke: cor(i) }));
      });
      break;
    }
    case "boxplot":
      [112,68,129,84,102].forEach((y,i) => {
        const x = 20 + 40*i;
        linha(`M${x} ${y-60}v120 M${x-8} ${y-60}h16 M${x-8} ${y+60}h16`, i*2, 4);
        ret(x-15,y-32,30,27,i*2);
        ret(x-15,y,30,34,i*2+1);
        ponto(x,y>100 ? y-78 : y+78,4,i*2);
      });
      break;
    case "violino":
      [20, 3, 38, 12].forEach((y, i) => {
        const x = 25 + 50 * i;
        const corpo = `M${x} ${y}c12 14 3 46 16 72s4 55 -16 86c-20 -31 -29 -60 -16 -86s4 -58 16 -72Z`;
        // Recorte com pontas arredondadas para mostrar o fundo real do botão.
        const recorte = `M${x - 3} ${y + 53}a3 3 0 0 1 6 0v65a3 3 0 0 1 -6 0Z`;
        formas.push(svg("path", { d: corpo + recorte, "fill-rule": "evenodd", fill: cor(2 * i) }));
        formas.push(svg("circle", {
          cx: x, cy: y + 91, r: 5, fill: cor(11 - i),
          stroke: "var(--texto)", "stroke-width": 0.8, "stroke-opacity": 0.45,
          "vector-effect": "non-scaling-stroke",
        }));
      });
      break;
    case "medidor": {
      // Centraliza o semicírculo e usa o mesmo ângulo para o arco e o ponteiro.
      vista = "0 -37 200 200";
      const angulo = 315;
      const ativo = Math.round((cores.length - 1) * 0.45);
      const fundo = cores.length - 1;
      formas.push(svg("path", {
        d: "M14 100 A86 86 0 0 1 186 100",
        fill: "none", stroke: cor(fundo), "stroke-width": 22, "stroke-linecap": "round",
        "stroke-opacity": cor(fundo) === cor(ativo) ? 0.25 : 1,
      }));
      arco(86, 180, angulo, ativo, 22);
      linha(`M100 100 L${polar(63, angulo)}`, ativo, 9);
      ponto(100, 100, 12, ativo);
      break;
    }
    case "barras-horizontais":
    case "colunas-verticais":
      [91,142,65,120,186,109,153,46].forEach((h,i) => {
        const pos = 3 + i*25;
        if (id==="colunas-verticais") ret(pos,194-h,19,h,i);
        else ret(5,pos,h,19,i);
      });
      break;
    case "linhas": {
      const series = [
        [94, 53, 76, 27, 56, 36, 61, 15, 38, 10],
        [141, 111, 131, 89, 117, 72, 105, 83, 108, 70],
        [188, 150, 176, 140, 158, 125, 166, 127, 148, 119],
      ];
      series.forEach((valores, i) => linha(perfilSuave(valores), 2 + 4 * i));
      break;
    }
    case "area": {
      // As duas séries partem da mesma base. A mais clara fica atrás.
      const series = [
        { cor: tom(9), valores: [96, 55, 83, 26, 58, 37, 65, 14, 49, 26] },
        { cor: tom(5), valores: [149, 111, 132, 87, 115, 64, 97, 79, 110, 80] },
      ];
      for (const [i, { cor, valores }] of series.entries()) {
        const passo = 188 / (valores.length - 1);
        const topo = "M" + valores.map((y, i) => `${6 + i * passo} ${y}`).join(" L");
        formas.push(svg("path", {
          d: `${topo} V190 H6 Z`, fill: cor, stroke: cor, ...contorno,
          opacity: i === 0 && cor === series[1].cor ? 0.45 : 1,
        }));
      }
      break;
    }
    case "dispersao":
      for(let i=0;i<36;i++) {
        const x=10+(i*73)%180;
        ponto(x,160-x*0.62+Math.sin(i*13.72)*30,5+i%3,i);
      }
      break;
    case "cascata": {
      const colunas = [[110, 80], [62, 48], [62, 24], [22, 64], [22, 38], [60, 130]];
      colunas.forEach(([y, h], i) => ret(3 + 33 * i, y, 28, h, i === colunas.length - 1 ? 0 : i * 2));
      break;
    }
    case "funil": {
      // As duas bordas seguem a mesma inclinação, inclusive nos intervalos.
      const passo = 24;
      const altura = 13;
      const inclinacao = 9 / passo;
      for (let i = 0; i < 8; i++) {
        const x = 9 + i * passo * inclinacao;
        const y = 9 + i * passo;
        const base = x + altura * inclinacao;
        const corSecao = tom(i * 11 / 7);
        formas.push(svg("path", {
          d: `M${x} ${y} H${200 - x} L${200 - base} ${y + altura} H${base} Z`,
          fill: corSecao, stroke: corSecao, "stroke-width": 8, "stroke-linejoin": "round",
        }));
      }
      break;
    }
    case "radar":
      for(const r of [30,60,94]) linha("M"+Array.from({length:6},(_,i)=>polar(r,i*60-90)).join("L")+"Z",1,3);
      [[90,47,80,59,84,44],[44,91,55,87,39,80]].forEach((rs,i)=>
        linha("M"+rs.map((r,j)=>polar(r,j*60-90)).join("L")+"Z",6+i*4,7));
      break;
    case "treemap":
      [[2,2,110,104],[116,2,82,43],[116,49,39,57],[159,49,39,57],[2,110,64,88],[70,110,75,36],[70,150,75,48],[149,110,49,88]]
        .forEach(([x,y,w,h],i)=>ret(x,y,w,h,i));
      break;
    case "mapa-coropletico":
    case "cartograma":
      regioes.forEach((vertices, i) => {
        const d = id === "cartograma" ? regiaoCartograma(vertices) : "M" + vertices.join(" L") + "Z";
        formas.push(svg("path", {
          d, fill: tom([4, 7, 2, 10, 1, 9, 5][i]), stroke: "var(--superficie)",
          "stroke-linejoin": "round", "stroke-width": 3,
        }));
      });
      break;
    case "mapa-em-grade": {
      // Uma célula por região. Os espaços vazios delimitam o território.
      const grade = [
        [null, 3, 6, null, null],
        [2, 5, 9, 7, 4],
        [1, 8, 11, 5, null],
        [null, 4, 7, 2, null],
        [null, null, 3, null, null],
      ];
      grade.forEach((fila, y) => fila.forEach((valor, x) => {
        if (valor !== null) ret(2 + x * 40, 2 + y * 40, 36, 36, indiceTom(valor));
      }));
      break;
    }
    case "mapa-hexagonal":
      [3,4,5,4,3].forEach((n,y)=>{
        for(let x=0;x<n;x++){
          const cx=100+38*(x-(n-1)/2), cy=100+33*(y-2);
          formas.push(svg("path",{d:`M${cx} ${cy-17}l15 8.5v17l-15 8.5 -15 -8.5v-17Z`,
            fill:tom((x*5+y*3)%12),stroke:tom((x*5+y*3)%12),"stroke-width":2,"stroke-linejoin":"round"}));
        }
      });
      break;
    case "grafo":
      linha("M20 48L65 88 93 22 153 66 65 88 32 157 112 164 65 88 M153 66L112 164 180 130 153 66",4,5);
      [[20,48,12],[65,88,24],[93,22,14],[153,66,19],[32,157,16],[112,164,21],[180,130,12]]
        .forEach(([x,y,r],i)=>ponto(x,y,r,i+5));
      break;
    case "pareto": {
      const alturas = [146, 106, 82, 53, 38, 27, 15];
      const total = alturas.reduce((soma, h) => soma + h, 0);
      const passo = 28;
      let acumulado = 0;
      const pontos = alturas.map((h, i) => {
        ret(4 + i * passo, 192 - h, 23, h, i);
        acumulado += h;
        return 192 - 186 * acumulado / total;
      });
      // A curva passa pelo acumulado no centro de cada coluna, sem quinas.
      let d = `M15.5 ${pontos[0]}`;
      for (let i = 1; i < pontos.length; i++) {
        const x = 15.5 + i * passo;
        const a = pontos[i - 1], b = pontos[i];
        const entrada = (b - (pontos[i - 2] ?? 192)) / 6;
        const saida = ((pontos[i + 1] ?? b) - a) / 6;
        d += ` C${x - 2 * passo / 3} ${a + entrada} ${x - passo / 3} ${b - saida} ${x} ${b}`;
      }
      linha(d, 10, 8);
      break;
    }
    case "sparkline":
      linha("M6 127L23 97 43 112 61 68 74 114 96 83 119 135 143 71 166 93 191 55",6,8);
      ponto(191,55,9,10);
      break;
    case "bullet":
      [119,74,160,95].forEach((w,i)=>{
        const y=8+i*49;
        ret(4,y,192,36,1);
        ret(4,y,146,36,3);
        ret(4,y+10,w,16,7);
        ret([142,105,128,78][i],y-3,7,42,11);
      });
      break;
    case "colunas-agrupadas":
      [92,140,117,154,109,175,68,95,121,165,138,98].forEach((h,i)=>
        ret(2+15*i+6*Math.floor(i/3),190-h,13,h,1+(i%3)*4));
      break;
    case "barras-empilhadas":
    case "barras-empilhadas-100":
      [150,194,128,177,105,165].forEach((total,i)=>{
        const w=id==="barras-empilhadas"?total:194;
        const a=25+i*7, b=20+(i*19)%37;
        ret(3,6+i*33,a,24,2);
        ret(6+a,6+i*33,b,24,6);
        ret(9+a+b,6+i*33,w-a-b-6,24,10);
      });
      break;
    case "bolhas":
      [[27,133,18],[42,74,29],[103,104,34],[153,43,37],[96,43,11],
       [62,168,20],[166,139,23],[126,179,12],[22,20,10],[183,95,9]]
        .forEach(([x,y,r],i)=>ponto(x,y,r,i));
      break;
    case "sunburst":
      ponto(100,100,27,6);
      [0,120,230].forEach((a,i)=>arco(46,a+20,[120,230,360][i]-20,i*4,30));
      for(let i=0;i<9;i++) arco(81,i*40+12,i*40+28,i,30);
      break;
    case "sankey": {
      // Cada fluxo ocupa a mesma altura na origem e no destino.
      const origens = [12, 100, 160];
      const destinos = [12, 136];
      const saidas = origens.map(() => 0);
      const entradas = destinos.map(() => 0);
      const fluxos = [
        { origem: 0, destino: 0, altura: 36 },
        { origem: 0, destino: 1, altura: 24 },
        { origem: 1, destino: 0, altura: 32 },
        { origem: 2, destino: 1, altura: 28 },
      ];
      fluxos.forEach(({ origem, destino, altura }, i) => {
        const inicio = origens[origem] + saidas[origem] + altura / 2;
        const fim = destinos[destino] + entradas[destino] + altura / 2;
        formas.push(svg("path", {
          d: `M16 ${inicio} C98 ${inicio} 102 ${fim} 184 ${fim}`,
          stroke: cor(i * 3), "stroke-width": altura, "stroke-opacity": 0.8, fill: "none",
        }));
        saidas[origem] += altura;
        entradas[destino] += altura;
      });
      origens.forEach((y, i) => ret(3, y, 16, saidas[i], i + 6));
      destinos.forEach((y, i) => ret(181, y, 16, entradas[i], i + 9));
      break;
    }
    case "gantt":
      [[3,70],[39,64],[61,95],[39,47],[109,85],[138,45],[160,37]].forEach(([x,w],i)=>
        ret(x,7+i*27,w,21,i));
      break;
    case "slope":
    case "bump":
      [[0,1,3,2],[1,3,2,4],[2,0,1,0],[3,4,4,3],[4,2,0,1]].forEach((ranks,i)=>{
        const ys=ranks.map(r=>16+42*r);
        const xs=id==="slope"?[13,187]:[13,71,129,187];
        let d=`M13 ${ys[0]}`;
        xs.slice(1).forEach((x,j)=>{
          const mid=(xs[j]+x)/2;
          d+=id==="slope" ? `L${x} ${ys[j+1]}` : `C${mid} ${ys[j]} ${mid} ${ys[j+1]} ${x} ${ys[j+1]}`;
        });
        linha(d,i*2,6);
        xs.forEach((x,j)=>ponto(x,ys[j],10,i*2));
      });
      break;
    default: throw new Error(`Unknown chart: ${id}`);
  }
  return quadro(tipos.get(id)!.nomeEn, formas, vista);
}
