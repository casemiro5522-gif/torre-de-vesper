"use strict";
// Mapa de salas, salas especiais, eventos e as telas novas.
const SALAS={
  combate:['⚔','Combate','#e5586e'],elite:['☠','Elite','#ff5d8f'],tesouro:['◆','Tesouro','#ffd166'],
  evento:['?','Evento','#c77dff'],fonte:['✚','Fonte','#5fd0c0'],forja:['⚒','Forja','#f2a65a'],
  mercador:['¤','Mercador','#9be15d'],desafio:['⧗','Desafio','#4f9dff'],secreta:['✦','Sala secreta','#f4ecdc']
};
const emMapa=()=>!!corrida.masmorra&&modo!=='eco';
function acaso(semente){let a=semente>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function gerarMapa(a,semente,asc){
  const r=acaso(semente+a*7919),sortear=l=>l[Math.floor(r()*l.length)];
  const n=a===1?3:a<6?4:5,mapa=[['combate']];
  for(let i=1;i<n;i++){
    const seguro=sortear(a===1?['combate','tesouro']:['combate','combate','evento',a%2?'fonte':sortear(['forja','mercador'])]);
    let outro=sortear(a===1?['tesouro','combate']:['elite','tesouro','desafio','evento',...(asc>=1?['elite','elite']:[])]);
    if(outro===seguro)outro=a===1?(seguro==='combate'?'tesouro':'combate'):'tesouro';
    mapa.push(i===n-1?['combate']:[seguro,outro]);
  }
  return{mapa,secreta:r()<.25?Math.floor(r()*n):-1,escuro:a===7};
}
function iniciarMapa(){
  const c=corrida,m=gerarMapa(andar,c.semente,c.asc);
  if(c.revelar>0){c.revelar--;if(m.secreta<0)m.secreta=1}
  Object.assign(c,{mapa:m,passo:0,salasFeitas:false,finalAberto:false,danoAndar:false});
  for(const h of todos())ajustarPoder(h,andar);
  if(!c.forte&&!c.diario&&!c.grupo)salvarSubida();
  entrarSala(m.mapa[0][0]);
}
function monstrosDaSala(n){
  n=maisMonstros(n);
  const proprio=DO_ANDAR[andar-1],tipos=andar>=4?['brasa',proprio,'vespa','couraca']:andar>=2?['brasa',proprio,'vespa']:['brasa','brasa',proprio];
  const extras=extrasDoAndar(),sorte=acaso(corrida.semente+andar*131+(corrida.passo||0)*17+inimigos.length); // igual para todos no desafio diário
  for(let i=0;i<n;i++){const tipo=i%3===2&&extras.length?extras[Math.floor(sorte()*extras.length)]:tipos[i%tipos.length];inimigos.push(criar(tipo,rnd(60,W-60),rnd(80,H*.5)))}
}
function elite(){
  const e=criar(DO_ANDAR[andar-1],W/2,160);e.elite=true;e.hp=e.max=e.max*3.5;e.r*=1.35;e.dano*=1.2;e.xp*=3;inimigos.push(e);
}
function entrarSala(tipo){
  limparArena();aviso=1.8;
  const c=corrida;c.sala={tipo,feita:false,portas:null,bau:null,t:30,onda:0};c.racha=null;
  if(c.passo===c.mapa.secreta&&['combate','elite'].includes(tipo))c.racha={x:c.passo%2?30:W-30,y:H/2,aberta:false};
  montarPerigos(tipo);
  if(tipo==='combate')monstrosDaSala(3+Math.ceil(andar/2));
  else if(tipo==='elite'){elite();monstrosDaSala(2)}
  else if(tipo==='desafio')monstrosDaSala(3);
  else if(tipo==='tesouro'||tipo==='secreta')c.sala.bau={x:W/2,y:H/2,rico:tipo==='secreta'};
  else if(['fonte','forja','mercador','evento'].includes(tipo))c.sala.ponto={x:W/2,y:H/2,tipo};
}
function premioMaterial(n){const k=matDoAndar(andar),q=n*(corrida.forte?3:1);arsenal.mats[k]=(arsenal.mats[k]||0)+q;gravar();texto(p.x,p.y-30,`+${q} ${MATS[k]}`,'#5fd0c0')}
function premioOuro(n){const v=Math.round(n*(1+(p.ouroExtra||0)));arsenal.ouro+=v;gravar();texto(p.x,p.y-46,`+${v} ouro`,'#ffd166')}
function premioItem(maxRar){
  const faixa=matDoAndar(andar),pool=Object.values(ITENS).filter(i=>i.boss===faixa&&i.rar<=Math.min(2,maxRar)&&!(i.id in arsenal.itens));
  if(!pool.length){premioMaterial(2);return}
  const it=pool[Math.floor(Math.random()*pool.length)];arsenal.itens[it.id]=0;gravar();texto(p.x,p.y-62,'Item: '+it.nome,COR_RAR[it.rar]);bip(880,.3,'triangle',.07);
}
function abrirBau(b){
  faiscas(b.x,b.y,'#ffd166',24);bip(700,.2,'triangle');premioOuro(20+andar*5);premioMaterial(b.rico?5:2);
  if(b.rico){arsenal.secretas++;arsenal.memorias++;gravar();texto(p.x,p.y-80,'+1 Memória','#c77dff');premioItem(2);if(arsenal.secretas>=10)conquistar('carto');
    const pistas=['"Quem vence seis guarda uma máscara de cada um."','"O relógio só abre a quem chega ao sétimo sem beber."','"Caia três vezes no mesmo lugar e alguém se levantará."'];
    textos.push({x:W/2,y:H-70,s:pistas[arsenal.secretas%3],cor:'#f4ecdc',v:5})}
  else{
    if(Math.random()<.35)premioItem(1);
    if(andar>1&&Math.random()<.3)for(let i=0;i<5;i++)zona(null,{x:b.x+Math.cos(i*1.26)*90,y:b.y+Math.sin(i*1.26)*90,r:45,av:.9,dano:12+andar,nome:'armadilha do baú'});
  }
}
function atualizarSala(dt){
  const c=corrida,s=c.sala;
  if(s.bau&&dist(p,s.bau)<p.r+22){abrirBau(s.bau);s.bau=null}
  if(s.ponto&&dist(p,s.ponto)<p.r+26){const t=s.ponto.tipo;s.ponto=null;usarPonto(t);return}
  if(s.tipo==='desafio'&&!s.feita){
    s.t-=dt;s.onda-=dt;
    if(s.onda<=0&&inimigos.length<7){s.onda=6;monstrosDaSala(2)}
    if(s.t<=0){inimigos=[];tiros=[];zonas=[];s.feita=true;arsenal.memorias++;premioMaterial(4);texto(p.x,p.y-60,'DESAFIO CUMPRIDO +1 Memória','#4f9dff')}
    return;
  }
  if(!s.feita){
    if(inimigos.length||s.bau||s.ponto)return;
    s.feita=true;tiros=[];
    if(s.tipo==='elite'){premioOuro(30+andar*5);premioMaterial(3);if(Math.random()<.3)premioItem(2)}
    if(s.sino){s.sino=false;premioOuro(2*(25+andar*5))}
  }
  if(!s.portas){
    if(c.passo+1>=c.mapa.mapa.length&&!(c.racha?.aberta)){c.salasFeitas=true;return}
    const tipos=c.passo+1<c.mapa.mapa.length?[...c.mapa.mapa[c.passo+1]]:['combate'];
    const ultimo=c.passo+1>=c.mapa.mapa.length;
    s.portas=ultimo?[{tipo:'seguir',x:W/2,y:100}]:tipos.map((tipo,i)=>({tipo,x:W/2+(tipos.length>1?(i?170:-170):0),y:100}));
    if(c.racha?.aberta)s.portas.push({tipo:'secreta',x:c.racha.x<W/2?100:W-100,y:c.racha.y});
    bip(880,.25,'sine',.05);
  }
  for(const q of s.portas)if(dist(p,q)<34){
    if(q.tipo==='secreta'){c.racha=null;entrarSala('secreta');c.passo=c.passo}
    else if(q.tipo==='seguir')c.salasFeitas=true;
    else{c.passo++;entrarSala(q.tipo)}
    return;
  }
}
function quebrarParede(){
  const r=corrida.racha;
  if(r&&!r.aberta&&dist(p,r)<150){r.aberta=true;faiscas(r.x,r.y,'#f4ecdc',30);texto(clamp(r.x,90,W-90),r.y-40,'PASSAGEM SECRETA!','#ffd166');if(corrida.sala?.portas)corrida.sala.portas=null}
}

// ---------- pontos e eventos ----------
function escolha(titulo,texto_,opcoes){
  estado='evento';for(const k in teclas)teclas[k]=false;
  mostrar(`<h2>${titulo}</h2><p>${texto_}</p><div class="cartas">${opcoes.map((o,i)=>`<button data-o="${i}" ${o[2]===false?'disabled style="opacity:.45"':''}>${o[0]}</button>`).join('')}</div>`);
  clicar('[data-o]',d=>{jogar();opcoes[+d.o][1]?.()});
}
const extra=(dano,vida=0)=>{p.extra=p.extra||{dano:0,max:0};p.extra.dano+=dano;p.extra.max+=vida;p.dano+=dano;p.max+=vida;p.hp=clamp(p.hp,1,p.max)};
const cura=f=>{const v=Math.round(p.max*f*(corrida.asc>=2?.65:1)*(p.mCura||1));p.hp=Math.min(p.max,p.hp+v);texto(p.x,p.y-24,'+'+v,'#5fd0c0')};
function usarPonto(t){
  if(t==='fonte'){for(const h of vivosH()){usar(h);cura(.4)}principal();return}
  if(t==='forja')return escolha('Forja do andar','Um aprimoramento que dura até o fim desta subida.',[['+5 de dano',()=>extra(5)],['+25 de vida máxima',()=>{extra(0,25);p.hp+=25}]]);
  if(t==='mercador')return loja();
  const eventos=[
    ['Altar rachado','Ele pede parte da sua vida em troca de força.',[['Oferecer 20% da vida máxima por +8 de dano',()=>extra(8,-Math.round(p.max*.2))],['Ir embora']]],
    ['Viajante ferido','Ele conhece os atalhos, mas precisa de uma poção.',[['Dar 1 poção e saber de uma sala secreta',()=>{p.pocoes--;corrida.revelar=1;texto(p.x,p.y-30,'O próximo andar tem sala secreta','#ffd166')},p.pocoes>0],['Recusar']]],
    ['Baú que respira','Há algo dentro. Talvez com dentes.',[['Abrir',()=>{if(Math.random()<.5){premioOuro(60+andar*8);premioItem(2)}else{elite();corrida.sala.feita=false;corrida.sala.tipo='elite';corrida.sala.portas=null}}],['Deixar fechado']]],
    ['Sino distante','Quem atender enfrenta mais inimigos.',[['Atender: onda extra por ouro dobrado',()=>{monstrosDaSala(4+Math.ceil(andar/2));Object.assign(corrida.sala,{feita:false,sino:true,portas:null,tipo:'combate'})}],['Ignorar']]],
    ['Forja abandonada','Ainda há brasa suficiente para um golpe de martelo.',[['Afiar a lâmina: +6 de dano nesta subida',()=>extra(6)],['Juntar o que sobrou',()=>premioMaterial(4)]]],
    ['Estante que sussurra','Um livro se oferece para ser lido.',[['Ler: +1 Memória, custa 15% da vida atual',()=>{p.hp=Math.max(1,Math.round(p.hp*.85));arsenal.memorias++;gravar()}],['Fechar os ouvidos']]]
  ];
  escolha(...eventos[andar===7?5:Math.floor(Math.random()*5)]);
}
function loja(){
  const comprar=(preco,fn)=>[()=>{arsenal.ouro-=preco;gravar();fn();loja()},arsenal.ouro>=preco];
  const [a,ea]=comprar(40,()=>p.pocoes++),[b,eb]=comprar(120,()=>extra(4));
  escolha('Mercador',`Seu ouro: ${arsenal.ouro}`,[['Poção: 40 de ouro',a,ea],['Pedra de afiar (+4 de dano): 120 de ouro',b,eb],['Sair']]);
}

// ---------- desenho ----------
function desenharSala(){
  const c=corrida,s=c.sala;if(!emMapa()||!s||c.salasFeitas)return;
  if(c.racha){const r=c.racha;g.strokeStyle=r.aberta?'#ffd166':'#0e0b1f';g.lineWidth=5;g.beginPath();g.moveTo(r.x,r.y-44);for(let i=1;i<7;i++)g.lineTo(r.x+(i%2?14:-10),r.y-44+i*14);g.stroke();if(!r.aberta&&dist(p,r)<200)escrever(dicaParede(),clamp(r.x,100,W-100),r.y+66,13,'#f4ecdc','center')}
  if(s.bau){const {x,y}=s.bau;g.fillStyle='#8a5a2b';g.fillRect(x-22,y-14,44,30);g.fillStyle='#ffd166';g.fillRect(x-22,y-18,44,8);g.fillRect(x-4,y-6,8,10)}
  if(s.ponto){const [ic,nome,cor]=SALAS[s.ponto.tipo];circulo(s.ponto.x,s.ponto.y,26+Math.sin(tempo*4)*2,cor);escrever(ic,s.ponto.x,s.ponto.y+9,26,'#1c1835','center');escrever(nome,s.ponto.x,s.ponto.y+50,14,'#f4ecdc','center')}
  if(s.portas)for(const q of s.portas){const [ic,nome,cor]=SALAS[q.tipo]||['▲','Seguir','#5fd0c0'];g.fillStyle='#0e0b1f';g.fillRect(q.x-30,q.y-36,60,66);g.strokeStyle=cor;g.lineWidth=4;g.strokeRect(q.x-30,q.y-36,60,66);escrever(ic,q.x,q.y+8,30,cor,'center');escrever(nome,q.x,q.y+52,14,'#f4ecdc','center')}
}
function desenharHudMapa(){
  const c=corrida;
  if(c.masmorra&&modo!=='eco'&&c.mapa){
    const n=c.mapa.mapa.length;
    if(!inimigos.some(e=>e.boss)){
      for(let i=0;i<n;i++)circulo(W/2+(i-(n-1)/2)*18,H-14,5,i<c.passo||c.salasFeitas?'#5fd0c0':i===c.passo?'#f2a65a':'#4a4178');
      if(c.sala?.tipo==='desafio'&&!c.sala.feita)escrever(`Sobreviva: ${Math.ceil(c.sala.t)} s`,W/2,60,20,'#4f9dff','center');
      if(c.mapa.secreta>=0&&arsenal.arvore.caminho>=5)escrever('✦ há uma sala secreta neste andar',W-18,H-16,12,'#ffd166','right');
    }
    if(c.asc)escrever('Ascensão '+['','I','II','III','IV','V'][c.asc],W-18,54,13,'#ff5d8f','right');
  }
  if(arsenal.titulo)escrever(arsenal.titulo,18,H-16,13,'#ffd166');
}

// ---------- telas novas ----------
function iniciarSubida({forte=0,diario=false}={}){
  const hoje=Number(new Date().toLocaleDateString('sv').replaceAll('-',''));
  modo='torre';p=vestirClasse(prepararMasmorra(novoHeroi()));
  corrida={feitos:[],masmorra:true,asc:forte||diario?0:arsenal.ascEscolhida||0,semente:diario?hoje:Math.floor(Math.random()*1e9),diario:diario&&hoje,forte,tempo:0};
  andar=forte||1;
  if(forte){const n=forte-1;p.nivel=1+Math.floor(n/2);p.dano+=2.5*n;p.max+=12*n;p.hp=p.max}
  iniciarAndar();jogar();
}
function continuarSubida(){
  const s=lerSubida();if(!s)return menu();
  modo='torre';p=s.p;corrida=s.corrida;andar=s.andar;
  if(p.perm)p.perm={...p.perm};
  iniciarAndar();jogar();
}
function telaMemorias(){
  estado='menu';
  mostrar(`<h2>Árvore de Memórias</h2><p>Memórias: ${arsenal.memorias}. Ganhe concluindo andares, desafios, segredos e conquistas. Vale na Expedição.</p><button class="principal" id="v">Voltar</button>
  <div class="cartas">${Object.entries(RAMOS).map(([k,[n,d,extra_]])=>{const q=arsenal.arvore[k];return `<div class="it"><b>${n} ${'●'.repeat(q)}${'○'.repeat(5-q)}</b><small>${d}</small><small>${extra_}</small><div class="linha">${q<5?`<button data-r="${k}" ${arsenal.memorias<q+1?'disabled style="opacity:.45"':''}>Avançar (${q+1})</button>`:'<small>Completo</small>'}</div></div>`}).join('')}</div>
  <p>Arte de lâmina do Guerreiro:</p><div class="linha">${Object.entries(ARTES).map(([k,[n,livre]])=>`<button data-a="${k}" class="${arsenal.arte===k?'principal':''}" ${livre()?'':'disabled style="opacity:.45"'}>${n}</button>`).join('')}</div>`);
  $('v').onclick=menu;
  clicar('[data-r]',d=>{subirRamo(d.r);telaMemorias()});
  clicar('[data-a]',d=>{arsenal.arte=d.a;gravar();telaMemorias()});
}
function telaFabrica(){
  estado='menu';
  mostrar(`<h2>Fabricação</h2><p>Ouro ${arsenal.ouro} • ${Object.entries(MATS).map(([k,n])=>`${n} ${arsenal.mats[k]||0}`).join(' • ')}</p><button class="principal" id="v">Voltar</button>
  <div class="cartas">${RECEITAS.map((r,i)=>{const it=ITENS[r[0]];return `<div class="it" ${corRar(it)}><b>${it.nome}</b>${etiqueta(it)}<small>${it.desc}</small><small>${Object.entries(r[1]).map(([k,n])=>`${n} ${nomeMat(k)}`).join(', ')}, ${r[2]} ouro</small><div class="linha">${it.id in arsenal.itens?'<small>Já está no Arsenal</small>':`<button data-f="${i}" ${podeFabricar(r)?'':'disabled style="opacity:.45"'}>Fabricar</button>`}</div></div>`}).join('')}</div>`);
  $('v').onclick=menu;
  clicar('[data-f]',d=>{fabricar(RECEITAS[+d.f]);telaFabrica()});
}
function telaConquistas(){
  estado='menu';const t=titulos();
  mostrar(`<h2>Conquistas</h2><p>${arsenal.conquistas.length} de ${Object.keys(CONQUISTAS).length}</p><button class="principal" id="v">Voltar</button>
  <div class="cartas">${Object.entries(CONQUISTAS).map(([k,[n,c,r]])=>`<div class="it" style="${arsenal.conquistas.includes(k)?'border-color:#f2a65a':'opacity:.65'}"><b>${n}</b><small>${c}</small><small>Recompensa: ${r}</small></div>`).join('')}</div>
  <p>Título exibido na luta:</p><div class="linha">${t.length?['',...t].map(x=>`<button data-t="${x}" class="${(arsenal.titulo||'')===x?'principal':''}">${x||'Nenhum'}</button>`).join(''):'<p>Vença um boss para ganhar o primeiro título.</p>'}</div>`);
  $('v').onclick=menu;
  clicar('[data-t]',d=>{arsenal.titulo=d.t||null;gravar();telaConquistas()});
}
function telaFortes(){
  estado='menu';
  const max=Math.min(10,recorde-1);
  mostrar(`<h2>Andares Fortalecidos</h2><p>Um andar já concluído, com monstros mais fortes e o triplo de material. Sem boss.</p><button class="principal" id="v">Voltar</button>
  <div class="linha">${max>0?Array.from({length:max},(_,i)=>`<button data-n="${i+1}">${i+1}. ${NOMES[i]}</button>`).join(''):'<p>Conclua o andar 1 para liberar.</p>'}</div>`);
  $('v').onclick=menu;clicar('[data-n]',d=>iniciarSubida({forte:+d.n}));
}
function fimForte(){
  estado='fim';premioMaterial(3);
  mostrar(`<h2>Andar ${andar} fortalecido concluído</h2><p>Os materiais já estão guardados.</p><button class="principal" id="m">Menu</button>`);
  $('m').onclick=menu;
}
