"use strict";
// Um monstro próprio por andar. Mesmo formato dos inimigos comuns, com comportamento próprio.
const MONSTROS={
  saltador:{nome:'Saltador de palha',r:14,hp:36,vel:70,dano:10,xp:10,cor:'#e0c062'},
  sanguessuga:{nome:'Sanguessuga',r:13,hp:52,vel:55,dano:9,xp:11,cor:'#7fa84f'},
  badalo:{nome:'Badalo',r:16,hp:55,vel:50,dano:12,xp:13,cor:'#c99a55'},
  cristal:{nome:'Cristal errante',r:15,hp:50,vel:60,dano:10,xp:13,cor:'#bfe9f2'},
  roseira:{nome:'Roseira de lâminas',r:18,hp:65,vel:0,dano:10,xp:14,cor:'#b5485a'},
  fole:{nome:'Fole de geada',r:17,hp:62,vel:55,dano:11,xp:15,cor:'#8fd3ff'},
  livro:{nome:'Livro voraz',r:11,hp:24,vel:120,dano:9,xp:8,cor:'#a06a4a'},
  ventania:{nome:'Ventania',r:16,hp:55,vel:75,dano:10,xp:15,cor:'#d8f0e8'},
  fenda:{nome:'Fenda',r:15,hp:60,vel:40,dano:11,xp:17,cor:'#7b4fd6'},
  arauto:{nome:'Arauto',r:17,hp:80,vel:55,dano:12,xp:20,cor:'#ffd166'}
};
const DO_ANDAR=['saltador','sanguessuga','badalo','cristal','roseira','fole','livro','ventania','fenda','arauto'];

function atualizarMonstro(e,dt,a,d){
  const andarPara=(dir,v=e.vel)=>{e.x+=Math.cos(dir)*v*dt;e.y+=Math.sin(dir)*v*dt};
  switch(e.tipo){
    case 'saltador':
      if(e.pulo>0){e.pulo-=dt;if(e.pulo<=0){e.x=e.alvo.x;e.y=e.alvo.y;if(e.furioso&&!e.encadeou){e.encadeou=true;e.t=.35}else e.encadeou=false}}
      else if(e.t<=0){e.alvo={x:p.x,y:p.y};e.pulo=.8;zona(null,{x:p.x,y:p.y,r:42,av:.8,dano:e.dano,nome:'salto de palha'});e.t=2.6}
      else andarPara(a,e.vel*.6);break;
    case 'sanguessuga':andarPara(a);if(d<p.r+e.r+2)e.hp=Math.min(e.max,e.hp+10*dt);break;
    case 'badalo':andarPara(a);if(e.t<=0&&d<170){zona(null,{x:e.x,y:e.y,r:90,av:.8,dano:e.dano,nome:'anel de choque',cor:'#c99a55'});e.t=2.8}break;
    case 'cristal':andarPara(a+Math.sin(tempo+e.y)*1.2);if(e.t<=0){for(const g_ of e.furioso?[-.25,0,.25]:[0])atirar(e,a+g_,200,e.dano);e.t=2.6}break;
    case 'roseira':if(e.t<=0){const o=rnd(0,1);const n_=e.furioso?16:8;for(let i=0;i<n_;i++)atirar(e,o+i/n_*TAU,150,e.dano);e.t=3.0}break;
    case 'fole':if(d>130)andarPara(a);if(e.t<=0&&d<230){zona(null,{k:'cone',x:e.x,y:e.y,a,ab:.5,r:190,av:.8,dur:.4,dano:e.dano,lento:true,nome:'sopro de geada',cor:'#8fd3ff'});e.t=3.0}break;
    case 'livro':andarPara(a+Math.sin(tempo*5+e.max+e.x*.02)*1.1);break;
    case 'ventania':andarPara(a+1.3,e.vel);if(d<200){const fora=corrida.exp?Math.atan2(p.y-e.y,p.x-e.x):Math.atan2(p.y-H/2,p.x-W/2);p.x=clamp(p.x+Math.cos(fora)*55*dt,30,MW-30);p.y=clamp(p.y+Math.sin(fora)*55*dt,55,MH-30)}break;
    case 'fenda':andarPara(a);if(e.t<=0){
        if(e.invoca&&inimigos.filter(q=>q.invocado).length<3){const q=criar('brasa',e.x+30,e.y);q.invocado=true;q.xp=0;inimigos.push(q)}
        else{e.x=clamp(p.x+rnd(-150,150),40,MW-40);e.y=clamp(p.y+rnd(-150,150),60,MH-40);e.nasce=.6}
        e.invoca=!e.invoca;e.t=3.0}break;
    case 'arauto':if(d<220)andarPara(a+Math.PI);else andarPara(a,e.vel*.5);if(e.t<=0){atirar(e,a,190,e.dano);e.t=2.7}break;
  }
}
const protegido=e=>e.tipo!=='arauto'&&!e.boss&&!e.obj&&inimigos.some(q=>q.tipo==='arauto'&&q.hp>0&&q!==e&&dist(q,e)<160);
function desenharMonstro(e){
  const {x,y,r,tipo}=e,m=MONSTROS[tipo],cor=e.flash>0?'#fff':m.cor;
  g.save();g.globalAlpha=e.nasce>0?Math.max(.1,1-e.nasce):1;
  circulo(x,y+r*.8,r*.8,'rgba(0,0,0,.25)');
  const poli=(n,raio,rot)=>{g.fillStyle=cor;g.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU+rot;g.lineTo(x+Math.cos(a)*raio,y+Math.sin(a)*raio)}g.fill()};
  if(tipo==='saltador'){poli(3,r*1.3,-Math.PI/2)}
  else if(tipo==='sanguessuga'){g.fillStyle=cor;g.beginPath();g.ellipse(x,y,r*1.4,r*.8,Math.sin(tempo*4)*.3,0,TAU);g.fill()}
  else if(tipo==='cristal')poli(4,r*1.2,tempo);
  else if(tipo==='roseira'){poli(10,r*(1+Math.sin(tempo*3)*.08),tempo*.5);circulo(x,y,r*.6,'#3f7a5c')}
  else if(tipo==='livro'){g.fillStyle=cor;g.fillRect(x-r,y-r*.8,r*2,r*1.6);g.fillStyle='#f4ecdc';g.fillRect(x-r+3,y+Math.sin(tempo*14+x)*3,r*2-6,4)}
  else if(tipo==='ventania'){g.strokeStyle=cor;g.lineWidth=3;for(let i=1;i<4;i++){g.beginPath();g.arc(x,y,r*i/3,tempo*6+i,tempo*6+i+4);g.stroke()}}
  else if(tipo==='fenda'){g.fillStyle=cor;g.beginPath();g.ellipse(x,y,r*.6,r*1.3,Math.sin(tempo*2)*.4,0,TAU);g.fill()}
  else if(tipo==='arauto'){poli(5,r,-Math.PI/2);g.strokeStyle='rgba(255,209,102,.3)';g.lineWidth=2;g.beginPath();g.arc(x,y,160,0,TAU);g.stroke()}
  else if(tipo==='escudeiro'){circulo(x,y,r,cor);const a=e.ang||0;g.strokeStyle='#d9a830';g.lineWidth=6;g.beginPath();g.arc(x,y,r+5,a-1.1,a+1.1);g.stroke()}
  else if(tipo==='toupeira'&&e.voando>0){g.fillStyle='#5a4232';g.beginPath();g.ellipse(x,y,r*1.3,r*.8,0,0,TAU);g.fill()}
  else circulo(x,y,r,cor);
  circulo(x-r*.25,y-2,2.5,'#1c1835');circulo(x+r*.25,y-2,2.5,'#1c1835');
  if(e.elite){g.strokeStyle='#ff5d8f';g.lineWidth=3;g.beginPath();g.arc(x,y,r+7,0,TAU);g.stroke()}
  if(protegido(e)){g.strokeStyle='#ffd166';g.lineWidth=2;g.beginPath();g.arc(x,y,r+4,0,TAU);g.stroke()}
  if(e.hp<e.max)barra(x-r,y-r-10,r*2,4,e.hp/e.max,'#e5586e');
  g.restore();
}
