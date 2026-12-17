/* js/investidor/jogo.js
   INVESTIDOR IDLE: jogo de investimentos "idle" (renda fixa, mercado, reserva de emergência, quiz, conquistas e aposentadoria).
   Veio de um HTML pronto e foi encaixado sem mudar a jogabilidade: roda dentro de um Shadow DOM (o CSS e os ids dele
   não vazam para os outros jogos e vice-versa), só liga o relógio enquanto a tela está aberta e usa a opção de som
   geral do projeto (js/audio/gerenciador.js). O progresso fica em localStorage ("jogo-investimentos-v1").
   A tela de escolha (js/tela-inicial/menu.js) chama abrirInvestidor(). Os textos do jogo ficam em português.
*/

const INVESTIDOR_CSS = `
:host{display:block;--bg:#f3f6f1;--card:#fff;--tx:#1b2a1f;--mut:#6a766d;--ac:#1f9d55;--ac2:#e5f4ea;--bd:#dce3da;--warn:#c0392b;--gold:#b8860b}
@media (prefers-color-scheme:dark){:host(:not([data-theme="light"])){--bg:#0e1611;--card:#17221b;--tx:#e8f1ea;--mut:#93a597;--ac:#3ddc84;--ac2:#1d3326;--bd:#27382d;--warn:#ff6b5b;--gold:#e6c35c}}
:host([data-theme="dark"]){--bg:#0e1611;--card:#17221b;--tx:#e8f1ea;--mut:#93a597;--ac:#3ddc84;--ac2:#1d3326;--bd:#27382d;--warn:#ff6b5b;--gold:#e6c35c}
*{box-sizing:border-box}
:host{background:var(--bg);color:var(--tx)}
.inv{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--tx);padding:12px;max-width:720px;margin:0 auto;min-height:100%}
h1{font-size:18px;margin:4px 0 10px;display:flex;justify-content:space-between;align-items:center}
.card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:12px;margin-bottom:10px}
.money{font-size:34px;font-weight:800;color:var(--ac);letter-spacing:-1px}
.sub{color:var(--mut);font-size:13px}
#work{width:100%;margin-top:10px;padding:16px;font-size:17px;font-weight:700;border:0;border-radius:12px;--p:100%;background:var(--ac);background:linear-gradient(to right,var(--ac) var(--p),color-mix(in srgb,var(--ac) 40%,#000) var(--p));color:#fff;cursor:pointer;transition:transform .08s}
#work:active{transform:scale(.97)}
#work.cd{cursor:not-allowed}
#work.cd:active{transform:none}
#ev{display:none;padding:8px 12px;border-radius:10px;font-weight:600;font-size:14px;margin-bottom:10px}
#ev.up{display:block;background:var(--ac2);color:var(--ac)}
#ev.down{display:block;background:rgba(192,57,43,.15);color:var(--warn)}
.row{display:flex;gap:6px;margin-bottom:8px}
.seg{flex:1;padding:8px;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:10px;font-weight:600;cursor:pointer}
.seg.on{background:var(--ac);color:#fff;border-color:var(--ac)}
.item{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--card);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:10px;margin-bottom:8px;cursor:pointer}
.item:disabled{opacity:.45;cursor:not-allowed}
.item .ic{font-size:26px;width:36px;text-align:center}
.item .in{flex:1;min-width:0}
.item b{display:block;font-size:15px}
.item small{color:var(--mut);font-size:12px}
.item .co{font-weight:700;color:var(--ac);white-space:nowrap;font-size:14px}
.item .ow{font-size:20px;font-weight:800;min-width:34px;text-align:right}
h2{font-size:14px;margin:14px 0 8px;color:var(--mut);text-transform:uppercase;letter-spacing:.5px}
.pres{width:100%;padding:12px;border-radius:12px;border:1px dashed var(--gold);background:transparent;color:var(--gold);font-weight:700;cursor:pointer}
.pres:disabled{opacity:.4;cursor:not-allowed}
#chart{width:100%;height:150px;display:block;margin-top:8px}
.mk{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:10px;margin-bottom:8px}
.mk .top{display:flex;justify-content:space-between;align-items:baseline}
.mk .btns{display:flex;gap:6px;margin-top:8px}
.mk .btns button{flex:1;padding:9px 4px;border-radius:8px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font-weight:600;font-size:12px;cursor:pointer}
.mk .btns button:disabled{opacity:.4;cursor:not-allowed}
.gain{color:var(--ac)}.loss{color:var(--warn)}
.stk{position:sticky;top:0;z-index:5;background:var(--bg);padding:6px 0 4px;margin-bottom:4px}
#bm{text-align:center;font-weight:800;color:var(--ac);font-size:15px;padding-bottom:6px}
.tabs{display:flex;gap:6px}
.tabs .tb{flex:1;padding:10px 4px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font-weight:700;font-size:13px;cursor:pointer}
.tabs .tb.on{background:var(--ac);color:#fff;border-color:var(--ac)}
.tp{display:none}.tp.on{display:block}
.mc{width:100%;height:80px;display:block;margin-top:6px}
.gear{background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:6px 10px;font-size:16px;cursor:pointer;color:var(--tx)}
.cb{flex:1;padding:11px 6px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font-weight:600;cursor:pointer;font-size:13px}
@keyframes fl{to{transform:translate(-50%,-190%);opacity:0}}
.foot{display:flex;justify-content:space-between;gap:8px;margin-top:14px}
.foot button{background:none;border:0;color:var(--mut);font-size:12px;cursor:pointer;text-decoration:underline}
`;

const INVESTIDOR_HTML = `<div class="inv">
<div id="cfgp" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:20;overflow:auto">
 <div class="card" style="max-width:520px;margin:16px auto;width:calc(100% - 24px)">
  <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">⚙️ Configurações</b><button class="gear" id="cfgx">✕</button></div>
  <h2>Som</h2>
  <div class="sub">Para ligar ou desligar o som de todos os jogos, use o botão OPÇÕES.</div>
  <div class="sub" style="margin-top:6px">Volume</div><input type="range" id="vol" min="0" max="100" value="100" style="width:100%">
  <h2>Aparência</h2>
  <div class="row"><button class="cb" id="th2">Alternar tema claro/escuro</button></div>
  <h2>Progresso</h2>
  <div class="row"><button class="cb" id="sv">💾 Salvar agora</button><button class="cb" id="cgtop">⬆️ Ir ao início</button></div>
  <div class="row"><button class="cb" id="rs_a">🔄 Reiniciar partida</button></div>
  <div class="sub" style="margin-bottom:8px">Reiniciar apaga dinheiro, investimentos e Legado, mas mantém conquistas e recorde.</div>
  <div class="row"><button class="cb" id="rs_b">🗑️ Apagar tudo</button></div>
  <div class="sub" style="margin-bottom:8px">Apagar tudo remove também conquistas e recorde.</div>
  <h2>Backup</h2>
  <div class="row"><button class="cb" id="ex1">Exportar</button><button class="cb" id="im1">Importar</button></div>
  <textarea id="bk" rows="3" style="width:100%;background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:8px;padding:6px;font-size:12px" placeholder="Cole aqui o código para importar..."></textarea>
  <div class="sub" id="cfm" style="margin-top:6px"></div>
 </div>
</div>
<h1><span>📈 Investidor Idle</span><span><span class="sub" id="pp"></span> <button class="gear" id="cfg" aria-label="Configurações">⚙️</button></span></h1>
<div id="ev"></div>
<div class="card">
  <div class="sub">Seu dinheiro</div>
  <div class="money" id="money">R$ 0</div>
  <div class="sub" id="ps"></div>
  <div class="sub" id="inf" style="margin-top:4px"></div>
  <button id="work">💼 Trabalhar (+R$ 1)</button>
</div>

<div class="card"><div class="sub">Patrimônio total (dinheiro + investimentos)</div><div id="worth" style="font-weight:800;font-size:20px"></div><canvas id="chart"></canvas></div>

<div class="stk"><div id="bm"></div><div class="tabs"><button class="tb on" id="tb0">💼 Investir</button><button class="tb" id="tb1">📈 Mercado</button><button class="tb" id="tb2">🧰 Mais</button></div></div>
<div class="tp on" id="t0">
<div class="card" id="msn" style="margin-top:8px"></div>
<div class="sub" id="tip" style="margin:8px 0"></div>
<h2>Renda fixa e negócios</h2>
<div class="row">
  <button class="seg on" data-q="1">×1</button>
  <button class="seg" data-q="10">×10</button>
  <button class="seg" data-q="0">Máx</button>
</div>
<div id="assets"></div>

</div><div class="tp" id="t1">
<h2>Renda variável (risco)</h2>
<div class="sub" style="margin-bottom:8px">Os preços sobem e descem. O lucro ou prejuízo só vira real quando você vende. Quem diversifica perde menos. Corretagem de 0,3% em compras e vendas e Imposto de Renda de 15% sobre o lucro (22,5% se vender em menos de 2 min).</div>
<div id="mkt"></div>
<div class="sub" id="real"></div>

<h2>Melhorias</h2>
<div id="ups"></div>

<h2>Diversificação</h2>
<div class="card">
 <div id="dvs" style="font-size:15px"></div>
 <div id="dvb" style="display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--bd);margin:8px 0"></div>
 <div id="dvl" class="sub" style="line-height:1.7"></div>
 <div id="dvt" class="sub" style="margin-top:6px"></div>
</div>

</div><div class="tp" id="t2">
<h2>Reserva de emergência</h2>
<div class="card">
 <div class="sub">Dinheiro separado para imprevistos (carro quebra, conta médica...). Rende 0,8%/min e não perde valor para a inflação do caixa.</div>
 <div style="font-size:22px;font-weight:800;margin:6px 0" id="rsv"></div>
 <div style="height:8px;border-radius:6px;background:var(--bd);overflow:hidden"><div id="rsb" style="height:100%;width:0;background:var(--ac)"></div></div>
 <div class="sub" id="rst" style="margin:6px 0 8px"></div>
 <div class="row" style="margin-bottom:0"><button class="seg" id="rs1">Guardar 10%</button><button class="seg" id="rs2">Guardar 25%</button><button class="seg" id="rs3">Resgatar tudo</button></div>
</div>

<h2>Quiz de investimentos</h2>
<div class="card" id="quiz"></div>

<h2>Extrato e relatório</h2>
<div class="card"><div id="rep"></div><div class="sub" style="margin:12px 0 4px"><b>Últimas movimentações</b></div><div id="exl"></div><button class="seg" id="exm" style="width:100%;margin-top:8px"></button></div>

<h2>Ranking</h2>
<div class="card"><div id="rkl"></div></div>

<h2>Conquistas</h2>
<div class="card"><div id="achl"></div></div>

<h2>Aposentadoria</h2>
<button class="pres" id="pres"></button>
<div class="sub" style="margin-top:6px">Reinicia o progresso, mas cada ponto de Legado dá +10% de renda para sempre.</div>

</div>
<div class="foot" style="display:none"><button id="theme">Alternar tema</button><button id="reset">Apagar progresso</button></div>
</div>`;

function investidorConstruir(host) {
  const raiz = host.attachShadow({ mode: "open" });
  const estilo = document.createElement("style");

  estilo.textContent = INVESTIDOR_CSS;
  raiz.appendChild(estilo);

  const corpo = document.createElement("div");

  corpo.innerHTML = INVESTIDOR_HTML;
  raiz.appendChild(corpo.firstElementChild);

var A=[
 {n:"Poupança",ic:"🐷",c:15,i:0.1},
 {n:"Tesouro Selic",ic:"🏛️",c:100,i:1},
 {n:"CDB",ic:"🏦",c:1100,i:8},
 {n:"Fundos imobiliários",ic:"🏢",c:12000,i:47},
 {n:"Ações de dividendos",ic:"📊",c:130000,i:260},
 {n:"Imóvel para aluguel",ic:"🏠",c:1.4e6,i:1400},
 {n:"Negócio próprio",ic:"🏪",c:2e7,i:7800},
 {n:"Holding",ic:"🏙️",c:3.3e8,i:44000},
 {n:"Banco",ic:"💰",c:5.1e9,i:260000}
];
var U=[
 {id:"c1",k:"c",cost:100,x:2,n:"Curso online",d:"Trabalhar rende ×2",ic:"🎓"},
 {id:"c2",k:"c",cost:5000,x:2,n:"Pós-graduação",d:"Trabalhar rende ×2",ic:"📚"},
 {id:"c3",k:"c",cost:2e5,x:3,n:"Promoção",d:"Trabalhar rende ×3",ic:"🚀"}
];
A.forEach(function(a,i){
 U.push({id:"a"+i+"a",k:i,need:5,cost:a.c*10,x:2,n:a.n+" otimizado",d:a.n+" rende ×2 (precisa de 5)",ic:a.ic});
 U.push({id:"a"+i+"b",k:i,need:25,cost:a.c*100,x:2,n:a.n+" premium",d:a.n+" rende ×2 (precisa de 25)",ic:a.ic});
});
var R=1.15, KEY="jogo-investimentos-v1";
var S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
var ev={m:1,until:0,next:Date.now()+45000};
var qty=1;

function $(id){return raiz.getElementById(id)}
function fmt(n){
 if(n<1000)return n<10&&n%1?n.toFixed(2):Math.floor(n).toString();
 var s=["","K","M","B","T","Qa","Qi","Sx","Sp","Oc"],e=Math.min(Math.floor(Math.log10(n)/3),s.length-1);
 return (n/Math.pow(10,e*3)).toFixed(2)+s[e];
}
function brl(n){return "R$ "+fmt(n)}
function amult(i){var m=1;U.forEach(function(u){if(u.k===i&&S.up[u.id])m*=u.x});return m}
function cmult(){var m=1;U.forEach(function(u){if(u.k==="c"&&S.up[u.id])m*=u.x});return m}
function gmult(){return(1+0.1*S.pp)*(Date.now()<ev.until?ev.m:1)}
function ps(){var t=0;A.forEach(function(a,i){t+=S.own[i]*a.i*amult(i)*(i<3&&Date.now()<sel.until?sel.m:1)});return t*gmult()}
function clickVal(){return(1*cmult()+ps()*0.01)*(1+0.1*S.pp)}
function costN(i,n){var b=A[i].c*Math.pow(R,S.own[i]);return b*(Math.pow(R,n)-1)/(R-1)}
function maxN(i){var n=0;while(n<1000&&costN(i,n+1)<=S.m)n++;return n}
function legado(){return Math.floor(Math.sqrt(S.tot/1e6))}

function save(){try{localStorage.setItem(KEY,JSON.stringify({S:S,ach:AC,t:Date.now()}))}catch(e){}}
function load(){
 try{
  var r=localStorage.getItem(KEY);if(!r)return;
  var d=JSON.parse(r);if(!d||!d.S)return;
  S=d.S;AC=d.ach||{};while(S.own.length<A.length)S.own.push(0);
  var secs=Math.min((Date.now()-d.t)/1000,28800);
  if(secs>60){var g=ps()*secs*0.5;S.m+=g;S.tot+=g;if(g>0)banner("Enquanto você estava fora, rendeu "+brl(g),"up",6000)}
 }catch(e){}
}

var bannerT=0;
function banner(t,c,ms){sfx(c==='up'?'win':'bad');var e=$("ev");e.textContent=t;e.className=c;bannerT=Date.now()+ms}

function buildAssets(){
 var box=$("assets");box.innerHTML="";
 A.forEach(function(a,i){
  var b=document.createElement("button");b.className="item";b.id="as"+i;
  b.innerHTML='<span class="ic">'+a.ic+'</span><span class="in"><b>'+a.n+'</b><small id="ai'+i+'"></small></span><span class="co" id="ac'+i+'"></span><span class="ow" id="ao'+i+'"></span>';
  b.onclick=function(){buy(i)};
  box.appendChild(b);
 });
}
function buy(i){
 var n=qty===0?maxN(i):qty;if(!(n>=1))return;
 var c=costN(i,n);if(!(c<=S.m))return;
 S.m-=c;S.own[i]+=n;log('Compra',n+'× '+A[i].n,-c);buildUps();update();sfx('buy');
}
function buildUps(){
 var box=$("ups");box.innerHTML="";var any=false;
 U.forEach(function(u){
  if(S.up[u.id])return;
  if(u.k!=="c"&&S.own[u.k]<u.need)return;
  any=true;
  var b=document.createElement("button");b.className="item";b.dataset.cost=u.cost;b.dataset.id=u.id;
  b.innerHTML='<span class="ic">'+u.ic+'</span><span class="in"><b>'+u.n+'</b><small>'+u.d+'</small></span><span class="co">'+brl(u.cost)+'</span>';
  b.onclick=function(){if(S.m>=u.cost){S.m-=u.cost;S.up[u.id]=1;log('Melhoria',u.n,-u.cost);buildUps();update()}};
  box.appendChild(b);
 });
 if(!any)box.innerHTML='<div class="sub">Nenhuma melhoria disponível ainda. Compre mais investimentos!</div>';
}
function update(){
 $("money").textContent=brl(S.m);
 $("ps").textContent="+"+brl(ps())+" por segundo"+(S.pp?" · Legado "+S.pp:"");
 $("pp").textContent=S.pp?"⭐ "+S.pp:"";
 $("work").textContent="💼 Trabalhar (+"+brl(clickVal())+")";
 A.forEach(function(a,i){
  var n=qty===0?Math.max(1,maxN(i)):qty,c=costN(i,n);
  $("ai"+i).textContent="+"+brl(a.i*amult(i)*gmult())+"/s cada · liquidez "+(LQ[i]>=0.9?"alta":LQ[i]>=0.6?"média":"baixa");
  $("ac"+i).textContent=(n>1?"×"+n+" · ":"")+brl(c);
  $("ao"+i).textContent=S.own[i];
  $("as"+i).disabled=c>S.m;
 });
 var us=$("ups").children;
 for(var k=0;k<us.length;k++){var d=us[k].dataset;if(d.cost)us[k].disabled=+d.cost>S.m}
 var g=legado()-S.pp;
 $("pres").textContent=g>0?"🌅 Aposentar-se (+"+g+" de Legado)":"🌅 Aposentadoria (precisa render mais: "+brl(1e6)+" no total)";
 $("pres").disabled=g<1;
 if(bannerT&&Date.now()>bannerT){bannerT=0;if(Date.now()>=ev.until)$("ev").className=""}
}

function worth(){ensure();var w=S.m+holdVal()+(S.rs||0);A.forEach(function(a,i){w+=a.c*(Math.pow(R,S.own[i])-1)/(R-1)});return w}
function drawChart(){
 var cv=$("chart");if(!cv)return;
 var h=S.h||[],dpr=window.devicePixelRatio||1,w=cv.clientWidth,ht=cv.clientHeight;
 if(!w)return;
 cv.width=w*dpr;cv.height=ht*dpr;
 var c=cv.getContext("2d");c.scale(dpr,dpr);
 var st=getComputedStyle(host),ac=st.getPropertyValue("--ac").trim(),mut=st.getPropertyValue("--mut").trim(),bd=st.getPropertyValue("--bd").trim();
 var ph=ht-24,pad=8,pw=w-pad*2;
 c.strokeStyle=bd;c.lineWidth=1;
 for(var g=0;g<4;g++){var y=8+g*ph/3;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 c.font="11px system-ui,sans-serif";c.fillStyle=mut;
 if(h.length<2){c.fillText("Coletando dados...",pad,ht/2);return}
 var L=h.map(function(v){return Math.log10(v+1)}),mx=Math.max.apply(null,L),mn=Math.min.apply(null,L);
 if(mx-mn<0.3)mx=mn+0.3;
 c.beginPath();
 L.forEach(function(v,i){var x=pad+pw*i/(L.length-1),y=8+ph*(1-(v-mn)/(mx-mn));if(i)c.lineTo(x,y);else c.moveTo(x,y)});
 c.strokeStyle=ac;c.lineWidth=2.5;c.lineJoin="round";c.stroke();
 c.lineTo(pad+pw,8+ph);c.lineTo(pad,8+ph);c.closePath();
 c.globalAlpha=0.12;c.fillStyle=ac;c.fill();c.globalAlpha=1;
 c.fillStyle=mut;c.textAlign="left";
 c.fillText("Escala logarítmica · últimos ~"+Math.max(1,Math.round(h.length*3/60))+" min",pad,ht-6);
}
var M=[
 {n:'Ação estável',ic:'🏭',p0:100,dr:0.0004,vol:0.008,risk:'baixo',d:'empresa sólida, oscila pouco e cresce devagar.'},
 {n:'Ação de crescimento',ic:'🚀',p0:50,dr:0.0008,vol:0.025,risk:'médio',d:'pode render bem mais, mas cai com facilidade.'},
 {n:'Criptomoeda',ic:'🪙',p0:10,dr:0.0025,vol:0.07,risk:'alto',d:'pode dobrar ou perder metade em poucos minutos.'},
 {n:'Ouro',ic:'🥇',p0:80,dr:0.0003,vol:0.012,risk:'baixo a médio',h:0.5,d:'ativo de proteção: costuma subir quando o mercado cai.'},
 {n:'Dólar',ic:'💲',p0:5,dr:0.0003,vol:0.015,risk:'médio',h:1,d:'moeda forte: costuma subir em crises e protege a carteira.'},
 {n:'Startup',ic:'🦄',p0:5,dr:0.004,vol:0.1,risk:'muito alto',d:'pode multiplicar o dinheiro ou virar pó.'}
];
function ensure(){
 if(!S.v)S.v={u:M.map(function(){return 0}),c:M.map(function(){return 0}),r:0};
 if(!S.pr)S.pr=M.map(function(m){return m.p0});
 if(S.lost==null)S.lost=0;
 if(S.ir==null)S.ir=1.5;
}
function holdVal(){var t=0;M.forEach(function(m,i){t+=S.v.u[i]*S.pr[i]});return t}
function pc(x){return (x>=0?'+':'')+x.toFixed(1).replace('.',',')+'%'}
function price(p){return p>=1000?brl(p):'R$ '+p.toFixed(2).replace('.',',')}
function gauss(){return (Math.random()+Math.random()+Math.random()-1.5)*2}
function buildMkt(){
 var box=$('mkt');box.innerHTML='';
 M.forEach(function(m,i){
  var d=document.createElement('div');d.className='mk';
  d.innerHTML='<div class="top"><b>'+m.ic+' '+m.n+'</b><span id="mp'+i+'"></span></div>'+
   '<small class="sub">Risco '+m.risk+' · '+m.d+'</small>'+
   '<canvas class="mc" id="mc'+i+'"></canvas>'+
   '<div class="sub" id="mi'+i+'" style="margin-top:6px"></div>'+
   '<div class="btns"><button id="mba'+i+'">Comprar 10%</button><button id="mbb'+i+'">Comprar 50%</button><button id="mvs'+i+'">Vender tudo</button></div>';
  box.appendChild(d);
  $('mba'+i).onclick=function(){mbuy(i,0.1)};
  $('mbb'+i).onclick=function(){mbuy(i,0.5)};
  $('mvs'+i).onclick=function(){msell(i)};
 });
}
function mbuy(i,f){
 ensure();var spend=S.m*f;if(spend<1)return;
 var fee=spend*FEE;if(!(S.v.u[i]>0))(S.v.t=S.v.t||[])[i]=Date.now();S.fees=(S.fees||0)+fee;S.m-=spend;S.v.u[i]+=(spend-fee)/S.pr[i];S.v.c[i]+=spend;log('Compra',M[i].n+' a '+price(S.pr[i]),-spend);update();updMkt();sfx('buy');
}
function msell(i){
 ensure();var u=S.v.u[i];if(u<=0)return;
 var gross=u*S.pr[i],fee=gross*FEE,val=gross-fee,cost=S.v.c[i],pl=val-cost,held=Date.now()-((S.v.t||[])[i]||0),rate=held<120000?0.225:0.15,tax=pl>0?pl*rate:0,pct=cost>0?pl/cost*100:0;S.fees=(S.fees||0)+fee;S.taxes=(S.taxes||0)+tax;
 S.m+=val-tax;if(pl>tax)S.tot+=pl-tax;S.v.r+=pl-tax;S.v.u[i]=0;S.v.c[i]=0;log('Venda',M[i].n+' ('+(pl>=0?'lucro ':'prejuízo ')+pc(pct)+')',val-tax);
 banner(pl>=0?'✅ Vendeu '+M[i].n+' com lucro de '+brl(pl)+' ('+pc(pct)+'). IR: '+brl(tax)+' ('+String(rate*100).replace('.',',')+'%'+(held<120000?', mais alto por vender em menos de 2 min':'')+'), corretagem '+brl(fee)+'. Líquido: '+brl(pl-tax):'❌ Vendeu '+M[i].n+' com prejuízo de '+brl(-pl)+' ('+pc(pct)+'). Se tivesse esperado, o preço poderia ter se recuperado, mas também poderia cair mais.',pl>=0?'up':'down',9000);
 update();updMkt();
}
var pT=0,iT=0,prev=null;
function world(now,dt){
 ensure();
 if(!prev)prev=S.pr.slice();
 if(now-pT>2000){
  pT=now;prev=S.pr.slice();
  var bias=(now<ev.until?(ev.m>1?0.01:-0.015):0)+(now<sel.until?(sel.m>1?-0.006:0.006):0);
  M.forEach(function(m,i){
   var r=m.dr+bias*(m.h?-m.h:1)*(1+m.vol*20)+m.vol*gauss();
   S.pr[i]=Math.max(m.p0*0.15,S.pr[i]*Math.exp(r));
   pushH(i);
  });
 }
 var loss=S.m*(S.ir/100/60)*dt;S.m-=loss;S.lost+=loss;
 if(now>iT){
  if(iT){
   var sp=Math.random()<0.15;
   S.ir=sp?8:1+Math.random()*3;
   if(sp)banner('📈 Inflação disparou! Dinheiro parado perde mais valor','down',8000);
  }
  iT=now+30000;
 }
 updMkt();
}
function updMkt(){
 ensure();
 M.forEach(function(m,i){
  var el=$('mp'+i);if(!el)return;
  var p=S.pr[i],ch=prev?(p/prev[i]-1)*100:0,u=S.v.u[i],cost=S.v.c[i],val=u*p,pl=val-cost;
  el.innerHTML='<b class="'+(ch>=0?'gain':'loss')+'">'+(ch>=0?'▲ ':'▼ ')+price(p)+'</b>';
  $('mi'+i).innerHTML=u>0?'Você tem '+u.toFixed(3).replace('.',',')+' · preço médio '+price(cost/u)+' · valor '+brl(val)+' · <b class="'+(pl>=0?'gain':'loss')+'">'+(pl>=0?'lucro ':'prejuízo ')+brl(Math.abs(pl))+' ('+pc(cost>0?pl/cost*100:0)+')</b>':'Sem posição.';
  $('mba'+i).disabled=$('mbb'+i).disabled=S.m<1;
  $('mvs'+i).disabled=u<=0;
 });
 var r=S.v.r;
 $('real').innerHTML='Resultado realizado nas vendas: <b class="'+(r>=0?'gain':'loss')+'">'+(r>=0?'+':'-')+brl(Math.abs(r))+'</b>';
 var w=worth(),nom=w>0?ps()*60/w*100:0;
 $('inf').textContent='🔻 Inflação: '+S.ir.toFixed(1).replace('.',',')+'%/min sobre o caixa parado (já perdeu '+brl(S.lost)+') · rendimento do patrimônio: '+nom.toFixed(1).replace('.',',')+'%/min';
}
var Q=[
 {q:'O que são juros compostos?',c:'Juros que rendem também sobre os juros já acumulados',w:['Juros que sempre são o mesmo valor fixo','Uma taxa cobrada pelo banco para abrir conta'],e:'Com juros compostos o dinheiro cresce cada vez mais rápido com o tempo, por isso começar cedo faz tanta diferença.'},
 {q:'Se a inflação é maior que o rendimento do seu dinheiro, o que acontece?',c:'Você perde poder de compra',w:['Você ganha poder de compra','Nada muda'],e:'Mesmo com mais dinheiro na conta, você consegue comprar menos coisas. Por isso dinheiro parado perde valor.'},
 {q:'Por que diversificar a carteira de investimentos?',c:'Para reduzir o risco de perder muito com um único ativo',w:['Para garantir lucro todo mês','Para pagar menos imposto sempre'],e:'Diversificar não elimina o risco, mas faz uma queda forte em um ativo pesar menos no total.'},
 {q:'Em geral, quem busca retorno maior precisa aceitar...',c:'Mais risco',w:['Menos risco','Nenhum risco'],e:'Risco e retorno andam juntos: promessa de ganho muito alto com risco zero costuma ser golpe.'},
 {q:'Sua ação caiu 20% depois da compra e você não vendeu. O prejuízo é real?',c:'Ainda não: só vira prejuízo realizado se você vender',w:['Sim, o dinheiro já foi perdido','Nunca existe prejuízo em ações'],e:'A queda aparece no seu saldo, mas o preço pode se recuperar. Vender na queda é que transforma a perda em definitiva.'},
 {q:'Você comprou uma ação a R$ 100 e outra igual a R$ 80. Qual o preço médio?',c:'R$ 90',w:['R$ 100','R$ 80'],e:'Preço médio = total investido dividido pela quantidade de ações: (100 + 80) / 2 = 90.'},
 {q:'Para que serve a reserva de emergência?',c:'Cobrir imprevistos sem precisar vender investimentos com prejuízo',w:['Apostar em criptomoedas','Comprar coisas em promoção'],e:'Ela fica em um investimento seguro e de fácil saque, para você não ser forçado a vender na hora errada.'},
 {q:'O que é liquidez?',c:'A facilidade de transformar o investimento em dinheiro',w:['O lucro que o investimento dá','O valor da taxa cobrada'],e:'A poupança tem alta liquidez. Um imóvel tem baixa: pode levar meses para vender.'},
 {q:'O que é volatilidade?',c:'O quanto o preço varia para cima e para baixo',w:['O lucro garantido de um ativo','O prazo de um investimento'],e:'Cripto tem volatilidade alta e ação de empresa grande tem volatilidade menor.'},
 {q:'Você comprou por R$ 200 e vendeu por R$ 250. Qual foi a rentabilidade?',c:'25%',w:['50%','20%'],e:'Lucro de R$ 50 sobre R$ 200 investidos: 50 / 200 = 25%.'},
 {q:'Em uma crise, vender tudo no pânico costuma...',c:'Transformar quedas temporárias em prejuízo real',w:['Garantir lucro','Evitar qualquer perda'],e:'Muitos mercados se recuperam depois de crises, mas quem vendeu no fundo não aproveita a alta.'},
 {q:'O que caracteriza a renda fixa?',c:'A regra de remuneração é conhecida na hora da aplicação',w:['O preço muda a cada segundo','Nunca rende mais que a inflação'],e:'Ex.: CDB e Tesouro Selic. Ainda assim, pode render menos que a inflação, então vale comparar.'}
];
var qCur=null,qOrd=[];
function shuf(a){return a.sort(function(){return Math.random()-0.5})}
function qRender(res){
 var b=$('quiz');if(!b)return;
 if(!qCur&&!res){
  b.innerHTML='<div class="sub">Acertos: '+(S.qc||0)+' de '+(S.qt||0)+'. Acerte para ganhar um bônus em dinheiro!</div><button class="pres" id="qgo" style="margin-top:8px;border-color:var(--ac);color:var(--ac)"></button><button class="pres" id="qgo2" style="margin-top:8px;border-color:var(--gold);color:var(--gold)"></button>';
  $('qgo').onclick=function(){qStart(1)};$('qgo2').onclick=function(){qStart(2)};qTick();return;
 }
 if(res){
  b.innerHTML='<b class="'+(res.ok?'gain':'loss')+'">'+res.t+'</b><div class="sub" style="margin:6px 0 10px">'+qCur.e+'</div><button class="seg" id="qok" style="width:100%">Continuar</button>';
  $('qok').onclick=function(){qCur=null;qRender()};return;
 }
 var h=(qCur.lv===2?'<div class="sub" style="color:var(--gold);margin-bottom:4px">🔥 Difícil · bônus ×3</div>':'')+'<b>'+qCur.q+'</b><div style="margin-top:8px">';
 qCur.opts.forEach(function(o,i){h+='<button class="item" data-i="'+i+'" style="padding:10px;margin-bottom:6px"><span class="in">'+o.t+'</span></button>'});
 b.innerHTML=h+'</div>';
 Array.prototype.forEach.call(b.querySelectorAll('.item'),function(x){x.onclick=function(){qAnswer(+x.dataset.i)}});
}
function qStart(lv){lv=lv||1;
 if(Date.now()<(S.qn||0))return;
 var pool=lv===2?qOrdH:qOrd;
 if(!pool.length){var ids=[];Q.forEach(function(x,i){if((x.d||1)===lv)ids.push(i)});pool.push.apply(pool,shuf(ids))}
 var q=Q[pool.pop()];
 var opts=shuf([{t:q.c,ok:1}].concat(q.w.map(function(t){return{t:t,ok:0}})));
 qCur={q:q.q,e:q.e,opts:opts,lv:lv};qRender();
}
function qAnswer(i){
 var o=qCur.opts[i],res;S.qt=(S.qt||0)+1;S.qn=Date.now()+90000;
 if(o.ok){var bn=Math.max(100,ps()*120)*(qCur.lv===2?3:1);S.m+=bn;S.tot+=bn;S.qc=(S.qc||0)+1;log('Quiz','Resposta certa',bn);res={ok:1,t:'✅ Correto! Bônus de '+brl(bn)}}
 else res={ok:0,t:'❌ Não foi dessa vez. Resposta certa: '+qCur.opts.filter(function(x){return x.ok})[0].t};
 qRender(res);update();
}
function qTick(){
 var btn=$('qgo'),b2=$('qgo2');if(!btn)return;
 var left=(S.qn||0)-Date.now();
 btn.disabled=left>0;
 btn.textContent=left>0?'Próximo quiz em '+Math.ceil(left/1000)+'s':'🧠 Pergunta fácil (+bônus)';
 if(b2){b2.disabled=left>0;b2.textContent=left>0?'Próximo quiz em '+Math.ceil(left/1000)+'s':'🔥 Pergunta difícil (bônus ×3)'}
}
var exAll=false,exT=0;
function sgn(v){return (v>=0?'+':'-')+brl(Math.abs(v))}
function log(k,d,v){
 if(!S.ex)S.ex=[];
 S.ex.unshift({t:Date.now(),k:k,d:d,v:v});
 if(S.ex.length>100)S.ex.pop();
 exRender();
}
function exRender(){
 ensure();
 var rep=$('rep');if(!rep)return;
 var w=worth(),hv=holdVal(),fx=w-S.m-hv-(S.rs||0),un=0;
 M.forEach(function(m,i){un+=S.v.u[i]*S.pr[i]-S.v.c[i]});
 var re=S.v.r,tot=re+un;
 function row(l,v,c){return '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:14px"><span class="sub">'+l+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b></div>'}
 rep.innerHTML=row('Patrimônio total',brl(w))+row('Em caixa',brl(S.m))+row('Reserva de emergência',brl(S.rs||0))+row('Renda fixa e negócios (investido)',brl(fx))+row('Renda variável (valor atual)',brl(hv))+row('Resultado realizado (vendas)',sgn(re),re>=0?'gain':'loss')+row('Resultado não realizado',sgn(un),un>=0?'gain':'loss')+row('Total na renda variável',sgn(tot),tot>=0?'gain':'loss')+row('Perdido para a inflação',brl(S.lost||0),'loss')+row('Taxas e impostos pagos',brl((S.fees||0)+(S.taxes||0)),'loss')+row('Renda por segundo',brl(ps()))+row('Quiz',(S.qc||0)+' acertos de '+(S.qt||0));
 var ex=S.ex||[],list=exAll?ex:ex.slice(0,10);
 $('exl').innerHTML=list.length?list.map(function(e){
  var hh=new Date(e.t).toLocaleTimeString('pt-BR');
  var val=e.v?'<b class="'+(e.v>=0?'gain':'loss')+'">'+sgn(e.v)+'</b>':'<b>—</b>';
  return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--bd);font-size:13px"><span><b>'+e.k+'</b> · '+e.d+'<br><small class="sub">'+hh+'</small></span>'+val+'</div>';
 }).join(''):'<div class="sub">Nenhuma movimentação ainda.</div>';
 $('exm').textContent=exAll?'Ver só as últimas 10':'Ver todas ('+ex.length+')';
 $('exm').style.display=ex.length>10?'block':'none';
}
$('exm').onclick=function(){exAll=!exAll;exRender()};
var EM=['🚗 O carro quebrou','🏥 Conta médica inesperada','🧊 A geladeira pifou','🔧 Reparo urgente em casa','📱 O celular quebrou'];
function emCost(){return Math.max(100,worth()*0.04+ps()*30)}
function rsRender(){
 var r=S.rs||0,t=emCost()*3;
 $('rsv').textContent=brl(r);
 $('rsb').style.width=Math.min(100,r/t*100)+'%';
 $('rst').textContent='Meta: '+brl(t)+' (cobre cerca de 3 imprevistos de ~'+brl(emCost())+')'+(r>=t?' · reserva completa ✅':'');
 $('rs1').disabled=$('rs2').disabled=S.m<1;
 $('rs3').disabled=r<=0;
}
function rsMove(f){var mv=S.m*f;if(mv<1)return;S.m-=mv;S.rs=(S.rs||0)+mv;log('Reserva','Guardou '+brl(mv),0);update();rsRender()}
$('rs1').onclick=function(){rsMove(0.1)};
$('rs2').onclick=function(){rsMove(0.25)};
$('rs3').onclick=function(){var r=S.rs||0;if(r<=0)return;S.m+=r;S.rs=0;log('Reserva','Resgatou '+brl(r),0);update();rsRender()};
function emTick(now,dt){
 if(S.rs>0)S.rs+=S.rs*(0.008/60)*dt;
 if(!S.en)S.en=now+120000;
 if(now>=S.en){
  if(worth()<500){S.en=now+30000}
  else{
   var c=emCost()*(0.8+Math.random()*0.4),n=EM[Math.floor(Math.random()*EM.length)];
   S.en=now+150000+Math.random()*120000;
   emPay(n,c);
  }
 }
 rsRender();
}
function emPay(n,cost){
 var need=cost,fromR=Math.min(S.rs||0,need);
 S.rs=(S.rs||0)-fromR;need-=fromR;
 var fromC=Math.min(S.m,need);S.m-=fromC;need-=fromC;
 var sold=[];
 if(need>0){
  M.forEach(function(m,j){
   if(need<=0||S.v.u[j]<=0)return;
   var u=S.v.u[j],val=u*S.pr[j],c0=S.v.c[j],take=Math.min(val,need),fr=take/val,pl=take-c0*fr;
   S.v.u[j]-=u*fr;S.v.c[j]-=c0*fr;S.v.r+=pl;need-=take;sold.push(m.n);
   log('Venda forçada',m.n+' ('+(pl>=0?'lucro ':'prejuízo ')+brl(Math.abs(pl))+')',take);
  });
 }
 var lost=0,k=0;
 for(var i=0;i<A.length&&need>0;i++){
  while(need>0&&S.own[i]>0&&k<500){need-=A[i].c*Math.pow(R,S.own[i]-1)*LQ[i];S.own[i]--;lost++;k++}
 }
 if(need<0)S.m+=-need;
 var ok=fromR>=cost-0.01,msg;if(ok)awardAch('a10');
 if(ok)msg='🛡️ '+n+': a reserva pagou '+brl(cost)+'. Sem desespero!';
 else if(!sold.length&&!lost)msg='⚠️ '+n+' ('+brl(cost)+'): a reserva não bastou, o caixa pagou o resto.';
 else msg='🚨 '+n+' ('+brl(cost)+') sem reserva suficiente: foi preciso vender investimentos'+(sold.length?' ('+sold.join(', ')+')':'')+(lost?' e '+lost+' unidade(s) de renda fixa com desconto':'')+'. Uma reserva evita isso!';
 banner(msg,ok?'up':'down',10000);
 log('Imprevisto',n,-cost);
 buildUps();update();
}
var DV=[{n:'Caixa',c:'#9aa5a0'},{n:'Reserva',c:'#3b82f6'},{n:'Renda fixa e negócios',c:'#22a55b'},{n:'Ação estável',c:'#f59e0b'},{n:'Ação de crescimento',c:'#a855f7'},{n:'Cripto',c:'#ef4444'},{n:'Ouro',c:'#eab308'},{n:'Dólar',c:'#14b8a6'},{n:'Startup',c:'#ec4899'}];
var dvT=0,shT=0;
function dvRender(){
 ensure();drawAllMc();
 var hv=S.v.u.map(function(u,i){return u*S.pr[i]});
 var a=[S.m,S.rs||0,worth()-S.m-(S.rs||0)-holdVal()].concat(hv);
 var t=a.reduce(function(x,y){return x+y},0);
 if(t<=0||!$('dvb'))return;
 var sh=a.map(function(x){return x/t});
 var hhi=sh.reduce(function(x,y){return x+y*y},0);
 var sc=Math.max(0,Math.round((1-hhi)/(1-1/a.length)*100));dvSc=sc;
 var lab=sc<25?'Muito concentrada':sc<50?'Concentrada':sc<75?'Razoável':'Bem diversificada';
 $('dvs').innerHTML='Nota de diversificação: <b>'+sc+'/100</b> · '+lab;
 $('dvb').innerHTML=sh.map(function(s,i){return '<div style="width:'+(s*100)+'%;background:'+DV[i].c+'"></div>'}).join('');
 $('dvl').innerHTML=sh.map(function(s,i){return s>0.005?'<span style="margin-right:10px;white-space:nowrap"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+DV[i].c+'"></span> '+DV[i].n+' '+Math.round(s*100)+'%</span>':''}).join('');
 var mx=0;sh.forEach(function(s,i){if(s>sh[mx])mx=i});
 $('dvt').textContent=sh[mx]<=0.6?'Seu patrimônio está espalhado: uma queda em um único ativo pesa menos no total.':mx===0?'Seu patrimônio está parado no caixa, onde a inflação corrói o valor.':Math.round(sh[mx]*100)+'% do seu patrimônio está em '+DV[mx].n+'. Se isso desvalorizar, você sente tudo de uma vez.';
}
function shock(now){
 if(!shT)shT=now+100000;
 if(now<shT)return;
 shT=now+90000+Math.random()*80000;
 ensure();
 var i=Math.floor(Math.random()*M.length),bad=Math.random()<0.7;
 var mag=Math.min(0.6,(0.12+Math.random()*0.18)*(1+M[i].vol*8));
 var before=worth(),share=before>0?S.v.u[i]*S.pr[i]/before:0;
 S.pr[i]=Math.max(M[i].p0*0.15,S.pr[i]*(bad?1-mag:1+mag));
 var dv=before>0?(worth()-before)/before*100:0;
 var tip=share<=0?'Você não tinha esse ativo, então não sentiu nada.':share>0.5?'Você estava concentrado nele: quem concentra sente mais.':'A diversificação amorteceu o impacto.';
 banner('📰 '+(bad?'Notícia ruim: ':'Boa notícia: ')+M[i].n+(bad?' caiu ':' subiu ')+Math.round(mag*100)+'%. Seu patrimônio total variou '+pc(dv)+'. '+tip,bad?'down':'up',10000);
}
function fixState(){
 function fx(v,d){return typeof v==='number'&&isFinite(v)?v:d}
 ensure();
 S.m=fx(S.m,0);S.tot=fx(S.tot,0);S.pp=fx(S.pp,0);S.rs=fx(S.rs,0);S.lost=fx(S.lost,0);S.ir=fx(S.ir,1.5);
 S.own=A.map(function(_,i){return fx(S.own[i],0)});
 S.v.u=M.map(function(_,i){return fx(S.v.u[i],0)});
 S.v.c=M.map(function(_,i){return fx(S.v.c[i],0)});
 S.v.r=fx(S.v.r,0);
 S.pr=M.map(function(m,i){return fx(S.pr[i],m.p0)});
}
function pop(e,v){
 var d=document.createElement('div');
 d.textContent='+'+brl(v);
 d.style.cssText='position:fixed;left:'+((e&&e.clientX)||innerWidth/2)+'px;top:'+((e&&e.clientY)||innerHeight/2)+'px;pointer-events:none;font-weight:800;color:var(--ac);z-index:9;transform:translate(-50%,-50%);animation:fl .9s ease-out forwards';
 raiz.querySelector(".inv").appendChild(d);setTimeout(function(){d.remove()},900);
}
function setTab(n){
 for(var k=0;k<3;k++){$('t'+k).classList.toggle('on',k===n);$('tb'+k).classList.toggle('on',k===n)}
 if(n===1)dvRender();
 if(n===2){exRender();rsRender()}
}
[0,1,2].forEach(function(n){$('tb'+n).onclick=function(){setTab(n)}});
var AC={},dvSc=0,FEE=0.003;
var LQ=[0.98,0.95,0.9,0.8,0.8,0.6,0.5,0.45,0.4];
Q.push({q:'Sobre qual valor incide o Imposto de Renda em uma venda de ações?',c:'Sobre o lucro, não sobre o valor total vendido',w:['Sobre todo o valor vendido','Só sobre o valor investido'],e:'Se você vende com prejuízo, não paga IR sobre a operação. O imposto só incide quando há lucro.'},{q:'Por que comprar e vender sem parar costuma ser ruim?',c:'Taxas e impostos corroem o lucro',w:['Porque a bolsa fecha mais cedo','Porque nunca dá lucro'],e:'Cada compra e venda paga corretagem, e vender em pouco tempo pode ter imposto maior. Os custos se acumulam.'});
var AL=[
 {id:'a1',n:'Primeiro investimento',ic:'🌱',t:function(){return S.own.some(function(x){return x>0})}},
 {id:'a2',n:'Primeiro milhão',ic:'💵',t:function(){return worth()>=1e6}},
 {id:'a3',n:'Bilionário',ic:'💎',t:function(){return worth()>=1e9}},
 {id:'a4',n:'Carteira diversificada (nota 75+)',ic:'🥧',t:function(){return dvSc>=75}},
 {id:'a5',n:'Reserva de emergência completa',ic:'🛡️',t:function(){return (S.rs||0)>=emCost()*3}},
 {id:'a6',n:'Primeiro lucro realizado',ic:'✅',t:function(){return S.v.r>0}},
 {id:'a7',n:'Contribuinte (pagou IR)',ic:'🧾',t:function(){return (S.taxes||0)>0}},
 {id:'a8',n:'Estudioso (5 acertos no quiz)',ic:'🧠',t:function(){return (S.qc||0)>=5}},
 {id:'a9',n:'Aposentado (primeiro Legado)',ic:'🌅',t:function(){return S.pp>=1}},
 {id:'a10',n:'Sem desespero (a reserva pagou um imprevisto)',ic:'🏅',t:function(){return false}}
];
function achRender(){
 var b=$('achl');if(!b)return;
 var n=AL.filter(function(a){return AC[a.id]}).length;
 b.innerHTML='<div class="sub" style="margin-bottom:4px">'+n+' de '+AL.length+' desbloqueadas</div>'+AL.map(function(a){var on=AC[a.id];return '<div style="display:flex;align-items:center;gap:10px;padding:5px 0;opacity:'+(on?1:0.4)+'"><span style="font-size:22px;filter:'+(on?'none':'grayscale(1)')+'">'+a.ic+'</span><span style="font-size:14px">'+a.n+'</span></div>'}).join('');
}
function awardAch(id){
 if(AC[id])return;AC[id]=1;
 var a=AL.filter(function(x){return x.id===id})[0];
 if(a)banner('🏆 Conquista: '+a.n,'up',6000);
 achRender();
}
function achTick(){ensure();rkTick(Date.now());selTick(Date.now());msTick();tipTick(Date.now());AL.forEach(function(a){if(!AC[a.id]&&a.t())awardAch(a.id)})}
function somLigado(){try{return typeof gerenciadorAudio==='undefined'||gerenciadorAudio.obterPreferenciaSom()}catch(e){return true}}
var AX=null;
function beep(f,d,t,v){
 if(!somLigado()||VOLK<=0)return;
 try{
  AX=AX||new (window.AudioContext||window.webkitAudioContext)();
  var o=AX.createOscillator(),g=AX.createGain();
  o.type=t||'sine';o.frequency.value=f;g.gain.value=(v||0.05)*VOLK;
  o.connect(g);g.connect(AX.destination);o.start();
  g.gain.exponentialRampToValueAtTime(0.0001,AX.currentTime+d);o.stop(AX.currentTime+d);
 }catch(e){}
}
function sfx(k){
 if(k==='click')beep(660,0.08,'triangle');
 else if(k==='buy')beep(520,0.12,'square',0.03);
 else if(k==='win'){beep(784,0.15);setTimeout(function(){beep(1047,0.2)},120)}
 else if(k==='bad')beep(180,0.3,'sawtooth',0.04);
}
Q.push({q:'Por que muita gente compra ouro e dólar?',c:'Eles costumam subir quando o mercado cai, protegendo a carteira',w:['Porque nunca oscilam','Porque pagam dividendos todo mês'],e:'Ativos de proteção (hedge) tendem a andar no sentido contrário ao das ações em crises, e ajudam a diversificar.'});
var DBH=null,USR=null,UID=null,rkSent=0,rkT=0,RK=[];
function rkInit(){
 if(!window.claude||!claude.use)return;
 Promise.all([claude.use('db'),claude.use('user')]).then(function(r){
  if(!r[0]||!r[1])return;
  return r[1].id().then(function(id){
   if(!id)return;
   DBH=r[0];USR=r[1];UID=id;
   DBH.collection('rank').orderBy('w','desc').limit(10).onSnapshot(function(s){
    RK=s.docs.map(function(d){var x=d.data()||{};return{id:d.id,w:+x.w||0,pp:+x.pp||0}});
    rkDraw();
   },function(){});
  });
 }).catch(function(){});
}
function rkDraw(){
 var b=$('rkl');if(!b)return;
 var h='<div class="sub">Seu recorde de patrimônio: <b>'+brl(AC.pk||0)+'</b></div>';
 if(!DBH){b.innerHTML=h+'<div class="sub" style="margin-top:6px">O ranking com outros jogadores não está disponível nesta versão do jogo.</div>';return}
 USR.profiles(RK.map(function(x){return x.id})).then(function(p){
  b.innerHTML=h+'<div class="sub" style="margin:6px 0">Maiores patrimônios já alcançados. Seu nome aparece para quem abrir este jogo.</div>';
  RK.forEach(function(x,i){
   var row=document.createElement('div');
   row.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--bd);font-size:14px';
   var nm=document.createElement('span');nm.textContent=(i+1)+'º '+((p[x.id]&&p[x.id].name)||'Jogador')+(x.id===UID?' (você)':'');
   var v=document.createElement('b');v.textContent=brl(x.w)+(x.pp?' · ⭐'+x.pp:'');
   row.appendChild(nm);row.appendChild(v);b.appendChild(row);
  });
 }).catch(function(){});
}
function rkTick(now){
 var w=worth();if(w>(AC.pk||0))AC.pk=w;
 if(DBH&&UID&&now-rkT>30000&&AC.pk>rkSent*1.02){
  rkT=now;rkSent=AC.pk;
  DBH.collection('rank').doc(UID).set({w:AC.pk,pp:S.pp||0,t:now}).catch(function(){});
 }
}
var sel={m:1,until:0},selNext=0;
function selTick(now){
 if(!selNext)selNext=now+150000;
 if(now<selNext)return;
 selNext=now+180000+Math.random()*120000;
 var up=Math.random()<0.5;
 sel.m=up?1.6:0.6;sel.until=now+45000;
 banner(up?'🏦 Selic subiu! Poupança, Tesouro e CDB rendem ×1,6, mas ações tendem a cair (45s)':'🏦 Selic caiu! Poupança, Tesouro e CDB rendem ×0,6, mas ações tendem a subir (45s)',up?'up':'down',9000);
}
var MS=[
 {t:'Tenha 3 investimentos de renda fixa',ok:function(){return S.own.reduce(function(a,b){return a+b},0)>=3}},
 {t:'Guarde dinheiro na reserva de emergência (aba Mais)',ok:function(){return (S.rs||0)>0}},
 {t:'Compre um ativo de renda variável (aba Mercado)',ok:function(){return S.v.u.some(function(u){return u>0})||S.v.r!==0}},
 {t:'Venda um ativo de renda variável',ok:function(){return S.v.r!==0}},
 {t:'Acerte uma pergunta do quiz (aba Mais)',ok:function(){return (S.qc||0)>=1}},
 {t:'Chegue a R$ 100 mil de patrimônio',ok:function(){return worth()>=1e5}},
 {t:'Diversifique: nota 50+ na diversificação (aba Mercado)',ok:function(){return dvSc>=50}},
 {t:'Chegue a R$ 1 milhão de patrimônio',ok:function(){return worth()>=1e6}},
 {t:'Aposente-se e ganhe Legado (aba Mais)',ok:function(){return S.pp>=1}}
];
function msTick(){
 var b=$('msn');if(!b)return;
 var i=S.ms||0;
 if(i<MS.length&&MS[i].ok()){
  var bn=Math.max(100,ps()*90);S.m+=bn;S.tot+=bn;S.ms=i+1;i=S.ms;
  log('Missão','Missão '+i+' concluída',bn);
  banner('🎯 Missão concluída! Bônus de '+brl(bn),'up',6000);
 }
 b.innerHTML=i<MS.length?'🎯 <b>Missão '+(i+1)+' de '+MS.length+':</b> '+MS[i].t+'<div class="sub" style="margin-top:4px">Recompensa: bônus em dinheiro</div>':'🎯 Todas as missões concluídas! Continue investindo e se aposentando para ganhar Legado.';
}
var TP=['Juros compostos: quanto mais cedo você começa, mais o tempo trabalha por você.','Reserva de emergência evita vender investimentos na hora errada.','Diversificar evita que uma única queda pese demais.','Dinheiro parado perde valor com a inflação.','Prejuízo só vira perda real quando você vende, mas esperar não garante recuperação.','Quanto maior o retorno esperado, maior costuma ser o risco.','Ouro e dólar costumam subir quando o mercado cai.','Quando a Selic sobe, a renda fixa rende mais e as ações tendem a cair.','Comprar e vender toda hora gera taxas e impostos que corroem o lucro.','Liquidez é a facilidade de transformar um investimento em dinheiro.'];
var tpT=0;
function tipTick(now){var e=$('tip');if(!e)return;if(now-tpT>25000){tpT=now;e.textContent='💡 '+TP[Math.floor(Math.random()*TP.length)]}}
AL.push(
 {id:'a11',n:'Colecionador (50 unidades de investimentos)',ic:'🧺',t:function(){return S.own.reduce(function(a,b){return a+b},0)>=50}},
 {id:'a12',n:'Trilionário',ic:'🚀',t:function(){return worth()>=1e12}},
 {id:'a13',n:'Proteção (ouro e dólar na carteira)',ic:'🧲',t:function(){return S.v.u[3]>0&&S.v.u[4]>0}},
 {id:'a14',n:'Missões completas',ic:'🎯',t:function(){return (S.ms||0)>=MS.length}},
 {id:'a15',n:'Apostador (comprou Startup)',ic:'🦄',t:function(){return S.v.u[5]>0}}
);
Q.push(
 {q:'O que acontece com a renda fixa quando a Selic sobe?',c:'Tende a render mais',w:['Tende a render menos','Deixa de existir'],e:'A Selic é a taxa básica de juros: quando sobe, títulos e CDBs pós-fixados passam a pagar mais.'},
 {q:'O que é um CDB?',c:'Um título em que você empresta dinheiro ao banco e recebe juros',w:['Uma ação de banco','Uma moeda digital'],e:'O CDB (Certificado de Depósito Bancário) é renda fixa, e muitos têm proteção do FGC até um limite.'},
 {q:'O que é um fundo imobiliário (FII)?',c:'Um fundo em que vários investidores compram cotas de imóveis ou títulos imobiliários',w:['Um financiamento de casa','Um tipo de poupança do governo'],e:'Os FIIs costumam distribuir os aluguéis aos cotistas, normalmente todo mês.'},
 {q:'O que é dividendo?',c:'Parte do lucro da empresa distribuída aos acionistas',w:['Um imposto sobre ações','Uma taxa cobrada pela corretora'],e:'Empresas lucrativas podem repartir parte do lucro com quem tem ações.'},
 {q:'O que significa não colocar todos os ovos na mesma cesta?',c:'Diversificar os investimentos',w:['Investir só em um ativo','Guardar dinheiro em casa'],e:'Se uma cesta cai, os outros ovos continuam inteiros.'},
 {q:'O que é rentabilidade real?',c:'O rendimento descontando a inflação',w:['O rendimento antes de qualquer taxa','O lucro total em reais'],e:'Se rende 10% e a inflação é 6%, o ganho real é de cerca de 4%.'},
 {q:'Qual é uma boa prática antes de investir em renda variável?',c:'Ter reserva de emergência e entender o risco',w:['Investir tudo que tiver','Seguir dicas de desconhecidos'],e:'Renda variável oscila, então use dinheiro que você não vai precisar tão cedo.'},
 {q:'Uma promessa de lucro garantido muito acima do mercado costuma ser...',c:'Sinal de golpe',w:['Uma oportunidade segura','Um investimento do governo'],e:'Retorno alto sempre vem com risco alto. Desconfie de garantias milagrosas.'},
 {q:'O que é o FGC?',c:'Fundo que protege depósitos e alguns investimentos bancários até um limite',w:['Um tipo de ação','Um imposto sobre investimentos'],e:'O Fundo Garantidor de Créditos cobre, por exemplo, CDB e poupança até o limite por CPF e instituição.'},
 {q:'Se um ativo sobe 50% e depois cai 50%, você...',c:'Fica com prejuízo',w:['Volta ao mesmo valor','Fica com lucro'],e:'100 vira 150 e depois 75. Perdas percentuais exigem ganhos maiores para recuperar.'}
);
function pushH(i){
 if(!S.ph)S.ph=[];
 while(S.ph.length<M.length)S.ph.push([]);
 var h=S.ph[i];
 if(!h.length)h.push(M[i].p0);
 h.push(S.pr[i]);
 if(h.length>150)h.shift();
}
function drawAllMc(){M.forEach(function(m,i){drawMc(i)})}
function drawMc(i){
 var cv=$('mc'+i);if(!cv||!cv.clientWidth)return;
 var h=(S.ph&&S.ph[i])||[];
 var dpr=window.devicePixelRatio||1,w=cv.clientWidth,ht=cv.clientHeight;
 cv.width=w*dpr;cv.height=ht*dpr;
 var c=cv.getContext('2d');c.scale(dpr,dpr);
 var st=getComputedStyle(host),mut=st.getPropertyValue('--mut').trim(),bd=st.getPropertyValue('--bd').trim(),ac=st.getPropertyValue('--ac').trim(),wn=st.getPropertyValue('--warn').trim();
 c.font='10px system-ui,sans-serif';c.fillStyle=mut;
 if(h.length<2){c.fillText('Coletando dados...',4,ht/2);return}
 var u=S.v.u[i],avg=u>0?S.v.c[i]/u:0;
 var lo=Math.min.apply(null,h),hi=Math.max.apply(null,h),mn=lo,mx=hi;
 if(avg>0){mn=Math.min(mn,avg);mx=Math.max(mx,avg)}
 if(mx-mn<mx*0.002)mx=mn+mx*0.002+1e-9;
 var pad=4,Y=function(v){return 12+(ht-24)*(1-(v-mn)/(mx-mn))},X=function(k){return pad+(w-2*pad)*k/(h.length-1)};
 var col=h[h.length-1]>=h[0]?ac:wn;
 c.strokeStyle=bd;c.lineWidth=1;c.beginPath();c.moveTo(0,ht-12);c.lineTo(w,ht-12);c.stroke();
 if(avg>0){
  c.setLineDash([4,3]);c.strokeStyle=mut;c.beginPath();c.moveTo(0,Y(avg));c.lineTo(w,Y(avg));c.stroke();c.setLineDash([]);
  c.fillText('preço médio '+price(avg),4,Y(avg)-3);
 }
 c.beginPath();
 h.forEach(function(v,k){if(k)c.lineTo(X(k),Y(v));else c.moveTo(X(k),Y(v))});
 c.strokeStyle=col;c.lineWidth=2;c.lineJoin='round';c.stroke();
 c.fillStyle=mut;c.textAlign='left';c.fillText('mín '+price(lo),4,ht-1);
 c.textAlign='right';c.fillText('máx '+price(hi),w-4,ht-1);
}
var VOLK=(function(){try{var v=localStorage.getItem('vol');return v==null?1:+v}catch(e){return 1}})();
function cfm(t){$('cfm').textContent=t}
function openCfg(){$('vol').value=Math.round(VOLK*100);cfm('');$('cfgp').style.display='block'}
function closeCfg(){$('cfgp').style.display='none'}
function refreshAll(){buildMkt();buildUps();update();drawChart();qRender();exRender();rsRender();dvRender();achRender();rkDraw();msTick()}
function doReset(all){
 S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
 if(all)AC={};
 try{localStorage.removeItem(KEY)}catch(e){}
 qCur=null;prev=null;fixState();refreshAll();save();
}
$('cfg').onclick=openCfg;
$('cfgx').onclick=closeCfg;
$('cfgp').onclick=function(e){if(e.target===this)closeCfg()};
$('vol').oninput=function(){VOLK=this.value/100;try{localStorage.setItem('vol',VOLK)}catch(e){}};
$('vol').onchange=function(){beep(660,0.08)};
$('th2').onclick=function(){$('theme').click()};
$('sv').onclick=function(){save();cfm('Progresso salvo ✓')};
$('cgtop').onclick=function(){closeCfg();setTab(0);host.scrollTop=0};
var armA=0,armB=0;
$('rs_a').onclick=function(){
 if(Date.now()>armA){armA=Date.now()+3000;$('rs_a').textContent='Toque de novo para confirmar';setTimeout(function(){$('rs_a').textContent='🔄 Reiniciar partida'},3000);return}
 armA=0;$('rs_a').textContent='🔄 Reiniciar partida';doReset(false);closeCfg();banner('🔄 Partida reiniciada!','up',4000);
};
$('rs_b').onclick=function(){
 if(Date.now()>armB){armB=Date.now()+3000;$('rs_b').textContent='Toque de novo para apagar tudo';setTimeout(function(){$('rs_b').textContent='🗑️ Apagar tudo'},3000);return}
 armB=0;$('rs_b').textContent='🗑️ Apagar tudo';doReset(true);closeCfg();banner('🗑️ Tudo apagado. Boa sorte na nova jornada!','up',4000);
};
$('ex1').onclick=function(){
 var raw=JSON.stringify({S:S,ach:AC,t:Date.now()});
 $('bk').value='JI1:'+btoa(unescape(encodeURIComponent(raw)));
 $('bk').select();
 cfm('Copie o código acima e guarde em lugar seguro.');
};
$('im1').onclick=function(){
 var t=$('bk').value.trim();
 try{
  if(t.indexOf('JI1:')!==0)throw 0;
  var d=JSON.parse(decodeURIComponent(escape(atob(t.slice(4)))));
  if(!d||!d.S||!Array.isArray(d.S.own))throw 0;
  d.S.ex=[];
  S=d.S;AC=d.ach||{};prev=null;qCur=null;
  fixState();refreshAll();save();
  cfm('Progresso importado ✓');
 }catch(e){cfm('Código inválido.')}
};
var qOrdH=[];
Q.push(
 {d:2,q:'Você investe R$ 1.000 a 10% ao ano em juros compostos. Quanto terá após 2 anos?',c:'R$ 1.210',w:['R$ 1.200','R$ 1.100'],e:'Ano 1: 1.000 × 1,10 = 1.100. Ano 2: 1.100 × 1,10 = 1.210. Os juros do segundo ano incidem sobre os juros do primeiro.'},
 {d:2,q:'Pela regra dos 72, em quanto tempo um dinheiro dobra a 12% ao ano?',c:'Cerca de 6 anos',w:['Cerca de 12 anos','Cerca de 3 anos'],e:'Divida 72 pela taxa: 72 / 12 = 6 anos (é uma aproximação).'},
 {d:2,q:'Um investimento rende 12% ao ano e a inflação é 6%. O ganho real é de aproximadamente:',c:'5,7%',w:['6%','18%'],e:'Ganho real = (1,12 / 1,06) - 1, cerca de 5,7%. Não basta subtrair 12 - 6, porque os efeitos se compõem.'},
 {d:2,q:'Uma carteira cai 40%. Para voltar ao valor inicial, ela precisa subir:',c:'Cerca de 67%',w:['40%','60%'],e:'100 vira 60. Para voltar a 100, é preciso uma alta de 40 / 60, cerca de 66,7%.'},
 {d:2,q:'Você comprou 10 ações a R$ 20 e 30 ações a R$ 10. Qual o preço médio?',c:'R$ 12,50',w:['R$ 15,00','R$ 10,00'],e:'Total investido: 200 + 300 = 500, por 40 ações. 500 / 40 = 12,50.'},
 {d:2,q:'Você comprou por R$ 1.000, vendeu por R$ 1.400 e o IR é 15% sobre o lucro. Qual o lucro líquido?',c:'R$ 340',w:['R$ 400','R$ 210'],e:'Lucro bruto = 400. IR = 15% de 400 = 60. Lucro líquido = 340.'},
 {d:2,q:'Se a Selic sobe, o preço de mercado de um título prefixado que você já comprou tende a...',c:'Cair',w:['Subir','Ficar sempre igual'],e:'Títulos novos passam a pagar mais, então os antigos, com taxa menor, perdem valor se forem vendidos antes do vencimento.'},
 {d:2,q:'Qual combinação tende a diversificar melhor?',c:'Ativos que não se movem juntos, como ações e ouro',w:['Várias ações do mesmo setor','Dois fundos com a mesma carteira'],e:'Diversificar de verdade exige ativos pouco correlacionados. Várias ações do mesmo setor costumam cair juntas.'},
 {d:2,q:'Dois investimentos rendem 10% ao ano. O A oscila muito e o B pouco. Qual é melhor ajustado ao risco?',c:'O B, que entrega o mesmo retorno com menos risco',w:['O A, porque oscila mais','São iguais'],e:'Comparar só o retorno é incompleto. Medidas como o índice de Sharpe consideram também a oscilação.'},
 {d:2,q:'Uma taxa de administração de 2% ao ano parece pequena. Em 30 anos, ela tende a...',c:'Consumir uma parte grande do patrimônio final',w:['Não fazer diferença','Aumentar o retorno'],e:'A taxa incide todo ano, inclusive sobre os ganhos futuros, e reduz o efeito dos juros compostos ao longo do tempo.'},
 {d:2,q:'Com inflação de 5% ao ano, quanto poder de compra R$ 100 parados mantêm após 1 ano?',c:'Cerca de R$ 95',w:['R$ 100','R$ 105'],e:'100 / 1,05 ≈ 95,2. O dinheiro é o mesmo, mas compra cerca de 5% menos.'},
 {d:2,q:'Vender rápido o que subiu e segurar o que cai, esperando recuperar, é exemplo de...',c:'Viés comportamental (aversão à perda)',w:['Diversificação','Preço médio'],e:'Muitas pessoas realizam lucros cedo e evitam realizar prejuízos. Esse viés costuma piorar o resultado.'},
 {d:2,q:'Uma ação custa R$ 50 e paga R$ 4 de dividendos por ano. Qual o dividend yield?',c:'8%',w:['4%','12,5%'],e:'4 / 50 = 0,08, ou seja, 8% ao ano.'}
);
var hT=0;
window.addEventListener("resize",function(){if(aberto)drawChart()});
var last=Date.now(),saveT=0,aberto=false,timer=0,iniciado=false;
function tick(){
 var now=Date.now(),dt=Math.min((now-last)/1000,5);last=now;
 if(!isFinite(S.m)||!isFinite(ps()))fixState();
 var g=ps()*dt;S.m+=g;S.tot+=g;
 if(now>=ev.next){
  var r=Math.random();
  if(r<0.6){ev.m=2;ev.until=now+20000;banner("🐂 Bolsa em alta! Renda ×2 por 20s","up",20000)}
  else if(r<0.85){ev.m=0.5;ev.until=now+15000;banner("🐻 Crise no mercado! Renda ×0,5 por 15s","down",15000)}
  else{var b=ps()*60+50;S.m+=b;S.tot+=b;log('Dividendo','Dividendo extra',b);banner("🎁 Dividendo extra: "+brl(b),"up",6000)}
  ev.next=now+40000+Math.random()*50000;
 }
 update();
 $("worth").textContent=brl(worth());
 world(now,dt);
 qTick();
 if(now-exT>2000){exT=now;exRender()}
 emTick(now,dt);
 shock(now);
 $('bm').textContent=brl(S.m)+' · +'+brl(ps())+'/s';
 if(now-dvT>1000){dvT=now;dvRender();achTick()}
 if(now-hT>3000){hT=now;if(!S.h)S.h=[];S.h.push(worth());if(S.h.length>200)S.h.shift();drawChart()}
 if(now-saveT>5000){saveT=now;save()}
}

var CD=1600,cdEnd=0;
function cdStep(){
 var b=$("work"),left=cdEnd-Date.now();
 if(left<=0){b.style.setProperty("--p","100%");b.classList.remove("cd");return}
 b.style.setProperty("--p",((1-left/CD)*100).toFixed(1)+"%");
 requestAnimationFrame(cdStep);
}
$("work").onclick=function(e){
 if(Date.now()<cdEnd)return;
 var v=clickVal();S.m+=v;S.tot+=v;update();pop(e,v);sfx('click');
 cdEnd=Date.now()+CD;
 $("work").classList.add("cd");
 $("work").style.setProperty("--p","0%");
 requestAnimationFrame(cdStep);
};
Array.prototype.forEach.call(raiz.querySelectorAll(".seg[data-q]"),function(b){
 b.onclick=function(){qty=+b.dataset.q;Array.prototype.forEach.call(raiz.querySelectorAll(".seg[data-q]"),function(x){x.classList.toggle("on",x===b)});update()};
});
var armP=0,armR=0;
$("pres").onclick=function(){
 var g=legado()-S.pp;if(g<1)return;
 if(Date.now()>armP){armP=Date.now()+3000;$("pres").textContent="Toque de novo para confirmar";return}
 S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:S.pp+g,t:Date.now()};log('Aposentadoria','Legado +'+g,0);
 armP=0;buildUps();update();save();banner("Nova vida! Legado +"+g,"up",5000);
};
$("reset").onclick=function(){
 if(Date.now()>armR){armR=Date.now()+3000;$("reset").textContent="Toque de novo para apagar tudo";setTimeout(function(){$("reset").textContent="Apagar progresso"},3000);return}
 try{localStorage.removeItem(KEY)}catch(e){}
 S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
 armR=0;$("reset").textContent="Apagar progresso";buildUps();update();
};
$("theme").onclick=function(){
 var r=host,dark=r.getAttribute("data-theme")==="dark"||(!r.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme:dark)").matches);
 r.setAttribute("data-theme",dark?"light":"dark");
};
window.addEventListener("beforeunload",save);

  function abrir() {
    aberto = true;
    last = Date.now();

    if (!iniciado) {
      iniciado = true;
      buildAssets(); load(); fixState(); buildMkt(); buildUps(); update(); drawChart(); qRender(); exRender(); rsRender(); dvRender(); achRender(); rkDraw(); rkInit();
    } else {
      load(); fixState(); prev = null; refreshAll();
    }

    if (!timer) timer = setInterval(tick, 100);
    drawChart();
  }

  function fechar() {
    aberto = false;

    if (timer) clearInterval(timer);

    timer = 0;
    if (iniciado) save();
  }

  return { abrir, fechar };
}

// ----- Abrir, fechar, iniciar -----

const investidorJogo = { api: null };

function abrirInvestidor() {
  const tela = document.getElementById("investidorScreen");
  const campo = document.getElementById("investidorCampo");

  if (!tela || !campo) return;

  if (!investidorJogo.api) {
    if (typeof campo.attachShadow !== "function") return;

    investidorJogo.api = investidorConstruir(campo);
  }

  tela.classList.remove("hidden");
  investidorJogo.api.abrir();
}

function fecharInvestidor() {
  if (investidorJogo.api) investidorJogo.api.fechar();

  document.getElementById("investidorScreen")?.classList.add("hidden");
}

function iniciarInvestidor() {
  document.getElementById("investidorSairBtn")?.addEventListener("click", fecharInvestidor);
}
