"use strict";
// Sons da biblioteca Vésper (assets/). Só escuta o estado do jogo e toca; não muda nenhuma regra.
// Se os arquivos não carregarem, o jogo segue com o bip() e a música gerada de antes.
const Sons=(()=>{
  let pronto=false,iniciando=false,antes=null;
  const ultimo={},vozes={},avisados=new WeakSet();
  const ativo=()=>pronto; // sons novos fixos
  const vol=()=>arsenal.volumes||(arsenal.volumes={efeitos:.9,musica:.5,ambiente:.6});
  function aplicarVolumes(){if(!pronto)return;const v=vol(),m=som&&!document.hidden&&ativo()?1:0;for(const k of ['efeitos','musica','ambiente'])Som.volume(k,v[k]*m*(k!=='efeitos'&&estado==='pausa'?.4:1))}
  async function iniciar(){
    if(pronto||iniciando)return;iniciando=true;
    try{await Som.iniciar('assets/');pronto=true;aplicarVolumes();
      for(const id of ['golpe_espada_1','impacto_carne_1','passo_pedra_1','alerta_ataque','bau_abrir','ui_clicar'])Som.tocar(id,{volume:0}).catch(()=>{})}
    catch(e){iniciando=false}
  }
  addEventListener('pointerdown',iniciar,true);addEventListener('keydown',iniciar,true);

  // toca sem repetir o mesmo som rápido demais
  function tocar(id,op={},min=.05){
    if(!ativo())return;const t=performance.now()/1000;if(t-(ultimo[id]||0)<min)return;ultimo[id]=t;
    if(op.parede){op={...op,volume:(op.volume??1)*.45};delete op.parede}
    Som.tocar(id,{tom:.95+Math.random()*.1,...op}).catch(()=>{});
  }
  const variar=(pre,n,op,min)=>tocar(`${pre}_${1+Math.floor(Math.random()*n)}`,op,min);
  // posição do som em relação à câmera; com parede entre você e a fonte, fica mais baixo e abafado
  const atrasDeParede=q=>{if(!corrida?.exp||typeof EXP==='undefined'||!EXP.parede)return false;const d=Math.hypot(q.x-p.x,q.y-p.y),n=Math.ceil(d/(EXP.TS*.45));
    for(let i=1;i<n;i++){const t=i/n;if(EXP.parede(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t))return true}return false};
  const lugar=q=>{const o={x:(q.x-p.x)/60,z:(q.y-p.y)/60};if(atrasDeParede(q)){o.abafado=true;o.parede=true}return o};

  // ---------- quem faz que som ----------
  const FAMILIA={brasa:'demonio',fenda:'demonio',vespa:'aranha',roseira:'aranha',couraca:'golem',badalo:'golem',cristal:'golem',saltador:'fera',toupeira:'fera',
    sanguessuga:'gosma',gosma:'gosma',fole:'fantasma',livro:'fantasma',ventania:'fantasma',arauto:'morto_vivo',escudeiro:'esqueleto',bombardeiro:'goblin'};
  const familia=e=>FAMILIA[e.tipo]||'goblin';
  const GOLPE={espadachim:'golpe_espada',paladino:'golpe_martelo',berserker:'golpe_machado',assassino:'golpe_adaga',monge:'golpe_cajado',arcano:'golpe_espada',druida:'golpe_cajado'};
  const MAGIA={mago:'fogo',necromante:'sombra',bruxo:'sombra',paladino:'luz',arcano:'raio',druida:'veneno',invocador:'luz',arqueiro:null};
  function ataque(){
    const c=temClasse()?p.classe:'espadachim',k=NOVAS[c]?.atk?.k;
    if(c==='arqueiro'||k==='arco'&&!GOLPE[c])return variar('arco_disparo',2);
    if(GOLPE[c])return variar(GOLPE[c],2,{volume:.8});
    tocar(`magia_${MAGIA[c]||'raio'}_disparo`,{volume:.6});
  }
  function habilidade(i){
    const c=p.classe,id=i<3?p.slots?.[i]:p.sup,n=(HAB[id]?.curto||'')+' '+id;
    if(/invoc|esquel|atirador|ex[eé]rcito|rei|servo|totem|arqesq/i.test(n))return tocar('invocacao');
    if(/escudo|barreira|guarda/i.test(n))return tocar('escudo_magico');
    if(/cura|luz|b[eê]n/i.test(n))return tocar('cura');
    if(/passo|salto|avan|invest/i.test(n))return tocar('teleporte',{volume:.7});
    if(/gelo|nova|geada/i.test(n))return tocar('magia_gelo_conjurar');
    if(c==='arqueiro')return variar('arco_tensao',2);
    tocar(`magia_${MAGIA[c]||'raio'}_conjurar`);
  }
  const DROP=['drop_comum','drop_incomum','drop_raro','drop_epico','drop_lendario','drop_mitico'];

  // ---------- música e ambiente ----------
  const AMB=['amb_cripta','amb_cripta','amb_cripta','amb_caverna','amb_caverna','amb_esgoto','amb_lava','amb_gelo','amb_lava','amb_vento_torre'];
  let calma=0;
  function musica(dt){
    if(estado==='menu'||!p){Som.musica('mus_menu');Som.ambiente(null);return}
    if(estado==='fim'){Som.musica(p.hp<=0?'mus_game_over':null);Som.ambiente(null);return}
    Som.ambiente(AMB[(andar-1)%10]);
    const chefe=inimigos.find(e=>e.boss);
    if(chefe)return Som.musica(andar===10?'mus_chefe_final':'mus_chefe');
    const vivos=inimigos.filter(e=>!e.obj&&e.hp>0),d=vivos.reduce((m,e)=>Math.min(m,dist(p,e)),1e9);
    if(d<330)calma=4;else calma-=dt; // só volta à exploração alguns segundos depois do último inimigo
    const s=corrida.exp&&EXP.salaEm(p.x,p.y);
    if(calma>0)return Som.musica('mus_combate');
    if(d<650)return Som.musica('mus_tensao');
    if(s?.tipo==='mercador'||s?.tipo==='descanso')return Som.musica('mus_taverna');
    Som.musica(andar<=5?'mus_exploracao':'mus_profundezas');
  }

  // ---------- comparando um quadro com o anterior ----------
  let tCaca=0,tPasso=0,tVida=0,tAntes=0,somAntes=null,andou=0,pAntes=null,tMov=0;const golpeAntes=new WeakMap();
  function quadro(){
    const agora=performance.now()/1000,dt=Math.min(.1,agora-tAntes);tAntes=agora;
    if(!pronto)return;
    const chave=[som,estado==='pausa',document.hidden,JSON.stringify(vol())].join();
    if(chave!==somAntes){somAntes=chave;aplicarVolumes();if(!ativo()){Som.musica(null);Som.ambiente(null)}}
    if(!ativo())return;
    musica(dt);
    if(!p||estado==='menu'){antes=null;return}
    const m=corrida.exp;
    const a=antes,n={
      corte:p.corte>0,esq:p.esq>0,pocoes:p.pocoes,nivel:p.nivel,hp:p.hp,ouro:arsenal.ouro,itens:Object.keys(arsenal.itens).length,estado,
      cds:CD_SLOT.map(k=>p[k]||0),cdArte:p.cdArte||0,zonas:zonas.length,chefe:inimigos.find(e=>e.boss),furia:inimigos.some(e=>e.boss&&e.tempo>e.limite),
      chaves:m?m.chaves.ferro+m.chaves.guardiao:0,portas:m?m.portas.filter(q=>q.aberta).map(q=>q.chave).join():'',feito:m?.enigma?.feito,
      alav:m?m.itens.filter(q=>q.puxada).length:0,bras:m?m.itens.filter(q=>q.aceso).length:0,fontes:m?m.itens.filter(q=>q.k==='fonte'&&q.fora).length:0,
      mapa:!!(m&&EXP.mapaAberto()),andar,m,flash:new Set(inimigos.filter(e=>e.flash>0)),vivos:new Set(inimigos.filter(e=>e.hp>0&&!e.obj))};
    antes=n;if(!a||a.andar!==n.andar)return;
    const mesmo=a.m===n.m&&!!m;

    // perigo primeiro
    if(n.zonas>a.zonas)tocar('alerta_ataque',{volume:.9},.35);
    if(p.hp>0&&p.hp<p.max*.25&&agora-tVida>1.1){tVida=agora;tocar('vida_baixa',{volume:.7})}
    if(n.chefe&&!a.chefe)tocar('chefe_rugido');
    if(n.furia&&!a.furia)tocar('chefe_furia');
    if(n.hp<a.hp-1)variar('impacto_carne',2,{volume:.7},.15);

    // monstros: notam você, levam golpe, morrem (no máximo 3 vozes por vez)
    const voz=(e,acao,op)=>{const t=agora;for(const k in vozes)if(vozes[k]<t)delete vozes[k];if(Object.keys(vozes).length>=3)return;vozes[e.tipo+acao]=t+.6;tocar(`${familia(e)}_${acao}`,{...lugar(e),...op},.25)};
    const quieto=e=>e.sono||e.dorme>0||(e.ronda&&!e.caca);
    for(const e of n.vivos)if(!e.boss&&!quieto(e)&&!avisados.has(e)&&dist(p,e)<420){avisados.add(e);voz(e,'alerta',{volume:.8})}
    // o caçador: rugido abafado quando chega ao andar e passos pesados cada vez mais perto
    for(const e of n.vivos)if(e.cacador){
      if(![...a.vivos].some(q=>q.cacador))tocar('golem_alerta',{volume:.9,tom:.6,abafado:true});
      const d=dist(p,e);if(d<1100&&agora-tCaca>.55){tCaca=agora;variar('passo_pedra',3,{...lugar(e),volume:Math.min(1.2,.35+(1-d/1100)*1.1),tom:.62},.05)}
    }
    for(const e of n.vivos){const g=e.golpe>0;if(g&&!golpeAntes.get(e)&&!e.boss&&dist(p,e)<520)voz(e,'ataque',{volume:.8});golpeAntes.set(e,g)} // o monstro avisa com a voz quando prepara o golpe
    for(const e of n.flash)if(!a.flash.has(e)){
      if(e.obj){variar('impacto_pedra',2,lugar(e),.08);continue}
      variar(familia(e)==='esqueleto'||familia(e)==='morto_vivo'?'impacto_osso':familia(e)==='golem'?'impacto_metal':'impacto_carne',2,lugar(e),.06);
      if(!e.boss&&Math.random()<.35)voz(e,'dano',{volume:.7});
    }
    for(const e of a.vivos)if(!n.vivos.has(e)&&!e.obj){if(e.boss)tocar('vitoria_chefe');else voz(e,'morte')}

    // o herói
    if(n.corte&&!a.corte)ataque();
    if(n.esq&&!a.esq)tocar('esquiva');
    if(temClasse())n.cds.forEach((v,i)=>{if(v>a.cds[i]+.3)habilidade(i)});
    if(!temClasse()&&n.cdArte>a.cdArte+.3)tocar('critico');
    if(n.pocoes<a.pocoes)tocar('pocao_beber');
    if(n.nivel>a.nivel)tocar('subir_nivel');
    if(mesmo&&n.fontes>a.fontes)tocar('cura');
    // passos no ritmo do andar: um a cada passada de verdade (mais lentos ao defender ou mirar, porque você anda menos)
    const des=pAntes&&estado==='jogo'?Math.hypot(p.x-pAntes.x,p.y-pAntes.y):0;pAntes={x:p.x,y:p.y};
    if(des>0&&des<60&&!(p.esq>0)){if(agora-tMov>.3)andou=Math.max(andou,55);andou+=des;tMov=agora} // parado um tempo: o próximo passo sai logo que voltar a andar
    if(andou>=78&&agora-tPasso>.2){
      andou=0;tPasso=agora;const s=m&&EXP.salaEm(p.x,p.y);
      variar(s?.tipo==='cripta'||s?.tipo==='prisao'?'passo_ossos':s?.tipo==='caverna'?'passo_terra':s?.tipo==='biblioteca'||s?.tipo==='mercador'?'passo_madeira':andar===8?'passo_neve':'passo_pedra',3,{volume:.4},.2);
    }

    // recompensas e segredos
    if(n.estado==='bau'&&a.estado!=='bau')tocar('bau_abrir');
    if(n.itens>a.itens){const ids=Object.keys(arsenal.itens),it=ITENS[ids[ids.length-1]];tocar(DROP[Math.min(5,it?.rar||0)])}
    else if(n.ouro>a.ouro+5)tocar(n.ouro-a.ouro>80?'moedas_tesouro':'moedas_punhado');
    if(mesmo&&n.chaves>a.chaves)tocar('chave');
    if(mesmo&&n.portas!==a.portas){const novas=n.portas.split(',').length>a.portas.split(',').length;if(novas){if(n.portas.split(',').filter(x=>x==='rachada').length>a.portas.split(',').filter(x=>x==='rachada').length){tocar('desabamento',{volume:.6});tocar('segredo_descoberto')}else{tocar('destrancar');tocar('portao_ferro')}}}
    if(mesmo&&n.alav>a.alav)tocar('alavanca');
    if(mesmo&&n.bras!==a.bras)tocar('fogueira_acender');
    if(mesmo&&n.feito&&!a.feito)tocar('altar');
    if(n.mapa!==a.mapa)tocar('ui_mapa',{volume:.7});
    if(n.estado==='fim'&&a.estado!=='fim'&&p.hp<=0)tocar('morte_heroi');
  }

  // botões de todas as telas
  document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||!ativo())return;
    tocar(b.id==='v'||/Voltar|Sair/.test(b.textContent)?'ui_voltar':b.classList.contains('principal')?'ui_confirmar':'ui_clicar',{volume:.6})},true);
  document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('#hud [data-h="inv"],#hud [data-h="equip"]');if(b)tocar('ui_inventario_abrir',{volume:.7})},true);

  return{quadro,get ativo(){return ativo()},get pronto(){return pronto},aplicarVolumes};
})();
