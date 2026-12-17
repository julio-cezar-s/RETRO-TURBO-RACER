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
