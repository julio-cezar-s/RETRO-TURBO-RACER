/* js/investidor/jogo.js
   INVESTIDOR IDLE: jogo de investimentos "idle" (renda fixa, mercado, reserva de emergência, quiz, conquistas e aposentadoria).
   Veio de um HTML pronto e foi encaixado sem mudar a jogabilidade: roda dentro de um Shadow DOM (o CSS e os ids dele
   não vazam para os outros jogos e vice-versa), só liga o relógio enquanto a tela está aberta e usa a opção de som
   geral do projeto (js/audio/gerenciador.js). O progresso fica em localStorage ("jogo-investimentos-v1").
   A tela de escolha (js/tela-inicial/menu.js) chama abrirInvestidor(). Os textos do jogo são em português e traduzidos por js/investidor/idiomas/.
*/


function investidorConstruir(host) {
  const raiz = host.attachShadow({ mode: "open" });

  // O estilo é um arquivo à parte (css/investidor/jogo.css), carregado dentro do Shadow DOM;
  // a partida só começa depois dele (ou de 2,5 s, se algo falhar) para o gráfico ler as cores certas.
  const estilo = document.createElement("link");

  estilo.rel = "stylesheet";
  estilo.href = "css/investidor/jogo.css?v=" + (typeof VERSAO_DO_JOGO !== "undefined" ? VERSAO_DO_JOGO : "");
  raiz.appendChild(estilo);

  const estiloPronto = new Promise((resolver) => {
    estilo.onload = resolver;
    estilo.onerror = resolver;
    setTimeout(resolver, 2500);
  });

  const corpo = document.createElement("div");

  corpo.innerHTML = INVESTIDOR_HTML;
  raiz.appendChild(corpo.firstElementChild);

  // Dados (js/investidor/dados/): o jogo usa os mesmos nomes curtos do original
  var A = INVESTIDOR_ATIVOS, U = INVESTIDOR_MELHORIAS, M = INVESTIDOR_MERCADO, Q = INVESTIDOR_PERGUNTAS.slice();
  var EM = INVESTIDOR_IMPREVISTOS, DV = INVESTIDOR_DIVERSIFICACAO, TP = INVESTIDOR_DICAS, LQ = INVESTIDOR_LIQUIDEZ;

var T = investidorT;
function lc(){var i=investidorIdioma();return i==='en'?'en-US':i==='es'?'es-ES':'pt-BR'}
function dec(x,d){var t=x.toFixed(d);return investidorIdioma()==='en'?t:t.replace('.',',')}
function tp(p){var o={};for(var k in p){o[k]=typeof p[k]==='string'?T(p[k]):p[k]}return o}
function un(u){return T(u.n,u.a?{a:T(u.a)}:null)}
function ud(u){return T(u.d,u.a?{a:T(u.a)}:null)}
function qT(i){var l=investidorIdioma(),b=Q[i],t=INVESTIDOR_TEXTOS[l]&&INVESTIDOR_TEXTOS[l].quiz&&INVESTIDOR_TEXTOS[l].quiz[i];return t||b}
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

function save(){if(!carregado)return;try{localStorage.setItem(KEY,JSON.stringify({S:S,ach:AC,t:Date.now()}))}catch(e){}}
function load(){
 try{
  var r=localStorage.getItem(KEY);if(!r)return;
  var d=JSON.parse(r);if(!d||!d.S)return;
  S=d.S;AC=d.ach||{};while(S.own.length<A.length)S.own.push(0);
  var secs=Math.min((Date.now()-d.t)/1000,28800);
  if(secs>60){var g=ps()*secs*0.5;S.m+=g;S.tot+=g;if(g>0)banner(T("Enquanto você estava fora, rendeu {v}",{v:brl(g)}),"up",6000)}
 }catch(e){}
}

var bannerT=0;
function banner(t,c,ms){sfx(c==='up'?'win':'bad');var e=$("ev");e.textContent=t;e.className=c;bannerT=Date.now()+ms}

function buildAssets(){
 var box=$("assets");box.innerHTML="";
 A.forEach(function(a,i){
  var b=document.createElement("button");b.className="item";b.id="as"+i;
  b.innerHTML='<span class="ic">'+a.ic+'</span><span class="in"><b>'+T(a.n)+'</b><small id="ai'+i+'"></small></span><span class="co" id="ac'+i+'"></span><span class="ow" id="ao'+i+'"></span>';
  b.onclick=function(){buy(i)};
  box.appendChild(b);
 });
}
function buy(i){
 var n=qty===0?maxN(i):qty;if(!(n>=1))return;
 var c=costN(i,n);if(!(c<=S.m))return;
 S.m-=c;S.own[i]+=n;log('Compra','{n}× {a}',-c,{n:n,a:A[i].n});buildUps();update();sfx('buy');
}
function buildUps(){
 var box=$("ups");box.innerHTML="";var any=false;
 U.forEach(function(u){
  if(S.up[u.id])return;
  if(u.k!=="c"&&S.own[u.k]<u.need)return;
  any=true;
  var b=document.createElement("button");b.className="item";b.dataset.cost=u.cost;b.dataset.id=u.id;
  b.innerHTML='<span class="ic">'+u.ic+'</span><span class="in"><b>'+un(u)+'</b><small>'+ud(u)+'</small></span><span class="co">'+brl(u.cost)+'</span>';
  b.onclick=function(){if(S.m>=u.cost){S.m-=u.cost;S.up[u.id]=1;log('Melhoria',u.n,-u.cost,u.a?{a:u.a}:null);buildUps();update()}};
  box.appendChild(b);
 });
 if(!any)box.innerHTML='<div class="sub">'+T('Nenhuma melhoria disponível ainda. Compre mais investimentos!')+'</div>';
}
function update(){
 $("money").textContent=brl(S.m);
 $("ps").textContent="+"+brl(ps())+" "+T("por segundo")+(S.pp?" · "+T("Legado")+" "+S.pp:"");
 $("pp").textContent=S.pp?"⭐ "+S.pp:"";
 $("work").textContent=T("💼 Trabalhar (+{v})",{v:brl(clickVal())});
 A.forEach(function(a,i){
  var n=qty===0?Math.max(1,maxN(i)):qty,c=costN(i,n);
  $("ai"+i).textContent=T("{v}/s cada · liquidez {l}",{v:"+"+brl(a.i*amult(i)*gmult()),l:T(LQ[i]>=0.9?"alta":LQ[i]>=0.6?"média":"baixa")});
  $("ac"+i).textContent=(n>1?"×"+n+" · ":"")+brl(c);
  $("ao"+i).textContent=S.own[i];
  $("as"+i).disabled=c>S.m;
 });
 var us=$("ups").children;
 for(var k=0;k<us.length;k++){var d=us[k].dataset;if(d.cost)us[k].disabled=+d.cost>S.m}
 var g=legado()-S.pp;
 $("pres").textContent=g>0?T("🌅 Aposentar-se (+{g} de Legado)",{g:g}):T("🌅 Aposentadoria (precisa render mais: {v} no total)",{v:brl(1e6)});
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
 if(h.length<2){c.fillText(T("Coletando dados..."),pad,ht/2);return}
 var L=h.map(function(v){return Math.log10(v+1)}),mx=Math.max.apply(null,L),mn=Math.min.apply(null,L);
 if(mx-mn<0.3)mx=mn+0.3;
 c.beginPath();
 L.forEach(function(v,i){var x=pad+pw*i/(L.length-1),y=8+ph*(1-(v-mn)/(mx-mn));if(i)c.lineTo(x,y);else c.moveTo(x,y)});
 c.strokeStyle=ac;c.lineWidth=2.5;c.lineJoin="round";c.stroke();
 c.lineTo(pad+pw,8+ph);c.lineTo(pad,8+ph);c.closePath();
 c.globalAlpha=0.12;c.fillStyle=ac;c.fill();c.globalAlpha=1;
 c.fillStyle=mut;c.textAlign="left";
 c.fillText(T("Escala logarítmica · últimos ~{n} min",{n:Math.max(1,Math.round(h.length*3/60))}),pad,ht-6);
}
function ensure(){
 if(!S.v)S.v={u:M.map(function(){return 0}),c:M.map(function(){return 0}),r:0};
 if(!S.pr)S.pr=M.map(function(m){return m.p0});
 if(S.lost==null)S.lost=0;
 if(S.ir==null)S.ir=1.5;
}
function holdVal(){var t=0;M.forEach(function(m,i){t+=S.v.u[i]*S.pr[i]});return t}
function pc(x){return (x>=0?'+':'')+dec(x,1)+'%'}
function price(p){return p>=1000?brl(p):'R$ '+dec(p,2)}
function gauss(){return (Math.random()+Math.random()+Math.random()-1.5)*2}
function buildMkt(){
 var box=$('mkt');box.innerHTML='';
 M.forEach(function(m,i){
  var d=document.createElement('div');d.className='mk';
  d.innerHTML='<div class="top"><b>'+m.ic+' '+T(m.n)+'</b><span id="mp'+i+'"></span></div>'+
   '<small class="sub">'+T('Risco {r} · {d}',{r:T(m.risk),d:T(m.d)})+'</small>'+
   '<canvas class="mc" id="mc'+i+'"></canvas>'+
   '<div class="sub" id="mi'+i+'" style="margin-top:6px"></div>'+
   '<div class="btns"><button id="mba'+i+'">'+T('Comprar 10%')+'</button><button id="mbb'+i+'">'+T('Comprar 50%')+'</button><button id="mvs'+i+'">'+T('Vender tudo')+'</button></div>';
  box.appendChild(d);
  $('mba'+i).onclick=function(){mbuy(i,0.1)};
  $('mbb'+i).onclick=function(){mbuy(i,0.5)};
  $('mvs'+i).onclick=function(){msell(i)};
 });
}
function mbuy(i,f){
 ensure();var spend=S.m*f;if(spend<1)return;
 var fee=spend*FEE;if(!(S.v.u[i]>0))(S.v.t=S.v.t||[])[i]=Date.now();S.fees=(S.fees||0)+fee;S.m-=spend;S.v.u[i]+=(spend-fee)/S.pr[i];S.v.c[i]+=spend;log('Compra','{n} a {p}',-spend,{n:M[i].n,p:price(S.pr[i])});update();updMkt();sfx('buy');
}
function msell(i){
 ensure();var u=S.v.u[i];if(u<=0)return;
 var gross=u*S.pr[i],fee=gross*FEE,val=gross-fee,cost=S.v.c[i],pl=val-cost,held=Date.now()-((S.v.t||[])[i]||0),rate=held<120000?0.225:0.15,tax=pl>0?pl*rate:0,pct=cost>0?pl/cost*100:0;S.fees=(S.fees||0)+fee;S.taxes=(S.taxes||0)+tax;
 S.m+=val-tax;if(pl>tax)S.tot+=pl-tax;S.v.r+=pl-tax;S.v.u[i]=0;S.v.c[i]=0;log('Venda','{n} ({r} {p})',val-tax,{n:M[i].n,r:pl>=0?'lucro':'prejuízo',p:pc(pct)});
 var rt=dec(rate*100,rate===0.15?0:1),pp2={n:T(M[i].n),v:brl(Math.abs(pl)),p:pc(pct),ir:brl(tax),r:rt,x:held<120000?T(', mais alto por vender em menos de 2 min'):'',f:brl(fee),l:brl(pl-tax)};
 banner(pl>=0?T('✅ Vendeu {n} com lucro de {v} ({p}). IR: {ir} ({r}%{x}), corretagem {f}. Líquido: {l}',pp2):T('❌ Vendeu {n} com prejuízo de {v} ({p}). Se tivesse esperado, o preço poderia ter se recuperado, mas também poderia cair mais.',pp2),pl>=0?'up':'down',9000);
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
   if(sp)banner(T('📈 Inflação disparou! Dinheiro parado perde mais valor'),'down',8000);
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
  $('mi'+i).innerHTML=u>0?T('Você tem {u} · preço médio {pm} · valor {v} · {r}',{u:dec(u,3),pm:price(cost/u),v:brl(val),r:'<b class="'+(pl>=0?'gain':'loss')+'">'+T(pl>=0?'lucro':'prejuízo')+' '+brl(Math.abs(pl))+' ('+pc(cost>0?pl/cost*100:0)+')</b>'}):T('Sem posição.');
  $('mba'+i).disabled=$('mbb'+i).disabled=S.m<1;
  $('mvs'+i).disabled=u<=0;
 });
 var r=S.v.r;
 $('real').innerHTML=T('Resultado realizado nas vendas:')+' <b class="'+(r>=0?'gain':'loss')+'">'+(r>=0?'+':'-')+brl(Math.abs(r))+'</b>';
 var w=worth(),nom=w>0?ps()*60/w*100:0;
 $('inf').textContent=T('🔻 Inflação: {i}%/min sobre o caixa parado (já perdeu {l}) · rendimento do patrimônio: {n}%/min',{i:dec(S.ir,1),l:brl(S.lost),n:dec(nom,1)});
}
var qCur=null,qOrd=[];
function shuf(a){return a.sort(function(){return Math.random()-0.5})}
function qRender(){
 var b=$('quiz');if(!b)return;
 if(!qCur){
  b.innerHTML='<div class="sub">'+T('Acertos: {c} de {t}. Acerte para ganhar um bônus em dinheiro!',{c:S.qc||0,t:S.qt||0})+'</div><button class="pres" id="qgo" style="margin-top:8px;border-color:var(--ac);color:var(--ac)"></button><button class="pres" id="qgo2" style="margin-top:8px;border-color:var(--gold);color:var(--gold)"></button>';
  $('qgo').onclick=function(){qStart(1)};$('qgo2').onclick=function(){qStart(2)};qTick();return;
 }
 var tr=qT(qCur.i);
 if(qCur.res){
  var res=qCur.res;
  b.innerHTML='<b class="'+(res.ok?'gain':'loss')+'">'+(res.ok?T('✅ Correto! Bônus de {v}',{v:brl(res.bn)}):T('❌ Não foi dessa vez. Resposta certa: {r}',{r:tr.c}))+'</b><div class="sub" style="margin:6px 0 10px">'+tr.e+'</div><button class="seg" id="qok" style="width:100%">'+T('Continuar')+'</button>';
  $('qok').onclick=function(){qCur=null;qRender()};return;
 }
 var h=(qCur.lv===2?'<div class="sub" style="color:var(--gold);margin-bottom:4px">'+T('🔥 Difícil · bônus ×3')+'</div>':'')+'<b>'+tr.q+'</b><div style="margin-top:8px">';
 qCur.opts.forEach(function(o,i){h+='<button class="item" data-i="'+i+'" style="padding:10px;margin-bottom:6px"><span class="in">'+(o.k<0?tr.c:tr.w[o.k])+'</span></button>'});
 b.innerHTML=h+'</div>';
 Array.prototype.forEach.call(b.querySelectorAll('.item'),function(x){x.onclick=function(){qAnswer(+x.dataset.i)}});
}
function qStart(lv){lv=lv||1;
 if(Date.now()<(S.qn||0))return;
 var pool=lv===2?qOrdH:qOrd;
 if(!pool.length){var ids=[];Q.forEach(function(x,i){if((x.d||1)===lv)ids.push(i)});pool.push.apply(pool,shuf(ids))}
 var qi=pool.pop(),q=Q[qi];
 var opts=shuf([{k:-1,ok:1}].concat(q.w.map(function(t,j){return{k:j,ok:0}})));
 qCur={i:qi,opts:opts,lv:lv};qRender();
}
function qAnswer(i){
 if(!qCur||qCur.res)return;
 var o=qCur.opts[i];S.qt=(S.qt||0)+1;S.qn=Date.now()+90000;
 if(o.ok){var bn=Math.max(100,ps()*120)*(qCur.lv===2?3:1);S.m+=bn;S.tot+=bn;S.qc=(S.qc||0)+1;log('Quiz','Resposta certa',bn);qCur.res={ok:1,bn:bn}}
 else qCur.res={ok:0};
 qRender();update();
}
function qTick(){
 var btn=$('qgo'),b2=$('qgo2');if(!btn)return;
 var left=(S.qn||0)-Date.now();
 btn.disabled=left>0;
 btn.textContent=left>0?T('Próximo quiz em {s}s',{s:Math.ceil(left/1000)}):T('🧠 Pergunta fácil (+bônus)');
 if(b2){b2.disabled=left>0;b2.textContent=left>0?T('Próximo quiz em {s}s',{s:Math.ceil(left/1000)}):T('🔥 Pergunta difícil (bônus ×3)')}
}
var exAll=false,exT=0;
function sgn(v){return (v>=0?'+':'-')+brl(Math.abs(v))}
function log(k,d,v,p){
 if(!S.ex)S.ex=[];
 S.ex.unshift({t:Date.now(),k:k,d:d,v:v,p:p||null});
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
 rep.innerHTML=row(T('Patrimônio total'),brl(w))+row(T('Em caixa'),brl(S.m))+row(T('Reserva de emergência'),brl(S.rs||0))+row(T('Renda fixa e negócios (investido)'),brl(fx))+row(T('Renda variável (valor atual)'),brl(hv))+row(T('Resultado realizado (vendas)'),sgn(re),re>=0?'gain':'loss')+row(T('Resultado não realizado'),sgn(un),un>=0?'gain':'loss')+row(T('Total na renda variável'),sgn(tot),tot>=0?'gain':'loss')+row(T('Perdido para a inflação'),brl(S.lost||0),'loss')+row(T('Taxas e impostos pagos'),brl((S.fees||0)+(S.taxes||0)),'loss')+row(T('Renda por segundo'),brl(ps()))+row(T('Quiz'),T('{c} acertos de {t}',{c:S.qc||0,t:S.qt||0}));
 var ex=S.ex||[],list=exAll?ex:ex.slice(0,10);
 $('exl').innerHTML=list.length?list.map(function(e){
  var hh=new Date(e.t).toLocaleTimeString(lc());
  var val=e.v?'<b class="'+(e.v>=0?'gain':'loss')+'">'+sgn(e.v)+'</b>':'<b>—</b>';
  return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--bd);font-size:13px"><span><b>'+T(e.k)+'</b> · '+T(e.d,tp(e.p))+'<br><small class="sub">'+hh+'</small></span>'+val+'</div>';
 }).join(''):'<div class="sub">'+T('Nenhuma movimentação ainda.')+'</div>';
 $('exm').textContent=exAll?T('Ver só as últimas 10'):T('Ver todas ({n})',{n:ex.length});
 $('exm').style.display=ex.length>10?'block':'none';
}
$('exm').onclick=function(){exAll=!exAll;exRender()};
function emCost(){return Math.max(100,worth()*0.04+ps()*30)}
function rsRender(){
 var r=S.rs||0,t=emCost()*3;
 $('rsv').textContent=brl(r);
 $('rsb').style.width=Math.min(100,r/t*100)+'%';
 $('rst').textContent=T('Meta: {t} (cobre cerca de 3 imprevistos de ~{c})',{t:brl(t),c:brl(emCost())})+(r>=t?' · '+T('reserva completa')+' ✅':'');
 $('rs1').disabled=$('rs2').disabled=S.m<1;
 $('rs3').disabled=r<=0;
}
function rsMove(f){var mv=S.m*f;if(mv<1)return;S.m-=mv;S.rs=(S.rs||0)+mv;log('Reserva','Guardou {v}',0,{v:brl(mv)});update();rsRender()}
$('rs1').onclick=function(){rsMove(0.1)};
$('rs2').onclick=function(){rsMove(0.25)};
$('rs3').onclick=function(){var r=S.rs||0;if(r<=0)return;S.m+=r;S.rs=0;log('Reserva','Resgatou {v}',0,{v:brl(r)});update();rsRender()};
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
   log('Venda forçada','{n} ({r} {v})',take,{n:m.n,r:pl>=0?'lucro':'prejuízo',v:brl(Math.abs(pl))});
  });
 }
 var lost=0,k=0;
 for(var i=0;i<A.length&&need>0;i++){
  while(need>0&&S.own[i]>0&&k<500){need-=A[i].c*Math.pow(R,S.own[i]-1)*LQ[i];S.own[i]--;lost++;k++}
 }
 if(need<0)S.m+=-need;
 var ok=fromR>=cost-0.01,msg;if(ok)awardAch('a10');
 var mp={n:T(n),v:brl(cost)};
 if(ok)msg=T('🛡️ {n}: a reserva pagou {v}. Sem desespero!',mp);
 else if(!sold.length&&!lost)msg=T('⚠️ {n} ({v}): a reserva não bastou, o caixa pagou o resto.',mp);
 else{mp.s=sold.length?' ('+sold.map(function(x){return T(x)}).join(', ')+')':'';mp.l=lost?' '+T('e {k} unidade(s) de renda fixa com desconto',{k:lost}):'';msg=T('🚨 {n} ({v}) sem reserva suficiente: foi preciso vender investimentos{s}{l}. Uma reserva evita isso!',mp)}
 banner(msg,ok?'up':'down',10000);
 log('Imprevisto',n,-cost);
 buildUps();update();
}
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
 var lab=T(sc<25?'Muito concentrada':sc<50?'Concentrada':sc<75?'Razoável':'Bem diversificada');
 $('dvs').innerHTML=T('Nota de diversificação:')+' <b>'+sc+'/100</b> · '+lab;
 $('dvb').innerHTML=sh.map(function(s,i){return '<div style="width:'+(s*100)+'%;background:'+DV[i].c+'"></div>'}).join('');
 $('dvl').innerHTML=sh.map(function(s,i){return s>0.005?'<span style="margin-right:10px;white-space:nowrap"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+DV[i].c+'"></span> '+T(DV[i].n)+' '+Math.round(s*100)+'%</span>':''}).join('');
 var mx=0;sh.forEach(function(s,i){if(s>sh[mx])mx=i});
 $('dvt').textContent=sh[mx]<=0.6?T('Seu patrimônio está espalhado: uma queda em um único ativo pesa menos no total.'):mx===0?T('Seu patrimônio está parado no caixa, onde a inflação corrói o valor.'):T('{p}% do seu patrimônio está em {n}. Se isso desvalorizar, você sente tudo de uma vez.',{p:Math.round(sh[mx]*100),n:T(DV[mx].n)});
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
 var tip=T(share<=0?'Você não tinha esse ativo, então não sentiu nada.':share>0.5?'Você estava concentrado nele: quem concentra sente mais.':'A diversificação amorteceu o impacto.');
 banner(T(bad?'📰 Notícia ruim: {n} caiu {m}%. Seu patrimônio total variou {p}. {t}':'📰 Boa notícia: {n} subiu {m}%. Seu patrimônio total variou {p}. {t}',{n:T(M[i].n),m:Math.round(mag*100),p:pc(dv),t:tip}),bad?'down':'up',10000);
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
 b.innerHTML='<div class="sub" style="margin-bottom:4px">'+T('{n} de {t} desbloqueadas',{n:n,t:AL.length})+'</div>'+AL.map(function(a){var on=AC[a.id];return '<div style="display:flex;align-items:center;gap:10px;padding:5px 0;opacity:'+(on?1:0.4)+'"><span style="font-size:22px;filter:'+(on?'none':'grayscale(1)')+'">'+a.ic+'</span><span style="font-size:14px">'+T(a.n)+'</span></div>'}).join('');
}
function awardAch(id){
 if(AC[id])return;AC[id]=1;
 var a=AL.filter(function(x){return x.id===id})[0];
 if(a)banner(T('🏆 Conquista: {n}',{n:T(a.n)}),'up',6000);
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
 var h='<div class="sub">'+T('Seu recorde de patrimônio:')+' <b>'+brl(AC.pk||0)+'</b></div>';
 if(!DBH){b.innerHTML=h+'<div class="sub" style="margin-top:6px">'+T('O ranking com outros jogadores não está disponível nesta versão do jogo.')+'</div>';return}
 USR.profiles(RK.map(function(x){return x.id})).then(function(p){
  b.innerHTML=h+'<div class="sub" style="margin:6px 0">'+T('Maiores patrimônios já alcançados. Seu nome aparece para quem abrir este jogo.')+'</div>';
  RK.forEach(function(x,i){
   var row=document.createElement('div');
   row.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--bd);font-size:14px';
   var nm=document.createElement('span');nm.textContent=(i+1)+'º '+((p[x.id]&&p[x.id].name)||T('Jogador'))+(x.id===UID?' '+T('(você)'):'');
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
 banner(T(up?'🏦 Selic subiu! Poupança, Tesouro e CDB rendem ×1,6, mas ações tendem a cair (45s)':'🏦 Selic caiu! Poupança, Tesouro e CDB rendem ×0,6, mas ações tendem a subir (45s)'),up?'up':'down',9000);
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
  log('Missão','Missão {n} concluída',bn,{n:i});
  banner(T('🎯 Missão concluída! Bônus de {v}',{v:brl(bn)}),'up',6000);
 }
 b.innerHTML=i<MS.length?'🎯 <b>'+T('Missão {n} de {t}:',{n:i+1,t:MS.length})+'</b> '+T(MS[i].t)+'<div class="sub" style="margin-top:4px">'+T('Recompensa: bônus em dinheiro')+'</div>':'🎯 '+T('Todas as missões concluídas! Continue investindo e se aposentando para ganhar Legado.');
}
var tpT=0;
function tipTick(now){var e=$('tip');if(!e)return;if(now-tpT>25000){tpT=now;e.textContent='💡 '+T(TP[Math.floor(Math.random()*TP.length)])}}
AL.push(
 {id:'a11',n:'Colecionador (50 unidades de investimentos)',ic:'🧺',t:function(){return S.own.reduce(function(a,b){return a+b},0)>=50}},
 {id:'a12',n:'Trilionário',ic:'🚀',t:function(){return worth()>=1e12}},
 {id:'a13',n:'Proteção (ouro e dólar na carteira)',ic:'🧲',t:function(){return S.v.u[3]>0&&S.v.u[4]>0}},
 {id:'a14',n:'Missões completas',ic:'🎯',t:function(){return (S.ms||0)>=MS.length}},
 {id:'a15',n:'Apostador (comprou Startup)',ic:'🦄',t:function(){return S.v.u[5]>0}}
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
 if(h.length<2){c.fillText(T('Coletando dados...'),4,ht/2);return}
 var u=S.v.u[i],avg=u>0?S.v.c[i]/u:0;
 var lo=Math.min.apply(null,h),hi=Math.max.apply(null,h),mn=lo,mx=hi;
 if(avg>0){mn=Math.min(mn,avg);mx=Math.max(mx,avg)}
 if(mx-mn<mx*0.002)mx=mn+mx*0.002+1e-9;
 var pad=4,Y=function(v){return 12+(ht-24)*(1-(v-mn)/(mx-mn))},X=function(k){return pad+(w-2*pad)*k/(h.length-1)};
 var col=h[h.length-1]>=h[0]?ac:wn;
 c.strokeStyle=bd;c.lineWidth=1;c.beginPath();c.moveTo(0,ht-12);c.lineTo(w,ht-12);c.stroke();
 if(avg>0){
  c.setLineDash([4,3]);c.strokeStyle=mut;c.beginPath();c.moveTo(0,Y(avg));c.lineTo(w,Y(avg));c.stroke();c.setLineDash([]);
  c.fillText(T('preço médio')+' '+price(avg),4,Y(avg)-3);
 }
 c.beginPath();
 h.forEach(function(v,k){if(k)c.lineTo(X(k),Y(v));else c.moveTo(X(k),Y(v))});
 c.strokeStyle=col;c.lineWidth=2;c.lineJoin='round';c.stroke();
 c.fillStyle=mut;c.textAlign='left';c.fillText(T('mín')+' '+price(lo),4,ht-1);
 c.textAlign='right';c.fillText(T('máx')+' '+price(hi),w-4,ht-1);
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
$('sv').onclick=function(){save();cfm(T('Progresso salvo ✓'))};
$('cgtop').onclick=function(){closeCfg();setTab(0);host.scrollTop=0};
var armA=0,armB=0;
$('rs_a').onclick=function(){
 if(Date.now()>armA){armA=Date.now()+3000;$('rs_a').textContent=T('Toque de novo para confirmar');setTimeout(function(){$('rs_a').textContent=T('🔄 Reiniciar partida')},3000);return}
 armA=0;$('rs_a').textContent=T('🔄 Reiniciar partida');doReset(false);closeCfg();banner(T('🔄 Partida reiniciada!'),'up',4000);
};
$('rs_b').onclick=function(){
 if(Date.now()>armB){armB=Date.now()+3000;$('rs_b').textContent=T('Toque de novo para apagar tudo');setTimeout(function(){$('rs_b').textContent=T('🗑️ Apagar tudo')},3000);return}
 armB=0;$('rs_b').textContent=T('🗑️ Apagar tudo');doReset(true);closeCfg();banner(T('🗑️ Tudo apagado. Boa sorte na nova jornada!'),'up',4000);
};
$('ex1').onclick=function(){
 var raw=JSON.stringify({S:S,ach:AC,t:Date.now()});
 $('bk').value='JI1:'+btoa(unescape(encodeURIComponent(raw)));
 $('bk').select();
 cfm(T('Copie o código acima e guarde em lugar seguro.'));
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
  cfm(T('Progresso importado ✓'));
 }catch(e){cfm(T('Código inválido.'))}
};
var qOrdH=[];
var hT=0;
window.addEventListener("resize",function(){if(aberto)drawChart()});
var last=Date.now(),saveT=0,aberto=false,timer=0,iniciado=false,carregado=false;
function tick(){
 var now=Date.now(),dt=Math.min((now-last)/1000,5);last=now;
 if(!isFinite(S.m)||!isFinite(ps()))fixState();
 var g=ps()*dt;S.m+=g;S.tot+=g;
 if(now>=ev.next){
  var r=Math.random();
  if(r<0.6){ev.m=2;ev.until=now+20000;banner(T("🐂 Bolsa em alta! Renda ×2 por 20s"),"up",20000)}
  else if(r<0.85){ev.m=0.5;ev.until=now+15000;banner(T("🐻 Crise no mercado! Renda ×0,5 por 15s"),"down",15000)}
  else{var b=ps()*60+50;S.m+=b;S.tot+=b;log('Dividendo','Dividendo extra',b);banner(T("🎁 Dividendo extra: {v}",{v:brl(b)}),"up",6000)}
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
 if(Date.now()>armP){armP=Date.now()+3000;$("pres").textContent=T("Toque de novo para confirmar");return}
 S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:S.pp+g,t:Date.now()};log('Aposentadoria','Legado +{g}',0,{g:g});
 armP=0;buildUps();update();save();banner(T("Nova vida! Legado +{g}",{g:g}),"up",5000);
};
$("reset").onclick=function(){
 if(Date.now()>armR){armR=Date.now()+3000;$("reset").textContent=T("Toque de novo para apagar tudo");setTimeout(function(){$("reset").textContent=T("Apagar progresso")},3000);return}
 try{localStorage.removeItem(KEY)}catch(e){}
 S={m:0,tot:0,own:A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
 armR=0;$("reset").textContent=T("Apagar progresso");buildUps();update();
};
$("theme").onclick=function(){
 var r=host,dark=r.getAttribute("data-theme")==="dark"||(!r.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme:dark)").matches);
 r.setAttribute("data-theme",dark?"light":"dark");
};
window.addEventListener("beforeunload",save);

  // ----- Idioma -----
  // Os textos do HTML ficam marcados com o original em português e são trocados quando o idioma muda
  const marcados = [];

  (function marcar() {
    const andador = document.createTreeWalker(raiz, 4); // 4 = NodeFilter.SHOW_TEXT
    let no;

    while ((no = andador.nextNode())) if (no.nodeValue.trim()) marcados.push({ no, pt: no.nodeValue });

    raiz.querySelectorAll("[aria-label],[placeholder]").forEach((el) => {
      ["aria-label", "placeholder"].forEach((atributo) => {
        if (el.hasAttribute(atributo)) marcados.push({ el, atributo, pt: el.getAttribute(atributo) });
      });
    });
  })();

  function traduzirEstatico() {
    marcados.forEach((m) => {
      if (m.no) {
        const ini = m.pt.match(/^\s*/)[0], fim = m.pt.match(/\s*$/)[0];

        m.no.nodeValue = ini + T(m.pt.trim()) + fim;
      } else {
        m.el.setAttribute(m.atributo, T(m.pt));
      }
    });
  }

  function mudouIdioma() {
    traduzirEstatico();
    if (!carregado) return;

    tpT = 0;
    refreshAll();
    qTick();
  }

  function comecar() {
    traduzirEstatico();
    buildAssets(); load(); fixState(); buildMkt(); buildUps(); update(); drawChart(); qRender(); exRender(); rsRender(); dvRender(); achRender(); rkDraw(); rkInit();
    carregado = true;

    if (aberto) {
      last = Date.now();
      timer = setInterval(tick, 100);
    }
  }

  function abrir() {
    aberto = true;
    last = Date.now();

    if (!iniciado) {
      iniciado = true;
      estiloPronto.then(comecar);
      return;
    }

    if (!carregado) return; // ainda carregando o estilo: comecar() liga o relógio

    load(); fixState(); prev = null; refreshAll();
    if (!timer) timer = setInterval(tick, 100);
    drawChart();
  }

  function fechar() {
    aberto = false;

    if (timer) clearInterval(timer);

    timer = 0;
    save();
  }

  if (typeof aoMudarIdioma === "function") aoMudarIdioma(mudouIdioma);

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
