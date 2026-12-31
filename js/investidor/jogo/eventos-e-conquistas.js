// Investidor Idle — Diversificação, choques de mercado, abas, conquistas.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Calcula e mostra a nota de diversificação da carteira.
function inv_dvRender(){
inv_ensure();inv_drawAllMc();
var hv=inv_S.v.u.map(function(u,i){return u*inv_S.pr[i]});
var a=[inv_S.m,inv_S.rs||0,inv_worth()-inv_S.m-(inv_S.rs||0)-inv_holdVal()].concat(hv);
var t=a.reduce(function(x,y){return x+y},0);
if(t<=0||!inv_$('dvb'))return;
var sh=a.map(function(x){return x/t});
var hhi=sh.reduce(function(x,y){return x+y*y},0);
var sc=Math.max(0,Math.round((1-hhi)/(1-1/a.length)*100));inv_dvSc=sc;
var lab=inv_T(sc<25?'Muito concentrada':sc<50?'Concentrada':sc<75?'Razoável':'Bem diversificada');
inv_$('dvs').innerHTML=inv_T('Nota de diversificação:')+' <b>'+sc+'/100</b> · '+lab;
inv_$('dvb').innerHTML=sh.map(function(s,i){return '<div style="width:'+(s*100)+'%;background:'+inv_DV[i].c+'"></div>'}).join('');
inv_$('dvl').innerHTML=sh.map(function(s,i){return s>0.005?'<span style="margin-right:10px;white-space:nowrap"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+inv_DV[i].c+'"></span> '+inv_T(inv_DV[i].n)+' '+Math.round(s*100)+'%</span>':''}).join('');
var mx=0;sh.forEach(function(s,i){if(s>sh[mx])mx=i});
inv_$('dvt').textContent=sh[mx]<=0.6?inv_T('Seu patrimônio está espalhado: uma queda em um único ativo pesa menos no total.'):mx===0?inv_T('Seu patrimônio está parado no caixa, onde a inflação corrói o valor.'):inv_T('{p}% do seu patrimônio está em {n}. Se isso desvalorizar, você sente tudo de uma vez.',{p:Math.round(sh[mx]*100),n:inv_T(inv_DV[mx].n)});
}

// Sorteia um choque de mercado (alta ou queda geral).
function inv_shock(now){
if(!inv_shT)inv_shT=now+100000;
if(now<inv_shT)return;
inv_shT=now+90000+Math.random()*80000;
inv_ensure();
var i=Math.floor(Math.random()*inv_M.length),bad=Math.random()<0.7;
var mag=Math.min(0.6,(0.12+Math.random()*0.18)*(1+inv_M[i].vol*8));
var before=inv_worth(),share=before>0?inv_S.v.u[i]*inv_S.pr[i]/before:0;
inv_S.pr[i]=Math.max(inv_M[i].p0*0.15,inv_S.pr[i]*(bad?1-mag:1+mag));
var dv=before>0?(inv_worth()-before)/before*100:0;
var tip=inv_T(share<=0?'Você não tinha esse ativo, então não sentiu nada.':share>0.5?'Você estava concentrado nele: quem concentra sente mais.':'A diversificação amorteceu o impacto.');
inv_banner(inv_T(bad?'📰 Notícia ruim: {n} caiu {m}%. Seu patrimônio total variou {p}. {t}':'📰 Boa notícia: {n} subiu {m}%. Seu patrimônio total variou {p}. {t}',{n:inv_T(inv_M[i].n),m:Math.round(mag*100),p:inv_pc(dv),t:tip}),bad?'down':'up',10000);
}

// Conserta números inválidos (NaN, infinito) no estado salvo.
function inv_fixState(){
function fx(v,d){return typeof v==='number'&&isFinite(v)?v:d}
inv_ensure();
inv_S.m=fx(inv_S.m,0);inv_S.tot=fx(inv_S.tot,0);inv_S.pp=fx(inv_S.pp,0);inv_S.rs=fx(inv_S.rs,0);inv_S.lost=fx(inv_S.lost,0);inv_S.ir=fx(inv_S.ir,1.5);
inv_S.own=inv_A.map(function(_,i){return fx(inv_S.own[i],0)});
inv_S.v.u=inv_M.map(function(_,i){return fx(inv_S.v.u[i],0)});
inv_S.v.c=inv_M.map(function(_,i){return fx(inv_S.v.c[i],0)});
inv_S.v.r=fx(inv_S.v.r,0);
inv_S.pr=inv_M.map(function(m,i){return fx(inv_S.pr[i],m.p0)});
}

// Mostra o número flutuante '+R$' no clique.
function inv_pop(e,v){
var d=document.createElement('div');
d.textContent='+'+inv_brl(v);
d.style.cssText='position:fixed;left:'+((e&&e.clientX)||innerWidth/2)+'px;top:'+((e&&e.clientY)||innerHeight/2)+'px;pointer-events:none;font-weight:800;color:var(--ac);z-index:9;transform:translate(-50%,-50%);animation:fl .9s ease-out forwards';
inv_raiz.querySelector(".inv").appendChild(d);setTimeout(function(){d.remove()},900);
invFxClique(e);
}

// Troca a aba visível (0, 1 ou 2).
function inv_setTab(n){
for(var k=0;k<3;k++){inv_$('t'+k).classList.toggle('on',k===n);inv_$('tb'+k).classList.toggle('on',k===n)}
if(n===1)inv_dvRender();
if(n===2){inv_exRender();inv_rsRender()}
}

// Desenha a lista de conquistas.
function inv_achRender(){
var b=inv_$('achl');if(!b)return;
var n=inv_AL.filter(function(a){return inv_AC[a.id]}).length;
b.innerHTML='<div class="sub" style="margin-bottom:4px">'+inv_T('{n} de {t} desbloqueadas',{n:n,t:inv_AL.length})+'</div>'+inv_AL.map(function(a){var on=inv_AC[a.id];return '<div style="display:flex;align-items:center;gap:10px;padding:5px 0;opacity:'+(on?1:0.4)+'"><span style="font-size:22px;filter:'+(on?'none':'grayscale(1)')+'">'+a.ic+'</span><span style="font-size:14px">'+inv_T(a.n)+'</span></div>'}).join('');
}

// Concede a conquista id, com aviso e som.
function inv_awardAch(id){
if(inv_AC[id])return;inv_AC[id]=1;
var a=inv_AL.filter(function(x){return x.id===id})[0];
if(a)inv_banner(inv_T('🏆 Conquista: {n}',{n:inv_T(a.n)}),'up',6000);
inv_achRender();
invFxComemorar();
}

// Roda as verificações periódicas (conquistas, ranking, Selic, missões, dicas).
function inv_achTick(){inv_ensure();inv_rkTick(Date.now());inv_selTick(Date.now());inv_msTick();inv_tipTick(Date.now());inv_AL.forEach(function(a){if(!inv_AC[a.id]&&a.t())inv_awardAch(a.id)})}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarEventosConquistas() {
  inv_dvT = 0;

  inv_shT = 0;

  [0,1,2].forEach(function(n){inv_$('tb'+n).onclick=function(){inv_setTab(n)}});

  inv_AC = {};

  inv_dvSc = 0;

  inv_FEE = 0.003;

  inv_AL = [
   {id:'a1',n:'Primeiro investimento',ic:'🌱',t:function(){return inv_S.own.some(function(x){return x>0})}},
   {id:'a2',n:'Primeiro milhão',ic:'💵',t:function(){return inv_worth()>=1e6}},
   {id:'a3',n:'Bilionário',ic:'💎',t:function(){return inv_worth()>=1e9}},
   {id:'a4',n:'Carteira diversificada (nota 75+)',ic:'🥧',t:function(){return inv_dvSc>=75}},
   {id:'a5',n:'Reserva de emergência completa',ic:'🛡️',t:function(){return (inv_S.rs||0)>=inv_emCost()*3}},
   {id:'a6',n:'Primeiro lucro realizado',ic:'✅',t:function(){return inv_S.v.r>0}},
   {id:'a7',n:'Contribuinte (pagou IR)',ic:'🧾',t:function(){return (inv_S.taxes||0)>0}},
   {id:'a8',n:'Estudioso (5 acertos no quiz)',ic:'🧠',t:function(){return (inv_S.qc||0)>=5}},
   {id:'a9',n:'Aposentado (primeiro Legado)',ic:'🌅',t:function(){return inv_S.pp>=1}},
   {id:'a10',n:'Sem desespero (a reserva pagou um imprevisto)',ic:'🏅',t:function(){return false}}
  ];
}
