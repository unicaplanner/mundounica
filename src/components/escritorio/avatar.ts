// Avatares da equipe, desenhados em SVG (conteudo fixo, sem dado do usuario).

export type Cara = "feliz" | "ok" | "sono";

type Visual = { pele: string; cabelo: string; roupa: string; fundo: string; estilo: string; item: string; fofa?: boolean };

const VISUAIS: Record<string, Visual> = {
  'Dona do Marketing': {pele:'#e9bd9b',cabelo:'#4b342b',roupa:'#6f6259',fundo:'#f1e9dc',estilo:'coque',item:'prancheta'},
  'Luna': {pele:'#f3d3bb',cabelo:'#7a5446',roupa:'#d9a9a0',fundo:'#f8ebe7',estilo:'bob',item:'fone',fofa:true},
  'Correio': {pele:'#e6b996',cabelo:'#4a4350',roupa:'#a9b8c2',fundo:'#eaeff2',estilo:'curto',item:'carta'},
  'Frete': {pele:'#b9805c',cabelo:'#3b2c25',roupa:'#c7a77c',fundo:'#f5eddd',estilo:'bone',item:'caixa'},
  'ADSon': {pele:'#eec5a4',cabelo:'#5a3d2b',roupa:'#8fa3bd',fundo:'#e9eef5',estilo:'topete',item:'grafico'},
  'Marcia Contente': {pele:'#f5dcc6',cabelo:'#b5714f',roupa:'#b5a7bd',fundo:'#f0ecf3',estilo:'longo',item:'boina'},
  'Estrela': {pele:'#8f6047',cabelo:'#2e2420',roupa:'#aebc9c',fundo:'#edf1e6',estilo:'cachos',item:'oculos'},
  'Criadoras': {pele:'#d9a47f',cabelo:'#c58d62',roupa:'#9fbcb5',fundo:'#e7f0ee',estilo:'coques',item:'coracao'},
};

const INK='#4a4038';
const C=(x: number, y: number, r: number, f: string, e = "") =>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E=(x: number, y: number, rx: number, ry: number, f: string, e = "") =>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
const R=(x: number, y: number, w: number, h: number, r: number, f: string, e = "") =>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const P=(d: string, f: string, e = "") =>`<path d="${d}" fill="${f}" ${e}/>`;
const L=(d: string, c: string, w = 3) =>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

function cabeloAtras(m: Visual){const h=m.cabelo;
  if(m.estilo==='bob') return P('M46,92 Q44,36 100,34 Q156,36 154,92 L156,136 Q138,148 126,134 L74,134 Q62,148 44,136 Z',h);
  if(m.estilo==='longo') return P('M46,90 Q46,34 100,34 Q154,34 154,90 Q152,140 166,176 Q138,190 128,160 L72,160 Q62,190 34,176 Q48,140 46,90Z',h);
  if(m.estilo==='cachos') return [[56,70],[48,100],[56,128],[72,48],[100,38],[128,48],[144,70],[152,100],[144,128]].map(([x,y])=>C(x,y,21,h)).join('');
  if(m.estilo==='coques') return C(56,48,20,h)+C(144,48,20,h)+C(56,48,8,m.roupa)+C(144,48,8,m.roupa);
  if(m.estilo==='coque') return C(100,34,26,h)+P('M50,100 Q44,40 100,40 Q156,40 150,100 Z',h);
  if(m.estilo==='bone') return C(150,108,17,h)+C(50,108,17,h);
  return '';}
function cabeloFrente(m: Visual){const h=m.cabelo;
  if(m.estilo==='bob') return P('M54,88 Q52,42 100,42 Q148,42 146,88 Q122,82 112,58 Q96,82 54,88Z',h);
  if(m.estilo==='coque') return P('M52,90 Q50,42 100,42 Q150,42 148,90 Q132,62 92,58 Q70,76 52,90Z',h)+L('M80,28 q20,10 40,0','#e3b65f',5);
  if(m.estilo==='topete') return P('M52,86 Q46,48 78,42 Q92,18 130,30 Q122,36 128,40 Q156,52 148,86 Q138,62 116,62 Q84,64 66,62 Q56,70 52,86Z',h);
  if(m.estilo==='curto') return P('M52,90 Q44,40 98,38 Q112,26 126,40 Q154,48 148,90 Q140,66 128,62 Q96,76 68,66 Q56,72 52,90Z',h);
  if(m.estilo==='longo') return P('M54,90 Q52,42 100,42 Q148,42 146,90 Q120,66 100,56 Q82,78 54,90Z',h);
  if(m.estilo==='cachos') return [[68,62],[86,53],[106,52],[126,58],[137,70]].map(([x,y])=>C(x,y,13,h)).join('');
  if(m.estilo==='coques') return P('M54,90 Q52,42 100,42 Q148,42 146,90 Q130,62 100,62 Q70,62 54,90Z',h)+L('M100,46 v16',m.pele,2);
  return P('M54,80 Q56,70 70,68 L130,68 Q144,70 146,80 Z',h)+P('M52,72 Q52,34 100,34 Q148,34 148,72 Z','#e8ddc9')+R(46,66,108,12,6,'#c7a77c')+C(100,36,5,'#c7a77c');}
function item(m: Visual){
  if(m.item==='prancheta') return R(120,154,48,58,7,'#c9a37f')+R(126,164,36,42,3,'#fff')+R(134,150,20,9,4,'#8d8173')+L('M131,175 l4,4 7,-8 M131,190 l4,4 7,-8','#7f9a6a',3)+L('M147,176 h10 M147,192 h10','#cfc6b9',3)+C(122,194,10,m.pele)+L('M78,154 L94,182 M122,154 L106,182','#f1e9dc',5);
  if(m.item==='grafico') return R(118,158,56,44,7,'#fff','stroke="#d5cfc4"')+R(127,182,8,12,2,'#c5d0de')+R(141,174,8,20,2,'#a9bbd2')+R(155,166,8,28,2,'#7f9a6a')+C(120,194,10,m.pele);
  if(m.item==='fone') return L('M50,96 Q46,30 100,30 Q154,30 150,96','#c98f86',6)+R(40,84,18,30,9,'#c98f86')+R(142,84,18,30,9,'#c98f86')+L('M148,110 Q146,134 120,130','#c98f86',3)+C(118,130,5,'#c98f86');
  if(m.item==='carta') return `<g transform="rotate(-8 148 178)">`+R(122,160,52,36,6,'#fff','stroke="#d5cfc4"')+L('M125,164 L148,182 L171,164','#a9b8c2',3)+`</g>`+C(125,190,10,m.pele);
  if(m.item==='caixa') return R(68,166,64,46,7,'#d8bd97')+R(93,166,14,46,0,'#f2e4cc')+C(68,192,10,m.pele)+C(132,192,10,m.pele);
  if(m.item==='boina') return E(92,46,54,21,'#8f7d9c','transform="rotate(-10 92 46)"')+C(88,24,5,'#8f7d9c')+R(134,160,30,44,7,'#6d6272')+C(149,174,6,'#cfc6d6')+C(136,192,10,m.pele);
  if(m.item==='oculos') return [78,122].map(x=>C(x,96,17,'none','stroke="#c9a45f" stroke-width="3.5"')).join('')+L('M95,94 q5,-4 10,0','#c9a45f',3.5)+C(148,180,19,'#f1cf8a')+C(148,180,13,'#f8dfa6')+`<text x="148" y="187" text-anchor="middle" font-size="18" font-weight="800" fill="#8a6121">$</text>`+C(134,192,10,m.pele);
  return P('M146,200 C112,178 130,150 146,168 C162,150 180,178 146,200Z','#e3a9a2')+C(130,192,10,m.pele)+P('M128,58 c-10,-7 -5,-17 2,-10 c7,-7 12,3 -2,10z','#e3a9a2');
}
function rostoFofo(estado: Cara){
  const bochecha=E(68,112,12,8,'#ee8f94','opacity=".55"')+E(132,112,12,8,'#ee8f94','opacity=".55"')+L('M62,110 l-3,6 M69,110 l-3,6 M134,110 l-3,6 M141,110 l-3,6','#d9777f',1.6);
  if(estado==='sono') return bochecha+L('M68,100 q10,8 20,0 M68,100 l-4,3',INK,3)+L('M112,100 q10,8 20,0 M132,100 l4,3',INK,3)+E(100,119,4,4.5,'#c76b72');
  const olho=(x: number, c: number)=>E(x,99,9,11,INK)+C(x+3,95,3.6,'#fff')+C(x-3.5,104,1.8,'#fff')+L(`M${x+c*7},92 l${c*6},-4 M${x+c*9},97 l${c*6},-1`,INK,2.2);
  const olhos=`<g class="blink">${olho(78,-1)}${olho(122,1)}</g>`;
  if(estado==='ok') return bochecha+olhos+E(100,120,5,6,'#c76b72');
  return bochecha+olhos+P('M91,115 Q100,130 109,115 Q100,119 91,115Z','#c76b72',`stroke="${INK}" stroke-width="2" stroke-linejoin="round"`);
}
function laco(x: number, y: number){return P(`M${x},${y} C${x-22},${y-18} ${x-24},${y+16} ${x},${y} C${x+22},${y-18} ${x+24},${y+16} ${x},${y}Z`,'#f2a7b0',`stroke="#f2a7b0" stroke-width="4" stroke-linejoin="round"`)+C(x,y,5.5,'#e4858f');}
function rosto(estado: Cara){
  const bochecha=E(68,110,9,5.5,'#e79a92','opacity=".5"')+E(132,110,9,5.5,'#e79a92','opacity=".5"');
  if(estado==='sono') return bochecha+L('M70,98 q8,7 16,0',INK,3)+L('M114,98 q8,7 16,0',INK,3)+E(100,118,4,5,INK);
  const olhos=`<g class="blink">${E(78,97,5,6.5,INK)}${E(122,97,5,6.5,INK)}${C(80,94,1.8,'#fff')}${C(124,94,1.8,'#fff')}</g>`;
  if(estado==='ok') return bochecha+olhos+L('M70,81 q8,-6 15,-1',INK,2.5)+L('M115,80 q8,-5 15,1',INK,2.5)+E(100,118,6,7,'#9c5a55');
  return bochecha+olhos+L('M90,115 q10,10 20,0',INK,3);
}
export function avatarSvg(nome: string, estado: Cara, comItem = true, comFundo = true){
  const m = VISUAIS[nome];
  let s=(comFundo?C(100,108,96,m.fundo):"")+cabeloAtras(m);
  s+=P('M40,212 Q40,146 100,146 Q160,146 160,212 Z',m.roupa)+R(88,128,24,30,10,m.pele)+L('M82,150 q18,18 36,0','#fff',5);
  s+=C(52,100,9,m.pele)+C(148,100,9,m.pele)+E(100,94,49,47,m.pele)+cabeloFrente(m)+(m.fofa?rostoFofo(estado):rosto(estado));
  if(comItem) s+=item(m);
  if(m.fofa) s+=laco(62,50)+(comItem?P('M164,74 c-13,-9 -6,-22 2,-13 c8,-9 15,4 -2,13z','#f2a7b0'):'');
  if(estado==='ok') s+=R(140,26,52,38,14,'#fbe7c4')+`<text x="166" y="52" text-anchor="middle" font-size="19" font-weight="800" fill="#8a6121">ok?</text>`;
  if(estado==='sono') s+=`<text x="150" y="52" font-size="24" font-weight="800" fill="#a89b8c">z</text><text x="168" y="32" font-size="17" font-weight="800" fill="#a89b8c">z</text>`;
  return `<svg viewBox="0 0 200 214" role="img" aria-label="Avatar de ${nome}">${s}</svg>`;
}
