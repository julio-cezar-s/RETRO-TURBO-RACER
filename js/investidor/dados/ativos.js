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
