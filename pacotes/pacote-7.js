//@@ARQUIVO js/investidor/idiomas/nucleo.js
/* js/investidor/idiomas/nucleo.js
   Idiomas do Investidor Idle. O texto ORIGINAL do jogo (português) é a própria chave: investidorT("texto") devolve a
   tradução do idioma atual do projeto (js/idiomas/nucleo.js) ou o próprio texto, se não houver tradução.
   Textos com valores usam {nome}: investidorT("Missão {n} concluída", { n: 3 }).
   As traduções ficam em idiomas/en/ e idiomas/es/ (jogo.js = interface, quiz.js = perguntas do quiz na mesma ordem
   de dados/quiz.js) e se registram em INVESTIDOR_TEXTOS. */

const INVESTIDOR_TEXTOS = { en: {}, es: {} };

function investidorIdioma() {
  try {
    return typeof obterIdioma === "function" ? obterIdioma() : "pt";
  } catch (erro) {
    return "pt";
  }
}

function investidorT(texto, parametros) {
  const tabela = INVESTIDOR_TEXTOS[investidorIdioma()];
  let saida = tabela && Object.prototype.hasOwnProperty.call(tabela, texto) ? tabela[texto] : texto;

  if (parametros && saida.indexOf("{") !== -1) {
    saida = saida.replace(/\{(\w+)\}/g, (marca, nome) => (nome in parametros ? String(parametros[nome]) : marca));
  }

  return saida;
}
//@@ARQUIVO js/investidor/idiomas/en/jogo.js
/* js/investidor/idiomas/en/jogo.js
   Traduções (en) dos textos do Investidor Idle. A chave é o texto original em português (veja idiomas/nucleo.js). */

Object.assign(INVESTIDOR_TEXTOS.en, {
  "Enquanto você estava fora, rendeu {v}": "While you were away, you earned {v}",
  "Nenhuma melhoria disponível ainda. Compre mais investimentos!": "No upgrades available yet. Buy more investments!",
  "por segundo": "per second",
  "Legado": "Legacy",
  "💼 Trabalhar (+{v})": "💼 Work (+{v})",
  "{v}/s cada · liquidez {l}": "{v}/s each · liquidity {l}",
  "alta": "high",
  "média": "medium",
  "baixa": "low",
  "🌅 Aposentar-se (+{g} de Legado)": "🌅 Retire (+{g} Legacy)",
  "🌅 Aposentadoria (precisa render mais: {v} no total)": "🌅 Retirement (earn more first: {v} in total)",
  "Coletando dados...": "Collecting data...",
  "Escala logarítmica · últimos ~{n} min": "Log scale · last ~{n} min",
  "Risco {r} · {d}": "Risk: {r} · {d}",
  "Comprar 10%": "Buy 10%",
  "Comprar 50%": "Buy 50%",
  "Vender tudo": "Sell all",
  ", mais alto por vender em menos de 2 min": ", higher because you sold in under 2 min",
  "✅ Vendeu {n} com lucro de {v} ({p}). IR: {ir} ({r}%{x}), corretagem {f}. Líquido: {l}": "✅ Sold {n} for a profit of {v} ({p}). Income tax: {ir} ({r}%{x}), brokerage fee {f}. Net: {l}",
  "❌ Vendeu {n} com prejuízo de {v} ({p}). Se tivesse esperado, o preço poderia ter se recuperado, mas também poderia cair mais.": "❌ Sold {n} at a loss of {v} ({p}). If you had waited, the price might have recovered, but it could also have fallen further.",
  "📈 Inflação disparou! Dinheiro parado perde mais valor": "📈 Inflation spiked! Idle cash loses more value",
  "Você tem {u} · preço médio {pm} · valor {v} · {r}": "You hold {u} · average price {pm} · value {v} · {r}",
  "lucro": "profit",
  "prejuízo": "loss",
  "Sem posição.": "No position.",
  "Resultado realizado nas vendas:": "Result realized from sales:",
  "🔻 Inflação: {i}%/min sobre o caixa parado (já perdeu {l}) · rendimento do patrimônio: {n}%/min": "🔻 Inflation: {i}%/min on idle cash (already lost {l}) · net worth yield: {n}%/min",
  "Acertos: {c} de {t}. Acerte para ganhar um bônus em dinheiro!": "Correct: {c} of {t}. Answer right to win a cash bonus!",
  "✅ Correto! Bônus de {v}": "✅ Correct! Bonus of {v}",
  "❌ Não foi dessa vez. Resposta certa: {r}": "❌ Not this time. Correct answer: {r}",
  "Continuar": "Continue",
  "🔥 Difícil · bônus ×3": "🔥 Hard · bonus ×3",
  "Próximo quiz em {s}s": "Next quiz in {s}s",
  "🧠 Pergunta fácil (+bônus)": "🧠 Easy question (+bonus)",
  "🔥 Pergunta difícil (bônus ×3)": "🔥 Hard question (bonus ×3)",
  "Patrimônio total": "Total net worth",
  "Em caixa": "Cash on hand",
  "Reserva de emergência": "Emergency fund",
  "Renda fixa e negócios (investido)": "Fixed income and businesses (invested)",
  "Renda variável (valor atual)": "Variable income (current value)",
  "Resultado realizado (vendas)": "Realized result (sales)",
  "Resultado não realizado": "Unrealized result",
  "Total na renda variável": "Total in variable income",
  "Perdido para a inflação": "Lost to inflation",
  "Taxas e impostos pagos": "Fees and taxes paid",
  "Renda por segundo": "Income per second",
  "Quiz": "Quiz",
  "{c} acertos de {t}": "{c} correct out of {t}",
  "Nenhuma movimentação ainda.": "No transactions yet.",
  "Ver só as últimas 10": "Show only the last 10",
  "Ver todas ({n})": "Show all ({n})",
  "Meta: {t} (cobre cerca de 3 imprevistos de ~{c})": "Goal: {t} (covers about 3 emergencies of ~{c})",
  "reserva completa": "fund complete",
  "🛡️ {n}: a reserva pagou {v}. Sem desespero!": "🛡️ {n}: the fund paid {v}. No panic!",
  "⚠️ {n} ({v}): a reserva não bastou, o caixa pagou o resto.": "⚠️ {n} ({v}): the fund wasn't enough, cash paid the rest.",
  "e {k} unidade(s) de renda fixa com desconto": "and {k} fixed-income unit(s) at a discount",
  "🚨 {n} ({v}) sem reserva suficiente: foi preciso vender investimentos{s}{l}. Uma reserva evita isso!": "🚨 {n} ({v}) without enough fund: you had to sell investments{s}{l}. An emergency fund avoids this!",
  "Muito concentrada": "Very concentrated",
  "Concentrada": "Concentrated",
  "Razoável": "Fair",
  "Bem diversificada": "Well diversified",
  "Nota de diversificação:": "Diversification score:",
  "Seu patrimônio está espalhado: uma queda em um único ativo pesa menos no total.": "Your wealth is spread out: a drop in a single asset weighs less overall.",
  "Seu patrimônio está parado no caixa, onde a inflação corrói o valor.": "Your wealth is sitting in cash, where inflation eats away its value.",
  "{p}% do seu patrimônio está em {n}. Se isso desvalorizar, você sente tudo de uma vez.": "{p}% of your wealth is in {n}. If it loses value, you feel it all at once.",
  "Você não tinha esse ativo, então não sentiu nada.": "You didn't own this asset, so you felt nothing.",
  "Você estava concentrado nele: quem concentra sente mais.": "You were concentrated in it: concentration hurts more.",
  "A diversificação amorteceu o impacto.": "Diversification cushioned the impact.",
  "📰 Notícia ruim: {n} caiu {m}%. Seu patrimônio total variou {p}. {t}": "📰 Bad news: {n} fell {m}%. Your total net worth changed by {p}. {t}",
  "📰 Boa notícia: {n} subiu {m}%. Seu patrimônio total variou {p}. {t}": "📰 Good news: {n} rose {m}%. Your total net worth changed by {p}. {t}",
  "{n} de {t} desbloqueadas": "{n} of {t} unlocked",
  "🏆 Conquista: {n}": "🏆 Achievement: {n}",
  "Seu recorde de patrimônio:": "Your net worth record:",
  "O ranking com outros jogadores não está disponível nesta versão do jogo.": "The ranking with other players is not available in this version of the game.",
  "Maiores patrimônios já alcançados. Seu nome aparece para quem abrir este jogo.": "Highest net worths ever reached. Your name shows to anyone who opens this game.",
  "Jogador": "Player",
  "(você)": "(you)",
  "🏦 Selic subiu! Poupança, Tesouro e CDB rendem ×1,6, mas ações tendem a cair (45s)": "🏦 Selic rate rose! Savings, Treasury and CDB earn ×1.6, but stocks tend to fall (45s)",
  "🏦 Selic caiu! Poupança, Tesouro e CDB rendem ×0,6, mas ações tendem a subir (45s)": "🏦 Selic rate fell! Savings, Treasury and CDB earn ×0.6, but stocks tend to rise (45s)",
  "🎯 Missão concluída! Bônus de {v}": "🎯 Mission complete! Bonus of {v}",
  "Missão {n} de {t}:": "Mission {n} of {t}:",
  "Recompensa: bônus em dinheiro": "Reward: cash bonus",
  "Todas as missões concluídas! Continue investindo e se aposentando para ganhar Legado.": "All missions complete! Keep investing and retiring to earn Legacy.",
  "preço médio": "average price",
  "mín": "min",
  "máx": "max",
  "Progresso salvo ✓": "Progress saved ✓",
  "Toque de novo para confirmar": "Tap again to confirm",
  "🔄 Reiniciar partida": "🔄 Restart game",
  "🔄 Partida reiniciada!": "🔄 Game restarted!",
  "Toque de novo para apagar tudo": "Tap again to erase everything",
  "🗑️ Apagar tudo": "🗑️ Erase everything",
  "🗑️ Tudo apagado. Boa sorte na nova jornada!": "🗑️ Everything erased. Good luck on your new journey!",
  "Copie o código acima e guarde em lugar seguro.": "Copy the code above and keep it somewhere safe.",
  "Progresso importado ✓": "Progress imported ✓",
  "Código inválido.": "Invalid code.",
  "🐂 Bolsa em alta! Renda ×2 por 20s": "🐂 Bull market! Income ×2 for 20s",
  "🐻 Crise no mercado! Renda ×0,5 por 15s": "🐻 Market crash! Income ×0.5 for 15s",
  "🎁 Dividendo extra: {v}": "🎁 Extra dividend: {v}",
  "Nova vida! Legado +{g}": "New life! Legacy +{g}",
  "Apagar progresso": "Erase progress",
  "Compra": "Purchase",
  "{n}× {a}": "{n}× {a}",
  "{n} a {p}": "{n} at {p}",
  "Venda": "Sale",
  "{n} ({r} {p})": "{n} ({r} {p})",
  "Resposta certa": "Correct answer",
  "Reserva": "Fund",
  "Guardou {v}": "Saved {v}",
  "Resgatou {v}": "Withdrew {v}",
  "Venda forçada": "Forced sale",
  "{n} ({r} {v})": "{n} ({r} {v})",
  "Missão": "Mission",
  "Missão {n} concluída": "Mission {n} complete",
  "Dividendo": "Dividend",
  "Dividendo extra": "Extra dividend",
  "Aposentadoria": "Retirement",
  "Legado +{g}": "Legacy +{g}",
  "Poupança": "Savings account",
  "Tesouro Selic": "Selic Treasury bond",
  "CDB": "CDB (bank deposit)",
  "Fundos imobiliários": "Real estate funds",
  "Ações de dividendos": "Dividend stocks",
  "Imóvel para aluguel": "Rental property",
  "Negócio próprio": "Own business",
  "Holding": "Holding company",
  "Banco": "Bank",
  "Curso online": "Online course",
  "Trabalhar rende ×2": "Working pays ×2",
  "Pós-graduação": "Postgraduate degree",
  "Promoção": "Promotion",
  "Trabalhar rende ×3": "Working pays ×3",
  "{a} otimizado": "{a} optimized",
  "{a} rende ×2 (precisa de 5)": "{a} earns ×2 (needs 5)",
  "{a} premium": "{a} premium",
  "{a} rende ×2 (precisa de 25)": "{a} earns ×2 (needs 25)",
  "Ação estável": "Stable stock",
  "baixo": "low",
  "empresa sólida, oscila pouco e cresce devagar.": "solid company, moves little and grows slowly.",
  "Ação de crescimento": "Growth stock",
  "médio": "medium",
  "pode render bem mais, mas cai com facilidade.": "can earn a lot more, but falls easily.",
  "Criptomoeda": "Cryptocurrency",
  "alto": "high",
  "pode dobrar ou perder metade em poucos minutos.": "can double or lose half in a few minutes.",
  "Ouro": "Gold",
  "baixo a médio": "low to medium",
  "ativo de proteção: costuma subir quando o mercado cai.": "safe-haven asset: tends to rise when the market falls.",
  "Dólar": "US dollar",
  "moeda forte: costuma subir em crises e protege a carteira.": "strong currency: tends to rise in crises and protects your portfolio.",
  "Startup": "Startup",
  "muito alto": "very high",
  "pode multiplicar o dinheiro ou virar pó.": "can multiply your money or turn to dust.",
  "Caixa": "Cash",
  "Renda fixa e negócios": "Fixed income and businesses",
  "Cripto": "Crypto",
  "🚗 O carro quebrou": "🚗 The car broke down",
  "🏥 Conta médica inesperada": "🏥 Unexpected medical bill",
  "🧊 A geladeira pifou": "🧊 The fridge died",
  "🔧 Reparo urgente em casa": "🔧 Urgent home repair",
  "📱 O celular quebrou": "📱 The phone broke",
  "Juros compostos: quanto mais cedo você começa, mais o tempo trabalha por você.": "Compound interest: the earlier you start, the more time works for you.",
  "Reserva de emergência evita vender investimentos na hora errada.": "An emergency fund keeps you from selling investments at the wrong time.",
  "Diversificar evita que uma única queda pese demais.": "Diversifying keeps a single drop from weighing too much.",
  "Dinheiro parado perde valor com a inflação.": "Idle cash loses value to inflation.",
  "Prejuízo só vira perda real quando você vende, mas esperar não garante recuperação.": "A loss only becomes real when you sell, but waiting doesn't guarantee a recovery.",
  "Quanto maior o retorno esperado, maior costuma ser o risco.": "The higher the expected return, the higher the risk usually is.",
  "Ouro e dólar costumam subir quando o mercado cai.": "Gold and the dollar tend to rise when the market falls.",
  "Quando a Selic sobe, a renda fixa rende mais e as ações tendem a cair.": "When the Selic rate rises, fixed income pays more and stocks tend to fall.",
  "Comprar e vender toda hora gera taxas e impostos que corroem o lucro.": "Buying and selling all the time creates fees and taxes that eat into profit.",
  "Liquidez é a facilidade de transformar um investimento em dinheiro.": "Liquidity is how easily an investment can be turned into cash.",
  "Primeiro investimento": "First investment",
  "Primeiro milhão": "First million",
  "Bilionário": "Billionaire",
  "Carteira diversificada (nota 75+)": "Diversified portfolio (score 75+)",
  "Reserva de emergência completa": "Emergency fund complete",
  "Primeiro lucro realizado": "First realized profit",
  "Contribuinte (pagou IR)": "Taxpayer (paid income tax)",
  "Estudioso (5 acertos no quiz)": "Scholar (5 correct quiz answers)",
  "Aposentado (primeiro Legado)": "Retired (first Legacy)",
  "Sem desespero (a reserva pagou um imprevisto)": "No panic (the fund paid for an emergency)",
  "Colecionador (50 unidades de investimentos)": "Collector (50 investment units)",
  "Trilionário": "Trillionaire",
  "Proteção (ouro e dólar na carteira)": "Protection (gold and dollar in the portfolio)",
  "Missões completas": "All missions complete",
  "Apostador (comprou Startup)": "Risk-taker (bought a Startup)",
  "Tenha 3 investimentos de renda fixa": "Own 3 fixed-income investments",
  "Guarde dinheiro na reserva de emergência (aba Mais)": "Put money into the emergency fund (More tab)",
  "Compre um ativo de renda variável (aba Mercado)": "Buy a variable-income asset (Market tab)",
  "Venda um ativo de renda variável": "Sell a variable-income asset",
  "Acerte uma pergunta do quiz (aba Mais)": "Answer a quiz question correctly (More tab)",
  "Chegue a R$ 100 mil de patrimônio": "Reach R$ 100 thousand in net worth",
  "Diversifique: nota 50+ na diversificação (aba Mercado)": "Diversify: score 50+ in diversification (Market tab)",
  "Chegue a R$ 1 milhão de patrimônio": "Reach R$ 1 million in net worth",
  "Aposente-se e ganhe Legado (aba Mais)": "Retire and earn Legacy (More tab)",
  "⚙️ Configurações": "⚙️ Settings",
  "Som": "Sound",
  "Para ligar ou desligar o som de todos os jogos, use o botão OPÇÕES.": "To turn the sound of all games on or off, use the OPTIONS button.",
  "Volume": "Volume",
  "Aparência": "Appearance",
  "Alternar tema claro/escuro": "Switch light/dark theme",
  "Progresso": "Progress",
  "💾 Salvar agora": "💾 Save now",
  "⬆️ Ir ao início": "⬆️ Go to top",
  "Reiniciar apaga dinheiro, investimentos e Legado, mas mantém conquistas e recorde.": "Restarting erases money, investments and Legacy, but keeps achievements and your record.",
  "Apagar tudo remove também conquistas e recorde.": "Erasing everything also removes achievements and your record.",
  "Backup": "Backup",
  "Exportar": "Export",
  "Importar": "Import",
  "📈 Investidor Idle": "📈 Investor Idle",
  "Seu dinheiro": "Your money",
  "Patrimônio total (dinheiro + investimentos)": "Total net worth (cash + investments)",
  "💼 Investir": "💼 Invest",
  "📈 Mercado": "📈 Market",
  "🧰 Mais": "🧰 More",
  "Máx": "Max",
  "Renda variável (risco)": "Variable income (risk)",
  "Os preços sobem e descem. O lucro ou prejuízo só vira real quando você vende. Quem diversifica perde menos. Corretagem de 0,3% em compras e vendas e Imposto de Renda de 15% sobre o lucro (22,5% se vender em menos de 2 min).": "Prices go up and down. Profit or loss only becomes real when you sell. Diversifying means losing less. 0.3% brokerage fee on buys and sells and 15% income tax on profit (22.5% if you sell in under 2 min).",
  "Melhorias": "Upgrades",
  "Diversificação": "Diversification",
  "Dinheiro separado para imprevistos (carro quebra, conta médica...). Rende 0,8%/min e não perde valor para a inflação do caixa.": "Money set aside for emergencies (car breaks down, medical bill...). Earns 0.8%/min and doesn't lose value to cash inflation.",
  "Guardar 10%": "Save 10%",
  "Guardar 25%": "Save 25%",
  "Resgatar tudo": "Withdraw all",
  "Quiz de investimentos": "Investing quiz",
  "Extrato e relatório": "Statement and report",
  "Últimas movimentações": "Latest transactions",
  "Ranking": "Ranking",
  "Conquistas": "Achievements",
  "Reinicia o progresso, mas cada ponto de Legado dá +10% de renda para sempre.": "Resets your progress, but each Legacy point gives +10% income forever.",
  "Alternar tema": "Switch theme",
  "Cole aqui o código para importar...": "Paste the code to import here...",
  "Configurações": "Settings",
});
//@@ARQUIVO js/investidor/idiomas/en/quiz.js
/* js/investidor/idiomas/en/quiz.js
   Perguntas do quiz (en), NA MESMA ORDEM de js/investidor/dados/quiz.js (a posição é o que liga a pergunta à tradução). */

INVESTIDOR_TEXTOS.en.quiz = [
  { q: "What is compound interest?", c: "Interest that also earns interest on the interest already accumulated", w: ["Interest that is always the same fixed amount", "A fee the bank charges to open an account"], e: "With compound interest your money grows faster and faster over time, which is why starting early makes such a difference." },
  { q: "If inflation is higher than the return on your money, what happens?", c: "You lose purchasing power", w: ["You gain purchasing power", "Nothing changes"], e: "Even with more money in the account, you can buy fewer things. That's why idle cash loses value." },
  { q: "Why diversify an investment portfolio?", c: "To reduce the risk of losing a lot on a single asset", w: ["To guarantee profit every month", "To always pay less tax"], e: "Diversifying doesn't remove risk, but it makes a big drop in one asset weigh less on the total." },
  { q: "In general, anyone seeking higher returns must accept...", c: "More risk", w: ["Less risk", "No risk"], e: "Risk and return go together: a promise of very high gains with zero risk is usually a scam." },
  { q: "Your stock fell 20% after you bought it and you didn't sell. Is the loss real?", c: "Not yet: it only becomes a realized loss if you sell", w: ["Yes, the money is already gone", "There is never a loss in stocks"], e: "The drop shows up in your balance, but the price may recover. Selling during the drop is what makes the loss final." },
  { q: "You bought one stock at R$ 100 and another identical one at R$ 80. What is the average price?", c: "R$ 90", w: ["R$ 100", "R$ 80"], e: "Average price = total invested divided by the number of shares: (100 + 80) / 2 = 90." },
  { q: "What is an emergency fund for?", c: "Covering emergencies without having to sell investments at a loss", w: ["Betting on cryptocurrencies", "Buying things on sale"], e: "It sits in a safe, easy-to-withdraw investment so you aren't forced to sell at the wrong time." },
  { q: "What is liquidity?", c: "How easily an investment can be turned into cash", w: ["The profit the investment gives", "The amount of the fee charged"], e: "A savings account has high liquidity. A property has low liquidity: it can take months to sell." },
  { q: "What is volatility?", c: "How much the price moves up and down", w: ["The guaranteed profit of an asset", "The term of an investment"], e: "Crypto has high volatility and a large company's stock has lower volatility." },
  { q: "You bought for R$ 200 and sold for R$ 250. What was the return?", c: "25%", w: ["50%", "20%"], e: "Profit of R$ 50 on R$ 200 invested: 50 / 200 = 25%." },
  { q: "In a crisis, selling everything in a panic usually...", c: "Turns temporary drops into real losses", w: ["Guarantees profit", "Avoids any loss"], e: "Many markets recover after crises, but whoever sold at the bottom misses the rebound." },
  { q: "What characterizes fixed income?", c: "The payment rule is known when you invest", w: ["The price changes every second", "It never pays more than inflation"], e: "E.g. CDB and Selic Treasury bonds. Even so, it can pay less than inflation, so it's worth comparing." },
  { q: "On what amount is income tax charged when you sell stocks?", c: "On the profit, not on the total amount sold", w: ["On the entire amount sold", "Only on the amount invested"], e: "If you sell at a loss, you pay no income tax on the trade. The tax only applies when there is profit." },
  { q: "Why is buying and selling non-stop usually bad?", c: "Fees and taxes eat into profit", w: ["Because the stock exchange closes earlier", "Because it never makes a profit"], e: "Every purchase and sale pays a brokerage fee, and selling after a short time can mean higher tax. Costs add up." },
  { q: "Why do so many people buy gold and dollars?", c: "They tend to rise when the market falls, protecting the portfolio", w: ["Because they never fluctuate", "Because they pay dividends every month"], e: "Safe-haven assets (hedges) tend to move opposite to stocks in crises, and help diversify." },
  { q: "What happens to fixed income when the Selic rate rises?", c: "It tends to pay more", w: ["It tends to pay less", "It ceases to exist"], e: "The Selic is the base interest rate: when it rises, floating-rate bonds and CDBs start to pay more." },
  { q: "What is a CDB?", c: "A bond in which you lend money to the bank and receive interest", w: ["A bank stock", "A digital currency"], e: "The CDB (Bank Deposit Certificate) is fixed income, and many are covered by the FGC deposit guarantee up to a limit." },
  { q: "What is a real estate fund (FII)?", c: "A fund where several investors buy shares of properties or real estate securities", w: ["A home loan", "A type of government savings"], e: "FIIs usually distribute the rent to shareholders, normally every month." },
  { q: "What is a dividend?", c: "Part of the company's profit paid out to shareholders", w: ["A tax on stocks", "A fee charged by the broker"], e: "Profitable companies may share part of their profit with those who own shares." },
  { q: "What does \"don't put all your eggs in one basket\" mean?", c: "Diversify your investments", w: ["Invest in only one asset", "Keep money at home"], e: "If one basket falls, the other eggs stay whole." },
  { q: "What is real return?", c: "The return after subtracting inflation", w: ["The return before any fee", "The total profit in reais"], e: "If it earns 10% and inflation is 6%, the real gain is about 4%." },
  { q: "What is a good practice before investing in variable income?", c: "Having an emergency fund and understanding the risk", w: ["Investing everything you have", "Following tips from strangers"], e: "Variable income fluctuates, so use money you won't need soon." },
  { q: "A promise of guaranteed profit far above the market is usually...", c: "A sign of a scam", w: ["A safe opportunity", "A government investment"], e: "High returns always come with high risk. Be wary of miracle guarantees." },
  { q: "What is the FGC?", c: "A fund that protects deposits and some bank investments up to a limit", w: ["A type of stock", "A tax on investments"], e: "The Credit Guarantee Fund covers, for example, CDB and savings up to the limit per person and institution." },
  { q: "If an asset rises 50% and then falls 50%, you...", c: "End up with a loss", w: ["Get back to the same value", "End up with a profit"], e: "100 becomes 150 and then 75. Percentage losses require larger gains to recover." },
  { q: "You invest R$ 1,000 at 10% a year with compound interest. How much will you have after 2 years?", c: "R$ 1,210", w: ["R$ 1,200", "R$ 1,100"], e: "Year 1: 1,000 × 1.10 = 1,100. Year 2: 1,100 × 1.10 = 1,210. Year two's interest applies to year one's interest." },
  { q: "By the rule of 72, how long does money take to double at 12% a year?", c: "About 6 years", w: ["About 12 years", "About 3 years"], e: "Divide 72 by the rate: 72 / 12 = 6 years (it's an approximation)." },
  { q: "An investment earns 12% a year and inflation is 6%. The real gain is approximately:", c: "5.7%", w: ["6%", "18%"], e: "Real gain = (1.12 / 1.06) - 1, about 5.7%. Simply subtracting 12 - 6 isn't enough, because the effects compound." },
  { q: "A portfolio falls 40%. To get back to its starting value, it needs to rise:", c: "About 67%", w: ["40%", "60%"], e: "100 becomes 60. To get back to 100, you need a gain of 40 / 60, about 66.7%." },
  { q: "You bought 10 shares at R$ 20 and 30 shares at R$ 10. What is the average price?", c: "R$ 12.50", w: ["R$ 15.00", "R$ 10.00"], e: "Total invested: 200 + 300 = 500, for 40 shares. 500 / 40 = 12.50." },
  { q: "You bought for R$ 1,000, sold for R$ 1,400 and the income tax is 15% of the profit. What is the net profit?", c: "R$ 340", w: ["R$ 400", "R$ 210"], e: "Gross profit = 400. Tax = 15% of 400 = 60. Net profit = 340." },
  { q: "If the Selic rises, the market price of a fixed-rate bond you already bought tends to...", c: "Fall", w: ["Rise", "Stay the same"], e: "New bonds start to pay more, so the old ones, with a lower rate, lose value if sold before maturity." },
  { q: "Which combination tends to diversify better?", c: "Assets that don't move together, like stocks and gold", w: ["Several stocks in the same sector", "Two funds with the same portfolio"], e: "Real diversification needs assets with low correlation. Several stocks in the same sector usually fall together." },
  { q: "Two investments earn 10% a year. A fluctuates a lot and B little. Which is better risk-adjusted?", c: "B, which delivers the same return with less risk", w: ["A, because it fluctuates more", "They are equal"], e: "Comparing only return is incomplete. Measures such as the Sharpe ratio also consider fluctuation." },
  { q: "A 2% yearly management fee seems small. Over 30 years, it tends to...", c: "Consume a large part of the final wealth", w: ["Make no difference", "Increase the return"], e: "The fee applies every year, including on future gains, and reduces the effect of compound interest over time." },
  { q: "With 5% yearly inflation, how much purchasing power does R$ 100 in idle cash keep after 1 year?", c: "About R$ 95", w: ["R$ 100", "R$ 105"], e: "100 / 1.05 ≈ 95.2. The money is the same, but it buys about 5% less." },
  { q: "Quickly selling what rose and holding what falls, hoping it recovers, is an example of...", c: "Behavioral bias (loss aversion)", w: ["Diversification", "Average price"], e: "Many people take profits early and avoid realizing losses. This bias tends to worsen results." },
  { q: "A stock costs R$ 50 and pays R$ 4 in dividends per year. What is the dividend yield?", c: "8%", w: ["4%", "12.5%"], e: "4 / 50 = 0.08, that is, 8% per year." },
];
//@@ARQUIVO js/investidor/idiomas/es/jogo.js
/* js/investidor/idiomas/es/jogo.js
   Traduções (es) dos textos do Investidor Idle. A chave é o texto original em português (veja idiomas/nucleo.js). */

Object.assign(INVESTIDOR_TEXTOS.es, {
  "Enquanto você estava fora, rendeu {v}": "Mientras no estabas, ganaste {v}",
  "Nenhuma melhoria disponível ainda. Compre mais investimentos!": "Aún no hay mejoras disponibles. ¡Compra más inversiones!",
  "por segundo": "por segundo",
  "Legado": "Legado",
  "💼 Trabalhar (+{v})": "💼 Trabajar (+{v})",
  "{v}/s cada · liquidez {l}": "{v}/s cada uno · liquidez {l}",
  "alta": "alta",
  "média": "media",
  "baixa": "baja",
  "🌅 Aposentar-se (+{g} de Legado)": "🌅 Jubilarse (+{g} de Legado)",
  "🌅 Aposentadoria (precisa render mais: {v} no total)": "🌅 Jubilación (necesitas ganar más: {v} en total)",
  "Coletando dados...": "Recopilando datos...",
  "Escala logarítmica · últimos ~{n} min": "Escala logarítmica · últimos ~{n} min",
  "Risco {r} · {d}": "Riesgo {r} · {d}",
  "Comprar 10%": "Comprar 10%",
  "Comprar 50%": "Comprar 50%",
  "Vender tudo": "Vender todo",
  ", mais alto por vender em menos de 2 min": ", más alto por vender en menos de 2 min",
  "✅ Vendeu {n} com lucro de {v} ({p}). IR: {ir} ({r}%{x}), corretagem {f}. Líquido: {l}": "✅ Vendiste {n} con una ganancia de {v} ({p}). Impuesto a la renta: {ir} ({r}%{x}), comisión {f}. Neto: {l}",
  "❌ Vendeu {n} com prejuízo de {v} ({p}). Se tivesse esperado, o preço poderia ter se recuperado, mas também poderia cair mais.": "❌ Vendiste {n} con una pérdida de {v} ({p}). Si hubieras esperado, el precio podría haberse recuperado, pero también podría haber caído más.",
  "📈 Inflação disparou! Dinheiro parado perde mais valor": "📈 ¡La inflación se disparó! El dinero parado pierde más valor",
  "Você tem {u} · preço médio {pm} · valor {v} · {r}": "Tienes {u} · precio medio {pm} · valor {v} · {r}",
  "lucro": "ganancia",
  "prejuízo": "pérdida",
  "Sem posição.": "Sin posición.",
  "Resultado realizado nas vendas:": "Resultado realizado en ventas:",
  "🔻 Inflação: {i}%/min sobre o caixa parado (já perdeu {l}) · rendimento do patrimônio: {n}%/min": "🔻 Inflación: {i}%/min sobre el efectivo parado (ya perdió {l}) · rendimiento del patrimonio: {n}%/min",
  "Acertos: {c} de {t}. Acerte para ganhar um bônus em dinheiro!": "Aciertos: {c} de {t}. ¡Acierta para ganar un bono en dinero!",
  "✅ Correto! Bônus de {v}": "✅ ¡Correcto! Bono de {v}",
  "❌ Não foi dessa vez. Resposta certa: {r}": "❌ Esta vez no. Respuesta correcta: {r}",
  "Continuar": "Continuar",
  "🔥 Difícil · bônus ×3": "🔥 Difícil · bono ×3",
  "Próximo quiz em {s}s": "Próximo quiz en {s}s",
  "🧠 Pergunta fácil (+bônus)": "🧠 Pregunta fácil (+bono)",
  "🔥 Pergunta difícil (bônus ×3)": "🔥 Pregunta difícil (bono ×3)",
  "Patrimônio total": "Patrimonio total",
  "Em caixa": "En efectivo",
  "Reserva de emergência": "Fondo de emergencia",
  "Renda fixa e negócios (investido)": "Renta fija y negocios (invertido)",
  "Renda variável (valor atual)": "Renta variable (valor actual)",
  "Resultado realizado (vendas)": "Resultado realizado (ventas)",
  "Resultado não realizado": "Resultado no realizado",
  "Total na renda variável": "Total en renta variable",
  "Perdido para a inflação": "Perdido por la inflación",
  "Taxas e impostos pagos": "Comisiones e impuestos pagados",
  "Renda por segundo": "Ingresos por segundo",
  "Quiz": "Quiz",
  "{c} acertos de {t}": "{c} aciertos de {t}",
  "Nenhuma movimentação ainda.": "Aún no hay movimientos.",
  "Ver só as últimas 10": "Ver solo los últimos 10",
  "Ver todas ({n})": "Ver todos ({n})",
  "Meta: {t} (cobre cerca de 3 imprevistos de ~{c})": "Meta: {t} (cubre unos 3 imprevistos de ~{c})",
  "reserva completa": "fondo completo",
  "🛡️ {n}: a reserva pagou {v}. Sem desespero!": "🛡️ {n}: el fondo pagó {v}. ¡Sin desesperación!",
  "⚠️ {n} ({v}): a reserva não bastou, o caixa pagou o resto.": "⚠️ {n} ({v}): el fondo no alcanzó, el efectivo pagó el resto.",
  "e {k} unidade(s) de renda fixa com desconto": "y {k} unidad(es) de renta fija con descuento",
  "🚨 {n} ({v}) sem reserva suficiente: foi preciso vender investimentos{s}{l}. Uma reserva evita isso!": "🚨 {n} ({v}) sin fondo suficiente: hubo que vender inversiones{s}{l}. ¡Un fondo de emergencia evita esto!",
  "Muito concentrada": "Muy concentrada",
  "Concentrada": "Concentrada",
  "Razoável": "Aceptable",
  "Bem diversificada": "Bien diversificada",
  "Nota de diversificação:": "Nota de diversificación:",
  "Seu patrimônio está espalhado: uma queda em um único ativo pesa menos no total.": "Tu patrimonio está repartido: la caída de un solo activo pesa menos en el total.",
  "Seu patrimônio está parado no caixa, onde a inflação corrói o valor.": "Tu patrimonio está parado en efectivo, donde la inflación corroe su valor.",
  "{p}% do seu patrimônio está em {n}. Se isso desvalorizar, você sente tudo de uma vez.": "El {p}% de tu patrimonio está en {n}. Si pierde valor, lo sientes todo de golpe.",
  "Você não tinha esse ativo, então não sentiu nada.": "No tenías este activo, así que no sentiste nada.",
  "Você estava concentrado nele: quem concentra sente mais.": "Estabas concentrado en él: quien se concentra lo siente más.",
  "A diversificação amorteceu o impacto.": "La diversificación amortiguó el impacto.",
  "📰 Notícia ruim: {n} caiu {m}%. Seu patrimônio total variou {p}. {t}": "📰 Mala noticia: {n} cayó {m}%. Tu patrimonio total varió {p}. {t}",
  "📰 Boa notícia: {n} subiu {m}%. Seu patrimônio total variou {p}. {t}": "📰 Buena noticia: {n} subió {m}%. Tu patrimonio total varió {p}. {t}",
  "{n} de {t} desbloqueadas": "{n} de {t} desbloqueados",
  "🏆 Conquista: {n}": "🏆 Logro: {n}",
  "Seu recorde de patrimônio:": "Tu récord de patrimonio:",
  "O ranking com outros jogadores não está disponível nesta versão do jogo.": "El ranking con otros jugadores no está disponible en esta versión del juego.",
  "Maiores patrimônios já alcançados. Seu nome aparece para quem abrir este jogo.": "Mayores patrimonios alcanzados. Tu nombre aparece para quien abra este juego.",
  "Jogador": "Jugador",
  "(você)": "(tú)",
  "🏦 Selic subiu! Poupança, Tesouro e CDB rendem ×1,6, mas ações tendem a cair (45s)": "🏦 ¡La Selic subió! Ahorro, Tesoro y CDB rinden ×1,6, pero las acciones tienden a caer (45s)",
  "🏦 Selic caiu! Poupança, Tesouro e CDB rendem ×0,6, mas ações tendem a subir (45s)": "🏦 ¡La Selic bajó! Ahorro, Tesoro y CDB rinden ×0,6, pero las acciones tienden a subir (45s)",
  "🎯 Missão concluída! Bônus de {v}": "🎯 ¡Misión cumplida! Bono de {v}",
  "Missão {n} de {t}:": "Misión {n} de {t}:",
  "Recompensa: bônus em dinheiro": "Recompensa: bono en dinero",
  "Todas as missões concluídas! Continue investindo e se aposentando para ganhar Legado.": "¡Todas las misiones cumplidas! Sigue invirtiendo y jubilándote para ganar Legado.",
  "preço médio": "precio medio",
  "mín": "mín",
  "máx": "máx",
  "Progresso salvo ✓": "Progreso guardado ✓",
  "Toque de novo para confirmar": "Toca de nuevo para confirmar",
  "🔄 Reiniciar partida": "🔄 Reiniciar partida",
  "🔄 Partida reiniciada!": "🔄 ¡Partida reiniciada!",
  "Toque de novo para apagar tudo": "Toca de nuevo para borrar todo",
  "🗑️ Apagar tudo": "🗑️ Borrar todo",
  "🗑️ Tudo apagado. Boa sorte na nova jornada!": "🗑️ Todo borrado. ¡Buena suerte en tu nuevo camino!",
  "Copie o código acima e guarde em lugar seguro.": "Copia el código de arriba y guárdalo en un lugar seguro.",
  "Progresso importado ✓": "Progreso importado ✓",
  "Código inválido.": "Código inválido.",
  "🐂 Bolsa em alta! Renda ×2 por 20s": "🐂 ¡Bolsa al alza! Ingresos ×2 por 20s",
  "🐻 Crise no mercado! Renda ×0,5 por 15s": "🐻 ¡Crisis en el mercado! Ingresos ×0,5 por 15s",
  "🎁 Dividendo extra: {v}": "🎁 Dividendo extra: {v}",
  "Nova vida! Legado +{g}": "¡Nueva vida! Legado +{g}",
  "Apagar progresso": "Borrar progreso",
  "Compra": "Compra",
  "{n}× {a}": "{n}× {a}",
  "{n} a {p}": "{n} a {p}",
  "Venda": "Venta",
  "{n} ({r} {p})": "{n} ({r} {p})",
  "Resposta certa": "Respuesta correcta",
  "Reserva": "Fondo",
  "Guardou {v}": "Guardó {v}",
  "Resgatou {v}": "Rescató {v}",
  "Venda forçada": "Venta forzada",
  "{n} ({r} {v})": "{n} ({r} {v})",
  "Missão": "Misión",
  "Missão {n} concluída": "Misión {n} cumplida",
  "Dividendo": "Dividendo",
  "Dividendo extra": "Dividendo extra",
  "Aposentadoria": "Jubilación",
  "Legado +{g}": "Legado +{g}",
  "Poupança": "Ahorro",
  "Tesouro Selic": "Tesoro Selic",
  "CDB": "CDB (depósito bancario)",
  "Fundos imobiliários": "Fondos inmobiliarios",
  "Ações de dividendos": "Acciones de dividendos",
  "Imóvel para aluguel": "Inmueble en alquiler",
  "Negócio próprio": "Negocio propio",
  "Holding": "Holding",
  "Banco": "Banco",
  "Curso online": "Curso en línea",
  "Trabalhar rende ×2": "Trabajar rinde ×2",
  "Pós-graduação": "Posgrado",
  "Promoção": "Ascenso",
  "Trabalhar rende ×3": "Trabajar rinde ×3",
  "{a} otimizado": "{a} optimizado",
  "{a} rende ×2 (precisa de 5)": "{a} rinde ×2 (necesita 5)",
  "{a} premium": "{a} premium",
  "{a} rende ×2 (precisa de 25)": "{a} rinde ×2 (necesita 25)",
  "Ação estável": "Acción estable",
  "baixo": "bajo",
  "empresa sólida, oscila pouco e cresce devagar.": "empresa sólida, oscila poco y crece despacio.",
  "Ação de crescimento": "Acción de crecimiento",
  "médio": "medio",
  "pode render bem mais, mas cai com facilidade.": "puede rendir mucho más, pero cae con facilidad.",
  "Criptomoeda": "Criptomoneda",
  "alto": "alto",
  "pode dobrar ou perder metade em poucos minutos.": "puede duplicarse o perder la mitad en pocos minutos.",
  "Ouro": "Oro",
  "baixo a médio": "bajo a medio",
  "ativo de proteção: costuma subir quando o mercado cai.": "activo refugio: suele subir cuando el mercado cae.",
  "Dólar": "Dólar",
  "moeda forte: costuma subir em crises e protege a carteira.": "moneda fuerte: suele subir en crisis y protege la cartera.",
  "Startup": "Startup",
  "muito alto": "muy alto",
  "pode multiplicar o dinheiro ou virar pó.": "puede multiplicar el dinero o volverse polvo.",
  "Caixa": "Efectivo",
  "Renda fixa e negócios": "Renta fija y negocios",
  "Cripto": "Cripto",
  "🚗 O carro quebrou": "🚗 Se averió el coche",
  "🏥 Conta médica inesperada": "🏥 Cuenta médica inesperada",
  "🧊 A geladeira pifou": "🧊 Se rompió la nevera",
  "🔧 Reparo urgente em casa": "🔧 Reparación urgente en casa",
  "📱 O celular quebrou": "📱 Se rompió el móvil",
  "Juros compostos: quanto mais cedo você começa, mais o tempo trabalha por você.": "Interés compuesto: cuanto antes empieces, más trabaja el tiempo para ti.",
  "Reserva de emergência evita vender investimentos na hora errada.": "Un fondo de emergencia evita vender inversiones en el momento equivocado.",
  "Diversificar evita que uma única queda pese demais.": "Diversificar evita que una sola caída pese demasiado.",
  "Dinheiro parado perde valor com a inflação.": "El dinero parado pierde valor con la inflación.",
  "Prejuízo só vira perda real quando você vende, mas esperar não garante recuperação.": "La pérdida solo se vuelve real cuando vendes, pero esperar no garantiza la recuperación.",
  "Quanto maior o retorno esperado, maior costuma ser o risco.": "Cuanto mayor es el retorno esperado, mayor suele ser el riesgo.",
  "Ouro e dólar costumam subir quando o mercado cai.": "El oro y el dólar suelen subir cuando el mercado cae.",
  "Quando a Selic sobe, a renda fixa rende mais e as ações tendem a cair.": "Cuando sube la Selic, la renta fija rinde más y las acciones tienden a caer.",
  "Comprar e vender toda hora gera taxas e impostos que corroem o lucro.": "Comprar y vender a cada rato genera comisiones e impuestos que se comen la ganancia.",
  "Liquidez é a facilidade de transformar um investimento em dinheiro.": "Liquidez es la facilidad de convertir una inversión en dinero.",
  "Primeiro investimento": "Primera inversión",
  "Primeiro milhão": "Primer millón",
  "Bilionário": "Multimillonario",
  "Carteira diversificada (nota 75+)": "Cartera diversificada (nota 75+)",
  "Reserva de emergência completa": "Fondo de emergencia completo",
  "Primeiro lucro realizado": "Primera ganancia realizada",
  "Contribuinte (pagou IR)": "Contribuyente (pagó impuesto a la renta)",
  "Estudioso (5 acertos no quiz)": "Estudioso (5 aciertos en el quiz)",
  "Aposentado (primeiro Legado)": "Jubilado (primer Legado)",
  "Sem desespero (a reserva pagou um imprevisto)": "Sin desesperación (el fondo pagó un imprevisto)",
  "Colecionador (50 unidades de investimentos)": "Coleccionista (50 unidades de inversiones)",
  "Trilionário": "Billonario",
  "Proteção (ouro e dólar na carteira)": "Protección (oro y dólar en la cartera)",
  "Missões completas": "Misiones completas",
  "Apostador (comprou Startup)": "Apostador (compró una Startup)",
  "Tenha 3 investimentos de renda fixa": "Ten 3 inversiones de renta fija",
  "Guarde dinheiro na reserva de emergência (aba Mais)": "Guarda dinero en el fondo de emergencia (pestaña Más)",
  "Compre um ativo de renda variável (aba Mercado)": "Compra un activo de renta variable (pestaña Mercado)",
  "Venda um ativo de renda variável": "Vende un activo de renta variable",
  "Acerte uma pergunta do quiz (aba Mais)": "Acierta una pregunta del quiz (pestaña Más)",
  "Chegue a R$ 100 mil de patrimônio": "Llega a R$ 100 mil de patrimonio",
  "Diversifique: nota 50+ na diversificação (aba Mercado)": "Diversifica: nota 50+ en diversificación (pestaña Mercado)",
  "Chegue a R$ 1 milhão de patrimônio": "Llega a R$ 1 millón de patrimonio",
  "Aposente-se e ganhe Legado (aba Mais)": "Jubílate y gana Legado (pestaña Más)",
  "⚙️ Configurações": "⚙️ Configuración",
  "Som": "Sonido",
  "Para ligar ou desligar o som de todos os jogos, use o botão OPÇÕES.": "Para activar o desactivar el sonido de todos los juegos, usa el botón OPCIONES.",
  "Volume": "Volumen",
  "Aparência": "Apariencia",
  "Alternar tema claro/escuro": "Cambiar tema claro/oscuro",
  "Progresso": "Progreso",
  "💾 Salvar agora": "💾 Guardar ahora",
  "⬆️ Ir ao início": "⬆️ Ir al inicio",
  "Reiniciar apaga dinheiro, investimentos e Legado, mas mantém conquistas e recorde.": "Reiniciar borra dinero, inversiones y Legado, pero mantiene logros y récord.",
  "Apagar tudo remove também conquistas e recorde.": "Borrar todo elimina también logros y récord.",
  "Backup": "Copia de seguridad",
  "Exportar": "Exportar",
  "Importar": "Importar",
  "📈 Investidor Idle": "📈 Inversor Idle",
  "Seu dinheiro": "Tu dinero",
  "Patrimônio total (dinheiro + investimentos)": "Patrimonio total (dinero + inversiones)",
  "💼 Investir": "💼 Invertir",
  "📈 Mercado": "📈 Mercado",
  "🧰 Mais": "🧰 Más",
  "Máx": "Máx",
  "Renda variável (risco)": "Renta variable (riesgo)",
  "Os preços sobem e descem. O lucro ou prejuízo só vira real quando você vende. Quem diversifica perde menos. Corretagem de 0,3% em compras e vendas e Imposto de Renda de 15% sobre o lucro (22,5% se vender em menos de 2 min).": "Los precios suben y bajan. La ganancia o pérdida solo se vuelve real cuando vendes. Quien diversifica pierde menos. Comisión del 0,3% en compras y ventas e impuesto a la renta del 15% sobre la ganancia (22,5% si vendes en menos de 2 min).",
  "Melhorias": "Mejoras",
  "Diversificação": "Diversificación",
  "Dinheiro separado para imprevistos (carro quebra, conta médica...). Rende 0,8%/min e não perde valor para a inflação do caixa.": "Dinero apartado para imprevistos (se avería el coche, cuenta médica...). Rinde 0,8%/min y no pierde valor por la inflación del efectivo.",
  "Guardar 10%": "Guardar 10%",
  "Guardar 25%": "Guardar 25%",
  "Resgatar tudo": "Rescatar todo",
  "Quiz de investimentos": "Quiz de inversiones",
  "Extrato e relatório": "Extracto e informe",
  "Últimas movimentações": "Últimos movimientos",
  "Ranking": "Ranking",
  "Conquistas": "Logros",
  "Reinicia o progresso, mas cada ponto de Legado dá +10% de renda para sempre.": "Reinicia el progreso, pero cada punto de Legado da +10% de ingresos para siempre.",
  "Alternar tema": "Cambiar tema",
  "Cole aqui o código para importar...": "Pega aquí el código para importar...",
  "Configurações": "Configuración",
});
//@@ARQUIVO js/investidor/idiomas/es/quiz.js
/* js/investidor/idiomas/es/quiz.js
   Perguntas do quiz (es), NA MESMA ORDEM de js/investidor/dados/quiz.js (a posição é o que liga a pergunta à tradução). */

INVESTIDOR_TEXTOS.es.quiz = [
  { q: "¿Qué es el interés compuesto?", c: "Intereses que rinden también sobre los intereses ya acumulados", w: ["Intereses que siempre son el mismo valor fijo", "Una tasa que cobra el banco por abrir una cuenta"], e: "Con el interés compuesto el dinero crece cada vez más rápido con el tiempo, por eso empezar temprano hace tanta diferencia." },
  { q: "Si la inflación es mayor que el rendimiento de tu dinero, ¿qué pasa?", c: "Pierdes poder adquisitivo", w: ["Ganas poder adquisitivo", "No cambia nada"], e: "Aunque tengas más dinero en la cuenta, puedes comprar menos cosas. Por eso el dinero parado pierde valor." },
  { q: "¿Por qué diversificar la cartera de inversiones?", c: "Para reducir el riesgo de perder mucho con un solo activo", w: ["Para garantizar ganancias todos los meses", "Para pagar siempre menos impuestos"], e: "Diversificar no elimina el riesgo, pero hace que una fuerte caída en un activo pese menos en el total." },
  { q: "En general, quien busca mayor rentabilidad tiene que aceptar...", c: "Más riesgo", w: ["Menos riesgo", "Ningún riesgo"], e: "Riesgo y rentabilidad van juntos: la promesa de ganancias muy altas sin riesgo suele ser una estafa." },
  { q: "Tu acción cayó 20% después de comprarla y no la vendiste. ¿La pérdida es real?", c: "Todavía no: solo se vuelve pérdida realizada si vendes", w: ["Sí, el dinero ya se perdió", "Nunca hay pérdidas en acciones"], e: "La caída aparece en tu saldo, pero el precio puede recuperarse. Vender en la caída es lo que vuelve la pérdida definitiva." },
  { q: "Compraste una acción a R$ 100 y otra igual a R$ 80. ¿Cuál es el precio medio?", c: "R$ 90", w: ["R$ 100", "R$ 80"], e: "Precio medio = total invertido dividido por la cantidad de acciones: (100 + 80) / 2 = 90." },
  { q: "¿Para qué sirve el fondo de emergencia?", c: "Cubrir imprevistos sin tener que vender inversiones con pérdida", w: ["Apostar en criptomonedas", "Comprar cosas en oferta"], e: "Queda en una inversión segura y de fácil retiro, para que no te veas obligado a vender en el momento equivocado." },
  { q: "¿Qué es la liquidez?", c: "La facilidad de convertir la inversión en dinero", w: ["La ganancia que da la inversión", "El valor de la comisión cobrada"], e: "El ahorro tiene alta liquidez. Un inmueble tiene baja: puede tardar meses en venderse." },
  { q: "¿Qué es la volatilidad?", c: "Cuánto varía el precio hacia arriba y hacia abajo", w: ["La ganancia garantizada de un activo", "El plazo de una inversión"], e: "Las criptomonedas tienen alta volatilidad y la acción de una empresa grande tiene menor volatilidad." },
  { q: "Compraste por R$ 200 y vendiste por R$ 250. ¿Cuál fue la rentabilidad?", c: "25%", w: ["50%", "20%"], e: "Ganancia de R$ 50 sobre R$ 200 invertidos: 50 / 200 = 25%." },
  { q: "En una crisis, vender todo por pánico suele...", c: "Convertir caídas temporales en pérdida real", w: ["Garantizar ganancias", "Evitar cualquier pérdida"], e: "Muchos mercados se recuperan después de las crisis, pero quien vendió en el fondo no aprovecha la subida." },
  { q: "¿Qué caracteriza a la renta fija?", c: "La regla de remuneración se conoce al momento de invertir", w: ["El precio cambia cada segundo", "Nunca rinde más que la inflación"], e: "Ej.: CDB y Tesoro Selic. Aun así, puede rendir menos que la inflación, por lo que conviene comparar." },
  { q: "¿Sobre qué valor incide el impuesto a la renta en una venta de acciones?", c: "Sobre la ganancia, no sobre el valor total vendido", w: ["Sobre todo el valor vendido", "Solo sobre el valor invertido"], e: "Si vendes con pérdida, no pagas impuesto sobre la operación. El impuesto solo incide cuando hay ganancia." },
  { q: "¿Por qué suele ser malo comprar y vender sin parar?", c: "Las comisiones y los impuestos se comen la ganancia", w: ["Porque la bolsa cierra más temprano", "Porque nunca da ganancia"], e: "Cada compra y venta paga comisión, y vender en poco tiempo puede tener un impuesto mayor. Los costos se acumulan." },
  { q: "¿Por qué mucha gente compra oro y dólares?", c: "Suelen subir cuando el mercado cae, protegiendo la cartera", w: ["Porque nunca oscilan", "Porque pagan dividendos todos los meses"], e: "Los activos refugio (cobertura) tienden a moverse en sentido contrario al de las acciones en las crisis y ayudan a diversificar." },
  { q: "¿Qué pasa con la renta fija cuando sube la Selic?", c: "Tiende a rendir más", w: ["Tiende a rendir menos", "Deja de existir"], e: "La Selic es la tasa básica de interés: cuando sube, los títulos y CDB posfijados pasan a pagar más." },
  { q: "¿Qué es un CDB?", c: "Un título en el que le prestas dinero al banco y recibes intereses", w: ["Una acción de banco", "Una moneda digital"], e: "El CDB (Certificado de Depósito Bancario) es renta fija, y muchos tienen la protección del FGC hasta un límite." },
  { q: "¿Qué es un fondo inmobiliario (FII)?", c: "Un fondo en el que varios inversores compran cuotas de inmuebles o títulos inmobiliarios", w: ["Un préstamo para la casa", "Un tipo de ahorro del gobierno"], e: "Los FII suelen distribuir los alquileres a los cotistas, normalmente todos los meses." },
  { q: "¿Qué es un dividendo?", c: "Parte de la ganancia de la empresa distribuida a los accionistas", w: ["Un impuesto sobre acciones", "Una tasa cobrada por el corredor"], e: "Las empresas rentables pueden repartir parte de la ganancia con quien tiene acciones." },
  { q: "¿Qué significa no poner todos los huevos en la misma canasta?", c: "Diversificar las inversiones", w: ["Invertir en un solo activo", "Guardar dinero en casa"], e: "Si una canasta se cae, los otros huevos siguen enteros." },
  { q: "¿Qué es la rentabilidad real?", c: "El rendimiento descontando la inflación", w: ["El rendimiento antes de cualquier tasa", "La ganancia total en reales"], e: "Si rinde 10% y la inflación es 6%, la ganancia real es de cerca de 4%." },
  { q: "¿Cuál es una buena práctica antes de invertir en renta variable?", c: "Tener un fondo de emergencia y entender el riesgo", w: ["Invertir todo lo que tengas", "Seguir consejos de desconocidos"], e: "La renta variable oscila, así que usa dinero que no vayas a necesitar pronto." },
  { q: "Una promesa de ganancia garantizada muy por encima del mercado suele ser...", c: "Señal de estafa", w: ["Una oportunidad segura", "Una inversión del gobierno"], e: "Una alta rentabilidad siempre viene con alto riesgo. Desconfía de las garantías milagrosas." },
  { q: "¿Qué es el FGC?", c: "Fondo que protege depósitos y algunas inversiones bancarias hasta un límite", w: ["Un tipo de acción", "Un impuesto sobre inversiones"], e: "El Fondo Garantizador de Créditos cubre, por ejemplo, CDB y ahorro hasta el límite por persona e institución." },
  { q: "Si un activo sube 50% y después cae 50%, tú...", c: "Quedas con pérdida", w: ["Vuelves al mismo valor", "Quedas con ganancia"], e: "100 pasa a 150 y después a 75. Las pérdidas porcentuales exigen mayores ganancias para recuperarse." },
  { q: "Inviertes R$ 1.000 al 10% anual con interés compuesto. ¿Cuánto tendrás después de 2 años?", c: "R$ 1.210", w: ["R$ 1.200", "R$ 1.100"], e: "Año 1: 1.000 × 1,10 = 1.100. Año 2: 1.100 × 1,10 = 1.210. Los intereses del segundo año inciden sobre los del primero." },
  { q: "Según la regla del 72, ¿en cuánto tiempo se duplica el dinero al 12% anual?", c: "Cerca de 6 años", w: ["Cerca de 12 años", "Cerca de 3 años"], e: "Divide 72 por la tasa: 72 / 12 = 6 años (es una aproximación)." },
  { q: "Una inversión rinde 12% al año y la inflación es 6%. La ganancia real es aproximadamente:", c: "5,7%", w: ["6%", "18%"], e: "Ganancia real = (1,12 / 1,06) - 1, cerca de 5,7%. No basta con restar 12 - 6, porque los efectos se componen." },
  { q: "Una cartera cae 40%. Para volver al valor inicial, necesita subir:", c: "Cerca de 67%", w: ["40%", "60%"], e: "100 pasa a 60. Para volver a 100, hace falta una subida de 40 / 60, cerca de 66,7%." },
  { q: "Compraste 10 acciones a R$ 20 y 30 acciones a R$ 10. ¿Cuál es el precio medio?", c: "R$ 12,50", w: ["R$ 15,00", "R$ 10,00"], e: "Total invertido: 200 + 300 = 500, por 40 acciones. 500 / 40 = 12,50." },
  { q: "Compraste por R$ 1.000, vendiste por R$ 1.400 y el impuesto a la renta es 15% sobre la ganancia. ¿Cuál es la ganancia neta?", c: "R$ 340", w: ["R$ 400", "R$ 210"], e: "Ganancia bruta = 400. Impuesto = 15% de 400 = 60. Ganancia neta = 340." },
  { q: "Si sube la Selic, el precio de mercado de un título prefijado que ya compraste tiende a...", c: "Caer", w: ["Subir", "Quedar siempre igual"], e: "Los títulos nuevos pasan a pagar más, así que los antiguos, con tasa menor, pierden valor si se venden antes del vencimiento." },
  { q: "¿Qué combinación tiende a diversificar mejor?", c: "Activos que no se mueven juntos, como acciones y oro", w: ["Varias acciones del mismo sector", "Dos fondos con la misma cartera"], e: "Diversificar de verdad exige activos poco correlacionados. Varias acciones del mismo sector suelen caer juntas." },
  { q: "Dos inversiones rinden 10% al año. La A oscila mucho y la B poco. ¿Cuál está mejor ajustada al riesgo?", c: "La B, que entrega el mismo retorno con menos riesgo", w: ["La A, porque oscila más", "Son iguales"], e: "Comparar solo el retorno es incompleto. Medidas como el índice de Sharpe consideran también la oscilación." },
  { q: "Una comisión de administración de 2% al año parece pequeña. En 30 años, tiende a...", c: "Consumir una gran parte del patrimonio final", w: ["No hacer diferencia", "Aumentar el retorno"], e: "La comisión incide todos los años, incluso sobre las ganancias futuras, y reduce el efecto del interés compuesto con el tiempo." },
  { q: "Con una inflación de 5% al año, ¿cuánto poder adquisitivo mantienen R$ 100 parados después de 1 año?", c: "Cerca de R$ 95", w: ["R$ 100", "R$ 105"], e: "100 / 1,05 ≈ 95,2. El dinero es el mismo, pero compra cerca de 5% menos." },
  { q: "Vender rápido lo que subió y mantener lo que cae, esperando recuperarse, es un ejemplo de...", c: "Sesgo conductual (aversión a la pérdida)", w: ["Diversificación", "Precio medio"], e: "Mucha gente realiza ganancias pronto y evita realizar pérdidas. Este sesgo suele empeorar el resultado." },
  { q: "Una acción cuesta R$ 50 y paga R$ 4 de dividendos al año. ¿Cuál es el dividend yield?", c: "8%", w: ["4%", "12,5%"], e: "4 / 50 = 0,08, es decir, 8% al año." },
];
//@@ARQUIVO js/investidor/dados/ativos.js
/* js/investidor/dados/ativos.js
   Renda fixa e negócios (ativos), melhorias e liquidez do Investidor Idle. Só dados: sem estado do jogo. */

const INVESTIDOR_ATIVOS=[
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

const INVESTIDOR_MELHORIAS = (function () {
  const A = INVESTIDOR_ATIVOS;
  var U=[
   {id:"c1",k:"c",cost:100,x:2,n:"Curso online",d:"Trabalhar rende ×2",ic:"🎓"},
   {id:"c2",k:"c",cost:5000,x:2,n:"Pós-graduação",d:"Trabalhar rende ×2",ic:"📚"},
   {id:"c3",k:"c",cost:2e5,x:3,n:"Promoção",d:"Trabalhar rende ×3",ic:"🚀"}
  ];
  A.forEach(function(a,i){
   U.push({id:"a"+i+"a",k:i,need:5,cost:a.c*10,x:2,a:a.n,n:"{a} otimizado",d:"{a} rende ×2 (precisa de 5)",ic:a.ic});
   U.push({id:"a"+i+"b",k:i,need:25,cost:a.c*100,x:2,a:a.n,n:"{a} premium",d:"{a} rende ×2 (precisa de 25)",ic:a.ic});
  });
  return U;
})();

const INVESTIDOR_LIQUIDEZ=[0.98,0.95,0.9,0.8,0.8,0.6,0.5,0.45,0.4];
//@@ARQUIVO js/investidor/dados/mercado.js
/* js/investidor/dados/mercado.js
   Renda variável (ativos de risco), carteira (cores da diversificação) e imprevistos do Investidor Idle. */

const INVESTIDOR_MERCADO=[
 {n:'Ação estável',ic:'🏭',p0:100,dr:0.0004,vol:0.008,risk:'baixo',d:'empresa sólida, oscila pouco e cresce devagar.'},
 {n:'Ação de crescimento',ic:'🚀',p0:50,dr:0.0008,vol:0.025,risk:'médio',d:'pode render bem mais, mas cai com facilidade.'},
 {n:'Criptomoeda',ic:'🪙',p0:10,dr:0.0025,vol:0.07,risk:'alto',d:'pode dobrar ou perder metade em poucos minutos.'},
 {n:'Ouro',ic:'🥇',p0:80,dr:0.0003,vol:0.012,risk:'baixo a médio',h:0.5,d:'ativo de proteção: costuma subir quando o mercado cai.'},
 {n:'Dólar',ic:'💲',p0:5,dr:0.0003,vol:0.015,risk:'médio',h:1,d:'moeda forte: costuma subir em crises e protege a carteira.'},
 {n:'Startup',ic:'🦄',p0:5,dr:0.004,vol:0.1,risk:'muito alto',d:'pode multiplicar o dinheiro ou virar pó.'}
];

const INVESTIDOR_DIVERSIFICACAO=[{n:'Caixa',c:'#9aa5a0'},{n:'Reserva',c:'#3b82f6'},{n:'Renda fixa e negócios',c:'#22a55b'},{n:'Ação estável',c:'#f59e0b'},{n:'Ação de crescimento',c:'#a855f7'},{n:'Cripto',c:'#ef4444'},{n:'Ouro',c:'#eab308'},{n:'Dólar',c:'#14b8a6'},{n:'Startup',c:'#ec4899'}];

const INVESTIDOR_IMPREVISTOS=['🚗 O carro quebrou','🏥 Conta médica inesperada','🧊 A geladeira pifou','🔧 Reparo urgente em casa','📱 O celular quebrou'];
//@@ARQUIVO js/investidor/dados/quiz.js
/* js/investidor/dados/quiz.js
   Perguntas do quiz de investimentos (fáceis e, com d:2, difíceis) na mesma ordem do jogo original. */

const INVESTIDOR_PERGUNTAS=[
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
INVESTIDOR_PERGUNTAS.push({q:'Sobre qual valor incide o Imposto de Renda em uma venda de ações?',c:'Sobre o lucro, não sobre o valor total vendido',w:['Sobre todo o valor vendido','Só sobre o valor investido'],e:'Se você vende com prejuízo, não paga IR sobre a operação. O imposto só incide quando há lucro.'},{q:'Por que comprar e vender sem parar costuma ser ruim?',c:'Taxas e impostos corroem o lucro',w:['Porque a bolsa fecha mais cedo','Porque nunca dá lucro'],e:'Cada compra e venda paga corretagem, e vender em pouco tempo pode ter imposto maior. Os custos se acumulam.'});
INVESTIDOR_PERGUNTAS.push({q:'Por que muita gente compra ouro e dólar?',c:'Eles costumam subir quando o mercado cai, protegendo a carteira',w:['Porque nunca oscilam','Porque pagam dividendos todo mês'],e:'Ativos de proteção (hedge) tendem a andar no sentido contrário ao das ações em crises, e ajudam a diversificar.'});
INVESTIDOR_PERGUNTAS.push(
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
INVESTIDOR_PERGUNTAS.push(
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
//@@ARQUIVO js/investidor/dados/dicas.js
/* js/investidor/dados/dicas.js
   Dicas que aparecem na aba Investir. */

const INVESTIDOR_DICAS=['Juros compostos: quanto mais cedo você começa, mais o tempo trabalha por você.','Reserva de emergência evita vender investimentos na hora errada.','Diversificar evita que uma única queda pese demais.','Dinheiro parado perde valor com a inflação.','Prejuízo só vira perda real quando você vende, mas esperar não garante recuperação.','Quanto maior o retorno esperado, maior costuma ser o risco.','Ouro e dólar costumam subir quando o mercado cai.','Quando a Selic sobe, a renda fixa rende mais e as ações tendem a cair.','Comprar e vender toda hora gera taxas e impostos que corroem o lucro.','Liquidez é a facilidade de transformar um investimento em dinheiro.'];
//@@ARQUIVO js/investidor/interface/modelo.js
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
//@@ARQUIVO js/investidor/efeitos/calculo.js
// Investidor — efeitos de realismo (4.61.0): contas puras, sem tocar na tela (por isso são fáceis de testar).
// O desenho dos efeitos mora em particulas.js (elementos soltos), grafico.js (brilho do gráfico) e geral.js (liga tudo).

// ===== Ajustes =====

const INV_FX = {
  maxParticulas: 48, // teto de partículas vivas ao mesmo tempo (protege celulares fracos)
  moedasPorClique: 6, // moedas que saltam ao tocar em Trabalhar
  confetes: 28, // confete numa conquista ou aposentadoria
  variacaoMinima: 1e-9, // abaixo disso o preço é considerado igual (não pisca)
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas
};

// ===== Funções =====

// Direção da mudança de um valor: "up", "down" ou "" (igual ou inválido).
function invFxDirecao(antes, depois) {
  if (!Number.isFinite(antes) || !Number.isFinite(depois) || antes === 0) return "";

  const rel = (depois - antes) / Math.abs(antes);

  if (Math.abs(rel) < INV_FX.variacaoMinima) return "";

  return rel > 0 ? "up" : "down";
}

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o modo "reduzir movimento".
function invFxQuantidade(pedido, vivas, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? INV_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, INV_FX.maxParticulas - vivas));
}

// Moedas que saltam: sobem com leve abertura para os lados, giram e caem (valores para variáveis CSS).
function invFxMoedas(n, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const lado = (sorte() - 0.5) * 2; // -1..1

    lista.push({
      dx: Math.round(lado * (28 + sorte() * 34)), // px para o lado
      dy: -Math.round(46 + sorte() * 52), // px para cima (pico do salto)
      giro: Math.round((sorte() - 0.5) * 720), // graus
      atraso: Math.round(sorte() * 70), // ms
      tam: Math.round(9 + sorte() * 5), // px
    });
  }

  return lista;
}

// Confete: abre em leque para cima e cai com a gravidade (o CSS faz a queda).
function invFxConfete(n, sorte) {
  const cores = ["#3ddc84", "#e6c35c", "#4aa3ff", "#ff6b5b", "#c58bff"];
  const lista = [];

  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (sorte() - 0.5) * 2.2; // leque de ~126° para cima
    const forca = 90 + sorte() * 150;

    lista.push({
      dx: Math.round(Math.cos(ang) * forca),
      dy: Math.round(Math.sin(ang) * forca),
      giro: Math.round((sorte() - 0.5) * 900),
      atraso: Math.round(sorte() * 120),
      tam: Math.round(5 + sorte() * 4),
      cor: cores[Math.floor(sorte() * cores.length) % cores.length],
    });
  }

  return lista;
}

// Pontos do gráfico (log10) já em pixels. Devolve null se faltar dado; usado para achar a ponta da linha.
function invFxPontosGrafico(h, largura, altura, margem) {
  if (!h || h.length < 2 || !(largura > 0) || !(altura > 0)) return null;

  const ph = altura - 24;
  const pw = largura - margem * 2;
  const L = h.map((v) => Math.log10(v + 1));
  let mx = Math.max.apply(null, L);
  const mn = Math.min.apply(null, L);

  if (mx - mn < 0.3) mx = mn + 0.3;

  return L.map((v, i) => ({ x: margem + (pw * i) / (L.length - 1), y: 8 + ph * (1 - (v - mn) / (mx - mn)) }));
}

// Ruído para o grão de filme: lado*lado pixels cinza com alfa aleatório (devolve null se o canvas não puder).
function invFxRuido(lado, sorte) {
  const cv = document.createElement("canvas");

  cv.width = cv.height = lado;

  const c = cv.getContext && cv.getContext("2d");
  const img = c && c.createImageData ? c.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(sorte() * 255);

    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }

  c.putImageData(img, 0, 0);

  return cv.toDataURL ? cv.toDataURL("image/png") : null;
}
//@@ARQUIVO js/investidor/efeitos/particulas.js
// Investidor — efeitos de realismo: partículas feitas de elementos soltos dentro do Shadow DOM (moedas e confete).
// O movimento é todo em CSS (css/investidor/jogo.css, classes .fx-moeda e .fx-confete): o JS só cria e apaga.

// Elementos vivos agora (para respeitar o teto e poder limpar ao fechar).
const invFxVivas = [];

// Efeitos suaves? (opção "Efeitos visuais" ou pedido do aparelho; ver js/tela-inicial/efeitos-visuais.js)
function invFxReduzido() {
  return efeitosReduzido();
}

// Cria uma partícula na posição (x, y) da janela. dados vem de invFxMoedas/invFxConfete.
function invFxSoltar(classe, x, y, d, duracao) {
  const raiz = typeof inv_raiz !== "undefined" && inv_raiz && inv_raiz.querySelector ? inv_raiz.querySelector(".inv") : null;

  if (!raiz) return;

  const el = document.createElement("i");

  el.className = classe;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText =
    "left:" + x + "px;top:" + y + "px;width:" + d.tam + "px;height:" + (classe === "fx-confete" ? Math.round(d.tam * 1.6) : d.tam) + "px;" +
    "--dx:" + d.dx + "px;--dy:" + d.dy + "px;--giro:" + d.giro + "deg;animation-delay:" + d.atraso + "ms;" +
    (d.cor ? "background:" + d.cor + ";" : "");
  raiz.appendChild(el);
  invFxVivas.push(el);

  setTimeout(() => {
    el.remove();
    const i = invFxVivas.indexOf(el);

    if (i >= 0) invFxVivas.splice(i, 1);
  }, duracao + d.atraso + 60);
}

// Moedas saltando do ponto do toque.
function invFxSoltarMoedas(x, y, sorte) {
  const n = invFxQuantidade(INV_FX.moedasPorClique, invFxVivas.length, invFxReduzido());

  invFxMoedas(n, sorte).forEach((d) => invFxSoltar("fx-moeda", x, y, d, 800));
}

// Confete saindo de um ponto (conquista, aposentadoria).
function invFxSoltarConfete(x, y, sorte) {
  const n = invFxQuantidade(INV_FX.confetes, invFxVivas.length, invFxReduzido());

  invFxConfete(n, sorte).forEach((d) => invFxSoltar("fx-confete", x, y, d, 1500));
}

// Apaga tudo que está voando.
function invFxApagarParticulas() {
  while (invFxVivas.length) invFxVivas.pop().remove();
}
//@@ARQUIVO js/investidor/efeitos/grafico.js
// Investidor — efeitos de realismo: brilho do gráfico de patrimônio (degradê sob a linha, luz na linha e ponto na ponta).
// É chamado no fim de inv_drawChart (js/investidor/jogo/mercado.js), por cima do desenho original.

// Pinta o degradê, o halo e o ponto final. c = contexto 2D já escalado; pts = invFxPontosGrafico.
function invFxGraficoBrilho(c, pts, cor, altura) {
  if (!c || !pts || pts.length < 2 || typeof c.createLinearGradient !== "function") return;

  const fim = pts[pts.length - 1];
  const base = altura - 16;

  // degradê que some para baixo (dá volume à área sob a linha)
  const g = c.createLinearGradient(0, 8, 0, base);

  g.addColorStop(0, cor);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.save();
  c.globalAlpha = 0.2;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.lineTo(fim.x, base);
  c.lineTo(pts[0].x, base);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.restore();

  // halo de luz na linha
  c.save();
  c.globalAlpha = 0.45;
  c.shadowColor = cor;
  c.shadowBlur = 10;
  c.strokeStyle = cor;
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.stroke();
  c.restore();

  // ponto brilhante na ponta (o "agora")
  c.save();
  c.fillStyle = cor;
  c.shadowColor = cor;
  c.shadowBlur = 12;
  c.beginPath();
  c.arc(fim.x, fim.y, 3.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
//@@ARQUIVO js/investidor/efeitos/geral.js
// Investidor — efeitos de realismo (4.61.0): liga os efeitos ao jogo.
// Ganchos: inv_pop (clique), inv_updMkt (preços), inv_awardAch e aposentadoria (confete), inv_buy (compra),
// inv_drawChart (gráfico) e inv_fechar (limpeza). O resto (sombras, brilho do botão, grão) é CSS puro.

// Último sentido de cada papel, para só piscar quando o preço de fato mudou.
const invFxUltimoPreco = {};

// Reinicia uma animação CSS de classe no elemento (tira, força o recálculo e põe de volta).
function invFxPiscar(el, classe) {
  if (!el || !el.classList) return;

  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

// Clique em Trabalhar: moedas saltam e o dinheiro dá um pulso.
function invFxClique(e) {
  if (efeitosDesligados()) return;

  const x = (e && e.clientX) || innerWidth / 2;
  const y = (e && e.clientY) || innerHeight / 2;

  invFxSoltarMoedas(x, y, Math.random);

  if (!invFxReduzido()) invFxPiscar(inv_$("money"), "fx-pulso");
}

// Preço do papel i mudou: o rótulo pisca verde (subiu) ou vermelho (caiu).
function invFxPreco(i, preco) {
  if (efeitosDesligados()) return;

  const antes = invFxUltimoPreco[i];

  invFxUltimoPreco[i] = preco;

  const dir = invFxDirecao(antes, preco);

  if (!dir || invFxReduzido()) return;

  invFxPiscar(inv_$("mp" + i), dir === "up" ? "fx-sobe" : "fx-desce");
}

// Compra feita: anel de luz no botão do ativo.
function invFxCompra(i) {
  if (efeitosDesligados()) return;

  if (!invFxReduzido()) invFxPiscar(inv_$("as" + i), "fx-compra");
}

// Conquista ou aposentadoria: confete saindo do topo da tela.
function invFxComemorar() {
  if (efeitosDesligados()) return;

  invFxSoltarConfete(innerWidth / 2, Math.round(innerHeight * 0.3), Math.random);
}

// Gráfico: brilho por cima do desenho original (ver inv_drawChart).
function invFxGrafico(c, h, w, ht, cor) {
  if (efeitosDesligados()) return;

  invFxGraficoBrilho(c, invFxPontosGrafico(h, w, ht, 8), cor, ht);
}

// Ao fechar o jogo: apaga partículas e esquece os preços.
function invFxLimpar() {
  invFxApagarParticulas();

  for (const k in invFxUltimoPreco) delete invFxUltimoPreco[k];
}

// Gera o grão uma vez e entrega ao CSS pela variável --fx-grao (roda na construção do jogo).
function invFxPreparar() {
  try {
    const url = invFxRuido(96, Math.random);

    if (url) inv_host.style.setProperty("--fx-grao", 'url("' + url + '")');
  } catch (e) {
    /* sem grão: o resto dos efeitos continua */
  }
}

// Liga ou desliga a parte em CSS (grão, vinheta, brilho do botão, sombras) pela opção "Efeitos visuais".
function invFxAplicarNivel() {
  const raiz = typeof inv_raiz !== "undefined" && inv_raiz && inv_raiz.querySelector ? inv_raiz.querySelector(".inv") : null;

  if (raiz && raiz.classList) raiz.classList.toggle("fx-off", efeitosDesligados());
}
//@@ARQUIVO js/investidor/jogo/variaveis.js
// Investidor Idle — variáveis globais do jogo (todas com prefixo inv_).
// Os valores iniciais são atribuídos pelas funções inv_iniciar... de cada parte.

var inv_raiz,
    inv_estiloPronto,
    inv_A,
    inv_U,
    inv_M,
    inv_Q,
    inv_EM,
    inv_DV,
    inv_TP,
    inv_LQ,
    inv_T,
    inv_R,
    inv_KEY,
    inv_S,
    inv_ev,
    inv_qty,
    inv_bannerT,
    inv_pT,
    inv_iT,
    inv_prev,
    inv_qCur,
    inv_qOrd,
    inv_exAll,
    inv_exT,
    inv_dvT,
    inv_shT,
    inv_AC,
    inv_dvSc,
    inv_FEE,
    inv_AL,
    inv_AX,
    inv_DBH,
    inv_USR,
    inv_UID,
    inv_rkSent,
    inv_rkT,
    inv_RK,
    inv_sel,
    inv_selNext,
    inv_MS,
    inv_tpT,
    inv_VOLK,
    inv_armA,
    inv_armB,
    inv_qOrdH,
    inv_hT,
    inv_last,
    inv_saveT,
    inv_aberto,
    inv_timer,
    inv_iniciado,
    inv_carregado,
    inv_CD,
    inv_cdEnd,
    inv_armP,
    inv_armR,
    inv_marcados,
    inv_host;
//@@ARQUIVO js/investidor/jogo/base.js
// Investidor Idle — Base: raiz do shadow DOM, atalhos de dados, formatação e contas de renda/custo.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Código de localidade (pt-BR, en-US, es-ES) do idioma atual, usado em toLocaleString.
function inv_lc(){var i=investidorIdioma();return i==='en'?'en-US':i==='es'?'es-ES':'pt-BR'}

// Formata um número com d casas decimais (vírgula no pt/es, ponto no en).
function inv_dec(x,d){var t=x.toFixed(d);return investidorIdioma()==='en'?t:t.replace('.',',')}

// Traduz os textos de um objeto de ativo/mercado, devolvendo uma cópia.
function inv_tp(p){var o={};for(var k in p){o[k]=typeof p[k]==='string'?inv_T(p[k]):p[k]}return o}

// Nome traduzido de um upgrade.
function inv_un(u){return inv_T(u.n,u.a?{a:inv_T(u.a)}:null)}

// Descrição traduzida de um upgrade.
function inv_ud(u){return inv_T(u.d,u.a?{a:inv_T(u.a)}:null)}

// Texto traduzido da pergunta i do quiz (com as opções).
function inv_qT(i){var l=investidorIdioma(),b=inv_Q[i],t=INVESTIDOR_TEXTOS[l]&&INVESTIDOR_TEXTOS[l].quiz&&INVESTIDOR_TEXTOS[l].quiz[i];return t||b}

// Atalho: acha um elemento pelo id dentro do shadow DOM do jogo.
function inv_$(id){return inv_raiz.getElementById(id)}

// Formata dinheiro de forma curta (mil, mi, bi...).
function inv_fmt(n){
if(n<1000)return n<10&&n%1?n.toFixed(2):Math.floor(n).toString();
var s=["","K","M","B","T","Qa","Qi","Sx","Sp","Oc"],e=Math.min(Math.floor(Math.log10(n)/3),s.length-1);
return (n/Math.pow(10,e*3)).toFixed(2)+s[e];
}

// Dinheiro em reais, já formatado: R$ 1,2 mil.
function inv_brl(n){return "R$ "+inv_fmt(n)}

// Multiplicador de renda do ativo i vindo dos upgrades comprados.
function inv_amult(i){var m=1;inv_U.forEach(function(u){if(u.k===i&&inv_S.up[u.id])m*=u.x});return m}

// Multiplicador do clique vindo dos upgrades comprados.
function inv_cmult(){var m=1;inv_U.forEach(function(u){if(u.k==="c"&&inv_S.up[u.id])m*=u.x});return m}

// Multiplicador global: prestígio e evento de mercado ativo.
function inv_gmult(){return(1+0.1*inv_S.pp)*(Date.now()<inv_ev.until?inv_ev.m:1)}

// Renda total por segundo (todos os ativos, upgrades, prestígio, eventos).
function inv_ps(){var t=0;inv_A.forEach(function(a,i){t+=inv_S.own[i]*a.i*inv_amult(i)*(i<3&&Date.now()<inv_sel.until?inv_sel.m:1)});return t*inv_gmult()}

// Quanto rende um clique em Trabalhar.
function inv_clickVal(){return(1*inv_cmult()+inv_ps()*0.01)*(1+0.1*inv_S.pp)}

// Custo de comprar n unidades do ativo i (preço sobe 15% por unidade já possuída).
function inv_costN(i,n){var b=inv_A[i].c*Math.pow(inv_R,inv_S.own[i]);return b*(Math.pow(inv_R,n)-1)/(inv_R-1)}

// Maior quantidade (até 1000) do ativo i que o dinheiro atual paga.
function inv_maxN(i){var n=0;while(n<1000&&inv_costN(i,n+1)<=inv_S.m)n++;return n}

// Pontos de prestígio que o progresso total daria agora.
function inv_legado(){return Math.floor(Math.sqrt(inv_S.tot/1e6))}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarBase() {
  inv_raiz = inv_host.attachShadow({ mode: "open" });

  // O estilo é um arquivo à parte (css/investidor/jogo.css), carregado dentro do Shadow DOM;
  // a partida só começa depois dele (ou de 2,5 s, se algo falhar) para o gráfico ler as cores certas.
  const estilo = document.createElement("link");

  estilo.rel = "stylesheet";

  estilo.href = "css/investidor/jogo.css?v=" + (typeof VERSAO_DO_JOGO !== "undefined" ? VERSAO_DO_JOGO : "");

  inv_raiz.appendChild(estilo);

  inv_estiloPronto = new Promise((resolver) => {
    estilo.onload = resolver;
    estilo.onerror = resolver;
    setTimeout(resolver, 2500);
  });

  const corpo = document.createElement("div");

  corpo.innerHTML = INVESTIDOR_HTML;

  inv_raiz.appendChild(corpo.firstElementChild);

  // Dados (js/investidor/dados/): o jogo usa os mesmos nomes curtos do original
  inv_A = INVESTIDOR_ATIVOS;

  inv_U = INVESTIDOR_MELHORIAS;

  inv_M = INVESTIDOR_MERCADO;

  inv_Q = INVESTIDOR_PERGUNTAS.slice();

  inv_EM = INVESTIDOR_IMPREVISTOS;

  inv_DV = INVESTIDOR_DIVERSIFICACAO;

  inv_TP = INVESTIDOR_DICAS;

  inv_LQ = INVESTIDOR_LIQUIDEZ;

  inv_T = investidorT;

  inv_R = 1.15;

  inv_KEY = "jogo-investimentos-v1";

  inv_S = {m:0,tot:0,own:inv_A.map(function(){return 0}),up:{},pp:0,t:Date.now()};

  inv_ev = {m:1,until:0,next:Date.now()+45000};

  inv_qty = 1;
}
//@@ARQUIVO js/investidor/jogo/salvar-e-compras.js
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
//@@ARQUIVO js/investidor/jogo/mercado.js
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
//@@ARQUIVO js/investidor/jogo/quiz-e-reserva.js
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
//@@ARQUIVO js/investidor/jogo/eventos-e-conquistas.js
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
//@@ARQUIVO js/investidor/jogo/som-ranking-bonus.js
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
//@@ARQUIVO js/investidor/jogo/configuracao.js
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
//@@ARQUIVO js/investidor/jogo/idioma-e-ciclo.js
// Investidor Idle — Idioma e ciclo de vida (começar, abrir, fechar).
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Traduz os textos fixos do HTML para o idioma atual.
function inv_traduzirEstatico() {
  inv_marcados.forEach((m) => {
    if (m.no) {
      const ini = m.pt.match(/^\s*/)[0], fim = m.pt.match(/\s*$/)[0];

      m.no.nodeValue = ini + inv_T(m.pt.trim()) + fim;
    } else {
      m.el.setAttribute(m.atributo, inv_T(m.pt));
    }
  });
}

// Chamada quando o idioma muda: traduz e redesenha tudo.
function inv_mudouIdioma() {
  inv_traduzirEstatico();
  if (!inv_carregado) return;

  inv_tpT = 0;
  inv_refreshAll();
  inv_qTick();
}

// Primeira abertura: monta as telas, carrega o save e liga o tempo.
function inv_comecar() {
  inv_traduzirEstatico();
  inv_buildAssets(); inv_load(); inv_fixState(); inv_buildMkt(); inv_buildUps(); inv_update(); inv_drawChart(); inv_qRender(); inv_exRender(); inv_rsRender(); inv_dvRender(); inv_achRender(); inv_rkDraw(); inv_rkInit();
  inv_carregado = true;

  if (inv_aberto) {
    inv_last = Date.now();
    inv_timer = setInterval(inv_tick, 100);
  }
}

// Abre o Investidor e começa o laço de tempo.
function inv_abrir() {
  inv_aberto = true;
  inv_last = Date.now();

  if (!inv_iniciado) {
    inv_iniciado = true;
    inv_estiloPronto.then(inv_comecar);
    return;
  }

  if (!inv_carregado) return; // ainda carregando o estilo: comecar() liga o relógio

  inv_load(); inv_fixState(); inv_prev = null; inv_refreshAll();
  if (!inv_timer) inv_timer = setInterval(inv_tick, 100);
  inv_drawChart();
}

// Fecha o Investidor, salva e para o laço.
function inv_fechar() {
  inv_aberto = false;

  if (inv_timer) clearInterval(inv_timer);

  inv_timer = 0;
  invFxLimpar();
  inv_save();
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarIdioma() {
  // ----- Idioma -----
  // Os textos do HTML ficam marcados com o original em português e são trocados quando o idioma muda
  inv_marcados = [];

  (function marcar() {
    const andador = document.createTreeWalker(inv_raiz, 4); // 4 = NodeFilter.SHOW_TEXT
    let no;

    while ((no = andador.nextNode())) if (no.nodeValue.trim()) inv_marcados.push({ no, pt: no.nodeValue });

    inv_raiz.querySelectorAll("[aria-label],[placeholder]").forEach((el) => {
      ["aria-label", "placeholder"].forEach((atributo) => {
        if (el.hasAttribute(atributo)) inv_marcados.push({ el, atributo, pt: el.getAttribute(atributo) });
      });
    });
  })();

  if (typeof aoMudarIdioma === "function") aoMudarIdioma(inv_mudouIdioma);
}
//@@ARQUIVO js/investidor/jogo/abrir.js
/* js/investidor/jogo/abrir.js
   INVESTIDOR IDLE: jogo de investimentos "idle" (renda fixa, mercado, reserva de emergência, quiz, conquistas e aposentadoria).
   Veio de um HTML pronto e foi encaixado sem mudar a jogabilidade: roda dentro de um Shadow DOM (o CSS e os ids dele
   não vazam para os outros jogos e vice-versa), só liga o relógio enquanto a tela está aberta e usa a opção de som
   geral do projeto (js/audio/gerenciador.js). O progresso fica em localStorage ("jogo-investimentos-v1").
   A tela de escolha (js/tela-inicial/menu.js) chama abrirInvestidor(). Os textos do jogo são em português e traduzidos por js/investidor/idiomas/.
*/

// Ponto de entrada.
// investidorConstruir monta o jogo chamando cada parte na ordem original;
// abaixo ficam abrir/fechar/iniciar usados pelo hub.

// Constrói o Investidor dentro do elemento host e devolve { abrir, fechar }.
function investidorConstruir(host) {
  inv_host = host;
  inv_iniciarBase();
  inv_iniciarSalvarCompras();
  inv_iniciarMercado();
  inv_iniciarQuizReserva();
  inv_iniciarEventosConquistas();
  inv_iniciarSomRanking();
  inv_iniciarConfiguracao();
  inv_iniciarIdioma();
  invFxPreparar();
  return { abrir: inv_abrir, fechar: inv_fechar };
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
  invFxAplicarNivel();
}

function fecharInvestidor() {
  if (investidorJogo.api) investidorJogo.api.fechar();

  document.getElementById("investidorScreen")?.classList.add("hidden");
}

function iniciarInvestidor() {
  document.getElementById("investidorSairBtn")?.addEventListener("click", fecharInvestidor);
}
