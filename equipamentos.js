"use strict";
// Dez espaços de equipamento, peças novas, conjuntos e conversão do salvamento antigo.
// Os itens antigos continuam os mesmos; só passam a ter um espaço próprio.
const ESPACOS_CORPO=['arma','secundaria','capacete','peitoral','calcas','luvas','botas','anel1','anel2','amuleto'];
const NOME_ESPACO={arma:'Arma',secundaria:'Secundária',capacete:'Capacete',peitoral:'Peitoral',calcas:'Calças',luvas:'Luvas',botas:'Botas',anel1:'Anel 1',anel2:'Anel 2',amuleto:'Amuleto',habilidade:'Habilidade',companheiro:'Companheiro'};
Object.assign(ESPACOS,{secundaria:'Secundária',capacete:'Capacete',peitoral:'Peitoral',calcas:'Calças',luvas:'Luvas',botas:'Botas',anel:'Anel',amuleto:'Amuleto'});

// ---------- itens antigos: cada um para o seu espaço ----------
for(const it of Object.values(ITENS)){
  if(it.esp==='armadura')it.esp='peitoral';
  else if(it.esp==='acessorio')it.esp=
    /Botas|Esporas/.test(it.nome)?'botas':/Luvas/.test(it.nome)?'luvas':/Máscara|Capuz|Coroa/.test(it.nome)?'capacete':/Anel|Selo|Dente|Aro/.test(it.nome)?'anel':'amuleto';
}

// ---------- peças novas ----------
const CONJUNTOS={
  vigia:{nome:'Vigia',cls:'espadachim',cor:'#aab2c2',detalhe:'#c9452f',b2:['+8% de defesa',h=>h.reducao+=.08],b4:['ao sofrer dano, devolve um golpe ao redor',h=>h.contraAtaque=1]},
  brasa:{nome:'Brasa',cls:'mago',cor:'#a8382a',detalhe:'#ffb04d',b2:['+10% de dano',h=>h.dano*=1.1],b4:['o ataque básico incendeia',h=>h.incendeia=1]},
  caca:{nome:'Caçada',cls:'arqueiro',cor:'#3f6a45',detalhe:'#d9a860',b2:['+8% de movimento',h=>h.vel*=1.08],b4:['+12% de crítico',h=>h.crit+=.12]},
  ossario:{nome:'Ossário',cls:'necromante',cor:'#4a3a5a',detalhe:'#e8e2d0',b2:['+25 de vida',h=>h.max+=25],b4:['cada golpe recupera 2 de vida',h=>h.roubo+=2]}
};
const EFEITO_TXT={dano:v=>`+${v} de dano`,vida:v=>`+${v} de vida`,reducao:v=>`+${Math.round(v*100)}% de defesa`,vel:v=>`+${Math.round(v*100)}% de movimento`,crit:v=>`+${Math.round(v*100)}% de crítico`,ritmo:v=>`+${Math.round(v*100)}% de velocidade de ataque`,arteCd:v=>`Arte ${Math.round(v*100)}% mais rápida`,roubo:v=>`cada golpe cura ${v}`,alcance:v=>`+${v} de alcance`,el:v=>`dano de ${v}`};
function peca(rar,id,nome,esp,ef,extra={}){
  const desc=Object.entries(ef).map(([k,v])=>EFEITO_TXT[k](v)).join(', ');
  ITENS[id]={id,nome,esp,ef,rar,desc,boss:rar<2?'fibra':rar<4?'minerio':'eter',...extra};
}
// armas e secundárias, exclusivas de cada classe
[
  ['espadachim',[['Espada Longa',0,{dano:3}],['Machado de Guerra',2,{dano:9,crit:.05},'machado'],['Montante do Vigia',3,{dano:12,alcance:8},'montante']],
    [['Broquel',0,{reducao:.03}],['Escudo de Torre',2,{reducao:.09,vida:10}],['Égide',3,{reducao:.12,vida:20}]]],
  ['mago',[['Cajado de Carvalho',0,{dano:3}],['Cajado de Rubi',2,{dano:9,el:'fogo'}],['Cajado Solar',3,{dano:12,arteCd:.08}]],
    [['Grimório Gasto',0,{arteCd:.04}],['Tomo de Cinzas',2,{dano:4,arteCd:.08}],['Códice Rubro',3,{dano:6,arteCd:.12}]]],
  ['arqueiro',[['Arco Curto',0,{dano:3}],['Arco Composto',2,{dano:8,ritmo:.08}],['Besta Pesada',3,{dano:13}]],
    [['Aljava de Couro',0,{crit:.03}],['Aljava Reforçada',2,{crit:.07}],['Aljava do Falcão',3,{crit:.1,ritmo:.06}]]],
  ['necromante',[['Cajado de Osso',0,{dano:3}],['Cajado Sepulcral',2,{dano:8,roubo:1}],['Foice Ritual',3,{dano:12,roubo:1},'foice']],
    [['Crânio Rachado',0,{vida:8}],['Orbe Sombrio',2,{dano:4,vida:14}],['Lanterna Fúnebre',3,{dano:6,vida:20}]]],
  ['paladino',[['Martelo de Treino',0,{dano:3},'martelo'],['Martelo da Aurora',2,{dano:9,vida:12},'martelo'],['Martelo do Juramento',3,{dano:12,reducao:.04},'martelo']],
    [['Broquel do Noviço',0,{reducao:.03}],['Escudo da Ordem',2,{reducao:.09,vida:12}],['Égide Solar',3,{reducao:.12,vida:22}]]],
  ['berserker',[['Machado Lascado',0,{dano:3},'machado'],['Machado do Clã',2,{dano:10,crit:.04},'machado'],['Rachador de Crânios',3,{dano:14,roubo:1},'machado']],
    [['Machadinha Gêmea',0,{ritmo:.04}],['Machadinha do Clã',2,{dano:5,ritmo:.06}],['Machadinha Rubra',3,{dano:7,ritmo:.1}]]],
  ['assassino',[['Adaga Cega',0,{dano:2},'adaga'],['Adaga Serrilhada',2,{dano:7,crit:.08},'adaga'],['Adaga do Silêncio',3,{dano:10,crit:.12},'adaga']],
    [['Adaga Curta',0,{crit:.03}],['Adaga Gêmea',2,{crit:.07,ritmo:.04}],['Adaga Sem Lua',3,{crit:.1,ritmo:.08}]]],
  ['monge',[['Faixas de Linho',0,{dano:2},'faixas'],['Faixas de Couro Cru',2,{dano:7,ritmo:.08},'faixas'],['Faixas do Mestre',3,{dano:10,ritmo:.1,crit:.05},'faixas']],
    [['Contas de Madeira',0,{vida:8}],['Contas de Jade',2,{vida:16,arteCd:.06}],['Contas do Vazio',3,{vida:20,arteCd:.12}]]],
  ['arcano',[['Lâmina de Aprendiz',0,{dano:3}],['Lâmina Rúnica',2,{dano:9,arteCd:.07}],['Lâmina do Eclipse',3,{dano:12,arteCd:.1,alcance:6}]],
    [['Broquel Gravado',0,{reducao:.03}],['Broquel Rúnico',2,{reducao:.07,arteCd:.06}],['Broquel Estelar',3,{reducao:.1,dano:5}]]],
  ['bruxo',[['Foice Gasta',0,{dano:3},'foice'],['Foice do Pacto',2,{dano:9,roubo:1},'foice'],['Foice do Abismo',3,{dano:13,roubo:1},'foice']],
    [['Orbe Trincado',0,{vida:10}],['Orbe de Sangue',2,{vida:18,dano:4}],['Orbe do Vazio',3,{vida:26,dano:6}]]],
  ['druida',[['Cajado de Galho',0,{dano:3}],['Cajado Vivo',2,{dano:8,vida:14}],['Cajado da Galhada',3,{dano:12,vida:18}]],
    [['Semente Seca',0,{vida:8}],['Semente Desperta',2,{vida:16,arteCd:.06}],['Coração da Mata',3,{vida:24,reducao:.05}]]],
  ['invocador',[['Cetro de Cobre',0,{dano:3},'cetro'],['Cetro do Vínculo',2,{dano:8,arteCd:.08},'cetro'],['Cetro da Hoste',3,{dano:12,arteCd:.12},'cetro']],
    [['Diadema Simples',0,{arteCd:.04}],['Diadema de Prata',2,{arteCd:.08,vida:12}],['Diadema Estrelado',3,{arteCd:.12,vida:18}]]]
].forEach(([cls,armas,outras])=>{
  armas.forEach(([nome,rar,ef,forma],i)=>peca(rar,`arma_${cls}_${i}`,nome,'arma',ef,{cls,forma}));
  outras.forEach(([nome,rar,ef],i)=>peca(rar,`sec_${cls}_${i}`,nome,'secundaria',ef,{cls}));
});
// peças comuns, que qualquer classe usa
[['capacete',[['Gorro de Couro',0,{vida:6}],['Elmo de Ferro',1,{vida:10,reducao:.02}]]],
 ['peitoral',[['Gibão do Viajante',0,{reducao:.03}],['Cota Simples',1,{reducao:.05,vida:6}]]],
 ['calcas',[['Calças de Couro',0,{vida:6}],['Grevas de Ferro',1,{reducao:.03,vida:6}]]],
 ['luvas',[['Luvas de Couro',0,{dano:2}],['Manoplas',1,{dano:3}]]],
 ['botas',[['Botas de Viagem',0,{vel:.03}],['Botas Ferradas',1,{vel:.04,reducao:.02}]]],
 ['anel',[['Anel de Cobre',0,{dano:2}],['Anel de Prata',1,{crit:.03}],['Anel de Safira',2,{arteCd:.07}],['Anel de Rubi',3,{dano:5,crit:.05}]]],
 ['amuleto',[['Amuleto de Osso',0,{vida:8}],['Medalhão Gravado',1,{vida:14}],['Olho de Âmbar',2,{crit:.05,vida:10}],['Coração de Cristal',3,{vida:25,roubo:1}]]]
].forEach(([esp,l])=>l.forEach(([nome,rar,ef],i)=>peca(rar,`${esp}_${i}`,nome,esp,ef,{ferro:/Ferro|Ferrad|Cota|Manopla/.test(nome)})));
// conjuntos: capacete, peitoral, calças e luvas
for(const [k,c] of Object.entries(CONJUNTOS)){
  [['capacete','Elmo',2,{vida:12,reducao:.03}],['peitoral','Peitoral',3,{vida:18,reducao:.07}],['calcas','Calças',3,{vida:14,reducao:.04}],['luvas','Luvas',2,{dano:4}]]
    .forEach(([esp,n,rar,ef])=>peca(rar,`set_${k}_${esp}`,`${k==='brasa'||k==='ossario'?{capacete:'Capuz',peitoral:'Manto',calcas:'Saiote',luvas:'Luvas'}[esp]:n} ${k==='caca'?'da Caçada':k==='vigia'?'do Vigia':k==='brasa'?'de Brasa':'do Ossário'}`,esp,ef,{cls:c.cls,conjunto:k}));
}

// ---------- regras ----------
// as classes novas usam o conjunto da classe de estilo mais próximo
const ARQUETIPO={paladino:'espadachim',berserker:'espadachim',assassino:'arqueiro',monge:'arqueiro',arcano:'mago',druida:'mago',bruxo:'necromante',invocador:'necromante'};
const serve=(it,cls=arsenal.classe)=>!it.cls||it.cls===cls||(!!it.conjunto&&ARQUETIPO[cls]===it.cls);
function contarConjuntos(equip,cls){
  const n={};for(const id of Object.values(equip)){const it=ITENS[id];if(it?.conjunto&&serve(it,cls))n[it.conjunto]=(n[it.conjunto]||0)+1}return n;
}
function bonusConjuntos(h){
  for(const [k,q] of Object.entries(contarConjuntos(arsenal.equip,arsenal.classe))){const c=CONJUNTOS[k];if(q>=2)c.b2[1](h);if(q>=4)c.b4[1](h)}
}

// ---------- salvamento antigo (6 espaços) -> 10 espaços ----------
(function converter(){
  const q=arsenal.equip;if(!('armadura' in q)&&!('ac1' in q)&&!('ac2' in q))return;
  const antigos=[q.armadura,q.ac1,q.ac2].filter(id=>ITENS[id]);
  if(antigos.length){try{if(!localStorage.getItem('vesper-arsenal-v1-antes10'))localStorage.setItem('vesper-arsenal-v1-antes10',localStorage.getItem('vesper-arsenal-v1'))}catch(e){}}
  delete q.armadura;delete q.ac1;delete q.ac2;
  // dois itens antigos do mesmo espaço: um fica equipado, o outro vai para a mochila
  for(const id of antigos){const e=ITENS[id].esp,alvo=e==='anel'?(q.anel1?'anel2':'anel1'):e;if(!q[alvo])q[alvo]=id}
  gravar();
})();
