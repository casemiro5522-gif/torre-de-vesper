"use strict";
// Cenário 3D da Expedição. Só desenha. Chão e paredes usam instâncias (um único desenho para milhares de blocos).
// Coordenadas 3D: x-480, z-300 em relação às do jogo, como na arena.
const EXP3D=(({T,grupo,parte,b,halo})=>{
  const OX=480,OZ=300,caixa=new T.BoxGeometry(1,1,1),M=new T.Object3D(),C=new T.Color();
  const PROP={
    pilar(p){ // coluna que vai do chão ao teto
      b(p,0,5,0,44,10,44,'#8d8598');b(p,0,13,0,38,6,38,'#9a93a6');
      for(let k=0;k<8;k++)b(p,0,16+k*23+11,0,28,22,28,k%2?'#777084':'#6f6879');
      b(p,0,198,0,38,6,38,'#9a93a6');b(p,0,207,0,48,10,48,'#8d8598')},
    estante(p){b(p,0,28,0,46,56,22,'#4a2f20');for(let j=0;j<3;j++){b(p,0,8+j*17,8,42,2.4,10,'#7a5436');for(let i=0;i<6;i++)b(p,-17+i*7,16+j*17,9,5,11+(i+j)%3*2,8,['#a04a4a','#4a6fa0','#4f8a45','#b8923a','#6a4a9a'][(i+j*2)%5])}},
    tumulo(p){b(p,0,8,0,28,16,42,'#8a94a0');b(p,0,18,0,32,5,46,'#a5aeb8');b(p,0,21.5,-4,5,1,20,'#5f6a74');b(p,0,21.5,-8,15,1,5,'#5f6a74')},
    grade(p){for(let i=-2;i<=2;i++)b(p,i*10,24,0,3,48,3,'#7d8aa5');for(const y of [3,45])b(p,0,y,0,48,4,4,'#7d8aa5')},
    rocha(p){b(p,0,11,0,34,22,30,'#6a5a4e');b(p,12,6,11,20,13,18,'#77665a');b(p,-11,22,-4,16,15,16,'#5f5046')},
    cristal(p){const cc=DET()?'#a877ff':'#7fe0ff';for(const [x,h,w] of [[0,44,13],[-13,26,9],[13,20,9]]){b(p,x,h/2,0,w,h,w,cc,{luz:true,op:.9}).rotation.z=-x*.015}b(p,0,18,0,44,42,38,cc,{luz:true,op:.12})}
  };
  // [corpo, tampa, ferragem] de cada tipo de baú
  const TINTA={comum:['#8a5a2b','#a8703a','#8a93a8'],incomum:['#5a5a2e','#6f7a3a','#7fd66b'],raro:['#2f4a7a','#3f62a0','#8fd3ff'],epico:['#4a2a6e','#62388f','#c77dff'],
    lendario:['#a0701c','#d9a830','#fff0b0'],amaldicoado:['#1c1420','#2e1a26','#e5586e'],secreto:['#1f4a48','#2c6a62','#5fd0c0']};
  function bau(g,q){
    const [c,t_,f]=TINTA[q.tipo]||TINTA.comum,grande=q.tipo==='lendario'?1.25:1;g.scale.setScalar(grande);
    b(g,0,11,0,44,22,30,c);b(g,0,23,0,40,2,26,'#14101c');for(const x of [-18,18])b(g,x,11,0,5,23,32,f);b(g,0,15,16,9,11,2,f,{luz:true});
    const tampa=parte(g,0,22,-15);b(tampa,0,5,15,46,9,32,t_);b(tampa,0,11,15,40,4,24,t_);for(const x of [-18,18])b(tampa,x,7,15,5,14,33,f);b(tampa,0,2,31,46,4,2,f);
    const facho=parte(g,0,24,0);b(facho,0,90,0,24,180,18,f,{luz:true,op:.22});b(facho,0,90,0,10,180,8,f,{luz:true,op:.4});b(facho,0,4,0,36,6,22,f,{luz:true,op:.9});facho.visible=false;
    if(q.tipo!=='comum')b(g,0,1.5,0,66,2,50,f,{luz:true,op:.22});
    const h=halo(f,q.tipo==='comum'?70:120,q.tipo==='comum'?.16:.3);h.position.y=20;g.add(h);
    g.userData.tampa=tampa;g.userData.facho=facho;
  }
  function rachadura(g){ // na face da parede que olha para a câmera
    const z=24.5;for(const [x,y,w,h] of [[-4,44,4,14],[2,34,10,4],[7,26,4,14],[-2,20,14,4],[-9,11,4,16],[14,38,9,3],[-17,27,12,3],[20,14,4,10],[-24,40,4,9]])b(g,x*1.5,y,z,w,h,1.5,'#0e0b1f',{luz:true});
    for(const x of [-30,8,34])b(g,x,3,z+8,8,6,9,'#77695c');
  }
  const ITEM={
    bau,
    alavanca(g,q){const c=EXP.CORES_ENIGMA[q.n];b(g,0,5,0,30,10,20,'#6b6478');b(g,0,11,0,22,3,14,c,{luz:true});const h=parte(g,0,10,0);b(h,0,16,0,5,32,5,'#cfc6b0');b(h,0,34,0,11,11,11,c,{luz:true});g.userData.haste=h},
    pista(g,q){const c=EXP.CORES_ENIGMA[q.n];b(g,0,2,0,26,3,26,'#2b2735');b(g,0,8,0,12,12,12,c,{luz:true}).rotation.set(.78,0,.78)},
    placa(g,q){const c=EXP.CORES_ENIGMA[q.n];b(g,0,2,0,46,4,46,'#4a4458');b(g,0,4.5,0,34,2,34,c,{op:.85});const f=parte(g);b(f,0,10,0,42,14,42,c,{luz:true,op:.45});f.visible=false;g.userData.brilho=f},
    runa(g){b(g,0,2,0,40,4,40,'#3a2f55');for(const [x,z,w,d] of [[0,0,24,4],[0,0,4,24],[0,-12,14,3],[0,12,14,3]])b(g,x,4.6,z,w,1.5,d,'#c77dff',{luz:true})},
    braseiro(g){const h=halo('#ff8a2a',120,.5);h.position.y=42;b(g,0,10,0,14,20,14,'#4a4458');b(g,0,23,0,32,8,32,'#6b6478');const f=parte(g,0,30,0);b(f,0,4,0,18,14,18,'#ff8a3d',{luz:true});b(f,0,15,0,9,12,9,'#ffd166',{luz:true});f.add(h);h.position.y=8;g.userData.chama=f},
    fogareu(g,q){ITEM.braseiro(g,q);g.scale.setScalar(1.3);b(g,0,27.6,0,20,1.2,20,'#8a2e12',{luz:true})}, // brasas fracas: dá para achar no escuro // fogaréu das salas apagadas
    desafio(g){const h=halo('#e5586e',160,.4);h.position.y=30;g.add(h);const aneis=[];for(let k=0;k<3;k++){const a=parte(g,0,8+k*18,0),r=30-k*7;for(let i=0;i<10;i++){const q=i/10*Math.PI*2;b(a,Math.cos(q)*r,0,Math.sin(q)*r,9,9,9,'#e5586e',{luz:true,op:.9-k*.2})}aneis.push(a)}g.userData.aneis=aneis},
    chave(g){const n=parte(g,0,30,0);g.userData.gira=n;b(n,-9,0,0,14,14,5,'#ffd166',{luz:true});b(n,-9,0,0,6,6,6,'#8a6a2a');b(n,8,0,0,22,5,5,'#ffd166',{luz:true});b(n,13,-6,0,4,9,5,'#ffd166',{luz:true});b(n,19,-5,0,4,7,5,'#ffd166',{luz:true});b(g,0,2,0,26,2,26,'#ffd166',{luz:true,op:.3})},
    fonte(g){const h=halo('#4f9dff',150,.4);h.position.y=45;g.add(h);b(g,0,5,0,66,10,66,'#6b6478');b(g,0,12,0,50,6,50,'#4f9dff',{luz:true,op:.85});b(g,0,24,0,14,30,14,'#8d8598');const n=parte(g,0,48,0);g.userData.gira=n;b(n,0,0,0,13,13,13,'#8fd3ff',{luz:true}).rotation.set(.78,0,.78)},
    mercador(g){b(g,0,13,0,58,24,22,'#6b4326');for(const x of [-30,30])b(g,x,34,-12,5,68,5,'#5a3a24');for(let i=-3;i<=3;i++)b(g,i*9.6,68,0,9.6,6,34,i%2?'#c9452f':'#e8e2d0');for(const [x,c] of [[-18,'#e5586e'],[0,'#7fe0ff'],[18,'#8ed16a']])b(g,x,31,4,8,11,8,c,{luz:true});b(g,0,40,-22,22,22,16,'#4f8a45');b(g,0,58,-22,16,15,14,'#e0a682');b(g,0,68,-22,20,6,18,'#3a2a18')},
    saida(g){const h=halo('#5fd0c0',180,.45);h.position.y=30;g.add(h);const aneis=[];for(let k=0;k<3;k++){const a=parte(g,0,8+k*16,0),r=30-k*7;for(let i=0;i<10;i++){const q=i/10*Math.PI*2;b(a,Math.cos(q)*r,0,Math.sin(q)*r,9,7,9,'#5fd0c0',{luz:true,op:.85-k*.2})}aneis.push(a)}g.userData.aneis=aneis}
  };

  // visual detalhado: pedra fria (azul acinzentada); desligado: a paleta quente de antes
  const DET=()=>typeof TEX!=='undefined'; // visual detalhado fixo, sem opção
  let PEDRA,PISO;
  function montar(m){
    const det=DET();
    PEDRA=det?['#6e7486','#666b7c','#767c8e','#5f6474']:['#8a807f','#7d7476','#948a86','#716a70'];PISO=det?['#5e6070','#575867','#666878','#515260']:['#8d8078','#80746e','#978880','#756a66'];
    const raiz=new T.Group(),TS=m.ts,{nx,ny,t}=m;
    const rnd=(()=>{let s=corrida.semente%2147483646+1;return()=>(s=(s*16807)%2147483647)/2147483647})();
    const um=l=>l[rnd()*l.length|0];
    const chao=[],paredes=[],tochas=[],luzes=[],fogos=[],rocha=[],lava=[],agua=[],gelo=[];
    // cada andar tinge chão e paredes com a cor do seu tema
    const tema=new T.Color(CHAO[andar-1]),vivo=tema.clone().multiplyScalar(2.1);
    // ambiente por faixa de andares: cripta, águas, forja de lava, gelo e topo da torre
    const AMB={cripta:{fogo:[0xff7a1a,0xffb52e,0xffe9a0],halo:'#ff8a2a',luz:'#ff9240'},agua:{fogo:[0xff8a3a,0xffc25a,0xfff0b0],halo:'#ffa050',luz:'#ffb070'},
      lava:{fogo:[0xff4a10,0xff8a1a,0xffd060],halo:'#ff5a1a',luz:'#ff6a30'},gelo:{fogo:[0x5fb8ff,0x9fd8ff,0xe8f6ff],halo:'#7fc8ff',luz:'#a8d8ff'},torre:{fogo:[0xa05aff,0xc890ff,0xf0e0ff],halo:'#b070ff',luz:'#c08cff'}};
    const faixa=andar<=3?'cripta':andar<=6?'agua':andar===8?'gelo':andar===10?'torre':'lava',amb=AMB[faixa];
    const tom=(cor,v,f=det?.1:.3)=>C.set(cor).lerp(vivo,f).multiplyScalar(1+v).getHex();
    const salaDe=new Array(nx*ny);
    for(const s of m.salas)for(let j=s.y;j<s.y+s.h;j++)for(let i=s.x;i<s.x+s.w;i++)salaDe[j*nx+i]=s;
    const meio=(i,j)=>[(i+.5)*TS-OX,(j+.5)*TS-OZ];
    const em=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny?t[j*nx+i]:0;
    const hex=c=>C.set(c).getHex();
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const k=em(i,j),[x,z]=meio(i,j),s=salaDe[j*nx+i];
      if(k){
        // lajes: às vezes partidas em duas ou quatro, com musgo, rachaduras e cascalho
        const base=s?EXP.CORES[s.tipo]:'#625c68',laje=(dx,dz,w,d)=>chao.push([x+dx,-10+(rnd()-.5)*2.2,z+dz,w-2,20,d-2,tom(C.set(um(PISO)).lerp(new T.Color(base),.32).getHex(),(rnd()-.5)*.24,.08)]);
        const q=rnd();
        if(q<.12)for(const a of [-.25,.25])for(const b_ of [-.25,.25])laje(a*TS,b_*TS,TS/2,TS/2);
        else if(q<.24)for(const a of [-.25,.25])laje(a*TS,0,TS/2,TS);
        else laje(0,0,TS,TS);
        if(rnd()<.09)chao.push([x+(rnd()-.5)*24,.6,z+(rnd()-.5)*24,9+rnd()*17,1.4,8+rnd()*15,hex('#48583c')]);
        if(rnd()<.1){let a=x+(rnd()-.5)*24,c=z+(rnd()-.5)*24;for(let n=0;n<3;n++){chao.push([a,.7,c,9,1,2.5,hex('#2a2631')]);a+=7.5;c+=(rnd()-.5)*9}}
        if(rnd()<.05)chao.push([x+(rnd()-.5)*32,2.5,z+(rnd()-.5)*32,5+rnd()*7,5,5+rnd()*7,tom(um(PEDRA),0)]);
        continue;
      }
      let perto=false;for(let b_=-1;b_<=1;b_++)for(let a=-1;a<=1;a++)if(em(i+a,j+b_))perto=true;
      if(!perto){ // rocha escura em volta, para o andar não boiar no vazio
        let longe=false;for(let b_=-4;b_<=4&&!longe;b_++)for(let a=-4;a<=4;a++)if(em(i+a,j+b_)){longe=true;break}
        if(longe){
          // fora das paredes: rocha escura; na forja vira poça de lava, nas águas vira água parada
          const poca=(faixa==='lava'||faixa==='agua')&&rnd()<.32;
          if(poca){rocha.push([x,-6,z,TS,8,TS,hex('#1a1418')]);(faixa==='lava'?lava:agua).push([x,-1.5,z,TS,1,TS,faixa==='lava'?(rnd()<.3?0xffb020:0xff5010):(rnd()<.5?0x143f55:0x1a4d66)])}
          else rocha.push([x+(rnd()-.5)*6,4+rnd()*16,z+(rnd()-.5)*6,TS-3,22+rnd()*14,TS-3,tom(faixa==='gelo'?um(['#9fb8d0','#8aa8c4']):um(PEDRA),-.76+rnd()*.1,.45)]);
        }
        continue;
      }
      // parede alta até o teto: tijolos na altura do herói e pedra cada vez mais escura para cima
      const frente=em(i,j-1)||em(i-1,j-1)||em(i+1,j-1),quase=em(i,j-2),hf=24;
      for(let f=0;f<3;f++){
        const par=f%2,pedacos=par?[[-.375,.25],[0,.5],[.375,.25]]:[[-.25,.5],[.25,.5]];
        for(const [dx,w] of pedacos)paredes.push([x+dx*TS,(f+.5)*hf,z,w*TS-2,hf-2,TS-1-rnd()*3,tom(um(PEDRA),(rnd()-.5)*.14)]);
      }
      paredes.push([x,72+30,z,TS-1,60,TS-1-rnd()*2,tom(um(PEDRA),-.3+(rnd()-.5)*.08)]);
      paredes.push([x,132+40,z,TS-1,80,TS-1,tom(um(PEDRA),-.6)]);
      const sul=em(i,j+1)===1&&salaDe[(j+1)*nx+i];
      const rachada=m.portas.some(q=>q.chave==='rachada'&&q.blocos.some(([a,c])=>a===i&&c===j));
      // primeira pessoa: tochas também nas paredes sul, leste e oeste das salas, viradas para dentro
      if(!rachada){
        const norte=em(i,j-1)===1&&salaDe[(j-1)*nx+i],leste=em(i+1,j)===1&&salaDe[j*nx+i+1],oeste=em(i-1,j)===1&&salaDe[j*nx+i-1];
        if(norte&&!norte.apagada&&(i-norte.x)%5===3)tochas.push({x,z:z-TS/2-4,y:58,dz:-1});
        if(leste&&!leste.apagada&&(j-leste.y)%4===1)tochas.push({x:x+TS/2+4,z,y:58,dx:1,dz:0});
        if(oeste&&!oeste.apagada&&(j-oeste.y)%4===1)tochas.push({x:x-TS/2-4,z,y:58,dx:-1,dz:0});
      }
      if(frente||!sul||rachada)continue;
      const col=(i-sul.x)%5;
      // tochas e estandartes nas paredes do fundo
      if(col===1&&!quase&&!sul.apagada){tochas.push({x,z:z+TS/2+4,y:58});}
      else if(col===3&&!quase&&['entrada','salao','templo','guardiao','tesouro','mercador'].includes(sul.tipo)){
        const zb=z+TS/2+3,cor=sul.tipo==='templo'?'#6e2a44':sul.tipo==='entrada'?'#2f4a7a':'#8a2430';
        luzes.push([x,70,zb,30,4,5,hex('#c9a24a'),0],[x,45,zb,24,48,3,hex(cor),0],[x-7,18,zb,8,8,3,hex(cor),0],[x+7,18,zb,8,8,3,hex(cor),0],[x,49,zb+2,3,22,2,hex('#e6d9b8'),0],[x,54,zb+2,13,3,2,hex('#e6d9b8'),0]);
      }
    }
    // pilares nos cantos das salas, sobre a parede (não mudam onde dá para andar)
    for(const s of m.salas)for(const [i,j] of [[s.x-1,s.y-1],[s.x+s.w,s.y-1],[s.x-1,s.y+s.h],[s.x+s.w,s.y+s.h]]){
      if(em(i,j))continue;const [x,z]=meio(i,j),baixo=em(i,j-1)||em(i-1,j-1)||em(i+1,j-1),alto=baixo?40:94;
      paredes.push([x,9,z,TS+6,18,TS+6,tom('#7c7585',0)]);
      for(let y=18;y<alto-12;y+=19)paredes.push([x,y+9,z,TS-10,17,TS-10,tom(um(PEDRA),(rnd()-.5)*.14)]);
      paredes.push([x,alto-4,z,TS+6,12,TS+6,tom('#8d8595',0)]);
    }
    // braseiros nos cantos de dentro das salas: só enfeite e luz, sem colisão
    for(const s of m.salas){
      if(s.tipo==='enigma'||s.apagada)continue;
      for(const [i,j] of [[s.x,s.y],[s.x+s.w-1,s.y],[s.x,s.y+s.h-1],[s.x+s.w-1,s.y+s.h-1]]){
        if(em(i,j)!==1||rnd()<.3||m.itens.some(q=>Math.hypot(q.x-(i+.5)*TS,q.y-(j+.5)*TS)<TS))continue;
        const [x,z]=meio(i,j),q={x,z:z-22,y:46};
        for(const [a,c] of [[-7,-7],[7,-7],[-7,7],[7,7]])paredes.push([x+a,12,z+c,4,24,4,hex('#4a2f1f')]);
        paredes.push([x,25,z,24,7,24,hex('#3a3238')]);
        fogos.push([x,32,z,15,9,15,amb.fogo[0]],[x+2,40,z-1,8,10,8,amb.fogo[1]],[x-2,47,z+1,4,7,4,amb.fogo[2]]);
        tochas.push({...q,braseiro:true});
      }
    }
    // instâncias em pedaços do mapa, para a placa de vídeo desenhar só o que aparece
    const instancias=(lista,brilha,sombra=!brilha,tex=null)=>{
      const lotes=new Map();for(const q of lista){const k=Math.floor((q[0]+OX)/(TS*12))+':'+Math.floor((q[2]+OZ)/(TS*12));(lotes.get(k)||lotes.set(k,[]).get(k)).push(q)}
      for(const l of lotes.values()){
        const mat_=brilha?new T.MeshBasicMaterial():new T.MeshLambertMaterial();
        if(det&&tex){const V2={piso:{span:80,chao:1},parede:{span:64,parede:1},teto:{span:80},madeira2:{span:48},rocha2:{span:64}};if(V2[tex])TEX.aplicar2(mat_,tex,V2[tex]);else TEX.aplicar(mat_,tex,{span:tex==='cristal'?16:40})}
        const mesh=new T.InstancedMesh(caixa,mat_,l.length);
        l.forEach(([x,y,z,w,h,d,cor],n)=>{M.position.set(x,y,z);M.scale.set(w,h,d);M.updateMatrix();mesh.setMatrixAt(n,M.matrix);mesh.setColorAt(n,C.setHex(cor))});
        mesh.computeBoundingSphere();if(sombra){mesh.castShadow=mesh.receiveShadow=true}raiz.add(mesh);
      }
    };
    b(raiz_(raiz),nx*TS/2-OX,-60,ny*TS/2-OZ,nx*TS+1600,8,ny*TS+1400,'#0a0812');
    {const teto=b(raiz_(raiz),nx*TS/2-OX,222,ny*TS/2-OZ,nx*TS+400,8,ny*TS+400,'#16111c');teto.castShadow=teto.receiveShadow=false} // por trás de tudo: nada de céu
    // teto de pedra sobre cada bloco de chão, com vigas nas salas: a torre tem andares, não céu aberto
    {const forro=[],vigas=[];
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!em(i,j))continue;const [x,z]=meio(i,j);forro.push([x,214,z,TS,6,TS,tom(um(PEDRA),-.42+((i*7+j*13)%5)*.035)])}
      for(const s of m.salas){
        const [x0,z0]=meio(s.x,s.y),[x1,z1]=meio(s.x+s.w-1,s.y+s.h-1),cx=(x0+x1)/2,w=x1-x0+TS;
        for(let v=1;v<s.h;v+=3){const z=z0+(v-.5)*TS;vigas.push([cx,203,z,w,12,14,hex('#4a3426')])}
        vigas.push([cx,206,z0-TS/2+5,w,8,10,hex('#3d2b20')],[cx,206,z1+TS/2-5,w,8,10,hex('#3d2b20')]);
      }
      instancias(forro,false,false,'teto');instancias(vigas,false,false,'madeira2')}
    instancias(chao,undefined,undefined,'piso');instancias(paredes,undefined,undefined,'parede');instancias(rocha,false,false,'rocha2');if(luzes.length)instancias(luzes,false,false);
    // enfeites baixos, sem colisão: cada tipo de sala ganha a sua cara
    const enfeites=[],brilhos=[];
    for(const s of m.salas){
      const cx=(s.x+s.w/2)*TS-OX,cz=(s.y+s.h/2)*TS-OZ;
      const peca=(x,y,z,w,h,d,cor,l=enfeites)=>l.push([x,y,z,w,h,d,C.set(cor).getHex()]);
      const espalhar=(n,f)=>{for(let k=0;k<n*3&&n>0;k++){const i=s.x+1+(rnd()*(s.w-2)|0),j=s.y+1+(rnd()*(s.h-2)|0);if(t[j*nx+i]!==1)continue;const [x,z]=meio(i,j);f(x+(rnd()-.5)*24,z+(rnd()-.5)*24);n--}};
      const tapete=(w,d,cor,borda)=>{peca(cx,.6,cz,w,1,d,borda);peca(cx,1.1,cz,w-14,1,d-14,cor)};
      const ossos=(x,z)=>{peca(x,2,z,18,3,4,'#d8d2c0');peca(x+9,2,z,6,4,7,'#d8d2c0');if(rnd()<.4)peca(x-6,5,z+10,10,9,10,'#e2dccb')};
      const pedras=(x,z)=>{for(let k=0;k<3;k++)peca(x+(rnd()-.5)*22,3,z+(rnd()-.5)*22,6+rnd()*7,5,6+rnd()*7,'#77695c')};
      if(s.tipo==='templo'){tapete(130,(s.h-3)*TS,'#6e2a44','#c9a24a');for(const d of [-90,90]){peca(cx+d,14,cz-30,6,28,6,'#c9a24a');peca(cx+d,31,cz-30,7,9,7,'#ffd166',brilhos)}}
      else if(s.tipo==='guardiao'){tapete(290,230,'#3f1a2e','#a02a46');peca(cx,1.7,cz,70,1,70,'#a02a46');espalhar(9,ossos)}
      else if(s.tipo==='salao'){tapete(210,140,'#2f4a5a','#8a93a8');espalhar(5,pedras)}
      else if(s.tipo==='biblioteca'){tapete(150,110,'#4a2f4a','#b8923a');espalhar(10,(x,z)=>peca(x,3,z,13,5,9,['#a04a4a','#4a6fa0','#4f8a45','#b8923a'][rnd()*4|0]))}
      else if(s.tipo==='prisao'){espalhar(8,ossos);espalhar(5,(x,z)=>peca(x,1,z,24,2,20,'#8a7a3a'))}
      else if(s.tipo==='cripta'){espalhar(6,ossos);espalhar(6,(x,z)=>{peca(x,6,z,5,12,5,'#e8e2d0');peca(x,15,z,5,6,5,'#ffb04d',brilhos)})}
      else if(s.tipo==='caverna'){espalhar(12,pedras);espalhar(9,(x,z)=>{peca(x,1,z,30,2,24,'#3f6a45');peca(x+7,6,z-4,4,9,4,'#e8e2d0');peca(x+7,12,z-4,11,5,11,'#c9452f')})}
      else if(s.tipo==='tesouro')espalhar(16,(x,z)=>{for(let k=0;k<6;k++)peca(x+(rnd()-.5)*20,2+rnd()*3,z+(rnd()-.5)*20,6,3,6,'#ffd166',brilhos)});
      else if(s.tipo==='descanso'){for(const d of [-95,95]){peca(cx+d,3,cz+40,34,6,70,'#4f6a8a');peca(cx+d,7,cz+14,30,6,16,'#e8e2d0')}}
      else if(s.tipo==='mercador'){tapete(200,130,'#7a3f2a','#d9a860');for(const [dx,dz] of [[-130,-40],[-150,20],[135,-30]]){peca(cx+dx,15,cz+dz,26,28,26,'#8a5a2b');peca(cx+dx,30,cz+dz,28,4,28,'#a8703a')}}
      else if(s.tipo==='entrada'){ // fogueira, mochila e saco de dormir
        for(let k=0;k<8;k++){const a=k/8*Math.PI*2;peca(cx-110+Math.cos(a)*19,4,cz-40+Math.sin(a)*19,9,7,9,'#77695c')}
        peca(cx-110,8,cz-40,15,13,15,'#ff8a3d',brilhos);peca(cx-110,19,cz-40,7,11,7,'#ffd166',brilhos);
        peca(cx-55,3,cz-30,30,6,62,'#6e2a44');peca(cx-55,7,cz-52,26,6,14,'#e8e2d0');peca(cx-150,11,cz-5,22,20,18,'#4f6a3a');espalhar(3,pedras)}
    }
    // detalhes do ambiente dentro das salas (só enfeite, sem colisão)
    for(const s of m.salas){
      const [x0,z0]=meio(s.x,s.y),[x1,z1]=meio(s.x+s.w-1,s.y+s.h-1),cx=(x0+x1)/2;
      const p_=(x,y,z,w,h,d,cor,l=enfeites)=>l.push([x,y,z,w,h,d,C.set(cor).getHex()]);
      // velas junto às paredes do fundo
      if(!['caverna','entrada'].includes(s.tipo))for(const x of [x0+8,x1-8])for(let k=0;k<4;k++){const vx=x+(rnd()-.5)*26,vz=z0-8+rnd()*18,h=5+rnd()*9;p_(vx,h/2,vz,3,h,3,'#efe6cf');p_(vx,h+1.5,vz,2,3,2,faixa==='gelo'?'#9fd8ff':faixa==='torre'?'#d0a0ff':'#ffc85a',brilhos)}
      // estrado com degrau no fundo dos salões e templos grandes
      if((s.tipo==='salao'||s.tipo==='templo')&&s.w>=14){const w=(s.w-4)*TS;p_(cx,1.5,z0+TS*.5,w,3,TS*1.6,'#8a8090');p_(cx,3.4,z0+TS*.4,w-8,.8,TS*1.4,tom('#a89ab0',0,.2));p_(cx,.8,z0+TS*1.5,w-30,1.6,TS*.5,'#7a7080')}
      if(faixa==='agua'&&!['entrada','guardiao','mercador','descanso'].includes(s.tipo)&&rnd()<.6){ // canal raso ao longo de um lado
        const lado=rnd()<.5?x0:x1;agua.push([lado,.4,(z0+z1)/2,TS*.9,.8,(s.h-1)*TS,0x1d5872]);p_(lado,.3,(z0+z1)/2,TS*1.05,.6,(s.h-.8)*TS,'#5a5462')}
      if(faixa==='lava'&&rnd()<.6)for(let k=0;k<5;k++){const i=s.x+1+(rnd()*(s.w-2)|0),j=s.y+1+(rnd()*(s.h-2)|0);if(t[j*nx+i]!==1)continue;const [x,z]=meio(i,j);lava.push([x+(rnd()-.5)*16,.7,z,4+rnd()*18,.6,2.5,0xff6a1a])} // rachaduras incandescentes
      if(faixa==='gelo')for(let k=0;k<6;k++){const i=s.x+1+(rnd()*(s.w-2)|0),j=s.y+1+(rnd()*(s.h-2)|0);if(t[j*nx+i]!==1)continue;const [x,z]=meio(i,j);const h=10+rnd()*18;gelo.push([x+(rnd()-.5)*20,h/2,z+(rnd()-.5)*20,6+rnd()*6,h,6+rnd()*6,0xbfe4ff])}
      if(faixa==='torre'&&(s.tipo==='salao'||s.tipo==='templo'||s.tipo==='guardiao'))for(const x of [x0+TS,x1-TS]){p_(x,20,z0,10,40,10,'#5a4870');p_(x,44,z0,12,8,12,'#c08cff',brilhos)}
    }
    if(lava.length)instancias(lava,true,undefined,'lava');
    if(agua.length)instancias(agua,true,undefined,'agua');
    if(gelo.length)instancias(gelo,false,false,'cristal');
    if(enfeites.length)instancias(enfeites);
    if(brilhos.length)instancias(brilhos,true);
    if(fogos.length)instancias(fogos,true);
    for(const q of m.itens)if(q.k==='fogareu')tochas.push({x:q.x-OX,z:q.y-OZ,y:70,dz:0,braseiro:true,item:q});
    const deParede=tochas.filter(q=>!q.braseiro);
    instancias(deParede.flatMap(q=>[[q.x,q.y-16,q.z,6,22,6,0x4a3020],[q.x,q.y-3,q.z,12,5,12,0x2c2830]]),false,false);
    instancias(deParede.flatMap(q=>[[q.x,q.y+4,q.z,10,11,10,amb.fogo[0]],[q.x+1,q.y+12,q.z,6,9,6,amb.fogo[1]],[q.x-1,q.y+19,q.z,3,6,3,amb.fogo[2]]]),true);
    for(const q of deParede){const dx=q.dx||0,dz=q.dz??1,h=halo(amb.halo,130,.5);h.position.set(q.x+dx*4,q.y+9,q.z+dz*4);raiz.add(h);
      const piso=halo('#ff9a40',190,.13);piso.position.set(q.x+dx*40,6,q.z+dz*40);raiz.add(piso)}
    for(const q of tochas)if(q.braseiro&&!q.item){const h=halo(amb.halo,150,.42);h.position.set(q.x,40,q.z+24);raiz.add(h)}
    const magicos=[];
    for(const o of m.obstaculos){const g=grupo(),[x,z]=meio(o.i,o.j);g.position.set(x,0,z);PROP[o.k](g);if(det){TEX.texturizarGrupo(g);if(o.k==='cristal')magicos.push({x,z})}raiz.add(g)}
    const portas=m.portas.map(q=>{
      const g=grupo();g.position.set(q.x-OX,0,q.y-OZ);if(q.deitado)g.rotation.y=Math.PI/2;
      if(q.chave==='rachada'){rachadura(g);raiz.add(g);return g}
      const cor=q.chave==='ferro'?'#6b4326':'#5a2438',ferro=q.chave==='ferro'?'#8a93a8':'#d9a830';
      b(g,0,34,0,TS*2-4,68,16,cor);for(const y of [12,56])b(g,0,y,0,TS*2,7,19,ferro);for(const x of [-30,0,30])b(g,x,34,0,6,68,18,ferro);b(g,12,32,10,14,16,4,'#ffd166',{luz:true});
      raiz.add(g);return g;
    });
    const itens=new Map();
    function quadro(m,tempo_){
      m.portas.forEach((q,i)=>portas[i].visible=!q.aberta);
      for(const q of m.itens){
        let g=itens.get(q);
        if(!g){g=grupo();g.position.set(q.x-OX,0,q.y-OZ);ITEM[q.k](g,q);raiz.add(g);itens.set(q,g)}
        g.visible=!q.oculto&&(!q.fora||q.k==='fonte'||q.k==='bau');
        if(g.userData.tampa){
          const t2=q.abriu?(performance.now()-q.abriu)/1000:-1,u=Math.min(1,Math.max(0,(t2-.2)/.35));
          g.userData.tampa.rotation.x=-1.9*u;g.userData.facho.visible=t2>.3&&t2<3;
          g.position.x=q.x-OX+(t2>=0&&t2<.22?Math.sin(t2*90)*2:0); // o baú treme antes de abrir
        }
        if(g.userData.haste)g.userData.haste.rotation.x=q.puxada?1.1:-.5;
        if(g.userData.brilho)g.userData.brilho.visible=!!q.brilho&&performance.now()-q.brilho<500;
        if(g.userData.chama){g.userData.chama.visible=q.aceso;g.userData.chama.scale.y=1+Math.sin(tempo_*9+q.n)*.12}
        if(g.userData.gira){g.userData.gira.rotation.y=tempo_*2;g.userData.gira.visible=!q.fora}
        if(g.userData.aneis)g.userData.aneis.forEach((a,i)=>a.rotation.y=tempo_*(i%2?-2:1.5));
      }
    }
    return{raiz,tochas,quadro,m,versao:m.versao,luz:amb.luz,magicos:typeof magicos!=='undefined'?magicos:[],detalhado:det};
  }
  // grupo simples para peças soltas do próprio cenário
  function raiz_(r){const g=grupo();r.add(g);return g}
  return{montar};
});
