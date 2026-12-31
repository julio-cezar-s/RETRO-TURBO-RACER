// Investidor Idle — Mercado: patrimônio, gráfico, compra e venda de papéis, preços.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Patrimônio total: dinheiro + ações/mercado + reserva + ativos.
function inv_worth(){inv_ensure();var w=inv_S.m+inv_holdVal()+(inv_S.rs||0);inv_A.forEach(function(a,i){w+=a.c*(Math.pow(inv_R,inv_S.own[i])-1)/(inv_R-1)});return w}

// Desenha o gráfico de patrimônio no canvas.
function inv_drawChart(){
var cv=inv_$("chart");if(!cv)return;
var h=inv_S.h||[],dpr=window.devicePixelRatio||1,w=cv.clientWidth,ht=cv.clientHeight;
if(!w)return;
cv.width=w*dpr;cv.height=ht*dpr;
var c=cv.getContext("2d");c.scale(dpr,dpr);
var st=getComputedStyle(inv_host),ac=st.getPropertyValue("--ac").trim(),mut=st.getPropertyValue("--mut").trim(),bd=st.getPropertyValue("--bd").trim();
var ph=ht-24,pad=8,pw=w-pad*2;
c.strokeStyle=bd;c.lineWidth=1;
for(var g=0;g<4;g++){var y=8+g*ph/3;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
c.font="11px system-ui,sans-serif";c.fillStyle=mut;
if(h.length<2){c.fillText(inv_T("Coletando dados..."),pad,ht/2);return}
var L=h.map(function(v){return Math.log10(v+1)}),mx=Math.max.apply(null,L),mn=Math.min.apply(null,L);
if(mx-mn<0.3)mx=mn+0.3;
c.beginPath();
L.forEach(function(v,i){var x=pad+pw*i/(L.length-1),y=8+ph*(1-(v-mn)/(mx-mn));if(i)c.lineTo(x,y);else c.moveTo(x,y)});
c.strokeStyle=ac;c.lineWidth=2.5;c.lineJoin="round";c.stroke();
c.lineTo(pad+pw,8+ph);c.lineTo(pad,8+ph);c.closePath();
c.globalAlpha=0.12;c.fillStyle=ac;c.fill();c.globalAlpha=1;
invFxGrafico(c,h,w,ht,ac);
c.fillStyle=mut;c.textAlign="left";
c.fillText(inv_T("Escala logarítmica · últimos ~{n} min",{n:Math.max(1,Math.round(h.length*3/60))}),pad,ht-6);
}

// Garante que o estado do mercado (carteira, preços) exista.
function inv_ensure(){
if(!inv_S.v)inv_S.v={u:inv_M.map(function(){return 0}),c:inv_M.map(function(){return 0}),r:0};
if(!inv_S.pr)inv_S.pr=inv_M.map(function(m){return m.p0});
if(inv_S.lost==null)inv_S.lost=0;
if(inv_S.ir==null)inv_S.ir=1.5;
}

// Valor de mercado de tudo que o jogador tem na carteira.
function inv_holdVal(){var t=0;inv_M.forEach(function(m,i){t+=inv_S.v.u[i]*inv_S.pr[i]});return t}

// Formata uma variação percentual com sinal.
function inv_pc(x){return (x>=0?'+':'')+inv_dec(x,1)+'%'}

// Formata o preço de um papel do mercado.
function inv_price(p){return p>=1000?inv_brl(p):'R$ '+inv_dec(p,2)}

// Número aleatório aproximadamente normal (soma de 3 sorteios).
function inv_gauss(){return (Math.random()+Math.random()+Math.random()-1.5)*2}

// Monta a lista de papéis do mercado (comprar/vender).
function inv_buildMkt(){
var box=inv_$('mkt');box.innerHTML='';
inv_M.forEach(function(m,i){
var d=document.createElement('div');d.className='mk';
d.innerHTML='<div class="top"><b>'+m.ic+' '+inv_T(m.n)+'</b><span id="mp'+i+'"></span></div>'+
 '<small class="sub">'+inv_T('Risco {r} · {d}',{r:inv_T(m.risk),d:inv_T(m.d)})+'</small>'+
 '<canvas class="mc" id="mc'+i+'"></canvas>'+
 '<div class="sub" id="mi'+i+'" style="margin-top:6px"></div>'+
 '<div class="btns"><button id="mba'+i+'">'+inv_T('Comprar 10%')+'</button><button id="mbb'+i+'">'+inv_T('Comprar 50%')+'</button><button id="mvs'+i+'">'+inv_T('Vender tudo')+'</button></div>';
box.appendChild(d);
inv_$('mba'+i).onclick=function(){inv_mbuy(i,0.1)};
inv_$('mbb'+i).onclick=function(){inv_mbuy(i,0.5)};
inv_$('mvs'+i).onclick=function(){inv_msell(i)};
});
}

// Compra uma fração f do dinheiro no papel i, descontando a taxa.
function inv_mbuy(i,f){
inv_ensure();var spend=inv_S.m*f;if(spend<1)return;
var fee=spend*inv_FEE;if(!(inv_S.v.u[i]>0))(inv_S.v.t=inv_S.v.t||[])[i]=Date.now();inv_S.fees=(inv_S.fees||0)+fee;inv_S.m-=spend;inv_S.v.u[i]+=(spend-fee)/inv_S.pr[i];inv_S.v.c[i]+=spend;inv_log('Compra','{n} a {p}',-spend,{n:inv_M[i].n,p:inv_price(inv_S.pr[i])});inv_update();inv_updMkt();inv_sfx('buy');
}

// Vende todas as unidades do papel i, descontando a taxa.
function inv_msell(i){
inv_ensure();var u=inv_S.v.u[i];if(u<=0)return;
var gross=u*inv_S.pr[i],fee=gross*inv_FEE,val=gross-fee,cost=inv_S.v.c[i],pl=val-cost,held=Date.now()-((inv_S.v.t||[])[i]||0),rate=held<120000?0.225:0.15,tax=pl>0?pl*rate:0,pct=cost>0?pl/cost*100:0;inv_S.fees=(inv_S.fees||0)+fee;inv_S.taxes=(inv_S.taxes||0)+tax;
inv_S.m+=val-tax;if(pl>tax)inv_S.tot+=pl-tax;inv_S.v.r+=pl-tax;inv_S.v.u[i]=0;inv_S.v.c[i]=0;inv_log('Venda','{n} ({r} {p})',val-tax,{n:inv_M[i].n,r:pl>=0?'lucro':'prejuízo',p:inv_pc(pct)});
var rt=inv_dec(rate*100,rate===0.15?0:1),pp2={n:inv_T(inv_M[i].n),v:inv_brl(Math.abs(pl)),p:inv_pc(pct),ir:inv_brl(tax),r:rt,x:held<120000?inv_T(', mais alto por vender em menos de 2 min'):'',f:inv_brl(fee),l:inv_brl(pl-tax)};
inv_banner(pl>=0?inv_T('✅ Vendeu {n} com lucro de {v} ({p}). IR: {ir} ({r}%{x}), corretagem {f}. Líquido: {l}',pp2):inv_T('❌ Vendeu {n} com prejuízo de {v} ({p}). Se tivesse esperado, o preço poderia ter se recuperado, mas também poderia cair mais.',pp2),pl>=0?'up':'down',9000);
inv_update();inv_updMkt();
}

// Anda o mercado: sorteia novas variações de preço no ritmo do tempo.
function inv_world(now,dt){
inv_ensure();
if(!inv_prev)inv_prev=inv_S.pr.slice();
if(now-inv_pT>2000){
inv_pT=now;inv_prev=inv_S.pr.slice();
var bias=(now<inv_ev.until?(inv_ev.m>1?0.01:-0.015):0)+(now<inv_sel.until?(inv_sel.m>1?-0.006:0.006):0);
inv_M.forEach(function(m,i){
 var r=m.dr+bias*(m.h?-m.h:1)*(1+m.vol*20)+m.vol*inv_gauss();
 inv_S.pr[i]=Math.max(m.p0*0.15,inv_S.pr[i]*Math.exp(r));
 inv_pushH(i);
});
}
var loss=inv_S.m*(inv_S.ir/100/60)*dt;inv_S.m-=loss;inv_S.lost+=loss;
if(now>inv_iT){
if(inv_iT){
 var sp=Math.random()<0.15;
 inv_S.ir=sp?8:1+Math.random()*3;
 if(sp)inv_banner(inv_T('📈 Inflação disparou! Dinheiro parado perde mais valor'),'down',8000);
}
inv_iT=now+30000;
}
inv_updMkt();
}

// Atualiza preços, variações e carteira na tela do mercado.
function inv_updMkt(){
inv_ensure();
inv_M.forEach(function(m,i){
var el=inv_$('mp'+i);if(!el)return;
var p=inv_S.pr[i],ch=inv_prev?(p/inv_prev[i]-1)*100:0,u=inv_S.v.u[i],cost=inv_S.v.c[i],val=u*p,pl=val-cost;
el.innerHTML='<b class="'+(ch>=0?'gain':'loss')+'">'+(ch>=0?'▲ ':'▼ ')+inv_price(p)+'</b>';invFxPreco(i,p);
inv_$('mi'+i).innerHTML=u>0?inv_T('Você tem {u} · preço médio {pm} · valor {v} · {r}',{u:inv_dec(u,3),pm:inv_price(cost/u),v:inv_brl(val),r:'<b class="'+(pl>=0?'gain':'loss')+'">'+inv_T(pl>=0?'lucro':'prejuízo')+' '+inv_brl(Math.abs(pl))+' ('+inv_pc(cost>0?pl/cost*100:0)+')</b>'}):inv_T('Sem posição.');
inv_$('mba'+i).disabled=inv_$('mbb'+i).disabled=inv_S.m<1;
inv_$('mvs'+i).disabled=u<=0;
});
var r=inv_S.v.r;
inv_$('real').innerHTML=inv_T('Resultado realizado nas vendas:')+' <b class="'+(r>=0?'gain':'loss')+'">'+(r>=0?'+':'-')+inv_brl(Math.abs(r))+'</b>';
var w=inv_worth(),nom=w>0?inv_ps()*60/w*100:0;
inv_$('inf').textContent=inv_T('🔻 Inflação: {i}%/min sobre o caixa parado (já perdeu {l}) · rendimento do patrimônio: {n}%/min',{i:inv_dec(inv_S.ir,1),l:inv_brl(inv_S.lost),n:inv_dec(nom,1)});
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarMercado() {
  inv_pT = 0;

  inv_iT = 0;

  inv_prev = null;
}
