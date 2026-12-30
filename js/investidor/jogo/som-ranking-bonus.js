// Investidor Idle — Som, ranking online, evento Selic, missões, dicas e mini-gráficos.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Diz se o som do jogo está ligado no menu geral.
function inv_somLigado(){try{return typeof gerenciadorAudio==='undefined'||gerenciadorAudio.obterPreferenciaSom()}catch(e){return true}}

// Toca um bipe sintetizado (frequência, duração, onda, volume).
function inv_beep(f,d,t,v){
if(!inv_somLigado()||inv_VOLK<=0)return;
try{
inv_AX=inv_AX||new (window.AudioContext||window.webkitAudioContext)();
var o=inv_AX.createOscillator(),g=inv_AX.createGain();
o.type=t||'sine';o.frequency.value=f;g.gain.value=(v||0.05)*inv_VOLK;
o.connect(g);g.connect(inv_AX.destination);o.start();
g.gain.exponentialRampToValueAtTime(0.0001,inv_AX.currentTime+d);o.stop(inv_AX.currentTime+d);
}catch(e){}
}

// Toca o efeito sonoro de nome k (click, buy, win, bad...).
function inv_sfx(k){
if(k==='click')inv_beep(660,0.08,'triangle');
else if(k==='buy')inv_beep(520,0.12,'square',0.03);
else if(k==='win'){inv_beep(784,0.15);setTimeout(function(){inv_beep(1047,0.2)},120)}
else if(k==='bad')inv_beep(180,0.3,'sawtooth',0.04);
}

// Liga o ranking online, quando a plataforma oferece banco de dados.
function inv_rkInit(){
if(!window.claude||!claude.use)return;
Promise.all([claude.use('db'),claude.use('user')]).then(function(r){
if(!r[0]||!r[1])return;
return r[1].id().then(function(id){
 if(!id)return;
 inv_DBH=r[0];inv_USR=r[1];inv_UID=id;
 inv_DBH.collection('rank').orderBy('w','desc').limit(10).onSnapshot(function(s){
  inv_RK=s.docs.map(function(d){var x=d.data()||{};return{id:d.id,w:+x.w||0,pp:+x.pp||0}});
  inv_rkDraw();
 },function(){});
});
}).catch(function(){});
}

// Desenha o ranking.
function inv_rkDraw(){
var b=inv_$('rkl');if(!b)return;
var h='<div class="sub">'+inv_T('Seu recorde de patrimônio:')+' <b>'+inv_brl(inv_AC.pk||0)+'</b></div>';
if(!inv_DBH){b.innerHTML=h+'<div class="sub" style="margin-top:6px">'+inv_T('O ranking com outros jogadores não está disponível nesta versão do jogo.')+'</div>';return}
inv_USR.profiles(inv_RK.map(function(x){return x.id})).then(function(p){
b.innerHTML=h+'<div class="sub" style="margin:6px 0">'+inv_T('Maiores patrimônios já alcançados. Seu nome aparece para quem abrir este jogo.')+'</div>';
inv_RK.forEach(function(x,i){
 var row=document.createElement('div');
 row.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--bd);font-size:14px';
 var nm=document.createElement('span');nm.textContent=(i+1)+'º '+((p[x.id]&&p[x.id].name)||inv_T('Jogador'))+(x.id===inv_UID?' '+inv_T('(você)'):'');
 var v=document.createElement('b');v.textContent=inv_brl(x.w)+(x.pp?' · ⭐'+x.pp:'');
 row.appendChild(nm);row.appendChild(v);b.appendChild(row);
});
}).catch(function(){});
}

// Envia a pontuação e atualiza o ranking de tempos em tempos.
function inv_rkTick(now){
var w=inv_worth();if(w>(inv_AC.pk||0))inv_AC.pk=w;
if(inv_DBH&&inv_UID&&now-inv_rkT>30000&&inv_AC.pk>inv_rkSent*1.02){
inv_rkT=now;inv_rkSent=inv_AC.pk;
inv_DBH.collection('rank').doc(inv_UID).set({w:inv_AC.pk,pp:inv_S.pp||0,t:now}).catch(function(){});
}
}

// Evento da taxa Selic: sorteia altas e quedas que mexem na renda.
function inv_selTick(now){
if(!inv_selNext)inv_selNext=now+150000;
if(now<inv_selNext)return;
inv_selNext=now+180000+Math.random()*120000;
var up=Math.random()<0.5;
inv_sel.m=up?1.6:0.6;inv_sel.until=now+45000;
inv_banner(inv_T(up?'🏦 Selic subiu! Poupança, Tesouro e CDB rendem ×1,6, mas ações tendem a cair (45s)':'🏦 Selic caiu! Poupança, Tesouro e CDB rendem ×0,6, mas ações tendem a subir (45s)'),up?'up':'down',9000);
}

// Mostra e confere a missão atual.
function inv_msTick(){
var b=inv_$('msn');if(!b)return;
var i=inv_S.ms||0;
if(i<inv_MS.length&&inv_MS[i].ok()){
var bn=Math.max(100,inv_ps()*90);inv_S.m+=bn;inv_S.tot+=bn;inv_S.ms=i+1;i=inv_S.ms;
inv_log('Missão','Missão {n} concluída',bn,{n:i});
inv_banner(inv_T('🎯 Missão concluída! Bônus de {v}',{v:inv_brl(bn)}),'up',6000);
}
b.innerHTML=i<inv_MS.length?'🎯 <b>'+inv_T('Missão {n} de {t}:',{n:i+1,t:inv_MS.length})+'</b> '+inv_T(inv_MS[i].t)+'<div class="sub" style="margin-top:4px">'+inv_T('Recompensa: bônus em dinheiro')+'</div>':'🎯 '+inv_T('Todas as missões concluídas! Continue investindo e se aposentando para ganhar Legado.');
}

// Troca a dica do rodapé a cada 25 s.
function inv_tipTick(now){var e=inv_$('tip');if(!e)return;if(now-inv_tpT>25000){inv_tpT=now;e.textContent='💡 '+inv_T(inv_TP[Math.floor(Math.random()*inv_TP.length)])}}

// Guarda o histórico de preços de cada papel para os mini-gráficos.
function inv_pushH(i){
if(!inv_S.ph)inv_S.ph=[];
while(inv_S.ph.length<inv_M.length)inv_S.ph.push([]);
var h=inv_S.ph[i];
if(!h.length)h.push(inv_M[i].p0);
h.push(inv_S.pr[i]);
if(h.length>150)h.shift();
}

// Redesenha todos os mini-gráficos do mercado.
function inv_drawAllMc(){inv_M.forEach(function(m,i){inv_drawMc(i)})}

// Desenha o mini-gráfico do papel i.
function inv_drawMc(i){
var cv=inv_$('mc'+i);if(!cv||!cv.clientWidth)return;
var h=(inv_S.ph&&inv_S.ph[i])||[];
var dpr=window.devicePixelRatio||1,w=cv.clientWidth,ht=cv.clientHeight;
cv.width=w*dpr;cv.height=ht*dpr;
var c=cv.getContext('2d');c.scale(dpr,dpr);
var st=getComputedStyle(inv_host),mut=st.getPropertyValue('--mut').trim(),bd=st.getPropertyValue('--bd').trim(),ac=st.getPropertyValue('--ac').trim(),wn=st.getPropertyValue('--warn').trim();
c.font='10px system-ui,sans-serif';c.fillStyle=mut;
if(h.length<2){c.fillText(inv_T('Coletando dados...'),4,ht/2);return}
var u=inv_S.v.u[i],avg=u>0?inv_S.v.c[i]/u:0;
var lo=Math.min.apply(null,h),hi=Math.max.apply(null,h),mn=lo,mx=hi;
if(avg>0){mn=Math.min(mn,avg);mx=Math.max(mx,avg)}
if(mx-mn<mx*0.002)mx=mn+mx*0.002+1e-9;
var pad=4,Y=function(v){return 12+(ht-24)*(1-(v-mn)/(mx-mn))},X=function(k){return pad+(w-2*pad)*k/(h.length-1)};
var col=h[h.length-1]>=h[0]?ac:wn;
c.strokeStyle=bd;c.lineWidth=1;c.beginPath();c.moveTo(0,ht-12);c.lineTo(w,ht-12);c.stroke();
if(avg>0){
c.setLineDash([4,3]);c.strokeStyle=mut;c.beginPath();c.moveTo(0,Y(avg));c.lineTo(w,Y(avg));c.stroke();c.setLineDash([]);
c.fillText(inv_T('preço médio')+' '+inv_price(avg),4,Y(avg)-3);
}
c.beginPath();
h.forEach(function(v,k){if(k)c.lineTo(X(k),Y(v));else c.moveTo(X(k),Y(v))});
c.strokeStyle=col;c.lineWidth=2;c.lineJoin='round';c.stroke();
c.fillStyle=mut;c.textAlign='left';c.fillText(inv_T('mín')+' '+inv_price(lo),4,ht-1);
c.textAlign='right';c.fillText(inv_T('máx')+' '+inv_price(hi),w-4,ht-1);
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarSomRanking() {
  inv_AX = null;

  inv_DBH = null;

  inv_USR = null;

  inv_UID = null;

  inv_rkSent = 0;

  inv_rkT = 0;

  inv_RK = [];

  inv_sel = {m:1,until:0};

  inv_selNext = 0;

  inv_MS = [
   {t:'Tenha 3 investimentos de renda fixa',ok:function(){return inv_S.own.reduce(function(a,b){return a+b},0)>=3}},
   {t:'Guarde dinheiro na reserva de emergência (aba Mais)',ok:function(){return (inv_S.rs||0)>0}},
   {t:'Compre um ativo de renda variável (aba Mercado)',ok:function(){return inv_S.v.u.some(function(u){return u>0})||inv_S.v.r!==0}},
   {t:'Venda um ativo de renda variável',ok:function(){return inv_S.v.r!==0}},
   {t:'Acerte uma pergunta do quiz (aba Mais)',ok:function(){return (inv_S.qc||0)>=1}},
   {t:'Chegue a R$ 100 mil de patrimônio',ok:function(){return inv_worth()>=1e5}},
   {t:'Diversifique: nota 50+ na diversificação (aba Mercado)',ok:function(){return inv_dvSc>=50}},
   {t:'Chegue a R$ 1 milhão de patrimônio',ok:function(){return inv_worth()>=1e6}},
   {t:'Aposente-se e ganhe Legado (aba Mais)',ok:function(){return inv_S.pp>=1}}
  ];

  inv_tpT = 0;

  inv_AL.push(
   {id:'a11',n:'Colecionador (50 unidades de investimentos)',ic:'🧺',t:function(){return inv_S.own.reduce(function(a,b){return a+b},0)>=50}},
   {id:'a12',n:'Trilionário',ic:'🚀',t:function(){return inv_worth()>=1e12}},
   {id:'a13',n:'Proteção (ouro e dólar na carteira)',ic:'🧲',t:function(){return inv_S.v.u[3]>0&&inv_S.v.u[4]>0}},
   {id:'a14',n:'Missões completas',ic:'🎯',t:function(){return (inv_S.ms||0)>=inv_MS.length}},
   {id:'a15',n:'Apostador (comprou Startup)',ic:'🦄',t:function(){return inv_S.v.u[5]>0}}
  );
}
