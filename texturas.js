"use strict";
// Texturas voxel geradas por código (sem imagens externas): 32x32 com 4 variações para piso, parede, teto, rocha e madeira; 16x16 para o resto.
// Cada textura sai em tons de cinza/cor neutra e é multiplicada pela cor da instância, então a paleta continua controlada no código.
const TEX=(()=>{
  const N=16;
  const sem=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  const novo=()=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');return [c,x]};
  const px=(x,i,j,cor)=>{x.fillStyle=cor;x.fillRect(((i%N)+N)%N,((j%N)+N)%N,1,1)};
  const cinza=v=>{v=Math.max(0,Math.min(255,v|0));return `rgb(${v},${v},${v})`};
  const rgb=(r,g,b)=>`rgb(${r|0},${g|0},${b|0})`;
  const G={
    // lajes do piso: 2x2 placas com rejunte escuro, lascas e brilho na borda de cima
    lajes(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const bi=i%8,bj=j%8,v=222+(((i>>3)*5+(j>>3)*3)%4-1.5)*9+(r()-.5)*24-(bi===0||bj===0?44:0)+(bj===1&&bi>0?14:0);px(x,i,j,cinza(v))}
      for(let k=0;k<5;k++)px(x,r()*N|0,r()*N|0,cinza(178));return c},
    rachada(r){const c=G.lajes(r),x=c.getContext('2d');let i=r()*N|0,j=2;for(let k=0;k<11;k++){px(x,i,j,cinza(70));j++;i+=r()<.5?(r()<.5?-1:1):0}return c},
    umida(r){const c=G.lajes(r),x=c.getContext('2d');for(let k=0;k<14;k++){const i=r()*N|0,j=r()*N|0;px(x,i,j,cinza(150));px(x,i+1,j,cinza(160))}for(let k=0;k<4;k++)px(x,r()*N|0,r()*N|0,cinza(245));return c},
    musgo(r){const c=G.lajes(r),x=c.getContext('2d');for(let k=0;k<26;k++){const i=(r()*N)|0,j=(r()*6+(r()<.5?0:8))|0;px(x,i,j,rgb(96,140,80))}return c},
    // tijolos de parede: fiadas de 8x4 deslocadas
    tijolo(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const fi=j>>2,o=(fi%2)*4,bi=(i+o)%8,bj=j%4,base=222+((Math.floor((i+o)/8)*7+fi*13)%5-2)*8;
      const v=base+(r()-.5)*22-(bj===3||bi===7?62:0)+(bj===0&&bi<7?12:0);px(x,i,j,cinza(v))}return c},
    // rocha de caverna: manchas grandes e fendas
    rocha(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=205+Math.sin(i*.9+r()*.6)*14+Math.cos(j*.7)*12+(r()-.5)*36;px(x,i,j,cinza(v))}
      for(let k=0;k<3;k++){let i=r()*N|0,j=r()*N|0;for(let s=0;s<6;s++){px(x,i,j,cinza(80));i+=r()<.6?1:0;j+=1}}return c},
    teto(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=190+(r()-.5)*22-((i%16===0)||(j%8===0)?45:0);px(x,i,j,cinza(v))}return c},
    // madeira envelhecida: tábuas de 4 px com veios e nós
    madeira(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const t=i%4,v=170+(t===3?-80:0)+(Math.sin(j*1.3+Math.floor(i/4)*2)>.6?-26:0)+(r()-.5)*16;px(x,i,j,rgb(v*.95,v*.8,v*.64))}
      for(let k=0;k<2;k++){const i=(r()*4|0)*4+1,j=r()*N|0;px(x,i,j,rgb(70,48,30));px(x,i+1,j,rgb(90,62,40))}return c},
    porta(r){const c=G.madeira(r),x=c.getContext('2d');for(const j of [3,12])for(let i=0;i<N;i++)px(x,i,j,i%5===2?rgb(170,165,160):rgb(70,70,78));return c},
    // ferro escurecido: placas com rebites
    ferro(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=150+(r()-.5)*14-(i%8===7||j%8===7?60:0)+(j%8===0?18:0);px(x,i,j,cinza(v))}
      for(const [i,j] of [[1,1],[6,1],[1,6],[6,6],[9,9],[14,9],[9,14],[14,14]])px(x,i,j,cinza(225));return c},
    // metal de arma e armadura: claro, com borda brilhante e poucos riscos (lê bem em objetos pequenos)
    metal(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=228+(r()-.5)*14+(i===0||j===0?22:0)-(i===N-1||j===N-1?30:0)-(r()<.04?50:0);px(x,i,j,cinza(v))}return c},
    couro(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=215+(r()-.5)*24-(j%5===4&&i%2?40:0);px(x,i,j,rgb(v,v*.9,v*.8))}return c},
    corrente(r){const[c,x]=novo();x.fillStyle=cinza(40);x.fillRect(0,0,N,N);for(let j=0;j<N;j++){const e=j%8<4;for(let i=5;i<11;i++)if(e?(i===5||i===10||j%8===0||j%8===3):(i===7||i===8))px(x,i,j,cinza(200))}return c},
    // cristal: facetas diagonais com brilho
    cristal(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const f=((i+j)>>2)%3,v=[150,200,235][f]+(r()-.5)*20;px(x,i,j,cinza(v))}for(let k=0;k<4;k++)px(x,r()*N|0,r()*N|0,cinza(255));return c},
    // runas: pedra com linhas de glifo (a cor violeta vem do material emissivo)
    runa(r){const c=G.tijolo(r),x=c.getContext('2d');const pts=[[4,3],[4,4],[4,5],[5,5],[6,5],[6,6],[6,7],[10,9],[11,9],[12,9],[11,10],[11,11],[11,12],[3,11],[4,12],[5,13]];for(const [i,j] of pts)px(x,i,j,rgb(200,150,255));return c},
    // tecido de estandarte: trama com barra dourada
    tecido(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=185+((i+j)%2?-14:8)+(r()-.5)*10;px(x,i,j,cinza(v-(j===0?30:0)))}return c},
    // vegetação: musgo e fungos
    vegetacao(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=150+(r()-.5)*70;px(x,i,j,rgb(v*.62,v,v*.55))}for(let k=0;k<5;k++)px(x,r()*N|0,r()*N|0,rgb(180,130,230));return c},
    lava(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=Math.sin(i*.8)+Math.cos(j*.9+i*.3)+(r()-.5)*.8;px(x,i,j,v>.6?rgb(255,250,225):v>-.2?rgb(235,215,195):rgb(120,95,85))}return c},
    agua(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=Math.sin(i*.7+j*.35)*.5+Math.sin(j*.9)*.5;px(x,i,j,v>.7?cinza(255):cinza(190+v*30))}return c},
    ouro(r){const[c,x]=novo();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=170+(r()-.5)*40+(j%4===0?30:0);px(x,i,j,rgb(v,v*.78,v*.38))}return c},
  };
  const cache={};
  function canvas(nome,semente=7){const k=nome+semente;return cache[k]||(cache[k]=G[nome](sem(semente*977+nome.length*31)))}
  function textura(nome,semente){const t=new THREE.CanvasTexture(canvas(nome,semente));t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
  // UV pelo espaço do mundo: mesma densidade em qualquer caixa (parede alta, viga, laje) e sem esticar
  function aplicar(mat,nome,opc={}){
    mat.map=textura(nome,opc.semente||7);const span=opc.span||40;
    mat.onBeforeCompile=sh=>{
      sh.uniforms.uSpan={value:span};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>',`#include <begin_vertex>
        mat4 mW=modelMatrix;
        #ifdef USE_INSTANCING
        mW=modelMatrix*instanceMatrix;
        #endif
        vWP=(mW*vec4(position,1.0)).xyz;vWN=normalize(mat3(mW)*normal);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform float uSpan;').replace('#include <map_fragment>',`
        vec3 an=abs(vWN);vec2 wuv=an.y>.5?vWP.xz:(an.x>.5?vec2(vWP.z,vWP.y):vec2(vWP.x,vWP.y));
        vec4 sampledDiffuseColor=texture2D(map,wuv/uSpan);diffuseColor*=sampledDiffuseColor;`);
    };
    mat.customProgramCacheKey=()=>'tex-'+nome+span;mat.needsUpdate=true;return mat;
  }

  // ================= v2: 32x32 em cores, relevo por pedra, 4 variações por material =================
  const N2=32;
  const novo2=()=>{const c=document.createElement('canvas');c.width=c.height=N2;const x=c.getContext('2d');return [c,x]};
  const P2=(x,i,j,r,g,b)=>{x.fillStyle=`rgb(${Math.max(0,Math.min(255,r))|0},${Math.max(0,Math.min(255,g))|0},${Math.max(0,Math.min(255,b))|0})`;x.fillRect(((i%N2)+N2)%N2,((j%N2)+N2)%N2,1,1)};
  // desenha um bloco de pedra com relevo (luz em cima/esquerda, sombra embaixo/direita), manchas, rachadura e musgo
  function pedraBloco(x,r,x0,y0,w,h,base,opc={}){
    const [br,bg,bb]=base,tone=(r()-.5)*opc.var,hue=(r()-.5)*opc.hue;
    const musgo=r()<(opc.musgo||0),umido=r()<(opc.umido||0),racha=r()<(opc.racha||0);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let v=tone+(r()-.5)*opc.ruido;
      if(j===0)v+=22;else if(j===1)v+=8;if(i===0)v+=12;
      if(j===h-1)v-=30;else if(j===h-2)v-=10;if(i===w-1)v-=18;
      const cx=(i-w/2)/w,cy=(j-h/2)/h;v-=(cx*cx+cy*cy)*18; // leve abaulado
      let R=br+v+hue,G=bg+v,B=bb+v-hue*.5;
      if(umido&&j>h*.45&&r()<.55){R*=.78;G*=.8;B*=.86}
      if(musgo&&(j<3||r()<.08)&&r()<.7){R=R*.6+30;G=G*.7+48;B=B*.55+18}
      P2(x,x0+i,y0+j,R,G,B);
    }
    if(racha){let i=x0+2+(r()*(w-4)|0),j=y0+1;for(let k=0;k<h-2;k++){P2(x,i,j,26,24,32);P2(x,i+1,j,br*.75,bg*.75,bb*.75);j++;if(r()<.4)i+=r()<.5?-1:1}}
  }
  const G2={
    // parede: fiadas de pedra de alturas 6-10, larguras variadas, rejunte fundo
    parede(r){const[c,x]=novo2();x.fillStyle='rgb(26,24,34)';x.fillRect(0,0,N2,N2);
      let y=0;const alturas=[8,8,8,8];for(let fi=0;fi<4;fi++){const h=alturas[fi];let xx=-(r()*10|0);while(xx<N2){const w=8+(r()*9|0);
        pedraBloco(x,r,xx+1,y+1,w-1,h-1,[108,112,130],{var:24,hue:10,ruido:12,musgo:.08,umido:.12,racha:.12});
        if(xx<0)pedraBloco(x,r,xx+1+N2,y+1,w-1,h-1,[108,112,130],{var:0,hue:0,ruido:12});xx+=w}y+=h}
      return c},
    // base da parede: blocos grandes e mais escuros
    base(r){const[c,x]=novo2();x.fillStyle='rgb(22,20,28)';x.fillRect(0,0,N2,N2);
      for(const y of [0,16]){let xx=-(r()*8|0);while(xx<N2){const w=12+(r()*8|0);pedraBloco(x,r,xx+1,y+1,w-1,15,[88,90,106],{var:18,hue:8,ruido:12,umido:.35,musgo:.15,racha:.1});xx+=w}}return c},
    // piso: lajes grandes 16x16 e meias lajes, gastas no meio
    piso(r){const[c,x]=novo2();x.fillStyle='rgb(24,22,30)';x.fillRect(0,0,N2,N2);
      for(const [i0,j0,w,h] of [[0,0,16,16],[16,0,16,8],[16,8,16,8],[0,16,8,16],[8,16,8,16],[16,16,16,16]])
        pedraBloco(x,r,i0+1,j0+1,w-1,h-1,[100,100,116],{var:20,hue:8,ruido:14,musgo:.1,umido:.15,racha:.18});
      for(let k=0;k<10;k++){const i=r()*N2|0,j=r()*N2|0;P2(x,i,j,120,120,134)}return c},
    teto(r){const[c,x]=novo2();x.fillStyle='rgb(16,14,22)';x.fillRect(0,0,N2,N2);
      for(const [i0,j0] of [[0,0],[16,0],[0,16],[16,16]])pedraBloco(x,r,i0+1,j0+1,15,15,[62,62,76],{var:14,hue:6,ruido:10,umido:.2});return c},
    rocha2(r){const[c,x]=novo2();for(let j=0;j<N2;j++)for(let i=0;i<N2;i++){const camada=Math.sin(j*.55+Math.sin(i*.3)*1.4),v=(camada>.6?18:camada<-.6?-16:0)+(r()-.5)*20;P2(x,i,j,78+v,80+v,94+v)}
      for(let k=0;k<4;k++){let i=r()*N2|0,j=r()*N2|0;for(let s=0;s<9;s++){P2(x,i,j,28,26,34);i+=r()<.6?1:0;j++}}return c},
    // madeira: tábuas de 8 px com veios curvos, nós e pregos
    madeira2(r){const[c,x]=novo2();for(let t=0;t<4;t++){const tom=(r()-.5)*22,fase=r()*6;for(let j=0;j<N2;j++)for(let ii=0;ii<8;ii++){const i=t*8+ii;
        let v=tom+(Math.sin(j*.45+ii*.9+fase)>.55?-20:0)+(r()-.5)*10;if(ii===0)v+=14;if(ii===7)v-=42;if((j+t*9)%32===0)v-=40;
        P2(x,i,j,104+v,72+v*.8,48+v*.6)}
      const nj=r()*N2|0;P2(x,t*8+3,nj,52,34,22);P2(x,t*8+4,nj,60,40,26);P2(x,t*8+3,nj+1,60,40,26);
      P2(x,t*8+1,(t*9+2)%32,150,150,160);P2(x,t*8+1,(t*9+18)%32,150,150,160)}return c},
  };
  const cache2={};
  function atlas(nome,semente=7){ // 2x2 variações num canvas 64x64
    const k=nome+semente;if(cache2[k])return cache2[k];
    const c=document.createElement('canvas');c.width=c.height=N2*2;const x=c.getContext('2d');
    for(let v=0;v<4;v++)x.drawImage(G2[nome](sem(semente*131+v*977+nome.length)),(v%2)*N2,(v>>1)*N2);
    return cache2[k]=c;
  }
  function aplicar2(mat,nome,opc={}){
    const t=new THREE.CanvasTexture(atlas(nome,opc.semente||7));t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;
    mat.map=t;const span=opc.span||40,parede=!!opc.parede;
    mat.onBeforeCompile=sh=>{
      sh.uniforms.uSpan={value:span};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>',`#include <begin_vertex>
        mat4 mW=modelMatrix;
        #ifdef USE_INSTANCING
        mW=modelMatrix*instanceMatrix;
        #endif
        vWP=(mW*vec4(position,1.0)).xyz;vWN=normalize(mat3(mW)*normal);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform float uSpan;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <map_fragment>',`
        vec3 an=abs(vWN);vec2 wuv=(an.y>.5?vWP.xz:(an.x>.5?vec2(vWP.z,vWP.y):vec2(vWP.x,vWP.y)))/uSpan;
        vec2 cel=floor(wuv);float hv=h21(cel+(an.x>.5?vec2(17.,3.):vec2(0.)));vec2 var=vec2(step(.5,fract(hv*2.)),step(.5,hv));
        vec2 f=fract(wuv);if(h21(cel*1.7)>.5&&an.y>.5)f.x=1.-f.x; // espelha algumas lajes do piso
        vec4 sampledDiffuseColor=texture2D(map,(f+var)*.5);diffuseColor*=sampledDiffuseColor;`).replace('#include <color_fragment>',`
        #if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
        {float l=dot(vColor,vec3(.3,.59,.11));diffuseColor.rgb*=mix(vec3(1.),vColor/max(l,.05),.22)*clamp(l*2.4,.62,1.35);}
        #endif
        ${parede?'if(an.y<.5){float ao=.62+.38*smoothstep(0.,46.,vWP.y);ao*=1.-.3*smoothstep(150.,212.,vWP.y);diffuseColor.rgb*=ao;}':''}
        ${opc.chao?'diffuseColor.rgb*=.92+.08*h21(floor(vWP.xz/4.));':''}`);
    };
    mat.customProgramCacheKey=()=>'tex2-'+nome+span+parede;mat.needsUpdate=true;return mat;
  }

  const matDecor=new Map(),Cx=new THREE.Color(),hsl={};
  function decorPara(cor){Cx.set(cor).getHSL(hsl);const h=hsl.h*360,s_=hsl.s,l=hsl.l;
    if(s_>.22&&h>=12&&h<=48&&l<.55)return 'madeira';
    if(s_<.2&&l<.32)return 'ferro';
    if(s_<.25)return 'rocha';
    if(s_>.3&&(h>=260||h<12)&&l<.5)return 'tecido';
    return null}
  // troca o material das peças de enfeite (Lambert, sem brilho) por uma versão texturizada
  function texturizarGrupo(g){
    g.traverse(o=>{
      if(!o.isMesh||!o.material||o.material.type!=='MeshLambertMaterial'||o.material.transparent)return;
      const cor='#'+o.material.color.getHexString(),t=decorPara(cor);if(!t)return;
      const k=cor+t;let m=matDecor.get(k);
      if(!m){m=new THREE.MeshLambertMaterial({color:new THREE.Color(cor).lerp(new THREE.Color('#ffffff'),.25)});aplicar(m,t,{span:t==='tecido'?16:22});matDecor.set(k,m)}
      o.material=m;
    });
  }
  return {G,G2,atlas,canvas,textura,aplicar,aplicar2,texturizarGrupo,nomes:Object.keys(G)};
})();
