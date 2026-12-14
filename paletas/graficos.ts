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
export const padrao = ["rosca", "histograma", "mapa-de-calor", "area-empilhada"];
const tipos = new Map(catalogo.map(tipo => [tipo.id, tipo]));

export function graficos(cores: string[], ids = padrao) {
  return ids.map((id, i) => {
    const nome = tipos.get(id)!.nomeEn;
    return `<button type="button" data-posicao="${i}" aria-haspopup="dialog" aria-label="Change chart ${i + 1}: ${nome}" title="Change chart">${grafico(id, cores)}</button>`;
  }).join("");
}

function polar(raio: number, graus: number) {
  const a = graus * Math.PI / 180;
  return `${(100 + raio * Math.cos(a)).toFixed(2)} ${(100 + raio * Math.sin(a)).toFixed(2)}`;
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
      [20,3,38,12].forEach((y,i) => {
        const x = 25+50*i;
        formas.push(svg("path",{d:`M${x} ${y}c12 14 3 46 16 72s4 55 -16 86c-20 -31 -29 -60 -16 -86s4 -58 16 -72Z`,fill:cor(2*i)}));
        linha(`M${x} ${y+53}v65`,2*i+1,5);
        ponto(x,y+91,5,11-i);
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
    case "linhas":
      linha("M6 94L43 54 82 78 119 20 158 47 194 10",2);
      linha("M6 141L43 111 82 128 119 84 158 100 194 70",6);
      linha("M6 188L43 148 82 176 119 147 158 160 194 119",10);
      break;
    case "area":
      formas.push(svg("path",{d:"M6 190V130L40 65 72 93 118 18 151 77 194 40V190Z",fill:cor(5),stroke:cor(5),...contorno}));
      break;
    case "dispersao":
      for(let i=0;i<36;i++) {
        const x=10+(i*73)%180;
        ponto(x,160-x*0.62+Math.sin(i*13.72)*30,5+i%3,i);
      }
      break;
    case "cascata":
      [[110,80],[62,48],[62,24],[22,64],[22,38],[60,130]].forEach(([y,h],i)=>ret(3+33*i,y,28,h,i*2));
      break;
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
      ["10 53L49 18 76 30 71 80 41 91","81 31L120 10 144 41 118 68 76 79",
       "149 43L189 58 170 103 132 92 122 71","42 96L73 85 96 116 76 149 53 126",
       "79 85L117 73 128 96 101 113","104 118L132 98 167 109 138 148 115 143",
       "80 154L100 122 111 147 132 154 98 191"].forEach((d,i)=>
        formas.push(svg("path",{d:"M"+d+"Z",fill:tom([4,7,2,10,1,9,5][i]),stroke:"var(--superficie)","stroke-linejoin":"round","stroke-width":3})));
      break;
    case "cartograma":
      // Cartograma de Dorling: cada região vira um círculo proporcional.
      [[33,56,23],[94,43,39],[159,60,26],[58,117,40],[128,106,26],
       [172,114,15],[108,157,24],[149,148,13],[73,177,16]]
        .forEach(([x,y,r],i)=>ponto(x,y,r,i));
      break;
    case "mapa-em-grade":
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
    case "pareto":
      [146,106,82,53,38,27,15].forEach((h,i)=>ret(4+i*28,192-h,23,h,i));
      linha("M15 133L43 89 71 56 99 35 127 20 155 10 183 5",10,8);
      break;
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
    case "sankey":
      [[29,30,34],[59,135,20],[119,60,26],[166,162,24]].forEach(([y,fim,w],i)=>
        formas.push(svg("path",{d:`M18 ${y}C98 ${y} 102 ${fim} 182 ${fim}`,stroke:cor(i*3),
          "stroke-width":w,fill:"none","stroke-opacity":0.8})));
      [[3,9,64],[3,102,46],[3,152,30],[181,9,68],[181,121,57]]
        .forEach(([x,y,h],i)=>ret(x,y,16,h,i+6));
      break;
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
