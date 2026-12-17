/* js/investidor/interface/modelo.js
   HTML do Investidor Idle (o que entra dentro do Shadow DOM). Os ids são os do jogo original. */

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
