// Investidor Idle — Configurações, reiniciar, botões e o laço principal (tick).
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Mostra uma mensagem na tela de configurações.
function inv_cfm(t){inv_$('cfm').textContent=t}

// Abre a tela de configurações.
function inv_openCfg(){inv_$('vol').value=Math.round(inv_VOLK*100);inv_cfm('');inv_$('cfgp').style.display='block'}

// Fecha a tela de configurações.
function inv_closeCfg(){inv_$('cfgp').style.display='none'}

// Reconstrói e redesenha todas as telas.
function inv_refreshAll(){inv_buildMkt();inv_buildUps();inv_update();inv_drawChart();inv_qRender();inv_exRender();inv_rsRender();inv_dvRender();inv_achRender();inv_rkDraw();inv_msTick()}

// Zera o jogo (all=true também apaga conquistas e prestígio).
function inv_doReset(all){
inv_S={m:0,tot:0,own:inv_A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
if(all)inv_AC={};
try{localStorage.removeItem(inv_KEY)}catch(e){}
inv_qCur=null;inv_prev=null;inv_fixState();inv_refreshAll();inv_save();
}

// Laço principal: roda a cada 100 ms enquanto o jogo está aberto.
function inv_tick(){
var now=Date.now(),dt=Math.min((now-inv_last)/1000,5);inv_last=now;
if(!isFinite(inv_S.m)||!isFinite(inv_ps()))inv_fixState();
var g=inv_ps()*dt;inv_S.m+=g;inv_S.tot+=g;
if(now>=inv_ev.next){
var r=Math.random();
if(r<0.6){inv_ev.m=2;inv_ev.until=now+20000;inv_banner(inv_T("🐂 Bolsa em alta! Renda ×2 por 20s"),"up",20000)}
else if(r<0.85){inv_ev.m=0.5;inv_ev.until=now+15000;inv_banner(inv_T("🐻 Crise no mercado! Renda ×0,5 por 15s"),"down",15000)}
else{var b=inv_ps()*60+50;inv_S.m+=b;inv_S.tot+=b;inv_log('Dividendo','Dividendo extra',b);inv_banner(inv_T("🎁 Dividendo extra: {v}",{v:inv_brl(b)}),"up",6000)}
inv_ev.next=now+40000+Math.random()*50000;
}
inv_update();
inv_$("worth").textContent=inv_brl(inv_worth());
inv_world(now,dt);
inv_qTick();
if(now-inv_exT>2000){inv_exT=now;inv_exRender()}
inv_emTick(now,dt);
inv_shock(now);
inv_$('bm').textContent=inv_brl(inv_S.m)+' · +'+inv_brl(inv_ps())+'/s';
if(now-inv_dvT>1000){inv_dvT=now;inv_dvRender();inv_achTick()}
if(now-inv_hT>3000){inv_hT=now;if(!inv_S.h)inv_S.h=[];inv_S.h.push(inv_worth());if(inv_S.h.length>200)inv_S.h.shift();inv_drawChart()}
if(now-inv_saveT>5000){inv_saveT=now;inv_save()}
}

// Atualiza a recarga do botão Trabalhar.
function inv_cdStep(){
var b=inv_$("work"),left=inv_cdEnd-Date.now();
if(left<=0){b.style.setProperty("--p","100%");b.classList.remove("cd");return}
b.style.setProperty("--p",((1-left/inv_CD)*100).toFixed(1)+"%");
requestAnimationFrame(inv_cdStep);
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarConfiguracao() {
  inv_VOLK = (function(){try{var v=localStorage.getItem('vol');return v==null?1:+v}catch(e){return 1}})();

  inv_$('cfg').onclick=inv_openCfg;

  inv_$('cfgx').onclick=inv_closeCfg;

  inv_$('cfgp').onclick=function(e){if(e.target===this)inv_closeCfg()};

  inv_$('vol').oninput=function(){inv_VOLK=this.value/100;try{localStorage.setItem('vol',inv_VOLK)}catch(e){}};

  inv_$('vol').onchange=function(){inv_beep(660,0.08)};

  inv_$('th2').onclick=function(){inv_$('theme').click()};

  inv_$('sv').onclick=function(){inv_save();inv_cfm(inv_T('Progresso salvo ✓'))};

  inv_$('cgtop').onclick=function(){inv_closeCfg();inv_setTab(0);inv_host.scrollTop=0};

  inv_armA = 0;

  inv_armB = 0;

  inv_$('rs_a').onclick=function(){
   if(Date.now()>inv_armA){inv_armA=Date.now()+3000;inv_$('rs_a').textContent=inv_T('Toque de novo para confirmar');setTimeout(function(){inv_$('rs_a').textContent=inv_T('🔄 Reiniciar partida')},3000);return}
   inv_armA=0;inv_$('rs_a').textContent=inv_T('🔄 Reiniciar partida');inv_doReset(false);inv_closeCfg();inv_banner(inv_T('🔄 Partida reiniciada!'),'up',4000);
  };

  inv_$('rs_b').onclick=function(){
   if(Date.now()>inv_armB){inv_armB=Date.now()+3000;inv_$('rs_b').textContent=inv_T('Toque de novo para apagar tudo');setTimeout(function(){inv_$('rs_b').textContent=inv_T('🗑️ Apagar tudo')},3000);return}
   inv_armB=0;inv_$('rs_b').textContent=inv_T('🗑️ Apagar tudo');inv_doReset(true);inv_closeCfg();inv_banner(inv_T('🗑️ Tudo apagado. Boa sorte na nova jornada!'),'up',4000);
  };

  inv_$('ex1').onclick=function(){
   var raw=JSON.stringify({S:inv_S,ach:inv_AC,t:Date.now()});
   inv_$('bk').value='JI1:'+btoa(unescape(encodeURIComponent(raw)));
   inv_$('bk').select();
   inv_cfm(inv_T('Copie o código acima e guarde em lugar seguro.'));
  };

  inv_$('im1').onclick=function(){
   var t=inv_$('bk').value.trim();
   try{
    if(t.indexOf('JI1:')!==0)throw 0;
    var d=JSON.parse(decodeURIComponent(escape(atob(t.slice(4)))));
    if(!d||!d.S||!Array.isArray(d.S.own))throw 0;
    d.S.ex=[];
    inv_S=d.S;inv_AC=d.ach||{};inv_prev=null;inv_qCur=null;
    inv_fixState();inv_refreshAll();inv_save();
    inv_cfm(inv_T('Progresso importado ✓'));
   }catch(e){inv_cfm(inv_T('Código inválido.'))}
  };

  inv_qOrdH = [];

  inv_hT = 0;

  window.addEventListener("resize",function(){if(inv_aberto)inv_drawChart()});

  inv_last = Date.now();

  inv_saveT = 0;

  inv_aberto = false;

  inv_timer = 0;

  inv_iniciado = false;

  inv_carregado = false;

  inv_CD = 1600;

  inv_cdEnd = 0;

  inv_$("work").onclick=function(e){
   if(Date.now()<inv_cdEnd)return;
   var v=inv_clickVal();inv_S.m+=v;inv_S.tot+=v;inv_update();inv_pop(e,v);inv_sfx('click');
   inv_cdEnd=Date.now()+inv_CD;
   inv_$("work").classList.add("cd");
   inv_$("work").style.setProperty("--p","0%");
   requestAnimationFrame(inv_cdStep);
  };

  Array.prototype.forEach.call(inv_raiz.querySelectorAll(".seg[data-q]"),function(b){
   b.onclick=function(){inv_qty=+b.dataset.q;Array.prototype.forEach.call(inv_raiz.querySelectorAll(".seg[data-q]"),function(x){x.classList.toggle("on",x===b)});inv_update()};
  });

  inv_armP = 0;

  inv_armR = 0;

  inv_$("pres").onclick=function(){
   var g=inv_legado()-inv_S.pp;if(g<1)return;
   if(Date.now()>inv_armP){inv_armP=Date.now()+3000;inv_$("pres").textContent=inv_T("Toque de novo para confirmar");return}
   inv_S={m:0,tot:0,own:inv_A.map(function(){return 0}),up:{},pp:inv_S.pp+g,t:Date.now()};inv_log('Aposentadoria','Legado +{g}',0,{g:g});
   inv_armP=0;inv_buildUps();inv_update();inv_save();inv_banner(inv_T("Nova vida! Legado +{g}",{g:g}),"up",5000);invFxComemorar();
  };

  inv_$("reset").onclick=function(){
   if(Date.now()>inv_armR){inv_armR=Date.now()+3000;inv_$("reset").textContent=inv_T("Toque de novo para apagar tudo");setTimeout(function(){inv_$("reset").textContent=inv_T("Apagar progresso")},3000);return}
   try{localStorage.removeItem(inv_KEY)}catch(e){}
   inv_S={m:0,tot:0,own:inv_A.map(function(){return 0}),up:{},pp:0,t:Date.now()};
   inv_armR=0;inv_$("reset").textContent=inv_T("Apagar progresso");inv_buildUps();inv_update();
  };

  inv_$("theme").onclick=function(){
   var r=inv_host,dark=r.getAttribute("data-theme")==="dark"||(!r.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme:dark)").matches);
   r.setAttribute("data-theme",dark?"light":"dark");
  };

  window.addEventListener("beforeunload",inv_save);
}
