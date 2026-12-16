"use strict";
// Arsenal: itens, drops, forja e salvamento (fica no navegador)
const RARIDADES=['Comum','Incomum','Rara','Épica','Lendária','Mítica'];
const COR_RAR=['#b8b2c8','#7fd66b','#4f9dff','#c77dff','#f2a65a','#ff5d8f'];
const ESPACOS={arma:'Arma',armadura:'Armadura',acessorio:'Acessório',habilidade:'Habilidade',companheiro:'Companheiro'};
const ODDS={comum:[45,35,17,3,0,0],andar:[0,40,40,17,3,0],lendario:[0,0,35,45,18,2],secreto:[0,0,0,60,35,5],final:[0,0,0,50,42,8]};
const OURO={comum:50,andar:120,lendario:300,secreto:350,final:600};
const ITENS={};
// [boss, raridade, id, nome, espaço, efeito, descrição]
[
['aranha',0,'seda','Fio de Seda','acessorio',{vida:8},'+8 de vida'],
['aranha',1,'teia','Botas de Teia','acessorio',{vel:.06,semLento:1},'+6% velocidade, imune a lentidão'],
['aranha',2,'adaga','Adaga Peçonhenta','arma',{dano:6,veneno:1},'+6 de dano, o corte envenena'],
['aranha',3,'aranhinha','Aranhinha','companheiro',{pet:.35,petCd:1.4,cor:'#c77dff'},'Pet que atira a cada 1,4 s'],
['cavaleiro',0,'brasaf','Brasa Fria','acessorio',{dano:2},'+2 de dano'],
['cavaleiro',1,'esporas','Esporas','acessorio',{esqCd:.15},'Esquiva recarrega 15% mais rápido'],
['cavaleiro',2,'chamas','Lâmina em Chamas','arma',{dano:8,el:'fogo'},'+8 de dano de fogo'],
['cavaleiro',3,'corcel','Corcel Sem Sombra','companheiro',{vel:.12,esqCd:.25,cor:'#444'},'Montaria: +12% velocidade, esquiva mais frequente'],
['mimico',0,'dente','Dente Dourado','acessorio',{ouro:.15},'+15% de ouro'],
['mimico',1,'bolsa','Bolsa Sem Fundo','acessorio',{pocoes:1},'+1 poção'],
['mimico',2,'ganancia','Anel do Ganancioso','acessorio',{ouro:.3,dano:3},'+30% de ouro, +3 de dano'],
['mimico',3,'reflexo','Reflexo','habilidade',{hab:'reflexo',cd:12},'Rebate os tiros por 2 s'],
['sineiro',1,'luvas','Luvas de Bronze','acessorio',{dano:4},'+4 de dano'],
['sineiro',2,'eco','Amuleto do Eco','acessorio',{arteCd:.12},'Arte recarrega 12% mais rápido'],
['sineiro',3,'martelo','Martelo do Sino','arma',{dano:11,alcance:6},'+11 de dano, corte mais longo'],
['sineiro',4,'badalada','Badalada','habilidade',{hab:'badalada',cd:11},'Onda que fere e interrompe'],
['ferreira',1,'avental','Avental Reforçado','armadura',{reducao:.10},'10% menos dano recebido'],
['ferreira',2,'geada','Lâmina de Geada','arma',{dano:9,el:'geada'},'+9 de dano de geada'],
['ferreira',3,'temperada','Armadura Temperada','armadura',{reducao:.18,vida:20},'18% menos dano, +20 de vida'],
['ferreira',4,'bigorna','Bigorna Viva','companheiro',{pet:.8,petCd:2.2,cor:'#7fb2e5'},'Pet de golpes pesados'],
['rei',1,'selo','Selo Partido','acessorio',{vida:18},'+18 de vida'],
['rei',2,'manto','Manto Roxo','armadura',{reducao:.12,vel:.05},'12% menos dano, +5% velocidade'],
['rei',3,'cetro','Cetro de Luz','arma',{dano:12,el:'luz'},'+12 de dano de luz'],
['rei',4,'coroa','Coroa Sem Nome','acessorio',{contra:{invocados:.5},dano:4},'+50% de dano em criaturas invocadas'],
['carrasco',2,'capuz','Capuz do Carrasco','acessorio',{dano:5,vida:10},'+5 de dano, +10 de vida'],
['carrasco',3,'lanterna','Lanterna de Almas','acessorio',{roubo:2},'Cada golpe recupera 2 de vida'],
['carrasco',4,'foice','Foice da Sentença','arma',{dano:13,alcance:18,contra:{execucao:.4}},'+40% de dano em bosses abaixo de 25%'],
['carrasco',5,'alma','Alma Cativa','companheiro',{pet:.55,petCd:1.1,roubo:1,cor:'#5fd0c0'},'Pet que atira e cura'],
['dragao',2,'escama','Escama Rubra','acessorio',{vida:25},'+25 de vida'],
['dragao',3,'brasas','Armadura de Brasas','armadura',{reducao:.22},'22% menos dano'],
['dragao',4,'presa','Presa do Dragão','arma',{dano:16,el:'fogo'},'+16 de dano de fogo'],
['dragao',5,'filhote','Filhote Desperto','companheiro',{pet:.9,petCd:1.5,cor:'#e5586e'},'Pet dragão'],
['devorador',2,'fragmento','Fragmento Divino','acessorio',{dano:7},'+7 de dano'],
['devorador',3,'abismo','Anel do Abismo','acessorio',{arteCd:.2},'Arte recarrega 20% mais rápido'],
['devorador',4,'devorar','Devorar','habilidade',{hab:'devorar',cd:12},'Fere o inimigo próximo e cura'],
['devorador',5,'coracao','Coração do Devorador','acessorio',{vida:45,roubo:1},'+45 de vida, golpes curam 1'],
['colecionador',3,'mascara','Máscara de Ofício','acessorio',{dano:6,vel:.05},'+6 de dano, +5% velocidade'],
['colecionador',4,'capa','Capa das Mil Faces','armadura',{reducao:.2,esqCd:.15},'20% menos dano, esquiva mais rápida'],
['colecionador',5,'cabeca','A Última Cabeça','arma',{dano:15,el:'ciclo'},'+15 de dano; a Arte troca o elemento'],
['relojoeiro',3,'ponteiro','Ponteiro Curto','arma',{dano:11,ritmo:.18},'+11 de dano, corte 18% mais rápido'],
['relojoeiro',4,'relogio','Relógio de Bolso','acessorio',{arteCd:.18,esqCd:.18},'Arte e esquiva 18% mais rápidas'],
['relojoeiro',5,'voltar','Voltar 3 s','habilidade',{hab:'voltar',cd:22},'Volta à posição e à vida de 3 s atrás'],
['caido',3,'insignia','Insígnia do Eco','acessorio',{dano:6,vida:15},'+6 de dano, +15 de vida'],
['caido',4,'lembrada','Armadura Lembrada','armadura',{reducao:.2,vida:30},'20% menos dano, +30 de vida'],
['caido',5,'ficou','Espada de Quem Ficou','arma',{dano:17,alcance:10},'+17 de dano'],
['rainha',3,'veu','Véu do Crepúsculo','armadura',{reducao:.2,vel:.08},'20% menos dano, +8% velocidade'],
['rainha',4,'vesper','Lâmina Vésper','arma',{dano:18,el:'luz',alcance:8},'+18 de dano de luz'],
['rainha',5,'fimdia','Coroa do Fim do Dia','acessorio',{dano:8,vida:25,arteCd:.1},'+8 de dano, +25 de vida, Arte mais rápida']
].forEach(([boss,rar,id,nome,esp,ef,desc])=>ITENS[id]={boss,rar,id,nome,esp,ef,desc});

const VAZIO=()=>({itens:{},equip:{arma:null,secundaria:null,capacete:null,peitoral:null,calcas:null,luvas:null,botas:null,anel1:null,anel2:null,amuleto:null,habilidade:null,companheiro:null},ouro:0,mats:{},vitorias:{},azar:{},desafios:{},quedas:{},venceu:false});
let arsenal=VAZIO();
try{const s=JSON.parse(localStorage.getItem('vesper-arsenal-v1'));if(s)arsenal={...VAZIO(),...s,equip:{...VAZIO().equip,...s.equip}}}catch(e){}
function gravar(){try{localStorage.setItem('vesper-arsenal-v1',JSON.stringify(arsenal))}catch(e){}}

const equipados=()=>Object.values(arsenal.equip).filter(id=>id&&ITENS[id]&&serve(ITENS[id])).map(id=>ITENS[id]);
function aplicarEquip(h){
  Object.assign(h,{reducao:0,ouroExtra:0,el:null,veneno:0,ritmo:0,esqMult:1,contra:{},pet:null,hab:null,semLento:0,cdHab:0,lento:0,reflete:0,crit:0,contraAtaque:0,incendeia:0});
  let arte=0,esq=0;
  for(const it of equipados()){
    const e=it.ef,f=1+.12*(arsenal.itens[it.id]||0); // +12% por nível de forja
    if(e.dano)h.dano+=e.dano*f;if(e.vida){h.max+=Math.round(e.vida*f)}
    if(e.vel)h.vel*=1+e.vel*f;if(e.alcance)h.alcance+=e.alcance;
    if(e.reducao)h.reducao+=e.reducao*f;if(e.roubo)h.roubo+=e.roubo;if(e.pocoes)h.pocoes+=e.pocoes;
    if(e.ouro)h.ouroExtra+=e.ouro*f;if(e.el)h.el=e.el;if(e.veneno)h.veneno=f;if(e.ritmo)h.ritmo+=e.ritmo;if(e.crit)h.crit+=e.crit*f;
    if(e.semLento)h.semLento=1;if(e.arteCd)arte+=e.arteCd;if(e.esqCd)esq+=e.esqCd;
    if(e.contra)for(const k in e.contra)h.contra[k]=(h.contra[k]||0)+e.contra[k];
    if(e.pet)h.pet={dano:e.pet*f,cd:e.petCd,t:1,cor:e.cor};
    if(e.hab)h.hab={id:e.hab,cd:e.cd/f};
    if(it.id==='corcel')h.montaria=1;
    if(it.esp==='arma'){h.besta=/Besta/.test(it.nome)?1:0;h.movArma=it.mov||null}
  }
  if(typeof bonusConjuntos==='function')bonusConjuntos(h);
  h.ritmo=Math.min(.35,h.ritmo);h.crit=Math.min(.5,h.crit);
  h.reducao=Math.min(.4,h.reducao);h.arteCd*=1-Math.min(.35,arte);h.esqMult=1-Math.min(.35,esq);
  if(h.el==='ciclo')h.el='fogo',h.ciclo=true;
  h.hp=h.max;return h;
}

function sortearRaridade(cat,id,dobro,minimo){
  const o=[...ODDS[cat]];let topo=5;while(!o[topo])topo--;
  let extra=(arsenal.azar[id]||0)*5+(dobro?o[topo]:0);
  for(let i=0;i<topo&&extra>0;i++){const t=Math.min(o[i],extra);o[i]-=t;o[topo]+=t;extra-=t}
  if(minimo!==undefined)for(let i=0;i<minimo;i++)o[i]=0;
  if(o.every(v=>!v))o[topo]=1;
  let n=Math.random()*o.reduce((a,b)=>a+b,0),r=0;while(n>=o[r])n-=o[r++];
  arsenal.azar[id]=r===topo?0:(arsenal.azar[id]||0)+1;
  return r;
}
function sortearItem(def,dobro,minimo){
  const r=sortearRaridade(def.cat,def.id,dobro,minimo);
  const it=Object.values(ITENS).find(i=>i.boss===def.id&&i.rar===r);
  if(it.id in arsenal.itens){arsenal.mats[def.id]=(arsenal.mats[def.id]||0)+1;const o=20*(r+1);arsenal.ouro+=o;return{it,repetido:o}}
  arsenal.itens[it.id]=0;return{it};
}
function premiar(def,{eco,feitos,ouroExtra}){
  const primeira=!arsenal.vitorias[def.id];
  arsenal.vitorias[def.id]=(arsenal.vitorias[def.id]||0)+1;
  const drops=[sortearItem(def,eco,primeira?Math.min(2,ODDS[def.cat].reduce((m,v,i)=>v?i:m,0)):undefined)];
  const novos=feitos.filter(f=>!(arsenal.desafios[def.id]||[]).includes(f));
  if(novos.length){arsenal.desafios[def.id]=[...(arsenal.desafios[def.id]||[]),...novos];for(let i=0;i<novos.length;i++)drops.push(sortearItem(def,eco))}
  const ouro=Math.round(OURO[def.cat]*(1+ouroExtra)*(eco?1.5:1));
  arsenal.ouro+=ouro;arsenal.mats[def.id]=(arsenal.mats[def.id]||0)+1;gravar();
  return{drops,ouro,novos,titulo:primeira?def.titulo:null};
}
function equipar(id,onde){
  const it=ITENS[id],q=arsenal.equip;
  if(!it||(it.cls&&it.cls!==arsenal.classe))return;
  if(it.esp==='anel'){
    if(q.anel1===id||q.anel2===id)return;
    if(onde)q[onde]=id;else if(!q.anel1)q.anel1=id;else if(!q.anel2)q.anel2=id;else{q.anel1=q.anel2;q.anel2=id}
  }else q[it.esp]=id;
  gravar();
}
function desequipar(id){for(const k in arsenal.equip)if(arsenal.equip[k]===id)arsenal.equip[k]=null;gravar()}
const custoForja=id=>{const n=arsenal.itens[id]+1;return{ouro:100*n,mat:n}};
function forjar(id){
  const n=arsenal.itens[id],c=custoForja(id),b=ITENS[id].boss;
  if(n>=3||arsenal.ouro<c.ouro||(arsenal.mats[b]||0)<c.mat)return;
  arsenal.ouro-=c.ouro;arsenal.mats[b]-=c.mat;arsenal.itens[id]=n+1;gravar();
}
