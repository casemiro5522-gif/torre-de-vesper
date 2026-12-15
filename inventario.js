"use strict";
// Inventário: 10 espaços, personagem em 3D, mochila e comparação.
const Inventario=(()=>{
  let filtro=null,sel=null,ang=-.45,volta=null;
  const ATRIB=[['max','Vida',v=>Math.round(v)],['dano','Dano',v=>Math.round(v*10)/10],['reducao','Defesa',v=>Math.round(v*100)+'%'],['crit','Crítico',v=>Math.round(v*100)+'%'],
    ['ritmo','Vel. de ataque',v=>'+'+Math.round(v*100)+'%'],['vel','Movimento',v=>Math.round(v)],['arte','Recarga da Arte',v=>v.toFixed(1)+' s'],['roubo','Vida por golpe',v=>v],['alcance','Alcance',v=>Math.round(v)]];
  function atributos(){const h=EXP.construir();return{max:h.max,dano:h.dano,reducao:h.reducao,crit:h.crit,ritmo:h.ritmo,vel:h.vel,arte:h.arteCd,roubo:h.roubo,alcance:h.alcance,extra:[h.contraAtaque?'contra-ataque':'',h.incendeia?'ataque incendeia':''].filter(Boolean)}}
  // no meio de uma partida, mostra o herói de verdade (níveis e melhorias da partida incluídos)
  const naPartida=()=>(corrida.exp||corrida.expedicao)&&estado!=='menu'&&estado!=='fim'&&typeof p!=='undefined'&&p&&p.max>0;
  function atual(){
    if(!naPartida())return atributos();
    const extra=[p.contraAtaque?'contra-ataque':'',p.incendeia?'ataque incendeia':''].filter(Boolean);
    return{max:p.max,dano:p.dano,reducao:p.reducao||0,crit:p.crit||0,ritmo:p.ritmo||0,vel:p.vel,arte:p.arteCd||0,roubo:p.roubo||0,alcance:p.alcance,extra};
  }
  // o que muda se esta peça entrar (ou sair, se já estiver em uso)
  function diferenca(id,onde){
    const antes=atual(),a=atributos(),guardado=arsenal.equip,usando=Object.values(arsenal.equip).includes(id),g_=gravar;
    gravar=()=>{};arsenal.equip={...guardado}; // testa numa cópia
    try{usando?desequipar(id):equipar(id,onde);const b=atributos(),depois={extra:b.extra};
      // mesma conta de EXP.mudarEquip: soma a diferença, e movimento e recarga mudam em proporção
      for(const [k] of ATRIB)depois[k]=(k==='vel'||k==='arte')?(a[k]?antes[k]*b[k]/a[k]:antes[k]):antes[k]+(b[k]||0)-(a[k]||0);
      return ATRIB.map(([k,n,f])=>{const d=depois[k]-antes[k];if(Math.abs(d)<.005)return'';const bom=k==='arte'?d<0:d>0;return `<span class="${bom?'sobe':'desce'}">${n}: ${f(antes[k])} → ${f(depois[k])}</span>`}).filter(Boolean)
        .concat(depois.extra.filter(x=>!antes.extra.includes(x)).map(x=>`<span class="sobe">Ganha: ${x}</span>`),antes.extra.filter(x=>!depois.extra.includes(x)).map(x=>`<span class="desce">Perde: ${x}</span>`));
    }finally{arsenal.equip=guardado;gravar=g_}
  }
  const comparacao=id=>{const d=diferenca(id);return `<small class="cmp">${d.length?d.join('<br>'):'Não muda os números'}</small>`};

  const tem=id=>ITENS[id]&&id in arsenal.itens;
  const cabe=(it,vaga)=>!vaga||(vaga.startsWith('anel')?it.esp==='anel':it.esp===vaga);
  let cat='tudo';
  const naCategoria=it=>{const c=Telas.CATEGORIAS.find(x=>x[0]===cat);return !c||!c[2]||c[2].includes(it.esp)};
  const nomeDaClasse=k=>CLASSES[k].nome;
  function desenhar(){
    const q=arsenal.equip,usados=Object.values(q),h=atual();
    const meus=Object.keys(arsenal.itens).filter(tem).map(id=>ITENS[id]).filter(it=>cabe(it,filtro)&&(filtro||naCategoria(it)))
      .sort((a,b)=>serve(b)-serve(a)||b.rar-a.rar||a.nome.localeCompare(b.nome));
    if(sel&&!(tem(sel)&&cabe(ITENS[sel],filtro)))sel=null;
    const vaga=k=>{const it=ITENS[q[k]],vale=it&&serve(it);
      return `<button class="vaga ${it?'':'vazia'} ${filtro===k?'sel':''}" data-vaga="${k}" title="${NOME_ESPACO[k]}" ${it?`style="border-color:${COR_RAR[it.rar]}"`:''}>${it?Icones.html(it,30)+`<b>${it.nome}${vale?'':' (não vale)'}</b>`:Telas.ic(Telas.ICONE_ESPACO[k])+`<small>${NOME_ESPACO[k]}</small>`}</button>`};
    const conj=Object.entries(contarConjuntos(q,arsenal.classe)).map(([k,n])=>{const c=CONJUNTOS[k];return `<small>Conjunto ${c.nome} ${n}/4: <span class="${n>=2?'sobe':''}">2: ${c.b2[0]}</span> · <span class="${n>=4?'sobe':''}">4: ${c.b4[0]}</span></small>`}).join('<br>');
    const it=sel&&ITENS[sel];
    let ficha='<div class="ficha">Escolha um item para ver os detalhes e comparar com o que está equipado.</div>';
    if(it){
      const n=arsenal.itens[it.id],c=n<3&&custoForja(it.id),mats=arsenal.mats[it.boss]||0,uso=usados.includes(it.id);
      const botoes=!serve(it)?`<small>Só para ${nomeDaClasse(it.cls)}</small>`:uso?`<button data-tirar="${it.id}">Tirar</button>`:it.esp==='anel'?'<button class="principal" data-eq="anel1">Anel 1</button><button data-eq="anel2">Anel 2</button>':`<button class="principal" data-eq="">Equipar</button>`;
      ficha=`<div class="ficha" style="border-color:${COR_RAR[it.rar]}"><b style="color:${COR_RAR[it.rar]}">${it.nome}${n?' +'+n:''}</b> <small>${RARIDADES[it.rar]} • ${ESPACOS[it.esp]}${it.cls?' • '+nomeDaClasse(it.cls):''}${it.conjunto?' • Conjunto '+CONJUNTOS[it.conjunto].nome:''}</small><br><small>${it.desc}</small>
      ${serve(it)?`<br><small class="cmp">${uso?'Sem esta peça:':'Com esta peça:'}</small>${comparacao(it.id)}`:''}
      <div class="linha">${botoes}${c?`<button data-forja="${it.id}" ${arsenal.ouro<c.ouro||mats<c.mat?'disabled':''}>Forjar: ${c.ouro} ouro, ${c.mat} ${MATS[it.boss]||'material'} (${mats})</button>`:''}</div></div>`;
    }
    const vazios=Math.max(0,(meus.length<24?24:Math.ceil(meus.length/8)*8)-meus.length);
    const atr=ATRIB.map(([k,n,f])=>`<div><span>${n}</span><b>${f(h[k])}</b></div>`).join('');
    mostrar(`<h2>Inventário</h2>
    <div class="inv2">
      <section class="painel heroi"><h3>${CLASSES[arsenal.classe].nome}</h3>
        <div class="col">${['arma','secundaria','capacete','peitoral','calcas'].map(vaga).join('')}</div>
        <div class="figura">${em3d()?`<img class="boneco" alt="Seu personagem" src="${R3D.boneco(ang)}"><div class="linha"><button id="esq" aria-label="Girar para a esquerda">◀</button><button id="dir" aria-label="Girar para a direita">▶</button></div>`:RETRATOS[arsenal.classe]}</div>
        <div class="col">${['luvas','botas','anel1','anel2','amuleto'].map(vaga).join('')}</div>
        <div class="extras">${['habilidade','companheiro'].map(vaga).join('')}</div>
        <div class="atr">${atr}</div>${conj?`<div class="conj">${conj}</div>`:''}
      </section>
      <section class="bolsa">
        <div class="filtros">${filtro?`<button class="on" id="tudo">${NOME_ESPACO[filtro]} ✕</button>`:Telas.CATEGORIAS.map(([k,n])=>`<button data-cat="${k}" class="${cat===k?'on':''}">${n}</button>`).join('')}<small>${meus.length} ${meus.length===1?'item':'itens'} · Ouro: ${arsenal.ouro}</small></div>
        <div class="painel mochila">${meus.map(x=>`<button class="peca ${usados.includes(x.id)?'uso':''} ${serve(x)?'':'outra'} ${sel===x.id?'sel':''}" data-item="${x.id}" title="${x.nome}" style="border-color:${COR_RAR[x.rar]}">${Icones.html(x,34)}<span>${x.nome}</span></button>`).join('')}${'<i class="vaziob"></i>'.repeat(vazios)}</div>
        ${meus.length?'':'<small>Nada aqui ainda. Abra baús na Expedição.</small>'}
        ${ficha}
      </section>
    </div>
    <div class="linha"><button class="principal" id="v">Voltar</button></div>`);
    const manter=f=>d=>{const y=tela.scrollTop,l=tela.querySelector('.mochila').scrollTop;f(d);desenhar();tela.scrollTop=y;tela.querySelector('.mochila').scrollTop=l};
    clicar('[data-vaga]',manter(d=>{filtro=d.vaga;sel=arsenal.equip[d.vaga]||null}));
    clicar('[data-cat]',manter(d=>{cat=d.cat;sel=null}));
    clicar('[data-item]',manter(d=>sel=d.item));
    clicar('[data-eq]',manter(d=>EXP.mudarEquip(()=>equipar(sel,d.eq||(filtro?.startsWith('anel')?filtro:undefined)))));
    clicar('[data-tirar]',manter(d=>EXP.mudarEquip(()=>desequipar(d.tirar))));
    clicar('[data-forja]',manter(d=>EXP.mudarEquip(()=>forjar(d.forja))));
    const on=(id,f)=>{if($(id))$(id).onclick=f};
    on('tudo',manter(()=>filtro=null));on('esq',manter(()=>ang-=.8));on('dir',manter(()=>ang+=.8));on('v',()=>volta());
  }
  function abrir(voltar){volta=voltar;filtro=null;sel=null;cat='tudo';ang=-.45;if(estado==='jogo'||estado==='bau')estado='pausa';desenhar()}
  return{abrir,comparacao,atributos};
})();
const telaInventario=voltar=>Inventario.abrir(voltar);
