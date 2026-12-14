"use strict";
// Ícones em pixel (16x16) desenhados no próprio navegador, um por item.
const Icones=(()=>{
  const cache={};
  const EL={fogo:'#ff8a3d',geada:'#8fd3ff',luz:'#ffe27a',ciclo:'#c77dff'};
  function forma(it){
    const {esp,nome}=it;
    if(esp==='arma')return /Martelo/.test(nome)?'martelo':/Foice|Ponteiro/.test(nome)?'foice':/Cetro|Cabeça/.test(nome)?'cetro':/Adaga/.test(nome)?'adaga':'espada';
    if(esp==='peitoral')return /Manto|Capa|Véu/.test(nome)?'manto':'peitoral';
    if(esp==='capacete')return /Coroa/.test(nome)?'coroa':'elmo';
    if(esp==='calcas')return 'calca';
    if(esp==='luvas')return 'luva';
    if(esp==='botas')return 'bota';
    if(esp==='anel')return 'anel';
    if(esp==='amuleto')return 'amuleto';
    if(esp==='secundaria')return /Escudo|Broquel|Égide/.test(nome)?'escudo':/Aljava/.test(nome)?'aljava':/Grimório|Tomo|Códice/.test(nome)?'livro':'orbe';
    return esp==='habilidade'?'orbe':'pata';
  }
  // cada forma é uma lista de retângulos [x,y,l,a,cor]; A = cor principal, B = detalhe, C = cabo, D = brilho
  const FORMAS={
    espada:[[12,1,3,3,'A'],[10,3,3,3,'A'],[8,5,3,3,'A'],[6,7,3,3,'A'],[13,1,1,1,'D'],[11,3,1,1,'D'],[9,5,1,1,'D'],[3,8,2,2,'B'],[5,10,2,2,'B'],[7,12,2,2,'B'],[3,11,3,3,'C'],[1,13,2,2,'B']],
    adaga:[[10,3,3,3,'A'],[8,5,3,3,'A'],[11,3,1,1,'D'],[6,7,2,2,'B'],[8,9,2,2,'B'],[5,9,3,3,'C'],[3,11,3,3,'B']],
    martelo:[[7,2,7,6,'A'],[8,1,5,1,'A'],[8,3,2,2,'D'],[14,3,1,4,'B'],[6,7,2,2,'C'],[4,9,2,2,'C'],[2,11,2,3,'C'],[1,13,2,2,'B']],
    foice:[[4,1,8,2,'A'],[2,2,3,2,'A'],[1,4,2,2,'A'],[11,2,3,3,'B'],[5,1,3,1,'D'],[11,5,2,3,'C'],[9,8,2,3,'C'],[7,11,2,3,'C'],[6,13,2,2,'B']],
    cetro:[[9,1,5,5,'A'],[10,0,3,1,'A'],[10,2,2,2,'D'],[9,6,5,1,'B'],[9,7,2,2,'C'],[7,9,2,2,'C'],[5,11,2,2,'C'],[3,13,2,2,'B']],
    peitoral:[[2,2,4,3,'B'],[10,2,4,3,'B'],[5,3,6,2,'A'],[3,5,10,6,'A'],[4,11,8,3,'A'],[7,5,2,8,'B'],[4,6,2,2,'D']],
    manto:[[5,1,6,3,'B'],[4,4,8,3,'A'],[3,7,10,4,'A'],[2,11,12,3,'A'],[7,4,2,10,'C'],[4,5,1,3,'D'],[2,14,3,1,'B'],[7,14,2,1,'B'],[11,14,3,1,'B']],
    bota:[[5,2,5,7,'A'],[5,9,8,3,'A'],[4,12,10,2,'C'],[5,4,5,1,'B'],[6,5,1,3,'D'],[11,9,2,1,'B']],
    anel:[[5,6,6,2,'B'],[3,8,2,4,'B'],[11,8,2,4,'B'],[5,12,6,2,'B'],[6,2,4,4,'A'],[7,1,2,1,'A'],[7,3,1,1,'D']],
    coroa:[[2,5,2,7,'A'],[7,3,2,9,'A'],[12,5,2,7,'A'],[4,8,3,4,'A'],[9,8,3,4,'A'],[2,11,12,3,'B'],[7,12,2,1,'D'],[2,3,2,2,'D'],[7,1,2,2,'D'],[12,3,2,2,'D']],
    luva:[[4,4,2,6,'A'],[6,2,2,8,'A'],[8,2,2,8,'A'],[10,3,2,7,'A'],[2,8,2,3,'A'],[4,9,8,4,'A'],[4,13,8,2,'B'],[6,4,1,3,'D']],
    amuleto:[[3,1,2,3,'B'],[11,1,2,3,'B'],[5,4,2,2,'B'],[9,4,2,2,'B'],[6,6,4,2,'B'],[4,8,8,5,'A'],[6,13,4,2,'A'],[6,9,2,2,'D']],
    orbe:[[5,2,6,1,'A'],[3,3,10,2,'A'],[2,5,12,6,'A'],[3,11,10,2,'A'],[5,13,6,1,'A'],[4,4,3,3,'D'],[9,8,3,3,'B'],[7,6,2,2,'B']],
    elmo:[[4,2,8,3,'A'],[2,4,12,5,'A'],[2,9,3,4,'A'],[11,9,3,4,'A'],[5,8,6,1,'B'],[7,1,2,4,'B'],[4,5,2,2,'D']],
    calca:[[3,2,10,3,'B'],[3,5,4,9,'A'],[9,5,4,9,'A'],[7,5,2,3,'A'],[4,6,1,4,'D'],[3,13,4,1,'C'],[9,13,4,1,'C']],
    escudo:[[2,2,12,6,'A'],[3,8,10,3,'A'],[5,11,6,2,'A'],[7,13,2,2,'A'],[7,3,2,9,'B'],[4,5,8,2,'B'],[3,3,2,2,'D']],
    aljava:[[5,5,6,10,'C'],[5,7,6,1,'B'],[5,12,6,1,'B'],[6,1,1,4,'B'],[9,1,1,4,'B'],[5,0,3,2,'A'],[8,0,3,2,'A']],
    livro:[[3,1,10,13,'A'],[3,1,2,13,'C'],[5,13,8,2,'D'],[7,5,4,4,'B'],[8,6,2,2,'D']],
    pata:[[3,3,3,4,'A'],[7,1,3,4,'A'],[11,3,3,4,'A'],[5,8,7,3,'A'],[4,11,9,3,'A'],[8,2,1,1,'D'],[6,10,4,3,'B']]
  };
  function desenhar(it){
    if(cache[it.id])return cache[it.id];
    const c=document.createElement('canvas');c.width=c.height=18;const x=c.getContext('2d');
    const rar=COR_RAR[it.rar]||'#b8b2c8';
    const cores={A:EL[it.ef?.el]||it.ef?.cor&&it.ef.cor!=='#444'&&it.ef.cor||rar,B:it.rar>=3?'#ffd166':'#8d8598',C:'#7a5230',D:'#ffffff'};
    const l=FORMAS[forma(it)];
    x.fillStyle='#0e0b1f';for(const [a,b,w,h] of l)x.fillRect(a,b,w+2,h+2);           // contorno
    for(const [a,b,w,h,k] of l){x.fillStyle=cores[k];x.fillRect(a+1,b+1,w,h)}
    return cache[it.id]=c.toDataURL();
  }
  return{html:(it,tam=40)=>`<img class="icone" alt="" width="${tam}" height="${tam}" src="${desenhar(it)}">`,forma};
})();
