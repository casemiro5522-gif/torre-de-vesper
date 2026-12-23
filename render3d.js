"use strict";
// Visual 3D em pixel: modelos de blocos desenhados em baixa resolução.
// Só desenha. As regras do jogo continuam nos outros arquivos; o 2D segue disponível.
const R3D=(()=>{
  const T=window.THREE;
  const fino=matchMedia('(pointer:fine)').matches;
  // vista: tamanho lógico da camada 2D por cima do 3D; BW x BH: tamanho real do desenho
  let VW=960,VH=600,BW=960,BH=600,cheia=false,leve=false,medida='',lentos=0,quadros=0,antesMs=0;
  const vista={get w(){return VW},get h(){return VH},get cheia(){return cheia},get leve(){return leve}};
  let visualDet=false,ren,cena,cam,chao,decal,decalCtx,decalTex,chaoTex,luzAmb,luzSol,luzHeroi,paredes,pedacos,cvs,ok=false,andarPintado=0;
  const tochas=[],extras=[],magicas=[],pools={},usados={},ultimo=[];
  const caixaGeo=T&&new T.BoxGeometry(1,1,1);
  const v3=T&&new T.Vector3();

  // ---------- peças ----------
  function material(g,cor,extra){
    const k=cor+(extra?JSON.stringify(extra):'');
    let m=g.userData.mats.get(k);
    if(!m){
      m=extra?.luz?new T.MeshBasicMaterial({color:cor,transparent:!!extra.op,opacity:extra.op??1,depthWrite:!extra.op})
                 :new T.MeshLambertMaterial({color:cor,transparent:!!extra?.op,opacity:extra?.op??1});
      g.userData.mats.set(k,m);
    }
    return m;
  }
  function grupo(){const g=new T.Group();g.userData={mats:new Map(),dono:null};g.userData.dono=g;return g}
  function parte(pai,x=0,y=0,z=0){const s=new T.Group();s.position.set(x,y,z);s.userData.dono=pai.userData.dono;pai.add(s);return s}
  let marcaArm=false,marcaBase=false; // peças da armadura de fora ganham blocos de meia unidade; o corpo de baixo fica com blocos de uma
  function b(pai,x,y,z,w,h,d,cor,extra){
    let mt=null;if(extra&&extra.m){mt=extra.m;extra={...extra};delete extra.m;if(!Object.keys(extra).length)extra=undefined}
    const m=new T.Mesh(caixaGeo,material(pai.userData.dono,cor,extra));if(mt)m.userData.m=mt;
    m.position.set(x,y,z);m.scale.set(w,h,d);if(marcaArm)m.userData.arm=true;if(marcaBase)m.userData.base=true;if(!extra?.luz&&!extra?.op)m.castShadow=m.receiveShadow=true;pai.add(m);return m;
  }
  // halo de luz (chamas, portais e magia)
  let texHalo;
  function halo(cor,raio,op=.6){
    if(!texHalo){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);
      r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);texHalo=new T.CanvasTexture(c)}
    const q=new T.Sprite(new T.SpriteMaterial({map:texHalo,color:cor,blending:T.AdditiveBlending,depthWrite:false,opacity:op}));q.scale.set(raio,raio,1);return q;
  }
  function sombra(g,r){const m=b(g,0,1,0,r*1.7,1,r*1.7,'#000000',{luz:true,op:.28});g.userData.sombra=m;return m}
  function olhos(pai,y,z,dx,cor='#f4ecdc',s=3){b(pai,-dx,y,z,s,s,2,cor,{luz:true});b(pai,dx,y,z,s,s,2,cor,{luz:true})}
  function tingir(g,cor){if(g.userData.tinta===cor)return;g.userData.tinta=cor;g.userData.flash=undefined;for(const m of g.userData.mats.values())if(m.emissive)m.emissive.setHex(cor)}
  function branco(g,sim){
    if(g.userData.flash===sim)return;g.userData.flash=sim;
    for(const m of g.userData.mats.values())if(m.emissive)m.emissive.setHex(sim?0xbbbbbb:0);
  }

  // ---------- heróis ----------
  const VESTE={espadachim:['#35b3a6','#2f9c92','#5fd0c0'],mago:['#c8452f','#8f2b22','#f2a65a'],arqueiro:['#4f8a45','#35612f','#d9a860'],necromante:['#5b3f8f','#2a1f45','#3ddc84']};
  // ---------- aparência do equipamento ----------
  const formaArma=it=>!it?'':it.forma||(/Martelo/.test(it.nome)?'martelo':/Foice|Ponteiro/.test(it.nome)?'foice':/Cetro/.test(it.nome)?'cetro':/Adaga|Canivete/.test(it.nome)?'adaga':'espada');
  const escurece=c=>'#'+new T.Color(c).lerp(new T.Color('#14111a'),.42).getHexString(); // peças equipadas no tom dark
  const tintas=it=>{const c=it.conjunto&&CONJUNTOS[it.conjunto];return c?[escurece(c.cor),c.detalhe]:[escurece(it.ferro?'#8d8598':it.rar<2?'#8a5a34':'#6b7086'),COR_RAR[it.rar]]};
  // Cada família de peça tem forma própria; a raridade acrescenta detalhes (ombreiras, penacho, dourado, brilho).
  // ---------- armaduras dark: um conjunto próprio para cada classe ----------
  // valem quando o espaço está vazio; peças equipadas continuam por cima, escurecidas
  const DARKP={
    espadachim:{roupa:'#25232c',escuro:'#16141b',det:'#35b3a6',m:'#3a3c46',m2:'#575b68',tipo:'placa'},
    paladino:{roupa:'#2a2730',escuro:'#18151c',det:'#c9a24a',m:'#47464f',m2:'#64626e',tipo:'placa'},
    arcano:{roupa:'#1e2232',escuro:'#12141f',det:'#6fa8ff',m:'#2f3548',m2:'#465070',tipo:'placa'},
    berserker:{roupa:'#2b211e',escuro:'#171110',det:'#b8322a',m:'#3d3633',m2:'#57504b',tipo:'fera'},
    arqueiro:{roupa:'#232a22',escuro:'#141812',det:'#6f9a4a',m:'#3a2c22',m2:'#54402f',tipo:'couro'},
    assassino:{roupa:'#1c1a22',escuro:'#0f0e13',det:'#9b5cff',m:'#2a2630',m2:'#3d3746',tipo:'couro'},
    monge:{roupa:'#2a2420',escuro:'#171310',det:'#c98a3a',m:'#3a302a',m2:'#5a4a3c',tipo:'pano'},
    druida:{roupa:'#2a2419',escuro:'#16130e',det:'#7fbf5a',m:'#3b2d1d',m2:'#56432b',tipo:'casca'},
    mago:{roupa:'#2a2226',escuro:'#161216',det:'#ff7a2e',m:'#3a3036',m2:'#54464e',tipo:'manto'},
    necromante:{roupa:'#1d1b20',escuro:'#0f0e11',det:'#3ddc84',m:'#a89f87',m2:'#d6ceb6',tipo:'manto'},
    bruxo:{roupa:'#2a1518',escuro:'#160b0d',det:'#ff3b3b',m:'#3a3438',m2:'#56505a',tipo:'manto'},
    invocador:{roupa:'#221c2e',escuro:'#120f1a',det:'#c77dff',m:'#352d45',m2:'#4c4262',tipo:'manto'},
  };
  const OCULTO={nome:'',rar:0,id:'_'};
  const ARMADURA_ESP=['capacete','peitoral','calcas','botas','luvas'];
  function acentos(cls,eq,{corpo,pe,pd,be,bd}){
    const cor=it=>COR_RAR[it.rar]||COR_RAR[0],luz=it=>it.rar>=3?{luz:true}:undefined;
    const C=eq.capacete,P=eq.peitoral,G=eq.luvas,L=eq.calcas,B=eq.botas;
    if(C){if(/Coroa/.test(C.nome)){b(corpo,0,47.5,0,17.6,2.4,17.6,'#c9952c');for(const x of [-6,0,6])b(corpo,x,50.5,7.6,2.6,4,2.6,'#ecc04f');b(corpo,0,47.5,8.9,2.4,2,.8,cor(C),{luz:true})}
      else{b(corpo,0,44,8.55,2.4,2.4,1,cor(C),luz(C));if(C.rar>=2)for(const s of [-1,1])b(corpo,s*8.9,42,3,.8,2,2,cor(C),luz(C))}}
    if(P){b(corpo,0,24.5,8.3,3,3,1,cor(P),luz(P));if(P.rar>=3&&DARKP[cls]?.tipo==='placa')for(const s of [-1,1])b(corpo,s*12.8,31.9,0,8.4,.8,12.4,cor(P),luz(P))}
    if(G)for(const q of [be,bd])b(q,0,-10.4,0,7.9,1,8.7,cor(G),luz(G));
    if(L)for(const q of [pe,pd])b(q,0,-5,4.7,3.6,2,1,cor(L),luz(L));
    if(B)for(const q of [pe,pd])b(q,0,-11.6,6.9,8.8,1,.8,cor(B),luz(B));
  }
  const SOMBRA_ROSTO='#0a080e';
  function armaduraDark(cls,eq,{corpo,pe,pd,be,bd,capa}){
    const D=DARKP[cls];if(!D)return;const {m,m2,det,escuro,roupa}=D,L={luz:true};
    const rosto=(y=37)=>{b(corpo,0,y-.5,7.35,14.8,13,.5,SOMBRA_ROSTO);olhos(corpo,y,7.7,3,det,2)}; // rosto na sombra, só os olhos acesos
    const capuz=(c,pont)=>{b(corpo,0,44.6,-1,18,5,18,c);for(const s of [-1,1])b(corpo,s*8.7,36.5,-1,2.6,14,17,c);b(corpo,0,36.5,-8.7,18,14,2.6,c);b(corpo,0,43,8.3,17,2,1.6,c);
      if(pont)for(let i=0;i<pont;i++)b(corpo,0,48+i*3.2,-2-i*1.6,12-i*3,3.4,12-i*3,c);rosto()};
    const elmo=(c,c2)=>{b(corpo,0,37.5,0,17.4,15.6,16.4,c);b(corpo,0,45.8,0,15,1.6,14,c2);b(corpo,0,38.5,8.3,12.5,1.5,.6,SOMBRA_ROSTO);b(corpo,0,38.5,8.45,10,.7,.4,det,L);b(corpo,0,34,8.4,2,7,.8,c2);for(const s of [-1,1])b(corpo,s*8.9,36,0,.8,10,14,c2)};
    const pauldrons=(c,c2,k=1)=>{for(const s of [-1,1]){b(corpo,s*12.8,29.2,0,10*k,4,14*k,c);b(corpo,s*12.8,26.6,0,9*k,2.6,13*k,c2);b(corpo,s*12.8,31.5,0,8*k,1.2,12*k,c2);b(corpo,s*12.8,29.2,7*k+.3,7*k,1.2,.6,det,L)}};
    const luvas=(c,c2,placa)=>{for(const q of [be,bd]){b(q,0,-12.3,0,7.8,5.2,8.8,c);if(placa){b(q,0,-16.6,0,6.8,5,7.6,c2);b(q,0,-9.9,0,8.2,1.4,9.2,c2)}else b(q,0,-16.4,0,6.6,5.4,7.6,c)}}; // maiores que a manga e a mão de baixo: sem faces sobrepostas
    const grevas=(c,c2,placa)=>{for(const q of [pe,pd]){b(q,0,-4,0,8.2,7,9,c);b(q,0,-10,1,8.6,4.6,11.6,c2);if(placa){b(q,0,-1.5,4.8,5,3,1.2,c2);b(q,0,-6.5,4.9,6,4,1.2,m2)}}};
    const t=D.tipo;
    if(!eq.capacete){
      if(cls==='espadachim'){elmo(m,m2);for(const s of [-1,1])b(corpo,s*9.4,43,-2,1.4,4,6,det,L)}
      else if(cls==='paladino'){elmo(m,m2);b(corpo,0,38.5,8.5,1.6,8,.6,det);b(corpo,0,45.8,0,15.6,1.2,14.6,det);b(corpo,0,49,-1,3,5,13,'#5a1c22');b(corpo,0,51,-6,3,3,5,'#5a1c22')}
      else if(cls==='arcano'){elmo(m,m2);for(const s of [-1,1]){b(corpo,s*7,47,1,2.4,5,2.4,m2);b(corpo,s*8.6,50,-1,2,4,2,det,L)}b(corpo,0,42,8.5,8,.7,.4,det,L)}
      else if(cls==='berserker'){b(corpo,0,43,0,17.4,7,16.6,m);b(corpo,0,39,8.3,17,1.6,1,m2);b(corpo,0,36,8.4,2,6,1,m2);b(corpo,0,36.5,7.35,14.8,13,.5,SOMBRA_ROSTO);olhos(corpo,37,7.7,3,det,2);for(const s of [-1,1])b(corpo,s*8.7,35,0,2.6,10,16.4,m);b(corpo,0,35,-8.4,17.4,10,2,m);
        for(const s of [-1,1]){b(corpo,s*10,45,0,4,4,4,'#d9cfb4');b(corpo,s*13,49,-1,3.4,5,3.4,'#cfc4a6');b(corpo,s*14.5,54,-3,2.6,5,2.6,'#e8dfc6');b(corpo,s*14,58,-5,2,3,2,'#f4eedc')}}
      else if(cls==='arqueiro'){capuz(escuro);b(corpo,0,33.5,7.5,14,5,1,m)}
      else if(cls==='assassino'){capuz(escuro);b(corpo,0,33.5,7.6,14,5.5,1.2,roupa);b(corpo,0,29.5,4,17,2.5,9,det)}
      else if(cls==='monge'){capuz(escuro);b(corpo,0,47.4,0,22,1.6,22,'#3a2f22');b(corpo,0,49.4,0,13,3,13,'#3a2f22');b(corpo,0,51,0,7,1.6,7,'#2e251a');b(corpo,0,48.6,0,13.6,1,13.6,det)}
      else if(cls==='druida'){b(corpo,0,40,0,16.6,8,16,m);for(const s of [-1,1])b(corpo,s*8.4,35,0,2,10,16,m);b(corpo,0,35,-8.2,17,10,2,m);b(corpo,0,36,7.4,14.8,13,.8,m2);olhos(corpo,36.5,7.9,3,det,2);
        for(const s of [-1,1]){b(corpo,s*6,46,0,2,8,2,'#5a4632');b(corpo,s*9,50,0,6,2,2,'#5a4632');b(corpo,s*11,53,0,2,6,2,'#5a4632');b(corpo,s*6,52,0,2,5,2,'#6b5640');b(corpo,s*10,47,2,3,3,3,det)}}
      else if(cls==='mago'){capuz(roupa,0);b(corpo,0,47.5,-1,14,4,14,roupa);b(corpo,0,51,-2.5,10,4,10,roupa);b(corpo,0,54.5,-4,6.5,4,6.5,roupa);b(corpo,0,57.5,-6,3.5,3,3.5,roupa);b(corpo,0,47,-1,14.6,1.2,14.6,det,L)}
      else if(cls==='necromante'){capuz(escuro,2);b(corpo,0,40.5,7.7,10,5,1.4,m2);b(corpo,0,37,7.6,12,.8,.4,m);for(const x of [-3,0,3])b(corpo,x,34.5,7.6,1.6,2.4,.8,m2)}
      else if(cls==='bruxo'){capuz(escuro,1);for(const s of [-1,1]){b(corpo,s*8,48,0,3,6,3,'#1a1416');b(corpo,s*10.5,52,-2,2.4,5,2.4,'#1a1416');b(corpo,s*11.5,55,-4,1.8,3,1.8,det,L)}}
      else if(cls==='invocador'){capuz(roupa,1);b(corpo,0,42,8.6,15,1.2,1,m2);b(corpo,0,42,9.2,3,3,.8,det,L);for(const s of [-1,1])b(corpo,s*5,42,9.1,1.6,1.6,.6,det,L)}
    }
    if(!eq.peitoral){
      if(t==='placa'){
        b(corpo,0,23,6.8,19,13,2.2,m);b(corpo,0,23,8,2.4,11,.8,m2);for(const y of [15.5,13])b(corpo,0,y,6.7,17,1.8,1.8,m2);b(corpo,0,23,-6.8,19,13,2,m);b(corpo,0,29.6,0,16,3,13.6,m2);
        pauldrons(m,m2,cls==='paladino'?1.18:1);
        if(cls==='paladino'){b(corpo,0,10,7.2,9,10,.8,'#5a1c22');b(corpo,0,10.5,7.7,1.6,6,.4,det);b(corpo,0,11.5,7.7,5,1.6,.4,det);b(capa,0,-11,-.5,20,24,2.4,'#3a1218')}
        if(cls==='arcano')for(const [x,y] of [[-5,25],[5,25],[0,20],[-3,17],[3,17]])b(corpo,x,y,8,1.4,1.4,.6,det,L);
        if(cls==='espadachim'){b(corpo,0,10.5,7,10,8,.8,'#1d4743');b(corpo,0,12,7.5,6,1.2,.4,det)}
      }else if(t==='couro'){
        b(corpo,0,21.5,6.6,18,14,1.4,m);b(corpo,0,21.5,-6.6,18,14,1.2,m);b(corpo,0,29.4,0,17,2.6,13.4,escuro);
        const tir=b(corpo,0,21,7.5,3,22,.8,m2);tir.rotation.z=.75;
        for(const s of [-1,1]){b(corpo,s*11.5,28.6,0,7,3,10,m2);b(corpo,s*11.5,27,5.3,7,1,.8,det)}
        b(corpo,0,14.5,0,21,2.4,13.6,m2);b(corpo,4,14.5,7.1,3,3,1,det);
        if(cls==='assassino')for(const x of [-6,-2])b(corpo,x,16,7.6,1.4,6,1.4,'#c9cfdc');
      }else if(t==='fera'){
        b(corpo,0,30.5,0,25,5,17,'#2a2220');for(const [x,z] of [[-10,6],[10,6],[-12,-3],[12,-3],[0,-8],[-6,8],[6,8]])b(corpo,x,31.5,z,5,4,5,'#3a302b');
        for(const s of [-1,1]){const c=b(corpo,0,21,7,3,24,1,m2);c.rotation.z=s*.7}
        b(corpo,0,14.5,0,21,3,13.6,m);b(corpo,0,14.5,7.3,5,4,1.2,m2);for(const [x,y] of [[-5,24],[4,19]])b(corpo,x,y,6.4,5,1,.4,det);
        b(capa,0,-9,0,20,20,2.6,'#2a2220');
      }else if(t==='pano'){
        b(corpo,0,22,6.4,17,13,1,escuro);const g=b(corpo,0,22,6.9,4,16,.6,roupa);g.rotation.z=.5;b(corpo,0,14,0,21,2.2,13.4,'#5a4a32');b(corpo,3,12,7,2,5,1,'#5a4a32');
        for(let i=0;i<9;i++){const a=(i/8-.5)*2.2;b(corpo,Math.sin(a)*7,29.5-Math.cos(a)*3+3,6.8,1.8,1.8,1.8,i===4?det:'#3a2a1c')}
      }else if(t==='casca'){
        for(const [x,y,w,h] of [[-4,25,9,7],[5,24,8,9],[-3,17,10,6],[5,16,7,6]])b(corpo,x,y,6.7,w,h,1.6,(x+y)%2?m:m2);
        b(corpo,0,23,-6.7,19,13,1.6,m);for(const s of [-1,1]){b(corpo,s*12.5,29,0,9,4,12,m2);b(corpo,s*12.5,31.5,1,6,2,8,det);b(corpo,s*14,30,4,3,3,3,'#5d8a3e')}
        b(corpo,0,14.5,0,21,2.4,13.4,'#4a3a26');
      }else{ // manto
        b(corpo,0,6.5,0,21,11,14,roupa);b(corpo,0,1.2,0,21.6,1.4,14.6,det,cls==='necromante'?undefined:L);
        b(corpo,0,30.5,-1,20,5,15,escuro);b(corpo,0,21,6.6,4,17,1,det,cls==='mago'||cls==='bruxo'||cls==='invocador'?L:undefined);
        b(capa,0,-14,-1,21,30,2.4,escuro);
        if(cls==='necromante'){for(const y of [25,22,19])b(corpo,0,y,6.9,14,1.2,1,m2);b(corpo,0,22,7.2,2,9,.8,m);for(const s of [-1,1]){b(corpo,s*12.5,29.5,0,8,7,8,m2);b(corpo,s*12.5,30,4.2,6,4,.6,SOMBRA_ROSTO);olhos(corpo,30.5,4.6,s*12.5,det,1.2)}}
        if(cls==='bruxo')for(let i=0;i<7;i++){b(corpo,-8+i*2.7,26-i*1.6,7,2,2,1.2,'#57505a')}
        if(cls==='invocador'){b(corpo,0,23,7.4,7,7,.6,m2);b(corpo,0,23,7.8,3,3,.5,det,L)}
        if(cls==='mago')for(const y of [26,20,14])b(corpo,0,y,7.2,6,1,.5,det,L);
      }
    }
    if(!eq.peitoral){const zc=t==='manto'?-2.6:-1.75;b(capa,0,-9,zc,5,5,.5,det);b(capa,0,-9,zc-.15,2,2,.4,escuro)} // brasão da classe nas costas
    const placa=t==='placa';
    if(!eq.luvas)luvas(placa?m:t==='fera'?'#3a2a20':escuro,placa?m2:m,placa);
    if(!eq.calcas||!eq.botas)grevas(placa?m:t==='manto'?escuro:roupa,placa?m2:m,placa);
  }
  // ---------- armadura em blocos pequenos: cada caixa vira uma grade de blocos de 1 unidade ----------
  // a cor de cada bloco segue o material (placa, couro, pano, pele, osso, casca, ouro), com rebites e costuras
  const geoDet=new Map();
  const hashD=(a,b,c)=>((a*73856093^b*19349663^c*83492791)>>>0)%1000/1000;
  const misturaC=(c,a,t)=>[c[0]*(1-t)+a.r*t,c[1]*(1-t)+a.g*t,c[2]*(1-t)+a.b*t];
  // cor de um bloco de meia unidade; x,y em unidades a partir do canto, W,H = tamanho da face
  function padrao(mat,f,x,y,W,H,cor,acc){
    const r=hashD(Math.round(x*2)+f*131,Math.round(y*2),Math.round(W*7+H*3)),r2=hashD(Math.floor(x)+f*17,Math.floor(y),9);
    const bx=Math.min(x,W-.5-x),by=Math.min(y,H-.5-y),grande=W>=5&&H>=5;let k=1;
    const base=[cor.r,cor.g,cor.b];
    if(mat==='placa'){
      k=.94+r*.08+(r2-.5)*.06;
      if(y>=H-.5)k=1.3;else if(y>=H-1)k=1.14;else if(y<.5)k=.62;else if(y<1)k=.8;else if(bx<.5)k=1.1;
      if(grande&&by>=1&&bx>=1){
        if(H>8&&Math.abs((y%6)-3)<.25)k*=.7;            // emenda entre placas
        if(W>8&&Math.abs((x%7)-3.5)<.25)k*=.82;
        if(bx>=1.5&&by>=1.5&&(bx<2||by<2))k*=1.12;      // friso interno
        if(W>=8&&H>=8&&Math.abs(Math.abs(x-W/2+.25)-Math.abs(y-H/2+.25))<.3&&bx>2&&by>2)k*=1.15; // gravura em losango
      }
    }else if(mat==='couro'){
      k=.86+r*.18+(r2-.5)*.12;
      if(bx<.5||by<.5)k=.74;
      if((Math.abs(bx-.5)<.01&&W>=3&&Math.round(y*2)%2===0)||(Math.abs(by-.5)<.01&&H>=3&&Math.round(x*2)%2===0))k=1.55; // costura
      if(r>.96)k=.66;
    }else if(mat==='pano'){
      k=(Math.round(x*2)+Math.round(y*2))%2?1.07:.93;k*=.93+r*.1;
      if(W>4&&Math.abs((x%2.5)-1.25)<.25)k*=.76;       // dobras
      if(y<.5)k*=.72;
      if(acc&&f<4&&H>4&&W>2){
        if(y>=.5&&y<1)return misturaC(base,acc,.55);if(y>=1.5&&y<2)return misturaC(base,acc,.35); // barra dupla
        if(H>8&&W>9&&y>3&&y<H-2){const mx=((x+1.5)%3)-1.5,my=((y+1.5)%3)-1.5;if(Math.abs(Math.abs(mx)+Math.abs(my)-1)<.26)return misturaC(base,acc,.2)} // losangos bordados
      }
    }else if(mat==='pele'){k=.62+r*.7;if(r2>.8)k*=1.15}
    else if(mat==='osso'){k=.9+r*.14;if(Math.abs(((x+y*.6)%4)-2)<.25&&r2>.5)k=.6;if(y>=H-.5)k*=1.1}
    else if(mat==='casca'){k=(Math.round(x*2)%3===0?.7:1.05)+r*.12;if(r2>.92&&r>.5)k=.5}
    else if(mat==='ouro'){k=.9+r*.14;if(y>=H-.5)k=1.35;else if(y<.5)k=.65}
    else{k=.93+r*.1;if(y>=H-.5)k=1.12;else if(y<.5)k=.82}
    return [base[0]*k,base[1]*k,base[2]*k];
  }
  function geometriaDet(w,h,d,hex,mat,accHex,fino){
    const chave=[w,h,d,hex,mat,accHex,fino].join('|');let g=geoDet.get(chave);if(g)return g;
    const pos=[],nor=[],col=[],idx=[],C=new T.Color(hex),acc=accHex?new T.Color(accHex):null;
    {const l=C.r*.3+C.g*.59+C.b*.11;if(l<.06)C.lerp(new T.Color('#4a4458'),.16)}
    const quad=(o,A,B,n,c)=>{const v=pos.length/3;for(const [p,q] of [[0,0],[1,0],[1,1],[0,1]])pos.push(o[0]+A[0]*p+B[0]*q,o[1]+A[1]*p+B[1]*q,o[2]+A[2]*p+B[2]*q),nor.push(...n),col.push(...c);
      const cr=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(cr[0]*n[0]+cr[1]*n[1]+cr[2]*n[2]>0)idx.push(v,v+1,v+2,v,v+2,v+3);else idx.push(v,v+2,v+1,v,v+3,v+2)};
    const cubo=(c,U,V,N,cor)=>{const sc=(v,k)=>v.map(x=>x*k),ad=(...vs)=>[0,1,2].map(i=>vs.reduce((t,v)=>t+v[i],0)),nm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
      for(const [E,P,Q] of [[N,U,V],[U,V,N],[V,U,N]])for(const sg of [1,-1])quad(ad(c,sc(E,sg),sc(P,-1),sc(Q,-1)),sc(P,2),sc(Q,2),nm(sc(E,sg)),cor)};
    const X=w/2,Y=h/2,Z=d/2;
    const F=[[[0,0,1],[-X,-Y,Z],[w,0,0],[0,h,0]],[[0,0,-1],[X,-Y,-Z],[-w,0,0],[0,h,0]],[[1,0,0],[X,-Y,Z],[0,0,-d],[0,h,0]],[[-1,0,0],[-X,-Y,-Z],[0,0,d],[0,h,0]],[[0,1,0],[-X,Y,Z],[w,0,0],[0,0,-d]],[[0,-1,0],[-X,-Y,-Z],[w,0,0],[0,0,d]]];
    F.forEach(([n,o,A,B],f)=>{
      const la=Math.hypot(...A),lb=Math.hypot(...B),S=f===5?99:f===4?1:(fino&&la>=2.5&&lb>=2.5?.5:1),ni=Math.max(1,Math.round(la/S)),nj=Math.max(1,Math.round(lb/S)),ca=la/ni,cb=lb/nj; // base sem divisão: quase nunca aparece
      for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){
        const oo=[o[0]+A[0]*i/ni+B[0]*j/nj,o[1]+A[1]*i/ni+B[1]*j/nj,o[2]+A[2]*i/ni+B[2]*j/nj];
        let c=f<4?padrao(mat,f,i*ca,j*cb,la,lb,C,acc):padrao(mat,f,i*ca,lb/2,la,lb+2,C,null);if(f===5)c=c.map(x=>x*.8);
        quad(oo,A.map(a=>a/ni),B.map(b=>b/nj),n,c);
      }
      if(f>=4)return;
      const em=(a,bq,sai)=>[o[0]+A[0]*a/la+B[0]*bq/lb+n[0]*sai,o[1]+A[1]*a/la+B[1]*bq/lb+n[1]*sai,o[2]+A[2]*a/la+B[2]*bq/lb+n[2]*sai];
      const ua=A.map(x=>x/la),ub=B.map(x=>x/lb);
      // relevo de verdade: rebites, moldura e tachas
      if(mat==='placa'&&la>=5&&lb>=5){
        const rc=[C.r*1.6,C.g*1.6,C.b*1.6];
        for(const a of [.75,la-.75])for(let bq=.75;bq<=lb-.7;bq+=Math.max(2,(lb-1.5)/Math.floor((lb-1.5)/2.5)))cubo(em(a,bq,.18),ua.map(x=>x*(.2)),ub.map(x=>x*(.2)),n.map(x=>x*(.2)),rc);
      }
      if(mat==='placa'&&la>=4&&lb>=3){ // moldura saliente no alto da placa
        const c=[C.r*1.25,C.g*1.25,C.b*1.25];
        const p=em(0,lb-.25,0);const P=[p[0]+n[0]*.15,p[1]+n[1]*.15,p[2]+n[2]*.15];
        for(const [nn,AA,BB,o2] of [[n,ua.map(x=>x*la),ub.map(x=>x*.5),[P[0]-ub[0]*.25,P[1]-ub[1]*.25,P[2]-ub[2]*.25]]])quad(o2,AA,BB,nn,c);
      }
      if(mat==='couro'&&la>=4&&lb>=4){const rc=[C.r*1.9,C.g*1.7,C.b*1.4];for(const a of [1,la-1])for(const bq of [1,lb-1])cubo(em(a,bq,.12),ua.map(x=>x*(.18)),ub.map(x=>x*(.18)),n.map(x=>x*(.12)),rc)}
      if(mat==='pele'&&la>=4&&lb>=3)for(let k=0;k<Math.floor(la*lb/6);k++){const a=hashD(k,f,1)*la,bq=hashD(k,f,2)*lb,s=.25+hashD(k,f,3)*.3,c=[C.r*(1+hashD(k,f,4)*.5),C.g*(1+hashD(k,f,4)*.5),C.b*(1+hashD(k,f,4)*.5)];cubo(em(a,bq,s),ua.map(x=>x*(.3)),ub.map(x=>x*(.3)),n.map(x=>x*(s)),c)}
      if(mat==='casca'&&la>=4&&lb>=4)for(let k=0;k<Math.floor(la*lb/10);k++){const a=hashD(k,f,5)*la,bq=hashD(k,f,6)*lb;cubo(em(a,bq,.2),ua.map(x=>x*(.25)),ub.map(x=>x*(.6)),n.map(x=>x*(.2)),[C.r*.7,C.g*.7,C.b*.7])}
      if(mat==='osso'&&la>=4&&lb>=4)cubo(em(la/2,lb*.7,.15),ua.map(x=>x*(.6)),ub.map(x=>x*(.2)),n.map(x=>x*(.15)),[C.r*1.1,C.g*1.1,C.b*1.1]);
    });
    g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere();
    geoDet.set(chave,g);return g;
  }
  const PELES=new Set(Object.values(typeof RACAS!=='undefined'?RACAS:{}).flatMap(r=>r.peles||[]).map(c=>c.toLowerCase()));
  function materialDet(hex,D,cls){
    const h=hex.toLowerCase(),c=new T.Color(hex),hsl={};c.getHSL(hsl);
    if(PELES.has(h))return null; // pele fica lisa
    if(h===D.m||h===D.m2)return D.tipo==='couro'||D.tipo==='pano'?'couro':D.tipo==='casca'?'casca':cls==='necromante'?'osso':'placa';
    if(h===D.roupa||h===D.escuro)return D.tipo==='couro'||D.tipo==='fera'?'couro':'pano';
    if(h==='#2a2220'||h==='#3a302b')return 'pele';
    if(hsl.l>.6&&hsl.s<.35)return 'osso';
    if(hsl.h>.09&&hsl.h<.16&&hsl.s>.5&&hsl.l>.35)return 'ouro';
    if(hsl.h<.12&&hsl.s>.2&&hsl.l<.4)return 'couro';
    return 'liso';
  }
  function detalhar(raiz,cls){
    const D=DARKP[cls];if(!D)return;const dono=raiz.userData.dono||raiz,mats=dono.userData.mats;
    const troca=[];raiz.traverse(o=>{if(o.isMesh&&o.geometry===caixaGeo&&o.material.isMeshLambertMaterial&&!o.material.transparent)troca.push(o)});
    let ordem=0;
    for(const o of troca){
      const s=o.scale;ordem++;if(Math.min(s.x,s.y,s.z)<.5||Math.max(s.x,s.y,s.z)<2)continue;
      const hex='#'+o.material.color.getHexString(),mat=materialDet(hex,D,cls);if(!mat)continue;
      const w=Math.round(s.x*2)/2,h=Math.round(s.y*2)/2,d=Math.round(s.z*2)/2;
      const fino=!!o.userData.arm||o.parent===raiz.userData.capa; /* a capa aparece inteira de costas */o.geometry=geometriaDet(w,h,d,hex,mat,fino&&mat==='pano'&&h>=6?D.det:null,fino);const ep=.004+.0016*((ordem*7)%30); // peças desenhadas depois ficam um fio maiores: nada de faces brigando no mesmo plano
      o.scale.set((s.x+ep)/w,(s.y+ep)/h,(s.z+ep)/d);
      let m=mats.get('detvx');if(!m){m=new T.MeshLambertMaterial({vertexColors:true});mats.set('detvx',m)}o.material=m;
    }
  }
  // ---------- modelos em voxel: cada grupo animado vira uma grade de blocos e uma malha só ----------
  // as caixas do modelo são "pintadas" numa grade (a de cima vence), as faces escondidas somem
  // e faces vizinhas da mesma cor se juntam (malha gulosa), como num modelo de voxel de verdade
  const geoVox=new Map(),_m4=new T.Matrix4(),_inv=new T.Matrix4(),_v=new T.Vector3();
  function referenciados(g){
    const s=new Set(),vis=v=>{if(!v)return;if(v.isMesh)s.add(v);else if(Array.isArray(v))v.forEach(vis)};
    g.traverse(o=>{for(const k in o.userData){if(k==='dono'||k==='mats')continue;vis(o.userData[k])}});return s;
  }
  function corVoxel(hex,mat,lx,ly,lz,w,h,d,acc){
    const C=new T.Color(hex);let k=1;const r=hashD(Math.round(lx*3)+7,Math.round(ly*3),Math.round(lz*3));
    const topo=ly>h/2-1,base=ly<-h/2+1,borda=Math.abs(lx)>w/2-1||Math.abs(lz)>d/2-1;
    if(mat==='placa'){k=topo?1.25:base?.72:borda?1.08:1;if(r>.9)k*=.88;if(w>=5&&h>=5&&Math.abs(Math.abs(lx)-(w/2-1.5))<.5&&Math.abs(Math.abs(ly)-(h/2-1.5))<.5)k=1.45} // rebite nos cantos
    else if(mat==='couro'){k=r>.75?1.12:r<.15?.84:1;if(topo)k*=1.1}
    else if(mat==='pano'){k=((Math.round(lx)+Math.round(ly)+Math.round(lz))&1)?1.05:.95;if(base)k*=.78;
      if(acc&&h>=6&&ly<-h/2+2.5&&ly>=-h/2+1){const a=new T.Color(acc);C.lerp(a,.5)}}
    else if(mat==='pele'){k=r>.6?1.25:r<.3?.75:1}
    else if(mat==='osso'){k=r>.85?.78:topo?1.1:1}
    else if(mat==='casca'){k=(Math.round(lx+lz)%3===0)?.72:1.05}
    else if(mat==='ouro'){k=topo?1.3:base?.7:1}
    else if(mat==='rocha'){const cx=Math.floor((lx+w)/4+Math.floor((ly+h)/3)*.5),cy=Math.floor((ly+h)/3),cz=Math.floor((lz+d)/4);
      k=.86+hashD(cx,cy,cz)*.26;if(((ly+h)%3)<.9||((lx+w+Math.floor((ly+h)/3)*2)%4)<.9)k=.62;if(topo)k*=1.12} // blocos de rocha com fendas escuras
    else if(mat==='quitina'){k=topo?1.32:ly>h/2-2.2?1.14:base?.68:borda?.9:1;if(r>.94)k=1.3} // casca lustrosa: brilho no alto, sombra embaixo
    else if(mat==='escama'){const fy=ly+h,row=Math.floor(fy/2),col=Math.floor((lx+lz+(row&1)*1.5+w+d)/3);k=(fy%2<.9)?.8:((col&1)?1.06:.96);if(topo)k*=1.1}
    else if(mat==='bronze'){k=topo?1.24:base?.74:borda?1.06:1;if(ly<-h/2+1.2&&r<.3||r<.02){C.lerp(new T.Color('#4f8a6a'),.45)}else if(r>.97)k=.7} // azinhavre junto da base e marcas de batida // azinhavre verde e marcas de batida
    else if(mat==='cristal'){const f=((Math.round(lx+ly+lz)%4)+4)%4;k=f===0?1.22:f===2?.86:1;if(topo)k*=1.12} // faces do cristal em faixas diagonais
    else if(mat==='papel'){k=borda?.86:1.04} // folhas empilhadas
    else if(mat==='pelo'){const t=hashD(Math.round(lx/3),7,Math.round(lz/3));k=t>.75?1.1:t<.2?.86:1;if(base)k*=.82} // pelo em fios verticais
    else if(mat==='terra'){k=r>.8?1.14:r<.2?.84:1;if(topo)k*=1.06}
    else if(mat==='queimado'){k=topo?1.18:base?.72:1;if(r>.93)C.lerp(new T.Color('#ff7a2e'),.55);else if(r<.18)k*=.7} // armadura queimada: fuligem e brasas
    else if(mat==='umida'){k=r>.95?1.42:r<.08?.84:1;if(topo)k*=1.1;if(base)k*=.8} // pele úmida com reflexos
    else if(mat==='madeira'){const lg=w>=h&&w>=d?'x':h>=d?'y':'z',a=lg==='x'?ly+lz*.5:lx+(lg==='y'?lz*.5:ly*.5);const v=Math.round(a*1.3);k=(v%3===0)?.8:(v%5===0)?1.12:1;if(r>.96)k=.68}
    else{k=topo?1.12:base?.84:(r>.82?1.06:r<.12?.94:1)}
    k=Math.round(k*16)/16; // poucos tons: blocos vizinhos da mesma cor se juntam
    return C.multiplyScalar(k).getHex();
  }
  function malhaGulosa(grade,nx,ny,nz,vs,ox,oy,oz,brilho){
    const pos=[],nor=[],col=[],idx=[],C=new T.Color(),at=(x,y,z)=>x<0||y<0||z<0||x>=nx||y>=ny||z>=nz?0:grade[x+nx*(y+ny*z)];
    const dims=[nx,ny,nz];
    for(let d=0;d<3;d++){const u=(d+1)%3,v=(d+2)%3,q=[0,0,0];q[d]=1;const x=[0,0,0];const mask=new Int32Array(dims[u]*dims[v]);
      for(x[d]=-1;x[d]<dims[d];){
        let n=0;for(x[v]=0;x[v]<dims[v];x[v]++)for(x[u]=0;x[u]<dims[u];x[u]++){
          const a=at(x[0],x[1],x[2]),b2=at(x[0]+q[0],x[1]+q[1],x[2]+q[2]);
          const ca=a&&((a>>>24)===brilho)?a:0,cb=b2&&((b2>>>24)===brilho)?b2:0;
          mask[n++]=(a&&!b2)?(ca?ca:0):(!a&&b2)?(cb?-cb:0):0; }
        x[d]++;n=0;
        for(let j=0;j<dims[v];j++)for(let i=0;i<dims[u];){
          const c=mask[n];if(!c){i++;n++;continue}
          let w=1;while(i+w<dims[u]&&mask[n+w]===c)w++;
          let h=1,ok=true;while(j+h<dims[v]){for(let k=0;k<w;k++)if(mask[n+k+h*dims[u]]!==c){ok=false;break}if(!ok)break;h++}
          x[u]=i;x[v]=j;const du=[0,0,0],dv=[0,0,0];du[u]=w;dv[v]=h;
          const base=pos.length/3,p=[x[0],x[1],x[2]];
          for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]])pos.push((p[0]+du[0]*s+dv[0]*t)*vs+ox,(p[1]+du[1]*s+dv[1]*t)*vs+oy,(p[2]+du[2]*s+dv[2]*t)*vs+oz);
          const sg=c>0?1:-1,nn=[0,0,0];nn[d]=sg;C.setHex(Math.abs(c)&0xffffff);const lado=d===1?(sg>0?1.04:.8):1;
          for(let k=0;k<4;k++){nor.push(...nn);col.push(C.r*lado,C.g*lado,C.b*lado)}
          if(sg>0)idx.push(base,base+1,base+2,base,base+2,base+3);else idx.push(base,base+2,base+1,base,base+3,base+2);
          for(let l=0;l<h;l++)for(let k=0;k<w;k++)mask[n+k+l*dims[u]]=0;
          i+=w;n+=w;
        }
      }
    }
    if(!idx.length)return null;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere();return g;
  }
  // cls (opcional) liga as cores por material da armadura da classe
  function voxelizar(raiz,cls,vsBase=1,refRaiz=raiz,redondo=false){
    const D=cls&&DARKP[cls],fixos=referenciados(refRaiz),dono=raiz.userData.dono||raiz,mats=dono.userData.mats;
    const grupos=[];raiz.traverse(o=>{if(o.isGroup||o===raiz)grupos.push(o)});
    for(const G of grupos){
      if(redondo){ // peças translúcidas (geleia, vento) também ficam redondas, com o mesmo brilho de antes
        const tr=G.children.filter(o=>o.isMesh&&o.geometry===caixaGeo&&!fixos.has(o)&&o.material.transparent&&o.material.isMeshLambertMaterial);
        const porOp=new Map();for(const o of tr){const k=o.material.opacity.toFixed(2);if(!porOp.has(k))porOp.set(k,[]);porOp.get(k).push(o)}
        for(const [k,lista] of porOp){
          const tmp=new T.Group();tmp.userData={dono,mats};
          for(const o of lista){const c=b(tmp,o.position.x,o.position.y,o.position.z,o.scale.x,o.scale.y,o.scale.z,'#'+o.material.color.getHexString(),{m:'pele0'});c.rotation.copy(o.rotation);G.remove(o)}
          voxelizar(tmp,null,1,new T.Group(),true);
          for(const v of tmp.children.filter(q=>q.userData.voxel)){let m=mats.get('vxt'+k);if(!m){m=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:+k,depthWrite:false});mats.set('vxt'+k,m)}v.material=m;v.castShadow=v.receiveShadow=false;G.add(v)}
        }
      }
      const caixas=G.children.filter(o=>o.isMesh&&o.geometry===caixaGeo&&!fixos.has(o)&&!o.material.transparent);
      if(caixas.length<1)continue;
      // tamanho do bloco: 1 unidade, maior só em modelo muito grande
      const bb=new T.Box3();for(const o of caixas){o.updateMatrix();const e=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1)).applyMatrix4(o.matrix);bb.union(e)}
      const tam=bb.getSize(new T.Vector3()),vs=Math.max(vsBase,Math.max(tam.x,tam.y,tam.z)/72);
      const chave=vs.toFixed(3)+'|'+(cls||'')+(redondo?'|R':'')+'|'+caixas.map(o=>[o.position.toArray().map(v=>v.toFixed(2)),o.rotation.toArray().slice(0,3).map(v=>(+v).toFixed(2)),o.scale.toArray().map(v=>v.toFixed(2)),o.material.color.getHexString(),o.material.isMeshBasicMaterial?1:0,o.userData.m||''].join()).join(';');
      let par=geoVox.get(chave);
      if(!par){
        const ox=Math.floor(bb.min.x/vs)-1,oy=Math.floor(bb.min.y/vs)-1,oz=Math.floor(bb.min.z/vs)-1;
        const nx=Math.ceil(bb.max.x/vs)-ox+2,ny=Math.ceil(bb.max.y/vs)-oy+2,nz=Math.ceil(bb.max.z/vs)-oz+2;
        const grade=new Uint32Array(nx*ny*nz),grande=redondo?new Uint8Array(nx*ny*nz):null;
        const fina=o=>{const q=o.scale;return Math.min(q.x,q.y,q.z)/2<1.4};
        const ordem=redondo?[...caixas.filter(o=>!fina(o)),...caixas.filter(fina)]:caixas; // arredondado: peças grossas primeiro, enfeites finos depois
        for(const o of ordem){
          const hex='#'+o.material.color.getHexString(),brilha=o.material.isMeshBasicMaterial;
          const mat=brilha?null:o.userData.m||(D?(materialDet(hex,D,cls)||'pele0'):'liso');
          const s=o.scale,hx=Math.max(s.x/2,vs*.5+.001),hy=Math.max(s.y/2,vs*.5+.001),hz=Math.max(s.z/2,vs*.5+.001); // peça fina fica com pelo menos uma camada
          _inv.copy(o.matrix).invert();
          const e=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1)).applyMatrix4(o.matrix);
          const acc=D&&mat==='pano'&&o.userData.arm?D.det:null;
          const mh=Math.min(hx,hy,hz),ra=redondo&&mh>=1.4?Math.min(mh*.95,14):0; // monstros: cada peça com quinas redondas
          const decal=redondo&&mh<1.4?[]:null;
          for(let z=Math.floor(e.min.z/vs)-1;z<=Math.ceil(e.max.z/vs)+1;z++)for(let y=Math.floor(e.min.y/vs)-1;y<=Math.ceil(e.max.y/vs)+1;y++)for(let x=Math.floor(e.min.x/vs)-1;x<=Math.ceil(e.max.x/vs)+1;x++){
            _v.set(x*vs,y*vs,z*vs).applyMatrix4(_inv);
            const lx=_v.x*s.x,ly=_v.y*s.y,lz=_v.z*s.z; // em unidades, a partir do centro da caixa
            if(Math.abs(lx)>hx||Math.abs(ly)>hy||Math.abs(lz)>hz)continue;
            if(ra>0){const qx=Math.max(0,Math.abs(lx)-(hx-ra)),qy=Math.max(0,Math.abs(ly)-(hy-ra)),qz=Math.max(0,Math.abs(lz)-(hz-ra));if(qx*qx+qy*qy+qz*qz>ra*ra)continue} // cantos arredondados
            const gx=x-ox,gy=y-oy,gz=z-oz;if(gx<0||gy<0||gz<0||gx>=nx||gy>=ny||gz>=nz)continue;
            const cor=brilha?new T.Color(hex).getHex():mat==='pele0'?new T.Color(hex).getHex():corVoxel(hex,mat,lx,ly,lz,s.x,s.y,s.z,acc);
            const ii=gx+nx*(gy+ny*gz),val=((brilha?1:0)<<24|cor)>>>0||1;
            if(decal){decal.push(ii,val);continue}
            grade[ii]=val;if(grande)grande[ii]=1;
          }
          if(decal&&decal.length){ // enfeite fino colado numa peça arredondada: é pintado na superfície dela (não fica sobrando no ar)
            const reto=Math.abs(o.rotation.x)+Math.abs(o.rotation.y)+Math.abs(o.rotation.z)<.01,sc=o.scale,ax=sc.x<=sc.y&&sc.x<=sc.z?1:sc.y<=sc.z?nx:nx*ny,N=grade.length;
            const g_=ii=>ii>=0&&ii<N&&grande[ii];
            if(reto){
              let mais=0,menos=0;for(let k=0;k<decal.length;k+=2)for(let t=0;t<=6;t++){if(g_(decal[k]-ax*t)){menos++;break}if(g_(decal[k]+ax*t)){mais++;break}}
              const sg=menos>=mais?1:-1,tem=mais+menos>decal.length/2*.3;
              for(let k=0;k<decal.length;k+=2){const ii=decal[k];if(!tem){grade[ii]=decal[k+1];continue}
                let t=0;while(t<=6&&!g_(ii-sg*ax*t))t++;
                if(t===0||t===1)grade[ii]=decal[k+1]; // já encostado: fica como está
                else if(t<=6)grade[ii-sg*ax*t]=decal[k+1]; // a peça foi arredondada ali: pinta a superfície
              }
            }else{
              const enc=ii=>g_(ii)||g_(ii-1)||g_(ii+1)||g_(ii-nx)||g_(ii+nx)||g_(ii-nx*ny)||g_(ii+nx*ny);
              let n=0;for(let k=0;k<decal.length;k+=2)if(enc(decal[k]))n++;
              const colado=n>decal.length/2*.3;
              for(let k=0;k<decal.length;k+=2)if(!colado||enc(decal[k]))grade[decal[k]]=decal[k+1];
            }
          }
        }
        par=[malhaGulosa(grade,nx,ny,nz,vs,ox*vs-vs/2,oy*vs-vs/2,oz*vs-vs/2,0),malhaGulosa(grade,nx,ny,nz,vs,ox*vs-vs/2,oy*vs-vs/2,oz*vs-vs/2,1)];
        geoVox.set(chave,par);
      }
      for(const o of caixas)G.remove(o);
      const pega=(k,f)=>{let m=mats.get(k);if(!m){m=f();mats.set(k,m)}return m};
      if(par[0]){const m=new T.Mesh(par[0],pega('vxl',()=>new T.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;m.userData.voxel=true;G.add(m)}
      if(par[1]){const m=new T.Mesh(par[1],pega('vxg',()=>new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));m.userData.voxel=true;G.add(m)}
    }
  }
  function vestir(eq,{corpo,pe,pd,be,bd,capa}){
    const ouroDe=it=>it.rar>=3?'#d9a830':tintas(it)[1];
    const P=eq.peitoral;
    if(P){
      const [c,d]=tintas(P),n=P.nome,o=ouroDe(P);
      const peito=()=>{b(corpo,0,23,6.5,18,13,2.5,c);b(corpo,0,23,-6.5,18,13,2.5,c)};
      if(/Manto|Capa|Véu/.test(n)){ // manto: gola alta e capa até os pés
        peito();b(corpo,0,30,0,20,3,15,d);b(corpo,0,26,7.9,4,4,1,o,{luz:P.rar>=3});
        b(capa,0,-14,-2,22,32,2,c);b(capa,0,-30,-2,23,3,3,d);
      }else if(/Gibão|Avental/.test(n)){ // pano e couro: cinto largo, sem ombreiras
        peito();b(corpo,0,17,0,20.5,3.5,14,'#4a3020');b(corpo,0,17,7.4,4,3,1,o);
        if(/Avental/.test(n))b(corpo,0,14,7.6,14,11,1.2,c);
      }else if(/Cota/.test(n)){ // malha: fileiras de anéis e ombros pequenos
        peito();for(const y of [19,23,27])b(corpo,0,y,7.9,17,1,.6,d);
        for(const x of [-11,11])b(corpo,x,30,0,6,5,12,c);
      }else{ // placas: peito em duas peças e ombreiras que crescem com a raridade
        const k=P.rar>=2?1.18:1;
        b(corpo,0,25,6.9,18,9,2.8,c);b(corpo,0,17.5,6.6,16,5,2.5,c);b(corpo,0,23,-6.5,18,13,2.5,c);b(corpo,0,22,8.5,3,10,1,o,{luz:P.rar>=4});
        for(const x of [-1,1]){b(corpo,x*12,28,0,8*k,5*k,13*k,c);b(corpo,x*12,28+2.5*k+.5,0,8*k,1,13*k,o);b(corpo,x*12,26,6.6*k,8*k,1,1,o)}
      }
    }
    const C=eq.capacete;
    if(C){
      const [c,d]=tintas(C),n=C.nome;
      if(/Coroa/.test(n)){b(corpo,0,44,0,17,3,17,'#ffd166');for(const x of [-6,0,6])b(corpo,x,48,6,3,5,3,d,{luz:true})}
      else if(/Capuz|Máscara/.test(n)){b(corpo,0,44.5,-1,18,6,18,c);b(corpo,-8.5,36,-1,3,14,17,c);b(corpo,8.5,36,-1,3,14,17,c);b(corpo,0,36,-8.5,18,15,3,c);b(corpo,0,45,8.5,17,2,1.5,d);if(/Máscara/.test(n))b(corpo,0,33,7.6,13,6,1,'#e8e2d0')}
      else if(/Gorro/.test(n)){b(corpo,0,44.5,0,16.5,4,16.5,c);b(corpo,0,47.5,0,12,3,12,c);b(corpo,0,42.6,0,17.5,1.6,17.5,d)}
      else{ // elmo: fechado quando é de ferro ou de guarda, com penacho da cor da raridade
        b(corpo,0,45,0,18,7,18,c);b(corpo,-8.5,37,0,2.5,11,17,c);b(corpo,8.5,37,0,2.5,11,17,c);b(corpo,0,37,-8,17,11,3,c);b(corpo,0,42,8.5,18,3,2,d);
        if(/Ferro|Vigia/.test(n)){b(corpo,0,36.5,8.4,17,9,1.4,c);b(corpo,0,38.5,9.2,13,1.4,.6,'#120e18');b(corpo,0,34.5,9.2,1.4,5,.6,'#120e18')}
        if(C.rar>=2){b(corpo,0,51,-1,3,6,12,COR_RAR[C.rar]);b(corpo,0,53,-6,3,4,6,COR_RAR[C.rar])}
        if(/Caçada/.test(n))for(const x of [-1,1])b(corpo,x*10,49,0,3,7,3,'#e8dcc0');
      }
    }
    const L=eq.calcas;
    if(L){const [c,d]=tintas(L),n=L.nome;
      if(/Saiote/.test(n)){b(corpo,0,10,0,21,7,15,c);b(corpo,0,7,0,21.5,1.5,15.5,d)}
      for(const q of [pe,pd]){b(q,0,-3.5,0,8.4,7,9.4,c);b(q,0,-1,5,6,2.5,1,d);if(/Grevas|Vigia|Caçada/.test(n))b(q,0,-6.5,5,6,4,1.6,L.ferro?'#aab2c2':d)}}
    const B=eq.botas;
    if(B){const [c,d]=tintas(B),n=B.nome;
      for(const q of [pe,pd]){b(q,0,-9.5,1,9,6.5,12,c);b(q,0,-6,6.5,7,1.6,1.5,d);
        if(/Ferrad/.test(n))b(q,0,-11.5,7,8.5,3,1.6,'#aab2c2');
        if(/Espora/.test(n))b(q,0,-10,-5.5,2,2,3,'#d9a830');
        if(/Viagem/.test(n))b(q,0,-5,0,9.6,2,12.6,'#6b4326');
        if(B.rar>=2)b(q,0,-5.5,0,9.8,1.6,12.8,d)}}
    const G=eq.luvas;
    if(G){const [c,d]=tintas(G),n=G.nome,manopla=/Manopla|Vigia/.test(n);
      for(const q of [be,bd]){if(manopla){b(q,0,-15.5,0,9.2,8,10,c);b(q,0,-12,0,9.8,2.4,10.6,d);b(q,0,-18,4.8,7,2,1.4,'#c9cfdc')}else{b(q,0,-15.5,0,7.6,7,8.6,c);b(q,0,-11.5,0,8.2,2,9.2,d)}
        if(/Brasa/.test(n))b(q,0,-15.5,4.5,3,3,1,'#ff8a2a',{luz:true})}}
    // anéis e amuleto: pequenos, só um ponto de cor da raridade
    if(eq.anel1)b(be,0,-17,4.6,3.4,1.6,1.2,COR_RAR[eq.anel1.rar],{luz:eq.anel1.rar>=2});
    if(eq.anel2)b(bd,0,-17,4.6,3.4,1.6,1.2,COR_RAR[eq.anel2.rar],{luz:eq.anel2.rar>=2});
    if(eq.amuleto){const a=eq.amuleto;b(corpo,-3.5,28,8.7,1,4,.8,'#b89a55');b(corpo,3.5,28,8.7,1,4,.8,'#b89a55');b(corpo,0,24.5,9,4,4.5,1.4,COR_RAR[a.rar],{luz:a.rar>=2})}
    const S=eq.secundaria;
    if(S){
      const [c,d]=tintas(S),n=S.nome;
      if(/Escudo|Broquel|Égide/.test(n)){const alto=/Torre|Égide/.test(n)?28:17;b(be,-5,-11,3,3,alto,18,/Broquel/.test(n)?'#8a5a2b':'#aab2c2');b(be,-7,-11,3,1.5,alto-5,4,d);b(be,-7,-11,3,1.5,4,13,d);b(be,-7,-11,3,2.5,5,5,d,{luz:true})}
      else if(/Aljava/.test(n)){b(corpo,-6,24,-11,8,21,6,c==='#8a5a34'?'#6b4326':c);b(corpo,-6,33,-11,9,2,7,d);for(const x of [-9,-6,-3])b(corpo,x,37.5,-11,1.6,6,1.6,d,{luz:true})}
      else if(/Grimório|Tomo|Códice/.test(n)){b(be,-5,-17,4,6,12,10,d);b(be,-2,-17,4,1,10,9,'#f4ecdc');b(be,-8.5,-17,4,1,5,5,'#ffd166',{luz:true})}
      else if(/Machadinha/.test(n)){b(be,0,-17,4,2.5,2.5,16,'#5a3a24');b(be,0,-13,11,2.5,8,6,'#c9cfdc');b(be,0,-13,13.5,2.6,8,1.2,d)}
      else if(/Adaga/.test(n)){b(be,0,-17,3,2.5,2.5,5,'#2b2433');b(be,0,-17,6,6,1.6,1.6,d);b(be,0,-17,12,2,1.6,11,'#e8ecf4')}
      else if(/Contas/.test(n)){for(const [y,z] of [[-12,4.6],[-12,-4.6],[-12,0],[-14,4.6],[-14,-4.6]])b(be,z>0?4.4:z<0?-4.4:0,y,z?0:4.6,2,2,2,d)}
      else if(/Crânio/.test(n)){b(be,-2,-18,5,7,7,7,'#e8e2d0');b(be,-2,-18,8.6,5,2,.6,'#120e18')}
      else if(/Lanterna/.test(n)){b(be,-2,-21,4,6,8,6,'#3a3238');b(be,-2,-21,4,4,6,6.4,'#ffc85a',{luz:true});b(be,-2,-16,4,2,3,2,'#3a3238')}
      else if(/Diadema/.test(n)){b(corpo,0,43.4,0,16.6,1.6,16.6,S.rar>=2?'#d9e0f0':'#b89a55');b(corpo,0,43.6,8.4,3,3,1,d,{luz:true})}
      else{b(be,-8,-12,8,8,8,8,d,{luz:true});b(be,-8,-12,8,13,13,13,d,{luz:true,op:.25})}
    }
  }
  // corpo de cada raça: orelhas, chifres e cauda ficam por fora da armadura
  function tracos(raca,pele,cab,{corpo,capa}){
    const orelha=(comp,alt)=>{for(const s of [-1,1]){b(corpo,s*9.5,38,0,3.5,4,3,pele);b(corpo,s*(11+comp/2),38+alt,-1,comp,3,2.5,pele)}};
    const chifres=(cor,curva)=>{for(const s of [-1,1]){b(corpo,s*7,47,1,3.5,8,3.5,cor);b(corpo,s*(7+curva),52,-1,3,5,3,cor)}};
    const cauda=(cor,ponta)=>{b(corpo,0,13,-11,5,5,9,cor);b(corpo,0,10,-18,4,4,8,cor);b(corpo,0,9,-24,3,3,6,cor);if(ponta)b(corpo,0,9,-29,6,5,4,ponta)};
    if(raca==='elfo'||raca==='elfonegro')orelha(5,3);
    else if(raca==='anao'){b(corpo,0,30,8,15,8,4,cab);b(corpo,0,24,8.5,10,6,3.5,cab);b(corpo,0,20,9,6,4,3,cab);b(corpo,0,33.5,8,13,2.5,3,cab)}
    else if(raca==='orc'){for(const s of [-1,1]){b(corpo,s*4,33,8,2.5,4.5,2.5,'#f4ecdc');b(corpo,s*9.5,38,0,3,4,3,pele)}b(corpo,0,40.5,7.5,13,2.5,1.5,'#3a4a28')}
    else if(raca==='draconiano'){chifres('#e8e2d0',3);b(corpo,0,34,9,9,6,5,pele);b(corpo,-2,35.5,11.6,1.5,1.5,1,'#1c1835');b(corpo,2,35.5,11.6,1.5,1.5,1,'#1c1835');cauda(pele,'#e8e2d0');for(const y of [28,22,16])b(corpo,0,y,-10,4,3,3,'#e8e2d0')}
    else if(raca==='goblin'){for(const s of [-1,1]){b(corpo,s*13,38,0,9,7,2.5,pele);b(corpo,s*19,40,0,4,4,2.5,pele)}b(corpo,0,35,8.5,4,3,4,pele)}
    else if(raca==='fera'){for(const s of [-1,1]){b(corpo,s*6,47,0,6,7,4,pele);b(corpo,s*6,47,2.2,3,4,1,'#e8a0a0')}b(corpo,0,33,8,8,5,3,'#f4ecdc');b(corpo,0,35,9.6,3,2,1,'#3a2a20');cauda(pele,cab)}
    else if(raca==='mortovivo'){olhos(corpo,37,8.4,4,'#9dffb0',3);b(corpo,0,32,7.6,9,3,1,'#e8e2d0');for(const x of [-2,1])b(corpo,x,32,8.2,.8,3,.5,'#3a3350');b(corpo,4,40,7.3,3,4,1,'#8a9080')}
    else if(raca==='demonio'){chifres('#2b1d24',4);cauda(pele,'#2b1d24');olhos(corpo,37,8.4,4,'#ffd166',3)}
    else if(raca==='fada'){orelha(4,4);for(const s of [-1,1]){b(corpo,s*14,30,-12,15,19,1,'#bfe9ff',{luz:true,op:.5});b(corpo,s*11,14,-12,9,11,1,'#e8c8ff',{luz:true,op:.5})}}
    else if(raca==='ancestral'){for(const s of [-1,1]){b(corpo,s*5.5,34,7.3,1.5,7,.8,'#8ff0e0',{luz:true});b(corpo,s*16,48,-4,3,6,3,'#8ff0e0',{luz:true})}b(corpo,0,42,7.4,3,3,.8,'#8ff0e0',{luz:true});b(corpo,0,56,-4,4,7,4,'#ffe9a8',{luz:true})}
  }
  // corpo das classes novas: chapéu, ombros e arma
  // arma em voxel (armasvoxel.js); sem o arquivo, fica a arma de caixas antiga
  const VX=typeof VOXARMA!=='undefined';
  const ESPADA_VX={adaga:{len:13,w:3,guarda:3,cabo:4},montante:{len:38,w:7,guarda:6,cabo:8},lamina:{len:20,w:5,guarda:2,cabo:4}};
  function voxArma(pai,forma,rar,el,joia,eixoLongo,luz){
    const dono=pai.userData.dono,r=Math.max(0,rar),j=joia||'#b8b2c8';
    if(forma==='machado'||forma==='martelo')return pai.add(VOXARMA.malha(forma,{len:eixoLongo?24:20,rar:r,el,joia:j},{compr:'z',lado:'y',prof:'x',em:[0,1,3]},dono));
    if(forma==='foice')return pai.add(VOXARMA.malha('foice',{len:24,rar:r,el,joia:j,osso:luz==='osso'},eixoLongo?{compr:'z',lado:'y',prof:'x',em:[0,1,3]}:{compr:'y',lado:'x',prof:'z',em:[0,2,4]},dono));
    if(forma==='cetro')return pai.add(VOXARMA.malha('cetro',{len:20,luz:luz||j},eixoLongo?{compr:'z',lado:'x',prof:'y',em:[0,1,3]}:{compr:'y',lado:'z',prof:'x',em:[0,2,4]},dono));
    if(forma==='cajado')return pai.add(VOXARMA.malha('cajado',{len:22,luz:luz||j,osso:false},{compr:'y',lado:'z',prof:'x',em:[0,0,4]},dono));
    const e=ESPADA_VX[forma]||{len:24+2*r,w:5,guarda:5,cabo:5};
    return pai.add(VOXARMA.malha('espada',{...e,rar:r,el,joia:j},{compr:'z',lado:'x',prof:'y',em:[0,1,3]},dono));
  }
  function vestirClasseNova(cls,eq,{corpo,be,bd,arma},detalhe,escuro,el){
    const d=NOVAS[cls],cor=d.cor,rar=eq.arma?.rar??-1,forma=eq.arma?.forma||d.arma,metal=rar>=3?'#d9a830':'#e8ecf4';
    if(!eq.capacete){
      if(cls==='paladino'){b(corpo,0,42,0,17,3,17,'#ffd166');b(corpo,0,52,-3,14,2,14,'#ffe9a8',{luz:true,op:.7})}
      else if(cls==='berserker'){for(const s of [-1,1]){b(corpo,s*8,44,0,4,4,6,'#6b4326');b(corpo,s*10,48,0,3,7,3,'#e8e2d0')}}
      else if(cls==='assassino'){b(corpo,0,44.5,-1,18,5,18,escuro);b(corpo,0,36,-8.5,18,15,3,escuro);b(corpo,0,32.5,7.4,15.5,5,1.5,escuro)}
      else if(cls==='monge'){b(corpo,0,41,0,16,2.5,16,'#f4ecdc');b(corpo,0,38,-10,3,9,3,'#f4ecdc')}
      else if(cls==='arcano'){b(corpo,0,42,0,16.5,2,16,detalhe);b(corpo,0,45,7,3,6,2,cor,{luz:true})}
      else if(cls==='bruxo'){b(corpo,0,45,-1,19,5,19,escuro);b(corpo,0,50,-4,10,6,10,escuro);b(corpo,0,45,8.6,4,3,1,cor,{luz:true})}
      else if(cls==='druida'){for(const s of [-1,1]){b(corpo,s*6,48,0,2.5,11,2.5,'#c9a86a');b(corpo,s*9,52,0,5,2.5,2.5,'#c9a86a');b(corpo,s*6,55,0,2.5,4,2.5,'#8ed16a')}}
      else{b(corpo,0,43.5,0,16.5,3,16,detalhe);b(corpo,0,47,7,4,6,2,cor,{luz:true})}
    }
    if(!eq.peitoral&&(cls==='paladino'||cls==='arcano')){for(const s of [-11,11])b(corpo,s,29,0,9,6,14,cls==='paladino'?'#d9d4c0':'#6a86b8')}
    if(cls==='berserker')b(corpo,0,30,-3,24,7,12,DARKP[cls]?'#2a2220':'#c9b08a');
    const maoArma=(pai,f)=>{
      if(VX&&f!=='faixas'){voxArma(pai,f,rar,el,rar>=0?COR_RAR[rar]:cor,false,cor);return}
      if(f==='martelo'){b(pai,0,1,13,3,3,24,'#5a3a24');b(pai,0,1,27,10,15,9,rar>=2?'#d9a830':'#aab2c2');b(pai,0,9,27,7,2,7,cor,{luz:true})}
      else if(f==='machado'){b(pai,0,1,11,3,3,20,'#5a3a24');b(pai,0,7,21,3,11,9,metal);b(pai,0,-4,21,3,7,8,metal)}
      else if(f==='adaga'){b(pai,0,0,0,3,6,3,'#2b2433');b(pai,0,1,5,8,2,2,cor);b(pai,0,1,13,3,2,15,metal)}
      else if(f==='foice'){b(pai,0,8,4,3,36,3,'#3a2f45');b(pai,0,26,12,3,4,18,metal);b(pai,0,21,21,3,8,4,metal);b(pai,0,26,4,6,6,6,cor,{luz:true})}
      else if(f==='faixas'){b(pai,0,1,0,8,7,9,rar>=2?COR_RAR[rar]:'#f4ecdc');b(pai,0,1,0,11,10,12,cor,{luz:true,op:.22})}
      else if(f==='cetro'){b(pai,0,8,4,3,30,3,'#d9a830');b(pai,0,27,4,9,9,9,cor,{luz:true}).rotation.set(.78,0,.78);b(pai,0,27,4,14,14,14,cor,{luz:true,op:.22})}
      else if(f==='cajado'){b(pai,0,8,4,3,36,3,'#6b4a2a');b(pai,0,27,4,8,8,8,cor,{luz:true});for(const s of [-5,5])b(pai,s,25,4,2.5,9,2.5,'#6b4a2a')}
      else{b(pai,0,0,0,3,7,3,'#2b2433');b(pai,0,1,5,11,3,3,cor);b(pai,0,1,24,4,3,36,metal);b(pai,0,1,24,7,5,36,cor,{luz:true,op:.25})}
      if(rar>=0&&f!=='faixas')b(pai,0,1,f==='espada'||f==='lamina'||f==='adaga'?5:0,5,4,4,COR_RAR[rar],{luz:true});
    };
    maoArma(arma,forma);
    if(d.duas&&!eq.secundaria)maoArma(parte(be,0,-16,3),forma);
    if(forma==='faixas')maoArma(parte(be,0,-16,0),'faixas');
  }
  function urso(){ // forma de urso do Druida: pelo escuro, ombros largos, garras e marcas de musgo
    const g=grupo(),pelo='#4a3220',p2='#5e4029',claro='#7a5636';sombra(g,26);const c=parte(g);g.userData.corpo=c;
    b(c,0,22,-4,30,24,40,pelo);b(c,0,34.6,-6,26,4,32,p2);b(c,0,36,10,28,8,16,p2);for(const [x,z] of [[-9,-14],[8,-10],[-4,0],[10,6],[0,-20],[-10,4]])b(c,x,37.4,z,4,2,4,'#3a2618');
    b(c,0,34,16,22,20,18,pelo);b(c,0,30,27,10,9,8,claro);b(c,0,32,31.5,5,3,2,'#1a0e06');b(c,0,26.6,30,8,1.4,4,'#2a160c');for(const x of [-2.4,2.4])b(c,x,25.6,31.6,1,2,1,'#e8dcc0');olhos(c,39,25.5,6,'#ffd166',3);
    for(const x of [-9,9])b(c,x,46,14,6,7,4,pelo);for(const s of [-1,1]){b(c,s*13,30,12,4,6,10,'#5d8a3e');b(c,s*14,22,-12,3,8,12,'#5d8a3e')}
    g.userData.pernas=[[-11,10],[11,10],[-11,-18],[11,-18]].map(([x,z])=>{const q=parte(c,x,11,z);b(q,0,-5,0,10,14,11,pelo);b(q,0,-11,2,10,3,7,'#2a1a10');for(const d of [-3,0,3])b(q,d,-11.6,6.4,1.6,1.6,2.4,'#e8dcc0');return q});
    voxelizar(c,null,1,g);return g;
  }
  // ---------- corpo inteiro novo (pernas longas, braços na medida, cabeça menor) e armaduras feitas para ele ----------
  // medidas em unidades do corpo: quadril na altura 30, ombro 47, cabeça de 50 a 61
  const NOVO={quadril:30,ombroX:9.4,ombroY:47.2,mao:-20.5,capaY:48};
  function mapaCorpo(o){ // peças antigas (raça, itens, extras de classe) vão para o lugar equivalente no corpo novo
    const p=o.position,s=o.scale;
    if(p.y>=29.5){p.set(p.x*.72,55.5+(p.y-36)*.72,p.z*.72);s.multiplyScalar(.72)}
    else if(p.y>=11){p.set(p.x*.7,31+(p.y-11),p.z*.66);s.set(s.x*.7,s.y,s.z*.66)}
    else{p.set(p.x*.7,31-(11-p.y)*2.4,p.z*.66);s.set(s.x*.7,s.y*2.4,s.z*.66)}
  }
  function armaduraNova(cls,D,pele,{corpo,pe,pd,be,bd,capa}){
    const {m,m2,det,escuro,roupa}=D,L={luz:true},t=D.tipo,S=SOMBRA_ROSTO;
    const couro='#3b2a1e',couro2='#55402e';
    // corpo de baixo: pescoço, cabeça, mãos (pele) e roupa por baixo
    b(corpo,0,50,0,4.6,2.4,4.6,pele);b(corpo,0,55.5,0,10.4,10.4,10.4,pele);
    b(corpo,0,31.6,0,13,3.2,8,escuro);b(corpo,0,36.2,0,12,6,7.4,roupa);b(corpo,0,44,0,14.4,10,8.4,roupa);
    for(const q of [be,bd]){b(q,0,-1,0,4.6,4,5,roupa);b(q,0,-6.5,0,4,9,4.4,roupa);b(q,0,-14.5,0,3.8,8,4.2,roupa);b(q,0,-20.5,0,3.6,4,4,pele)}
    for(const q of [pe,pd]){b(q,0,-7,0,5,14,5.4,escuro);b(q,0,-21,0,4.6,13,5,escuro);b(q,0,-28.4,1,5.4,3.6,7.6,'#2a2028')}
    const rosto=()=>{b(corpo,0,55.4,5.4,10.8,10.6,.6,S);for(const s of [-1,1])b(corpo,s*1.9,56,5.7,1.6,1.2,.4,det,L)};
    const capuz=(c,pont=0)=>{b(corpo,0,61.6,-.6,12.6,2.6,12.6,c);for(const s of [-1,1])b(corpo,s*6.1,55.4,-.6,1.4,12,12.4,c);b(corpo,0,55.4,-6.1,12.6,12,1.4,c);b(corpo,0,60.2,5.9,12.2,1.6,1,c);
      for(let i=0;i<pont;i++)b(corpo,0,63.6+i*2.4,-1.6-i*1.3,8.4-i*2.6,2.6,8.4-i*2.6,c);rosto()};
    const elmo=(c,c2)=>{b(corpo,0,56,0,12,12,12,c);b(corpo,0,62.4,0,10,1,10,c2);b(corpo,0,56.6,6.05,8.6,1.3,.4,S);b(corpo,0,56.6,6.25,7,.6,.3,det,L);b(corpo,0,53.4,6.1,1.4,4.6,.5,c2);
      for(const s of [-1,1])b(corpo,s*6.1,55,0,.5,7,10,c2);b(corpo,0,50.6,-1,9.6,2,9.6,c2)};
    const peitoPlaca=()=>{b(corpo,0,44,4.5,15,10,1.6,m);b(corpo,0,44,5.4,1.6,8,.6,m2);for(const [y,w] of [[38.4,12.6],[36.2,12.2],[34,11.8]])b(corpo,0,y,4.1,w,1.8,1.4,y===36.2?m:m2);
      b(corpo,0,44,-4.5,15,10,1.4,m);b(corpo,0,49.4,0,10,2,9.4,m2)};
    const ombreiras=(k=1)=>{for(const s of [-1,1]){b(corpo,s*10,48.6,0,7*k,3,8.8*k,m);b(corpo,s*10,46.6,0,6.4*k,2,8.2*k,m2);b(corpo,s*10,50.2,0,5.6*k,.8,7.6*k,m2);b(corpo,s*10,48.6,4.5*k,4,.8,.4,det,L)}};
    const manoplas=(c,c2)=>{for(const q of [be,bd]){b(q,0,-14,0,4.6,7,5,c);b(q,0,-10.4,0,5,1,5.4,c2);b(q,0,-20.5,0,4.2,4.4,4.6,c2);b(q,0,-1.2,0,5.4,4.6,5.8,c2)}};
    const luvas=c=>{for(const q of [be,bd]){b(q,0,-15.5,0,4.4,5,4.8,c);b(q,0,-20.5,0,4,4.2,4.4,c)}};
    const grevas=(c,c2)=>{for(const q of [pe,pd]){b(q,0,-4,0,5.8,6.4,6.2,c);b(q,0,-14.6,2.8,4.2,3,1.4,c2);b(q,0,-21.5,.2,5.2,11,5.6,c);b(q,0,-28.4,1.1,6,3.8,8.2,c2);b(q,0,-29.4,5.1,5,1.8,1,c2)}};
    const botas=c=>{for(const q of [pe,pd]){b(q,0,-24.5,.4,5.4,8,6,c);b(q,0,-28.6,1.2,5.8,3.4,8,c);b(q,0,-20.8,.4,5.8,1.2,6.4,couro2)}};
    const cinto=(c=couro)=>{b(corpo,0,31.8,0,13.8,2.4,8.8,c);b(corpo,0,31.8,4.5,2.4,2,.5,det)};
    const saia=(c,ate=6)=>{const h=31-ate;b(corpo,0,ate+h/2,0,14.2,h,8.8,c);b(corpo,0,ate+.7,0,14.8,1.4,9.4,det,t==='manto'&&cls!=='necromante'?L:undefined)};
    const capaN=(c,ate=14)=>{const h=NOVO.capaY-ate;b(capa,0,-h/2,0,14,h,1.4,c);b(capa,0,-h+.7,0,14.4,1.4,1.8,det);b(capa,0,-6,-.9,3.4,3.4,.5,det)};
    // ---- por classe ----
    if(t==='placa'){peitoPlaca();ombreiras(cls==='paladino'?1.15:1);manoplas(m,m2);grevas(m,m2);cinto(m2);
      if(cls==='espadachim'){elmo(m,m2);for(const s of [-1,1])b(corpo,s*6.6,60,-1.5,1,3.4,4,det,L);b(corpo,0,26,4.6,7,9,.8,'#1d4743');b(corpo,0,28,5.1,4,1,.4,det);capaN('#1d2a2c')}
      if(cls==='paladino'){elmo(m,m2);b(corpo,0,56.6,6.4,1.4,6,.4,det);b(corpo,0,62.4,0,10.4,.8,10.4,det);b(corpo,0,64.4,-1,2,4,9,'#5a1c22');b(corpo,0,22,4.7,7,17,.8,'#5a1c22');b(corpo,0,24,5.2,1.4,8,.4,det);b(corpo,0,26,5.2,5,1.4,.4,det);capaN('#3a1218',8)}
      if(cls==='arcano'){elmo(m,m2);for(const s of [-1,1]){b(corpo,s*5.4,63.4,.6,1.8,4,1.8,m2);b(corpo,s*6.6,66,-.8,1.4,3,1.4,det,L)}for(const [x,y] of [[-3.6,46],[3.6,46],[0,42],[-2.4,39],[2.4,39]])b(corpo,x,y,5.5,1.2,1.2,.5,det,L);capaN('#151a2c')}
    }else if(t==='couro'){
      b(corpo,0,42.5,4.4,14.2,12,1.2,m);b(corpo,0,42.5,-4.4,14.2,12,1.2,m);const tir=b(corpo,0,41,5.2,2.4,18,.8,m2);tir.rotation.z=.7;
      for(const s of [-1,1]){b(corpo,s*9.8,48,0,5.6,2.6,7,m2);b(corpo,s*9.8,46.6,3.6,5.6,.8,.6,det)}
      cinto(m2);luvas(m2);botas(m);for(const q of [pe,pd]){b(q,0,-7,0,5.4,14,5.8,roupa);b(q,0,-11,2.8,4,1.4,.6,m2)}
      if(cls==='arqueiro'){capuz(escuro);b(corpo,0,53,5.6,10,3.6,1,m);capaN(escuro,20)}
      if(cls==='assassino'){capuz(escuro);b(corpo,0,52.6,5.6,10.2,4,1.2,roupa);b(corpo,0,49.2,2.6,13,2,7,det);for(const x of [-4,-1.8])b(corpo,x,33,5,1,5,1,'#c9cfdc');for(const x of [-4,-1.8])b(corpo,x,30,5,1.4,1.4,1.4,couro);capaN(roupa,22)}
    }else if(t==='fera'){ // berserker
      b(corpo,0,43,4.4,13.4,11,1,'#3a2a20');for(const s of [-1,1]){const x=b(corpo,0,41,5.1,2.4,17,.8,m2);x.rotation.z=s*.7}
      b(corpo,0,49.6,0,17,4,11,'#2a2220');for(const [x,z] of [[-7,4],[7,4],[-8.6,-2],[8.6,-2],[0,-5.4],[-4,5],[4,5],[0,5.4]])b(corpo,x,50.6,z,3.4,3,3.4,'#3a302b');
      b(corpo,0,56,0,12,6,11.6,m);b(corpo,0,58.8,0,12.4,1.2,12,m2);b(corpo,0,55.2,5.4,10.8,4.4,.6,S);for(const s of [-1,1])b(corpo,s*5.8,53,0,1.4,6,11,'#2a2220');for(const s of [-1,1])b(corpo,s*1.9,55.6,5.7,1.6,1.2,.4,det,L);b(corpo,0,53.6,6,1.4,4,.6,m2);
      for(const s of [-1,1]){b(corpo,s*6.4,53,0,1.4,7,11,m);b(corpo,s*7.4,60,0,2.6,2.6,2.6,'#d9cfb4');b(corpo,s*9.4,62.4,-.6,2.2,3.4,2.2,'#cfc4a6');b(corpo,s*10.4,65.6,-1.6,1.8,3.4,1.8,'#e8dfc6');b(corpo,s*10.2,68.4,-2.6,1.4,2.2,1.4,'#f4eedc')}
      cinto(m);b(corpo,0,26,4.6,6,8,.8,'#2a2220');luvas('#3a2a20');for(const q of [be,bd])b(q,0,-12,0,4.6,3,4.8,m2);botas('#2a2220');for(const q of [pe,pd]){b(q,0,-7,0,5.4,14,5.8,'#3a2a20');b(q,0,-17,0,5.2,2,5.6,det)}
      b(capa,0,-12,0,15,24,1.8,'#2a2220');for(let i=0;i<5;i++)b(capa,-6+i*3,-25,0,2.4,2+(i%2)*2,1.8,'#3a302b');
    }else if(t==='pano'){ // monge
      capuz(escuro);b(corpo,0,63.6,0,16,1.2,16,'#3a2f22');b(corpo,0,65.2,0,9.6,2.4,9.6,'#3a2f22');b(corpo,0,64.4,0,10,.8,10,det);
      b(corpo,0,43,4.5,13,11,1,escuro);const fx=b(corpo,0,42,5.1,3,15,.6,roupa);fx.rotation.z=.5;cinto('#5a4a32');b(corpo,2.4,28,4.8,1.4,5,.8,'#5a4a32');
      for(let i=0;i<9;i++){const a=(i/8-.5)*2.2;b(corpo,Math.sin(a)*5.4,49-Math.cos(a)*2.2+2,4.8,1.4,1.4,1.4,i===4?det:'#3a2a1c')}
      for(const q of [be,bd]){b(q,0,-15,0,4.4,6,4.8,'#d8cdb4');b(q,0,-20.5,0,4,4.2,4.4,'#d8cdb4')}
      for(const q of [pe,pd]){b(q,0,-9,0,5.8,18,6.2,roupa);b(q,0,-19,0,5.4,2,5.8,'#d8cdb4');b(q,0,-28.6,1.2,5.6,3,7.6,'#4a3a26')}
    }else if(t==='casca'){ // druida
      b(corpo,0,57,0,11.6,8,11.4,m);for(const s of [-1,1])b(corpo,s*5.9,53,0,1.2,7,11,m);b(corpo,0,54.6,5.6,10,9,.8,m2);for(const s of [-1,1])b(corpo,s*2,55.6,6.1,1.6,1.2,.4,det,L);
      for(const s of [-1,1]){b(corpo,s*3.6,62,0,1.4,6,1.4,'#5a4632');b(corpo,s*5.8,64.6,0,4.6,1.4,1.4,'#5a4632');b(corpo,s*7.6,67,0,1.4,4.6,1.4,'#5a4632');b(corpo,s*3.6,66,0,1.4,3,1.4,'#6b5640');b(corpo,s*6.8,63.4,1.2,2,2,2,det)}
      for(const [x,y,w,h] of [[-3,46,6.4,5],[3.6,45,5.6,6.4],[-2.4,40,7,4.4],[3.6,39.4,5,4.4]])b(corpo,x,y,4.6,w,h,1.4,(x+y)%2?m:m2);b(corpo,0,44,-4.5,14.6,10,1.4,m);
      for(const s of [-1,1]){b(corpo,s*9.8,48.4,0,6.4,3,8.4,m2);b(corpo,s*9.8,50.2,.6,4.4,1.4,6,det);b(corpo,s*11,49,3.2,2.2,2.2,2.2,'#5d8a3e')}
      cinto('#4a3a26');for(const q of [be,bd]){b(q,0,-14,0,4.6,7,5,m);b(q,0,-20.5,0,4,4.2,4.4,m2)}
      for(const q of [pe,pd]){b(q,0,-6,0,5.6,11,6,m);b(q,0,-14.6,2.8,3.6,2.6,1.2,'#5d8a3e');b(q,0,-22,.2,5.2,10,5.6,m2);b(q,0,-28.5,1.2,6,3.6,8,m)}
      capaN('#3b2d1d',18);b(capa,4,-8,-.9,3,3,1,'#5d8a3e');
    }else{ // manto: mago, necromante, bruxo, invocador
      saia(roupa,4);b(corpo,0,49.4,-.6,14.4,3.2,10,escuro);b(corpo,0,40,4.6,2.6,17,.6,det,cls!=='necromante'?L:undefined);b(corpo,0,44,0,14.8,10,8.8,roupa);
      for(const q of [be,bd]){b(q,0,-8,0,4.8,14,5,roupa);b(q,0,-15.4,0,5.6,3,5.8,escuro);b(q,0,-16.4,0,5.8,.8,6,det)}
      for(const q of [pe,pd])b(q,0,-28.6,1.6,5.2,3,7.6,'#1e1a22');
      capaN(escuro,6);
      if(cls==='mago'){capuz(roupa);for(const [y,w] of [[63.4,11],[66.2,8],[68.8,5.2],[71,2.8]])b(corpo,0,y,-1.6-(66-y)*-.3,w,2.8,w,roupa);b(corpo,0,62.8,-.6,13,.8,13,det,L);for(const y of [45,40,35])b(corpo,0,y,5.4,4,.8,.4,det,L)}
      if(cls==='necromante'){capuz(escuro,2);b(corpo,0,58.6,5.7,7.4,3.6,1,m2);b(corpo,0,56,5.7,8.6,.6,.4,m);for(const x of [-2.2,0,2.2])b(corpo,x,54,5.7,1.2,1.8,.6,m2);
        for(const y of [46,43.6,41.2])b(corpo,0,y,5,10,1,.8,m2);b(corpo,0,43.6,5.4,1.6,7,.6,m);for(const s of [-1,1]){b(corpo,s*10,48.8,0,6,5,6,m2);b(corpo,s*10,49.2,3.1,4.4,3,.5,S);b(corpo,s*10-1,49.6,3.4,.9,.9,.3,det,L);b(corpo,s*10+1,49.6,3.4,.9,.9,.3,det,L)}}
      if(cls==='bruxo'){capuz(escuro,1);for(const s of [-1,1]){b(corpo,s*5.6,63.4,0,2.2,4.4,2.2,'#1a1416');b(corpo,s*7.4,66.4,-1.4,1.8,3.6,1.8,'#1a1416');b(corpo,s*8.2,68.6,-2.8,1.4,2,1.4,det,L)}for(let i=0;i<7;i++)b(corpo,-6+i*2,48-i*1.3,4.9,1.6,1.6,.9,'#57505a')}
      if(cls==='invocador'){capuz(roupa,1);b(corpo,0,59.6,6.2,11,.9,.8,m2);b(corpo,0,59.6,6.7,2.2,2.2,.6,det,L);for(const s of [-1,1])b(corpo,s*3.6,59.6,6.6,1.2,1.2,.5,det,L);b(corpo,0,44,5,5,5,.5,m2);b(corpo,0,44,5.4,2.2,2.2,.4,det,L)}
    }
  }
  function acentosNovos(eq,D,{corpo,pe,pd,be,bd}){
    const cor=it=>COR_RAR[it.rar]||COR_RAR[0],luz=it=>it.rar>=3?{luz:true}:undefined,C=eq.capacete,P=eq.peitoral,G=eq.luvas,Lc=eq.calcas,B=eq.botas;
    if(C){if(/Coroa/.test(C.nome)){b(corpo,0,63.4,0,12.8,1.8,12.8,'#c9952c');for(const x of [-4.4,0,4.4])b(corpo,x,65.6,5.6,2,3,2,'#ecc04f');b(corpo,0,63.4,6.5,1.8,1.4,.6,cor(C),{luz:true})}
      else{b(corpo,0,60.4,6.4,1.8,1.8,.6,cor(C),luz(C));if(C.rar>=2)for(const s of [-1,1])b(corpo,s*6.5,58,1,.6,1.6,1.6,cor(C),luz(C))}}
    if(P){b(corpo,0,45.4,5.6,2.2,2.2,.6,cor(P),luz(P));if(P.rar>=3&&D.tipo==='placa')for(const s of [-1,1])b(corpo,s*10,50.8,0,5.8,.6,7.8,cor(P),luz(P))}
    if(G)for(const q of [be,bd])b(q,0,-11.6,0,5.2,.8,5.6,cor(G),luz(G));
    if(Lc)for(const q of [pe,pd])b(q,0,-14.6,3.4,3,1.6,.6,cor(Lc),luz(Lc));
    if(B)for(const q of [pe,pd])b(q,0,-29.4,5.7,5.8,.8,.6,cor(B),luz(B));
  }
  // passa o modelo montado no formato antigo para o corpo novo
  function remodelar(cls,D,pele,P){
    const {g,corpo,pe,pd,be,bd,capa,arma}=P,cx=q=>q.children.filter(o=>o.isMesh&&o.geometry===caixaGeo);
    const tira=q=>{for(const o of cx(q))if(o.userData.base)q.remove(o)};[corpo,pe,pd,be,bd,capa].forEach(tira);
    for(const o of cx(corpo))mapaCorpo(o);
    for(const o of cx(corpo)){const p=o.position;if(p.y>49.5&&p.y<61.5&&p.z>4.6&&Math.abs(p.x)<5.6)corpo.remove(o)} // focinho, presas e barba ficam por baixo da máscara
    for(const c of corpo.children)if(c.isGroup&&![pe,pd,be,bd,capa].includes(c)){const t={position:c.position.clone(),scale:new T.Vector3(1,1,1)};mapaCorpo(t);c.position.copy(t.position);c.scale.multiplyScalar(.72)}
    for(const q of [be,bd]){for(const o of cx(q)){o.position.set(o.position.x*.66,o.position.y*1.28,o.position.z*.62);o.scale.multiplyScalar(.66)}
      for(const c of q.children)if(c.isGroup){c.position.set(c.position.x*.66,NOVO.mao+(c.position.y+16)*.7,Math.min(1.2,c.position.z*.25));if(c.children.length&&c.children.every(o=>o.geometry===caixaGeo||o.isSprite))c.scale.multiplyScalar(.5)}}
    for(const q of [pe,pd])for(const o of cx(q)){o.position.y=-30+(o.position.y+12)*2.4;o.scale.y*=2.4}
    for(const o of cx(capa)){o.position.y*=1.6;o.scale.y*=1.6;o.scale.x*=.72;o.position.x*=.72}
    pe.position.set(-3.4,NOVO.quadril,0);pd.position.set(3.4,NOVO.quadril,0);
    be.position.set(-NOVO.ombroX,NOVO.ombroY,0);bd.position.set(NOVO.ombroX,NOVO.ombroY,0);capa.position.set(0,NOVO.capaY,-4.8);
    g.scale.multiplyScalar(1.3/1.45);
    // a arma em equilíbrio na mão: lâminas inclinadas para frente, cajados quase em pé
    const bb=new T.Box3();arma.updateMatrixWorld(true);for(const o of arma.children){o.updateMatrix();const e=new T.Box3().setFromObject(o);if(!e.isEmpty())bb.union(e)}
    arma.position.set(0,NOVO.mao,.4);
    if(!bb.isEmpty()){const s=bb.getSize(new T.Vector3());arma.rotation.x=s.z>s.y?.55:.08}
    marcaArm=true;armaduraNova(cls,D,pele,{corpo,pe,pd,be,bd,capa});marcaArm=false;
  }
  // proporção de corpo inteiro (pernas e braços longos, cabeça menor), como nos personagens de voxel de referência
  function proporcionar(g,{corpo,pe,pd,be,bd,capa,arma}){
    const caixas=q=>q.children.filter(o=>o.isMesh&&o.geometry===caixaGeo);
    const faixa=(o,f)=>{const y0=o.position.y-o.scale.y/2,y1=o.position.y+o.scale.y/2,a=f(y0),b2=f(y1);o.position.y=(a+b2)/2;o.scale.y=Math.max(.3,b2-a)};
    const K=2.5,pernaF=y=>y<-8?y-(8*K-8):y*K; // a bota não estica; a canela e a coxa sim
    for(const q of [pe,pd])for(const o of caixas(q)){faixa(o,pernaF);o.scale.x*=.9;o.position.x*=.9}
    for(const q of [pe,pd])q.position.x*=.8;
    g.position.y=(8*K-8)*g.scale.y; // o corpo sobe o tanto que as pernas cresceram
    for(const o of caixas(corpo)){
      const cy=o.position.y;
      if(cy>30){o.position.set(o.position.x*.76,29+(cy-29)*.76,o.position.z*.76);o.scale.multiplyScalar(.76)} // cabeça e o que vai nela
      else if(cy>9.5){o.position.x*=.8;o.scale.x*=.8;o.position.z*=.85;o.scale.z*=.85}
      else{o.position.x*=.9;o.scale.x*=.9} // saia do manto
    }
    // manto e saiote acompanham as pernas compridas
    for(const o of caixas(corpo))if(o.position.y<9.5&&o.scale.y>3){const y1=o.position.y+o.scale.y/2,y0=Math.max(-16,o.position.y-o.scale.y/2-10);o.position.y=(y0+y1)/2;o.scale.y=y1-y0}
    for(const q of [be,bd]){q.position.x*=.8;q.position.y=25.5;for(const o of caixas(q)){o.position.y*=1.55;o.scale.y*=1.55;o.position.x*=.8;o.scale.x*=.78;o.scale.z*=.8;o.position.z*=.8}
      for(const c of q.children)if(c.isGroup){c.position.y*=1.55}}
    for(const o of caixas(capa)){o.position.y*=1.7;o.scale.y*=1.7;o.scale.x*=.86;o.position.x*=.86}
  }
  function heroi(cls,coroa,el,eq={},raca='humano',semProporcao=false){
    const rarArma=eq.arma?.rar??-1,forma=formaArma(eq.arma);
    const raiz=grupo(),g=parte(raiz);g.scale.setScalar(1.45);const DK=DARKP[cls],eqV=DK?{...eq,capacete:eq.capacete||OCULTO,peitoral:eq.peitoral||OCULTO}:eq,[roupa,escuro,detalhe]=DK?[DK.roupa,DK.escuro,DK.det]:NOVAS[cls]?.veste||VESTE[cls]||VESTE.espadachim,R_=RACAS[raca]||RACAS.humano,vis=arsenal.visual,pele=R_.peles[vis.pele]||R_.peles[0];
    const esc=R_.escala||[1,1,1];g.scale.set(1.45*esc[0],1.45*esc[1],1.45*esc[2]);
    sombra(g,13);
    const novo=!!DK&&!semProporcao;marcaBase=novo;
    const corpo=parte(g);raiz.userData.corpo=corpo;
    const pe=parte(corpo,-6,11,0),pd=parte(corpo,6,11,0);
    b(pe,0,-6,0,7,11,8,'#2b2433');b(pd,0,-6,0,7,11,8,'#2b2433');raiz.userData.pernas=[pe,pd];
    b(corpo,0,20,0,20,18,12,roupa);b(corpo,0,13,0,21,4,13,'#3a2a20');b(corpo,0,13,7,5,4,1,detalhe);
    b(corpo,0,36,0,15,14,14,pele);const rostoCoberto=!!DK;if(!rostoCoberto)olhos(corpo,37,8,4,cls==='necromante'?'#3ddc84':'#231507');
    // cabelo, boca, gola, fivela, bolsas, botas e barra da capa
    const cabelo=CABELOS[vis.cabelo]||CABELOS[1],pent=vis.penteado;
    if(rostoCoberto){}else if(pent<2){b(corpo,0,42,-1,16,4,15,cabelo);b(corpo,0,37,-7,16,10,2,cabelo)}
    if(pent===1&&!rostoCoberto){b(corpo,0,28,-8,17,16,3,cabelo);for(const s of [-8.5,8.5])b(corpo,s,33,-2,2.5,15,9,cabelo)}
    if(pent===2&&!rostoCoberto)for(const z of [-6,-2,2,6])b(corpo,0,45.5,z,4,6,3.5,cabelo);
    if(!rostoCoberto)b(corpo,0,32,7.2,5,1.5,1,'#7a3f3a');
    b(corpo,0,29,1,16,3,13,escuro);b(corpo,-9,12,6,5,6,4,'#6b4326');b(corpo,9,12,6,5,6,4,'#6b4326');
    for(const q of [pe,pd]){b(q,0,-10,1,8,4,11,'#4a3550');b(q,0,-6,4.5,8,2,1,detalhe)}
    const capa=parte(corpo,0,28,-8);raiz.userData.capa=capa;b(capa,0,-10,0,19,22,3,coroa?'#d9a830':escuro);b(capa,0,-21,0,20,3,4,detalhe);
    const be=parte(corpo,-13,27,0),bd=parte(corpo,13,27,0);
    b(be,0,-7,0,6,15,7,roupa);b(bd,0,-7,0,6,15,7,roupa);b(be,0,-16,0,6,5,7,pele);b(bd,0,-16,0,6,5,7,pele);
    for(const q of [be,bd]){b(q,0,-12,0,7,4,8,'#6b4326');b(q,0,0,0,8,5,9,escuro)}
    raiz.userData.outro=be;
    raiz.userData.braco=bd;
    marcaBase=false;
    const arma=parte(bd,0,-16,3);
    if(NOVAS[cls])vestirClasseNova(cls,eqV,{corpo,be,bd,arma},detalhe,escuro,el);
    else if(cls==='mago'){
      if(!eqV.capacete){b(corpo,0,45,0,22,3,22,escuro);b(corpo,0,49,0,14,6,14,escuro);b(corpo,0,55,-1,9,6,9,escuro);b(corpo,0,60,-3,5,5,5,escuro);b(corpo,0,47,0,15,2,15,detalhe);}
      const orbe={geada:'#8fd3ff',luz:'#ffe27a'}[el]||'#ff8a3d';
      if(VX){arma.add(VOXARMA.malha('cajado',{len:22,luz:orbe},{compr:'y',lado:'z',prof:'x',em:[0,0,4]},arma.userData.dono));b(arma,0,28,4,12,12,12,orbe,{luz:true,op:.3})}
      else{b(arma,0,8,4,3,34,3,rarArma>=3?'#d9a830':'#8a5a2b');b(arma,0,28,4,8,8,8,orbe,{luz:true});b(arma,0,28,4,12,12,12,orbe,{luz:true,op:.3});
      if(rarArma>=0)b(arma,0,21,4,7,3,7,COR_RAR[rarArma],{luz:true});}
    }else if(cls==='arqueiro'){
      if(!eqV.capacete){b(corpo,0,45,-1,18,6,18,escuro);b(corpo,0,38,-8,18,12,3,escuro);b(corpo,0,49,-4,8,4,8,escuro)}
      const arco=parte(be,0,-16,6);raiz.userData.arcoG=arco;if(VX)arco.add(VOXARMA.malha('arco',{rar:Math.max(0,rarArma),joia:rarArma>=0?COR_RAR[rarArma]:'#b8b2c8'},{compr:'y',lado:'z',prof:'x'},arco.userData.dono));else for(const [y,z] of [[14,-4],[9,0],[3,3],[-3,3],[-9,0],[-14,-4]])b(arco,0,y,z,3,7,3,rarArma>=2?COR_RAR[rarArma]:'#c99a55');b(arco,0,0,-5,.6,29,.6,'#f4ecdc');
      b(corpo,6,24,-10,7,20,6,'#6b4326');b(corpo,6,36,-10,6,5,5,'#f4ecdc');
    }else if(cls==='necromante'){
      if(!eqV.capacete){b(corpo,0,45,0,19,5,19,escuro);b(corpo,-9,36,0,3,15,18,escuro);b(corpo,9,36,0,3,15,18,escuro);b(corpo,0,36,-9,18,15,3,escuro)}
      if(VX){if(forma==='foice')arma.add(VOXARMA.malha('foice',{len:24,rar:Math.max(0,rarArma),joia:rarArma>=0?COR_RAR[rarArma]:'#3ddc84',osso:true},{compr:'y',lado:'x',prof:'z',em:[0,2,4]},arma.userData.dono));else arma.add(VOXARMA.malha('cajado',{len:22,luz:'#3ddc84',osso:true},{compr:'y',lado:'z',prof:'x',em:[0,0,4]},arma.userData.dono))}
      else{b(arma,0,8,4,3,34,3,'#cfc6b0');if(forma==='foice'){b(arma,0,25,11,3,4,16,'#e8ecf4');b(arma,0,21,19,3,8,4,'#e8ecf4')}else{b(arma,0,28,4,10,9,9,'#e8e2d0');olhos(arma,28,9,2,'#231507',2)}
      if(rarArma>=0)b(arma,0,21,4,7,3,7,COR_RAR[rarArma],{luz:true});}
    }else{
      if(!eqV.capacete){b(corpo,0,41.5,0,16.5,2,16,detalhe);b(corpo,0,41.5,8.2,4,3,1,'#f4ecdc',{luz:true})}
      if(!eqV.peitoral){b(corpo,-11,29,0,8,5,13,'#aeb6c8');b(corpo,11,29,0,8,5,13,'#aeb6c8')}
      if(VX)voxArma(arma,forma,rarArma,el,rarArma>=0?COR_RAR[rarArma]:'#f2a65a',true);
      else{b(arma,0,0,0,3,7,3,'#6b4326');b(arma,0,1,5,11,3,3,'#f2a65a');
      const lamina={fogo:'#ff8a3d',geada:'#8fd3ff',luz:'#ffe27a'}[el]||'#e8ecf4',cabo=forma==='machado'||forma==='martelo'||forma==='foice';
      const longa={adaga:18,montante:42,cetro:30}[forma]||30+Math.max(0,rarArma)*2,largo=forma==='montante'?6:4;
      if(cabo){
        b(arma,0,1,18,3,3,30,'#5a3a24');
        if(forma==='machado'){b(arma,0,7,30,3,11,9,lamina);b(arma,0,-5,30,3,8,9,lamina)}
        else if(forma==='martelo'){b(arma,0,1,32,9,15,9,'#d9a830');b(arma,0,9,32,7,2,7,lamina)}
        else{b(arma,0,9,31,3,14,4,lamina);b(arma,0,16,25,3,4,14,lamina)}
      }else{
        b(arma,0,1,7+longa/2,largo,3,longa,forma==='cetro'?'#d9a830':lamina);b(arma,0,1,8+longa,forma==='cetro'?7:2,forma==='cetro'?7:2,4,forma==='cetro'?lamina:'#ffffff',{luz:true});
      }
      if(el&&!cabo)b(arma,0,1,7+longa/2,8,6,longa,lamina,{luz:true,op:.28});
      if(rarArma>=0){b(arma,0,1,5,13,4,3,COR_RAR[rarArma]);b(arma,0,1,-5,4,4,4,COR_RAR[rarArma],{luz:true})}}
    }
    if(DK){ // a armadura é sempre a da classe; a peça equipada aparece nos detalhes da cor da raridade
      const resto={...eq};for(const k of ARMADURA_ESP)delete resto[k];
      vestir(resto,{corpo,pe,pd,be,bd,capa});if(!novo){marcaArm=true;armaduraDark(cls,{},{corpo,pe,pd,be,bd,capa});acentos(cls,eq,{corpo,pe,pd,be,bd,capa});marcaArm=false}
    }else vestir(eq,{corpo,pe,pd,be,bd,capa});
    tracos(raca,pele,cabelo,{corpo,capa});
    if(coroa){b(corpo,0,cls==='mago'?44:50,0,12,3,12,'#ffd166');for(const x of [-5,0,5])b(corpo,x,cls==='mago'?47:53,4,3,4,3,'#ffd166')}
    if(!semProporcao){const fx=referenciados(raiz);const tr=[];raiz.traverse(o=>{if(o.isMesh&&!fx.has(o)&&o.material.isMeshBasicMaterial&&o.material.transparent&&o.material.opacity<.5)tr.push(o)});
      for(const o of tr){const h=halo('#'+o.material.color.getHexString(),Math.max(o.scale.x,o.scale.y)*2.2,.55);h.position.copy(o.position);o.parent.add(h);o.parent.remove(o)}} // brilho translúcido vira halo (sem cubo)
    if(novo){remodelar(cls,DK,pele,{g,corpo,pe,pd,be,bd,capa,arma});marcaArm=true;acentosNovos(eq,DK,{corpo,pe,pd,be,bd});marcaArm=false}
    else if(!semProporcao)proporcionar(g,{corpo,pe,pd,be,bd,capa,arma});
    voxelizar(raiz,DARKP[cls]?cls:null);
    return raiz;
  }
  function servo(){ // esqueleto invocado: ossos escuros e olhos verdes
    const g=grupo();sombra(g,15);const c=parte(g);g.userData.corpo=c;const esc=parte(c);esc.scale.setScalar(1.05);
    esqueleto(esc,{osso:'#c9c4b2',osso2:'#a9a290',olho:'#3ddc84',pano:'#1e2a22',joia:'#3ddc84'});
    g.userData.aura=b(g,0,2,0,26,2,26,'#3ddc84',{luz:true,op:.35});
    voxelizar(c,null,1,g);return g;
  }
  // ---------- humanoides de voxel (esqueletos, mortos-vivos): corpo inteiro, ossos finos, roupa rasgada ----------
  function esqueleto(c,o={}){
    const osso=o.osso||'#d8d2c2',osso2=o.osso2||'#b9b2a0',fundo='#120e16',olho=o.olho||'#ffd166',pano=o.pano||'#7a1f24',couro=o.couro||'#4a3324',ouro=o.ouro||'#c9952c',OS={m:'osso'},PA={m:'pano'},CO={m:'couro'},OU={m:'ouro'},PL={m:'placa'};
    for(const s of [-1,1]){ // pernas
      b(c,s*2.6,15.5,0,2,9,2,osso,OS);b(c,s*2.6,10.5,0,3,2,3,osso2,OS);b(c,s*2.6,5.8,0,2,8,2,osso,OS);b(c,s*2.6,1,1.2,3,2,5,osso2,OS);b(c,s*2.6,.6,3.6,2.6,1.2,1,osso,OS);
      if(o.grevas)b(c,s*2.6,6.5,.2,3.4,5,3.4,o.grevas,PL);
    }
    b(c,0,20.5,0,8,2.4,4,osso2,OS);b(c,0,26.5,-1.2,2,11,2,osso2,OS); // bacia e espinha
    for(const [y,w] of [[24,7],[26.2,8.5],[28.4,9],[30.4,8.5]]){b(c,0,y,.6,w,1.2,5,osso,OS);b(c,0,y,3,1.6,1.2,.6,osso2,OS)} // costelas
    b(c,0,32.2,0,12,1.6,3,osso,OS); // clavícula
    // crânio com órbitas fundas e olhos acesos
    b(c,0,37.5,0,8,7.5,8,osso,OS);b(c,0,41.6,-.4,7,1,7,osso2,OS);b(c,0,33.4,.8,6,1.6,6,osso2,OS);
    for(const s of [-1,1]){b(c,s*1.9,37.8,4.1,2.4,2.4,.6,fundo);b(c,s*1.9,37.8,4.4,1,1,.4,olho,{luz:true})}
    b(c,0,35.6,4.1,1,1.4,.5,fundo);for(const x of [-1.5,0,1.5])b(c,x,34,4.1,.8,1,.5,fundo);
    for(const s of [-1,1]){ // braços
      b(c,s*6.4,28,0,2,8,2,osso,OS);b(c,s*6.4,23.4,0,3,1.8,3,osso2,OS);b(c,s*6.4,19.2,0,2,7,2,osso,OS);b(c,s*6.4,14.6,.6,2.8,2.6,2.8,osso2,OS);for(const z of [-.6,.6])b(c,s*6.4+z,12.6,1.2,.8,1.8,.8,osso,OS);
      if(o.bracadeira)b(c,s*6.4,18,0,3.2,3,3.2,o.bracadeira,PL);
      if(o.ombro)b(c,s*6,32.6,0,5,2.6,5,o.ombro,PL);
    }
    if(o.manto!==false){ // pano rasgado nos ombros e na cintura
      b(c,0,31.4,0,11,3,6,pano);for(const [x,l] of [[-4,2],[-1.5,3.5],[1.5,2.5],[4,3]])b(c,x,29.4-l/2,2.6,2,l,.8,pano);
      b(c,0,21.4,0,9.4,2,5,couro,CO);b(c,0,21.4,2.6,1.6,1.6,.6,o.joia||'#ff5d8f',{luz:true});
      for(const [x,l] of [[-3.4,6],[-1.2,8],[1.2,5],[3.4,7]]){b(c,x,20.4-l/2,2.7,2,l,.8,pano);b(c,x,20.4-l/2,-2.7,2,l*.8,.8,pano)}
      for(const s of [-1,1])b(c,s*2.2,21.4,0,1.2,2.2,5.4,ouro,OU);
    }
    return {osso,osso2,fundo,pano,couro,ouro};
  }
  // ---------- monstros ----------
  const MONSTRO3D={
    brasa(c){const r='#3a2420',r2='#4a2c26',f='#ff6a2a',R={m:'rocha'}; // demônio de rocha vulcânica com cabeça de fogo
      for(const s of [-1,1]){b(c,s*4.4,3.4,0,5.4,6.8,6.4,r,R);b(c,s*4.4,.8,1.6,6,1.6,7,r2,R);b(c,s*10.6,13,1.6,5.4,9,6,r,R);b(c,s*11,7.4,2.6,6.4,4.6,6.4,r2,R);for(const y of [9,13,17])b(c,s*13.4,y,0,1,1.4,2,f,{luz:true});for(const z of [-1.6,0,1.6])b(c,s*11+z,5.6,5.9,1.2,1.2,.6,f,{luz:true})}
      b(c,0,13,0,18,14,15,r,R);b(c,0,19.6,0,16,3,13.6,r2,R);b(c,0,8,0,15,3,13,r2,R);for(const [x,y] of [[-9.2,12],[9.2,16],[-9.2,17]])b(c,x,y,-2,.5,3,1,f,{luz:true});b(c,0,13,-7.6,8,1,.5,f,{luz:true});
      for(const [x,y,w,h] of [[-4,15,1,6],[-3,11.6,4,1],[4.4,13,1,7],[2,9.6,5,1],[0,17.4,7,1]])b(c,x,y,7.6,w,h,.4,f,{luz:true});
      for(const s of [-1,1]){b(c,s*3.4,15.6,7.6,2.6,2,.5,'#120a0a');b(c,s*3.4,15.6,7.9,1.2,1,.3,'#ffd166',{luz:true})}b(c,0,11.6,7.6,6,1.2,.5,'#ffb347',{luz:true});
      b(c,0,23.6,0,13,6,12,'#f2702a',{luz:true});b(c,-1,28.4,.6,9,5,9,'#ffa64d',{luz:true});b(c,1,32.4,-.4,5,4,5,'#ffd166',{luz:true});b(c,-.6,35.4,0,2.4,2.4,2.4,'#fff0a8',{luz:true})},
    vespa(c,g){const q='#2e1e3a',v='#9b5cd6',p='#1c1224',Q={m:'quitina'}; // vespa de carapaça escura e ferrão de osso
      b(c,0,22,2,10,9,10,q,Q);b(c,0,26.8,2,8,1,8,v,Q);b(c,0,23,9,8.4,7.4,6.4,p,Q);for(const s of [-1,1])b(c,s*5.2,22,2,.6,7,8,v,Q);for(const s of [-1,1]){b(c,s*3.8,24,11,3,4.4,3,'#ff5d8f',{luz:true});b(c,s*1.6,19.6,12.4,1.4,1.4,2.6,'#c9b89a')}
      for(let i=0;i<5;i++){const w=10-i*1.6;b(c,0,21-i*.6,-4.4-i*3.6,w,w*.85,3.6,i%2?p:v,Q);b(c,0,21-i*.6-w*.42,-4.4-i*3.6,w*.7,.8,3.4,'#120a18')}b(c,0,18,-22,1.6,1.6,4,'#e8e2d0');
      for(const s of [-1,1])for(const z of [-1.6,1.8,5])b(c,s*5.6,15,z,1,9,1,p);
      g.userData.asas=[-1,1].map(s=>{const a=parte(c,s*4.4,27.4,0);b(a,s*9,0,-2,16,.6,8,'#e8e0ff',{op:.42});b(a,s*9,.3,-2,15,.3,.6,'#3a2a4a');b(a,s*9,.3,-4,.6,.3,6,'#3a2a4a');return a})},
    couraca(c){const m='#4b5568',m2='#6a7488',e='#2a2d38',P={m:'placa'},Q={m:'quitina'}; // besouro couraçado de placas rebitadas
      b(c,0,7,0,26,6,26,e,Q);b(c,0,15,0,30,10,30,m,P);b(c,0,22,0,25,5,25,m2,P);b(c,0,26,0,17,4,17,m,P);b(c,0,28.6,0,9,1.6,9,m2,P);for(const x of [-4.5,4.5]){b(c,x,24.6,0,.8,.6,25.4,'#2a2f3c');b(c,0,24.6,x,25.4,.6,.8,'#2a2f3c')}b(c,0,20.1,0,30.4,.8,30.4,'#2a2f3c');
      for(const x of [-7.5,0,7.5])b(c,x,15,15.2,6,9,.6,x?m2:'#3d4558');for(const a of [0,1,2,3,4,5,6,7]){const an=a/8*Math.PI*2;b(c,Math.cos(an)*14.6,19.6,Math.sin(an)*14.6,2,2,2,'#9aa6c0')}
      b(c,0,11,16.6,12,9,6,e);b(c,0,12.4,19.8,9.4,2,.6,'#0c0a12');for(const s of [-1,1]){b(c,s*2.4,12.4,20.2,1.6,1,.4,'#ffd166',{luz:true});b(c,s*5,8,19.4,2,3,3,'#9aa6c0')}
      for(const [x,z] of [[-13,10],[13,10],[-13,-10],[13,-10]]){b(c,x,4,z,6,8,6,e,Q);b(c,x,1,z+1,7,2,8,m2,P);for(const t of [-2,0,2])b(c,x+t,.6,z+5.2,1,1,1.4,'#c9cfdc')}},
    saltador(c){const p='#7a5a22',p2='#5f4418',v='#c9a24a',U={m:'umida'},E={m:'escama'}; // sapo saltador de couro manchado
      for(const s of [-1,1]){b(c,s*11,8,-5,7,13,11,p2,U);b(c,s*12,1.2,-1,8,2.4,11,'#4a3410');for(const z of [3.4,5.4])b(c,s*12+z*0,1.2,z+1.6,1.6,1.4,1.6,'#4a3410');b(c,s*8,5,10,4,9,4,p2);b(c,s*8,1,12,5,2,5,'#4a3410')}
      b(c,0,12,0,20,13,22,p,U);b(c,0,9,5,14,8,15,v,E);b(c,0,20.4,8,17,9,12,p,U);for(const s of [-1,1])b(c,s*8.6,22,4,1,1,10,p2);b(c,0,16.6,14.3,15,1.4,.6,'#1a1208');
      for(const s of [-1,1]){b(c,s*5,26,8,5,5,5,v);b(c,s*5,26.4,10.6,2.6,2.6,.6,'#ffd166',{luz:true});b(c,s*5,26.4,11,.8,2.2,.4,'#120a04')}
      for(const [x,y,z] of [[-5,18,-6],[4,17,-2],[-2,19,3],[6,15,-8],[-7,14,4],[1,19,-9]])b(c,x,y,z,2.4,1,2.4,p2)},
    sanguessuga(c,g){g.userData.segmentos=[0,1,2,3].map(i=>{const s=parte(c,0,0,-i*8),w=20-i*3,h=14-i*2;b(s,0,8,0,w,h,10,i%2?'#3f5a2a':'#4f6e34',{m:'umida'});for(const z of [-3,3])b(s,0,8,z,w+.4,h+.4,.8,'#34482a');b(s,0,8,0,w+.8,h+.8,1.8,'#2a3a1c');for(const x of [-w/4,w/4])b(s,x,8+h/2,2,2,.6,2,'#7a9a4a');return s});
      b(c,0,9,6,13,11,3,'#3a1820');for(let k=0;k<8;k++){const a=k/8*Math.PI*2;b(c,Math.cos(a)*4.2,9+Math.sin(a)*3.6,7.8,1.2,1.6,.8,'#e8e2d0')}b(c,0,9,7.8,5,4,.5,'#ff3b3b',{luz:true});
      for(const s of [-1,1])b(c,s*4,15.4,4,1.4,1.4,1.4,'#ffd166',{luz:true})},
    badalo(c){const br='#7a5a2a',b2='#a07a3a',o='#d9b45a',Z={m:'bronze'},O={m:'ouro'}; // sino amaldiçoado com rachadura
      b(c,0,4,0,34,4,34,br,Z);b(c,0,6.4,0,35,1.2,35,o,O);b(c,0,12,0,28,12,28,b2,Z);b(c,0,17,0,28.6,1.2,28.6,o,O);b(c,0,22,0,22,8,22,b2,Z);b(c,0,29,0,14,6,14,br,Z);b(c,0,32.4,0,15,1,15,o,O);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;b(c,Math.sin(a)*14.2,11,Math.cos(a)*14.2,1.2,2,1.2,'#4a3418')}b(c,0,35,0,8,3,3,'#4a3418');for(const s of [-1,1])b(c,s*3,33.6,0,2,4,3,'#4a3418');
      b(c,0,1.6,0,8,4,8,'#2a1e12');for(const s of [-1,1]){b(c,s*5,14,14.2,4,4,.6,'#120a04');b(c,s*5,14,14.6,2,2,.4,'#ffd166',{luz:true})}
      for(const [x,y] of [[-2,24],[-1,21],[0,18],[1,15],[0,12],[1.6,9]])b(c,x,y,y>19?11.2:14.2,1,1.6,.5,'#120a04')},
    cristal(c,g){const K={m:'cristal'};b(c,0,2,0,16,4,16,'#3a3446',{m:'rocha'});for(const [x,z,h] of [[-6,4,8],[6,-3,6],[4,6,5]])b(c,x,4+h/2,z,3,h,3,'#5fa8c4',K);
      const n=parte(c,0,22,0);g.userData.gira=n;const m=b(n,0,0,0,14,14,14,'#6fb0cc',K);m.rotation.set(.78,0,.78);b(n,0,12,0,6,12,6,'#cfefff',{luz:true});b(n,0,-12,0,6,10,6,'#3f7a96',K);
      for(const s of [-1,1]){const k=b(n,s*11,2,0,4,9,4,'#9fd8ee',K);k.rotation.z=s*.4;b(n,0,2,s*11,4,7,4,'#7fc4dc',K)}
      for(const s of [-1,1]){b(c,s*4,23,9.4,3,3,.6,'#0c1018');b(c,s*4,23,9.7,1.4,1.4,.4,'#e8fbff',{luz:true})}},
    roseira(c,g){const U={m:'umida'};b(c,0,3,0,18,6,18,'#3a2c22',{m:'terra'});for(const a of [0,1.6,3.2,4.8]){const r=b(c,Math.cos(a)*9,2,Math.sin(a)*9,3,3,8,'#1e3424');r.rotation.y=-a}
      b(c,0,12,0,5,12,5,'#2f5a3e',{m:'casca'});for(const [y,s] of [[9,1],[13,-1],[16,1]])b(c,s*3,y,0,2,1,1,'#c9cfdc');
      const n=parte(c,0,20,0);g.userData.gira=n;b(n,0,0,0,22,10,22,'#6a1a28',U);b(n,0,4,0,16,6,16,'#8a2436',U);b(n,0,7,0,10,4,10,'#a8324a',U);for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.5;b(n,Math.cos(a)*9.6,4.2,Math.sin(a)*9.6,1,6.2,1,'#4a1020')}b(n,0,9.6,0,5,2,5,'#ff3b5a',{luz:true});
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2,e=b(n,Math.cos(a)*16,0,Math.sin(a)*16,12,2,4,'#3f6a4c');e.rotation.y=-a;const t=b(n,Math.cos(a)*22.6,0,Math.sin(a)*22.6,2,2,2,'#e8ecf4');t.rotation.y=-a}
      for(const s of [-1,1]){b(c,s*4,20,11.4,3,3,.6,'#120a0e');b(c,s*4,20,11.7,1.4,1.4,.4,'#ffd166',{luz:true})}},
    fole(c,g){const w='#4a3828',w2='#5a4632',CO={m:'couro'}; // fole de couro gelado que sopra neve
      b(c,0,28.6,0,26,3,20,w,{m:'madeira'});b(c,0,4.4,0,26,3,20,w,{m:'madeira'});for(const [y,k] of [[8,0],[11.2,1],[14.4,0],[17.6,1],[20.8,0],[24,1]])b(c,0,y,0,k?24:27,3.2,k?18:21,k?'#2f5f82':'#4f86ae',{m:'quitina'});
      for(const s of [-1,1])for(const z of [-8,8])b(c,s*12,28.6,z,2,3.4,2,'#9aa6c0');b(c,0,30.6,0,10,1,6,w2);
      b(c,0,14,14,7,7,8,'#5d6674',{m:'placa'});b(c,0,14,18.6,5,5,1.4,'#3a4250',{m:'ferro'});b(c,0,14,19.6,3,3,.6,'#cfefff',{luz:true});
      for(const s of [-1,1]){b(c,s*6,28.6,10.2,3.6,2.4,.6,'#0c1018');b(c,s*6,28.6,10.5,1.6,1.2,.4,'#bfefff',{luz:true})}g.userData.pulsa=c},
    livro(c,g){const n=parte(c,0,22,0);g.userData.asas=[-1,1].map(s=>{const a=parte(n,0,0,0);b(a,s*8,0,0,15,2,20,'#5a3424');for(const z of [-8.6,8.6])b(a,s*14.6,.4,z,2.4,2.4,2.4,'#c9952c');b(a,s*8,1.6,0,13.6,1.6,18,'#e8dcc0',{m:'papel'});for(const z of [-5,-2,1,4])b(a,s*8,2.5,z,10,.3,.6,'#8a7a5a');b(a,s*8,-1.2,0,8,.6,8,'#2a160e');return a});
      b(n,0,1,0,2.4,3.4,20.6,'#2a160e');b(n,0,5.4,0,4,4,4,'#e8dcc0');b(n,0,5.4,2.1,2.4,2.4,.4,'#ff5d8f',{luz:true});b(n,0,5.4,2.4,1,1,.3,'#120a0e');for(let i=1;i<=3;i++)b(n,0,-1-i*2.2,0,1,1.6,1,'#5a5060')},
    ventania(c,g){const n=parte(c);g.userData.gira=n;for(let i=0;i<4;i++){const s=12+i*8,y=6+i*9;b(n,0,y,0,s,4,s,'#d8f0e8',{op:.4}).rotation.y=i*.6;for(let k=0;k<3;k++){const a=k/3*Math.PI*2+i;b(n,Math.cos(a)*s/2,y,Math.sin(a)*s/2,3,3,3,'#b8d8cc')}}
      b(c,0,30,0,14,10,12,'#8aa49c',{m:'rocha'});b(c,0,34,0,10,4,8,'#a8c4ba',{m:'rocha'});for(const s of [-1,1]){b(c,s*3.6,31,6.2,3,2.4,.6,'#0c1418');b(c,s*3.6,31,6.5,1.4,1,.4,'#e8fff8',{luz:true})}b(c,0,27.4,6.2,5,1.2,.5,'#0c1418')},
    fenda(c,g){b(c,0,22,0,8,40,4,'#14082a',{luz:true});b(c,0,22,0,3,34,4.6,'#c77dff',{luz:true});
      for(const [x,y,w,h] of [[-7,32,6,10],[7,20,6,12],[-8,12,7,8],[8,34,5,8],[0,44,8,4],[0,1,10,4],[-7,22,4,6],[7,8,4,6]])b(c,x,y,0,w,h,6,(x+y)%3?'#3a2a4e':'#4e3a68',{m:'rocha'});
      for(const [x,y,z] of [[-12,26,3],[12,14,-2],[-10,40,-3],[11,40,2]])b(c,x,y,z,2.4,2.4,2.4,'#7b4fd6',{m:'cristal'});b(c,0,26,2.4,3.4,3.4,.6,'#ff5d8f',{luz:true});b(c,0,26,2.8,1.4,1.4,.4,'#120a18');g.userData.pulsa=c},
    gosma(c,g){const n=parte(c);g.userData.mole=n;b(n,0,9,0,30,18,28,'#5fbf47',{op:.7});b(n,0,22,0,20,10,18,'#5fbf47',{op:.7});
      b(n,0,10,0,12,10,12,'#24602e',{m:'umida'});b(n,0,10,0,6,6,6,'#d8d2c2',{m:'osso'});b(n,0,10,3.1,4,2,.4,'#120a0e');for(const [x,y,z] of [[-7,6,-5],[8,13,3],[3,4,-8]]){const o=b(n,x,y,z,6,1.4,1.4,'#c9c1ae');o.rotation.y=x*.2}
      b(n,-7,24,7,4,4,3,'#eaffd8',{luz:true});for(const s of [-1,1]){b(n,s*6,17,14.2,4,4,.6,'#0c2410');b(n,s*6,17,14.6,1.6,1.6,.4,'#ffd166',{luz:true})}},
    bombardeiro(c){const k=esqueleto(c,{pano:'#3d4a2a',couro:'#3a2a1c',olho:'#ff8a3d',joia:'#ff8a3d'}); // esqueleto sapador com barril de pólvora nas costas
      b(c,0,26,-6,10,12,8,'#5a3e2a',{m:'madeira'});for(const y of [21.5,30.5])b(c,0,y,-6,10.6,1.2,8.6,'#2a2228',{m:'ferro'});b(c,0,26,-1.6,1.2,12,1.2,'#2a2228');
      b(c,2,33.5,-6,1,3,1,'#c9b89a');b(c,2,35.6,-6,1.6,1.6,1.6,'#ffd166',{luz:true});b(c,-6.4,12.5,1.5,4,4,4,'#2a2228');b(c,-6.4,15,1.5,1,1.6,1,'#ffb347',{luz:true})},
    escudeiro(c){esqueleto(c,{pano:'#2c3346',olho:'#5fd0c0',ombro:'#5d6478',bracadeira:'#5d6478',grevas:'#4b5263',joia:'#5fd0c0'}); // cavaleiro esqueleto com escudo grande
      b(c,0,40,0,9,4,9,'#5d6478',{m:'placa'});b(c,0,38.6,4.2,8,1.2,.8,'#4b5263');b(c,0,43,-1,1.6,3,6,'#2c3346');
      b(c,0,23,9,22,28,2.4,'#6a7388',{m:'placa'});b(c,0,23,10.4,18,24,.8,'#3d4558',{m:'placa'});b(c,0,23,11,3,24,.6,'#b89a55',{m:'ouro'});b(c,0,27,11,18,3,.6,'#b89a55',{m:'ouro'});for(const [x,y] of [[-5,17],[6,31],[-6,33],[4,15]])b(c,x,y,10.9,2,.6,.4,'#2a2f3c');b(c,0,27,11.6,3,3,.6,'#5fd0c0',{luz:true});
      for(const [x,y] of [[-9,35],[9,35],[-9,11],[9,11]])b(c,x,y,10.6,1.4,1.4,.6,'#c9cfdc')},
    toupeira(c,g){const corpo=parte(c);g.userData.emerso=corpo;const f='#4a3424',f2='#5a402e',PE={m:'pelo'}; // toupeira escavadora de garras grandes
      b(corpo,0,12,0,22,16,26,f,PE);b(corpo,0,20.6,-1,18,3,22,f2,PE);for(const [x,z] of [[-8,-8],[6,-10],[-4,6],[8,4],[0,-12],[-9,2]])b(corpo,x,21.4,z,3,2,3,'#2e2018');
      b(corpo,0,11,16,11,9,9,'#b07a6a');b(corpo,0,12,21,5,4,2,'#ff8fa0');b(corpo,0,8.4,20.6,6,1,1,'#2a1410');for(const x of [-1.2,1.2])b(corpo,x,9.4,21,.8,1.4,.6,'#e8dcc0');
      for(const s of [-1,1]){b(corpo,s*4.4,16.4,19.6,1.6,1,.6,'#ffd166',{luz:true});b(corpo,s*12,7,13,6,5,9,f2,PE);for(const z of [-1.6,0,1.6])b(corpo,s*12+z,4.4,18.4,1.2,1.6,3,'#e8dcc0')}
      const monte=parte(c);g.userData.monte=monte;b(monte,0,3,0,34,6,34,'#4a3426',{m:'terra'});b(monte,0,8,0,20,6,20,'#5a4030',{m:'terra'});b(monte,6,12,-4,8,6,8,'#4a3426',{m:'terra'});for(const [x,z] of [[-12,8],[13,-6],[-6,-13],[9,12]])b(monte,x,7,z,4,3,4,'#6b6478',{m:'rocha'})},
    arauto(c){esqueleto(c,{pano:'#5a3a14',ouro:'#e0b040',olho:'#ffd166',ombro:'#c9952c',joia:'#ffd166'}); // arauto esqueleto com coroa e trompa
      b(c,0,41.8,0,8.6,1.6,8.6,'#c9952c');for(const x of [-3,0,3])b(c,x,43.6,3.6,1.4,2.4,1.4,'#ecc04f');b(c,0,43.6,4.4,1,1,.6,'#ff5d8f',{luz:true});
      b(c,0,25,-4,13,22,1.6,'#6b4a1a',{m:'pano'});b(c,0,14.5,-4,14,1.4,1.8,'#e0b040',{m:'ouro'});
      b(c,7.6,16,3,1.6,1.6,10,'#c9952c',{m:'ouro'});b(c,7.6,16,9,3.6,3.6,2,'#ecc04f',{m:'ouro'});b(c,7.6,16,10.2,2.4,2.4,.6,'#2a1a0a')}
  };
  function monstro(tipo){
    const g=grupo();sombra(g,15);const c=parte(g);g.userData.corpo=c;
    const m=parte(c);m.scale.setScalar(1.4);
    (MONSTRO3D[tipo]||MONSTRO3D.couraca)(m,g);
    voxelizar(c,null,1,g,true);
    g.userData.elite=b(g,0,2,0,42,2,42,'#ff5d8f',{luz:true,op:.45});
    g.userData.protege=b(g,0,3,0,36,2,36,'#ffd166',{luz:true,op:.4});
    return g;
  }

  // ---------- objetos de luta ----------
  const OBJETO={
    braseiro(c,g){const f='#2e2a34',f2='#45404e';b(c,0,4,0,26,8,26,f);for(const [x,z] of [[-11,-11],[11,-11],[-11,11],[11,11]])b(c,x,1.6,z,5,3.2,5,f2);b(c,0,10,0,20,4,20,f2);b(c,0,15,0,34,6,34,f);b(c,0,18.4,0,38,1.6,38,'#5a5466');
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;b(c,Math.cos(a)*16,18.8,Math.sin(a)*16,3,3,3,'#6b6478')}b(c,0,19,0,26,1,26,'#2a0a04');
      const f2_=parte(c,0,22,0);g.userData.fogo=f2_;b(f2_,0,5,0,18,12,18,'#ff6a2a',{luz:true});b(f2_,-1,14,1,11,9,11,'#ffa64d',{luz:true});b(f2_,1,21,-1,5,6,5,'#ffd166',{luz:true})},
    estandarte(c){b(c,-14,34,0,4,68,4,'#5a3a22');for(const y of [10,40,60])b(c,-14,y,0,5,2,5,'#c9952c');b(c,-14,70,0,8,6,8,'#c9952c');b(c,-14,74,0,4,4,4,'#ecc04f');b(c,2,64,0,34,3,3,'#5a3a22');
      b(c,3,46,0,30,34,2,'#5a2a7a');b(c,3,46,1.2,24,28,.6,'#7a3a9e');b(c,3,48,1.6,8,10,.6,'#ffd166');b(c,3,48,2,4,4,.4,'#c77dff',{luz:true});for(const x of [-10,-3,4,11,16])b(c,x,27,0,4,4,2,'#5a2a7a')},
    ovo(c){b(c,0,2,0,24,4,24,'#3a2e44');for(const [x,z] of [[-10,6],[9,-8],[0,11]])b(c,x,5,z,4,4,4,'#4a3a58');b(c,0,10,0,16,14,16,'#d8ccec');b(c,0,19,0,12,6,12,'#e8e0f8');b(c,0,23,0,7,3,7,'#e8e0f8');
      for(const [x,y] of [[-3,14],[0,12],[3,16],[1,19]])b(c,x,y,8.2,1.6,2,.6,'#5a3a7a');b(c,0,15,8.4,3,3,.4,'#c77dff',{luz:true})},
    alma(c,g){const n=parte(c,0,18,0);g.userData.flutua=n;b(n,0,0,0,11,13,11,'#9df0e3',{luz:true});b(n,0,-8,0,7,5,7,'#6fd0c4',{luz:true});b(n,0,-12,0,4,4,4,'#4fb0a4',{luz:true});b(n,0,0,0,19,21,19,'#5fd0c0',{luz:true,op:.3});olhos(n,2,6,3,'#1c1835',2)},
    cristal(c){b(c,0,2,0,24,4,24,'#3a2a38');for(const [x,z,h] of [[-8,5,10],[8,-4,8],[5,8,6]])b(c,x,4+h/2,z,4,h,4,'#c8506a');b(c,0,9,0,9,14,9,'#a8405a');const m=b(c,0,26,0,18,18,18,'#ff8fa0');m.rotation.set(.78,0,.78);b(c,0,42,0,8,12,8,'#ffd0d8',{luz:true});b(c,0,26,0,6,6,22,'#ffb0c0')},
    pilar(c){const p='#5a5468',p2='#6e6880',p3='#8a84a0';b(c,0,4,0,48,8,48,p);b(c,0,9,0,42,2,42,p2);b(c,0,34,0,32,48,32,p2);for(const x of [-16,-8,0,8,16])b(c,x,34,16.2,3,46,.6,p);b(c,0,60,0,40,4,40,p3);b(c,0,66,0,46,8,46,p);
      for(const [x,y] of [[-6,24],[4,40],[-2,50]])b(c,x,y,16.4,4,2,.6,'#3a3448');b(c,0,34,16.6,6,6,.6,'#8fd3ff')},
    fraco(c,g){const n=parte(c,0,22,0);g.userData.gira=n;b(n,0,0,0,22,22,22,'#ffd166',{luz:true});g.userData.nucleo=b(n,0,0,0,26,9,9,'#231507',{luz:true});for(const s of [-1,1])b(n,0,s*13,0,10,4,10,'#c9952c');
      b(c,0,5,0,30,10,30,'#4a3a2e');b(c,0,10.6,0,32,1.2,32,'#c9952c');for(const [x,z] of [[-14,-14],[14,-14],[-14,14],[14,14]])b(c,x,13,z,3,6,3,'#c9952c')}
  };
  function objeto(tipo){const g=grupo();sombra(g,18);const c=parte(g);g.userData.corpo=c;const m=parte(c);m.scale.setScalar(tipo==='pilar'?1.15:1.3);(OBJETO[tipo]||OBJETO.pilar)(m,g);voxelizar(c,null,1,g);return g}

  // ---------- chefes ----------
  const CHEFE={
    aranha(c,g,r,k){const e='#2e2438',e2='#3e344c',Q={m:'quitina'}; // aranha-mãe de carapaça e ampulheta acesa
      b(c,0,30,-14,42,28,38,e,Q);b(c,0,40,-14,34,8,30,e2,Q);b(c,0,44.6,-14,22,2,18,e,Q);for(const z of [-28,-20,-8,0])b(c,0,30,z,42.6,1,1,'#120c16');b(c,0,40,-14,6,16,.8,'#e5586e',{luz:true});b(c,0,40,-14,14,3,.8,'#e5586e',{luz:true});
      for(const [x,z] of [[-12,-26],[10,-30],[-8,-4],[14,-8],[0,-32]])b(c,x,44.4,z,3,1.6,3,'#3a3040');
      b(c,0,28,16,28,22,22,e2,Q);b(c,0,36,16,22,5,18,e,Q);for(const [x,y,s] of [[-6,33,4],[6,33,4],[-3,37,3],[3,37,3],[-9,30,2.4],[9,30,2.4]]){b(c,x,y,27.2,s,s,.8,'#120a10');b(c,x,y,27.6,s*.5,s*.5,.5,'#ff5d8f',{luz:true})}
      for(const s of [-1,1]){b(c,s*5,22,28,3,8,3,'#e8e2d0');b(c,s*5,17.4,29,2,3,2,'#c9c1ae')}
      g.userData.patas=[];for(let i=0;i<8;i++){const s=i<4?1:-1,z=(i%4-1.5)*16,a=parte(c,s*20,30,z);b(a,s*12,6,0,22,6,6,e2,Q);b(a,s*23,8,0,5,5,5,e,Q);b(a,s*28,-6,0,6,26,6,e2,Q);b(a,s*28,-20,0,4,8,4,e,Q);for(const [x,y] of [[8,9.4],[16,9.4],[31.4,0],[31.4,-10]])b(a,s*x,y,0,1,1.6,1,'#4a3a52');b(a,s*28,-25,1,3,4,3,'#e5586e');g.userData.patas.push(a)}},
    cavaleiro(c,g,r,k){const m='#3a3c4a',m2='#55586a'; // cavaleiro caído: armadura vazia, cabeça de fogo e montante
      for(const s of [-1,1]){b(c,s*11,8,0,12,16,14,m);b(c,s*11,2,3,14,4,18,m2);b(c,s*11,20,0,13,10,15,m2);b(c,s*11,15,7.6,6,4,1.4,m2)}
      b(c,0,30,0,34,8,22,m2);b(c,0,44,0,42,22,26,m);b(c,0,46,13.4,22,18,1.6,m2);b(c,0,46,14.4,3,16,.8,'#ff8a3d',{luz:true});for(const y of [36,39])b(c,0,y,13,30,1.6,1.4,m2);
      for(const s of [-1,1]){b(c,s*27,56,0,18,10,24,m2);b(c,s*27,61.6,0,16,2,22,m);b(c,s*27,52,12.4,14,2,.8,'#ff8a3d',{luz:true})}b(c,0,58,0,16,6,16,m2);b(c,0,40,-14,36,40,2,'#2a1410');
      const ch=parte(c,0,82,0);g.userData.flutua=ch;b(ch,0,0,0,18,17,17,'#ff6a2a',{luz:true});b(ch,0,10,0,12,9,12,'#ffa64d',{luz:true});b(ch,1,17,0,6,6,6,'#ffd166',{luz:true});olhos(ch,1,9,4,'#231507',4);
      b(c,-30,42,0,11,28,12,m);b(c,-30,28,0,12,8,13,m2);
      const bd=parte(c,32,44,6);g.userData.braco=bd;b(bd,0,0,0,11,28,12,m);b(bd,0,-12,0,12,8,13,m2);if(VX){const w=parte(bd,0,-14,4);w.scale.setScalar(1.6);w.add(VOXARMA.malha('espada',{len:36,w:7,guarda:7,cabo:7,rar:4,el:'fogo',joia:'#ff8a3d'},{compr:'z',lado:'y',prof:'x',em:[0,0,0]},bd.userData.dono))}else b(bd,0,-14,22,5,5,46,'#e8ecf4')},
    mimico(c,g,r,k){const w='#5a3620',w2='#3e2414',f='#4a4c58'; // baú mímico de tábuas e ferro
      b(c,0,18,0,62,34,42,w);for(const y of [8,18,28])b(c,0,y,21.3,62,1,.6,w2);for(const x of [-30,30])b(c,x,18,0,4,36,44,f);b(c,0,2,0,64,4,44,f);
      b(c,0,18,22,66,8,2,'#c9952c');b(c,0,35,0,54,3,34,'#2a0a14');b(c,0,38,14,18,4,22,'#c8405a');b(c,0,37,4,30,2,20,'#3a0a14');
      const t=parte(c,0,38,-20);g.userData.tampa=t;b(t,0,10,20,64,20,44,w);for(const x of [-30,30])b(t,x,10,20,4,22,46,f);b(t,0,21,20,66,2,46,f);b(t,0,22,20,50,6,32,w2);b(t,0,8,43,12,12,3,'#c9952c');b(t,0,8,44.6,5,6,.6,'#120a04');
      for(let i=-3;i<=3;i++){b(c,i*8.5,39,19,5,8,4,'#e8e2d0');b(t,i*8.5,-3,39,5,8,4,'#e8e2d0')}olhos(t,14,43,18,'#ffd166',7);for(const s of [-1,1])b(t,s*18,14,43.6,10,2,.6,'#120a04')},
    sineiro(c,g,r,k){const s=parte(c);g.userData.balanca=s;const br='#6a4a22',b2='#8a6430',o='#d9b45a',Z={m:'bronze'},O={m:'ouro'}; // sineiro: sino colossal gravado
      b(s,0,14,0,86,18,76,br,Z);b(s,0,24,0,90,5,80,o,O);b(s,0,36,0,66,30,58,b2,Z);b(s,0,46,0,68,2,60,o,O);b(s,0,60,0,48,22,42,br,Z);b(s,0,72,0,50,2,44,o,O);for(let i=0;i<16;i++){const a=i/16*Math.PI*2,gr=i%2?4:2;b(s,Math.sin(a)*24.4,62,Math.cos(a)*21.4,2,gr,1,'#3a2610')}for(const x of [-30,-15,15,30])b(s,x,14,38.4,6,2,.8,'#3a2610');b(s,0,76,0,22,12,20,'#4a3418');
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;b(s,Math.cos(a)*30,36,Math.sin(a)*27,4,8,4,'#4a3418')}
      olhos(s,48,31,10,'#ffd166',7);b(s,0,6,20,18,16,18,'#2a1e12');for(const [x,y] of [[-4,40],[-2,34],[0,28],[3,22]])b(s,x,y,y>30?29.6:38.6,2,4,.8,'#120a04')},
    ferreira(c,g,r,k){const m='#2c3446',fe='#4a4c58'; // ferreira de gelo: avental de couro e martelo
      for(const s of [-1,1]){b(c,s*16,14,0,18,28,20,m);b(c,s*16,2,4,20,4,24,fe)}b(c,0,46,0,54,38,34,k);b(c,0,40,18,36,30,4,'#4a3020');b(c,0,52,18.6,30,2,1,'#2a1a10');
      for(const [y,w] of [[66,44],[30,50]])b(c,0,y,0,w,3,36,fe);b(c,0,76,0,26,22,24,'#9fd6e6');b(c,0,76,12.4,20,14,.6,'#6fb0cc');olhos(c,78,13,6,'#1c1835',5);b(c,0,91,0,30,8,28,'#e8fbff');for(const x of [-10,0,10])b(c,x,98,0,5,8,5,'#cfefff',{luz:true});
      b(c,-36,48,0,16,34,18,k);b(c,-36,30,0,18,8,20,fe);const bd=parte(c,36,58,0);g.userData.braco=bd;b(bd,0,-12,0,16,32,18,k);b(bd,0,-28,0,18,8,20,fe);
      if(VX){const w=parte(bd,0,-28,8);w.scale.setScalar(1.9);w.add(VOXARMA.malha('martelo',{len:22,rar:3,el:'geada',joia:'#8fd3ff'},{compr:'z',lado:'y',prof:'x',em:[0,0,0]},bd.userData.dono))}else{b(bd,0,-26,20,8,8,34,'#6b4326');b(bd,0,-26,40,30,26,18,'#8fd3ff')}},
    rei(c,g,r,k){const m='#2a1f45'; // rei lich: manto, coroa e cetro de orbe
      b(c,0,8,0,58,16,44,m);b(c,0,1,0,60,2,46,'#c9952c');b(c,0,32,0,44,34,30,k);b(c,0,32,15.4,8,30,.8,'#c9952c');for(const y of [22,30,38])b(c,0,y,15.6,30,1.2,.6,'#8a6a2a');
      b(c,0,38,-18,58,58,6,'#5a1a1a');b(c,0,10,-18,60,4,7,'#c9952c');for(const s of [-1,1]){b(c,s*26,48,0,16,8,22,'#cfc6b0');b(c,s*26,53,0,12,3,18,'#a89f87')}
      b(c,0,62,0,28,24,26,'#cfc6b0');b(c,0,52,3,20,6,20,'#a89f87');for(const s of [-1,1]){b(c,s*7,64,13.2,8,8,1,'#0c0a10');b(c,s*7,64,13.8,3,3,.6,'#3ddc84',{luz:true})}b(c,0,58,13.2,3,4,1,'#0c0a10');for(const x of [-6,-2,2,6])b(c,x,52,13.2,2,3,.8,'#e8e2d0');
      b(c,0,77,0,32,7,30,'#c9952c');for(const x of [-13,0,13])b(c,x,85,0,6,11,6,'#ecc04f');b(c,0,78,15.4,5,4,.8,'#3ddc84',{luz:true});
      const bd=parte(c,30,42,4);g.userData.braco=bd;b(bd,0,0,0,11,26,12,k);b(bd,0,-6,8,4,60,4,'#8a6a2a');for(const y of [-30,8,20])b(bd,0,y,8,6,2,6,'#c9952c');b(bd,0,28,8,14,14,14,'#c77dff',{luz:true});for(const s of [-1,1])b(bd,s*7,30,8,2,12,2,'#c9952c')},
    carrasco(c,g,r,k){const p='#1e1a22',c2='#3a3040'; // carrasco encapuzado com machado enorme
      for(const s of [-1,1]){b(c,s*12,10,0,18,20,16,p);b(c,s*12,1.6,3,20,3.2,20,'#2a2028')}b(c,0,40,0,40,42,28,k);b(c,0,26,14.6,26,30,.8,'#3a2a20');b(c,0,22,0,42,4,30,'#3a2a20');b(c,0,22,15.4,6,4,.6,'#9aa6c0');
      for(let i=0;i<6;i++)b(c,-15+i*6,44,14.6,2,8,.6,'#5a2020');b(c,0,72,0,28,24,28,p);b(c,0,84,-4,20,8,20,p);b(c,0,90,-8,10,6,10,p);b(c,0,68,14,16,12,3,'#0e0b1f');olhos(c,71,17,4,'#e5586e',4);
      b(c,-30,42,0,13,30,13,k);b(c,-30,26,0,14,6,14,c2);const bd=parte(c,30,52,4);g.userData.braco=bd;b(bd,0,-6,0,13,30,13,k);b(bd,0,-22,0,14,6,14,c2);
      if(VX){const w=parte(bd,0,-22,6);w.scale.setScalar(2.2);w.rotation.x=-1.2;w.add(VOXARMA.malha('machado',{len:26,rar:2,joia:'#e5586e'},{compr:'z',lado:'y',prof:'x',em:[0,0,0]},bd.userData.dono))}else{b(bd,0,4,12,5,82,5,'#6b4326');b(bd,0,36,26,4,26,28,'#e8e8ef')}},
    dragao(c,g,r,k){const e='#5a1a1e',bel='#c98a3a'; // dragão de escamas escuras
      b(c,0,34,-6,56,40,66,k);for(let i=0;i<6;i++)b(c,0,55,-30+i*10,10,4,6,e);b(c,0,22,0,44,10,58,bel);for(let i=0;i<5;i++)b(c,0,17,-22+i*10,40,1.2,6,'#8a5a22');
      for(const [x,z] of [[-22,10],[22,10],[-22,-22],[22,-22]]){b(c,x,10,z,12,20,14,k);b(c,x,1.6,z+5,14,3.2,10,e);for(const d of [-4,0,4])b(c,x+d,1,z+11,2,2,3,'#e8e2d0')}
      b(c,0,30,28,40,28,14,bel);b(c,0,58,34,26,30,24,k);const cab=parte(c,0,76,52);g.userData.cabeca=cab;b(cab,0,0,0,36,26,34,k);b(cab,0,-6,22,24,14,16,e);b(cab,0,-12,22,22,2,16,'#2a0a0c');
      for(const x of [-9,-3,3,9]){b(cab,x,-10.6,29,2,4,2,'#e8e2d0');b(cab,x,-1.4,29,2,3,2,'#e8e2d0')}olhos(cab,6,19,11,'#ffd166',7);for(const s of [-1,1]){b(cab,s*12,16,-6,5,14,5,'#d9cfb4');b(cab,s*14,24,-12,4,8,4,'#e8dfc6');b(cab,s*6,15,6,4,4,8,e)}
      for(let i=0;i<4;i++)b(c,0,30-i*5,-46-i*18,26-i*5,20-i*3,20,k);for(let i=0;i<4;i++)b(c,0,42-i*5,-46-i*18,6,6,12,e);
      g.userData.asas=[-1,1].map(s=>{const a=parte(c,s*26,54,-6);b(a,s*34,8,0,66,4,30,'#7a2a2e');b(a,s*72,2,-4,28,4,22,'#7a2a2e');b(a,s*40,12,13,78,5,5,k);for(const x of [20,40,60])b(a,s*x,8.6,-2,3,4.4,30,e);return a})},
    devorador(c,g,r,k){b(c,0,58,0,130,104,96,k);b(c,0,58,0,134,8,100,'#1e3a2c');b(c,0,120,0,96,28,70,'#2f5f47');for(const [x,z] of [[-30,-20],[20,10],[-10,25],[35,-25],[0,-30]])b(c,x,134.6,z,10,4,10,'#1e3a2c');
      b(c,0,48,50,92,48,6,'#14081a');b(c,0,40,48,70,20,4,'#c8405a');for(let i=-4;i<=4;i++){b(c,i*10,70,52,7,14,6,'#e8e2d0');b(c,i*10,28,52,7,14,6,'#e8e2d0')}olhos(c,100,50,34,'#ffd166',13);olhos(c,120,37,14,'#ffd166',8);
      for(const [x,y] of [[-50,90],[50,80],[-45,30],[48,25]])b(c,x,y,48.6,8,8,2,'#5fbf47',{luz:true});
      g.userData.tentaculos=[];for(const s of [-1,1])for(let i=0;i<3;i++){const a=parte(c,s*64,22+i*8,i*26-26),elos=[];for(let j=1;j<=6;j++)elos.push(b(a,s*j*20,0,j*i*4,22,18-j*2,18-j*2,k));g.userData.tentaculos.push(elos)}},
    colecionador(c,g,r,k){b(c,0,16,0,54,32,42,k);b(c,0,1.6,0,56,3.2,44,'#2a1e14');for(let i=0;i<5;i++)b(c,-20+i*10,22,21.2,6,8,.8,['#c77dff','#ffd166','#5fd0c0','#e5586e','#7fd66b'][i]);
      b(c,0,44,0,36,28,28,k);b(c,0,44,14.4,6,24,.6,'#c9952c');for(const s of [-1,1]){b(c,s*22,48,0,10,8,18,'#3a2a20');b(c,s*20,30,8,8,6,10,'#5a4030')}
      b(c,0,68,0,22,22,22,'#c9b098');olhos(c,69,12,5,'#231507',4);b(c,0,62,11.2,8,1.6,.6,'#3a1a10');b(c,-5,69,11.6,6,6,.6,'#c9952c');b(c,-5,69,12,4,4,.4,'#bfefff',{luz:true});
      b(c,0,81,0,30,4,30,'#1e1a22');b(c,0,90,0,18,14,18,'#1e1a22');b(c,0,84.4,0,18.6,2,18.6,'#5a1a1a');
      g.userData.orbita=[0,1,2].map(()=>{const h=parte(c,0,0,0);b(h,0,0,0,18,18,18,'#d8d2c2');b(h,0,-6,1,14,6,14,'#b9b2a0');for(const s of [-1,1]){b(h,s*4,1,9.2,5,5,.8,'#120a0e');b(h,s*4,1,9.6,2,2,.4,'#ff5d8f',{luz:true})}return h})},
    relojoeiro(c,g,r,k){b(c,0,12,0,30,24,24,'#1f4650');for(const s of [-1,1])b(c,s*10,1.6,4,14,3.2,22,'#14323a');b(c,0,54,0,66,66,26,k);b(c,0,54,0,70,70,22,'#8a6a2a');b(c,0,54,14,50,50,4,'#e8dcc0');b(c,0,54,16.4,42,42,.6,'#d8cba8');
      g.userData.ponteiros=[18,24].map(l=>{const h=parte(c,0,54,18);b(h,0,l/2,0,4,l,3,'#231507');b(h,0,l,0,6,4,3,'#231507');return h});for(let i=0;i<12;i++){const a=i/12*Math.PI*2;b(c,Math.sin(a)*21,54+Math.cos(a)*21,17,i%3?3:5,i%3?3:5,2,i%3?'#8a6a2a':'#c9952c')}
      b(c,0,54,18.6,5,5,1.4,'#c9952c');for(const [x,y] of [[-38,30],[38,30],[-38,78],[38,78]])b(c,x,y,0,8,8,8,'#c9952c');
      b(c,0,94,0,24,14,22,'#2f8f8a');b(c,0,102,0,16,4,14,'#1f6a66');olhos(c,95,12,5,'#f4ecdc',4);b(c,-40,44,0,12,34,12,k);b(c,40,44,0,12,34,12,k);for(const s of [-1,1])b(c,s*40,24,0,14,6,14,'#8a6a2a')},
    rainha(c,g,r,k){b(c,0,8,0,86,16,70,'#3a1838');for(let i=0;i<7;i++)b(c,-36+i*12,1,35,8,2,2,'#c9952c');b(c,0,24,0,62,20,52,k);b(c,0,24,26.4,40,16,.8,'#5a2a58');b(c,0,48,0,38,32,30,k);b(c,0,48,15.4,6,26,.6,'#c9952c');
      b(c,0,64,0,30,4,28,'#c9952c');b(c,0,74,0,24,22,22,'#d8c0b0');olhos(c,75,12,5,'#c77dff',5);b(c,0,68,11.4,6,1.4,.6,'#5a1a3a');b(c,0,70,-12,30,36,6,'#1e1030');b(c,0,89,0,30,7,28,'#c9952c');
      for(const [x,h] of [[-12,12],[0,20],[12,12]]){b(c,x,92+h/2,0,6,h,6,'#ecc04f');b(c,x,92+h,0,4,4,4,'#c77dff',{luz:true})}
      for(const s of [-1,1]){b(c,s*28,50,0,10,28,10,k);b(c,s*28,34,0,8,4,8,'#d8c0b0');b(c,s*24,62,0,14,6,14,'#5a2a58')}
      g.userData.orbita=[0,1,2,3,4,5].map(()=>{const h=parte(c);const m=b(h,0,0,0,9,16,9,'#c77dff',{luz:true});m.rotation.z=.78;b(h,0,0,0,4,20,4,'#e8d0ff',{luz:true});return h})}
  };
  // lote 3: material de cada peça dos chefes pela cor (k = cor própria do chefe)
  const MAT_CHEFE={
    cavaleiro:{'3a3c4a':'placa','55586a':'placa','2a1410':'pano'},
    mimico:{'5a3620':'madeira','3e2414':'madeira','4a4c58':'ferro',c9952c:'ouro',e8e2d0:'osso'},
    ferreira:{k:'couro','2c3446':'placa','4a4c58':'ferro','4a3020':'couro','9fd6e6':'cristal','6fb0cc':'cristal',e8fbff:'cristal'},
    rei:{k:'pano','2a1f45':'pano',c9952c:'ouro','8a6a2a':'ouro','5a1a1a':'pano',cfc6b0:'osso',a89f87:'osso',ecc04f:'ouro'},
    carrasco:{k:'queimado','1e1a22':'pano','3a2a20':'couro','3a3040':'ferro','5a2020':'pano','2a2028':'ferro','9aa6c0':'placa'},
    dragao:{k:'escama','5a1a1e':'quitina',c98a3a:'escama','7a2a2e':'umida',e8e2d0:'osso',d9cfb4:'osso',e8dfc6:'osso'},
    devorador:{k:'quitina','1e3a2c':'quitina','2f5f47':'quitina',e8e2d0:'osso',c8405a:'umida'},
    colecionador:{k:'pano','2a1e14':'madeira','3a2a20':'couro','5a4030':'couro',c9952c:'ouro','1e1a22':'pano','5a1a1a':'pano',d8d2c2:'osso',b9b2a0:'osso'},
    relojoeiro:{k:'madeira','1f4650':'placa','14323a':'ferro','8a6a2a':'bronze',c9952c:'ouro','2f8f8a':'placa','1f6a66':'placa'},
    rainha:{k:'pano','3a1838':'pano','5a2a58':'pano',c9952c:'ouro','1e1030':'pano',ecc04f:'ouro'}
  };
  function chefe(id,def){
    const g=grupo();sombra(g,def.r*1.4);const fora=parte(g);g.userData.corpo=fora;const c=parte(fora);c.scale.setScalar(id==='devorador'?1:1.2);
    if(CHEFE[id])CHEFE[id](c,g,def.r,def.cor);
    const MC=MAT_CHEFE[id];if(MC){const kc=new T.Color(def.cor||'#000').getHexString();c.traverse(o=>{if(!o.isMesh||o.geometry!==caixaGeo||o.userData.m||o.material.isMeshBasicMaterial)return;const h=o.material.color.getHexString(),m=MC[h]||(h===kc?MC.k:null);if(m)o.userData.m=m})}
    else if(id==='caido'){const h=heroi('espadachim',false);h.scale.setScalar(1.15);for(const m of h.userData.mats.values())m.color.lerp(new T.Color(def.cor),.75);c.add(h);g.userData.sub=h}
    else b(c,0,def.r,0,def.r*1.6,def.r*2,def.r*1.6,def.cor);
    if(id!=='caido')voxelizar(c,null,1,g,true);
    if(g.userData.tentaculos)g.userData.tentaculos=g.userData.tentaculos.map(l=>l.map(m=>{ // cada elo vira voxel e continua animado sozinho
      const pai=m.parent,tmp=new T.Group();tmp.userData={dono:g,mats:g.userData.mats};const cx=b(tmp,0,0,0,m.scale.x,m.scale.y,m.scale.z,'#'+m.material.color.getHexString(),m.userData.m?{m:m.userData.m}:undefined);
      voxelizar(tmp,null,1,new T.Group(),true);const v=tmp.children.find(o=>o.userData.voxel)||cx;v.position.copy(m.position);pai.remove(m);pai.add(v);return v}));
    g.userData.canal=b(g,0,3,0,def.r*2.8,2,def.r*2.8,'#ffd166',{luz:true,op:.4});
    g.userData.estrelas=[0,1,2].map(()=>b(g,0,0,0,8,8,8,'#ffd166',{luz:true}));
    return g;
  }

  // ---------- reserva de modelos ----------
  function pegar(chave,criar){
    const l=pools[chave]||(pools[chave]=[]),i=usados[chave]||0;usados[chave]=i+1;
    if(!l[i]){l[i]=criar();cena.add(l[i])}
    l[i].visible=true;return l[i];
  }
  const no=(o,x,y,alt=0)=>o.position.set(x-W/2,alt,y-H/2);
  const virar=(o,a)=>{o.rotation.y=Math.PI/2-a};

  // ---------- cenário ----------
  function pintarChao(n){
    const c=chaoTex.image,x=c.getContext('2d'),base=new T.Color(CHAO[n-1]);
    let s=n*977;const rand=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let j=0;j<20;j++)for(let i=-1;i<24;i++){
      const px=i*40+(j%2)*20,py=j*30,cor=base.clone().offsetHSL(0,0,(rand()-.5)*.07+.03);
      x.fillStyle='#'+cor.getHexString();x.fillRect(px/2,py/2,20,15);
      x.fillStyle='rgba(0,0,0,.35)';x.fillRect(px/2,py/2+14,20,1);x.fillRect(px/2+19,py/2,1,15);
      x.fillStyle='rgba(255,255,255,.07)';x.fillRect(px/2,py/2,19,1);
      for(let k=0;k<3;k++){x.fillStyle=rand()<.5?'rgba(0,0,0,.18)':'rgba(255,255,255,.08)';x.fillRect(px/2+(rand()*18|0),py/2+(rand()*13|0),2,1)}
    }
    chaoTex.needsUpdate=true;
    paredes.userData.mats.forEach(m=>{if(m.userData.parede!==undefined)m.color.copy(base).offsetHSL(0,0,m.userData.parede)});
    andarPintado=n;
  }
  function textura(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.colorSpace=T.SRGBColorSpace;return t;
  }
  function montarParedes(){
    paredes=grupo();cena.add(paredes);
    const bloco=(x,y,z,w,h,d,tom)=>{const m=b(paredes,x,y,z,w,h,d,tom>0?'#888888':'#777777',{['t'+tom]:1});m.material.userData.parede=tom};
    for(let i=0;i<16;i++){const x=-450+i*60;bloco(x,22,-290,58,44,34,i%2?.02:.06);bloco(x,56,-290,58,22,34,i%2?.07:.03);if(i%2)bloco(x,74,-290,28,14,34,.1)}
    for(const s of [-1,1])for(let i=0;i<9;i++){const z=-240+i*60;bloco(s*492,16,z,30,32,58,i%2?.02:.06);if(i%3===0)bloco(s*492,44,z,36,24,36,.1)}
    for(let i=0;i<16;i++)bloco(-450+i*60,4,312,58,8,18,i%2?0:.04);
    // 3ª pessoa: paredes até o teto nos quatro lados e teto escuro
    for(let i=0;i<16;i++){bloco(-450+i*60,140,-290,58,120,34,.12);bloco(-450+i*60,104,520,58,192,18,.12)}
    for(const s of [-1,1])for(let i=0;i<15;i++)bloco(s*492,116,-300+i*60,30,168,62,.12);
    {const t=b(paredes,0,214,110,1100,8,1000,'#16111c');t.castShadow=t.receiveShadow=false}
    b(paredes,0,-12,0,3200,20,2400,'#0c0918');
    for(const [x,z] of [[-330,-268],[330,-268],[-472,40],[472,40]]){
      const t=grupo();t.position.set(x,0,z);cena.add(t);b(t,0,36,0,7,22,7,'#6b4326');
      const fogo=parte(t,0,52,0);b(fogo,0,0,0,11,12,11,'#ff8a3d',{luz:true});b(fogo,0,8,0,6,9,6,'#ffd166',{luz:true});
      const h=halo('#ff8a2a',110,.55);h.position.y=6;fogo.add(h);
      const luz=new T.PointLight('#ff9a4d',2,380,0);luz.position.set(x*.93,70,z*.9);cena.add(luz);tochas.push({fogo,luz,halo:h});
    }
  }

  function iniciar(){
    if(!T)return false;
    cvs=document.getElementById('c3');
    try{ren=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'high-performance'})}catch(e){return false}
    ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
    cena=new T.Scene();cena.background=new T.Color('#0b0814');cena.fog=new T.Fog('#0b0814',650,1800);
    cam=new T.PerspectiveCamera(55,BW/BH,4,2600);
    posicionarMenu();
    luzAmb=new T.HemisphereLight('#b4aed4','#3a2a24',1.5);cena.add(luzAmb);
    luzSol=new T.DirectionalLight('#ffe4cc',1.35);luzSol.shadow.bias=-.0008;luzSol.shadow.normalBias=1.5;
    Object.assign(luzSol.shadow.camera,{left:-1150,right:1150,top:1150,bottom:-1150,near:100,far:2600});cena.add(luzSol,luzSol.target);
    luzHeroi=new T.PointLight('#b98cff',.9,230,0);cena.add(luzHeroi);
    chaoTex=textura(480,300);
    chao=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshLambertMaterial({map:chaoTex}));chao.rotation.x=-Math.PI/2;chao.receiveShadow=true;cena.add(chao);
    decalTex=textura(960,600);decalCtx=decalTex.image.getContext('2d');
    decal=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:decalTex,transparent:true,depthWrite:false}));
    decal.rotation.x=-Math.PI/2;decal.position.y=2;cena.add(decal);
    montarParedes();
    pedacos=new T.InstancedMesh(caixaGeo,new T.MeshBasicMaterial(),900);pedacos.frustumCulled=false;cena.add(pedacos);
    solidos=new T.InstancedMesh(caixaGeo,new T.MeshLambertMaterial(),500);solidos.frustumCulled=false;solidos.count=0;cena.add(solidos);
    for(let i=0;i<5;i++){const l=new T.PointLight('#ff8a3d',0,200,0);cena.add(l);brilhos.push(l)}
    for(let i=0;i<(fino?4:1);i++){const l=new T.PointLight('#ff9240',0,340,0);cena.add(l);extras.push(l)}
    for(let i=0;i<(fino?3:1);i++){const l=new T.PointLight('#9a5cff',0,300,1.45);cena.add(l);magicas.push(l)} // luz curta dos cristais
    medir();ok=true;return true;
  }
  // tamanho: numa partida o jogo ocupa a janela inteira; fora dela volta ao quadro 8:5
  function medir(){
    const cw=cvs.clientWidth||960,ch=cvs.clientHeight||600;
    const pedido=typeof arsenal!=='undefined'?arsenal.grafico:undefined;
    if(pedido==='leve')leve=true;else if(pedido==='alta')leve=false;
    const resol=typeof opc==='function'?opc('resolucao'):1,sombras=typeof opc==='function'?opc('sombras'):true;
    const chave=[cw,ch,cheia,leve,devicePixelRatio,resol,sombras].join();if(chave===medida)return;medida=chave;
    if(!cheia){VW=W;VH=H}
    else if(cw/ch>=1.15){VH=ch<500?520:600;VW=Math.round(VH*cw/ch)}
    else{VW=cw<600?500:760;VH=Math.round(VW*ch/cw)}
    let pr=leve?1:Math.min(devicePixelRatio||1,fino?1.5:1.75);
    pr=Math.min(pr,Math.sqrt((leve?900e3:fino?2.4e6:1.3e6)/(cw*ch)));
    pr*=resol; // resolução interna escolhida nas configurações
    BW=Math.round(cw*pr);BH=Math.round(ch*pr);
    ren.setPixelRatio(1);ren.setSize(BW,BH,false);cam.aspect=cw/ch;cam.updateProjectionMatrix();
    luzSol.castShadow=!leve&&sombras;const lado=fino?2048:1024;if(luzSol.shadow.mapSize.x!==lado){luzSol.shadow.mapSize.set(lado,lado)}
  }
  // aparelho que não dá conta passa para o modo leve sozinho (só quando a qualidade é automática)
  function vigiar(){
    const agora=performance.now(),d=agora-antesMs;antesMs=agora;
    if(leve||!cheia||(typeof arsenal!=='undefined'&&arsenal.grafico)||d>500)return;
    quadros++;if(d>36)lentos++;if(quadros>=150){if(lentos>100){leve=true;medida=''}quadros=lentos=0}
  }
  // ---------- câmera em primeira pessoa ----------
  // nos olhos do herói: o mouse vira para os lados (cam3p.yaw) e olha para cima e para baixo (cam3p.pitch, 0 a 1)
  const OLHO=56;let ultimoCam=null,passada=0,balanco=0;
  function posicionarMenu(){cam.fov=30;cam.updateProjectionMatrix();cam.position.set(0,140,420);cam.lookAt(0,40,60);cam.updateMatrixWorld()}
  const olharV=()=>clamp((cam3p.pitch-.35)*1.5,-.55,.95); // ângulo para baixo (negativo = para cima)
  function cameraPrimeira(dt,treme){
    const fov=opc('fov')*(typeof zoomMira==='number'?zoomMira:1);if(Math.abs(cam.fov-fov)>.05){cam.fov=fov;cam.near=2;cam.updateProjectionMatrix()}
    const a=cam3p.yaw,v=olharV(),hx=p.x-W/2,hz=p.y-H/2;
    // balanço leve ao andar (desligado para quem pede menos movimento)
    const anda=ultimoCam?Math.hypot(p.x-ultimoCam.x,p.y-ultimoCam.y):0;ultimoCam={x:p.x,y:p.y};
    if(anda<40){passada+=anda;balanco+=((anda>.3?1:0)-balanco)*Math.min(1,dt*8)}
    const bob=MENOS_MOV||!opc('balanco')?0:Math.sin(passada*.09)*2.2*balanco,tr=treme&&opc('tremor')?rnd(-3,3):0;
    cam.position.set(hx+tr,OLHO+bob+(p.esq>0?-10:0),hz+tr);
    cam.lookAt(hx+Math.cos(a)*Math.cos(v)*100,OLHO+bob-Math.sin(v)*100,hz+Math.sin(a)*Math.cos(v)*100);cam.updateMatrixWorld();
  }
  const MENOS_MOV=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- braços e arma na tela (cena própria, desenhada por cima: não atravessa parede) ----------
  let cenaVM=null,camVM=null,vm=null;
  let VM_ABRE=9;
  function maos(dt,t){
    if(!cenaVM){cenaVM=new T.Scene();camVM=new T.PerspectiveCamera(62,1,1,600);cenaVM.add(new T.AmbientLight('#ffffff',1.1));const l=new T.DirectionalLight('#ffe2b8',1.1);l.position.set(30,80,60);cenaVM.add(l)}
    const cls=p.classe||'espadachim',eq=visuais(),raca=p.raca||arsenal.raca,vis=arsenal.visual,coroa=arsenal.conquistas.includes('coroa');
    const chave=[cls,coroa,p.el||null,raca,vis.pele,...Object.values(eq).map(x=>x.id)].join(':');
    if(!vm||vm.chave!==chave){
      if(vm)cenaVM.remove(vm.raiz);
      const raiz=heroi(cls,coroa,p.el||null,eq,raca,true),u=raiz.userData,corpo=u.corpo; // na mão: proporção antiga, a arma fica onde sempre esteve
      corpo.children.forEach(c=>c.visible=c===u.braco||c===u.outro);
      corpo.parent.children.forEach(c=>{if(c!==corpo)c.visible=false});
      for(const q of [u.braco,u.outro])q.children.forEach(c=>{if(c.isMesh)c.visible=false}); // como no Barony: só a arma aparece, sem braço nem mão
      raiz.traverse(o=>{o.castShadow=o.receiveShadow=false;if(o.material){o.material.side=T.DoubleSide;if(o.material.transparent||o.isSprite)o.visible=false}}); // brilhos transparentes tampariam a tela
      raiz.scale.x=-1; // visto de dentro: a mão da arma fica à direita da tela
      cenaVM.add(raiz);vm={chave,raiz,u};
    }
    let estoca=0;const u=vm.u,bate=p.corte>0?Math.min(1,p.corte/.16):0,arco=cls==='arqueiro'||NOVAS[cls]?.atk.k==='arco',duas=NOVAS[cls]?.duas||cls==='monge';
    const anda=balanco*(MENOS_MOV||!opc('balanco')?0:1),bob=Math.sin(passada*.09),resp=Math.sin(t*2.2)*.03;
    // câmera nos olhos do boneco (o boneco olha para +z)
    camVM.aspect=cam.aspect;camVM.updateProjectionMatrix();camVM.position.set(0,62,-44);camVM.lookAt(0,40,100);
    if(arco){const r_=[-1.2,.35,.25];u.outro.rotation.set(r_[0]+resp,r_[1],r_[2]);u.braco.rotation.set(-1.1-bate*.3,-.2,.4*bate)}
    else if(cls==='espadachim'||duas||NOVAS[cls]?.atk.k==='arma'){
      u.braco.rotation.set(bate?-1.75:-1.05+resp+bob*.04*anda,bate?(bate-.5)*2.6:.12,bate?-.3:.05);
      u.outro.rotation.set(duas?(bate?-1.6:-.9+resp):-.35,duas?-(bate-.5)*2:0,-.1);
    }else{u.braco.rotation.set(-.22-bate*.9+resp+bob*.04*anda,-.1,.18);u.outro.rotation.set(-.45,0,-.1)} // cajado de pé, ergue no ataque
    {const defe=p.defende||querDefender(),carg=carregando?cargaVisual:0; // defesa: arma atravessada à frente; carga: arma puxada para trás
      if(p.mira&&arco){u.outro.rotation.set(-1.45,-.25,.15);u.braco.rotation.set(-1.3,.3,.2)} // mirando: arco erguido no centro
      else if(defe){if(arco)u.braco.rotation.set(-.75,.5,.6);else{u.braco.rotation.set(-1.5,.9,1.15);u.outro.rotation.set(duas?-1.35:-.85,duas?-.7:-.25,-.4)}}
      else if(carg>0&&!bate){const tr=nivelCarga>=2?Math.sin(t*55)*.035:0;u.braco.rotation.set(-1.05+carg*.75+tr,-.55*carg,-.45*carg)}
      else if(bate&&p.sf&&!arco){const f=p.sf,k=bate; // cada passo da sequência tem um movimento próprio
        if(f==='reverso'){u.braco.rotation.set(-1.75,-(k-.5)*2.6,.3);if(duas)u.outro.rotation.set(-1.6,(k-.5)*2,-.1)}
        else if(f==='linha'){u.braco.rotation.set(-.2,.12,0);if(duas)u.outro.rotation.set(-.2,-.12,0);estoca=k}
        else if(f==='vertical'||f==='anel'){u.braco.rotation.set(-.55-k*2.3,.1,0);if(duas)u.outro.rotation.set(-.55-k*2.3,-.1,0)}
        else if(f==='chute'){u.braco.rotation.set(-.6,.2,.3);u.outro.rotation.set(-.6,-.2,-.3);estoca=-k}}}
    // braços mais para os lados e um pouco abertos: o centro da tela fica livre para a mira
    {const ab=VM_ABRE;if(u.braco.userData.x0===undefined){u.braco.userData.x0=u.braco.position.x;u.outro.userData.x0=u.outro.position.x}
      const lado=Math.sign(u.braco.userData.x0-u.outro.userData.x0)||1;u.braco.position.x=u.braco.userData.x0+lado*ab;u.outro.position.x=u.outro.userData.x0-lado*ab;
      u.braco.rotation.z+=lado*.12;u.outro.rotation.z-=lado*.12}
    {const ag=vm.u.arcoG;if(ag){if(p.mira&&arco){ // mirando: arco em pé, no centro da tela, com a corda perto da mira
        u.outro.rotation.set(-1.5,0,0);ag.rotation.set(1.5,1.35,0);u.outro.position.x=u.outro.userData.x0*.18;u.braco.rotation.set(-1.4,.55,.2)}
      else ag.rotation.set(0,0,0)}}
    const conjura=!arco&&!(cls==='espadachim'||duas||NOVAS[cls]?.atk.k==='arma');
    vm.raiz.position.set(duas||arco?0:-8,bob*1.2*anda-(conjura?8:0)-14+(p.mira&&arco?7:0)+(estoca<0?estoca*10:estoca*12),(conjura?26:0)+(estoca>0?estoca*14:0)); // arma entra por baixo, à direita // cajados ficam mais longe: a ponta é grande
    ren.autoClear=false;ren.clearDepth();ren.render(cenaVM,camVM);ren.autoClear=true;
  }

  // ponto do chão no centro da tela (a mira); sempre à frente do herói, entre 60 e 700
  function miraCentro(){
    const a=cam3p.yaw;v3.set(0,0,.5).unproject(cam).sub(cam.position).normalize();
    let L=700;if(v3.y<-.01){const d=(16-cam.position.y)/v3.y,x=cam.position.x+v3.x*d+W/2,y=cam.position.z+v3.z*d+H/2;L=(x-p.x)*Math.cos(a)+(y-p.y)*Math.sin(a)}
    L=clamp(L,60,700);return{x:p.x+Math.cos(a)*L,y:p.y+Math.sin(a)*L};
  }

  // ---------- Expedição: cenário próprio e câmera que acompanha ----------
  let fabrica,aberto=null;const fixas=[];
  function cenarioAberto(vivo){
    const m=vivo&&corrida.exp;
    if(aberto&&(!m||aberto.m!==m||aberto.versao!==m.versao&&m.portas.filter(q=>q.chave==='rachada'&&q.aberta).length!==aberto.secretas)){cena.remove(aberto.raiz);aberto=null}
    if(m&&!aberto){fabrica=fabrica||EXP3D({T,grupo,parte,b,halo});aberto=fabrica.montar(m);aberto.secretas=m.portas.filter(q=>q.chave==='rachada'&&q.aberta).length;for(const l of extras)l.color.set(aberto.luz||'#ff9240');cena.add(aberto.raiz)}
    const arena=!aberto;
    paredes.visible=arena;chao.visible=arena;if(decor)decor.raiz.visible=arena;
    tochas.forEach((o,i)=>{if(!fixas[i])fixas[i]={g:o.fogo.parent,x:o.fogo.parent.position.x,z:o.fogo.parent.position.z,lx:o.luz.position.x,lz:o.luz.position.z};
      fixas[i].g.visible=arena;if(arena)o.luz.position.set(fixas[i].lx,70,fixas[i].lz)});
  }
  // as 4 luzes de tocha passam a iluminar as tochas mais próximas
  function acenderPerto(cx,cz){
    const perto=aberto.tochas.filter(q=>!q.item||q.item.aceso).map(q=>[Math.hypot(q.x-cx,q.z-cz),q]).sort((a,b)=>a[0]-b[0]);
    const em=q=>[q.x+(q.dx||0)*26,q.y||80,q.z+(q.dz??1)*26]; // a luz sai para o lado em que a tocha está virada
    tochas.forEach((o,i)=>{const q=perto[i]?.[1];if(q)o.luz.position.set(...em(q));else o.luz.intensity=0});
    const det=!!aberto.detalhado;
    extras.forEach((l,i)=>{const q=perto[tochas.length+i]?.[1];if(q){l.position.set(...em(q));l.intensity=det?1.9*700:1.9;l.decay=det?1.45:0;l.distance=det?520:340}else l.intensity=0});
    const mg=(aberto.magicos||[]).map(q=>[Math.hypot(q.x-cx,q.z-cz),q]).sort((a,b)=>a[0]-b[0]);
    magicas.forEach((l,i)=>{const q=mg[i]?.[1];if(q&&det){l.position.set(q.x,40,q.z);l.intensity=380}else l.intensity=0});
  }

  // ---------- tema do andar ----------
  let montador,decor;
  function trocarTema(n){
    montador=montador||CENARIO3D({grupo,parte,b});
    if(decor)cena.remove(decor.raiz);
    decor=montador.montar(n);cena.add(decor.raiz);
    for(const o of tochas){o.luz.color.set(decor.tema.fogo);o.fogo.children[0].material=o.mat||(o.mat=o.fogo.children[0].material.clone());o.mat.color.set(decor.tema.fogo);o.halo.material.color.set(decor.tema.fogo)}
  }

  // ---------- estilhaços, poeira e impacto ----------
  let detritos=[],solidos,antigos=[],chaveSala='',clarao=0,vidaAntes=0,dano=0;
  const poeira=Array.from({length:70},()=>({x:(Math.random()-.5)*900,z:(Math.random()-.5)*560,y:Math.random()*120,f:Math.random()*6.28}));
  const COR_MONSTRO={brasa:'#e5586e',vespa:'#c77dff',couraca:'#7d8aa5',saltador:'#e0c062',sanguessuga:'#7fa84f',badalo:'#c99a55',cristal:'#bfe9f2',roseira:'#b5485a',fole:'#8fd3ff',livro:'#a06a4a',ventania:'#d8f0e8',fenda:'#7b4fd6',arauto:'#ffd166',gosma:'#7ed957',bombardeiro:'#f08a4b',escudeiro:'#9aa6c0',toupeira:'#a9774f'};
  function estilhacar(x,y,cor,n,forca=1,alt=20,tam=7){
    for(let i=0;i<n&&detritos.length<500;i++)detritos.push({x:x+rnd(-10,10),y:alt+rnd(-8,14),z:y+rnd(-10,10),vx:rnd(-150,150)*forca,vy:rnd(80,280)*forca,vz:rnd(-150,150)*forca,v:rnd(.7,1.5),s:rnd(tam*.55,tam*1.25),g:rnd(0,6),cor});
  }
  function impactos(dt){
    // compara com o quadro anterior: assim funciona também na tela dos convidados
    const chave=andar+':'+(corrida.sala?.tipo||'')+':'+(corrida.luta?1:0)+':'+corrida.salasFeitas;
    const agora=inimigos.filter(e=>e.hp>0).map(e=>({tipo:e.obj?'obj':e.boss?e.id:e.tipo,boss:!!e.boss,obj:!!e.obj,x:e.x,y:e.y,r:e.r,cor:e.boss?e.def.cor:e.obj?'#a9a1b5':COR_MONSTRO[e.tipo]||'#e5586e',flash:e.flash>0,livre:true}));
    if(chave===chaveSala){
      for(const a of antigos){
        let m=null,md=90;for(const q of agora)if(q.livre&&q.tipo===a.tipo){const d=Math.hypot(q.x-a.x,q.y-a.y);if(d<md){md=d;m=q}}
        if(m){m.livre=false;if(m.flash&&!a.flash)estilhacar(m.x,m.y,m.cor,m.boss?5:3,.7,m.boss?40:20,5)}
        else if(a.boss){estilhacar(a.x,a.y,a.cor,90,1.7,50,15);estilhacar(a.x,a.y,'#ffd166',40,2,60,7);clarao=.6}
        else{estilhacar(a.x,a.y,a.cor,a.obj?10:18,1,18,a.r*.55);estilhacar(a.x,a.y,'#f4ecdc',4,1.3,24,4)}
      }
    }else if(!chave.startsWith(chaveSala.split(':')[0]+':'))detritos=[];
    chaveSala=chave;antigos=agora;
    // heróis: clarão vermelho ao perder vida
    if(p.hp<vidaAntes-.5)dano=.35;vidaAntes=p.hp;
    dano=Math.max(0,dano-dt);clarao=Math.max(0,clarao-dt);
    for(const q of detritos){
      q.v-=dt;q.vy-=700*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.g+=dt*8;
      if(q.y<q.s/2){q.y=q.s/2;q.vy*=-.35;q.vx*=.7;q.vz*=.7;q.g=0}
    }
    detritos=detritos.filter(q=>q.v>0);
  }
  function desenharDetritos(t){
    let n=0;
    for(const q of detritos){M.position.set(q.x-W/2,q.y,q.z-H/2);M.rotation.set(q.g,q.g*.7,0);M.scale.setScalar(q.s*Math.min(1,q.v*2));M.updateMatrix();solidos.setMatrixAt(n,M.matrix);solidos.setColorAt(n,C.set(q.cor));n++}
    solidos.count=n;solidos.instanceMatrix.needsUpdate=true;if(solidos.instanceColor)solidos.instanceColor.needsUpdate=true;M.rotation.set(0,0,0);
  }

  // ---------- luz dos feitiços ----------
  const brilhos=[];
  function iluminarMagias(vivo){
    const fontes=[];
    if(vivo){
      for(const q of explosoes)if(!q.feixe)fontes.push([q.x,q.y,q.cor||'#ff8a3d',3*q.v/q.max+.4,260]);
      for(const c of campos)if(c.av<=0&&c.k!=='espinhos')fontes.push([c.x,c.y,c.cor||'#ff8a3d',1.6,230]);
      for(const m of magias)if(m.k!=='flecha')fontes.push([m.x,m.y,m.k==='novo'?m.cor:m.k==='raio'?'#3ddc84':m.k==='perfurante'?'#8ed16a':'#ff9a4d',m.k==='bola'?2.2:1.1,170]);
      for(const o of tiros)fontes.push([o.x,o.y,o.meu?'#5fd0c0':'#e5586e',.8,120]);
    }
    brilhos.forEach((l,i)=>{const f=fontes[i];if(!f){l.intensity=0;return}l.position.set(f[0]-W/2,40,f[1]-H/2);l.color.set(f[2]);l.intensity=f[3];l.distance=f[4]});
  }

  // ---------- quadro ----------
  let tAnt=0;
  function quadro(){
    vigiar();cheia=!!p&&estado!=='menu'&&!!(corrida.expedicao||corrida.exp);
    document.body.classList.toggle('jogando',cheia);medir();
    for(const k in usados)usados[k]=0;
    const t=tempo,vivo=!!p&&estado!=='menu',dt=clamp(t-tAnt,0,.1);tAnt=t;
    if(andar!==andarPintado){pintarChao(andar);trocarTema(andar)}
    cenarioAberto(vivo);
    const boss=vivo&&inimigos.find(e=>e.boss);
    const treme=tremor>0&&estado==='jogo';
    // o centro das luzes e dos avisos no chão fica à frente do herói, onde a câmera olha
    let ax=0,az=0;if(vivo){ax=p.x-W/2+Math.cos(cam3p.yaw)*220;az=p.y-H/2+Math.sin(cam3p.yaw)*220}
    luzSol.position.set(ax-260,760,az+380);luzSol.target.position.set(ax,0,az);
    if(vivo)cameraPrimeira(dt,treme);else posicionarMenu();
    if(vivo)impactos(dt);else{detritos=[];antigos=[];dano=0}
    decor.vivos.forEach((o,i)=>{o.position.y=54+Math.sin(t*2+i)*6;o.rotation.y=t*.8+i});
    const escuro=vivo&&((boss&&boss.id==='rainha'&&boss.fase===1)||(corrida.mapa?.escuro&&emMapa()&&!corrida.salasFeitas)||(corrida.exp&&EXP.noEscuro()));
    luzAmb.intensity=escuro?.3:.95;luzSol.intensity=escuro?.15:.6; // masmorra: a luz vem das tochas
    {const det=!!aberto?.detalhado; // visual detalhado: ambiente frio, névoa mais perto, tochas com queda
      if(det!==visualDet){visualDet=det;luzAmb.color.set(det?'#6c78b0':'#b4aed4');luzAmb.groundColor.set(det?'#1c1424':'#3a2a24');const f=det?'#0c0a16':'#0b0814';cena.fog.color.set(f);cena.background.set(f);cena.fog.near=det?380:650;cena.fog.far=det?1300:1800;ren.toneMappingExposure=det?1.4:1.15;
        for(const o of tochas){o.luz.decay=det?1.45:0;o.luz.distance=det?520:380}}
      if(det){luzAmb.intensity=escuro?.4:1.25;luzSol.intensity=escuro?.18:.35}}
    tochas.forEach((o,i)=>{const f=1+Math.sin(t*11+i*2)*.15+Math.sin(t*23+i)*.08;o.fogo.scale.set(f,f*1.1,f);o.luz.intensity=(escuro?.8:2.3)*f*(visualDet?900:1);o.halo.material.opacity=.5*f});
    if(!aberto){for(const l of extras)l.intensity=0;for(const l of magicas)l.intensity=0}
    luzHeroi.visible=vivo;
    if(aberto){acenderPerto(ax,az);aberto.quadro(corrida.exp,t)}
    decal.position.set(ax,2,az);
    if(vivo){luzHeroi.position.set(p.x-W/2,80,p.y-H/2+20);luzHeroi.intensity=escuro?2.8:.9;herois(t);cenarioSala(t);criaturas(t);efeitos(t)}
    else{const eq=visuais(),h=pegar(['menu',arsenal.classe,...Object.values(eq).map(x=>x.id)].join(':'),()=>heroi(arsenal.classe,false,null,eq));h.position.set(0,0,60);h.rotation.y=Math.sin(t*.5)*.6}
    // avisos de golpe no chão
    decalCtx.setTransform(1,0,0,1,0,0);decalCtx.clearRect(0,0,960,600);
    const marcas=vivo&&(zonas.length||campos.length||perigos.length);
    if(marcas){const antes=g;decalCtx.setTransform(960/W,0,0,600/H,-ax*960/W,-az*600/H);g=decalCtx;try{desenharZonas();desenharCampos();desenharAvisosPerigos()}finally{g=antes}}
    decal.visible=!!marcas;if(decal.visible)decalTex.needsUpdate=true;
    if(vivo){camposDe(t);perigosDe(t)}
    iluminarMagias(vivo);desenharDetritos(t);
    particulas(vivo);
    for(const k in pools)for(let i=usados[k]||0;i<pools[k].length;i++)pools[k][i].visible=false;
    ren.render(cena,cam);
    if(vivo&&p.hp>0&&estado!=='fim')maos(dt,t);
  }
  function herois(t){
    const coroa=arsenal.conquistas.includes('coroa');
    heroisVisiveis().forEach((h,i)=>{
      const cls=h.classe||'espadachim',meu=h===p,el=h.el||null;
      const eq=meu?visuais():pecasDe(h.eqv,cls);
      const raca=h.raca||arsenal.raca,vis=arsenal.visual;
      const o=pegar(['heroi',cls,coroa,el,raca,vis.pele,vis.cabelo,vis.penteado,...Object.values(eq).map(x=>x.id)].join(':'),()=>heroi(cls,coroa,el,eq,raca)),u=o.userData;
      if(meu&&estado!=='menu'){o.visible=false;return} // primeira pessoa: sem o próprio boneco
      const ant=ultimo[i]||{x:h.x,y:h.y,t,anda:0};
      if(t!==ant.t){const v=Math.hypot(h.x-ant.x,h.y-ant.y)/Math.max(.001,t-ant.t);ant.anda=v>30?.15:Math.max(0,ant.anda-(t-ant.t));ant.x=h.x;ant.y=h.y;ant.t=t}
      ultimo[i]=ant;
      const passo=ant.anda>0?Math.sin(t*11.5):0; // passada mais longa: pernas compridas
      no(o,h.x,h.y,h.montaria?14:0);virar(o,h.dir||0);o.scale.setScalar(cheia?1.15:1);
      u.pernas[0].rotation.x=passo*.55;u.pernas[1].rotation.x=-passo*.55;
      u.corpo.position.y=Math.abs(passo)*2;u.capa.rotation.x=ant.anda>0?.5+passo*.1:.08+Math.sin(t*2)*.04;
      const bate=h.corte>0?h.corte/.16:0,resp=Math.sin(t*2.6+i)*.6;
      u.outro.rotation.set(-passo*.38,0,-.06-resp*.04);
      if(!bate)u.braco.rotation.set(passo*.38,0,.06+resp*.04);
      else if(cls==='espadachim'||NOVAS[cls]?.atk.k==='arco'){u.braco.rotation.set(-1.7,(bate-.5)*2.4,0);if(NOVAS[cls]?.duas||cls==='monge')u.outro.rotation.set(-1.6*bate,-(bate-.5)*2,0)}
      else if(cls==='arqueiro'){u.outro.rotation.set(-1.5,0,0);u.braco.rotation.set(-1.3,0,.5*bate)}
      else u.braco.rotation.set(-1.2-bate*.7,0,0);
      if(!passo)u.corpo.position.y=resp;
      u.corpo.rotation.set(h.esq>0?(1-h.esq/.18)*Math.PI*2:bate*.14,0,0);if(h.esq>0)u.corpo.position.y=14;
      if((cls==='espadachim'||NOVAS[cls]?.atk.k==='arco')&&h.corte>0){
        const u=1-h.corte/.16,alc=NOVAS[cls]?(NOVAS[cls].atk.alc+(h.alcance||66)-66)*.92:(h.alcance||66)*.92;
        for(let j=0;j<9;j++){const a=(h.dir||0)-1.2+2.4*u-j*.14;if(a<(h.dir||0)-1.2)break;
          const q=pegar('rastro'+(j<3?'a':'b'),cubo(j<3?'#ffffff':'#5fd0c0',1));q.position.set(h.x+Math.cos(a)*alc-W/2,40,h.y+Math.sin(a)*alc-H/2);q.scale.set(15-j,5,15-j);q.rotation.y=-a}
      }
      const caido=h.hp<=0&&coop.papel;
      // forma de urso: o modelo do herói dá lugar ao do bicho
      if(h.forma==='urso'){const u_=pegar('urso',urso);no(u_,h.x,h.y);virar(u_,h.dir||0);u_.userData.pernas.forEach((q,k)=>q.rotation.x=(k%3?-1:1)*passo*.7);u_.userData.corpo.position.y=Math.abs(passo)*2+(h.corte>0?4:0);o.visible=false}
      o.rotation.z=caido?1.45:0;o.visible=h.forma!=='urso'&&!(h.inv>0&&!caido&&Math.floor(t*16)%2);
      if(h.montaria){const m=pegar('montaria',()=>{const g2=grupo();b(g2,0,12,0,24,18,46,'#4a4258');b(g2,0,26,24,15,16,16,'#4a4258');olhos(g2,29,33,4,'#ffd166');for(const x of [-9,9])for(const z of [-16,16])b(g2,x,2,z,6,12,7,'#332d40');return g2});no(m,h.x,h.y);virar(m,h.dir||0)}
      if(h.pet&&!h.montaria){const q=pegar('pet:'+h.pet.cor,()=>{const g2=grupo();b(g2,0,0,0,11,11,11,h.pet.cor,{luz:true});olhos(g2,1,6,3,'#231507',2);return g2});no(q,h.x-24,h.y-22,30+Math.sin(t*4)*4)}
      if(h.reflete>0){const e=pegar('escudo',()=>{const g2=grupo();b(g2,0,26,0,44,56,44,'#ffd166',{luz:true,op:.28});return g2});no(e,h.x,h.y)}
      if(cls==='mago'&&h.calor>=MAGO.calorForte){const e=pegar('calor',()=>{const g2=grupo();b(g2,0,2,0,44,2,44,'#ff8a3d',{luz:true,op:.45});return g2});no(e,h.x,h.y)}
      for(const q of h.servos||[]){const s=pegar('servo'+(q.tipo||''),()=>{const g2=servo();if(q.tipo==='arqueiro'){b(g2,-18,28,6,3,30,3,'#c99a55')}if(q.tipo==='rei'){for(const x of [-7,0,7])b(g2,x,56,0,4,10,4,'#ffd166');b(g2,0,50,0,22,5,20,'#ffd166')}return g2});no(s,q.x,q.y);virar(s,Math.PI/2+Math.sin(t*3+q.x*.05)*.6);s.userData.corpo.position.y=Math.abs(Math.sin(t*7+q.x))*3;s.userData.aura.material.opacity=q.evoluiu?.7:.3;s.scale.setScalar(q.tipo==='rei'?2.1:q.evoluiu?1.2:1)}
      if(h.escudo>0){const e=pegar('mana',()=>{const g2=grupo();b(g2,0,34,0,52,68,52,'#8fd3ff',{luz:true,op:.25});return g2});no(e,h.x,h.y);e.rotation.y=t}
      if(h.espectro>0){const e=pegar('espectro',()=>{const g2=grupo();b(g2,0,30,0,46,62,46,'#b9fbd8',{luz:true,op:.3});for(let i=0;i<4;i++)b(g2,Math.cos(i*1.57)*34,30,Math.sin(i*1.57)*34,8,8,8,'#3ddc84',{luz:true});return g2});no(e,h.x,h.y);e.rotation.y=t*4}
    });
  }
  function criaturas(t){
    const hs=heroisVisiveis();
    const olhar=e=>{let m=hs[0],d=1e9;for(const h of hs){const q=Math.hypot(h.x-e.x,h.y-e.y);if(q<d){d=q;m=h}}return Math.atan2(m.y-e.y,m.x-e.x)};
    for(const e of inimigos){
      if(e.boss){desenharChefe(e,t,olhar(e));continue}
      const nasce=e.nasce>0?Math.max(.12,1-e.nasce):1;
      if(e.obj){
        const o=pegar('obj:'+e.tipo,()=>objeto(e.tipo)),u=o.userData;no(o,e.x,e.y);o.scale.setScalar(nasce*(e.tipo==='fraco'?Math.max(.7,e.r/16):1));branco(o,e.flash>0);
        if(u.gira)u.gira.rotation.y=t*2;if(u.flutua)u.flutua.position.y=18+Math.sin(t*6+e.x)*5;
        if(u.fogo){u.fogo.visible=!!e.aceso;u.fogo.scale.setScalar(1+Math.sin(t*12+e.x)*.15)}
        if(u.nucleo)u.nucleo.material.color.set(e.nucleo?'#ff5d8f':'#231507');
        continue;
      }
      const o=pegar('mon:'+e.tipo,()=>monstro(e.tipo)),u=o.userData;
      const alto=e.pulo>0?Math.sin((1-e.pulo/.8)*Math.PI)*70:e.tipo==='vespa'||e.tipo==='livro'?10+Math.sin(t*5+e.x)*4:0;
      no(o,e.x,e.y);o.scale.setScalar((cheia?1.12:1)*nasce*e.r/(MONSTROS[e.tipo]?.r||e.r||14));
      const f=Math.max(0,e.flash||0)/.12;if(f){o.scale.x*=1+f*.28;o.scale.z*=1+f*.28;o.scale.y*=1-f*.3}
      // preparo do golpe: cresce e fica vermelho; na estocada avança um pouco
      const prep=e.golpe>0?1-e.golpe/(e.golpe0||.4):0,av=corAviso(e,t);tingir(o,av!=null?av:f?0xbbbbbb:0);
      if(prep)o.scale.multiplyScalar(1+prep*(e.pesado?.34:.22));if(e.estocada>0)o.position.y+=4
      u.corpo.rotation.y=Math.PI/2-(e.ang!==undefined&&e.mirando?e.ang:olhar(e));u.corpo.position.y=alto+Math.abs(Math.sin(t*8+e.x*.1))*2;
      if(u.asas)u.asas.forEach((a,i)=>a.rotation.z=(i?1:-1)*Math.sin(t*(e.tipo==='vespa'?40:14))*.5);
      if(u.gira)u.gira.rotation.y=t*(e.tipo==='ventania'?8:1.4);
      if(u.pulsa)u.pulsa.scale.set(1+Math.sin(t*4+e.x)*.08,1,1);
      if(u.mole){const q=Math.sin(t*5+e.max)*.14;u.mole.scale.set(1+q,1-q,1+q)}
      if(u.monte){u.monte.visible=e.voando>0;u.emerso.visible=!(e.voando>0)}
      if(e.tipo==='escudeiro'&&e.ang!==undefined)u.corpo.rotation.y=Math.PI/2-e.ang;
      if(u.segmentos)u.segmentos.forEach((s,i)=>s.position.x=Math.sin(t*6-i*1.2)*4);
      u.elite.visible=!!e.elite;u.protege.visible=!!protegido(e);if(av==null)branco(o,e.flash>0);
      if(e.mirando){const l=pegar('mira',()=>{const g2=grupo();b(g2,120,0,0,240,2,10,'#f08a4b',{luz:true,op:.5});return g2});no(l,e.x,e.y,4);l.rotation.y=-e.ang}
    }
  }
  function desenharChefe(e,t,para){
    const o=pegar('chefe:'+e.id,()=>chefe(e.id,e.def)),u=o.userData;
    no(o,e.x,e.y);o.scale.setScalar((e.nasce>0?Math.max(.15,1-e.nasce):1)*(e.id==='caido'?1:e.r/e.def.r));
    u.corpo.rotation.y=e.id==='devorador'?0:(Math.PI/2-para)*(e.id==='relojoeiro'?.4:1);
    u.corpo.position.y=e.voando>0?130:0;
    if(u.patas)u.patas.forEach((a,i)=>a.rotation.z=Math.sin(t*9+i)*.18);
    if(u.flutua)u.flutua.position.y=84+Math.sin(t*5)*5;
    if(u.braco)u.braco.rotation.x=e.fila?.length||e.canal?-1.1:Math.sin(t*2.5)*.15;
    if(u.tampa)u.tampa.rotation.x=-(.15+Math.abs(Math.sin(t*4))*.6);
    if(u.balanca)u.balanca.rotation.z=Math.sin(t*3)*.12;
    if(u.asas)u.asas.forEach((a,i)=>a.rotation.z=(i?1:-1)*(e.dorme>0?-.5:Math.sin(t*5)*.35+.15));
    if(u.cabeca)u.cabeca.position.y=e.dorme>0?48:76+Math.sin(t*2)*3;
    if(u.tentaculos)u.tentaculos.forEach((l,i)=>l.forEach((m,j)=>m.position.y=Math.sin(t*3+i+j*.7)*j*5));
    if(u.ponteiros){u.ponteiros[0].rotation.z=-t*2;u.ponteiros[1].rotation.z=-t*.4}
    if(u.orbita){const n=e.id==='colecionador'?3-e.fase:u.orbita.length;u.orbita.forEach((h,i)=>{h.visible=i<n;const a=t*(e.id==='rainha'?1.6:1)+i/u.orbita.length*Math.PI*2;h.position.set(Math.cos(a)*e.def.r*1.6,50+Math.sin(a*2)*9,Math.sin(a)*e.def.r*1.6)})}
    if(u.sub){const s=u.sub.userData;s.pernas[0].rotation.x=Math.sin(t*14)*.6;s.pernas[1].rotation.x=-Math.sin(t*14)*.6;branco(u.sub,e.flash>0)}
    {const tinta=e.abertura>0||e.ab?0x1c2f66:0;if(tinta&&!(e.flash>0))tingir(o,tinta);else{if(u.tinta)tingir(o,0);branco(o,e.flash>0)}} // aberto: azul escuro, como nos monstros
    u.canal.visible=!!(e.canal||e.fila?.length);if(u.canal.visible){u.canal.rotation.y=t*2;u.canal.material.opacity=e.canal?.6:.2}
    u.estrelas.forEach((s,i)=>{s.visible=e.atord>0;s.position.set(Math.cos(t*7+i*2.1)*24,e.def.r*2.6+Math.sin(t*7+i*2.1)*5,Math.sin(t*7+i*2.1)*24)});
  }
  function portalModelo(cor){
    return()=>{const g2=grupo(),aneis=[];for(let k=0;k<3;k++){const a=parte(g2,0,8+k*16,0),r=30-k*7;for(let i=0;i<10;i++){const q=i/10*Math.PI*2;b(a,Math.cos(q)*r,0,Math.sin(q)*r,9,7,9,cor,{luz:true,op:.85-k*.2})}aneis.push(a)}b(g2,0,3,0,58,3,58,cor,{luz:true,op:.3});g2.userData.aneis=aneis;return g2};
  }
  function cenarioSala(t){
    const girar=o=>o.userData.aneis.forEach((a,i)=>a.rotation.y=t*(i%2?-2:1.5));
    if(portal){const o=pegar('portal',portalModelo('#5fd0c0'));no(o,portal.x,portal.y);girar(o)}
    for(const q of portas){const o=pegar('portalchefe',portalModelo('#ff5d8f'));no(o,q.x,q.y);girar(o)}
    const c=corrida,s=c.sala;if(!emMapa()||!s||c.salasFeitas)return;
    if(c.racha){const r=c.racha,cor=r.aberta?'#ffd166':'#05030c';const o=pegar('racha'+cor,()=>{const g2=grupo();for(let i=0;i<7;i++)b(g2,i%2?9:-7,3,-44+i*14,7,5,17,cor,{luz:true});return g2});no(o,r.x,r.y)}
    if(s.bau){const o=pegar('bau',()=>{const g2=grupo();sombra(g2,24);b(g2,0,12,0,44,22,30,'#8a5a2b');b(g2,0,26,0,46,9,32,'#a8703a');b(g2,0,22,16,46,5,2,'#ffd166');b(g2,0,16,17,9,11,2,'#ffd166');for(const x of [-18,18])b(g2,x,17,0,5,31,33,'#ffd166');return g2});no(o,s.bau.x,s.bau.y)}
    if(s.ponto){const cor=SALAS[s.ponto.tipo][2];const o=pegar('ponto'+cor,()=>{const g2=grupo();sombra(g2,26);b(g2,0,6,0,56,12,56,'#6b6478');b(g2,0,16,0,38,9,38,'#8d8598');const n=parte(g2,0,44,0);b(n,0,0,0,22,22,22,cor,{luz:true}).rotation.set(.78,0,.78);b(n,0,0,0,36,36,36,cor,{luz:true,op:.18});g2.userData.n=n;return g2});no(o,s.ponto.x,s.ponto.y);o.userData.n.rotation.y=t*1.5;o.userData.n.position.y=44+Math.sin(t*3)*4}
    for(const q of s.portas||[]){const cor=(SALAS[q.tipo]||[0,0,'#5fd0c0'])[2];const o=pegar('porta'+cor,()=>{const g2=grupo();for(const x of [-30,30])b(g2,x,34,0,14,68,20,'#8d8598');b(g2,0,74,0,78,14,22,'#a9a1b5');b(g2,0,32,-4,48,64,4,'#0e0b1f',{luz:true});b(g2,0,32,0,46,62,2,cor,{luz:true,op:.35});b(g2,0,74,12,10,10,3,cor,{luz:true});return g2});no(o,q.x,q.y)}
  }
  function camposDe(t){
    for(const c of campos){
      if(c.k==='pilar'&&c.av<=0){const o=pegar('pilarfogo',()=>{const g2=grupo();b(g2,0,45,0,26,90,26,'#ff8a3d',{luz:true,op:.75});b(g2,0,45,0,14,100,14,'#ffd166',{luz:true});b(g2,0,45,0,44,80,44,'#ff4a2a',{luz:true,op:.25});return g2});no(o,c.x,c.y);o.scale.set(c.r/50,1+Math.sin(t*14+c.x)*.15,c.r/50);o.rotation.y=t*5}
      else if(c.k==='fogo'&&c.av<=0)for(let i=0;i<14;i++){const a=i*2.4,d=c.r*Math.sqrt((i+.5)/14),o=pegar('chama',cubo('#ffb04d',8,'#ff4a2a'));no(o,c.x+Math.cos(a)*d,c.y+Math.sin(a)*d,6);o.scale.set(1,1+Math.abs(Math.sin(t*9+i))*2,1)}
      else if(c.k==='queda'&&c.av>0){const o=pegar('queda'+c.cor,cubo(c.cor,20,c.cor));no(o,c.x,c.y,18+c.av*360);o.rotation.set(t*6,t*4,0)}
      else if(c.k==='zona'&&c.av<=0)for(let i=0;i<12;i++){const a=i*2.4+t*(c.puxa?3:1.2),d=c.r*Math.sqrt((i+.5)/12)*(c.puxa?1-((t*.8+i*.13)%1)*.7:1),o=pegar('zona'+c.cor,cubo(c.cor,6,c.cor));no(o,c.x+Math.cos(a)*d,c.y+Math.sin(a)*d,8+((t*50+i*17)%34));o.rotation.set(t*4+i,t*3,0)}
      else if(c.k==='meteoro'&&c.av>0){const o=pegar('meteoro',cubo('#ff8a3d',22,'#ff4a2a'));no(o,c.x+c.av*90,c.y,18+c.av*380);o.rotation.set(t*7,t*5,0)}
      else if(c.k==='chuva'&&c.av<=0)for(let i=0;i<12;i++){const a=i*2.4,d=c.r*Math.sqrt((i+.5)/12),o=pegar('chuvaflecha',()=>{const g2=grupo();b(g2,0,0,0,2.5,26,2.5,'#f4ecdc',{luz:true});b(g2,0,-14,0,6,6,6,'#ffd166',{luz:true});return g2});no(o,c.x+Math.cos(a)*d,c.y+Math.sin(a)*d,110-((t*260+i*47)%100))}
      else if((c.k==='espinhos'||c.k==='gelo')&&c.av<=0)for(let i=0;i<7;i++){const a=i/7*Math.PI*2,d=i?c.r*.6:0,o=pegar('ponta'+c.k,cubo(c.k==='gelo'?'#e8fbff':'#c9d1dc',5));no(o,c.x+Math.cos(a)*d,c.y+Math.sin(a)*d,8);o.scale.set(1,3,1)}
    }
  }
  function perigosDe(t){
    for(const q of perigos){
      if(q.k==='espinhos'){
        const f=fasePlaca(q),o=pegar('placa',()=>{const g2=grupo();b(g2,0,1,0,70,2,70,'#2a2538');b(g2,0,2,0,60,2,60,'#3d374d');const pontas=parte(g2);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){b(pontas,i*19,8,j*19,6,16,6,'#c9d1dc');b(pontas,i*19,19,j*19,3,8,3,'#ffffff');b(g2,i*19,3,j*19,9,1,9,'#14101f',{luz:true})}g2.userData.pontas=pontas;return g2});
        no(o,q.x,q.y);o.userData.pontas.position.y=f===2?0:f===1?-17:-25;o.userData.pontas.visible=f>0;
      }else{
        const o=pegar('barril',()=>{const g2=grupo();sombra(g2,18);b(g2,0,18,0,28,36,28,'#8a4a2a');for(const y of [7,29])b(g2,0,y,0,31,5,31,'#3a3340');b(g2,0,37,0,22,2,22,'#a8703a');b(g2,0,18,15,12,12,2,'#e5586e',{luz:true});b(g2,0,42,0,3,9,3,'#e8dcc0');return g2});
        no(o,q.x,q.y);const aceso=q.pavio>0;o.scale.setScalar(aceso?1+Math.sin(t*30)*.1:1);branco(o,aceso&&Math.floor(t*14)%2===1);
      }
    }
  }
  function cubo(cor,s,halo){return()=>{const g2=grupo();b(g2,0,0,0,s,s,s,cor,{luz:true});if(halo)b(g2,0,0,0,s*1.8,s*1.8,s*1.8,halo,{luz:true,op:.3});return g2}}
  function efeitos(t){
    for(const q of tiros){const cor=q.cor||'#ffd0a0',halo=q.meu?'#5fd0c0':'#e5586e';const o=pegar('tiro'+cor+halo,cubo(cor,1,halo));no(o,q.x,q.y,22);o.scale.setScalar(q.r*1.7);o.rotation.set(t*5,t*7,0)}
    for(const m of magias){
      if(m.k==='flecha'||m.k==='perfurante'){
        const g2=pegar(m.k,()=>{const o=grupo(),grande=m.k==='perfurante',l=grande?40:22;b(o,0,0,-l/2,grande?5:2.5,grande?5:2.5,l,grande?'#8ed16a':'#f4ecdc',{luz:true});b(o,0,0,2,grande?11:6,grande?11:6,7,'#ffd166',{luz:true});b(o,0,0,-l,grande?11:7,2,7,'#e5586e',{luz:true});return o});
        no(g2,m.x,m.y,24);g2.rotation.y=Math.atan2(m.vx,m.vy);
      }else if(m.k==='novo'){const o=pegar('nv'+m.cor,cubo(m.cor,1,m.cor));no(o,m.x,m.y,24);o.scale.setScalar(m.r*1.6);o.rotation.set(t*9,t*6,0)
      }else if(m.k==='sombra'){const o=pegar('sombra',cubo('#140e28',26,'#8ed16a'));no(o,m.x,m.y,26);o.rotation.y=t*6}
      else if(m.k==='explosiva'){const o=pegar('explosiva',cubo('#ffb04d',14,'#ff4a2a'));no(o,m.x,m.y,24);o.rotation.set(t*9,t*6,0)}
      else{const [cor,halo]=m.k==='raio'?['#3ddc84','#5b3f8f']:m.k==='fagulha'?['#ffd166','#ff6b4a']:m.k==='salto'?['#d8c0ff','#8a4dff']:m.k==='raiz'?['#c8f0a0','#4f8a2f']:m.k==='marca'?['#c8fff4','#2f9c92']:m.efeito==='drena'?['#e0c8ff','#5b2f8f']:['#ffb04d','#ff4a2a'];const o=pegar('mg'+m.k,cubo(cor,1,halo));no(o,m.x,m.y,24);o.scale.setScalar(m.r*1.6);o.rotation.set(t*9,t*6,0)}
    }
    for(const q of explosoes){
      const f=1-q.v/q.max;
      if(q.feixe){const d=q.dono||p;for(let i=1;i<14;i++){const u=i/14,o=pegar('feixe',cubo('#3ddc84',8));o.position.set(d.x+(q.feixe.x-d.x)*u-W/2,28+Math.sin(u*Math.PI)*46+Math.sin(t*20+i)*3,d.y+(q.feixe.y-d.y)*u-H/2)}continue}
      const cor=q.cor||'#ff8a3d',n=16,r=q.r*(.35+.65*f);
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,o=pegar('anel'+cor,cubo(cor,1));no(o,q.x+Math.cos(a)*r,q.y+Math.sin(a)*r,8+f*10);o.scale.setScalar(12*(1-f)+4)}
      if(!q.cor){const o=pegar('nucleo',()=>{const g2=grupo();b(g2,0,0,0,1,1,1,'#ffd166',{luz:true,op:.55});return g2});no(o,q.x,q.y,20);o.scale.setScalar(Math.max(1,r*(1-f)));o.rotation.y=f*2}
    }
  }
  const M=T&&new T.Object3D(),C=T&&new T.Color();
  function particulas(vivo){
    let n=0;
    if(vivo)for(const q of parts){if(n>=600)break;M.position.set(q.x-W/2,q.h!=null?q.h+(q.cresce?(.34-q.v)*30:0):10+Math.min(q.v,.6)*40,q.y-H/2);M.scale.setScalar(q.s?q.s*(q.cresce?.6+(.34-Math.min(q.v,.34))*3:1):5);M.updateMatrix();pedacos.setMatrixAt(n,M.matrix);pedacos.setColorAt(n,C.set(q.cor));n++}
    const t=tempo;
    pedacos.count=n;pedacos.instanceMatrix.needsUpdate=true;if(pedacos.instanceColor)pedacos.instanceColor.needsUpdate=true;
  }

  // ---------- ligação com a tela ----------
  function projetar(x,y,alt=0){v3.set(x-W/2,alt,y-H/2).project(cam);return{x:(v3.x+1)/2*VW,y:(1-v3.y)/2*VH,atras:v3.z>1}}
  function noChao(x,y,alt=16){ // ponto da tela (coordenadas 960x600) para o chão da arena
    v3.set(x/VW*2-1,1-y/VH*2,.5).unproject(cam).sub(cam.position).normalize();
    const d=(alt-cam.position.y)/v3.y;return{x:cam.position.x+v3.x*d+W/2,y:cam.position.z+v3.z*d+H/2};
  }
  function rotulos(){ // nomes, barras de vida e textos por cima do 3D
    if(!p||estado==='menu')return;
    const em=(x,y,alt)=>projetar(x,y,alt);
    const vida=(x,y,alt,w,f,cor,h=4)=>{const s=em(x,y,alt);if(!s.atras)barra(s.x-w/2,s.y,w,h,f,cor)};
    const diz=(s,x,y,alt,tam,cor)=>{const q=em(x,y,alt);if(q.atras)return;const m=g.measureText(s).width,cx=clamp(q.x,m/2+6,VW-m/2-6);g.lineWidth=3;g.strokeStyle='rgba(10,7,22,.85)';g.font=`600 ${tam}px system-ui,sans-serif`;g.textAlign='center';g.strokeText(s,cx,q.y);escrever(s,cx,q.y,tam,cor,'center')};
    if(corrida.exp)EXP.rotulos(diz);
    if(portal)diz('SUBIR',portal.x,portal.y+46,0,14,'#f4ecdc');
    for(const q of portas)diz(BOSSES[q.id].nome,q.x,q.y+46,0,13,'#f4ecdc');
    const c=corrida,s=c.sala;
    if(emMapa()&&s&&!c.salasFeitas){
      if(c.racha&&!c.racha.aberta&&dist(p,c.racha)<200)diz(dicaParede(),c.racha.x,c.racha.y+60,0,13,'#f4ecdc');
      if(s.ponto){const [ic,nome]=SALAS[s.ponto.tipo];diz(ic+' '+nome,s.ponto.x,s.ponto.y+50,0,14,'#f4ecdc')}
      for(const q of s.portas||[]){const [ic,nome]=SALAS[q.tipo]||['▲','Seguir'];diz(ic+' '+nome,q.x,q.y+38,0,14,'#f4ecdc')}
    }
    for(const e of inimigos){
      if(!e.boss&&!e.obj&&(e.sono||e.dorme>0)&&Math.hypot(e.x-p.x,e.y-p.y)<650)diz('z z z',e.x+18,e.y,e.r*2.6+34,15,'#c8c0e0');
      if(e.boss){
        const alt=e.def.r*3+50;
        if(e.canal)diz(e.canal.nome+dicaInterromper(),e.x,e.y,alt,15,'#ffd166');
        if(e.dorme>0)diz('z z z',e.x+40,e.y,alt,22,'#f4ecdc');
        if(e.pf>0){const s_=em(e.x,e.y,alt-30);if(!s_.atras)desenharPostura(e,s_,90)}
      }else if(e.obj){
        if(!e.inquebravel&&e.hp<e.max&&e.hp<1e8)vida(e.x,e.y,70,36,e.hp/e.max,'#e5586e');
        if(e.tipo==='ovo')vida(e.x,e.y+20,0,24,e.choca/5,'#c77dff',3);
        if(e.tipo==='braseiro'&&!e.aceso)diz('golpeie',e.x,e.y+38,0,12,'#c9c0e8');
      }else if(!(e.nasce>0)&&(e.hp<e.max||opc('barras')==='perto'&&dist(e,p)<700)){vida(e.x,e.y,e.r*3.4+10,Math.max(26,e.r*2),e.hp/e.max,'#e5586e');const s_=em(e.x,e.y,e.r*3.4+10);if(!s_.atras)desenharPostura(e,s_,Math.max(26,e.r*2))} // monstros perto sempre com barra
    }
    // perigo fora da vista: seta vermelha na borda da tela para monstro perto que está atrás ou do lado
    if(p&&corrida.expedicao&&opc('setaPerigo'))for(const e of inimigos){
      if(e.obj||e.nasce>0||e.hp<=0)continue;const d=dist(e,p);if(d>260)continue;
      const ang=Math.atan2(e.y-p.y,e.x-p.x)-cam3p.yaw,rel=Math.atan2(Math.sin(ang),Math.cos(ang));
      if(Math.abs(rel)<1.2)continue;
      const cx=VW/2,cy=VH*.62,R=Math.min(VW,VH)*.38,px_=cx+Math.sin(rel)*R,py_=cy-Math.cos(rel)*R,f=1-d/260;
      g.save();g.translate(px_,py_);g.rotate(rel);g.globalAlpha=.35+.55*f;g.fillStyle='#e5586e';
      g.beginPath();g.moveTo(0,-14);g.lineTo(11,6);g.lineTo(-11,6);g.closePath();g.fill();g.restore();
    }
    const eu=p,varios=coop.papel&&coop.herois.length>1;
    heroisVisiveis().forEach((h,i)=>{
      for(const q of h.servos||[])if(q.hp<q.max)vida(q.x,q.y,60,q.r*2,q.hp/q.max,'#3ddc84',3);
      if(!varios)return;const local=h===eu;
      diz(local?'você':'J'+(i+1),h.x,h.y+30,0,11,local?'#f4ecdc':'#c9c0e8');
      if(h.hp<=0)diz(h.rev>0?`Levantando ${Math.round(h.rev/2.5*100)}%`:'CAÍDO: fique perto',h.x,h.y,48,13,'#e5586e');
      else vida(h.x,h.y,92,36,h.hp/h.max,local?'#5fd0c0':'#e5586e');
    });
    for(const q of zonas)if(q.seguras&&q.av<=0)for(const z of q.seguras)diz('SEGURO',z.x,z.y,30,14,'#5fd0c0');
    for(const q of textos){const num=/^-?\d+$/.test(q.s),salto=Math.max(0,q.v-.62)/.18,crit=q.s==='CRÍTICO';diz(q.s,q.x,q.y,62,Math.round((num?19:crit?18:15)+salto*(num||crit?11:0)),crit?'#ffd166':q.cor)}
    if(dano>0){const r=Math.hypot(VW,VH)/2,v=g.createRadialGradient(VW/2,VH/2,r*.35,VW/2,VH/2,r);v.addColorStop(0,'rgba(229,88,110,0)');v.addColorStop(1,`rgba(229,88,110,${dano*1.6})`);g.fillStyle=v;g.fillRect(0,0,VW,VH)}
    if(clarao>0){g.fillStyle=`rgba(255,240,210,${clarao*.7})`;g.fillRect(0,0,VW,VH)}
    desenharCombateHud(VW,VH);
    const b_=inimigos.find(e=>e.boss);
    if(b_&&b_.tempo>b_.limite){g.strokeStyle='rgba(229,88,110,.8)';g.lineWidth=12;g.strokeRect(6,6,VW-12,VH-12)}
  }

  // o que aparece no corpo: as peças equipadas que servem para a classe
  // roupa de outro jogador do grupo, a partir dos ids que ele mandou
  function pecasDe(ids,cls){const eq={};for(const k in ids||{}){const it=ITENS[ids[k]];if(it&&ESPACOS_CORPO.includes(k)&&serve(it,cls))eq[k]=it}return eq}
  function visuais(cls=arsenal.classe){
    const eq={};for(const k of ['arma','secundaria','capacete','peitoral','calcas','luvas','botas','anel1','anel2','amuleto']){const it=ITENS[arsenal.equip[k]];if(it&&serve(it,cls))eq[k]=it}return eq;
  }
  // retratos 3D das telas de personagem e de inventário
  function foto(cls,larg,alt,ang,longe,raca=arsenal.raca){
    const s=new T.Scene();s.add(new T.AmbientLight('#c9c0ff',1.8));const l=new T.DirectionalLight('#fff0dc',1.8);l.position.set(-1,2,2);s.add(l);
    const eq=cls==='nenhuma'?{}:visuais(cls),h=heroi(cls,cls!=='nenhuma'&&arsenal.conquistas.includes('coroa'),eq.arma?.ef.el==='ciclo'?'fogo':eq.arma?.ef.el,eq,raca);h.rotation.y=ang;s.add(h);
    h.traverse(o=>{if(o.material?.transparent&&o.material.opacity<.5)o.visible=false}); // brilhos translúcidos viram caixas no retrato
    const c=new T.PerspectiveCamera(30,larg/alt,1,600);c.position.set(0,64,longe*1.12);c.lookAt(0,46,0);
    ren.setSize(larg*2,alt*2,false);ren.setClearColor('#000000',0);ren.render(s,c);
    const url=cvs.toDataURL();ren.setSize(BW,BH,false);return url;
  }
  const retrato=cls=>`<img alt="" width="96" height="100" src="${foto(cls,96,100,-.45,160)}">`;
  const boneco=ang=>foto(arsenal.classe,200,250,ang,172);
  const previa=(cls,raca,ang,larg,alt)=>foto(cls,larg,alt,ang,178,raca);

  function _fotoObj(g,larg,alt,ang,longe,alvo){const s=new T.Scene();s.add(new T.AmbientLight('#c9c0ff',1.8));const l=new T.DirectionalLight('#fff0dc',1.8);l.position.set(-1,2,2);s.add(l);g.rotation.y=ang;s.add(g);
    const c=new T.PerspectiveCamera(30,larg/alt,1,4000);c.position.set(0,alvo+longe*.2,longe);c.lookAt(0,alvo,0);ren.setSize(larg*2,alt*2,false);ren.setClearColor('#000000',0);ren.render(s,c);const url=cvs.toDataURL();ren.setSize(BW,BH,false);return url}
  return{_urso:()=>urso(),_servo:()=>servo(),_objeto:t=>objeto(t),_heroi:(...a)=>heroi(...a),_monstro:t=>monstro(t),_chefe:(id,def)=>chefe(id,def),_fotoObj,iniciar,quadro,rotulos,projetar,noChao,miraCentro,fixarCamera:()=>{ultimoCam=null},get camInfo(){return{pos:cam.position.toArray().map(Math.round)}},retrato,boneco,previa,vista,get pronto(){return ok}};
})();
