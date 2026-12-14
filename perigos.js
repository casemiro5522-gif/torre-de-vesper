"use strict";
// Conteúdo novo das salas: placas de espinhos, barris explosivos e quatro criaturas.
// Vale para as salas de combate, elite e desafio da masmorra. A Subida clássica não muda.

Object.assign(MONSTROS,{
  gosma:{nome:'Gosma do poço',r:18,hp:58,vel:48,dano:10,xp:10,cor:'#7ed957'},
  bombardeiro:{nome:'Bombardeiro',r:14,hp:40,vel:62,dano:13,xp:14,cor:'#f08a4b'},
  escudeiro:{nome:'Escudeiro oco',r:18,hp:74,vel:46,dano:13,xp:18,cor:'#9aa6c0'},
  toupeira:{nome:'Cavador',r:15,hp:56,vel:135,dano:13,xp:16,cor:'#a9774f'}
});
const EXTRAS=[['gosma',1],['bombardeiro',2],['escudeiro',3],['toupeira',4]];
const extrasDoAndar=()=>EXTRAS.filter(([,a])=>andar>=a).map(([t])=>t);

let perigos=[];
function limparPerigos(){perigos=[]}
function montarPerigos(sala){
  perigos=[];if(!['combate','elite','desafio'].includes(sala))return;
  const livre=(x,y)=>Math.hypot(x-W/2,y-(H-90))>150&&!perigos.some(q=>Math.hypot(q.x-x,q.y-y)<130);
  const por=(k,extra)=>{for(let i=0;i<20;i++){const x=rnd(110,W-110),y=rnd(130,H-120);if(livre(x,y)){perigos.push({k,x,y,...extra});return}}};
  if(andar>=2)for(let i=0;i<Math.min(4,1+Math.floor(andar/3));i++)por('espinhos',{r:44,t:rnd(0,1.5),ciclo:0});
  for(let i=Math.floor(rnd(1,3.6));i>0;i--)por('barril',{r:16,pavio:0});
}
const CICLO=3.6,AVISO_DE=2.1,ATIVO_DE=3;
const fasePlaca=q=>{const u=q.t%CICLO;return u>=ATIVO_DE?2:u>=AVISO_DE?1:0};
const RAIO_EXPLOSAO=110;
function atingido(q){ // algum golpe de herói alcançou o barril?
  for(const m of magias)if(m.k!=='sombra'&&Math.hypot(m.x-q.x,m.y-q.y)<q.r+m.r+4)return true;
  for(const t of tiros)if(t.meu&&Math.hypot(t.x-q.x,t.y-q.y)<q.r+t.r+4)return true;
  if(explosoes.some(e=>!e.feixe&&Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r))return true;
  return vivosH().some(h=>{
    if(!(h.corte>0)||h.classe)return false;
    const d=Math.hypot(q.x-h.x,q.y-h.y);if(d>h.alcance+q.r)return false;
    const a=Math.atan2(q.y-h.y,q.x-h.x)-h.dir;return d<q.r+22||Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.25;
  });
}
function ferirPorPerigo(x,y,r,fracao){
  for(const e of [...inimigos]){
    if(e.obj||e.boss||e.hp<=0||e.nasce>0||e.voando>0||Math.hypot(e.x-x,e.y-y)>r+e.r)continue;
    const d=Math.round(e.max*fracao);e.hp-=d;e.flash=.12;texto(e.x,e.y-e.r,d,'#ffb04d');if(e.hp<=0){principal();morrer(e)}
  }
}
function atualizarPerigos(dt){
  if(!perigos.length)return;
  if(corrida.sala?.feita){perigos=[];return}
  for(const q of perigos){
    if(q.k==='espinhos'){
      q.t+=dt;if(fasePlaca(q)!==2)continue;
      const n=Math.floor(q.t/CICLO);
      for(const h of vivosH())if(Math.hypot(h.x-q.x,h.y-q.y)<q.r){usar(h);machucar(7+andar,'placa de espinhos')}
      principal();
      if(q.ciclo!==n+1){q.ciclo=n+1;ferirPorPerigo(q.x,q.y,q.r,.14);bip(160,.08,'square',.03)}
    }else if(q.pavio>0){
      q.pavio-=dt;
      if(q.pavio<=0){
        q.fora=true;explosoes.push({x:q.x,y:q.y,r:RAIO_EXPLOSAO,v:.35,max:.35});faiscas(q.x,q.y,'#ffb04d',30);tremor=.3;bip(70,.4,'sawtooth',.08);
        for(const h of vivosH())if(Math.hypot(h.x-q.x,h.y-q.y)<RAIO_EXPLOSAO){usar(h);machucar(12+andar,'barril explosivo')}
        principal();ferirPorPerigo(q.x,q.y,RAIO_EXPLOSAO,.65);
      }
    }else if(atingido(q)){q.pavio=.7;texto(q.x,q.y-30,'!','#ff6b4a');bip(500,.15,'square',.04)}
  }
  principal();
  perigos=perigos.filter(q=>!q.fora);
}

// ---------- as quatro criaturas novas ----------
function atualizarExtra(e,dt,a,d){
  const andarPara=(dir,v=e.vel)=>{e.x+=Math.cos(dir)*v*dt;e.y+=Math.sin(dir)*v*dt};
  switch(e.tipo){
    case 'gosma':andarPara(a,e.vel*(1+Math.max(0,Math.sin(tempo*5+e.max))*.9));return true;
    case 'bombardeiro':
      if(d<210)andarPara(a+Math.PI);else if(d>320)andarPara(a);
      if(e.t<=0){const al={x:p.x,y:p.y};zona(null,{x:al.x,y:al.y,r:55,av:1.1,dano:e.dano,nome:'bomba',cor:'#f08a4b'});e.t=rnd(2.6,3.4)}
      return true;
    case 'escudeiro':{
      // vira devagar: dá para contornar o escudo
      if(e.ang===undefined)e.ang=a;const dif_=Math.atan2(Math.sin(a-e.ang),Math.cos(a-e.ang));e.ang+=clamp(dif_,-1.5*dt,1.5*dt);
      andarPara(a);return true}
    case 'toupeira':
      if(e.voando>0){
        e.voando-=dt;andarPara(a);
        if(e.voando<=0||d<30){e.voando=0;e.surge=.6;zona(null,{x:e.x,y:e.y,r:52,av:.6,dano:e.dano,nome:'bote do cavador',cor:'#a9774f'})}
      }else if(e.surge>0){e.surge-=dt}
      else if(e.t<=0){e.voando=2.2;e.t=4.5;faiscas(e.x,e.y,'#a9774f',10)}
      else andarPara(a,e.vel*.35);
      return true;
  }
  return false;
}
function escudoBloqueia(e,fonte){ // o escudeiro resiste a golpes que vêm de frente
  if(e.tipo!=='escudeiro'||fonte==='pet'||e.ang===undefined)return 1;
  const a=Math.atan2(p.y-e.y,p.x-e.x)-e.ang;
  if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>1.1)return 1;
  if(!(e.avisou>tempo)){e.avisou=tempo+1;texto(e.x,e.y-e.r-16,'ESCUDO','#c9d1dc')}
  return .35;
}
function dividir(e){ // a gosma vira duas pequenas
  if(e.tipo!=='gosma'||e.filhote)return;
  for(const lado of [-1,1]){
    const q=criar('gosma',clamp(e.x+lado*26,30,MW-30),e.y);
    Object.assign(q,{filhote:true,r:11,vel:80,nasce:.45,xp:2});q.hp=q.max=e.max*.3;q.dano=e.dano*.7;inimigos.push(q);
  }
}

// ---------- desenho 2D (os avisos também vão para o chão do 3D) ----------
function desenharAvisosPerigos(){
  for(const q of perigos){
    g.save();g.strokeStyle='#e5586e';g.lineWidth=3;
    if(q.k==='espinhos'&&fasePlaca(q)===1){g.globalAlpha=.28;circulo(q.x,q.y,q.r,'#e5586e');g.globalAlpha=.9;g.beginPath();g.arc(q.x,q.y,q.r,0,TAU);g.stroke()}
    if(q.k==='barril'&&q.pavio>0){g.globalAlpha=.22;circulo(q.x,q.y,RAIO_EXPLOSAO,'#ff6b4a');g.globalAlpha=.9;g.beginPath();g.arc(q.x,q.y,RAIO_EXPLOSAO,0,TAU);g.stroke()}
    g.restore();
  }
}
function desenharPerigos(){
  for(const q of perigos){
    if(q.k==='espinhos'){
      const f=fasePlaca(q);g.fillStyle='rgba(20,16,36,.55)';g.fillRect(q.x-q.r*.75,q.y-q.r*.75,q.r*1.5,q.r*1.5);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)circulo(q.x+i*q.r*.4,q.y+j*q.r*.4,f===2?6:2.5,f===2?'#e8ecf4':'#5a5468');
    }else{circulo(q.x,q.y,q.r,q.pavio>0&&Math.floor(tempo*14)%2?'#fff':'#a8562f');g.strokeStyle='#3a3340';g.lineWidth=3;g.beginPath();g.arc(q.x,q.y,q.r*.65,0,TAU);g.stroke()}
  }
  desenharAvisosPerigos();
}
