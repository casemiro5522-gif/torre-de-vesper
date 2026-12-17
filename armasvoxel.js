// Armas em voxel: cada arma é montada bloco a bloco (pixel art em 3D) e vira uma malha só.
// Formas próprias da Torre de Vésper; a raridade muda guarda, gema e runas; o elemento tinge a lâmina.
// Uso: VOXARMA.malha(tipo,opcoes,eixo,dono) -> grupo com a malha normal e a malha que brilha.
const VOXARMA=(()=>{
  const PAL={
    aco:['#454c5a','#666f80','#8f99ab','#bcc5d4','#eef2f8'],
    gasto:['#3a3e47','#535864','#717784','#949aa6','#c4c8cf'],
    ferro:['#24252c','#363840','#4c4f58','#666a74'],
    ouro:['#6e4a14','#9c6c1c','#c9952c','#ecc04f','#fff0a8'],
    madeira:['#33200f','#4d311b','#6b4728','#8a6038'],
    escura:['#1c1622','#2c2234','#3e3149','#54435f'],
    couro:['#24160f','#3b2519','#563826'],
    osso:['#857b63','#ada386','#d3c9ae','#f1ead6'],
  };
  const ELEM={fogo:'#ff7a2e',geada:'#7fcfff',luz:'#ffe066'};
  const mistura=(a,b,t)=>{const A=new THREE.Color(a),B=new THREE.Color(b);return '#'+A.lerp(B,t).getHexString()};
  // paleta da lâmina conforme raridade e elemento
  function lamina(rar,el){
    let p=rar<=0?PAL.gasto:PAL.aco;
    if(el)p=p.map((c,i)=>mistura(c,ELEM[el],.1+i*.04));
    else if(rar>=5)p=p.map((c,i)=>mistura(c,'#ff5d8f',.12+i*.03));
    return p;
  }
  // ---- grade em (u = de lado, v = ao longo, d = profundidade) ----
  function nova(){return new Map()}
  function por(M,u,v,d,cor,luz){M.set(u+','+v+','+d,{u,v,d,cor,luz:!!luz})}
  function placa(M,u,v,t,cor,luz){for(let k=0;k<t;k++)por(M,u,v,k-(t-1)/2,cor,luz)} // t sempre ímpar: tudo fica na mesma grade
  function bloco(M,u0,u1,v0,v1,t,corF){for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const c=corF(u,v);if(c)placa(M,u,v,t,c)}}
  const gema=(M,u,v,t,cor)=>{const h=(t-1)/2;por(M,u,v,h+1,cor,true);por(M,u,v,-h-1,cor,true)};

  // cabo de couro com pomo
  function cabo(M,v0,v1,metal,joia){
    for(let v=v0;v<=v1;v++)for(let u=-1;u<=1;u++)placa(M,u,v,3,(v-v0)%2?PAL.couro[2]:PAL.couro[1]);
    bloco(M,-1,1,v0-2,v0-1,3,(u,v)=>u===0&&v===v0-2?metal[3]:metal[2]);
    if(joia)gema(M,0,v0-2,3,joia);
  }
  function espada(M,o){
    const L=o.len,w=o.w,h=(w-1)/2,P=lamina(o.rar,o.el),G=o.rar>=3?PAL.ouro:PAL.ferro,run=o.el?ELEM[o.el]:o.rar>=4?o.joia:null;
    cabo(M,-o.cabo,0,G,o.joia);
    const g=o.guarda; // guarda com pontas viradas para a lâmina
    for(let u=-g;u<=g;u++){const pont=Math.abs(u)===g,t=Math.abs(u)<=1?3:1;placa(M,u,1,t,pont?G[3]:G[2]);placa(M,u,2,t,pont?G[2]:G[1]);if(pont)placa(M,u,3,1,G[3])}
    gema(M,0,1,3,o.joia);gema(M,0,2,3,o.joia);
    const topo=3+L;
    for(let v=3;v<=topo;v++){
      const resta=topo-v,hw=Math.min(h,Math.floor(resta/1.6));
      const ricasso=v<5;
      for(let u=-hw;u<=hw;u++){
        const borda=Math.abs(u)===hw&&hw>0,sulco=w>=5&&u===0&&v>=6&&resta>h+3;
        let c=borda?P[4]:u<0?P[2]:P[3];if(ricasso)c=u<0?P[1]:P[2];if(sulco)c=P[1];if(hw===0)c=P[4];
        const t=borda||hw===0?1:3;
        if(sulco&&run&&(v-6)%4===0){placa(M,u,v,1,run,true);por(M,u,v,1,run,true);por(M,u,v,-1,run,true)}
        else if(borda&&o.el){placa(M,u,v,1,mistura(ELEM[o.el],'#ffffff',.35),true)}
        else placa(M,u,v,t,c);
      }
    }
  }
  function haste(M,v0,v1,pal,faixa){
    for(let v=v0;v<=v1;v++)for(let u=-1;u<=1;u++){let c=pal[(v*7+u*3&7)<2?1:2];if(u===1)c=pal[3]||pal[2];if(u===-1)c=pal[1];placa(M,u,v,3,c)}
    for(const f of faixa||[])bloco(M,-1,1,f,f,5,(u,v)=>Math.abs(u)<=1?PAL.ferro[3]:null);
  }
  function machado(M,o){
    const L=o.len,P=lamina(o.rar,o.el),G=o.rar>=3?PAL.ouro:PAL.ferro,c=L-4;
    haste(M,-6,L,PAL.madeira,[c-6,-2]);
    for(let v=-5;v<=1;v++)for(let u=-1;u<=1;u++)placa(M,u,v,3,(v%2?PAL.couro[2]:PAL.couro[1]));
    bloco(M,-2,2,c-4,c+4,3,()=>G[2]); // alvado
    gema(M,0,c,3,o.joia);
    for(let dv=-7;dv<=7;dv++){ // lâmina em meia-lua, com barba para baixo
      const a=Math.abs(dv),ext=3+Math.round(5*Math.sqrt(1-Math.pow(a/8,2)))+(a>=5?1:0),v=c+dv;
      for(let u=3;u<=2+ext;u++){const borda=u===2+ext,t=u<=4?3:1;placa(M,u,v,t,borda?P[4]:u<=4?P[1]:(dv<0?P[2]:P[3]))}
    }
    for(let k=0;k<4;k++)for(let dv=-(3-k);dv<=3-k;dv++)placa(M,-3-k,c+dv,1,k===3?P[4]:P[2]); // esporão de trás
    if(o.el||o.rar>=4)for(const dv of [-3,0,3])placa(M,5,c+dv,1,o.el?ELEM[o.el]:o.joia),por(M,5,c+dv,1,o.el?ELEM[o.el]:o.joia,true),por(M,5,c+dv,-1,o.el?ELEM[o.el]:o.joia,true);
  }
  function martelo(M,o){
    const L=o.len,G=o.rar>=2?PAL.ouro:PAL.ferro,c=L+2,face=lamina(o.rar,o.el);
    haste(M,-6,L-3,PAL.madeira,[L-5]);
    for(let v=-5;v<=1;v++)for(let u=-1;u<=1;u++)placa(M,u,v,3,(v%2?PAL.couro[2]:PAL.couro[1]));
    for(let v=c-4;v<=c+4;v++)for(let u=-7;u<=7;u++){
      const ponta=Math.abs(u)>=6,anel=Math.abs(v-c)===4,t=ponta?7:Math.abs(u)<=2?7:5;
      let cor=ponta?face[Math.abs(u)===7?3:2]:anel?G[2]:PAL.ferro[(u+v&1)?2:1];
      if(Math.abs(u)===7&&(Math.abs(v-c)===4))continue; // cantos chanfrados
      placa(M,u,v,t,cor);
    }
    const emb=o.el?ELEM[o.el]:o.joia;
    for(const [du,dv] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){por(M,du,c+dv,4,emb,true);por(M,du,c+dv,-4,emb,true)}
  }
  function foice(M,o){
    const L=o.len,P=lamina(o.rar,o.el),hast=o.osso?PAL.osso:PAL.escura;
    haste(M,-8,L+1,hast,[L-2,-2]);
    let antes=L+1;
    for(let u=2;u<=17;u++){ // lâmina curva que pende para baixo, larga perto da haste
      const f=(u-2)/15,vt=L+2-Math.round(f*f*10),base=vt-Math.max(2,Math.round(7.5-f*5.5));
      const de=Math.min(vt,antes);antes=vt;
      for(let v=base;v<=Math.max(de,vt);v++){const borda=v===base,dorso=v===Math.max(de,vt);placa(M,u,v,u<=5?3:1,borda?(o.el?mistura(ELEM[o.el],'#fff',.3):P[4]):dorso?P[1]:P[2],borda&&!!o.el)}
    }
    bloco(M,-2,2,L-1,L+2,3,()=>PAL.ferro[3]);
    gema(M,0,L,3,o.joia);
  }
  function cetro(M,o){
    const L=o.len,G=PAL.ouro;
    for(let v=-4;v<=L;v++)for(let u=-1;u<=1;u++)if(u===0||v>L-6||v<0)placa(M,u,v,u===0?3:1,v%5===0?G[4]:u<0?G[1]:G[2]);
    bloco(M,-3,3,L+1,L+2,3,(u)=>G[Math.abs(u)===3?3:2]);
    for(const u of [-3,3])bloco(M,u,u,L+3,L+6,1,()=>G[3]);
    bloco(M,-2,2,L+3,L+7,5,(u,v)=>{const cu=Math.abs(u)+Math.abs(v-(L+5));return cu<=2?o.luz:null});
    // a joia brilha
    for(const [k,c] of M)if(c.cor===o.luz)c.luz=true;
  }
  function cajado(M,o){
    const L=o.len,pal=o.osso?PAL.osso:PAL.madeira;
    for(let v=-12;v<=L;v++){const torce=Math.round(Math.sin(v*.35)*.6);for(let u=-1;u<=1;u++)placa(M,u+torce,v,3,pal[(v%6===0)?3:u<0?1:2])}
    if(o.osso){ // crânio no topo, olhos acesos
      bloco(M,-3,3,L+1,L+6,7,(u,v)=>Math.abs(u)===3&&(v===L+1||v===L+6)?null:pal[v>L+3?3:2]);
      for(const u of [-2,2]){por(M,u,L+4,3,'#120e18');por(M,u,L+4,4,o.luz,true)}
      for(const u of [-1,1])por(M,u,L+1,4,'#120e18');
      return;
    }
    for(const s of [-1,1])for(let k=0;k<6;k++)placa(M,s*(2+Math.min(k,2)),L+1+k,1,pal[3]); // garras que seguram o orbe
    bloco(M,-2,2,L+2,L+6,5,(u,v)=>{const r=Math.abs(u)+Math.abs(v-(L+4));return r<=3?o.luz:null});
    for(const [k,c] of M)if(c.cor===o.luz)c.luz=true;
  }
  function arco(M,o){
    const pal=o.rar>=2?PAL.ouro:PAL.madeira;
    for(let v=-15;v<=15;v++){
      const u=Math.round(3-7*Math.pow(v/14,2)),pega=Math.abs(v)<=2;
      placa(M,u,v,3,pega?PAL.couro[2]:pal[(v&1)?2:1]);placa(M,u-1,v,Math.abs(v)>12?1:3,pega?PAL.couro[1]:pal[3]);
    }
    for(const v of [-15,15])placa(M,-5,v,3,PAL.osso[3]);
    gema(M,3,0,3,o.joia);
  }
  const TIPOS={espada,machado,martelo,foice,cetro,cajado,arco};

  // ---- grade -> malha (só as faces que dão para fora) ----
  const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const cacheGeo=new Map();
  function geometria(M,s,brilha){
    const pos=[],nor=[],col=[],idx=[],C=new THREE.Color();
    for(const c of M.values()){
      if(c.luz!==brilha)continue;
      C.set(c.cor);const j=1+(((c.u*73856093^c.v*19349663^Math.round(c.d*2)*83492791)>>>0)%9-4)*.012;C.multiplyScalar(j);
      for(const [nx,ny,nz] of FACES){
        if(M.has((c.u+nx)+','+(c.v+ny)+','+(c.d+nz)))continue;
        const base=pos.length/3;
        // dois vetores no plano da face
        const A=nx?[0,1,0]:ny?[0,0,1]:[1,0,0],B=nx?[0,0,1]:ny?[1,0,0]:[0,1,0];
        const cx=c.u+nx*.5,cy=c.v+ny*.5,cz=c.d+nz*.5;
        for(const [p,q] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
          pos.push((cx+A[0]*p+B[0]*q)*s,(cy+A[1]*p+B[1]*q)*s,(cz+A[2]*p+B[2]*q)*s);nor.push(nx,ny,nz);
          const lado=ny>0?1.06:ny<0?.86:1;col.push(C.r*lado,C.g*lado,C.b*lado);
        }
        // A x B aponta para a normal? se não, inverte a ordem
        const cr=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],ok=cr[0]*nx+cr[1]*ny+cr[2]*nz>0;
        if(ok)idx.push(base,base+1,base+2,base,base+2,base+3);else idx.push(base,base+2,base+1,base,base+3,base+2);
      }
    }
    if(!idx.length)return null;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere();
    return g;
  }
  // eixo: em que direção do grupo vai cada eixo da grade (comprimento, lado, profundidade)
  const VET={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
  function matriz(e){
    const u=new THREE.Vector3(...VET[e.lado]),v=new THREE.Vector3(...VET[e.compr]),d=new THREE.Vector3(...VET[e.prof]);
    const m=new THREE.Matrix4().makeBasis(u,v,d);if(m.determinant()<0){d.negate();m.makeBasis(u,v,d)}
    return m;
  }
  function malha(tipo,o,e,dono){
    const s=o.s||1,chave=JSON.stringify([tipo,o,e]);
    let par=cacheGeo.get(chave);
    if(!par){const M=nova();TIPOS[tipo](M,o);const m=matriz(e);par=[geometria(M,s,false),geometria(M,s,true)];for(const g of par)if(g)g.applyMatrix4(m);cacheGeo.set(chave,par)}
    const raiz=new THREE.Group();raiz.position.set(...(e.em||[0,0,0]));
    const mats=dono?.userData?.mats;
    const pega=(k,f)=>{let m=mats?.get(k);if(!m){m=f();mats?.set(k,m)}return m};
    if(par[0]){const m=new THREE.Mesh(par[0],pega('vox',()=>new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=true;raiz.add(m)}
    if(par[1])raiz.add(new THREE.Mesh(par[1],pega('voxluz',()=>new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}))));
    return raiz;
  }
  return {malha,TIPOS,PAL};
})();
