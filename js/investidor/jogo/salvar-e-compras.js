// Investidor Idle — Salvar/carregar, compra de ativos e upgrades, atualização da tela principal.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Grava o progresso no localStorage (só depois de carregado).
function inv_save(){if(!inv_carregado)return;try{localStorage.setItem(inv_KEY,JSON.stringify({S:inv_S,ach:inv_AC,t:Date.now()}))}catch(e){}}

// Lê o progresso salvo e completa campos que saves antigos não tinham.
function inv_load(){
try{
var r=localStorage.getItem(inv_KEY);if(!r)return;
var d=JSON.parse(r);if(!d||!d.S)return;
inv_S=d.S;inv_AC=d.ach||{};while(inv_S.own.length<inv_A.length)inv_S.own.push(0);
var secs=Math.min((Date.now()-d.t)/1000,28800);
if(secs>60){var g=inv_ps()*secs*0.5;inv_S.m+=g;inv_S.tot+=g;if(g>0)inv_banner(inv_T("Enquanto você estava fora, rendeu {v}",{v:inv_brl(g)}),"up",6000)}
}catch(e){}
}

// Mostra o aviso de evento no topo por alguns segundos, com som.
function inv_banner(t,c,ms){inv_sfx(c==='up'?'win':'bad');var e=inv_$("ev");e.textContent=t;e.className=c;inv_bannerT=Date.now()+ms}

// Monta a lista de ativos (cartões de compra) na aba principal.
function inv_buildAssets(){
var box=inv_$("assets");box.innerHTML="";
inv_A.forEach(function(a,i){
var b=document.createElement("button");b.className="item";b.id="as"+i;
b.innerHTML='<span class="ic">'+a.ic+'</span><span class="in"><b>'+inv_T(a.n)+'</b><small id="ai'+i+'"></small></span><span class="co" id="ac'+i+'"></span><span class="ow" id="ao'+i+'"></span>';
b.onclick=function(){inv_buy(i)};
box.appendChild(b);
});
}

// Compra o ativo i na quantidade escolhida (1, 10, 100 ou máximo).
function inv_buy(i){
var n=inv_qty===0?inv_maxN(i):inv_qty;if(!(n>=1))return;
var c=inv_costN(i,n);if(!(c<=inv_S.m))return;
inv_S.m-=c;inv_S.own[i]+=n;inv_log('Compra','{n}× {a}',-c,{n:n,a:inv_A[i].n});inv_buildUps();inv_update();inv_sfx('buy');invFxCompra(i);
}

// Monta a lista de upgrades disponíveis.
function inv_buildUps(){
var box=inv_$("ups");box.innerHTML="";var any=false;
inv_U.forEach(function(u){
if(inv_S.up[u.id])return;
if(u.k!=="c"&&inv_S.own[u.k]<u.need)return;
any=true;
var b=document.createElement("button");b.className="item";b.dataset.cost=u.cost;b.dataset.id=u.id;
b.innerHTML='<span class="ic">'+u.ic+'</span><span class="in"><b>'+inv_un(u)+'</b><small>'+inv_ud(u)+'</small></span><span class="co">'+inv_brl(u.cost)+'</span>';
b.onclick=function(){if(inv_S.m>=u.cost){inv_S.m-=u.cost;inv_S.up[u.id]=1;inv_log('Melhoria',u.n,-u.cost,u.a?{a:u.a}:null);inv_buildUps();inv_update()}};
box.appendChild(b);
});
if(!any)box.innerHTML='<div class="sub">'+inv_T('Nenhuma melhoria disponível ainda. Compre mais investimentos!')+'</div>';
}

// Atualiza textos e botões da tela principal (dinheiro, renda, preços).
function inv_update(){
inv_$("money").textContent=inv_brl(inv_S.m);
inv_$("ps").textContent="+"+inv_brl(inv_ps())+" "+inv_T("por segundo")+(inv_S.pp?" · "+inv_T("Legado")+" "+inv_S.pp:"");
inv_$("pp").textContent=inv_S.pp?"⭐ "+inv_S.pp:"";
inv_$("work").textContent=inv_T("💼 Trabalhar (+{v})",{v:inv_brl(inv_clickVal())});
inv_A.forEach(function(a,i){
var n=inv_qty===0?Math.max(1,inv_maxN(i)):inv_qty,c=inv_costN(i,n);
inv_$("ai"+i).textContent=inv_T("{v}/s cada · liquidez {l}",{v:"+"+inv_brl(a.i*inv_amult(i)*inv_gmult()),l:inv_T(inv_LQ[i]>=0.9?"alta":inv_LQ[i]>=0.6?"média":"baixa")});
inv_$("ac"+i).textContent=(n>1?"×"+n+" · ":"")+inv_brl(c);
inv_$("ao"+i).textContent=inv_S.own[i];
inv_$("as"+i).disabled=c>inv_S.m;
});
var us=inv_$("ups").children;
for(var k=0;k<us.length;k++){var d=us[k].dataset;if(d.cost)us[k].disabled=+d.cost>inv_S.m}
var g=inv_legado()-inv_S.pp;
inv_$("pres").textContent=g>0?inv_T("🌅 Aposentar-se (+{g} de Legado)",{g:g}):inv_T("🌅 Aposentadoria (precisa render mais: {v} no total)",{v:inv_brl(1e6)});
inv_$("pres").disabled=g<1;
if(inv_bannerT&&Date.now()>inv_bannerT){inv_bannerT=0;if(Date.now()>=inv_ev.until)inv_$("ev").className=""}
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarSalvarCompras() {
  inv_bannerT = 0;
}
