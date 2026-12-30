// Investidor Idle — Quiz de finanças, extrato, reserva de emergência e imprevistos.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Embaralha uma lista (usado nas opções do quiz).
function inv_shuf(a){return a.sort(function(){return Math.random()-0.5})}

// Desenha a pergunta atual do quiz ou o botão de começar.
function inv_qRender(){
var b=inv_$('quiz');if(!b)return;
if(!inv_qCur){
b.innerHTML='<div class="sub">'+inv_T('Acertos: {c} de {t}. Acerte para ganhar um bônus em dinheiro!',{c:inv_S.qc||0,t:inv_S.qt||0})+'</div><button class="pres" id="qgo" style="margin-top:8px;border-color:var(--ac);color:var(--ac)"></button><button class="pres" id="qgo2" style="margin-top:8px;border-color:var(--gold);color:var(--gold)"></button>';
inv_$('qgo').onclick=function(){inv_qStart(1)};inv_$('qgo2').onclick=function(){inv_qStart(2)};inv_qTick();return;
}
var tr=inv_qT(inv_qCur.i);
if(inv_qCur.res){
var res=inv_qCur.res;
b.innerHTML='<b class="'+(res.ok?'gain':'loss')+'">'+(res.ok?inv_T('✅ Correto! Bônus de {v}',{v:inv_brl(res.bn)}):inv_T('❌ Não foi dessa vez. Resposta certa: {r}',{r:tr.c}))+'</b><div class="sub" style="margin:6px 0 10px">'+tr.e+'</div><button class="seg" id="qok" style="width:100%">'+inv_T('Continuar')+'</button>';
inv_$('qok').onclick=function(){inv_qCur=null;inv_qRender()};return;
}
var h=(inv_qCur.lv===2?'<div class="sub" style="color:var(--gold);margin-bottom:4px">'+inv_T('🔥 Difícil · bônus ×3')+'</div>':'')+'<b>'+tr.q+'</b><div style="margin-top:8px">';
inv_qCur.opts.forEach(function(o,i){h+='<button class="item" data-i="'+i+'" style="padding:10px;margin-bottom:6px"><span class="in">'+(o.k<0?tr.c:tr.w[o.k])+'</span></button>'});
b.innerHTML=h+'</div>';
Array.prototype.forEach.call(b.querySelectorAll('.item'),function(x){x.onclick=function(){inv_qAnswer(+x.dataset.i)}});
}

// Sorteia uma pergunta do nível lv e abre o quiz (respeita o intervalo).
function inv_qStart(lv){lv=lv||1;
if(Date.now()<(inv_S.qn||0))return;
var pool=lv===2?inv_qOrdH:inv_qOrd;
if(!pool.length){var ids=[];inv_Q.forEach(function(x,i){if((x.d||1)===lv)ids.push(i)});pool.push.apply(pool,inv_shuf(ids))}
var qi=pool.pop(),q=inv_Q[qi];
var opts=inv_shuf([{k:-1,ok:1}].concat(q.w.map(function(t,j){return{k:j,ok:0}})));
inv_qCur={i:qi,opts:opts,lv:lv};inv_qRender();
}

// Confere a resposta i, dá o prêmio ou o erro e mostra o resultado.
function inv_qAnswer(i){
if(!inv_qCur||inv_qCur.res)return;
var o=inv_qCur.opts[i];inv_S.qt=(inv_S.qt||0)+1;inv_S.qn=Date.now()+90000;
if(o.ok){var bn=Math.max(100,inv_ps()*120)*(inv_qCur.lv===2?3:1);inv_S.m+=bn;inv_S.tot+=bn;inv_S.qc=(inv_S.qc||0)+1;inv_log('Quiz','Resposta certa',bn);inv_qCur.res={ok:1,bn:bn}}
else inv_qCur.res={ok:0};
inv_qRender();inv_update();
}

// Atualiza a contagem regressiva dos botões do quiz.
function inv_qTick(){
var btn=inv_$('qgo'),b2=inv_$('qgo2');if(!btn)return;
var left=(inv_S.qn||0)-Date.now();
btn.disabled=left>0;
btn.textContent=left>0?inv_T('Próximo quiz em {s}s',{s:Math.ceil(left/1000)}):inv_T('🧠 Pergunta fácil (+bônus)');
if(b2){b2.disabled=left>0;b2.textContent=left>0?inv_T('Próximo quiz em {s}s',{s:Math.ceil(left/1000)}):inv_T('🔥 Pergunta difícil (bônus ×3)')}
}

// Dinheiro com sinal (+/-).
function inv_sgn(v){return (v>=0?'+':'-')+inv_brl(Math.abs(v))}

// Registra uma linha no extrato.
function inv_log(k,d,v,p){
if(!inv_S.ex)inv_S.ex=[];
inv_S.ex.unshift({t:Date.now(),k:k,d:d,v:v,p:p||null});
if(inv_S.ex.length>100)inv_S.ex.pop();
inv_exRender();
}

// Desenha o extrato e o relatório do patrimônio.
function inv_exRender(){
inv_ensure();
var rep=inv_$('rep');if(!rep)return;
var w=inv_worth(),hv=inv_holdVal(),fx=w-inv_S.m-hv-(inv_S.rs||0),un=0;
inv_M.forEach(function(m,i){un+=inv_S.v.u[i]*inv_S.pr[i]-inv_S.v.c[i]});
var re=inv_S.v.r,tot=re+un;
function row(l,v,c){return '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:14px"><span class="sub">'+l+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b></div>'}
rep.innerHTML=row(inv_T('Patrimônio total'),inv_brl(w))+row(inv_T('Em caixa'),inv_brl(inv_S.m))+row(inv_T('Reserva de emergência'),inv_brl(inv_S.rs||0))+row(inv_T('Renda fixa e negócios (investido)'),inv_brl(fx))+row(inv_T('Renda variável (valor atual)'),inv_brl(hv))+row(inv_T('Resultado realizado (vendas)'),inv_sgn(re),re>=0?'gain':'loss')+row(inv_T('Resultado não realizado'),inv_sgn(un),un>=0?'gain':'loss')+row(inv_T('Total na renda variável'),inv_sgn(tot),tot>=0?'gain':'loss')+row(inv_T('Perdido para a inflação'),inv_brl(inv_S.lost||0),'loss')+row(inv_T('Taxas e impostos pagos'),inv_brl((inv_S.fees||0)+(inv_S.taxes||0)),'loss')+row(inv_T('Renda por segundo'),inv_brl(inv_ps()))+row(inv_T('Quiz'),inv_T('{c} acertos de {t}',{c:inv_S.qc||0,t:inv_S.qt||0}));
var ex=inv_S.ex||[],list=inv_exAll?ex:ex.slice(0,10);
inv_$('exl').innerHTML=list.length?list.map(function(e){
var hh=new Date(e.t).toLocaleTimeString(inv_lc());
var val=e.v?'<b class="'+(e.v>=0?'gain':'loss')+'">'+inv_sgn(e.v)+'</b>':'<b>—</b>';
return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--bd);font-size:13px"><span><b>'+inv_T(e.k)+'</b> · '+inv_T(e.d,inv_tp(e.p))+'<br><small class="sub">'+hh+'</small></span>'+val+'</div>';
}).join(''):'<div class="sub">'+inv_T('Nenhuma movimentação ainda.')+'</div>';
inv_$('exm').textContent=inv_exAll?inv_T('Ver só as últimas 10'):inv_T('Ver todas ({n})',{n:ex.length});
inv_$('exm').style.display=ex.length>10?'block':'none';
}

// Custo de um imprevisto, proporcional ao patrimônio e à renda.
function inv_emCost(){return Math.max(100,inv_worth()*0.04+inv_ps()*30)}

// Atualiza a tela da reserva de emergência.
function inv_rsRender(){
var r=inv_S.rs||0,t=inv_emCost()*3;
inv_$('rsv').textContent=inv_brl(r);
inv_$('rsb').style.width=Math.min(100,r/t*100)+'%';
inv_$('rst').textContent=inv_T('Meta: {t} (cobre cerca de 3 imprevistos de ~{c})',{t:inv_brl(t),c:inv_brl(inv_emCost())})+(r>=t?' · '+inv_T('reserva completa')+' ✅':'');
inv_$('rs1').disabled=inv_$('rs2').disabled=inv_S.m<1;
inv_$('rs3').disabled=r<=0;
}

// Move a fração f do dinheiro para a reserva.
function inv_rsMove(f){var mv=inv_S.m*f;if(mv<1)return;inv_S.m-=mv;inv_S.rs=(inv_S.rs||0)+mv;inv_log('Reserva','Guardou {v}',0,{v:inv_brl(mv)});inv_update();inv_rsRender()}

// Rende a reserva e sorteia imprevistos no tempo.
function inv_emTick(now,dt){
if(inv_S.rs>0)inv_S.rs+=inv_S.rs*(0.008/60)*dt;
if(!inv_S.en)inv_S.en=now+120000;
if(now>=inv_S.en){
if(inv_worth()<500){inv_S.en=now+30000}
else{
 var c=inv_emCost()*(0.8+Math.random()*0.4),n=inv_EM[Math.floor(Math.random()*inv_EM.length)];
 inv_S.en=now+150000+Math.random()*120000;
 inv_emPay(n,c);
}
}
inv_rsRender();
}

// Paga um imprevisto, usando a reserva primeiro.
function inv_emPay(n,cost){
var need=cost,fromR=Math.min(inv_S.rs||0,need);
inv_S.rs=(inv_S.rs||0)-fromR;need-=fromR;
var fromC=Math.min(inv_S.m,need);inv_S.m-=fromC;need-=fromC;
var sold=[];
if(need>0){
inv_M.forEach(function(m,j){
 if(need<=0||inv_S.v.u[j]<=0)return;
 var u=inv_S.v.u[j],val=u*inv_S.pr[j],c0=inv_S.v.c[j],take=Math.min(val,need),fr=take/val,pl=take-c0*fr;
 inv_S.v.u[j]-=u*fr;inv_S.v.c[j]-=c0*fr;inv_S.v.r+=pl;need-=take;sold.push(m.n);
 inv_log('Venda forçada','{n} ({r} {v})',take,{n:m.n,r:pl>=0?'lucro':'prejuízo',v:inv_brl(Math.abs(pl))});
});
}
var lost=0,k=0;
for(var i=0;i<inv_A.length&&need>0;i++){
while(need>0&&inv_S.own[i]>0&&k<500){need-=inv_A[i].c*Math.pow(inv_R,inv_S.own[i]-1)*inv_LQ[i];inv_S.own[i]--;lost++;k++}
}
if(need<0)inv_S.m+=-need;
var ok=fromR>=cost-0.01,msg;if(ok)inv_awardAch('a10');
var mp={n:inv_T(n),v:inv_brl(cost)};
if(ok)msg=inv_T('🛡️ {n}: a reserva pagou {v}. Sem desespero!',mp);
else if(!sold.length&&!lost)msg=inv_T('⚠️ {n} ({v}): a reserva não bastou, o caixa pagou o resto.',mp);
else{mp.s=sold.length?' ('+sold.map(function(x){return inv_T(x)}).join(', ')+')':'';mp.l=lost?' '+inv_T('e {k} unidade(s) de renda fixa com desconto',{k:lost}):'';msg=inv_T('🚨 {n} ({v}) sem reserva suficiente: foi preciso vender investimentos{s}{l}. Uma reserva evita isso!',mp)}
inv_banner(msg,ok?'up':'down',10000);
inv_log('Imprevisto',n,-cost);
inv_buildUps();inv_update();
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarQuizReserva() {
  inv_qCur = null;

  inv_qOrd = [];

  inv_exAll = false;

  inv_exT = 0;

  inv_$('exm').onclick=function(){inv_exAll=!inv_exAll;inv_exRender()};

  inv_$('rs1').onclick=function(){inv_rsMove(0.1)};

  inv_$('rs2').onclick=function(){inv_rsMove(0.25)};

  inv_$('rs3').onclick=function(){var r=inv_S.rs||0;if(r<=0)return;inv_S.m+=r;inv_S.rs=0;inv_log('Reserva','Resgatou {v}',0,{v:inv_brl(r)});inv_update();inv_rsRender()};
}
