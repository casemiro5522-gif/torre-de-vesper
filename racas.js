"use strict";
// Doze raças (tabela aprovada), aparência e criação de personagem.
// Bônus entre 5% e 15%, sempre com uma limitação. Qualquer raça serve para qualquer classe.
const RACAS={
  humano:{nome:'Humano',hist:'Chegaram por último e aprendem depressa',bonus:'+5% em tudo',limite:'Nenhum pico',
    peles:['#f0cfa6','#c98f62','#7a4f34'],aplicar:h=>{h.max*=1.05;h.dano*=1.05;h.vel*=1.05;h.crit+=.05;h.reducao+=.02}},
  elfo:{nome:'Elfo',hist:'Guardiões do bosque submerso',bonus:'+8% de movimento e de crítico',limite:'−10% de vida',
    peles:['#f4dcc0','#e8c9a0','#cfe0c0'],escala:[.95,1.05,.95],aplicar:h=>{h.vel*=1.08;h.crit+=.08;h.max*=.9}},
  elfonegro:{nome:'Elfo Negro',hist:'Exilados que vivem sob a torre',bonus:'+10% de dano sombrio (+5% nas classes sem sombra)',limite:'+10% de dano sagrado sofrido',
    peles:['#6b5a8a','#4a4566','#8a7aa8'],escala:[.95,1.05,.95],aplicar:(h,cls)=>{h.dano*=['necromante','bruxo','assassino'].includes(cls)?1.1:1.05;h.res.sagrado=-.1}},
  anao:{nome:'Anão',hist:'Forjadores, os primeiros a subir',bonus:'+10% de defesa, meio dano de armadilhas',limite:'−8% de movimento',
    peles:['#e8b890','#c98f62','#a87050'],escala:[1.14,.8,1.14],aplicar:h=>{h.reducao+=.1;h.res.armadilha=.5;h.vel*=.92}},
  orc:{nome:'Orc',hist:'Clãs que medem honra em cicatrizes',bonus:'+10% de vida e de dano físico',limite:'+10% de dano mágico sofrido',
    peles:['#7a9a58','#5f7f48','#8f8a5a'],escala:[1.16,1.08,1.16],aplicar:(h,cls)=>{h.max*=1.1;h.dano*=danoRaca(cls,.1,0);h.res.magico=-.1}},
  draconiano:{nome:'Draconiano',hist:'Descendentes do dragão do andar alto',bonus:'15% menos dano elemental',limite:'Esquiva 10% mais lenta',
    peles:['#b0523a','#3f7f8a','#b89a40'],escala:[1.1,1.06,1.1],aplicar:h=>{h.res.elemental=.15;h.esqMult=(h.esqMult||1)*1.1}},
  goblin:{nome:'Goblin',hist:'Comerciantes que sabem todo atalho',bonus:'+10% de movimento e melhor saque',limite:'−12% de vida',
    peles:['#8fbf5a','#b0b848','#6f9a70'],escala:[.86,.76,.86],aplicar:h=>{h.vel*=1.1;h.max*=.88;h.saque=1}},
  fera:{nome:'Homem-Fera',hist:'Caçadores dos campos de âmbar',bonus:'+10% de velocidade de ataque',limite:'−10% de dano mágico',
    peles:['#c9893f','#8a6a50','#d8c8a8'],aplicar:(h,cls)=>{h.ritmo+=.1;h.dano*=danoRaca(cls,0,-.1)}},
  mortovivo:{nome:'Morto-vivo',hist:'Escaladores que a torre não soltou',bonus:'Imune a veneno',limite:'+25% de dano sagrado sofrido',
    peles:['#b9bfa8','#98a8a0','#d0ccbc'],escala:[.93,1,.93],aplicar:h=>{h.res.veneno=1;h.res.sagrado=-.25}},
  demonio:{nome:'Demônio',hist:'Vindos do céu partido',bonus:'+10% de dano mágico',limite:'Cura 15% menor',
    peles:['#c4483f','#8a2f4a','#a85a30'],escala:[1.05,1.05,1.05],aplicar:(h,cls)=>{h.dano*=danoRaca(cls,0,.1);h.mCura=.85}},
  fada:{nome:'Fada',hist:'Luzes que ganharam corpo',bonus:'12% menos dano mágico',limite:'−15% de vida',
    peles:['#ffe0ea','#d8ecff','#e4ffd8'],escala:[.8,.8,.8],aplicar:h=>{h.res.magico=.12;h.max*=.85}},
  ancestral:{nome:'Ancestral',hist:'O povo que construiu a torre',bonus:'Recargas 8% menores',limite:'10% menos experiência',
    peles:['#d8d0e8','#a8c8c8','#e8d8a8'],escala:[1,1.1,1],aplicar:h=>{h.arteCd*=.92;h.mXp=.9}}
};
const CABELOS=['#2b1d16','#6b4326','#c98a3a','#e8dcc0','#b03a2e','#5b3f8f'],PENTEADOS=['Curto','Longo','Moicano','Careca'];
const TIPO_DANO={espadachim:'fis',mago:'mag',arqueiro:'fis',necromante:'mag'};
function danoRaca(cls,fis,mag){const t=TIPO_DANO[cls]||'fis';return 1+(t==='fis'?fis:t==='mag'?mag:(fis+mag)/2)}

// campos novos, sem apagar o que já foi salvo
if(!RACAS[arsenal.raca])arsenal.raca='humano';
if(!arsenal.visual)arsenal.visual={pele:0,cabelo:1,penteado:0};

function vestirRaca(h,raca=arsenal.raca,cls=h.classe||'espadachim'){
  h.raca=raca;h.res={};h.mCura=1;h.mXp=1;h.saque=0;h.crit=h.crit||0;h.ritmo=h.ritmo||0;h.reducao=h.reducao||0;
  RACAS[raca].aplicar(h,cls);
  h.max=Math.round(h.max);h.dano=Math.round(h.dano*10)/10;h.hp=h.max;
  return h;
}
// de onde vem cada golpe sofrido, pelo nome do ataque
const ORIGENS=[['armadilha',/espinhos|barril/i],['veneno',/teia|gosma|sanguessuga|veneno/i],['sagrado',/luz|sentença|badalada|sino|arauto|fim do dia|divino/i],
  ['elemental',/fogo|chama|sopro|geada|nevasca|bomba|estilhaço/i],['magico',/magia|orbe|onda|anel|corrente|lança|projétil|moedas|habilidade|arte|eco|ponteiro|aparição/i]];
const origemDe=causa=>ORIGENS.find(([,r])=>r.test(causa))?.[0]||'fisico';
const fatorOrigem=causa=>1-(p.res?.[origemDe(causa)]||0);
const curaDe=v=>Math.round(v*(p.mCura||1));

// ---------- criação de personagem ----------
let passoCriacao=0,anguloPrevia=-.45;
const PASSOS=['Raça','Classe','Aparência','Confirmar'];
function telaPersonagem(passo=passoCriacao){
  estado='menu';passoCriacao=passo;
  const r=RACAS[arsenal.raca],c=CLASSES[arsenal.classe],v=arsenal.visual,tres=em3d();
  const previa=(larg=200,alt=250)=>tres?`<img class="boneco" alt="Prévia do personagem" src="${R3D.previa(arsenal.classe,arsenal.raca,anguloPrevia,larg,alt)}">`:(RETRATOS[arsenal.classe]||'');
  const giro=tres?'<div class="linha"><button id="esq" aria-label="Girar para a esquerda">◀</button><button id="dir" aria-label="Girar para a direita">▶</button></div>':'';
  let corpo='';
  if(passo===0){
    corpo=`<div class="cartas racas">${Object.entries(RACAS).map(([k,q])=>`<button data-r="${k}" class="${k===arsenal.raca?'escolhido':''}">${tres?`<img alt="" width="80" height="96" style="image-rendering:pixelated" src="${R3D.previa('nenhuma',k,-.45,80,96)}">`:''}<b>${q.nome}</b><small>${q.hist}</small><small class="sobe">${q.bonus}</small><small class="desce">${q.limite}</small></button>`).join('')}</div>`;
  }else if(passo===1){
    const nomes=['Dano','Defesa','Alcance'];
    const rodape=k=>{if(k==='espadachim')return 'Com a Árvore de Memórias';const f=ficha(k);return `Nível ${f.nivel} • ${pontosClasse(f.nivel)} pontos de árvore`};
    corpo=`<div class="cartas herois">${Object.entries(CLASSES).map(([k,q])=>`<button data-c="${k}" class="${k===arsenal.classe?'escolhido':''}">${tres?R3D.retrato(k):(RETRATOS[k]||'')}<b>${q.nome}</b><small>${q.papel}</small>${q.barras.map((x,i)=>`<span class="atr">${nomes[i]} <i>${'■'.repeat(x)}${'□'.repeat(5-x)}</i></span>`).join('')}<small>${rodape(k)}</small></button>`).join('')}</div>
    <p>${controlesDe(arsenal.classe)} ${c.guia||''}</p>`;
  }else if(passo===2){
    const amostra=(lista,chave,rotulo)=>`<p>${rotulo}</p><div class="linha">${lista.map((cor,i)=>`<button class="amostra ${v[chave]===i?'sel':''}" data-v="${chave}" data-i="${i}" style="background:${cor}" aria-label="${rotulo} ${i+1}"></button>`).join('')}</div>`;
    corpo=`<div class="criar"><div>${previa()}${giro}</div><div>${amostra(r.peles,'pele','Pele')}${amostra(CABELOS,'cabelo','Cor do cabelo')}<p>Penteado</p><div class="linha">${PENTEADOS.map((n,i)=>`<button class="${v.penteado===i?'principal':''}" data-v="penteado" data-i="${i}">${n}</button>`).join('')}</div></div></div>`;
  }else{
    corpo=`<div class="criar"><div>${previa()}${giro}</div><div><h3>${r.nome} • ${c.nome}</h3><p>${r.hist}.</p><p class="sobe">${r.bonus}</p><p class="desce">${r.limite}</p><p>${c.papel}. ${c.guia||''}</p><p><small>Raça e classe valem para a próxima expedição. Uma expedição já salva mantém as dela.</small></p></div></div>`;
  }
  mostrar(`<h2>Criar personagem</h2>
  <div class="linha passos">${PASSOS.map((n,i)=>`<button data-p="${i}" class="${i===passo?'principal':''}">${i+1}. ${n}</button>`).join('')}</div>
  ${corpo}
  <div class="linha">${passo?'<button id="ant">Voltar</button>':''}<button class="principal" id="v">${passo<3?'Avançar':'Pronto'}</button>${passo===1&&arsenal.classe!=='espadachim'?`<button id="arv">Árvore de habilidades (${pontosLivres(arsenal.classe)} pts)</button>`:''}${passo<3?'<button id="sair">Menu</button>':''}</div>`);
  const manter=f=>d=>{const y=tela.scrollTop;f(d);gravar();telaPersonagem(passo);tela.scrollTop=y};
  clicar('[data-p]',d=>telaPersonagem(+d.p));
  clicar('[data-r]',manter(d=>arsenal.raca=d.r));
  clicar('[data-c]',manter(d=>arsenal.classe=d.c));
  clicar('[data-v]',manter(d=>arsenal.visual[d.v]=+d.i));
  const on=(id,f)=>{if($(id))$(id).onclick=f};
  on('ant',()=>telaPersonagem(passo-1));on('v',()=>{if(passo<3)telaPersonagem(passo+1);else{passoCriacao=0;menu()}});
  on('sair',()=>{passoCriacao=0;menu()});on('arv',()=>telaArvore(arsenal.classe,()=>telaPersonagem(1)));
  on('esq',manter(()=>anguloPrevia-=.8));on('dir',manter(()=>anguloPrevia+=.8));
}
