"use strict";
// Motor de bosses. Cada boss é uma ficha; o motor cuida de avisos, fases, fúria e interrupção.
let zonas=[],rastro=[];
const ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const difAng=a=>Math.atan2(Math.sin(a),Math.cos(a));
const dentro=(x,y)=>({x:clamp(x,50,W-50),y:clamp(y,80,H-50)});

// ---------- peças ----------
function zona(b,o){
  const min=b&&b.def.cat==='final'&&b.fase===2?.4:.5;
  const z={k:'circ',x:0,y:0,r:60,a:0,ab:.6,w:40,len:600,av:.8,dur:.18,dano:18,nome:'ataque',...o};
  if(corrida.asc>=3)z.av*=.85;
  if(z.dano)z.av=Math.max(min,z.av);
  z.av0=z.av;zonas.push(z);return z;
}
function tiro(b,a,v,o={}){tiros.push({x:b.x,y:b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,v,r:7,dano:12,nome:'projétil',...o})}
const depois=(b,t,fn)=>b.fila.push({t,fn});
function canal(b,nome,t,fn){b.canal={nome,t,fn}}
function invocar(b,tipo,x,y){
  if(inimigos.filter(e=>e.invocado&&e.hp>0).length>=4)return;
  const q=dentro(x,y),e=criar(tipo,q.x,q.y);e.invocado=true;e.xp=0;e.hp=e.max=Math.round(e.max*.7);inimigos.push(e);
}
function objeto(tipo,x,y,o={}){const e={obj:true,tipo,x,y,r:18,hp:40,dano:0,xp:0,flash:0,nasce:0,...o};e.max=e.hp;inimigos.push(e);return e}
const objetos=t=>inimigos.filter(e=>e.obj&&e.tipo===t&&e.hp>0);
function investir(b,av,vel=520,dur=.55,dano=18){
  const a=ang(b,p);
  zona(b,{k:'linha',x:b.x,y:b.y,a,len:vel*dur,w:b.r*2,av,dano:0});
  depois(b,Math.max(.5,av),()=>{b.corrida={vx:Math.cos(a)*vel,vy:Math.sin(a)*vel,t:dur,dano}});
}
function atordoar(b,t=2){b.canal=null;b.fila=[];b.corrida=null;b.atord=t;zonas=zonas.filter(z=>z.fixa);texto(b.x,b.y-b.r-20,'ATORDOADO!','#ffd166');bip(990,.3,'triangle',.07)}

// ---------- ataques ----------
const ATK={
  investida(b){investir(b,.8);return 1.8},
  triplice(b){for(let i=0;i<3;i++)depois(b,i*.8,()=>investir(b,.55,620,.34,15));return 3.2},
  anel(b){
    const brecha=ang(b,p)+rnd(-.9,.9);zona(b,{k:'cone',x:b.x,y:b.y,a:brecha,ab:.35,r:110,av:.7,dano:0,cor:'#5fd0c0'});
    depois(b,.7,()=>{for(let i=0;i<28;i++){const a=i/28*TAU;if(Math.abs(difAng(a-brecha))>.42)tiro(b,a,165,{dano:13,nome:'onda em anel'})}});return 2.2},
  badalada(b){canal(b,'Badalada',1.6,()=>{zona(b,{x:b.x,y:b.y,r:230,av:.5,dano:24,nome:'badalada'})});return 3},
  sinos(b){for(let i=0;i<5;i++){const q=i?dentro(rnd(50,W-50),rnd(80,H-50)):p;zona(b,{x:q.x,y:q.y,r:55,av:.9+i*.15,dano:17,nome:'sino em queda'})}return 2},
  martelada(b){zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:.65,r:230,av:.85,dano:24,nome:'martelada'});return 1.8},
  estilhacos(b){depois(b,.6,()=>{const a=ang(b,p);for(let i=-3;i<=3;i++)tiro(b,a+i*.22,240,{dano:12,nome:'estilhaço'})});return 1.8},
  gelo(b){for(let i=0;i<3;i++){const q=i?dentro(rnd(50,W-50),rnd(80,H-50)):p;zona(null,{x:q.x,y:q.y,r:70,av:.6,dur:6,dano:0,lento:true,cor:'#8fd3ff'})}return 1.6},
  laminas(b){depois(b,.6,()=>{for(const s of [-1,1])tiro(b,ang(b,p)+s*.7,300,{dano:15,r:12,volta:1.1,nome:'lâmina voadora'})});return 2.2},
  nevasca(b){
    const bs=objetos('braseiro');if(!bs.some(o=>o.aceso)&&bs[0])bs[0].aceso=true;
    const seguras=bs.filter(o=>o.aceso).map(o=>({x:o.x,y:o.y,r:85})),longe=Math.min(...seguras.map(s=>dist(p,s)-s.r)),av=Math.max(2.4,longe/(p.vel*.8)+.8);
    zona(b,{k:'tudo',av,dano:26,nome:'nevasca',seguras});return av+1.6},
  guardas(b){depois(b,.6,()=>{invocar(b,'brasa',b.x-90,b.y+20);invocar(b,'brasa',b.x+90,b.y+20);if(b.fase)invocar(b,'couraca',b.x,b.y+90)});return 1.8},
  circulos(b){for(let i=0;i<4;i++){const q=i?dentro(p.x+rnd(-200,200),p.y+rnd(-160,160)):p;zona(b,{x:q.x,y:q.y,r:60,av:.85,dano:19,nome:'magia negra',cor:'#9b4dca'})}return 1.9},
  correntes(b){for(let i=0;i<2;i++){const de={x:i?W-20:20,y:rnd(80,H-60)},q={x:p.x+rnd(-50,50),y:p.y+rnd(-50,50)};zona(b,{k:'linha',x:de.x,y:de.y,a:ang(de,q),len:1100,w:30,av:.9,dano:17,nome:'corrente'})}return 1.8},
  sacrificio(b){
    if(!inimigos.some(e=>e.invocado))return ATK.guardas(b);
    canal(b,'Sacrifício',2.4,()=>{for(const e of inimigos)if(e.invocado&&e.hp>0){e.hp=0;b.hp=Math.min(b.max*.5,b.hp+b.max*.04);faiscas(e.x,e.y,'#9b4dca',12)}});return 3.5},
  teia(b){depois(b,.5,()=>{zona(null,{x:p.x,y:p.y,r:65,av:.5,dur:5,dano:0,lento:true,cor:'#eee'});tiro(b,ang(b,p),230,{dano:11,nome:'cuspe de teia',lento:2})});return 1.5},
  ovos(b){for(let i=0;i<2;i++){const q=dentro(b.x+rnd(-180,180),b.y+rnd(-60,160));if(objetos('ovo').length<3)objeto('ovo',q.x,q.y,{hp:30,r:13,choca:5})}return 1.6},
  bote(b){const x=p.x,y=p.y;zona(b,{x,y,r:75,av:.85,dano:20,nome:'bote'});depois(b,.85,()=>{b.x=x;b.y=y});return 1.9},
  teleporte(b){const q=dentro(p.x+rnd(-170,170),p.y+rnd(-140,140));zona(b,{x:q.x,y:q.y,r:60,av:.75,dano:17,nome:'aparição em fumaça',cor:'#888'});depois(b,.75,()=>{b.x=q.x;b.y=q.y});return 1.6},
  chamas(b){const a=ang(b,p);for(let i=1;i<7;i++)zona(b,{x:b.x+Math.cos(a)*i*75,y:b.y+Math.sin(a)*i*75,r:36,av:.6+i*.08,dur:2.5,dano:13,nome:'rastro de fogo',cor:'#ff8a3d'});return 1.8},
  elmo(b){depois(b,.6,()=>tiro(b,ang(b,p),340,{dano:19,r:15,volta:1,nome:'elmo em chamas'}));return 2},
  mordida(b){zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:.8,r:120,av:.65,dano:19,nome:'mordida'});return 1.4},
  moedas(b){depois(b,.55,()=>{const a=ang(b,p);for(let i=-4;i<=4;i++)tiro(b,a+i*.17,210,{dano:10,nome:'moedas',cor:'#ffd166'})});return 1.7},
  copia(b){
    const u=p.ultima||'corte';texto(b.x,b.y-b.r-16,'copiou: '+(temClasse()?{arte:CLASSES[p.classe].s1,hab2:CLASSES[p.classe].s2,esquiva:'esquiva',pocao:'poção',corte:CLASSES[p.classe].basico,hab:'habilidade'}:{arte:'Arte',esquiva:'esquiva',pocao:'poção',corte:'corte',hab:'habilidade'})[u],'#ffd166');
    if(temClasse()&&u==='arte')zona(b,{x:p.x,y:p.y,r:80,av:1,dano:22,nome:CLASSES[p.classe].s1+' (cópia)',cor:CLASSES[p.classe].cor});
    else if(temClasse()&&u==='corte')depois(b,.6,()=>{for(let i=-1;i<=1;i++)tiro(b,ang(b,p)+i*.18,300,{dano:12,nome:CLASSES[p.classe].basico+' (cópia)',cor:CLASSES[p.classe].cor})});
    else if(u==='hab2')zona(b,{x:b.x,y:b.y,r:150,av:1,dano:22,nome:'habilidade copiada',cor:'#ff8a3d'});
    else if(u==='arte'||u==='hab')zona(b,{x:b.x,y:b.y,r:150,av:1,dano:22,nome:'Arte copiada',cor:'#5fd0c0'});
    else if(u==='esquiva')investir(b,1,700,.3);
    else if(u==='pocao')canal(b,'Poção copiada',1.5,()=>{b.hp=Math.min(b.max,b.hp+b.max*.06)});
    else zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:1.1,r:140,av:1,dano:18,nome:'corte copiado'});return 2.4},
  falsobau(b){const q=dentro(p.x+rnd(-90,90),p.y+rnd(-90,90));zona(b,{x:q.x,y:q.y,r:80,av:1.2,dano:21,nome:'falso baú',cor:'#c8903a'});return 1.6},
  foice(b){zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:1.4,r:170,av:.75,dano:23,nome:'foice em meia-lua'});return 1.6},
  almas(b){for(let i=0;i<2+b.fase;i++){const q=dentro(i%2?60:W-60,rnd(100,H-60));objeto('alma',q.x,q.y,{hp:25,r:12,vel:55+b.fase*18})}return 2},
  sentenca(b){const z=zona(b,{x:p.x,y:p.y,r:85,av:1.5,dano:27,nome:'sentença',segue:true});z.cor='#d33';return 2},
  sopro(b){const a=ang(b,p);canalVisual(b);zona(b,{k:'cone',x:b.x,y:b.y,a,ab:.55,r:520,av:1.3,dano:28,nome:'sopro de fogo',cor:'#ff8a3d',pilar:true});return 2.6},
  cauda(b){zona(b,{x:b.x,y:b.y,r:130,av:.7,dano:20,nome:'golpe de cauda'});return 1.5},
  mergulho(b){b.voando=2;for(let i=0;i<3;i++)depois(b,i*.6,()=>{const x=p.x,y=p.y;zona(b,{x,y,r:80,av:.7,dano:22,nome:'mergulho'});if(i===2)depois(b,.7,()=>{b.x=x;b.y=y;b.voando=0})});return 3},
  solofogo(b){for(let i=0;i<5;i++){const q=dentro(rnd(50,W-50),rnd(100,H-50));zona(b,{x:q.x,y:q.y,r:55,av:1,dur:5,dano:12,nome:'solo em chamas',cor:'#ff8a3d'})}return 2},
  tentaculos(b){for(let i=0;i<3;i++){const x=i?rnd(60,W-60):p.x;zona(b,{k:'linha',x,y:40,a:Math.PI/2,len:H,w:52,av:.9+i*.2,dano:19,nome:'tentáculo'})}return 2},
  succao(b){b.succao=2.5;texto(b.x,b.y+90,'SUCÇÃO!','#ffd166');zona(b,{x:b.x,y:b.y,r:150,av:2.4,dano:27,nome:'mandíbulas'});return 3.2},
  fragmentos(b){for(let i=0;i<7;i++){const q=i<2?{x:p.x+i*70-35,y:p.y}:dentro(rnd(50,W-50),rnd(150,H-50));zona(b,{x:q.x,y:q.y,r:45,av:.8+i*.12,dano:14,nome:'fragmento divino'})}return 2},
  ponteiros(b){for(let i=0;i<2;i++)zona(b,{k:'linha',x:W/2,y:H/2,a:ang({x:W/2,y:H/2},p)+1.1+i*Math.PI,len:600,w:28,av:1.2,dur:3.2,gira:i?.7:.7,dano:17,nome:'ponteiro do relógio',cor:'#d9b45a'});return 4},
  retorno(b){depois(b,.6,()=>{for(let i=0;i<12;i++)tiro(b,i/12*TAU,220,{dano:12,volta:1.3,pausa:.6,nome:'tiro que volta'})});return 2.8},
  passado(b){const pts=rastro.filter((_,i)=>i%5===0);pts.forEach((q,i)=>zona(b,{x:q.x,y:q.y,r:38,av:.8+i*.1,dano:16,nome:'seu caminho de antes',cor:'#d9b45a'}));return 2.4},
  tempo(b){zona(null,{x:p.x,y:p.y,r:120,av:.6,dur:4,dano:0,lento:true,cor:'#d9b45a'});return 1.2},
  ecocorte(b){if(temClasse()){for(let k=0;k<3;k++)depois(b,.5+k*.35,()=>{for(let i=-1;i<=1;i++)tiro(b,ang(b,p)+i*.2,300,{dano:11,nome:'seu próprio ataque',cor:CLASSES[p.classe].cor})});return 2}depois(b,0,()=>investir(b,.55,560,.3,14));depois(b,.9,()=>zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:1.2,r:p.alcance+40,av:.55,dano:17,nome:'seu próprio corte'}));return 2},
  ecoarte(b){if(temClasse()){zona(b,{x:p.x,y:p.y,r:90,av:.9,dano:22,nome:'sua própria habilidade',cor:CLASSES[p.classe].cor});if(temS2())zona(b,{x:b.x,y:b.y,r:150,av:1.3,dano:20,nome:'sua segunda habilidade',cor:CLASSES[p.classe].cor});return 2}zona(b,{x:b.x,y:b.y,r:150,av:.9,dano:22,nome:'sua própria Arte',cor:'#5fd0c0'});return 1.8},
  ecopocao(b){if(b.bebeu||b.hp>b.max*.6)return ATK.ecocorte(b);b.bebeu=true;canal(b,'Poção',1.8,()=>{b.hp=Math.min(b.max,b.hp+b.max*.2)});return 2.5},
  ecoforte(b){for(let i=0;i<3;i++)depois(b,i*.55,()=>zona(b,{x:p.x,y:p.y,r:65,av:.55,dano:16,nome:'sua melhoria mais forte',cor:'#f2a65a'}));return 2.6},
  lancas(b){for(let i=0;i<4;i++){const x=i?rnd(60,W-60):p.x;zona(b,{k:'linha',x,y:40,a:Math.PI/2+rnd(-.15,.15),len:H,w:30,av:.8+i*.15,dano:19,nome:'lança de luz',cor:'#ffd166'})}return 1.9},
  orbes(b){for(let i=0;i<6;i++){const q=i?dentro(p.x+rnd(-260,260),p.y+rnd(-200,200)):p;zona(b,{x:q.x,y:q.y,r:52,av:.8+i*.18,dano:18,nome:'orbe do eclipse',cor:'#c77dff'})}return 2.2},
  crepusculo(b){
    const lista=['anel','martelada','circulos'];b.ciclo=((b.ciclo??-1)+1)%3;
    texto(b.x,b.y-b.r-16,['eco do Sineiro','eco da Ferreira','eco do Rei'][b.ciclo],'#ffd166');return ATK[lista[b.ciclo]](b)},
  furiaeco(b){depois(b,.6,()=>{const o=rnd(0,1);for(let k=0;k<3;k++)for(let i=0;i<5;i++)tiro(b,o+i/5*TAU+k*.25,150+k*40,{dano:11,nome:'eco desperto',cor:'#ff5d8f'})});return 1.8}
};
function canalVisual(b){texto(b.x,b.y-b.r-16,'INSPIRA...','#ff8a3d')}

// ---------- fichas ----------
const F=(ataques,entrar,extra)=>({ataques,entrar,...extra});
const BOSSES={
  aranha:{nome:'Rainha das Aranhas',cat:'comum',andar:2,hp:1400,ref:35,furia:90,r:32,cor:'#8a55c4',fraco:['fogo'],resiste:['geada'],titulo:'Corta-Teias',mov:'perseguir',vel:70,
    fases:[F(['teia','ovos','bote']),F(['bote','teia','ovos','bote'],null,{em:.5})]},
  cavaleiro:{nome:'Cavaleiro Sem Cabeça',cat:'comum',andar:5,hp:2500,ref:50,furia:100,r:28,cor:'#2b2733',fraco:['luz'],resiste:['fogo'],titulo:'Fim da Ronda',mov:'perseguir',vel:85,
    fases:[F(['triplice','teleporte','chamas']),F(['elmo','triplice','teleporte','chamas'],null,{em:.4})]},
  mimico:{nome:'Mímico Ancestral',cat:'comum',andar:8,hp:3900,ref:65,furia:120,r:30,cor:'#a5702e',fraco:['corte'],resiste:['arte'],titulo:'Olho Vivo',mov:'perseguir',vel:75,
    fases:[F(['mordida','copia','moedas']),F(['falsobau','copia','mordida','moedas'],null,{em:.5})]},
  sineiro:{nome:'Sineiro Oco',cat:'andar',andar:3,hp:2400,ref:40,furia:120,r:40,cor:'#b08145',fraco:['arte'],resiste:['corte'],titulo:'Silenciador do Sino',mov:'perseguir',vel:60,
    fases:[F(['investida','anel','badalada']),F(['sinos','investida','anel','badalada'],null,{em:.5})]},
  ferreira:{nome:'Ferreira de Geada',cat:'andar',andar:6,hp:4400,ref:55,furia:150,r:40,cor:'#4f7fb5',fraco:['fogo'],resiste:['geada'],titulo:'Guardião da Forja',mov:'perseguir',vel:62,
    montar(){for(const [x,y] of [[130,170],[W-130,170],[W/2,H-70]])objeto('braseiro',x,y,{fixo:true,aceso:false})},
    fases:[F(['martelada','estilhacos','gelo']),F(['laminas','martelada','gelo','estilhacos'],null,{em:.6}),F(['nevasca','laminas','martelada'],null,{em:.25})]},
  rei:{nome:'Rei Esquecido',cat:'andar',andar:9,hp:6300,ref:70,furia:170,r:36,cor:'#6c3f9e',fraco:['luz'],resiste:['arte'],titulo:'Guardião do Nome',mov:'distancia',vel:65,
    montar(){objeto('estandarte',90,150,{hp:120,fixo:true});objeto('estandarte',W-90,150,{hp:120,fixo:true})},
    fases:[F(['guardas','circulos','correntes']),F(['sacrificio','circulos','correntes','guardas'],null,{em:.5})]},
  carrasco:{nome:'Carrasco das Almas',cat:'lendario',andar:4,hp:6750,ref:45,furia:210,r:34,cor:'#6d7280',fraco:['luz'],resiste:['corte'],titulo:'Sem Sentença',mov:'perseguir',vel:78,
    fases:[F(['almas','foice','sentenca']),F(['almas','foice','investida','sentenca'],null,{em:.66}),F(['almas','sentenca','foice','circulos'],null,{em:.33})]},
  dragao:{nome:'Dragão Adormecido',cat:'lendario',andar:7,hp:9000,ref:60,furia:240,r:52,cor:'#c2413b',fraco:['geada'],resiste:['fogo'],titulo:'Despertador de Dragões',mov:'perseguir',vel:55,
    montar(b){b.dorme=14;for(const [x,y] of [[140,160],[W-140,160],[W/2,90]])objeto('cristal',x,y,{hp:70});for(const [x,y] of [[290,340],[W-290,340]])objeto('pilar',x,y,{fixo:true,r:30,inquebravel:true})},
    fases:[F(['sopro','cauda','investida']),F(['mergulho','sopro','cauda'],null,{em:.66}),F(['solofogo','sopro','mergulho','cauda'],null,{em:.33})]},
  devorador:{nome:'Devorador de Deuses',cat:'lendario',andar:8,hp:10500,ref:70,furia:240,r:95,cor:'#3f7a5c',fraco:[],resiste:[],titulo:'O Indigesto',mov:'parado',vel:0,
    montar(b){b.x=W/2;b.y=120;partes(b,0)},
    fases:[F(['tentaculos','fragmentos','succao']),F(['succao','tentaculos','fragmentos'],b=>partes(b,1),{em:.66}),F(['tentaculos','succao','fragmentos','anel'],b=>partes(b,2),{em:.33})]},
  colecionador:{nome:'Colecionador de Cabeças',cat:'secreto',andar:5,hp:7800,ref:65,furia:200,r:34,cor:'#a84a6f',fraco:['arte'],resiste:[],titulo:'Sem Máscara',mov:'perseguir',vel:74,
    fases:[F(['triplice','teia','moedas'],null,{fraco:['fogo'],resiste:['geada']}),F(['martelada','anel','laminas'],null,{em:.66,fraco:['arte'],resiste:['corte']}),F(['circulos','foice','chamas','correntes'],null,{em:.33,fraco:['luz'],resiste:['arte']})]},
  relojoeiro:{nome:'Relojoeiro Afogado',cat:'secreto',andar:7,hp:7800,ref:65,furia:180,r:34,cor:'#2f8f8a',fraco:['fogo'],resiste:['geada'],titulo:'Dono da Hora',mov:'distancia',vel:70,
    fases:[F(['ponteiros','retorno','passado']),F(['tempo','ponteiros','passado','retorno'],null,{em:.5})]},
  caido:{nome:'Jogador Caído',cat:'secreto',andar:4,hp:0,ref:0,furia:150,r:15,cor:'#8b8b96',fraco:[],resiste:[],titulo:'Quem Se Levantou',mov:'perseguir',vel:120,
    fases:[F(['ecocorte','ecoarte','ecopocao']),F(['ecoforte','ecocorte','ecoarte','ecopocao'],null,{em:.4})]},
  rainha:{nome:'Rainha Vésper',cat:'final',andar:10,hp:13500,ref:75,furia:300,r:40,cor:'#8f3b76',fraco:['corte'],resiste:[],titulo:'Libertador da Torre',mov:'distancia',vel:80,
    fases:[F(['lancas','guardas','investida']),F(['orbes','lancas','teleporte','orbes'],null,{em:.65,fraco:['luz']}),F(['crepusculo','lancas','crepusculo','orbes'],b=>zona(null,{k:'fora',x:W/2,y:H/2+15,r:290,av:2.5,dur:1e9,dano:12,nome:'fim do dia',fixa:true}),{em:.3,fraco:['arte']})]}
};
for(const id in BOSSES)BOSSES[id].id=id;
function partes(b,f){
  for(const e of inimigos)if(e.tipo==='fraco')e.hp=0;
  const pos=[[[-75,-5],[75,-5]],[[-90,55],[0,85],[90,55]],[[0,45]]][f];
  for(const [dx,dy] of pos)objeto('fraco',b.x+dx,b.y+dy,{r:f===2?30:22,hp:1e9,elo:b,nucleo:f===2});
}

// ---------- criação e ciclo ----------
function criarBoss(id,eco){
  const def=BOSSES[id],dpsJog=p.dano*2;
  let hp=id==='caido'?Math.max(2500,p.dano*90*1.8):def.hp*clamp(dpsJog/def.ref,.85,1.25+.07*(corrida.asc||0))*(1+.08*(corrida.asc||0));
  if(eco)hp*=1.4;
  hp*=fatorBoss();
  const b={boss:true,id,def,tipo:'chefe',x:W/2,y:150,r:def.r,hp,max:hp,vel:def.vel,dano:16,xp:80,flash:0,nasce:1,fase:0,i:0,t:1.2,fila:[],canal:null,corrida:null,atord:0,invul:0,tempo:0,eco,semDano:true,extra:eco||corrida.asc>=4,limite:def.furia*(corrida.asc>=5?.7:1)};
  inimigos.push(b);if(def.montar)def.montar(b);return b;
}
function atualizarBoss(b,dt){
  const def=b.def;
  if(b.veneno>0){b.veneno-=dt;b.tv=(b.tv||0)+dt;if(b.tv>.5){b.tv=0;const d=Math.round(p.dano*.12);b.hp-=d;texto(b.x+10,b.y,d,'#9be15d')}}
  if(b.hp<=0)return;
  if(b.dorme>0){b.dorme-=dt;if(b.dorme<=0||b.hp<b.max*.98){b.dorme=0;texto(b.x,b.y-60,'DESPERTOU!','#e5586e');bip(70,.6,'sawtooth',.08);tremor=.6}return}
  b.tempo+=dt;
  const prox=def.fases[b.fase+1];
  if(prox&&b.hp<=b.max*prox.em){
    b.fase++;b.invul=1.5;b.fila=[];b.canal=null;b.corrida=null;b.voando=0;b.succao=0;b.i=0;b.t=1.8;b.atord=0;
    tiros=[];zonas=zonas.filter(z=>z.fixa);tremor=.5;bip(160,.5,'sawtooth',.07);texto(b.x,b.y-b.r-24,'FASE '+(b.fase+1),'#ff5d8f');
    if(prox.entrar)prox.entrar(b);return;
  }
  b.invul-=dt;
  const furia=b.tempo>b.limite;
  if(furia&&!b.avisou){b.avisou=true;texto(b.x,b.y-b.r-30,'FÚRIA!','#e5586e');tremor=.6}
  const rit=furia?1.25:1;
  if(b.atord>0){b.atord-=dt;return}
  if(b.abertura>0){b.abertura-=dt;return} // aberto: parado, levando mais dano
  for(const f of b.fila)f.t-=dt*rit;
  const prontos=b.fila.filter(f=>f.t<=0);b.fila=b.fila.filter(f=>f.t>0);prontos.forEach(f=>f.fn());
  if(b.canal){b.canal.t-=dt*rit;if(b.canal.t<=0){const c=b.canal;b.canal=null;c.fn()}return}
  if(b.voando>0){b.voando-=dt}
  if(b.succao>0){b.succao-=dt;const a=ang(p,b);p.x+=Math.cos(a)*105*dt;p.y+=Math.sin(a)*105*dt}
  if(b.corrida){const c=b.corrida;c.t-=dt;b.x+=c.vx*dt;b.y+=c.vy*dt;if(dist(p,b)<p.r+b.r)machucar(c.dano,def.nome+': investida',b);if(c.t<=0)b.corrida=null}
  else if(!b.fila.length&&b.mov!=='parado'){
    const a=ang(b,p),d=dist(b,p),s=def.mov==='distancia'?(d>280?1:d<180?-.7:0):def.mov==='parado'?0:(d>b.r+30?1:0);
    b.x+=Math.cos(a)*s*b.vel*rit*dt;b.y+=Math.sin(a)*s*b.vel*rit*dt;
  }
  if(def.mov!=='parado'){b.x=clamp(b.x,b.r+15,W-b.r-15);b.y=clamp(b.y,b.r+40,H-b.r-15)}
  b.t-=dt*rit;
  if(b.t<=0&&!b.fila.length&&!b.corrida){
    const lista=def.fases[b.fase].ataques,ex=b.extra?[...lista,'furiaeco']:lista;
    b.t=usarAtaqueChefe(b,ex[b.i++%ex.length])+.25;
  }
}
function atualizarObjetos(dt){
  const b=inimigos.find(e=>e.boss);
  for(const o of inimigos){
    if(!o.obj||o.hp<=0)continue;o.flash-=dt;
    if(o.tipo==='ovo'){o.choca-=dt;if(o.choca<=0){o.hp=0;if(b)invocar(b,'brasa',o.x,o.y)}}
    if(o.tipo==='alma'&&b){const a=ang(o,b);o.x+=Math.cos(a)*o.vel*dt;o.y+=Math.sin(a)*o.vel*dt;
      if(dist(o,b)<b.r){o.hp=0;b.hp=Math.min(b.max,b.hp+b.max*.015);b.vel*=1.04;texto(b.x,b.y-b.r,'+alma','#5fd0c0')}}
  }
}
function atualizarZonas(dt){
  for(const z of zonas){
    if(z.av>0){z.av-=dt;if(z.segue&&z.av>.5){usar(maisPertoDe(z));z.x+=(p.x-z.x)*Math.min(1,dt*3);z.y+=(p.y-z.y)*Math.min(1,dt*3)}continue}
    z.dur-=dt;if(z.gira)z.a+=z.gira*dt;
    for(const h of vivosH()){
    usar(h);let toca=false;
    if(z.k==='circ')toca=dist(p,z)<z.r+p.r*.4;
    else if(z.k==='cone'){const d=dist(p,z);toca=d<z.r&&Math.abs(difAng(ang(z,p)-z.a))<z.ab}
    else if(z.k==='linha'){const cx=Math.cos(z.a),cy=Math.sin(z.a),t=clamp((p.x-z.x)*cx+(p.y-z.y)*cy,0,z.len);toca=Math.hypot(p.x-z.x-cx*t,p.y-z.y-cy*t)<z.w/2+p.r*.4}
    else if(z.k==='fora')toca=dist(p,z)>z.r;
    else toca=!z.seguras.some(s=>dist(p,s)<s.r);
    if(toca&&z.pilar&&objetos('pilar').some(o=>{const d=dist(z,o);return dist(z,p)>d&&Math.abs(difAng(ang(z,p)-ang(z,o)))<Math.atan(o.r/d)+.04}))toca=false;
    if(toca){if(z.lento&&!p.semLento)p.lento=.25;if(z.dano){danoZona=true;machucar(z.dano,z.nome,true);danoZona=false}}
    }
  }
  zonas=zonas.filter(z=>z.av>0||z.dur>0);principal();
}
// dano causado em boss: fraquezas, resistências, escudos
function multiplicador(e,fonte){
  if(!e.boss)return 1+(e.invocado?(p.contra.invocados||0):0);
  const f=e.def.fases[e.fase],fraco=f.fraco||e.def.fraco,res=f.resiste||e.def.resiste;
  let m=1;const tipos=[fonte,p.el,p.elClasse];
  if(tipos.some(t=>fraco.includes(t)))m*=1.3;if(tipos.some(t=>res.includes(t)))m*=.7;
  if(e.id==='rei'&&objetos('estandarte').length)m*=.6;
  if(e.id==='ferreira'&&!objetos('braseiro').some(o=>o.aceso))m*=.7;
  if(e.id==='devorador')m*=.25;
  if(e.hp<e.max*.25)m*=1+(p.contra.execucao||0);
  return m;
}

// ---------- desenho ----------
function desenharZonas(){
  for(const z of zonas){
    const ativo=z.av<=0,cor=z.cor||(z.dano?'#e5586e':'#f4ecdc');
    g.save();g.fillStyle=g.strokeStyle=cor;g.globalAlpha=ativo?.55:.18;
    const prog=ativo?1:1-z.av/z.av0;
    if(z.k==='circ'){circulo(z.x,z.y,z.r,cor);g.globalAlpha=.9;g.lineWidth=2;g.beginPath();g.arc(z.x,z.y,z.r,0,TAU);g.stroke();if(!ativo){g.globalAlpha=.25;circulo(z.x,z.y,z.r*prog,cor)}}
    else if(z.k==='cone'){g.beginPath();g.moveTo(z.x,z.y);g.arc(z.x,z.y,z.r,z.a-z.ab,z.a+z.ab);g.fill();g.globalAlpha=.9;g.lineWidth=2;g.closePath();g.stroke()}
    else if(z.k==='linha'){g.translate(z.x,z.y);g.rotate(z.a);g.fillRect(0,-z.w/2,z.len,z.w);g.globalAlpha=.9;g.lineWidth=2;g.strokeRect(0,-z.w/2,z.len,z.w)}
    else if(z.k==='fora'){g.beginPath();g.rect(0,0,W,H);g.arc(z.x,z.y,z.r,0,TAU,true);g.fill()}
    else{g.beginPath();g.rect(0,0,W,H);for(const s of z.seguras){g.moveTo(s.x+s.r,s.y);g.arc(s.x,s.y,s.r,0,TAU,true)}g.fill();g.globalAlpha=1;for(const s of z.seguras){g.strokeStyle='#5fd0c0';g.lineWidth=4;g.beginPath();g.arc(s.x,s.y,s.r,0,TAU);g.stroke();escrever('SEGURO',s.x,s.y-s.r-8,14,'#5fd0c0','center')}}
    g.restore();
  }
}
function desenharObjeto(o){
  const {x,y,r}=o,f=o.flash>0;
  if(o.tipo==='braseiro'){circulo(x,y,24,'#3a3340');circulo(x,y,15,o.aceso?'#f2a65a':'#6b6478');if(o.aceso){circulo(x,y-6+Math.sin(tempo*12)*2,7,'#ffd166')}else escrever('golpeie',x,y+40,12,'#a89fc4','center')}
  else if(o.tipo==='estandarte'){g.fillStyle=f?'#fff':'#9b4dca';g.fillRect(x-14,y-26,28,40);g.fillStyle='#f4ecdc';g.fillRect(x-17,y-30,4,58)}
  else if(o.tipo==='ovo'){g.fillStyle=f?'#fff':'#efe6ff';g.beginPath();g.ellipse(x,y,10,14,0,0,TAU);g.fill();barra(x-12,y+18,24,3,o.choca/5,'#c77dff')}
  else if(o.tipo==='alma'){circulo(x,y,r+4,'rgba(95,208,192,.3)');circulo(x,y+Math.sin(tempo*6+x)*3,r-3,f?'#fff':'#9df0e3')}
  else if(o.tipo==='cristal'){g.fillStyle=f?'#fff':'#ff8fa0';g.beginPath();g.moveTo(x,y-24);g.lineTo(x+14,y);g.lineTo(x,y+18);g.lineTo(x-14,y);g.fill()}
  else if(o.tipo==='pilar'){circulo(x,y+8,r,'rgba(0,0,0,.3)');circulo(x,y,r,'#8d8598');circulo(x,y,r*.65,'#a9a1b5')}
  else if(o.tipo==='fraco'){circulo(x,y,r+Math.sin(tempo*5)*2,'#ffd166');circulo(x,y,r*.6,f?'#fff':o.nucleo?'#ff5d8f':'#231507')}
  if(!o.inquebravel&&o.hp<o.max&&o.hp<1e8)barra(x-18,y-36,36,4,o.hp/o.max,'#e5586e');
}
function desenharBoss(b){
  const {x,y,r,id}=b,fl=b.flash>0;
  g.save();g.globalAlpha=b.nasce>0?Math.max(.1,1-b.nasce):b.voando>0?.25:1;
  circulo(x,y+r*.75,r*.85,'rgba(0,0,0,.3)');
  const cor=fl?'#fff':b.def.cor,poli=(n,raio,rot=0)=>{g.fillStyle=cor;g.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU+rot;g.lineTo(x+Math.cos(a)*raio,y+Math.sin(a)*raio)}g.fill()};
  if(id==='aranha'){g.strokeStyle=cor;g.lineWidth=4;for(let i=0;i<8;i++){const s=i<4?1:-1,a=(i%4-1.5)*.45,m=Math.sin(tempo*9+i)*4;g.beginPath();g.moveTo(x,y);g.lineTo(x+s*r*1.1,y+a*r-10+m);g.lineTo(x+s*r*1.55,y+a*r*1.8+10);g.stroke()}circulo(x,y,r*.8,cor);circulo(x,y+8,7,'#f2a65a')}
  else if(id==='cavaleiro'){poli(4,r,0);circulo(x,y-r+Math.sin(tempo*10)*2,10,'#ff8a3d');circulo(x,y-r-6,6,'#ffd166')}
  else if(id==='mimico'){g.fillStyle=cor;g.fillRect(x-r,y-r*.7,r*2,r*1.5);g.fillStyle='#1c1835';g.fillRect(x-r,y-4,r*2,12);g.fillStyle='#f4ecdc';for(let i=0;i<6;i++){g.beginPath();g.moveTo(x-r+i*r/3,y-4);g.lineTo(x-r+(i+.5)*r/3,y+8);g.lineTo(x-r+(i+1)*r/3,y-4);g.fill()}}
  else if(id==='caido'){circulo(x,y,r,cor);circulo(x,y-2,7,'#c9c3bd');g.strokeStyle='#ddd';g.lineWidth=4;g.beginPath();g.moveTo(x+12,y);g.lineTo(x+36,y-14);g.stroke()}
  else if(id==='devorador'){circulo(x,y,r+Math.sin(tempo*2)*4,cor);g.strokeStyle=cor;g.lineWidth=16;g.lineCap='round';for(const s of [-1,1])for(let i=0;i<3;i++){g.beginPath();g.moveTo(x+s*60,y+i*25);g.quadraticCurveTo(x+s*(150+i*20),y+i*30+Math.sin(tempo*3+i)*30,x+s*(190+i*25),y+i*55);g.stroke()}}
  else if(id==='dragao'){for(const s of [-1,1]){g.fillStyle='#8f2f33';g.beginPath();g.moveTo(x,y-10);g.lineTo(x+s*r*1.9,y-r*.7+(b.dorme>0?20:Math.sin(tempo*5)*14));g.lineTo(x+s*r,y+r*.4);g.fill()}circulo(x,y,r*.75,cor);circulo(x,y+r*.55,r*.35,cor);if(b.dorme>0)escrever('z z z',x+40,y-50,22,'#f4ecdc')}
  else if(id==='relojoeiro'){circulo(x,y,r,cor);circulo(x,y,r*.75,'#e8dcc0');g.strokeStyle='#231507';g.lineWidth=3;for(const [v,l] of [[1,.65],[.2,.45]]){g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(tempo*v*2)*r*l,y+Math.sin(tempo*v*2)*r*l);g.stroke()}}
  else if(id==='colecionador'){poli(3,r*1.25,-Math.PI/2+Math.PI);for(let i=0;i<3-b.fase;i++){const a=tempo+i*2.1;circulo(x+Math.cos(a)*r*1.3,y+Math.sin(a)*r*.8,10,'#f4ecdc');circulo(x+Math.cos(a)*r*1.3,y+Math.sin(a)*r*.8,3,'#231507')}}
  else if(id==='rainha'){poli(8,r,tempo*.3);g.fillStyle='#ffd166';g.beginPath();g.moveTo(x-22,y-r+4);for(let i=0;i<5;i++){g.lineTo(x-22+i*11,y-r-(i%2?4:18))}g.lineTo(x+22,y-r+4);g.fill()}
  else if(id==='rei'){poli(5,r*1.1,-Math.PI/2);g.fillStyle='#ffd166';g.fillRect(x-16,y-r-12,12,9);g.fillRect(x+4,y-r-10,12,7)}
  else if(id==='carrasco'){poli(3,r*1.25,-Math.PI/2);g.strokeStyle='#e8e8ef';g.lineWidth=5;g.beginPath();g.arc(x+r,y-r*.5,r*.9,-2.4,.2);g.stroke()}
  else if(id==='sineiro'){g.fillStyle=cor;g.beginPath();g.arc(x,y-6,r*.7,Math.PI,0);g.lineTo(x+r,y+r*.7);g.lineTo(x-r,y+r*.7);g.fill();circulo(x+Math.sin(tempo*3)*8,y+r*.75,7,'#5a3f20')}
  else poli(6,r,Math.PI/6);
  if(id!=='mimico'){circulo(x-r*.2,y-4,3,'#f4ecdc');circulo(x+r*.2,y-4,3,'#f4ecdc')}
  g.restore();
  if(b.canal){g.strokeStyle='#ffd166';g.lineWidth=6;g.beginPath();g.arc(x,y,r+16,0,TAU);g.stroke();escrever(b.canal.nome+dicaInterromper(),x,y-r-26,15,'#ffd166','center')}
  else if(b.fila.length){g.strokeStyle='rgba(244,236,220,.7)';g.lineWidth=2;g.setLineDash([5,7]);g.beginPath();g.arc(x,y,r+10,tempo*4,tempo*4+TAU);g.stroke();g.setLineDash([])}
  if(b.atord>0)for(let i=0;i<3;i++)circulo(x+Math.cos(tempo*7+i*2.1)*20,y-r-8+Math.sin(tempo*7+i*2.1)*6,4,'#ffd166');
}
