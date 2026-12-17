"use strict";
// Configurações do jogo: teclas configuráveis e a tela de opções (no menu e durante a partida).
// Tudo fica em `arsenal` (salvo no navegador com gravar()).

// ---------- teclas ----------
// cada ação tem até duas teclas; o clique ataca (segurar carrega) e o botão direito defende ou usa a arte (configurações > controles)
const ACOES_CFG=[
  ['Movimento',[['frente','Andar para frente'],['tras','Andar para trás'],['esquerda','Andar para a esquerda'],['direita','Andar para a direita']]],
  ['Combate',[['corte','Atacar (segure para carregar)'],['defesa','Defender (erga no momento do golpe para aparar)'],['arte','Arte da classe / habilidade 1'],['esquiva','Esquivar'],['hab2','Habilidade 2'],['hab3','Habilidade 3'],['supr','Suprema'],['hab','Habilidade da raça'],['pocao','Beber poção']]],
  ['Interface',[['arvore','Habilidades da partida'],['inventario','Inventário'],['mapa','Mapa'],['menu','Menu e pausa'],['cheia','Tela cheia']]],
];
const TECLAS_PADRAO={frente:['KeyW','ArrowUp'],tras:['KeyS','ArrowDown'],esquerda:['KeyA','ArrowLeft'],direita:['KeyD','ArrowRight'],
  corte:['KeyJ',null],defesa:['KeyQ',null],arte:['Digit1','KeyK'],esquiva:['Space','ShiftLeft'],hab2:['Digit2',null],hab3:['Digit3',null],supr:['KeyR',null],hab:['KeyU',null],pocao:['KeyH',null],
  arvore:['KeyT',null],inventario:['KeyI',null],mapa:['KeyM',null],menu:['KeyP',null],cheia:['KeyF',null]};
// ações de combate disparadas ao apertar (as de movimento e de interface são tratadas à parte)
const ACOES_AGIR=['corte','arte','esquiva','hab2','hab3','supr','hab','pocao'];
const teclasDe=a=>((arsenal.teclas||{})[a]||TECLAS_PADRAO[a]||[]).filter(Boolean);
const apertado=a=>teclasDe(a).some(c=>teclas[c]);
const acoesDaTecla=code=>Object.keys(TECLAS_PADRAO).filter(a=>teclasDe(a).includes(code));
function nomeTecla(code){
  if(!code)return '—';
  const fixos={Space:'Espaço',ShiftLeft:'Shift',ShiftRight:'Shift dir.',ControlLeft:'Ctrl',ControlRight:'Ctrl dir.',AltLeft:'Alt',AltRight:'Alt dir.',Tab:'Tab',Enter:'Enter',Backspace:'Apagar',CapsLock:'Caps',
    ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'Esc',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:'Ç',Quote:"'",Comma:',',Period:'.',Slash:';',Backslash:'\\',IntlBackslash:'\\'};
  if(fixos[code])return fixos[code];
  if(/^Key/.test(code))return code.slice(3);
  if(/^Digit/.test(code))return code.slice(5);
  if(/^Numpad/.test(code))return 'Num '+code.slice(6);
  return code;
}
const nomeAcao=a=>teclasDe(a).map(nomeTecla).join(' / ')||'—';
function definirTecla(acao,i,code){
  arsenal.teclas=arsenal.teclas||JSON.parse(JSON.stringify(TECLAS_PADRAO));
  for(const a of Object.keys(TECLAS_PADRAO))arsenal.teclas[a]=arsenal.teclas[a]||[...TECLAS_PADRAO[a]];
  // a mesma tecla não pode fazer duas coisas: sai da ação antiga
  let tirada=null;
  if(code)for(const [a,l] of Object.entries(arsenal.teclas))l.forEach((c,j)=>{if(c===code&&!(a===acao&&j===i)){l[j]=null;tirada=a}});
  arsenal.teclas[acao][i]=code;gravar();
  return tirada;
}

// ---------- opções de jogo, vídeo e controle ----------
const OPC_PADRAO={sensMouse:1,inverterY:false,fov:74,balanco:true,tremor:true,barras:'perto',setaPerigo:true,legenda:true,mostrarFps:false,fpsMax:0,resolucao:1,sombras:true,texturas:true,botaoDireito:'defesa',segurarAtaque:'carregar',folego:false};
const opc=k=>arsenal[k]??OPC_PADRAO[k];
function aplicarOpcoes(){
  document.body.classList.toggle('semLegenda',!opc('legenda'));
  const f=document.getElementById('fps');if(f)f.hidden=!opc('mostrarFps');
  if(typeof HUD!=='undefined'&&HUD.rotular)HUD.rotular();
}

// ---------- tela ----------
let abaConfig='controles';
function telaConfig(voltar){
  const naPartida=estado!=='menu'&&!!corrida.expedicao;
  if(!naPartida)estado='menu';
  voltar=voltar||(naPartida?telaPausa:menu);
  const sair=()=>{esperando=null;voltar()};
  const abas=[['controles','Controles'],['teclas','Teclas'],['audio','Áudio'],['video','Vídeo'],['jogo','Jogo']];
  const faixa=(id,nome,min,max,passo,val,fmt)=>`<label class="opc"><span>${nome}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${passo}" value="${val}"><b id="${id}V">${fmt(val)}</b></label>`;
  const chave=(id,nome,val,ajuda='')=>`<label class="opc"><span>${nome}${ajuda?`<small>${ajuda}</small>`:''}</span><input type="checkbox" id="${id}" ${val?'checked':''}></label>`;
  const escolha=(id,nome,lista,val)=>`<div class="opc"><span>${nome}</span><div class="segm">${lista.map(([v,t])=>`<button data-${id}="${v}" class="${String(val)===String(v)?'principal':''}">${t}</button>`).join('')}</div></div>`;
  let corpo='';
  if(abaConfig==='controles')corpo=`
    ${faixa('sens','Sensibilidade do mouse',.1,5,.05,opc('sensMouse'),v=>(+v).toFixed(2))}
    ${chave('invY','Inverter o eixo vertical',opc('inverterY'))}
    ${faixa('fov','Campo de visão',60,100,1,opc('fov'),v=>v+'°')}
    ${escolha('bDir','Botão direito do mouse',[['defesa','Defender (perto) / ação da arma (longe)'],['arte','Arte da classe (antigo)']],opc('botaoDireito'))}
    ${escolha('segura','Segurar o ataque',[['carregar','Carrega um golpe forte'],['repetir','Ataca sem parar (antigo)']],opc('segurarAtaque'))}
    <p class="nota">Clique na tela para prender o cursor; Esc solta e abre o menu. Defender reduz o dano; erguer a defesa logo antes do golpe apara, e o inimigo cambaleia. Nas classes de longe o botão direito usa a ação da arma (mirar, chama contínua, ceifar, chamar servos) e a defesa fica na tecla de defesa.</p>`;
  else if(abaConfig==='teclas')corpo=`
    <p class="nota">Clique numa tecla e aperte a nova. Esc cancela, Apagar limpa. Esc sempre abre o menu.</p>
    <div class="teclas-cfg">${ACOES_CFG.map(([grupo,l])=>`<h3>${grupo}</h3>${l.map(([a,n])=>`<div class="opc"><span>${n}</span><div class="segm">${[0,1].map(i=>`<button class="tecla" data-tecla="${a}" data-i="${i}">${nomeTecla(((arsenal.teclas||{})[a]||TECLAS_PADRAO[a])[i])}</button>`).join('')}</div></div>`).join('')}`).join('')}</div>
    <div class="linha"><button id="tPadrao">Voltar às teclas padrão</button></div>`;
  else if(abaConfig==='audio')corpo=`
    <div class="opc"><span>Som</span><div class="segm"><button id="som" class="${som?'principal':''}">${som?'Ligado':'Desligado'}</button><button id="trilha">${arsenal.somAntigo?'Sons antigos':'Sons novos'}</button></div></div>
    ${arsenal.somAntigo?'':[['efeitos','Efeitos',.9],['musica','Música',.5],['ambiente','Ambiente',.6]].map(([k,t,d])=>faixa('vol_'+k,t,0,100,5,Math.round(((arsenal.volumes||{})[k]??d)*100),v=>v+'%')).join('')}`;
  else if(abaConfig==='video')corpo=`
    ${escolha('graf','Qualidade',[['auto','Automática'],['alta','Alta'],['leve','Leve']],arsenal.grafico||'auto')}
    ${faixa('res','Resolução interna',50,100,5,Math.round(opc('resolucao')*100),v=>v+'%')}
    ${chave('sombras','Sombras',opc('sombras'))}
    ${chave('texturas','Visual detalhado',opc('texturas'),'texturas de pedra e madeira, paleta fria e luz das tochas; desligado volta ao visual liso (vale ao entrar no próximo andar)')}
    ${escolha('fpsMax','Limite de quadros',[[0,'Sem limite'],[60,'60'],[30,'30']],opc('fpsMax'))}
    ${chave('mostrarFps','Mostrar quadros por segundo',opc('mostrarFps'))}
    ${PC?'<div class="linha"><button id="cheia">Tela cheia ('+nomeAcao('cheia')+')</button></div>':''}`;
  else corpo=`
    ${naPartida?`<div class="opc"><span>Dificuldade<small>muda só fora da expedição</small></span><b>${DIF[arsenal.dif]?.nome||''}</b></div>`:escolha('dif','Dificuldade',Object.entries(DIF).map(([k,d])=>[k,d.nome]),arsenal.dif)}
    ${chave('balanco','Balanço da câmera ao andar',opc('balanco'))}
    ${chave('tremor','Tremor de tela',opc('tremor'),'impactos e dano')}
    ${escolha('barras','Barra de vida dos monstros',[['perto','Monstros perto'],['feridos','Só feridos']],opc('barras'))}
    ${chave('folego','Fôlego',opc('folego'),'esquiva, defesa e golpe carregado gastam uma barra que volta sozinha')}
    ${chave('setaPerigo','Seta de perigo pelas costas',opc('setaPerigo'))}
    ${chave('legenda','Legenda de controles na tela',opc('legenda'))}`;
  mostrar(`<h2>Configurações</h2>
  <div class="config"><div class="abas">${abas.map(([k,t])=>`<button data-aba="${k}" class="${k===abaConfig?'principal':''}">${t}</button>`).join('')}</div>
  <div class="painel-cfg">${corpo}</div></div>
  <div class="linha"><button class="principal" id="v">Voltar</button></div>`);
  const de=()=>telaConfig(voltar),mudar=(k,v)=>{arsenal[k]=v;gravar();aplicarOpcoes()};
  clicar('[data-aba]',d=>{abaConfig=d.aba;de()});
  const faixaLiga=(id,k,conv=x=>+x,fmt=x=>x)=>{const r=$(id);if(!r)return;r.oninput=()=>{arsenal[k]=conv(r.value);$(id+'V').textContent=fmt(r.value);aplicarOpcoes()};r.onchange=gravar};
  faixaLiga('sens','sensMouse',x=>+x,x=>(+x).toFixed(2));faixaLiga('fov','fov',x=>+x,x=>x+'°');faixaLiga('res','resolucao',x=>x/100,x=>x+'%');
  for(const k of ['efeitos','musica','ambiente']){const r=$('vol_'+k);if(r){r.oninput=()=>{arsenal.volumes=arsenal.volumes||{efeitos:.9,musica:.5,ambiente:.6};arsenal.volumes[k]=r.value/100;$('vol_'+k+'V').textContent=r.value+'%';Sons.aplicarVolumes()};r.onchange=gravar}}
  for(const [id,k] of [['invY','inverterY'],['sombras','sombras'],['texturas','texturas'],['mostrarFps','mostrarFps'],['balanco','balanco'],['tremor','tremor'],['setaPerigo','setaPerigo'],['folego','folego'],['legenda','legenda']])if($(id))$(id).onchange=e=>mudar(k,e.target.checked);
  clicar('[data-graf]',d=>{arsenal.grafico=d.graf==='auto'?undefined:d.graf;gravar();de()});
  clicar('[data-fpsMax]',d=>{mudar('fpsMax',+d.fpsmax);de()});
  clicar('[data-barras]',d=>{mudar('barras',d.barras);de()});
  clicar('[data-bDir]',d=>{mudar('botaoDireito',d.bdir);de()});
  clicar('[data-segura]',d=>{mudar('segurarAtaque',d.segura);de()});
  clicar('[data-dif]',d=>{arsenal.dif=d.dif;gravar();de()});
  ligar('som',()=>{som=!som;arsenal.mudo=!som;gravar();de()});
  ligar('trilha',()=>{arsenal.somAntigo=!arsenal.somAntigo;gravar();de()});
  ligar('cheia',telaCheia);
  ligar('tPadrao',()=>{arsenal.teclas=JSON.parse(JSON.stringify(TECLAS_PADRAO));gravar();aplicarOpcoes();de()});
  clicar('[data-tecla]',d=>{
    const b=tela.querySelector(`[data-tecla="${d.tecla}"][data-i="${d.i}"]`);
    tela.querySelectorAll('.tecla').forEach(x=>x.classList.remove('esperando'));
    b.classList.add('esperando');b.textContent='Aperte…';esperando={acao:d.tecla,i:+d.i};
  });
  ligar('v',sair);
  cfgAtual={de,sair};
}
// teclado dentro das configurações: captura a tecla nova; Esc cancela a troca ou volta
let esperando=null,cfgAtual=null;
addEventListener('keydown',e=>{
  if(!cfgAtual||!tela.querySelector('.config')||tela.hidden){esperando=null;return}
  e.stopImmediatePropagation();
  const {de,sair}=cfgAtual;
  if(esperando){
    e.preventDefault();const {acao,i}=esperando;esperando=null;
    if(e.code==='Escape'){de();return}
    const nova=e.code==='Backspace'||e.code==='Delete'?null:e.code,tirada=definirTecla(acao,i,nova);
    aplicarOpcoes();de();
    if(tirada&&tirada!==acao){const n=tela.querySelector('.nota');if(n)n.textContent=`${nomeTecla(nova)} saiu de "${ACOES_CFG.flatMap(g=>g[1]).find(x=>x[0]===tirada)?.[1]}".`}
    return;
  }
  if(e.code==='Escape'){e.preventDefault();sair()}
},true);
