/* Mapa do tempo do Porto Alegre em Dados. Sem dependências; vive num shadow DOM, isolado do CSS da página.
   <div id="pandora-mapa-tempo" data-base="pasta de geo.json e relevo.jpg/" data-previsao="URL" data-medicao="URL"></div>
   Opcionais: data-exemplo (retrato fixo, sem conferir a idade dos dados) e data-tela (ocupa a tela: roda do mouse sempre dá zoom). */
"use strict";
{
const ESTILO = `
:host{all:initial;display:block;position:relative;container-type:size;overflow:hidden;color-scheme:dark;background:#0a1416;color:var(--ink);font:15px/1.4 var(--pad-font,"Schibsted Grotesk",system-ui,sans-serif);--ink:#f1f4ef;--sub:#b3beb8;--vidro:rgba(15,23,23,.86);--linha:rgba(255,255,255,.13);--sol:#ff9a5c;--agua:#7fc4d8}
*{box-sizing:border-box;min-width:0}
button,input{font:inherit;color:inherit}
button{text-align:left;cursor:pointer;background:none;border:0;padding:0}
:focus-visible{outline:3px solid var(--sol);outline-offset:2px}
.t,h2,p,ul,dl,dd,dt{margin:0;padding:0}ul{list-style:none}
[hidden]{display:none!important}
#mapa,#mapa canvas{position:absolute;inset:0;width:100%;height:100%}
#mapa{touch-action:none;cursor:grab;outline-offset:-4px}#mapa.puxa{cursor:grabbing}#mapa canvas{pointer-events:none}
#pino{position:absolute;left:0;top:0;width:26px;height:34px;margin:-33px 0 0 -13px;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}
.vidro{background:var(--vidro);border:1px solid var(--linha);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.35)}
@supports (backdrop-filter:blur(1px)){.vidro{background:rgba(15,23,23,.74);backdrop-filter:blur(16px) saturate(1.3)}}
#topo{position:absolute;left:16px;top:16px;width:300px;padding:14px;z-index:4}
#topo>.t{color:var(--ink);margin:0;font-size:19px;line-height:1.1;font-weight:700;letter-spacing:-.01em}
#topo>p{color:var(--sub);font-size:13px;margin:3px 0 11px}
#busca{width:100%;height:44px;padding:0 14px;font-size:16px;border-radius:10px;border:1px solid var(--linha);background:rgba(0,0,0,.35)}
#busca::placeholder{color:var(--sub)}
#achados{margin-top:6px;max-height:40vh;overflow:auto}
#achados button{display:flex;justify-content:space-between;width:100%;min-height:44px;align-items:center;padding:0 10px;border-radius:8px;text-align:left}
#achados button:hover,#achados button[aria-selected=true]{background:rgba(255,255,255,.1)}#achados span{color:var(--sub);font-size:13px}
#camadas{position:absolute;left:16px;top:164px;width:172px;padding:6px;z-index:3}
#camadas button{display:flex;align-items:center;gap:11px;width:100%;min-height:44px;padding:0 11px;border-radius:9px;font-weight:500;color:var(--sub)}
#camadas button:hover{color:var(--ink)}
#camadas button[aria-pressed=true]{background:var(--ink);color:#101918;font-weight:650}
#camadas svg,.cond svg,#dias svg{flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#camadas svg{width:21px;height:21px}
#liga{border-top:1px solid var(--linha);margin-top:6px;padding-top:6px}
#liga button{font-size:14px;min-height:40px}#liga button[aria-pressed=true]{background:none;color:var(--ink);font-weight:500}
#liga i{width:28px;height:16px;border-radius:9px;background:rgba(255,255,255,.2);position:relative;flex:none;margin-left:auto}
#liga i::after{content:"";position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff}
#liga [aria-pressed=true] i{background:var(--sol)}#liga [aria-pressed=true] i::after{left:14px;background:#1b1512}
#zoom{position:absolute;right:392px;top:16px;z-index:3;display:grid;overflow:hidden}
#zoom button{width:44px;height:44px;font-size:22px;display:grid;place-items:center}#zoom button+button{border-top:1px solid var(--linha)}#zoom button:hover{background:rgba(255,255,255,.1)}
#zoom svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#painel{position:absolute;right:16px;top:16px;bottom:138px;width:360px;z-index:3;overflow:auto;scrollbar-width:thin;scrollbar-color:#56635f transparent}
#cabeca{display:block;width:100%;text-align:left;padding:18px 18px 12px;cursor:default}
#lugar{font-size:19px;font-weight:650;line-height:1.15;display:block}#quando{color:var(--sub);font-size:13px;display:block;margin-top:2px}
.cond{display:flex;align-items:center;gap:14px;margin-top:8px}.cond svg{width:52px;height:52px;stroke-width:1.2;color:var(--sol)}
#grau{font-size:58px;font-weight:500;line-height:1;letter-spacing:-.045em}#ceu{font-weight:600;font-size:16px;display:block}#faixa{color:var(--sub);font-size:14px}
#corpo{padding:0 18px 18px}#origem{font-size:14px;color:var(--sub);margin-bottom:12px}#origem b{color:var(--ink)}
#dados{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;border-block:1px solid var(--linha);padding:13px 0}
#dados dt{color:var(--sub);font-size:13px}#dados dd{font-weight:600;font-size:16px}
h2{font-size:15px;font-weight:650;margin:18px 0 8px}
#grafico{display:block;width:100%;height:196px;cursor:crosshair;touch-action:pan-y}
#dias button{display:grid;grid-template-columns:44px 24px 30px minmax(0,1fr) 30px 58px;gap:8px;align-items:center;width:100%;min-height:44px;text-align:left;border-top:1px solid var(--linha)}
#dias button:hover{background:rgba(255,255,255,.06)}#dias button[aria-current=true] b{color:var(--sol)}
#dias svg{width:22px;height:22px}#dias em{font-style:normal;color:var(--sub);text-align:right}#dias em.x{color:var(--ink);text-align:left}
#dias .r{height:5px;border-radius:3px;background:rgba(255,255,255,.13);position:relative}#dias .r i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#59b3b8,#f1cf66,#f0733f);background-size:var(--w) 100%;background-position:var(--p) 0}
#dias small{color:var(--agua);font-size:13px;text-align:right}
#marcas button{display:flex;justify-content:space-between;gap:10px;width:100%;min-height:44px;align-items:center;border-top:1px solid var(--linha);text-align:left}
#marcas button:hover{background:rgba(255,255,255,.06)}#marcas span{color:var(--sub);font-size:13px;display:block}#marcas strong{font-size:17px;white-space:nowrap}
#fonte{color:var(--sub);font-size:13px;margin-top:16px}#fonte a{color:var(--ink)}
#tempo{position:absolute;left:16px;right:16px;bottom:16px;height:106px;z-index:3;display:grid;grid-template-columns:56px 128px minmax(0,1fr) 232px;gap:16px;align-items:center;padding:0 18px}
#play{width:56px;height:56px;border-radius:50%;background:var(--sol);color:#1b1512;display:grid;place-items:center}#play svg{width:24px;height:24px;fill:currentColor}
#hora{font-variant-numeric:tabular-nums;font-size:27px;font-weight:600;line-height:1;letter-spacing:-.02em;display:block}#dia{color:var(--sub);font-size:14px;display:block;margin-top:5px}
#trilho{position:relative;height:82px}
#trilho canvas{position:absolute;left:0;right:0;top:4px;width:100%;height:46px}
#h{position:absolute;left:0;top:2px;width:100%;height:50px;margin:0;appearance:none;-webkit-appearance:none;background:none;cursor:ew-resize}
#h::-webkit-slider-runnable-track{height:50px;background:none}#h::-moz-range-track{height:50px;background:none}
#h::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:50px;border:0;background:linear-gradient(90deg,transparent 7px,var(--sol) 7px 9px,transparent 9px),radial-gradient(circle at 8px 43px,var(--sol) 7px,transparent 7.5px)}
#h::-moz-range-thumb{width:16px;height:50px;border:0;border-radius:0;background:linear-gradient(90deg,transparent 7px,var(--sol) 7px 9px,transparent 9px),radial-gradient(circle at 8px 43px,var(--sol) 7px,transparent 7.5px)}
#nomes{position:absolute;left:8px;right:8px;bottom:0;display:flex;font-size:13px;color:var(--sub)}#nomes span{flex:1;padding-left:5px;white-space:nowrap;overflow:hidden}
#legenda p{font-size:13px;color:var(--sub);margin-bottom:6px}#legenda p b{color:var(--ink);font-weight:600}
#barra{height:10px;border-radius:5px}#ticks{position:relative;height:18px;font-size:13px;color:var(--sub);margin-top:3px}#ticks span{position:absolute;transform:translateX(-50%)}#ticks span:first-child{transform:none}#ticks span:last-child{transform:translateX(-100%)}
#carga{position:absolute;inset:0;z-index:9;display:grid;place-content:center;gap:12px;background:#0a1416;text-align:center;padding:24px}#carga p{font-size:22px;font-weight:650}#carga div{width:240px;height:4px;border-radius:2px;background:rgba(255,255,255,.15);margin:auto}#carga i{display:block;height:100%;width:0;background:var(--sol);border-radius:2px}
@container (max-width:1099px){
#topo{left:10px;right:10px;top:10px;width:auto;padding:8px}#topo .t,#topo>p{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#busca{border:0}
#camadas{left:0;right:0;top:78px;width:auto;display:flex;gap:6px;overflow-x:auto;padding:0 10px;background:none;border:0;box-shadow:none;backdrop-filter:none;border-radius:0;scrollbar-width:none}
#camadas>div{display:flex;gap:6px;flex:none}#camadas button{width:auto;background:var(--vidro);border:1px solid var(--linha);border-radius:22px;padding:0 15px 0 12px;gap:8px;white-space:nowrap;color:var(--ink)}
#liga{border:0;margin:0;padding:0}#liga button{min-height:44px}#liga button[aria-pressed=true]{background:var(--vidro)}#liga i{margin-left:2px}
#zoom{right:10px;top:134px}
#tempo{left:0;right:0;bottom:0;height:128px;border-radius:0;border-width:1px 0 0;grid-template-columns:48px minmax(0,1fr) minmax(0,150px);grid-template-rows:44px 72px;gap:4px 12px;padding:6px 14px;align-items:center}
#play{width:44px;height:44px}#hora{font-size:21px;display:inline}#dia{display:block;margin:1px 0 0;font-size:13px}#trilho{grid-column:1/-1;height:72px}#trilho canvas{height:40px}
#h,#h::-webkit-slider-runnable-track,#h::-webkit-slider-thumb{height:46px}#h::-webkit-slider-thumb{background:linear-gradient(90deg,transparent 7px,var(--sol) 7px 9px,transparent 9px),radial-gradient(circle at 8px 39px,var(--sol) 7px,transparent 7.5px)}
#legenda{grid-column:3;grid-row:1}#legenda p{display:none}#barra{height:7px}
#painel{left:10px;right:10px;width:auto;top:auto;bottom:136px;max-height:calc(100% - 290px)}
#cabeca{cursor:pointer;padding:11px 14px;display:grid;grid-template-columns:minmax(0,1fr) auto 14px;column-gap:12px;align-items:center}
#cabeca::after{content:"";grid-column:3;grid-row:1/3;width:10px;height:10px;border:solid var(--sub);border-width:2px 0 0 2px;transform:rotate(45deg)}
#painel.abre #cabeca::after{transform:rotate(225deg)}
#lugar,#quando{grid-column:1}.cond{grid-column:2;grid-row:1/3;margin:0;gap:8px}.cond svg{width:34px;height:34px;stroke-width:1.5}#grau{font-size:34px}.cond div{display:none}
#painel:not(.abre) #corpo{display:none}#corpo{padding:0 14px 14px}
}
@container (min-width:700px) and (max-width:1099px){#painel{left:auto;width:380px}}
@container (max-height:760px) and (min-width:1100px){#liga{display:none}}
`;
const CORPO = `
<div id="mapa" tabindex="0" role="application" aria-label="Mapa do tempo. Setas movem, mais e menos aproximam, Enter lê o centro do mapa."><canvas id="c1"></canvas><canvas id="c2"></canvas><canvas id="c3"></canvas>
<svg id="pino" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 33C13 33 2 20 2 12.5a11 11 0 0 1 22 0C24 20 13 33 13 33z" fill="#ff9a5c" stroke="#1b1512" stroke-width="1.5"/><circle cx="13" cy="12.5" r="4" fill="#1b1512"/></svg></div>
<section id="topo" class="vidro"><p class="t">Tempo no Rio Grande do Sul</p><p>Previsão hora a hora, 7 dias</p>
<input id="busca" type="search" placeholder="Buscar cidade gaúcha" aria-label="Buscar cidade gaúcha" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="achados"><ul id="achados" role="listbox" aria-label="Cidades" hidden></ul></section>
<nav id="camadas" class="vidro" aria-label="Camadas do mapa"><div id="modos"></div><div id="liga"></div></nav>
<div id="zoom" class="vidro"><button id="mais" aria-label="Aproximar">+</button><button id="menos" aria-label="Afastar">−</button><button id="todo" aria-label="Ver o estado inteiro"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
<aside id="painel" class="vidro" aria-label="Previsão do ponto escolhido">
<button id="cabeca" aria-controls="corpo"><span id="lugar"></span><span id="quando"></span><span class="cond"><span id="ico"></span><span id="grau"></span><div><span id="ceu"></span><span id="faixa"></span></div></span></button>
<div id="corpo"><p id="origem"></p><dl id="dados"></dl>
<h2>Temperatura, chuva e rajada</h2><canvas id="grafico" role="img" aria-label="Gráfico de sete dias de temperatura, chuva e rajada no ponto escolhido"></canvas>
<h2>Próximos dias</h2><div id="dias"></div>
<h2>Previsto no estado, nesta hora</h2><div id="marcas"></div>
<p id="fonte"></p></div></aside>
<section id="tempo" class="vidro" aria-label="Linha do tempo"><button id="play"></button><div><span id="hora"></span><span id="dia"></span></div>
<div id="trilho"><canvas id="mini"></canvas><input id="h" type="range" min="0" max="167" step="1" aria-label="Hora da previsão"><div id="nomes" aria-hidden="true"></div></div>
<div id="legenda"><p><b id="ln"></b> <span id="lu"></span></p><div id="barra"></div><div id="ticks"></div></div></section>
<div id="carga" role="status"><p>Abrindo o céu do Rio Grande do Sul</p><div><i id="pct"></i></div></div>`;
const host = document.getElementById("pandora-mapa-tempo"), raiz = host.attachShadow({ mode: "open" });
raiz.innerHTML = "<style>" + ESTILO + "</style>" + CORPO; // texto fixo deste arquivo, sem dado externo
const opc = host.dataset, FONTE = getComputedStyle(host).fontFamily;
const $ = i => raiz.getElementById(i);
const el = (t, txt, cls) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;
const estreito = () => host.clientWidth < 1100;
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });

/* ---------- Ícones ---------- */
const P = {
  chuva: '<path d="M7 14.500a4 4 0 0 1 .4-8 5.500 5.500 0 0 1 10.500 1.300A3.400 3.400 0 0 1 17.500 14.500zM8 18l-1 2.500M12.500 18l-1 2.500M17 18l-1 2.500"/>',
  temp: '<path d="M10 13.800V5a2 2 0 0 1 4 0v8.800a4.200 4.200 0 1 1-4 0zM12 9v8"/>',
  vento: '<path d="M3 9h11a2.700 2.700 0 1 0-2.700-2.700M3 13h15.500a2.700 2.700 0 1 1-2.700 2.700M3 17h8"/>',
  nuvem: '<path d="M7 18a4.300 4.300 0 0 1 .3-8.600 6 6 0 0 1 11.500 1.500A3.600 3.600 0 0 1 18.500 18z"/>',
  umid: '<path d="M12 3.500S6 10.500 6 14.700a6 6 0 0 0 12 0C18 10.500 12 3.500 12 3.500z"/>',
  press: '<circle cx="12" cy="12" r="8.500"/><path d="M12 12l3.500-4M7 14.500h.01M17 14.500h.01M12 6.500h.01"/>',
  sol: '<circle cx="12" cy="12" r="4.200"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  lua: '<path d="M19 14.500A7.800 7.800 0 0 1 9.500 5 7.800 7.800 0 1 0 19 14.500z"/>',
  meio: '<path d="M8 4v1.300M3 9.500h1.300M4.500 6l.9.9M11.500 6l-.9.9M5.500 11a3 3 0 1 1 5-2.700M9 19a3.600 3.600 0 0 1 .2-7.200 5 5 0 0 1 9.600 1.200A3 3 0 0 1 18.500 19z"/>',
  raio: '<path d="M7 14a4 4 0 0 1 .4-8 5.500 5.500 0 0 1 10.500 1.300A3.400 3.400 0 0 1 17.500 14M12.500 11.500L9.500 16.500h4l-2.500 4.500"/>',
  nevoa: '<path d="M4 8h16M6 12h12M4 16h16M8 20h8"/>'
};
const svg = k => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = P[k]; return s; };
const ceu = (c, dia) => c >= 95 ? ["raio", "Risco de trovoada"] : c >= 80 ? ["chuva", "Pancadas de chuva"] : c >= 61 ? ["chuva", c >= 65 ? "Chuva forte" : "Chuva"] : c >= 51 ? ["chuva", "Garoa"] : c >= 45 ? ["nevoa", "Nevoeiro"] : c === 3 ? ["nuvem", "Nublado"] : c === 2 ? ["meio", "Parcialmente nublado"] : dia ? ["sol", c ? "Poucas nuvens" : "Céu limpo"] : ["lua", c ? "Poucas nuvens" : "Céu limpo"];

/* ---------- Camadas: [valor, r, g, b, alfa] ---------- */
const CAM = {
  chuva: { nome: "Chuva", un: "mm por hora", c: [[0, 60, 130, 150, 0], [.08, 90, 170, 185, .12], [.5, 82, 176, 196, .55], [2, 48, 122, 200, .74], [5, 88, 82, 196, .8], [10, 236, 178, 64, .84], [20, 232, 84, 52, .88], [40, 186, 28, 92, .92]], t: [0, .5, 2, 5, 10, 20, 40], f: v => num(v, v < 10 ? 1 : 0) },
  temp: { nome: "Temperatura", un: "°C. Em branco, medida", c: [[4, 92, 84, 168, .74], [10, 62, 120, 190, .72], [16, 62, 168, 176, .7], [21, 118, 190, 128, .68], [25, 236, 208, 96, .7], [30, 242, 146, 58, .74], [35, 222, 70, 48, .78], [41, 142, 22, 60, .84]], t: [4, 10, 16, 21, 25, 30, 35, 41], f: v => num(v) + "°" },
  vento: { nome: "Rajada", un: "km/h", c: [[0, 40, 78, 88, .4], [15, 52, 132, 140, .55], [30, 112, 184, 120, .64], [45, 240, 206, 90, .7], [60, 240, 130, 60, .78], [80, 214, 48, 70, .84], [110, 130, 26, 110, .9]], t: [0, 15, 30, 45, 60, 80, 110], f: v => num(v) },
  nuvem: { nome: "Nuvens", un: "% do céu", c: [[0, 180, 200, 205, 0], [25, 190, 206, 210, .1], [60, 206, 218, 220, .42], [100, 232, 238, 238, .8]], t: [0, 25, 50, 75, 100], f: v => num(v) + "%" },
  umid: { nome: "Umidade", un: "% relativa", c: [[25, 176, 98, 50, .78], [45, 214, 170, 92, .68], [60, 176, 190, 140, .58], [80, 66, 150, 160, .66], [100, 30, 84, 150, .8]], t: [25, 45, 60, 80, 100], f: v => num(v) + "%" },
  press: { nome: "Pressão", un: "hPa ao nível do mar", c: [[998, 122, 64, 150, .74], [1005, 84, 106, 186, .66], [1012, 88, 158, 164, .54], [1017, 220, 194, 112, .6], [1022, 226, 128, 66, .72]], t: [998, 1005, 1012, 1017, 1022], f: v => num(v) }
};
const cor = (c, v) => { const s = c.c; if (v <= s[0][0]) return s[0].slice(1); for (let i = 1; i < s.length; i++) if (v <= s[i][0]) { const k = (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return [1, 2, 3, 4].map(j => s[i - 1][j] + (s[i][j] - s[i - 1][j]) * k); } return s[s.length - 1].slice(1); };
for (const c of Object.values(CAM)) {
  c.a = c.c[0][0]; c.b = c.c[c.c.length - 1][0]; c.lut = new Float32Array(2048);
  for (let i = 0; i < 512; i++) { const q = i / 511, x = cor(c, c.a + (c.b - c.a) * (c === CAM.chuva ? q * q : q)); for (let j = 0; j < 4; j++) c.lut[i * 4 + j] = x[j]; }
}

/* ---------- Estado ---------- */
let geo, prev, med, est = [], V = {}, NX, NY, NH, BASE, BW, BH, img;
let modo = "chuva", t = 0, tocando = false, vis = { x: 0, y: 0, s: 1 }, W = 0, H = 0, D = 1;
let ponto = null, sujo = true, sujoCampo = true, vento = true, cidades = true, limites = true;
const N = 168;

async function baixar(lista) {
  const total = lista.reduce((a, x) => a + x[1], 0); let feito = 0;
  return Promise.all(lista.map(async ([u]) => {
    const r = await fetch(u); if (!r.ok) throw Error(u);
    if (!r.body) return r.blob();
    const l = r.body.getReader(), ps = [];
    for (;;) { const { done, value } = await l.read(); if (done) break; ps.push(value); feito += value.length; $("pct").style.width = Math.min(100, feito / total * 100) + "%"; }
    return new Blob(ps);
  }));
}

/* ---------- Projeção (Mercator em pixels da imagem de relevo) ---------- */
const bx = lo => ((lo + 180) / 360 * 2 ** BASE.z - BASE.x0) * 256;
const by = la => ((1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * 2 ** BASE.z - BASE.y0) * 256;
const lonDe = x => (x / 256 + BASE.x0) / 2 ** BASE.z * 360 - 180;
const latDe = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y / 256 + BASE.y0) / 2 ** BASE.z))) * 180 / Math.PI;
const tela = (x, y) => [(x - vis.x) * vis.s + W / 2, (y - vis.y) * vis.s + H / 2];

/* ---------- Campo: grade 28x23 -> malha fina com Catmull-Rom ---------- */
const U = 7; let FW, FH, FX0, FX1, FY0, FY1, pesosX, pesosY, borda, campo = {}, telaCampo, pxCampo;
function pesos(n, total, pos) {
  const idx = new Int16Array(total * 4), w = new Float32Array(total * 4);
  for (let i = 0; i < total; i++) { const p = lim(pos(i), 0, n - 1), k = Math.min(n - 2, Math.floor(p)), f = p - k;
    const c = [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3];
    for (let j = 0; j < 4; j++) { idx[i * 4 + j] = lim(k - 1 + j, 0, n - 1); w[i * 4 + j] = c[j]; } }
  return { idx, w };
}
function preparaCampo() {
  FW = (NX - 1) * U + 1; FH = (NY - 1) * U + 1;
  FX0 = bx(prev.lon0); FX1 = bx(prev.lon0 + prev.d * (NX - 1)); FY0 = by(prev.lat0); FY1 = by(prev.lat0 - prev.d * (NY - 1));
  pesosX = pesos(NX, FW, i => i / U);
  pesosY = pesos(NY, FH, j => (prev.lat0 - latDe(FY0 + (FY1 - FY0) * j / (FH - 1))) / prev.d);
  borda = new Float32Array(FW * FH);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const e = Math.min(i, j, FW - 1 - i, FH - 1 - j) / (U * .8), k = lim(e, 0, 1); borda[j * FW + i] = k * k * (3 - 2 * k); }
  telaCampo = document.createElement("canvas"); telaCampo.width = FW; telaCampo.height = FH; pxCampo = telaCampo.getContext("2d").createImageData(FW, FH);
}
function fino(nome) {
  const a = V[nome], h0 = Math.floor(t), h1 = Math.min(NH - 1, h0 + 1), f = t - h0, n = NX * NY, o0 = h0 * n, o1 = h1 * n;
  const meio = new Float32Array(FW * NY), r = campo[nome] || (campo[nome] = new Float32Array(FW * FH));
  for (let j = 0; j < NY; j++) for (let i = 0; i < FW; i++) { let s = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const q = j * NX + pesosX.idx[k]; s += pesosX.w[k] * (a[o0 + q] * (1 - f) + a[o1 + q] * f); } meio[j * FW + i] = s; }
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { let s = 0; for (let k = j * 4; k < j * 4 + 4; k++) s += pesosY.w[k] * meio[pesosY.idx[k] * FW + i]; r[j * FW + i] = s; }
  return r;
}
const varDe = m => m === "vento" ? "rajada" : m;
function pintaCampo() {
  const c = CAM[modo], a = fino(varDe(modo)), d = pxCampo.data, k = 1 / (c.b - c.a), rz = modo === "chuva";
  for (let i = 0; i < a.length; i++) { const q = (rz ? Math.sqrt(lim((a[i] - c.a) * k, 0, 1)) : lim((a[i] - c.a) * k, 0, 1)) * 511 + .5 << 2, p = i * 4; d[p] = c.lut[q]; d[p + 1] = c.lut[q + 1]; d[p + 2] = c.lut[q + 2]; d[p + 3] = c.lut[q + 3] * 255 * borda[i]; }
  telaCampo.getContext("2d").putImageData(pxCampo, 0, 0);
  fino("u"); fino("v"); iso = null;
}

/* ---------- Isóbaras (marching squares) ---------- */
let iso = null;
function isobaras() {
  const a = campo.press, p = new Path2D(), rot = [], sx = (FX1 - FX0) / (FW - 1), sy = (FY1 - FY0) / (FH - 1);
  for (let n = 996; n <= 1026; n++) { let cont = 0;
    for (let j = 0; j < FH - 1; j += 2) for (let i = 0; i < FW - 1; i += 2) {
      const v = [a[j * FW + i], a[j * FW + i + 2], a[(j + 2) * FW + i + 2], a[(j + 2) * FW + i]], q = [[i, j], [i + 2, j], [i + 2, j + 2], [i, j + 2]], c = [];
      for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; if ((v[k] < n) !== (v[l] < n)) { const f = (n - v[k]) / (v[l] - v[k]); c.push([FX0 + (q[k][0] + (q[l][0] - q[k][0]) * f) * sx, FY0 + (q[k][1] + (q[l][1] - q[k][1]) * f) * sy]); } }
      for (let k = 0; k + 1 < c.length; k += 2) { p.moveTo(...c[k]); p.lineTo(...c[k + 1]); if (cont++ % 70 === 30) rot.push([c[k], n]); }
    } }
  return { p, rot };
}

/* ---------- Sol: noite escurece o mapa e acende as cidades ---------- */
const inicio = () => Date.parse(prev.inicio + ":00Z");
const dataDe = h => new Date(inicio() + h * 36e5);
function altSol(h, lon, lat) {
  const ms = inicio() + (h + 3) * 36e5, d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * Math.PI / 180, L = 280.459 + .98564736 * d + 1.915 * Math.sin(g), l = L * Math.PI / 180, e = .40909;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), H0 = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * Math.PI / 180 - ra, f = lat * Math.PI / 180;
  return Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H0)) * 180 / Math.PI;
}

/* ---------- Desenho ---------- */
const g1 = $("c1").getContext("2d"), g2 = $("c2").getContext("2d"), g3 = $("c3").getContext("2d");
let pMun, pRS, pViz;
const brilho = document.createElement("canvas"); brilho.width = brilho.height = 64;
{ const g = brilho.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,206,140,1)"); q.addColorStop(.35, "rgba(230,140,70,.35)"); q.addColorStop(1, "rgba(200,100,40,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const caminho = l => { const p = new Path2D(); for (const a of l) { for (let i = 0; i < a.length; i += 2) p[i ? "lineTo" : "moveTo"](bx(a[i]), by(a[i + 1])); } return p; };
function fundo() {
  if (sujoCampo) { pintaCampo(); sujoCampo = false; }
  const s = vis.s * D, noite = lim((4 - altSol(t, -53.5, -30)) / 14, 0, 1);
  g1.setTransform(1, 0, 0, 1, 0, 0); g1.fillStyle = "#05141e"; g1.fillRect(0, 0, W * D, H * D);
  g1.setTransform(s, 0, 0, s, (W / 2 - vis.x * vis.s) * D, (H / 2 - vis.y * vis.s) * D);
  g1.imageSmoothingEnabled = true; g1.imageSmoothingQuality = "high";
  g1.drawImage(img, 0, 0, BW, BH);
  if (noite) { g1.fillStyle = `rgba(4,9,20,${noite * .5})`; g1.fillRect(0, 0, BW, BH); }
  if (noite > .05) { g1.globalCompositeOperation = "lighter";
    g1.globalAlpha = noite * .62; for (const m of geo.municipios) { if (m.p < 9000) continue; const r = (2.2 + Math.sqrt(m.p) / 95) * Math.min(1.6, 1.6 / Math.sqrt(vis.s)) * 2.4; g1.drawImage(brilho, m.bx - r, m.by - r, r * 2, r * 2); } g1.globalAlpha = 1;
    g1.globalCompositeOperation = "source-over"; }
  g1.drawImage(telaCampo, FX0 - (FX1 - FX0) / (FW - 1) / 2, FY0 - (FY1 - FY0) / (FH - 1) / 2, (FX1 - FX0) * FW / (FW - 1), (FY1 - FY0) * FH / (FH - 1));
  g1.lineJoin = "round";
  g1.lineWidth = .8 / vis.s; g1.strokeStyle = "rgba(255,255,255,.28)"; g1.stroke(pViz);
  if (limites && vis.s > .75) { g1.lineWidth = .7 / vis.s; g1.strokeStyle = `rgba(255,255,255,${lim((vis.s - .6) * .22, .08, .34)})`; g1.stroke(pMun); }
  g1.lineWidth = 3.4 / vis.s; g1.strokeStyle = "rgba(6,12,14,.5)"; g1.stroke(pRS);
  g1.lineWidth = 1.5 / vis.s; g1.strokeStyle = "rgba(255,255,255,.86)"; g1.stroke(pRS);
  if (modo === "press") { iso = iso || isobaras(); g1.lineWidth = 1.1 / vis.s; g1.strokeStyle = "rgba(255,255,255,.75)"; g1.stroke(iso.p); }
  if (ponto && ponto.m) { g1.lineWidth = 2.2 / vis.s; g1.strokeStyle = "#ff9a5c"; g1.stroke(ponto.m.path); }
}
function rotulos() {
  g3.setTransform(D, 0, 0, D, 0, 0); g3.clearRect(0, 0, W, H); g3.textAlign = "center"; g3.lineJoin = "round";
  if (modo === "press" && iso) { g3.font = `600 13px ${FONTE}`; for (const [q, n] of iso.rot) { const [x, y] = tela(...q); g3.lineWidth = 4; g3.strokeStyle = "rgba(10,18,20,.8)"; g3.strokeText(n, x, y + 4); g3.fillStyle = "#fff"; g3.fillText(n, x, y + 4); } }
  if (!cidades) return;
  const ocup = [], c = CAM[modo], a = V[varDe(modo)], max = estreito() ? 16 : 46; let n = 0;
  if (ponto) { const [x, y] = tela(ponto.x, ponto.y); ocup.push([x - 16, y - 38, x + 16, y + 4]); }
  if (modo === "temp") for (const e of est) {
    const d = medida(e, Math.round(t)); if (!d) continue; const [x, y] = tela(e.x, e.y); if (x < 0 || y < 0 || x > W || y > H || ocup.some(o => x + 22 > o[0] && x - 22 < o[2] && y + 12 > o[1] && y - 12 < o[3])) continue;
    ocup.push([x - 22, y - 12, x + 22, y + 12]); g3.fillStyle = "#fff"; g3.beginPath(); g3.roundRect(x - 19, y - 11, 38, 22, 11); g3.fill(); g3.font = `700 14px ${FONTE}`; g3.fillStyle = "#101918"; g3.fillText(num(d.t) + "°", x + 1, y + 5);
  }
  for (const m of geo.municipios) {
    if (n >= max) break; if (m.p < 26000 / (vis.s * vis.s)) continue;
    const [x, y] = tela(m.bx, m.by); if (estreito() ? x < 34 || y < 150 || x > W - 34 || y > H - 215 : x < (y < 190 ? 370 : y < 600 ? 235 : 40) || y < 34 || x > W - (y < H - 130 ? 430 : 40) || y > H - 130) continue;
    g3.font = `${m.p > 2e5 ? 650 : 500} ${m.p > 1e6 ? 16 : 14}px ${FONTE}`;
    const l = g3.measureText(m.n).width / 2 + 7, q = [x - l, y - 32, x + l, y + 6];
    if (ocup.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) continue;
    ocup.push(q); n++;
    g3.beginPath(); g3.arc(x, y, 2.6, 0, 7); g3.fillStyle = "#fff"; g3.fill(); g3.lineWidth = 1.4; g3.strokeStyle = "#0b1416"; g3.stroke();
    g3.lineWidth = 3.4; g3.strokeStyle = "rgba(8,15,17,.82)"; g3.strokeText(m.n, x, y - 21); g3.fillStyle = "#fff"; g3.fillText(m.n, x, y - 21);
    const v = amostra(a, m.i, t), txt = modo === "chuva" && v < .1 ? "" : c.f(v);
    if (txt) { g3.font = `700 13px ${FONTE}`; g3.strokeText(txt, x, y - 7); g3.fillStyle = "#ffd9bd"; g3.fillText(txt, x, y - 7); }
  }
}

/* ---------- Vento em movimento e temporais ---------- */
let part = [], raios = [];
const nasce = p => { p.x = vis.x + (Math.random() - .5) * W / vis.s; p.y = vis.y + (Math.random() - .5) * H / vis.s; p.v = 20 + Math.random() * 90; };
const noCampo = (a, x, y) => { const i = (x - FX0) / (FX1 - FX0) * (FW - 1), j = (y - FY0) / (FY1 - FY0) * (FH - 1); if (i < 1 || j < 1 || i >= FW - 2 || j >= FH - 2) return null; const k = i | 0, l = j | 0, f = i - k, g = j - l, o = l * FW + k; return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + FW] * (1 - f) + a[o + FW + 1] * f) * g; };
function limpaVento() { g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, W * D, H * D); part.forEach(nasce); if (calmo) setas(); }
function setas() {
  if (!vento) return; g2.setTransform(D, 0, 0, D, 0, 0); g2.strokeStyle = "rgba(255,255,255,.75)"; g2.lineWidth = 1.4; g2.beginPath();
  for (let y = 30; y < H; y += 44) for (let x = 30; x < W; x += 44) { const X = vis.x + (x - W / 2) / vis.s, Y = vis.y + (y - H / 2) / vis.s, u = noCampo(campo.u, X, Y), v = noCampo(campo.v, X, Y); if (u == null) continue; const m = Math.hypot(u, v); if (m < 1) continue; const l = 5 + Math.min(12, m / 3), a = u / m, b = -v / m; g2.moveTo(x - a * l, y - b * l); g2.lineTo(x + a * l, y + b * l); g2.lineTo(x + a * l - (a * 5 + b * 4), y + b * l - (b * 5 - a * 4)); }
  g2.stroke();
}
function sopra(dt) {
  g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = "destination-in"; g2.fillStyle = `rgba(0,0,0,${Math.pow(.92, dt)})`; g2.fillRect(0, 0, W * D, H * D); g2.globalCompositeOperation = "source-over";
  g2.setTransform(D, 0, 0, D, 0, 0);
  if (vento) { const k = .055 * dt, niv = [new Path2D(), new Path2D(), new Path2D()];
    for (const p of part) { const u = noCampo(campo.u, p.x, p.y); if ((p.v -= dt) < 0 || u == null) { nasce(p); continue; } const v = noCampo(campo.v, p.x, p.y), [x, y] = tela(p.x, p.y); p.x += u * k / vis.s; p.y -= v * k / vis.s; const [X, Y] = tela(p.x, p.y); if (X < 0 || Y < 0 || X > W || Y > H) { nasce(p); continue; } const m = Math.hypot(u, v), q = niv[m < 10 ? 0 : m < 24 ? 1 : 2]; q.moveTo(x, y); q.lineTo(X, Y); }
    g2.lineCap = "round"; niv.forEach((q, i) => { g2.lineWidth = [1, 1.3, 1.8][i]; g2.strokeStyle = `rgba(255,255,255,${[.34, .58, .85][i]})`; g2.stroke(q); }); }
  if (modo === "chuva" || modo === "nuvem") {
    const h = Math.round(t), n = NX * NY; if (Math.random() < .10 * dt) { const i = Math.random() * n | 0; if (V.cod[h * n + i] >= 95) raios.push({ x: bx(prev.lon0 + (i % NX + Math.random() - .5) * prev.d), y: by(prev.lat0 - ((i / NX | 0) + Math.random() - .5) * prev.d), v: 6 }); }
    raios = raios.filter(r => { const [x, y] = tela(r.x, r.y), R = 13 * Math.min(2, Math.sqrt(vis.s) + .4), g = g2.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,246,214,${r.v / 6})`); g.addColorStop(1, "rgba(255,226,150,0)"); g2.fillStyle = g; g2.fillRect(x - R, y - R, R * 2, R * 2); return (r.v -= dt) > 0; });
  }
}

/* ---------- Medições dos aeroportos ---------- */
const horaAgora = () => Math.floor((Date.now() - 3 * 36e5 - inicio()) / 36e5);
const PERTO = 25; // km: além disso a medição não representa o lugar
function estacaoDe(lon, lat) { let r = null, w = PERTO; for (const e of est) { const d = Math.hypot((e.lat - lat) * 111.2, (e.lon - lon) * 111.2 * Math.cos(lat * Math.PI / 180)); if (d <= w) { w = d; r = e; } } return r; }
// Na hora atual aceita o último boletim, de até 2 horas antes; nas demais, só o da própria hora.
function medida(e, h) { if (!e) return null; for (let k = h; k >= h - (h === horaAgora() ? 2 : 0); k--) if (k in e.s) return { h: k, t: e.s[k] }; return null; }

/* ---------- Leitura de pontos ---------- */
function indice(lon, lat) { const x = lim((lon - prev.lon0) / prev.d, 0, NX - 1.001), y = lim((prev.lat0 - lat) / prev.d, 0, NY - 1.001), i = x | 0, j = y | 0, f = x - i, g = y - j, o = j * NX + i; return { o: [o, o + 1, o + NX, o + NX + 1], w: [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], p: Math.round(y) * NX + Math.round(x) }; }
const naHora = (a, q, h) => { const b = h * NX * NY; return a[b + q.o[0]] * q.w[0] + a[b + q.o[1]] * q.w[1] + a[b + q.o[2]] * q.w[2] + a[b + q.o[3]] * q.w[3]; };
const amostra = (a, q, h) => { const k = Math.floor(h), f = h - k, x = naHora(a, q, k); return f ? x + (naHora(a, q, Math.min(NH - 1, k + 1)) - x) * f : x; };
const SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], SEML = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

function escolher(lon, lat, m, voar) {
  const x = bx(lon), y = by(lat);
  if (!m) { g1.setTransform(1, 0, 0, 1, 0, 0); m = geo.municipios.find(q => x >= q.cx[0] && x <= q.cx[2] && y >= q.cx[1] && y <= q.cx[3] && g1.isPointInPath(q.path, x, y)); }
  const q = indice(lon, lat), serie = n => Array.from({ length: NH }, (_, h) => naHora(V[n], q, h));
  const es = estacaoDe(lon, lat);
  ponto = { x, y, lon, lat, m, q, es, s: { temp: serie("temp"), chuva: serie("chuva"), rajada: serie("rajada"), umid: serie("umid"), nuvem: serie("nuvem"), press: serie("press") } };
  ponto.s.real = ponto.s.temp.map((v, h) => es && h in es.s ? es.s[h] : v);
  $("lugar").textContent = m ? m.n : `Ponto ${num(-lat, 2)}° S, ${num(-lon, 2)}° O`;
  if (voar) voa(x, y, Math.max(vis.s, estreito() ? 1.5 : 1.9));
  dias(); agora(); sujo = true;
}
// "Hoje" é o dia real, mesmo que o arquivo seja de ontem
const diaCurto = d => Math.floor((Date.now() - 3 * 36e5 - inicio()) / 864e5) === d ? "Hoje" : SEM[dataDe(d * 24).getUTCDay()];
function dias() {
  const s = ponto.s, lista = []; for (let d = 0; d < NH / 24; d++) { const f = n => s[n].slice(d * 24, d * 24 + 24); const cs = Array.from({ length: 12 }, (_, k) => V.cod[(d * 24 + 8 + k) * NX * NY + ponto.q.p]); lista.push({ d, a: Math.min(...f("real")), b: Math.max(...f("real")), mm: f("chuva").reduce((x, y) => x + y, 0), c: Math.max(...cs) }); }
  const A = Math.min(...lista.map(l => l.a)), B = Math.max(...lista.map(l => l.b)), R = B - A || 1; ponto.dias = lista;
  $("dias").replaceChildren(...lista.map(l => { const b = el("button"), w = (l.b - l.a) / R * 100, p = (l.a - A) / R * 100, r = el("span", null, "r"), i = el("i"); i.style.cssText = `left:${p}%;width:${w}%;--w:${1e4 / w}%;--p:${w > 99.9 ? 0 : p / (100 - w) * 100}%`; r.append(i);
    const [ic, tx] = ceu(l.c, true); b.append(el("b", diaCurto(l.d)), svg(ic), el("em", num(l.a) + "°"), r, el("em", num(l.b) + "°", "x"), el("small", l.mm < .1 ? "seco" : num(l.mm, l.mm < 10 ? 1 : 0) + " mm"));
    b.setAttribute("aria-label", `${SEML[dataDe(l.d * 24).getUTCDay()]}: ${tx}, mínima ${num(l.a)} graus, máxima ${num(l.b)} graus, ${num(l.mm, 1)} milímetros de chuva`); b.dataset.d = l.d; b.onclick = () => { para(); vai(l.d * 24 + 15); }; return b; }));
}
let ultima = -1;
function agora() {
  const h = Math.round(t), d = dataDe(h), H2 = String(d.getUTCHours()).padStart(2, "0") + ":00", dl = `${SEML[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  $("hora").textContent = H2; $("dia").textContent = dl; $("h").value = h; $("h").setAttribute("aria-valuetext", dl + ", " + H2);
  if (!ponto) return; const s = ponto.s, dia = altSol(h, ponto.lon, ponto.lat) > -.8, [ic, tx] = ceu(V.cod[h * NX * NY + ponto.q.p], dia), k = ponto.dias[h / 24 | 0];
  $("quando").textContent = `${dl}, ${H2}`; $("ico").replaceChildren(svg(ic)); const md = medida(ponto.es, h); $("grau").textContent = num(md ? md.t : s.temp[h]) + "°";
  $("origem").replaceChildren(...(md ? [el("b", "Medido"), ` às ${String(dataDe(md.h).getUTCHours()).padStart(2, "0")}:00, ${ponto.es.nome}. O modelo previa ${num(s.temp[md.h])}°. Os demais números são previsão.`] : [el("b", "Previsto"), " pelo modelo europeu para esta hora."])); $("ceu").textContent = tx; $("faixa").textContent = `Mín. ${num(k.a)}°, máx. ${num(k.b)}°`;
  const u = naHora(V.u, ponto.q, h), v = naHora(V.v, ponto.q, h), vel = Math.hypot(u, v), rumo = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"][Math.round(((Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360) / 45) % 8];
  $("dados").replaceChildren(...[["Chuva", num(s.chuva[h], 1) + " mm/h"], ["Nuvens", num(s.nuvem[h]) + "%"], ["Umidade", num(s.umid[h]) + "%"], ["Vento " + rumo, num(vel) + " km/h"], ["Rajada", num(s.rajada[h]) + " km/h"], ["Pressão", num(s.press[h]) + " hPa"]].map(([a, b]) => { const x = el("div"); x.append(el("dt", a), el("dd", b)); return x; }));
  for (const b of $("dias").children) b.setAttribute("aria-current", String(+b.dataset.d === (h / 24 | 0)));
  grafico(); if (ultima !== h) { ultima = h; marcas(h); }
}
function marcas(h) {
  const top = (n, sinal) => { let r, w = -1e9; for (const m of geo.municipios) { const v = naHora(V[n], m.i, h) * sinal; if (v > w) { w = v; r = m; } } return [r, w * sinal]; };
  const q = [["Mais quente", ...top("temp", 1), v => num(v, 1) + " °C", "temp"], ["Mais frio", ...top("temp", -1), v => num(v, 1) + " °C", "temp"], ["Rajada mais forte", ...top("rajada", 1), v => num(v) + " km/h", "vento"], ["Chuva mais forte", ...top("chuva", 1), v => num(v, 1) + " mm/h", "chuva"]];
  $("marcas").replaceChildren(...q.map(([a, m, v, f, c]) => { const seco = c === "chuva" && v < .1, b = el("button"), e = el("div"); e.append(el("span", a), document.createTextNode(seco ? "Sem chuva prevista" : m.n)); b.append(e, el("strong", seco ? "–" : f(v))); b.onclick = () => { trocaModo(c); manual = true; if (!seco) escolher(m.x, m.y, m, true); }; return b; }));
}
function ajusta(c) { const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
function grafico() {
  const c = $("grafico"); if (!c.clientWidth || !ponto) return; const [g, w] = ajusta(c), s = ponto.s, X = i => i / (NH - 1) * w, f = `13px ${FONTE}`; g.font = f;
  const todos = [...s.temp, ...s.real], A0 = Math.min(...todos), B0 = Math.max(...todos), A = Math.min(...s.temp), B = Math.max(...s.temp), yT = v => 78 - (v - A0) / (B0 - A0 || 1) * 56, mR = Math.max(4, ...s.chuva), mV = Math.max(40, ...s.rajada), yV = v => 172 - v / mV * 34;
  g.fillStyle = "rgba(0,0,0,.2)"; for (let d = 0; d < 7; d++) { g.fillRect(X(d * 24 - 5), 14, X(11), 160); }
  g.fillStyle = "#b3beb8"; for (let d = 0; d < 7; d++) g.fillText(SEM[dataDe(d * 24).getUTCDay()], X(d * 24 + 5), 191);
  const gr = g.createLinearGradient(0, 22, 0, 82); gr.addColorStop(0, "#f0733f"); gr.addColorStop(.55, "#f1cf66"); gr.addColorStop(1, "#59b3b8");
  const lin = (a, y) => { g.beginPath(); a.forEach((v, i) => g[i ? "lineTo" : "moveTo"](X(i), y(v))); }; g.lineJoin = "round"; g.lineWidth = 2.2; g.strokeStyle = gr; lin(s.temp, yT); g.stroke();
  g.fillStyle = "#7fc4d8"; s.chuva.forEach((v, i) => { if (v > .05) { const h = Math.max(1.5, Math.sqrt(v / mR) * 34); g.fillRect(X(i) - w / NH / 2, 126 - h, Math.max(1, w / NH - .4), h); } });
  g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 126.5); g.lineTo(w, 126.5); g.moveTo(0, 172.5); g.lineTo(w, 172.5); g.stroke();
  g.strokeStyle = "#d8dfda"; g.lineWidth = 1.4; lin(s.rajada, yV); g.stroke();
  const roto = (i, v, txt, y) => { g.fillStyle = "#f1f4ef"; g.textAlign = X(i) < 20 ? "left" : X(i) > w - 20 ? "right" : "center"; g.fillText(txt, X(i), y); g.textAlign = "left"; };
  if (ponto.es) { g.fillStyle = "#fff"; for (const [h, v] of Object.entries(ponto.es.s)) { g.beginPath(); g.arc(X(+h), yT(v), 1.8, 0, 7); g.fill(); } }
  const iB = s.temp.indexOf(B), iA = s.temp.indexOf(A), iR = s.rajada.indexOf(Math.max(...s.rajada)); roto(iB, B, num(B) + "°", yT(B) - 6); roto(iA, A, num(A) + "°", yT(A) + 14); roto(iR, 0, num(s.rajada[iR]) + " km/h", Math.max(140, yV(s.rajada[iR]) - 4));
  g.strokeStyle = "#ff9a5c"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(t), 14); g.lineTo(X(t), 174); g.stroke(); g.fillStyle = "#ff9a5c"; g.beginPath(); g.arc(X(t), yT(amostra(V.temp, ponto.q, t)), 4.5, 0, 7); g.fill();
}
let media;
function trilho() {
  const [g, w, h] = ajusta($("mini")), P0 = 8, L = w - 16, X = i => P0 + i / (NH - 1) * L; if (!L) return;
  if (!media) { media = []; for (let k = 0; k < NH; k++) { let s = 0; for (const m of geo.municipios) s += naHora(V.chuva, m.i, k); media.push(s / geo.municipios.length); } }
  for (let i = 0; i < NH; i++) { g.fillStyle = altSol(i, -53.5, -30) > 0 ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.03)"; g.fillRect(X(i) - L / NH / 2, 0, L / NH + .5, h); }
  const m = Math.max(1, ...media); g.fillStyle = "#7fc4d8"; media.forEach((v, i) => { const q = Math.sqrt(v / m) * (h - 8); if (v > .01) g.fillRect(X(i) - L / NH / 2, h - q, Math.max(1, L / NH - .5), q); });
  g.fillStyle = "rgba(255,255,255,.4)"; for (let d = 1; d < 7; d++) g.fillRect(X(d * 24), 0, 1, h);
}
function legenda() {
  const c = CAM[modo], p = v => { const q = (v - c.a) / (c.b - c.a); return (modo === "chuva" ? Math.sqrt(q) : q) * 100; }; $("ln").textContent = c.nome; $("lu").textContent = c.un;
  $("barra").style.background = `linear-gradient(90deg,${c.c.map(s => `rgba(${s[1]},${s[2]},${s[3]},${Math.min(1, s[4] + .2)}) ${p(s[0])}%`).join()})`;
  let ult = -99; const T = c.t.filter((v, i) => { const q = p(v), ok = i === 0 || i === c.t.length - 1 || (q - ult > 17 && 100 - q > 17); if (ok) ult = q; return ok; });
  $("ticks").replaceChildren(...T.map(v => { const s = el("span", modo === "chuva" ? num(v, v % 1 ? 1 : 0) : num(v)); s.style.left = p(v) + "%"; return s; }));
}

/* ---------- Movimento da câmera ---------- */
const minS = () => Math.max(W / BW, H / BH, .3), prende = () => { vis.s = lim(vis.s, minS(), 9); vis.x = lim(vis.x, W / 2 / vis.s, BW + (estreito() ? 0 : 380 - W / 2 - 0) / vis.s - (estreito() ? W / 2 / vis.s : 0)); vis.y = lim(vis.y, H / 2 / vis.s, BH + (110 - H / 2) / vis.s); };
let voo = null, tLimpa = 0;
const mexeu = () => { prende(); sujo = true; g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, W * D, H * D); clearTimeout(tLimpa); tLimpa = setTimeout(limpaVento, 90); };
const desloc = () => estreito() ? [0, -10] : [-90, -50];
function voa(x, y, s) { const [a, b] = desloc(); const alvo = { x: x - a / s, y: y - b / s, s }; if (calmo) { vis = alvo; mexeu(); return; } voo = { de: { ...vis }, para: alvo, t0: performance.now() }; }
function zoomEm(k, x = W / 2, y = H / 2) { voo = null; const a = vis.x + (x - W / 2) / vis.s, b = vis.y + (y - H / 2) / vis.s; vis.s = lim(vis.s * k, minS(), 9); vis.x = a - (x - W / 2) / vis.s; vis.y = b - (y - H / 2) / vis.s; mexeu(); }
function estado() { const x0 = bx(-57.65), x1 = bx(-49.69), y0 = by(-27.08), y1 = by(-33.76), e = estreito(), w = W - (e ? 20 : 620), h = H - (e ? 380 : 170); voa((x0 + x1) / 2, (y0 + y1) / 2, Math.max(minS(), Math.min(w / (x1 - x0), h / (y1 - y0)))); }

const local = e => { const q = host.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
let manual = false, ativo = "tela" in opc;
const mapa = $("mapa"), ded = new Map(); let ini = null;
mapa.addEventListener("pointerdown", e => { mapa.setPointerCapture(e.pointerId); const p = local(e); ativo = true; ded.set(e.pointerId, p); voo = null; ini = ded.size === 1 ? { x: p[0], y: p[1], m: false } : { m: true }; mapa.classList.add("puxa"); $("achados").hidden = true; });
mapa.addEventListener("pointermove", e => { const a = ded.get(e.pointerId); if (!a) return; const n = local(e);
  if (ded.size === 1) { if (!ini.m && Math.hypot(n[0] - ini.x, n[1] - ini.y) < 6) return; ini.m = true; vis.x -= (n[0] - a[0]) / vis.s; vis.y -= (n[1] - a[1]) / vis.s; ded.set(e.pointerId, n); mexeu(); }
  else { const o = [...ded].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]); vis.x -= (n[0] - a[0]) / 2 / vis.s; vis.y -= (n[1] - a[1]) / 2 / vis.s; ded.set(e.pointerId, n); zoomEm(d1 / (d0 || 1), (n[0] + o[0]) / 2, (n[1] + o[1]) / 2); } });
const solta = e => { if (!ded.delete(e.pointerId)) return; if (!ded.size) { mapa.classList.remove("puxa"); if (e.type === "pointerup" && !ini.m) toca(...local(e)); } else ini = { m: true }; };
mapa.addEventListener("pointerup", solta); mapa.addEventListener("pointercancel", solta);
mapa.addEventListener("wheel", e => { if (!ativo && !e.ctrlKey) return; e.preventDefault(); const p = local(e); zoomEm(Math.exp(-lim(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0022), ...p); }, { passive: false });
function toca(x, y) { const a = vis.x + (x - W / 2) / vis.s, b = vis.y + (y - H / 2) / vis.s; if (a < FX0 || a > FX1 || b < FY0 || b > FY1) return; manual = true; escolher(lonDe(a), latDe(b)); }
mapa.addEventListener("keydown", e => { const p = 60 / vis.s, k = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key]; if (k) { e.preventDefault(); voo = null; vis.x += k[0]; vis.y += k[1]; mexeu(); } else if (e.key === "+" || e.key === "=") zoomEm(1.4); else if (e.key === "-") zoomEm(1 / 1.4); else if (e.key === "Enter") toca(W / 2, H / 2); else if (e.key === " ") { e.preventDefault(); $("play").click(); } });
if (!("tela" in opc)) host.addEventListener("pointerleave", () => { if (!ded.size) ativo = false; }); // na página, a roda volta a rolar o texto
$("mais").onclick = () => zoomEm(1.5); $("menos").onclick = () => zoomEm(1 / 1.5); $("todo").onclick = estado;

/* ---------- Tempo ---------- */
const icPlay = () => { $("play").innerHTML = tocando ? '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>'; $("play").setAttribute("aria-label", tocando ? "Pausar animação" : "Animar a previsão"); };
const para = () => { tocando = false; icPlay(); };
function vai(h) { t = lim(h, 0, NH - 1); sujoCampo = sujo = true; agora(); if (calmo) requestAnimationFrame(() => requestAnimationFrame(limpaVento)); }
$("play").onclick = () => { tocando = !tocando; if (tocando && t >= NH - 1) vai(0); if (!tocando) vai(Math.round(t)); icPlay(); };
$("h").addEventListener("input", e => { para(); vai(+e.target.value); });
$("grafico").addEventListener("pointerdown", e => { const m = q => { const r = $("grafico").getBoundingClientRect(); para(); vai(Math.round((q.clientX - r.left) / r.width * (NH - 1))); }; m(e); $("grafico").onpointermove = q => q.buttons && m(q); });

/* ---------- Camadas, busca, painel ---------- */
function trocaModo(m) { modo = m; sujoCampo = sujo = true; legenda(); for (const b of $("modos").children) b.setAttribute("aria-pressed", String(b.dataset.m === m)); }
$("modos").append(...["chuva", "temp", "vento", "nuvem", "umid", "press"].map(m => { const b = el("button"); b.dataset.m = m; b.append(svg(m), { vento: "Vento" }[m] || CAM[m].nome); b.onclick = () => trocaModo(m); return b; }));
$("liga").append(...[["Fluxo do vento", () => vento, v => { vento = v; limpaVento(); }], ["Cidades", () => cidades, v => { cidades = v; }], ["Municípios", () => limites, v => { limites = v; }]].map(([n, le, poe]) => { const b = el("button", n); b.append(el("i")); b.setAttribute("aria-pressed", String(le())); b.onclick = () => { poe(!le()); b.setAttribute("aria-pressed", String(le())); sujo = true; }; return b; }));
const semAc = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); let sel = 0;
function busca() { const q = semAc($("busca").value.trim()), u = $("achados"); if (!q) { u.hidden = true; $("busca").setAttribute("aria-expanded", "false"); return; }
  const r = geo.municipios.filter(m => m.b.includes(q)).sort((a, b) => (b.b.startsWith(q) - a.b.startsWith(q)) || b.p - a.p).slice(0, 6); sel = 0;
  u.replaceChildren(...(r.length ? r.map((m, i) => { const b = el("button", m.n); b.append(el("span", num(amostra(V.temp, m.i, t)) + "°")); b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(!i)); b.onclick = () => { $("busca").value = ""; busca(); manual = true; escolher(m.x, m.y, m, true); }; return b; }) : [el("li", "Nenhuma cidade gaúcha com esse nome.")])); u.hidden = false; $("busca").setAttribute("aria-expanded", "true"); }
$("busca").addEventListener("input", busca);
$("busca").addEventListener("keydown", e => { const b = [...$("achados").querySelectorAll("button")]; if (e.key === "Escape") { $("busca").value = ""; busca(); } else if (b.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : b.length - 1)) % b.length; b.forEach((x, i) => x.setAttribute("aria-selected", String(i === sel))); } else if (e.key === "Enter" && b[sel]) { b[sel].click(); $("busca").blur(); } });
$("cabeca").onclick = () => { if (!estreito()) return; const a = $("painel").classList.toggle("abre"); $("cabeca").setAttribute("aria-expanded", String(a)); grafico(); };

/* ---------- Laço ---------- */
function mede() { W = host.clientWidth; H = host.clientHeight; D = Math.min(2, devicePixelRatio || 1); for (const c of [$("c1"), $("c2"), $("c3")]) { c.width = W * D; c.height = H * D; } part = calmo ? [] : Array.from({ length: Math.min(3200, Math.round(W * H / (estreito() ? 420 : 380))) }, () => ({})); prende(); limpaVento(); sujo = true; trilho(); grafico(); }
let ant = 0, uh = -1, naTela = true;
new IntersectionObserver(l => { naTela = l[l.length - 1].isIntersecting; }).observe(host);
function laco(q) {
  if (!naTela) { ant = q; requestAnimationFrame(laco); return; }
  const dt = Math.min(3, (q - ant) / 16.7 || 1); ant = q;
  if (voo) { const k = lim((q - voo.t0) / 900, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, a = voo.de, b = voo.para; vis.s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * e); vis.x = a.x + (b.x - a.x) * e; vis.y = a.y + (b.y - a.y) * e; if (k === 1) voo = null; mexeu(); }
  if (tocando) { t += dt * .055; if (t >= NH - 1) { t = NH - 1; para(); } sujoCampo = sujo = true; const h = Math.round(t); if (h !== uh) { uh = h; agora(); } }
  if (sujo) { sujo = false; fundo(); rotulos(); if (ponto) { const [x, y] = tela(ponto.x, ponto.y); $("pino").style.transform = `translate(${x}px,${y}px)`; } }
  if (!calmo) sopra(dt);
  requestAnimationFrame(laco);
}

/* ---------- PANDORA GPS: abre na cidade do visitante, se for gaúcha e ele ainda não tiver escolhido outra ---------- */
function segueRegiao() {
  const vai = a => {
    if (manual || !a || !a.cidade || !["RS", "RIO GRANDE DO SUL"].includes(String(a.estado || "").toUpperCase())) return;
    const n = semAc(String(a.cidade)), m = geo.municipios.find(q => q.b === n); if (m && !(ponto && ponto.m === m)) escolher(m.x, m.y, m, true);
  };
  try { vai(JSON.parse(localStorage.getItem("pandora_regiao") || "null")); } catch { /* sem armazenamento: fica em Porto Alegre */ }
  document.addEventListener("pandora:regiao", e => vai(e.detail && e.detail.atual));
}

(async () => {
  const base = opc.base || "", pm = fetch(opc.medicao || "medicao.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const [a, b, c] = await baixar([[base + "geo.json", 467000], [opc.previsao || "previsao.json", 2890000], [base + "relevo.jpg", 700000]]);
  geo = JSON.parse(await a.text()); prev = JSON.parse(await b.text()); med = await pm || { estacoes: {} }; // sem medição, vale a previsão
  if (!("exemplo" in opc) && horaAgora() >= 48) throw Error("Previsão desatualizada: " + prev.inicio);
  img = new Image(); img.src = URL.createObjectURL(new Blob([c], { type: "image/jpeg" })); await img.decode();
  BASE = geo.relevo; BW = BASE.nx * 256; BH = BASE.ny * 256; NX = prev.nx; NY = prev.ny; NH = prev.horas;
  for (const [n, v] of Object.entries(prev.vars)) { const s = atob(v.b), o = new Float32Array(s.length); for (let i = 0; i < s.length; i++) { const q = s.charCodeAt(i); o[i] = n === "chuva" ? (q / 40) ** 2 : q * v.k + v.o; } V[n] = o; }
  est = Object.values(med.estacoes).map(e => { const s = {}; for (const [q, v] of Object.entries(e.h)) { const h = (Date.parse(q + ":00Z") - inicio()) / 36e5; if (h >= 0 && h < NH) s[h] = v; } return { nome: e.nome, lat: e.lat, lon: e.lon, x: bx(e.lon), y: by(e.lat), s }; });
  preparaCampo(); pMun = new Path2D();
  for (const m of geo.municipios) { m.bx = bx(m.x); m.by = by(m.y); m.i = indice(m.x, m.y); m.b = semAc(m.n); m.path = caminho(m.g); pMun.addPath(m.path); m.cx = [1e9, 1e9, -1e9, -1e9]; for (const r of m.g) for (let i = 0; i < r.length; i += 2) { const x = bx(r[i]), y = by(r[i + 1]); m.cx = [Math.min(m.cx[0], x), Math.min(m.cx[1], y), Math.max(m.cx[2], x), Math.max(m.cx[3], y)]; } }
  pRS = caminho(geo.rs); pViz = caminho([...geo.viz, ...geo.sc]);
  $("nomes").replaceChildren(...Array.from({ length: 7 }, (_, d) => { const n = diaCurto(d); return el("span", n + (n !== "Hoje" && host.clientWidth > 1300 ? " " + dataDe(d * 24).getUTCDate() : "")); }));
  const k = new Date(prev.coleta + ":00Z"), f = $("fonte"), l = el("a", "ECMWF"), l2 = el("a", "CC BY 4.0"); l.href = "https://www.ecmwf.int/en/forecasts/datasets/open-data"; l2.href = "https://creativecommons.org/licenses/by/4.0/deed.pt-br";
  f.append("Previsão do modelo europeu IFS, do ", l, " (", l2, `), baixada em ${k.getUTCDate()}/${k.getUTCMonth() + 1} às ${prev.coleta.slice(11)} (Brasília), recortada e interpolada: o original vem de 3 em 3 horas e, no fim da semana, de 6 em 6. Temperatura medida: boletins METAR dos aeroportos, válida até ${PERTO} km deles; no gráfico, são os pontos brancos. Não é radar nem alerta oficial. O risco de trovoada é uma estimativa. O traço fino do gráfico é a rajada. Mapa: IBGE, Natural Earth e Mapzen Terrain Tiles.`);
  t = lim(horaAgora(), 0, NH - 1);
  icPlay(); trocaModo("chuva"); vis = { x: bx(-52.6), y: by(-30.3), s: 1 }; mede();
  const poa = geo.municipios[0]; vis.s = estreito() ? .95 : 1.35; const [ox, oy] = desloc(); vis.x = poa.bx - (estreito() ? 60 : 190) / vis.s - ox / vis.s; vis.y = poa.by - oy / vis.s; prende();
  escolher(poa.x, poa.y, poa); limpaVento(); segueRegiao(); $("carga").remove();
  new ResizeObserver(() => { if (host.clientWidth !== W || host.clientHeight !== H) mede(); }).observe(host); if (document.fonts) document.fonts.ready.then(() => { sujo = true; grafico(); });
  requestAnimationFrame(laco);
})().catch(e => { console.error(e); $("carga").firstElementChild.textContent = "A previsão não está disponível agora. Tente de novo mais tarde."; });
}
