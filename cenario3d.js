"use strict";
// Cenário 3D com tema por andar. Só enfeite: nada aqui bloqueia movimento nem muda regras.
// Coordenadas 3D: x de -480 a 480, z de -300 (fundo) a 300 (frente).
const CENARIO3D=(({grupo,parte,b})=>{
  // ---------- peças grandes (ficam rente às paredes, fora da área de luta) ----------
  const coluna=(g,cor,topo)=>{b(g,0,6,0,30,12,30,topo);b(g,0,48,0,20,76,20,cor);b(g,0,90,0,30,10,30,topo);for(const y of [30,62])b(g,0,y,0,23,4,23,topo)};
  const caixotes=g=>{b(g,-4,11,0,24,22,24,'#7a5230');b(g,-4,11,13,26,4,1,'#a8703a');b(g,14,8,8,16,16,16,'#8a5a2b');b(g,-2,30,-2,16,16,16,'#8a5a2b')};
  const barril=g=>{b(g,0,15,0,22,30,22,'#6b4326');for(const y of [5,25])b(g,0,y,0,24,4,24,'#3a3340');b(g,0,31,0,18,2,18,'#8a5a2b')};
  const ossos=g=>{b(g,0,5,0,26,9,22,'#cfc6b0');b(g,-6,13,0,12,10,11,'#e8e2d0');b(g,-9,14,6,3,3,1,'#231507');b(g,-3,14,6,3,3,1,'#231507');b(g,11,11,2,4,4,28,'#e8e2d0');b(g,7,3,12,18,4,5,'#e8e2d0')};
  const estatua=g=>{b(g,0,8,0,36,16,30,'#4a4558');b(g,0,32,0,24,32,18,'#8d8598');b(g,0,57,0,18,17,17,'#a9a1b5');b(g,0,70,0,8,9,8,'#8d8598');b(g,0,46,12,5,66,4,'#c9d1dc');b(g,0,62,13,20,4,4,'#d9a860')};
  const bandeira=cor=>g=>{b(g,0,82,0,40,5,6,'#d9a860');b(g,0,55,1,32,50,3,cor);b(g,0,28,1,12,10,3,cor);b(g,0,60,3,12,12,1,'#ffd166')};
  const correntes=g=>{for(let i=0;i<9;i++)b(g,i%2?2:-2,92-i*8,0,i%2?3:7,8,i%2?7:3,'#7d8aa5');b(g,0,18,0,14,10,10,'#4a4558')};
  const teia=g=>{const cor={luz:true,op:.4};for(let i=0;i<6;i++){const f=b(g,0,70,0,74,1.5,1,'#e8ecf4',cor);f.rotation.z=i*Math.PI/6}for(const r of [16,28])for(let i=0;i<8;i++){const a=i/8*Math.PI*2,f=b(g,Math.cos(a)*r,70+Math.sin(a)*r,0,r*.8,1.5,1,'#e8ecf4',cor);f.rotation.z=a+Math.PI/2}b(g,9,58,2,9,8,7,'#2b2433')};
  const casulo=g=>{b(g,0,14,0,16,28,16,'#d8d2e8');b(g,0,31,0,10,8,10,'#efe6ff');b(g,10,6,6,12,12,12,'#cfc8e0')};
  const armas=g=>{b(g,0,14,0,46,6,14,'#6b4326');b(g,0,40,0,46,4,8,'#6b4326');for(const x of [-21,21])b(g,x,25,0,4,50,8,'#6b4326');for(const x of [-10,2,13]){b(g,x,40,6,4,48,2,'#c9d1dc');b(g,x,20,7,12,3,3,'#d9a860')}};
  const sino=g=>{for(const x of [-24,24])b(g,x,40,0,7,80,7,'#6b4326');b(g,0,82,0,62,7,10,'#6b4326');b(g,0,70,0,14,9,14,'#8a6a2a');b(g,0,55,0,26,22,26,'#c99a55');b(g,0,43,0,32,5,32,'#d9b45a');b(g,0,37,0,6,9,6,'#5a3f20')};
  const bigorna=g=>{b(g,0,9,0,20,18,18,'#3a3340');b(g,0,22,0,34,9,18,'#5a6580');b(g,22,23,0,12,5,8,'#7d8aa5');b(g,-6,30,0,6,6,20,'#6b4326');b(g,-6,30,10,12,12,8,'#9aa6c0')};
  const forno=g=>{b(g,0,26,0,46,52,30,'#4a3b3b');b(g,0,20,16,26,26,2,'#0e0b1f');b(g,0,15,17,20,14,2,'#ff6b2a',{luz:true});b(g,0,12,18,10,9,2,'#ffd166',{luz:true});b(g,0,66,-4,18,30,18,'#3a2f2f')};
  const roseiral=g=>{b(g,0,12,0,32,24,24,'#2f5f47');b(g,8,28,0,20,14,18,'#3f7a5c');for(const [x,y] of [[-10,24],[12,36],[2,16],[-6,34]]){b(g,x,y,13,8,8,5,'#d94f6a');b(g,x,y,16,3,3,2,'#ff8fa0')}for(let i=0;i<6;i++)b(g,-14+i%2*5,38+i*9,-6,4,11,4,'#3f7a5c')};
  const gelo=g=>{for(const [x,h,w] of [[0,58,14],[-13,36,10],[13,30,11],[5,20,8]]){const m=b(g,x,h/2,0,w,h,w,'#bfe9f2',{op:.85});m.rotation.z=-x*.012;b(g,x*1.1,h+4,0,w*.55,8,w*.55,'#e8fbff',{luz:true})}};
  const estante=g=>{b(g,0,40,-4,52,80,14,'#4a2f20');for(let j=0;j<4;j++){b(g,0,8+j*19,4,48,3,8,'#6b4326');let x=-20;for(let i=0;i<6;i++){const w=5+(i*7+j*3)%4,h=11+(i*5+j)%5;b(g,x,10+j*19+h/2,4,w,h,7,['#a04a4a','#4a6fa0','#4f8a45','#b8923a','#7b4fd6'][(i+j*2)%5]);x+=w+2}}};
  const trono=g=>{b(g,0,5,0,60,10,30,'#5a2438');b(g,0,18,0,34,18,22,'#8a6a2a');b(g,0,50,-8,32,56,7,'#8a6a2a');b(g,0,48,-4,22,44,2,'#8f2b22');for(const x of [-18,18]){b(g,x,30,0,6,30,22,'#d9a830');b(g,x,82,-8,7,9,7,'#ffd166')}};
  const orbe=g=>{const n=parte(g,0,54,0);g.userData.flutua=n;const m=b(n,0,0,0,20,20,20,'#c77dff',{luz:true});m.rotation.set(.78,0,.78);b(n,0,0,0,32,32,32,'#7b4fd6',{luz:true,op:.22});b(g,0,8,0,26,16,26,'#2a1f45');b(g,0,19,0,16,6,16,'#4a4178')};

  // ---------- detalhes rasos no chão (podem ser pisados) ----------
  const poca=cor=>g=>{b(g,0,1,0,34,1,22,cor,{luz:true,op:.3});b(g,14,1,10,20,1,14,cor,{luz:true,op:.3});b(g,-6,1.3,-3,10,1,3,'#ffffff',{luz:true,op:.25})};
  const caco=cor=>g=>{b(g,0,2,0,9,4,6,cor);b(g,10,1.5,7,5,3,5,cor);b(g,-8,1.5,-6,6,3,4,cor);b(g,4,1,-10,3,2,9,cor)};
  const ossinho=g=>{b(g,0,2,0,18,3,3,'#cfc6b0').rotation.y=.6;b(g,8,3,-9,8,6,7,'#e8e2d0');b(g,-10,2,9,3,3,13,'#cfc6b0')};
  const petalas_=cor=>g=>{for(let i=0;i<9;i++)b(g,Math.cos(i*2.4)*(6+i*3),1,Math.sin(i*2.4)*(5+i*2),4,1,4,cor)};
  const paginas=g=>{for(let i=0;i<4;i++){b(g,i*13-20,1+i*.2,(i*17)%23-11,12,1,15,'#e8dcc0').rotation.y=i*.9}};

  // um tema por andar, seguindo o nome do andar no jogo: cor do fogo, poeira, fundo, lados, chão
  const TEMAS=[
    {fogo:'#ffb04d',po:'#ffd166',fundo:[estatua,ossos,barril,ossos],lados:[barril,caixotes,ossos],chao:[petalas_('#d9a830'),ossinho,caco('#8a6a2a')]},                  // Campos de Âmbar
    {fogo:'#9df0e3',po:'#b9fbd8',fundo:[roseiral,casulo,teia,roseiral],lados:[roseiral,casulo,roseiral],chao:[poca('#5fd0c0'),petalas_('#3f7a5c'),ossinho]},           // Bosque Submerso
    {fogo:'#ffd166',po:'#c9d1dc',fundo:[sino,correntes,bandeira('#4a2c46'),sino],lados:[correntes,barril,caixotes],chao:[caco('#8d8598'),caco('#c99a55'),ossinho]},    // O Sino Rachado
    {fogo:'#e8fbff',po:'#ffffff',fundo:[gelo,estatua,gelo,gelo],lados:[gelo,ossos,gelo],chao:[caco('#e8ecf4'),caco('#bfe9f2'),ossinho]},                             // Salinas Brancas
    {fogo:'#ff8a3d',po:'#d9a860',fundo:[armas,roseiral,estatua,armas],lados:[armas,barril,roseiral],chao:[caco('#7d8aa5'),petalas_('#8f2b22'),caco('#6b4326')]},       // Jardim de Ferro
    {fogo:'#8fd3ff',po:'#e8fbff',fundo:[forno,correntes,gelo,bigorna],lados:[bigorna,gelo,correntes],chao:[poca('#8fd3ff'),caco('#3a3340'),caco('#bfe9f2')]},          // A Forja Fria
    {fogo:'#c9b4ff',po:'#e8dcc0',fundo:[estante,estante,orbe,estante],lados:[estante,caixotes,casulo],chao:[paginas,poca('#3a6a8a'),paginas]},                         // Biblioteca Afogada
    {fogo:'#d8f0e8',po:'#ffffff',fundo:[bandeira('#2f8f8a'),estatua,correntes,bandeira('#2f8f8a')],lados:[correntes,bandeira('#2f8f8a'),estatua],chao:[caco('#8d8598'),petalas_('#e8e2d0'),caco('#a9a1b5')]}, // Ponte dos Ventos
    {fogo:'#c77dff',po:'#c77dff',fundo:[orbe,gelo,orbe,estatua],lados:[orbe,correntes,gelo],chao:[caco('#7b4fd6'),caco('#c77dff'),caco('#4a4178')]},                    // Céu Partido
    {fogo:'#ff5d8f',po:'#ffd166',fundo:[bandeira('#5b3f8f'),estatua,trono,estatua],lados:[estatua,bandeira('#8f2b22'),ossos],chao:[caco('#d9a830'),ossinho,petalas_('#8f2b22')]} // Trono de Vésper
  ];

  function montar(andar){
    const tema=TEMAS[(andar-1)%TEMAS.length],raiz=new window.THREE.Group(),vivos=[];
    let s=andar*7919+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const por=(fn,x,z,giro=0,esc=1)=>{const g=grupo();g.position.set(x,0,z);g.rotation.y=giro;g.scale.setScalar(esc);fn(g);raiz.add(g);if(g.userData.flutua)vivos.push(g.userData.flutua);return g};
    // colunas emoldurando o fundo
    for(const x of [-462,-250,250,462])por(g=>coluna(g,'#6b6478','#8d8598'),x,-266);
    // o centro do fundo fica livre para os portais; peças nos vãos entre colunas
    [-398,-322,-150,-62,62,150,322,398].forEach((x,i)=>{
      const fn=tema.fundo[i%tema.fundo.length];
      por(fn,x+(r()-.5)*10,-264,0,1.05);
    });
    for(const lado of [-1,1])for(let i=0;i<5;i++){
      const fn=tema.lados[(i+(lado>0?1:0))%tema.lados.length];
      por(fn,lado*468,-190+i*100+(r()-.5)*24,-lado*Math.PI/2*(.6+r()*.4),.9);
    }
    // detalhes rasos espalhados, mais perto das bordas
    for(let i=0;i<22;i++){
      let x=(r()-.5)*860,z=(r()-.5)*500;
      if(Math.abs(x)<170&&Math.abs(z)<110){x+=x<0?-200:200}
      por(tema.chao[i%tema.chao.length],x,z,r()*6.28,.8+r()*.5);
    }
    return{raiz,tema,vivos};
  }
  return{montar,TEMAS};
});
