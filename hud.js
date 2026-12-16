"use strict";
// Interface da partida em tela cheia. Só mostra o estado e chama as mesmas ações do teclado.
const HUD=(()=>{
  const toque=matchMedia('(pointer:coarse)').matches;
  const ic=n=>`<svg viewBox="0 0 512 512" aria-hidden="true">${IC[n]||IC['magic-swirl']||''}</svg>`;
  let raiz=null,el={},ligado=false,rosto='',voltas=0;
  const guardado=new Map();
  // só mexe na tela quando o valor muda
  const por=(nome,valor,fn)=>{if(guardado.get(nome)===valor)return;guardado.set(nome,valor);fn(el[nome],valor)};
  const texto=(n,v)=>por(n,v,(e,v)=>e.textContent=v);
  const largura=(n,f)=>por(n,Math.round(clamp(f||0,0,1)*200)/2,(e,v)=>e.style.width=v+'%');
  const mostra=(n,sim)=>por(n+'?',!!sim,()=>el[n].hidden=!sim);

  // ícone de cada habilidade, pelo nome curto
  const ICONES=[[/bola|fogo|inferno|chama/i,'fireball'],[/explos/i,'explosion-rays'],[/pilar|parede/i,'fire-zone'],[/lan[çc]a|perfur/i,'spear-hook'],[/passo|salto|avan|invest|rol/i,'sprint'],
    [/escudo|barreira|guarda|b[eê]n|aura|f[eé]/i,'round-shield'],[/meteor|apoca|tempest|chuva|queda/i,'meteor-impact'],[/preciso|mira/i,'target-shot'],[/rajada|flecha|tiro/i,'arrow-cluster'],
    [/espinho|armadilha|raiz/i,'caltrops'],[/gelo|nevasca|geada/i,'snowflake-2'],[/invoc|esquel|atirador|ex[eé]rcito|corpo|servo|totem/i,'raise-zombie'],[/dren|vida|cura|luz/i,'hearts'],
    [/maldi|peste|veneno/i,'poison-bottle'],[/pacto|alma|espectr/i,'ghost'],[/rei/i,'crown'],[/garra|fera|urso|lobo/i,'claw-slashes'],[/soco|punho|golpe/i,'punch'],[/sombra|furtiv|adaga/i,'backstab'],[/raio|nova|runa|arcan/i,'star-formation'],[/corte|l[aâ]mina|giro|espada|f[uú]ria|arte/i,'sword-spin']];
  const iconeDe=n=>(ICONES.find(([r])=>r.test(n))||[0,'magic-swirl'])[1];

  function montar(){
    raiz=document.createElement('div');raiz.id='hud';raiz.hidden=true;
    const barra=(n,cl,icone)=>`<div class="linha-b">${ic(icone)}<div class="barra ${cl}"><i data-e="${n}"></i><span data-e="${n}T"></span></div></div>`;
    const lado=(a,tecla,icone,nome)=>`<button class="lado" data-h="${a}">${tecla?`<kbd data-k="${{inv:'inventario',habs:'arvore',pausa:'menu'}[a]||a}">${tecla}</kbd>`:''}<span class="bola">${ic(icone)}</span><em>${nome}</em></button>`;
    const vaga=(a,tecla,cl='')=>`<button class="vaga ${cl}" data-a="${a}" data-e="v_${a}"><kbd data-k="${a}">${tecla}</kbd><span class="ico" data-e="i_${a}"></span><em data-e="n_${a}"></em><u data-e="c_${a}"></u><b data-e="t_${a}"></b></button>`;
    raiz.innerHTML=`
    <div class="eu"><div class="rosto" data-e="rosto"></div><div class="dados">
      <div class="nome"><strong data-e="nivel"></strong> <span data-e="classe"></span></div>
      ${barra('vida','vida','hearts')}${barra('rec','rec','crystalize')}
      <div class="barra xp"><i data-e="xp"></i></div>
      <div class="estado" data-e="estado"></div></div></div>
    <div class="bussola" data-e="bussola"><span>O</span><span>·</span><span>N</span><span>·</span><span>L</span><i data-e="agulha">${ic('crown')}</i></div>
    <div class="chefe" data-e="chefe"><div class="cn" data-e="chefeN"></div><div class="barra"><i data-e="chefeV"></i><span data-e="chefeF"></span></div><div class="fr" data-e="chefeW"></div></div>
    <div class="direita">
      <button class="quadro mapa" data-h="mapa"><span class="titulo-m">${ic('dungeon-gate')}<span data-e="local"></span></span><span class="andar" data-e="andar"></span><canvas data-e="mini" width="240" height="160"></canvas></button>
      <div class="lados">${lado('inv','I','knapsack','Inventário')}${lado('equip','','breastplate','Equipamento')}${lado('habs','T','skills','Habilidades').replace('</button>','<i class="pontos" data-e="pontos"></i></button>')}${lado('pausa',toque?'':'P','pause-button','Pausa')}</div>
    </div>
    <div class="quadro objetivo">${ic('scroll-quill')}<div><b>Objetivo</b><div data-e="obj"></div><small data-e="achados"></small></div></div>
    <div class="dica" data-e="dica"></div><div class="sala" data-e="sala"></div>
    <div class="barra-hab">${vaga('arte','1')}${vaga('hab2','2')}${vaga('hab3','3')}${vaga('supr','R')}${vaga('hab','U')}${vaga('pocao','H','pocao')}<button class="vaga" data-h="mapa"><kbd data-k="mapa">M</kbd><span class="ico">${ic('treasure-map')}</span><em>Mapa</em></button></div>
    <button class="golpe" data-e="golpe">${ic('broadsword')}<em>Atacar</em></button>
    <button class="esquiva" data-a="esquiva" data-e="esq">${ic('sprint')}<em>Esquiva</em><u data-e="c_esquiva"></u></button>
    <div class="quadro legenda"><span>Mouse</span><i>Olhar</i><span>Clique</span><i>Atacar (segure: carregar)</i><span>Botão direito</span><i data-e="leg"></i><span data-k="esquiva">Espaço</span><i>Esquivar</i><span data-k="mover">WASD</span><i>Mover</i><span>Esc</span><i>Menu</i></div>
    <div class="aviso-hud" data-e="aviso"></div>
    <div class="grande" data-e="grande"><canvas data-e="tudo" width="720" height="560"></canvas><p>${toque?'Toque':'Clique'} para fechar</p></div>`;
    const palco=$('palco');palco.insertBefore(raiz,tela);
    raiz.querySelectorAll('[data-e]').forEach(e=>el[e.dataset.e]=e);
    document.body.classList.toggle('toque',toque);

    const aperta=(b,fn)=>b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(estado==='jogo')fn(e)});
    raiz.querySelectorAll('[data-a]').forEach(b=>aperta(b,()=>agir(b.dataset.a)));
    const AB={
      inv:()=>{pausaDeMenu();telaInventario(jogar)},
      equip:()=>{pausaDeMenu();telaInventario(jogar)},
      habs:()=>arvoreNaPartida(p)?telaArvorePartida():telaHabilidades(),pausa:pausar,mapa:()=>EXP.alternarMapa()
    };
    raiz.querySelectorAll('[data-h]').forEach(b=>aperta(b,()=>AB[b.dataset.h]()));
    aperta(el.grande,()=>EXP.alternarMapa());
    // segurar o botão de ataque continua atacando
    const g_=el.golpe;
    aperta(g_,e=>{g_.setPointerCapture(e.pointerId);teclas.__toque=true;agir('corte')});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])g_.addEventListener(t,()=>teclas.__toque=false);
    raiz.addEventListener('contextmenu',e=>e.preventDefault());
  }

  // lista as habilidades equipadas; a árvore continua sendo mexida fora da partida
  function telaHabilidades(){
    pausaDeMenu();
    const l=temClasse()?[...(p.slots||[]),p.sup].filter(Boolean):[];
    const linhas=l.map(id=>`<div class="it"><b>${NOS[id]?.nome||HAB[id].curto}</b><small>${NOS[id]?.desc||HAB[id].novo?.desc||''}</small></div>`).join('');
    mostrar(`<h2>Habilidades</h2><div class="cartas">${linhas||'<div class="it"><b>Arte</b><small>Golpe especial (K ou botão direito).</small></div>'}</div><p>Os pontos são gastos fora da expedição, na tela de personagem.</p><button class="principal" id="v">Continuar</button>`);
    $('v').onclick=jogar;
  }

  function habilidade(a,id,cdProp,cdTotal,nome){
    const tem=!!(id||nome);mostra('v_'+a,tem);if(!tem)return;
    const n=nome||HAB[id].curto,v=p[cdProp]||0,total=cdTotal||(id&&HAB[id].cd)||1;
    texto('n_'+a,n);por('i_'+a,iconeDe(n),(e,x)=>e.innerHTML=ic(x));
    por('c_'+a,Math.round(clamp(v/total,0,1)*50)*2,(e,x)=>e.style.height=x+'%');
    texto('t_'+a,v>0?v.toFixed(v<10?1:0):'');
  }

  function retratoDoHeroi(){
    const chave=[arsenal.classe,arsenal.raca,JSON.stringify(arsenal.equip),JSON.stringify(arsenal.visual)].join();
    if(chave===rosto)return;rosto=chave;
    try{el.rosto.innerHTML=`<img alt="" src="${R3D.previa(arsenal.classe,arsenal.raca,-.45,120,150)}">`;R3D.quadro()}catch(e){el.rosto.innerHTML=ic('visored-helm')}
  }

  function dados(){
    const c=temClasse()?CLASSES[p.classe]:null;
    retratoDoHeroi();
    texto('nivel','Nv. '+p.nivel);texto('classe',c?c.nome:(CLASSES[arsenal.classe]?.nome||'Espadachim'));
    largura('vida',p.hp/p.max);texto('vidaT',`${Math.max(0,Math.ceil(p.hp))} / ${p.max}`);
    if(c){const [f,cor]=RECURSO[p.classe]();largura('rec',f);texto('recT',`${Math.round(f*100)} / 100`);por('rec',guardado.get('rec'),()=>{});if(el.rec.dataset.cor!==cor){el.rec.dataset.cor=cor;el.rec.style.background=cor}}
    else{const f=1-(p.cdArte||0)/(p.arteCd||5);largura('rec',f);texto('recT',p.cdArte>0?`Arte em ${p.cdArte.toFixed(1)}s`:'Arte pronta')}
    largura('xp',p.xp/(p.nivel*40));
    {const n=arvoreNaPartida(p)||corrida.expedicao&&p&&!p.classe?Math.max(0,pontosPartida(p)):0;texto('pontos',n?'+'+n:'');el.pontos.classList.toggle('tem',n>0)}
    texto('estado',[p.escudo>0?`Escudo ${Math.ceil(p.escudo)}`:'',arsenal.titulo||'',corrida.asc?'Ascensão '+['','I','II','III','IV','V'][corrida.asc]:''].filter(Boolean).join(' · '));

    if(c){['arte','hab2','hab3','supr'].forEach((a,i)=>habilidade(a,i<3?p.slots?.[i]:p.sup,CD_SLOT[i]))}
    else{habilidade('arte',null,'cdArte',p.arteCd,'Arte');for(const a of ['hab2','hab3','supr'])mostra('v_'+a,false)}
    habilidade('hab',null,'cdHab',p.habCd||20,p.hab?'Item':'');
    habilidade('pocao',null,'cdPocao',1,'Poção');por('i_pocao','health-potion',(e,x)=>e.innerHTML=ic(x));texto('t_pocao',String(p.pocoes));
    por('c_esquiva',Math.round(clamp((p.cdEsq||0)/.9,0,1)*20)*5,(e,x)=>e.style.height=x+'%');
    texto('leg',typeof acaoDe==='function'&&acaoDe(p)?NOME_ACAO[acaoDe(p)]:opc('botaoDireito')!=='arte'?'Defender':c?(HAB[p.slots?.[0]]?.curto||'Habilidade'):'Arte');

    const chefe=inimigos.find(e=>e.boss),o=corrida.exp?EXP.objetivo():null;
    mostra('bussola',!chefe);mostra('chefe',chefe);raiz.classList.toggle('com-chefe',!!chefe);
    if(chefe){
      const d=chefe.def,f=d.fases[chefe.fase],r=Math.ceil(chefe.limite-chefe.tempo),lista=a=>a.length?a.join(', '):'nada';
      texto('chefeN',`${chefe.eco?'Eco Desperto: ':''}${d.nome}`);largura('chefeV',chefe.hp/chefe.max);
      texto('chefeF',`Fase ${chefe.fase+1}/${d.fases.length} · ${r>0?`Fúria em ${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`:'EM FÚRIA'}`);
      texto('chefeW',`Fraco a ${lista(f.fraco||d.fraco)} · Resiste a ${lista(f.resiste||d.resiste)}`);
    }else{
      mostra('agulha',o?.alvo);
      if(o?.alvo){const a=Math.atan2(o.alvo.x-p.x,p.y-o.alvo.y)*180/Math.PI;por('agulha',Math.round(50+clamp(a,-135,135)/135*44),(e,x)=>e.style.left=x+'%')}
    }
    const perto=inimigos.filter(e=>!e.obj&&dist(p,e)<430).length;
    texto('local',o?.sala||(chefe?'Arena do chefe':'Torre de Vésper'));texto('andar',`Andar ${andar} / 10`);
    texto('obj',o?o.texto:chefe?'Derrote o chefe':'Sobreviva');
    texto('achados',o?`Inimigos perto ${perto} · Baús ${o.baus} · Chaves: ferro ${o.ferro}, guardião ${o.guardiao}`:`Inimigos ${inimigos.length}`);
    texto('dica',o?.dica||'');mostra('dica',o?.dica);
  }

  function mapas(){
    const tem=!!corrida.exp,grande=tem&&EXP.mapaAberto();
    mostra('grande',grande);mostra('mini',tem);
    if(!tem||voltas++%4)return;
    EXP.miniMapa(el.mini.getContext('2d'),el.mini.width,el.mini.height,false);
    if(grande)EXP.miniMapa(el.tudo.getContext('2d'),el.tudo.width,el.tudo.height,true);
  }

  // o direcional é o mesmo do modo antigo: muda de lugar conforme a tela
  function alternar(sim){
    ligado=sim;raiz.hidden=!sim;
    const stick=$('stick');if(sim)raiz.appendChild(stick);else $('toque').prepend(stick);
    if(!sim){teclas.__toque=false}
    rotular();
  }
  function quadro(cheio){
    if(!raiz){if(!cheio)return;montar()}
    if(cheio!==ligado){alternar(cheio);voltas=0}
    if(!cheio||!p)return;
    dados();mapas();
  }
  let tAviso=0;
  function aviso(txt,cor){if(!raiz)return;el.aviso.textContent=txt;el.aviso.style.borderColor=cor||'';el.aviso.classList.add('ver');clearTimeout(tAviso);tAviso=setTimeout(()=>el.aviso.classList.remove('ver'),4500)}
  // rótulos das teclas conforme as configurações
  function rotular(){if(!raiz)return;raiz.querySelectorAll('[data-k]').forEach(k=>{const a=k.dataset.k;
    k.textContent=a==='mover'?['frente','esquerda','tras','direita'].map(x=>nomeTecla(teclasDe(x)[0])).join(''):nomeTecla(teclasDe(a)[0])})}
  return{quadro,aviso,rotular,icone:n=>ic(iconeDe(n))};
})();
