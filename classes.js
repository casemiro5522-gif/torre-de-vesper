"use strict";
// Classes: etapa 1 (base, nível permanente e Mago de Fogo). O Espadachim é o herói original, sem mudanças.

// ---------- tabela única de números, fácil de ajustar ----------
const CLASSES={
  espadachim:{nome:'Espadachim',papel:'Equilíbrio com a lâmina',barras:[3,3,3]},
  mago:{nome:'Mago de Fogo',papel:'Destruição em área',barras:[5,2,4],vida:-20,cor:'#ff8a3d',elemento:'fogo',basico:'Fagulha',s1:'Bola de Fogo',b1:'Bola',s2:'Explosão Flamejante',b2:'Explosão',
    guia:'As habilidades aquecem: acima de 70 de Calor o dano sobe, em 100 você superaquece.'},
  arqueiro:{nome:'Arqueiro',papel:'Precisão e alcance',barras:[4,2,5],vida:-10,cor:'#8ed16a',basico:'Flecha',s1:'Flecha Perfurante',b1:'Perfurar',s2:'Passo Sombrio',b2:'Passo',
    guia:'As habilidades gastam Foco, que volta mais rápido longe dos inimigos. Ser atingido tira Foco. Tiros de longe causam mais dano.'},
  necromante:{nome:'Necromante',papel:'Servos e maldições',barras:[3,3,3],vida:-10,cor:'#3ddc84',basico:'Raio Sombrio',s1:'Invocar Esqueleto',b1:'Invocar',s2:'Drenar Vida',b2:'Drenar',
    guia:'As habilidades gastam Almas, ganhas ao derrotar inimigos e ao acertar bosses. Até 3 esqueletos; quem sobrevive a 3 salas evolui.'}
};
const NIVEL_S2=3;
const ARQUEIRO={
  flecha:{dano:.65,recarga:.3,vel:760,alcance:460},
  critico:.1,longe:300,bonusLonge:1.15,
  perfurante:{dano:2.6,recarga:2.5,foco:35},
  passo:{dano:1.8,recarga:4,foco:30,raio:90},
  focoPerto:5,focoLonge:14,focoDano:20
};
const NECRO={
  raio:{dano:.65,recarga:.42,vel:480,alcance:340},
  esqueleto:{custo:30,recarga:1,limite:3,vida:.55,dano:.35,vel:150,ataque:.8},
  drenar:{dano:2.2,recarga:5,custo:25,alcance:300,cura:.12},
  almaMorte:12,almaBoss:3,almaMinima:30
};
const MAGO={
  fagulha:{dano:.7,recarga:.38,vel:520,alcance:340},
  bola:{dano:2.4,recarga:3,calor:30,raio:80,vel:420,queima:3},
  explosao:{dano:2.2,recarga:7,calor:35,raio:140},
  queima:.25,            // dano por segundo, em múltiplos do dano
  calorQueda:9,          // por segundo
  calorForte:70,         // acima disso, +20% de dano
  superaquece:2          // segundos sem lançar habilidades
};
const NIVEL_MAX=30;
const xpClasse=l=>150+75*l;
const pontosClasse=l=>l+Math.floor(l/5);

// campos novos, sem apagar o que já foi salvo
if(!arsenal.classes)arsenal.classes={};
for(const k of ['mago','arqueiro','necromante'])if(!arsenal.classes[k])arsenal.classes[k]={nivel:1,xp:0};
if(!CLASSES[arsenal.classe])arsenal.classe='espadachim';

const temClasse=()=>!!p&&!!p.classe;
const ehMago=()=>!!p&&p.classe==='mago';
const ficha=(k=p.classe)=>arsenal.classes[k];
const temS2=()=>ficha().nivel>=NIVEL_S2;

function vestirClasse(h,classe=arsenal.classe){
  const c=CLASSES[classe];if(!c||classe==='espadachim')return h;
  h.classe=classe;h.elClasse=c.elemento||null;h.max+=c.vida;h.hp=h.max;
  h.calor=0;h.superq=0;h.esfria=0;h.cdEsp=0;h.n3=0;h.foco=100;h.almas=60;h.servos=[];
  if(classe==='arqueiro')h.vel*=1.05;
  return h;
}
function ganharXpClasse(xp){
  if(!temClasse()||!xp)return;
  const f=ficha(),c=CLASSES[p.classe];if(f.nivel>=NIVEL_MAX)return;
  f.xp+=xp;
  while(f.nivel<NIVEL_MAX&&f.xp>=xpClasse(f.nivel)){
    f.xp-=xpClasse(f.nivel);f.nivel++;
    texto(p.x,p.y-52,c.nome.toUpperCase()+' NÍVEL '+f.nivel,c.cor);bip(780,.3,'triangle',.06);
    if(f.nivel===NIVEL_S2)texto(p.x,p.y-72,c.s2.toUpperCase()+' LIBERADA','#ffd166');
  }
  if(f.nivel>=NIVEL_MAX)f.xp=0;
  gravar();
}

// ---------- combate do mago ----------
let magias=[],explosoes=[],tinhaInimigos=false;
function limparMagias(){
  magias=[];explosoes=[];tinhaInimigos=false;
  if(p&&p.servos)p.servos.forEach((q,i)=>{q.x=W/2+(i-1)*46;q.y=H-60});
}
const vivos=()=>inimigos.filter(e=>e.hp>0&&!(e.nasce>0)&&!(e.obj&&(e.inquebravel||(e.tipo==='braseiro'&&e.aceso))));
const maisPerto=alc=>vivos().filter(e=>dist(p,e)-e.r<alc).sort((a,b)=>dist(p,a)-a.r-(dist(p,b)-b.r))[0];
const BASICOS={mago:MAGO.fagulha,arqueiro:ARQUEIRO.flecha,necromante:NECRO.raio};
const alcanceBasico=()=>BASICOS[p.classe].alcance+(p.alcance-66)*4;
function mirar(){
  // mouse manda; sem mouse, mira no inimigo mais próximo
  if(mira)return{x:mira.x,y:mira.y};
  const e=maisPerto(alcanceBasico()+80);
  if(e){p.dir=Math.atan2(e.y-p.y,e.x-p.x);return{x:e.x,y:e.y}}
  return{x:p.x+Math.cos(p.dir)*260,y:p.y+Math.sin(p.dir)*260};
}
const bonusCalor=()=>p.calor>=MAGO.calorForte?1.2:1;
function aquecer(n){
  p.calor=Math.min(100,p.calor+n);p.esfria=.8;
  if(p.calor>=100){p.superq=MAGO.superaquece;texto(p.x,p.y-34,'SUPERAQUECEU!','#e5586e');bip(90,.4,'sawtooth',.07)}
}
function podeLancar(cd){
  if(cd>0)return false;
  if(p.superq>0){texto(p.x,p.y-30,'superaquecido','#e5586e');return false}
  return true;
}
function rachaPerto(q,raio){
  const r=corrida.racha;
  if(r&&!r.aberta&&Math.hypot(q.x-r.x,q.y-r.y)<raio){r.aberta=true;faiscas(r.x,r.y,'#f4ecdc',30);texto(clamp(r.x,90,W-90),r.y-40,'PASSAGEM SECRETA!','#ffd166');if(corrida.sala?.portas)corrida.sala.portas=null}
}
const MAGIAS={
  corte(){
    if(p.cdCorte>0)return;
    const f=MAGO.fagulha;p.cdCorte=f.recarga*(1-(p.ritmo||0));p.corte=.16;p.ultima='corte';bip(520,.04,'triangle');
    mirar();const forte=p.combo&&(++p.n3)%3===0?1.6:1;
    magias.push({dono:p,k:'fagulha',x:p.x+Math.cos(p.dir)*18,y:p.y+Math.sin(p.dir)*18,vx:Math.cos(p.dir)*f.vel,vy:Math.sin(p.dir)*f.vel,r:forte>1?8:5,resta:alcanceBasico(),dano:p.dano*f.dano*forte*bonusCalor()});
  },
  arte(){ // Bola de Fogo
    const s=MAGO.bola;if(!podeLancar(p.cdArte))return;
    const alvo=mirar(),a=Math.atan2(alvo.y-p.y,alvo.x-p.x),d=clamp(Math.hypot(alvo.x-p.x,alvo.y-p.y),60,520);
    p.dir=a;p.cdArte=s.recarga*p.arteCd/5;p.ultima='arte';bip(240,.25,'sawtooth',.05);
    if(p.ciclo){p.el={fogo:'geada',geada:'luz',luz:'fogo'}[p.el];texto(p.x,p.y-30,p.el,'#ffd166')}
    magias.push({dono:p,k:'bola',x:p.x,y:p.y,vx:Math.cos(a)*s.vel,vy:Math.sin(a)*s.vel,r:12,resta:mira?d:520,dano:p.dano*s.dano*bonusCalor()});
    rachaPerto(p,150);aquecer(s.calor);
  },
  hab2(){ // Explosão Flamejante
    const s=MAGO.explosao;
    if(!temS2()){texto(p.x,p.y-30,'libera no nível '+NIVEL_S2,'#a89fc4');return}
    if(!podeLancar(p.cdEsp))return;
    p.cdEsp=s.recarga*p.arteCd/5;p.ultima='hab2';p.inv=Math.max(p.inv,.3);tremor=.25;bip(120,.4,'sawtooth',.08);
    const dano=p.dano*s.dano*bonusCalor();
    explosoes.push({x:p.x,y:p.y,r:s.raio,v:.35,max:.35});
    tiros=tiros.filter(t=>t.meu||dist(p,t)>s.raio+10);
    for(const e of [...inimigos])if(dist(p,e)<s.raio+e.r){
      if(e.boss&&e.canal)atordoar(e);
      ferir(e,dano,'arte');
      if(!e.boss&&!e.obj&&e.hp>0){const a=Math.atan2(e.y-p.y,e.x-p.x);e.x+=Math.cos(a)*60;e.y+=Math.sin(a)*60;e.queima=MAGO.bola.queima;e.queimador=p}
    }
    rachaPerto(p,160);
    aquecer(s.calor);
  }
};
function estourar(m){
  const s=MAGO.bola;
  explosoes.push({x:m.x,y:m.y,r:s.raio,v:.3,max:.3});faiscas(m.x,m.y,'#ff8a3d',18);bip(100,.25,'sawtooth',.06);tremor=Math.max(tremor,.12);
  for(const e of [...inimigos])if(Math.hypot(e.x-m.x,e.y-m.y)<s.raio+e.r){ferir(e,m.dano,'arte');if(!e.obj&&e.hp>0&&!(e.nasce>0))e.queima=s.queima;e.queimador=p}
  rachaPerto(m,s.raio+30);
}
function disparar(k,cfg,extra={}){
  const a=p.dir;
  magias.push({dono:p,k,x:p.x+Math.cos(a)*18,y:p.y+Math.sin(a)*18,vx:Math.cos(a)*cfg.vel,vy:Math.sin(a)*cfg.vel,ox:p.x,oy:p.y,...extra});
}
function basico(cfg){
  if(p.cdCorte>0)return false;
  p.cdCorte=cfg.recarga*(1-(p.ritmo||0));p.corte=.16;p.ultima='corte';mirar();
  return p.combo&&(++p.n3)%3===0?1.6:1;
}
function gastar(campo,custo,nome){
  if(p[campo]<custo){texto(p.x,p.y-30,'falta '+nome,'#a89fc4');return false}
  p[campo]-=custo;return true;
}
function trocarElemento(){if(p.ciclo){p.el={fogo:'geada',geada:'luz',luz:'fogo'}[p.el];texto(p.x,p.y-30,p.el,'#ffd166')}}
const FLECHAS={
  corte(){
    const f=ARQUEIRO.flecha,forte=basico(f);if(!forte)return;bip(640,.035,'triangle');
    disparar('flecha',f,{r:forte>1?6:4,resta:alcanceBasico(),dano:p.dano*f.dano*forte});
  },
  arte(){ // Flecha Perfurante: atravessa a linha inteira e interrompe bosses
    const s=ARQUEIRO.perfurante;if(p.cdArte>0||!gastar('foco',s.foco,'Foco'))return;
    mirar();p.cdArte=s.recarga*p.arteCd/5;p.ultima='arte';p.corte=.16;bip(900,.2,'sawtooth',.05);trocarElemento();
    disparar('perfurante',ARQUEIRO.flecha,{r:9,resta:900,dano:p.dano*s.dano,perfura:new Set()});
    rachaPerto(p,150);
  },
  hab2(){ // Passo Sombrio: salto longo que deixa uma sombra explosiva
    const s=ARQUEIRO.passo;
    if(!temS2()){texto(p.x,p.y-30,'libera no nível '+NIVEL_S2,'#a89fc4');return}
    if(p.cdEsp>0||!gastar('foco',s.foco,'Foco'))return;
    p.cdEsp=s.recarga*p.arteCd/5;p.ultima='hab2';p.inv=Math.max(p.inv,.6);bip(200,.25,'sine',.07);
    magias.push({dono:p,k:'sombra',x:p.x,y:p.y,vx:0,vy:0,r:s.raio,t:.7,dano:p.dano*s.dano});
    const [mx,my]=direcaoDe(p);
    const a=Math.hypot(mx,my)>.15?Math.atan2(my,mx):p.dir+Math.PI;
    p.x=clamp(p.x+Math.cos(a)*190,30,W-30);p.y=clamp(p.y+Math.sin(a)*190,55,H-30);
  }
};
function esqueleto(){
  const v=Math.round(p.max*NECRO.esqueleto.vida);
  return{x:clamp(p.x+rnd(-40,40),30,W-30),y:clamp(p.y+rnd(-40,40),55,H-30),r:11,hp:v,max:v,t:0,salas:0,evoluiu:false};
}
const SOMBRAS={
  corte(){
    const f=NECRO.raio,forte=basico(f);if(!forte)return;bip(300,.05,'sine');
    disparar('raio',f,{r:forte>1?9:6,resta:alcanceBasico(),dano:p.dano*f.dano*forte});
  },
  arte(){ // Invocar Esqueleto
    const s=NECRO.esqueleto;if(p.cdArte>0)return;
    if(p.servos.length>=s.limite){texto(p.x,p.y-30,'limite de servos','#a89fc4');return}
    if(!gastar('almas',s.custo,'Almas'))return;
    p.cdArte=s.recarga*p.arteCd/5;p.ultima='arte';bip(150,.3,'square',.05);trocarElemento();
    const q=esqueleto();p.servos.push(q);faiscas(q.x,q.y,'#3ddc84',14);rachaPerto(p,150);
  },
  hab2(){ // Drenar Vida: fere, cura e interrompe
    const s=NECRO.drenar;
    if(!temS2()){texto(p.x,p.y-30,'libera no nível '+NIVEL_S2,'#a89fc4');return}
    if(p.cdEsp>0)return;
    const e=maisPerto(s.alcance);if(!e){texto(p.x,p.y-30,'sem alvo perto','#a89fc4');return}
    if(!gastar('almas',s.custo,'Almas'))return;
    p.cdEsp=s.recarga*p.arteCd/5;p.ultima='hab2';bip(520,.35,'sine',.07);
    if(e.boss&&e.canal)atordoar(e);
    ferir(e,p.dano*s.dano,'arte');
    const c=Math.round(p.max*s.cura*(corrida.asc>=2?.65:1));p.hp=Math.min(p.max,p.hp+c);texto(p.x,p.y-24,'+'+c,'#5fd0c0');
    explosoes.push({feixe:e,dono:p,v:.35,max:.35});
  }
};
const ACOES_CLASSE={mago:MAGIAS,arqueiro:FLECHAS,necromante:SOMBRAS};

// monstros comuns atacam o esqueleto quando ele está mais perto que o herói
function alvoDe(e){
  let alvo=p,md=dist(p,e);
  for(const h of todos())for(const q of h.servos||[]){const d=dist(q,e);if(d<md&&d<200){md=d;alvo=q}}
  return alvo;
}
function atualizarServos(dt){
  const s=NECRO.esqueleto,alvos=vivos().filter(e=>!e.voando);
  for(const q of p.servos){
    const e=alvos.filter(e=>e.hp>0).sort((a,b)=>dist(q,a)-a.r-(dist(q,b)-b.r))[0];
    const dest=e||{x:p.x,y:p.y,r:34},d=dist(q,dest);
    if(d>dest.r+q.r+2){const v=s.vel*(q.evoluiu?1.15:1);q.x+=(dest.x-q.x)/d*v*dt;q.y+=(dest.y-q.y)/d*v*dt}
    q.t-=dt;
    if(e&&d<e.r+q.r+10&&q.t<=0){q.t=s.ataque;ferir(e,p.dano*s.dano*(q.evoluiu?1.5:1),'pet')}
    // dano recebido: contato, projéteis e áreas
    for(const o of inimigos)if(!o.obj&&o.hp>0&&!(o.nasce>0)&&!o.voando&&dist(o,q)<o.r+q.r)q.hp-=(o.dano||10)*dt;
    for(const t of tiros)if(!t.meu&&!t.fora&&dist(t,q)<t.r+q.r){q.hp-=t.dano;t.fora=true}
    for(const z of zonas)if(z.av<=0&&z.dano&&z.k==='circ'&&dist(q,z)<z.r)q.hp-=z.dano*dt;
    if(q.hp<=0){faiscas(q.x,q.y,'#e8e2d0',16);bip(130,.15)}
  }
  p.servos=p.servos.filter(q=>q.hp>0);
}
function evoluirServos(){
  const ha=inimigos.some(e=>!e.obj&&e.hp>0);
  if(tinhaInimigos&&!ha)for(const h of todos())for(const q of h.servos||[]){
    q.salas++;q.hp=Math.min(q.max,q.hp+q.max*.3);
    if(!q.evoluiu&&q.salas>=3){q.evoluiu=true;q.max=Math.round(q.max*1.5);q.hp=q.max;q.r=14;texto(q.x,q.y-24,'EVOLUIU!','#3ddc84')}
  }
  tinhaInimigos=ha;
}
function aoSofrerDano(){if(p.classe==='arqueiro')p.foco=Math.max(0,p.foco-ARQUEIRO.focoDano)}
function aoDerrotar(){if(p.classe==='necromante')p.almas=Math.min(100,p.almas+NECRO.almaMorte)}

function atualizarClasse(dt){
  for(const h of vivosH()){
    if(!h.classe)continue;usar(h);
    p.cdEsp=Math.max(0,p.cdEsp-dt);p.superq=Math.max(0,p.superq-dt);
    if(p.esfria>0)p.esfria-=dt;else p.calor=Math.max(0,p.calor-MAGO.calorQueda*dt);
    if(p.classe==='arqueiro')p.foco=Math.min(100,p.foco+(vivos().some(e=>dist(p,e)-e.r<130)?ARQUEIRO.focoPerto:ARQUEIRO.focoLonge)*dt);
    if(p.classe==='necromante'){if(p.almas<NECRO.almaMinima)p.almas=Math.min(NECRO.almaMinima,p.almas+3*dt);atualizarServos(dt)}
    if(!mira){const e=maisPerto(alcanceBasico()+40);if(e)p.dir=Math.atan2(e.y-p.y,e.x-p.x)}
  }
  evoluirServos();
  for(const m of magias){
    if(m.dono)usar(m.dono);
    if(m.k==='sombra'){
      m.t-=dt;
      if(m.t<=0){m.fora=true;explosoes.push({x:m.x,y:m.y,r:m.r,v:.3,max:.3,cor:'#8ed16a'});for(const e of [...inimigos])if(dist(m,e)<m.r+e.r)ferir(e,m.dano,'arte')}
      continue;
    }
    const passo=Math.hypot(m.vx,m.vy)*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.resta-=passo;
    const alvo=vivos().find(e=>!e.voando&&Math.hypot(e.x-m.x,e.y-m.y)<e.r+m.r);
    const fim=m.resta<=0||m.x<12||m.x>W-12||m.y<40||m.y>H-12;
    if(m.k==='bola'){
      if(Math.random()<.7)parts.push({x:m.x,y:m.y,vx:rnd(-40,40),vy:rnd(-40,40),v:.25,cor:'#ff8a3d'});
      if(alvo||fim){m.fora=true;estourar(m)}
    }else if(m.k==='perfurante'){
      for(const e of vivos())if(!e.voando&&!m.perfura.has(e)&&Math.hypot(e.x-m.x,e.y-m.y)<e.r+m.r){m.perfura.add(e);if(e.boss&&e.canal)atordoar(e);ferir(e,m.dano,'arte')}
      if(fim)m.fora=true;
    }else{
      if(alvo){
        m.fora=true;let d=m.dano;
        if(m.k==='flecha'){
          if(Math.hypot(alvo.x-m.ox,alvo.y-m.oy)>ARQUEIRO.longe)d*=ARQUEIRO.bonusLonge;
          if(Math.random()<ARQUEIRO.critico){d*=2;texto(alvo.x,alvo.y-alvo.r-18,'CRÍTICO','#ffd166')}
        }
        if(m.k==='raio'&&alvo.boss)p.almas=Math.min(100,p.almas+NECRO.almaBoss);
        ferir(alvo,d,'corte');
      }else if(fim)m.fora=true;
    }
  }
  magias=magias.filter(m=>!m.fora);
  for(const e of [...inimigos]){
    if(!(e.queima>0)||e.hp<=0||e.obj)continue;
    e.queima-=dt;if(e.invul>0||e.voando>0)continue;
    if(e.queimador)usar(e.queimador);
    let d=p.dano*MAGO.queima*dt;if(e.boss)d*=multiplicador(e,'queima');
    e.hp-=d;if(Math.random()<dt*14)parts.push({x:e.x+rnd(-e.r,e.r)*.7,y:e.y,vx:0,vy:-50,v:.4,cor:'#ffb04d'});
    if(e.hp<=0)morrer(e);
  }
  for(const q of explosoes)q.v-=dt;explosoes=explosoes.filter(q=>q.v>0);
  principal();
}

// ---------- desenho ----------
function desenharMago(){
  const {x,y,dir}=p;
  circulo(x,y+13,12,'rgba(0,0,0,.3)');
  if(p.inv>0&&Math.floor(tempo*16)%2)g.globalAlpha=.45;
  g.fillStyle=arsenal.conquistas.includes('coroa')?'#d9a830':'#8f2b22';g.beginPath();g.moveTo(x-Math.cos(dir)*25,y-Math.sin(dir)*25);g.arc(x,y,p.r,dir+1.8,dir-1.8+TAU);g.fill();
  circulo(x,y,p.r-1,'#c8452f');circulo(x+Math.cos(dir)*4,y+Math.sin(dir)*4,7,'#f4d9b5');
  g.fillStyle='#8f2b22';g.beginPath();g.moveTo(x-15,y-8);g.lineTo(x+2,y-32);g.lineTo(x+15,y-8);g.fill();
  g.fillStyle='#f2a65a';g.fillRect(x-18,y-10,36,4);
  const a=dir+(p.corte>0?.35:.95),ox=x+Math.cos(a)*27,oy=y+Math.sin(a)*27;
  g.strokeStyle='#d9a860';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x+Math.cos(a)*10,y+Math.sin(a)*10);g.lineTo(ox,oy);g.stroke();
  circulo(ox,oy,7+Math.sin(tempo*9)*1.5,'rgba(255,138,61,.55)');circulo(ox,oy,4,'#ffd166');
  g.globalAlpha=1;
  if(p.calor>=MAGO.calorForte){g.strokeStyle=p.superq>0?'#e5586e':'rgba(255,138,61,.8)';g.lineWidth=2;g.beginPath();g.arc(x,y,21+Math.sin(tempo*14)*2,0,TAU);g.stroke()}
}
function desenharArqueiro(){
  const {x,y,dir}=p;
  circulo(x,y+13,12,'rgba(0,0,0,.3)');
  if(p.inv>0&&Math.floor(tempo*16)%2)g.globalAlpha=.45;
  g.fillStyle=arsenal.conquistas.includes('coroa')?'#d9a830':'#35612f';g.beginPath();g.moveTo(x-Math.cos(dir)*25,y-Math.sin(dir)*25);g.arc(x,y,p.r,dir+1.8,dir-1.8+TAU);g.fill();
  circulo(x,y,p.r-1,'#4f8a45');circulo(x+Math.cos(dir)*4,y+Math.sin(dir)*4,7,'#f4d9b5');
  g.strokeStyle='#d9a860';g.lineWidth=4;g.lineCap='round';g.beginPath();g.arc(x+Math.cos(dir)*8,y+Math.sin(dir)*8,18,dir-1.15,dir+1.15);g.stroke();
  const puxa=p.corte>0?22:8;
  g.strokeStyle='#f4ecdc';g.lineWidth=1.5;g.beginPath();
  g.moveTo(x+Math.cos(dir)*8+Math.cos(dir-1.15)*18,y+Math.sin(dir)*8+Math.sin(dir-1.15)*18);
  g.lineTo(x+Math.cos(dir)*puxa,y+Math.sin(dir)*puxa);
  g.lineTo(x+Math.cos(dir)*8+Math.cos(dir+1.15)*18,y+Math.sin(dir)*8+Math.sin(dir+1.15)*18);g.stroke();
  g.globalAlpha=1;
}
function desenharNecro(){
  const {x,y,dir}=p;
  circulo(x,y+13,12,'rgba(0,0,0,.3)');
  if(p.inv>0&&Math.floor(tempo*16)%2)g.globalAlpha=.45;
  g.fillStyle=arsenal.conquistas.includes('coroa')?'#d9a830':'#2a1f45';g.beginPath();g.moveTo(x-Math.cos(dir)*26,y-Math.sin(dir)*26);g.arc(x,y,p.r,dir+1.8,dir-1.8+TAU);g.fill();
  circulo(x,y,p.r-1,'#5b3f8f');circulo(x+Math.cos(dir)*4,y+Math.sin(dir)*4,7,'#f4d9b5');
  circulo(x+Math.cos(dir)*6-3,y+Math.sin(dir)*6,1.8,'#3ddc84');circulo(x+Math.cos(dir)*6+3,y+Math.sin(dir)*6,1.8,'#3ddc84');
  const a=dir+(p.corte>0?.35:.95),ox=x+Math.cos(a)*29,oy=y+Math.sin(a)*29;
  g.strokeStyle='#cfc6b0';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x+Math.cos(a)*9,y+Math.sin(a)*9);g.lineTo(ox,oy);g.stroke();
  circulo(ox,oy,6,'#e8e2d0');circulo(ox,oy,2,'#231507');
  g.globalAlpha=1;
}
const DESENHO={mago:desenharMago,arqueiro:desenharArqueiro,necromante:desenharNecro};
function desenharServos(){
  for(const q of heroisVisiveis().flatMap(h=>h.servos||[])){
    const {x,y,r}=q;circulo(x,y+r*.8,r*.8,'rgba(0,0,0,.25)');
    g.strokeStyle='#e8e2d0';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.moveTo(x-r*.6,y+i*4);g.lineTo(x+r*.6,y+i*4);g.stroke()}
    circulo(x,y-6,r*.65,'#e8e2d0');circulo(x-3,y-7,2,'#231507');circulo(x+3,y-7,2,'#231507');
    g.strokeStyle=q.evoluiu?'#3ddc84':'rgba(61,220,132,.45)';g.lineWidth=2;g.beginPath();g.arc(x,y,r+4,0,TAU);g.stroke();
    if(q.hp<q.max)barra(x-r,y-r-12,r*2,3,q.hp/q.max,'#3ddc84');
  }
}
function desenharMagias(){
  desenharServos();
  for(const q of explosoes){
    g.save();g.globalAlpha=q.v/q.max;
    if(q.feixe){g.strokeStyle='#3ddc84';g.lineWidth=7;g.beginPath();const o=q.dono||p;g.moveTo(o.x,o.y);g.quadraticCurveTo((o.x+q.feixe.x)/2,(o.y+q.feixe.y)/2-50,q.feixe.x,q.feixe.y);g.stroke()}
    else{
      const f=1-q.v/q.max,cor=q.cor||'#ff6b4a';
      if(!q.cor){circulo(q.x,q.y,q.r*(.4+.6*f),'rgba(255,138,61,.55)');circulo(q.x,q.y,q.r*(.2+.4*f),'#ffd166')}
      g.strokeStyle=cor;g.lineWidth=4;g.beginPath();g.arc(q.x,q.y,q.r*(.4+.6*f),0,TAU);g.stroke();
    }
    g.restore();
  }
  for(const m of magias){
    if(m.k==='sombra'){circulo(m.x,m.y,15,'rgba(20,14,40,.75)');g.strokeStyle='rgba(142,209,106,.6)';g.lineWidth=2;g.beginPath();g.arc(m.x,m.y,m.r*(1-m.t/.7),0,TAU);g.stroke()}
    else if(m.k==='flecha'||m.k==='perfurante'){
      const a=Math.atan2(m.vy,m.vx),l=m.k==='perfurante'?38:18;
      g.strokeStyle=m.k==='perfurante'?'#8ed16a':'#f4ecdc';g.lineWidth=m.k==='perfurante'?6:3;g.lineCap='round';g.beginPath();g.moveTo(m.x-Math.cos(a)*l,m.y-Math.sin(a)*l);g.lineTo(m.x,m.y);g.stroke();circulo(m.x,m.y,m.r*.7,'#ffd166');
    }else if(m.k==='raio'){circulo(m.x,m.y,m.r+4,'rgba(61,220,132,.3)');circulo(m.x,m.y,m.r,'#5b3f8f');circulo(m.x,m.y,m.r*.5,'#3ddc84')}
    else{circulo(m.x,m.y,m.r+4,'rgba(255,107,74,.4)');circulo(m.x,m.y,m.r,'#ff8a3d');circulo(m.x,m.y,m.r*.5,'#ffe3a0')}
  }
}
const RECURSO={
  mago:()=>[p.calor/100,p.superq>0?'#e5586e':p.calor>=MAGO.calorForte?'#ffd166':'#ff8a3d',MAGO.calorForte/100],
  arqueiro:()=>[p.foco/100,'#8ed16a',ARQUEIRO.perfurante.foco/100],
  necromante:()=>[p.almas/100,'#3ddc84',NECRO.esqueleto.custo/100]
};
function desenharHudClasse(){
  const c=CLASSES[p.classe];
  const cd=(nome,v,x,livre=true)=>escrever(!livre?`${nome}: nv ${NIVEL_S2}`:v>0?`${nome} ${v.toFixed(1)}s`:`${nome} ✓`,x,17,14,!livre?'#6b6292':p.superq>0?'#e5586e':v>0?'#a89fc4':c.cor);
  cd(c.b1,p.cdArte,450);cd(c.b2,p.cdEsp,560,temS2());
  const [f,cor,marca]=RECURSO[p.classe]();
  barra(450,23,200,6,f,cor);g.fillStyle='rgba(244,236,220,.6)';g.fillRect(450+200*marca,22,2,8);
  if(p.hab)escrever(p.cdHab>0?`Hab ${p.cdHab.toFixed(0)}s`:'Hab (U)',665,23,15,p.cdHab>0?'#a89fc4':'#ffd166');
  escrever(`${c.nome.split(' ')[0]} ${ficha().nivel}`,736,23,14,c.cor);
}

// ---------- textos e botões conforme a classe ----------
const dicaInterromper=()=>!temClasse()?': interrompa com a Arte!':p.classe==='arqueiro'?': interrompa com a Perfurante!':temS2()?`: interrompa com ${CLASSES[p.classe].b2}!`:'';
const dicaParede=()=>temClasse()?'parede rachada: use uma habilidade':'parede rachada: use a Arte';
const melhoriaTexto=(i,m)=>temClasse()&&i===3?['Foco longo','O ataque básico alcança mais longe']:temClasse()&&i===4?['Mente afiada','Habilidades recarregam 20% mais rápido']:[m[0],m[1]];
const controlesDe=k=>{const c=CLASSES[k];return k==='espadachim'?'Corte: J, espaço ou clique. Arte: K ou botão direito.':`${c.basico}: J, espaço ou clique. ${c.s1}: 1, K ou botão direito. ${c.s2} (nível ${NIVEL_S2}): 2.`};
function ajustarControles(){
  const c=temClasse()?CLASSES[p.classe]:null,n=a=>document.querySelector(`#botoes [data-a="${a}"]`);
  n('corte').textContent=c?c.basico.split(' ')[0]:'Corte';n('arte').textContent=c?c.b1:'Arte';n('hab2').hidden=!c;if(c)n('hab2').textContent=c.b2;
}

// ---------- seleção de personagem ----------
const svg=corpo=>`<svg viewBox="-70 -80 140 145" width="96" height="100" aria-hidden="true">${corpo}</svg>`;
const rosto='<circle cy="-14" r="23" fill="#f4d9b5"/><circle cx="-8" cy="-14" r="2.6" fill="#231507"/><circle cx="8" cy="-14" r="2.6" fill="#231507"/>';
const tunica=c=>`<circle r="66" fill="${c}" opacity=".25"/><path d="M-50 62 L-32 -2 L0 -18 L32 -2 L50 62Z" fill="${c}"/>`;
const RETRATOS={
  espadachim:svg(tunica('#2f9c92')+rosto+'<path d="M-25 -28 L0 -48 L25 -28Z" fill="#5fd0c0"/><path d="M28 40 L60 -40" stroke="#f4ecdc" stroke-width="7" stroke-linecap="round"/><path d="M22 28 L44 38" stroke="#f2a65a" stroke-width="6" stroke-linecap="round"/>'),
  mago:svg(tunica('#c8452f')+rosto+'<path d="M-38 -28 L4 -78 L38 -28Z" fill="#8f2b22"/><rect x="-42" y="-32" width="84" height="9" rx="4" fill="#f2a65a"/><circle cx="46" cy="6" r="13" fill="#ff8a3d"/><circle cx="50" cy="-10" r="8" fill="#ff8a3d"/><circle cx="45" cy="-21" r="5" fill="#ff8a3d"/><circle cx="46" cy="8" r="6" fill="#ffd166"/>'),
  arqueiro:svg(tunica('#4f8a45')+rosto+'<path d="M-30 -10 L0 -52 L30 -10 L20 -30 L-20 -30Z" fill="#35612f"/><path d="M38 -36 Q72 6 38 50" fill="none" stroke="#d9a860" stroke-width="5"/><path d="M38 -36 L38 50" stroke="#f4ecdc" stroke-width="1.5"/><path d="M-4 10 L60 10" stroke="#f4ecdc" stroke-width="3"/>'),
  necromante:svg(tunica('#5b3f8f')+'<circle cy="-14" r="23" fill="#f4d9b5"/><path d="M-32 8 L-30 -36 L0 -52 L30 -36 L32 8 L20 -16 L0 -36 L-20 -16Z" fill="#2a1f45"/><circle cx="-8" cy="-14" r="3.5" fill="#3ddc84"/><circle cx="8" cy="-14" r="3.5" fill="#3ddc84"/><path d="M46 60 L46 -30" stroke="#cfc6b0" stroke-width="5"/><circle cx="46" cy="-40" r="12" fill="#e8e2d0"/>')
};
function telaPersonagem(){
  estado='menu';
  const atual=arsenal.classe;
  const rodape=k=>{
    if(k==='espadachim')return 'O herói original, com a Árvore de Memórias';
    const f=ficha(k);
    return `Nível ${f.nivel}${f.nivel<NIVEL_MAX?` • ${Math.floor(f.xp)}/${xpClasse(f.nivel)} XP`:''}<br>Pontos guardados para a árvore: ${pontosClasse(f.nivel)}`;
  };
  const nomes=['Dano','Defesa','Alcance'];
  mostrar(`<h2>Escolha seu personagem</h2>
  <div class="cartas herois">${Object.entries(CLASSES).map(([k,c])=>`<button data-c="${k}" class="${k===atual?'escolhido':''}">${em3d()?R3D.retrato(k):RETRATOS[k]}<b>${c.nome}</b><small>${c.papel}</small>${c.barras.map((v,i)=>`<span class="atr">${nomes[i]} <i>${'■'.repeat(v)}<u>${'■'.repeat(5-v)}</u></i></span>`).join('')}<small class="rod">${rodape(k)}</small></button>`).join('')}</div>
  <p>${controlesDe(atual)} ${CLASSES[atual].guia||''} A Subida clássica é sempre com o Espadachim.</p>
  <button class="principal" id="v">Pronto</button>`);
  $('v').onclick=menu;
  clicar('[data-c]',d=>{arsenal.classe=d.c;gravar();telaPersonagem();$('v').scrollIntoView({block:'nearest'})});
}
