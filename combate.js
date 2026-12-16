"use strict";
// Combate, etapa 1: defesa (bloquear e aparar), golpe carregado, Fôlego (opcional),
// postura dos inimigos e recuperação depois de golpes pesados.
// Tudo aqui se soma ao combate antigo; nenhuma regra antiga foi removida.

const COMBATE={
  janelaAparar:.18,     // segundos depois de erguer a defesa em que um golpe é aparado
  esperaAparar:.45,     // erguer de novo antes disso não abre janela (evita apertar sem parar)
  bloqueioPerto:.75,    // dano evitado ao bloquear (classes de perto)
  bloqueioLonge:.5,     // dano evitado ao bloquear (classes de longe)
  velDefesa:.5,         // velocidade enquanto defende
  carga1:.6,carga2:1.2, // segundos segurando o ataque para cada nível
  inicioCarga:.25,      // antes disso, segurar ainda conta como clique
  multCarga:[1,2,3],
  custoEsquiva:22,custoCarga:20,
  cambaleia:1.5,danoCambaleando:1.5,
  velMarcha:.8,         // passo do herói (pedido: andar mais devagar); a esquiva não muda
  // etapa 3: golpes pesados
  preparoPesado:.65,multPesado:2.2,abertura:1,danoAberto:1.25,bloqueioPesado:.5,semGuarda:.6
};
let danoZona=false,atacante=null,golpeForte=false,golpePesado=false;

// ---------- classes de perto ou de longe ----------
function corpoACorpo(h=p){
  if(!h.classe||h.classe==='espadachim')return true;
  if(h.novo)return h.forma==='urso'||NOVAS[h.novo].atk.k!=='tiro';
  return false;
}
function ataqueBase(){
  if(!p.classe||p.classe==='espadachim')return{dano:p.dano,alc:p.alcance,ang:1.25};
  if(p.novo){const a=ataqueDe();return{dano:forcaNova()*a.dano*(1+M('basico')),alc:(a.alc||66)+(p.alcance-66),ang:a.ang||1.2,vel:a.vel,cor:a.cor}}
  const b=BASICOS[p.classe];return{dano:poder()*b.dano,alc:alcanceBasico(),vel:b.vel};
}

// ---------- Fôlego ----------
const folegoLigado=()=>!!opc('folego');
function pagarFolego(c){
  if(!folegoLigado())return true;
  if(p.folego==null)p.folego=100;
  p.folT=0;
  if(p.folego>=c){p.folego-=c;return true}
  p.folego=0;texto(p.x,p.y-34,'sem fôlego','#a89fc4');return false;
}

// ---------- defesa ----------
function mudarDefesa(h,quer){
  if(h.semGuarda>0)quer=false;
  if(quer&&!h.defende){
    h.defIni=tempo-(h.ergueu??-9)>COMBATE.esperaAparar?tempo:-9;
    h.ergueu=tempo;
  }
  h.defende=!!quer;
}
// chamado por machucar(); devolve o dano que sobra (0 = nada acontece)
function defender(d,causa,deBoss){
  if(!p.defende||danoZona||p.esq>0)return d;
  if(tempo-(p.defIni??-9)<=COMBATE.janelaAparar){aparar();return 0}
  let red=corpoACorpo(p)?COMBATE.bloqueioPerto:COMBATE.bloqueioLonge;
  if(deBoss)red-=.15;
  if(golpePesado){ // o pesado atravessa a guarda: metade do dano, guarda baixa e um tropeço
    red=Math.min(red,COMBATE.bloqueioPesado);p.defende=false;p.ergueu=tempo;p.semGuarda=COMBATE.semGuarda;p.recup=Math.max(p.recup||0,.3);
    if(folegoLigado()){p.folego=Math.max(0,(p.folego??100)-35);p.folT=0}
    texto(p.x,p.y-34,'GUARDA QUEBRADA','#f08a4b');bip(110,.2,'sawtooth',.06);tremor=Math.max(tremor,.15);
    return d*(1-red);
  }
  if(folegoLigado()){
    if(p.folego==null)p.folego=100;
    const custo=8+d*.5;p.folT=0;
    if(p.folego<custo){p.folego=0;red*=.3;p.defende=false;p.ergueu=tempo;texto(p.x,p.y-34,'GUARDA QUEBRADA','#e5586e');bip(110,.2,'sawtooth',.06)}
    else p.folego-=custo;
  }
  faiscas(p.x+Math.cos(p.dir)*16,p.y+Math.sin(p.dir)*16,'#c9d1dc',6);bip(240,.06,'square',.05);
  return d*(1-red);
}
function aparar(){
  p.inv=Math.max(p.inv,.3);p.defIni=-9;
  impacto=Math.max(impacto,.12);tremor=Math.max(tremor,.15);
  texto(p.x,p.y-40,'APARADO!','#ffd166');faiscas(p.x+Math.cos(p.dir)*18,p.y+Math.sin(p.dir)*18,'#fff6d8',18);
  bip(1250,.08,'triangle',.07);bip(880,.12,'triangle',.05);
  const e=atacante;
  if(e&&e.hp>0&&!e.obj){e.post=postMax(e);quebrar(e)}
  p.cdArte=Math.max(0,(p.cdArte||0)-.5); // aparar devolve um pouco do tempo da arte
}

// ---------- postura dos inimigos ----------
function postMax(e){
  if(!e.postMax)e.postMax=e.boss?Math.max(120,e.max*.1):Math.max(20,e.max*.45);
  return e.postMax;
}
function ganharPostura(e,d,fonte){
  if(e.obj||e.hp<=0||fonte==='pet')return;
  const k=golpeForte?1.3:fonte==='corte'?.35:fonte==='arte'?.25:.15;
  e.post=(e.post||0)+d*k;e.postT=0;
  if(e.post>=postMax(e))quebrar(e);
}
function quebrar(e){
  e.post=0;faiscas(e.x,e.y,'#ffd166',16);bip(420,.18,'triangle',.07);
  if(e.boss){
    e.postMax*=1.4;
    if(!(e.atord>0)){atordoar(e,2);texto(e.x,e.y-e.r-40,'POSTURA QUEBRADA','#ffd166')}
  }else{
    e.camb=COMBATE.cambaleia;e.golpe=0;e.carga=0;e.mirando=false;e.estocada=0;
    texto(e.x,e.y-e.r-24,'CAMBALEIA','#ffd166');
  }
}
const multPostura=e=>e.camb>0?COMBATE.danoCambaleando:e.abertura>0?COMBATE.danoAberto:1;
function atualizarPosturas(dt){
  for(const e of inimigos){
    if(e.obj)continue;
    if(e.post>0){e.postT=(e.postT||0)+dt;if(e.postT>2.2)e.post=Math.max(0,e.post-postMax(e)*.18*dt)}
    e.pf=e.post>0?Math.min(1,e.post/postMax(e)):0;
  }
}

// ---------- golpe carregado ----------
function golpeCarregado(nv){
  nv=clamp(nv|0,1,2);
  if(p.recup>0||p.defende||p.hp<=0)return;
  if(!pagarFolego(COMBATE.custoCarga))nv=1;
  const a=ataqueBase(),mult=COMBATE.multCarga[nv];
  p.ultima='carregado';p.corte=.22;p.cdCorte=Math.max(p.cdCorte||0,.25);
  golpeForte=true;
  if(corpoACorpo(p)){
    const alc=a.alc+14*nv,ang=nv>=2?Math.PI:a.ang*1.4;
    for(const e of [...inimigos]){
      const d=dist(p,e);if(d>alc+e.r)continue;
      let g_=Math.atan2(e.y-p.y,e.x-p.x)-p.dir;g_=Math.atan2(Math.sin(g_),Math.cos(g_));
      if(Math.abs(g_)<ang||d<e.r+p.r+6){
        ferir(e,a.dano*mult,'corte');
        if(!e.boss&&e.hp>0){const k=20*nv,an=Math.atan2(e.y-p.y,e.x-p.x);for(let i=k;i>0;i-=6){const nx=e.x+Math.cos(an)*i,ny=e.y+Math.sin(an)*i;if(!corrida.exp||EXP.livre(nx,ny,e.r)){e.x=nx;e.y=ny;break}}}
      }
    }
    const n_=nv>=2?40:22;for(let i=0;i<n_;i++){const g2=p.dir-ang+i/(n_-1)*ang*2;parts.push({x:p.x+Math.cos(g2)*alc*.7,y:p.y+Math.sin(g2)*alc*.7,vx:Math.cos(g2)*120,vy:Math.sin(g2)*120,v:.3,cor:nv>=2?'#ffd166':'#f4ecdc'})}
    if(typeof rachaPerto==='function')rachaPerto(p,alc+10);
    p.recup=.2+.1*nv;
  }else{
    magias.push({dono:p,k:'carga',x:p.x+Math.cos(p.dir)*18,y:p.y+Math.sin(p.dir)*18,vx:Math.cos(p.dir)*720,vy:Math.sin(p.dir)*720,ox:p.x,oy:p.y,r:7+3*nv,resta:(a.alc||340)*1.25,dano:a.dano*mult});
    p.recup=.12+.06*nv;
  }
  golpeForte=false;
  tremor=Math.max(tremor,.08*nv);bip(nv>=2?180:260,.14,'sawtooth',.06);
}

// ---------- por quadro, para cada herói (p já é o herói) ----------
function combateHeroi(dt){
  if(p.recup>0)p.recup=Math.max(0,p.recup-dt);
  if(p.semGuarda>0)p.semGuarda=Math.max(0,p.semGuarda-dt);
  if(p.folego==null)p.folego=100;
  p.folT=(p.folT||0)+dt;
  if(p.folT>.6&&p.folego<100)p.folego=Math.min(100,p.folego+(p.defende?15:45)*dt);
}
const fatorVelCombate=()=>COMBATE.velMarcha*(p.defende?COMBATE.velDefesa:1)*(p.recup>0?.35:1);

// ---------- entrada local (mouse e teclado) ----------
let mouseDir=false,cargaIni=0,carregando=false,nivelCarga=0,cargaVisual=0;
const querDefender=()=>estado==='jogo'&&(mouseDir||apertado('defesa'));
// chamado por atacarSegurando(); devolve true quando o segurar vira carga (sem repetir ataques)
function cargaSegurando(agora,segura){
  if(opc('segurarAtaque')==='repetir'||estado!=='jogo'){cargaIni=0;carregando=false;nivelCarga=0;return false}
  if(!segura){
    if(carregando&&nivelCarga>=1)agir('carregado');
    cargaIni=0;carregando=false;nivelCarga=0;return false;
  }
  if(!cargaIni)cargaIni=agora;
  const t=(agora-cargaIni)/1000;
  if(t<COMBATE.inicioCarga)return false;
  carregando=true;nivelCarga=t>=COMBATE.carga2?2:t>=COMBATE.carga1?1:0;
  return true;
}
function entradaCombate(){
  const quer=querDefender();
  if(coop.papel==='convidado'){if(!!meu.df!==quer){meu.df=quer;mandarComandos()}meu.cn=nivelCarga}
  else if(p)mudarDefesa(p,quer);
  if(!carregando)cargaVisual=0;else cargaVisual=Math.min(1,((performance.now()-cargaIni)/1000-COMBATE.inicioCarga)/(COMBATE.carga2-COMBATE.inicioCarga));
}
addEventListener('mousedown',e=>{if(e.button===2&&estado==='jogo'&&opc('botaoDireito')!=='arte'){mouseDir=true;e.preventDefault()}});
addEventListener('mouseup',e=>{if(e.button===2)mouseDir=false;if(e.button===0)mouseAtaca=false});
addEventListener('blur',()=>{mouseDir=false;carregando=false;cargaIni=0});

// ---------- desenho na tela: carga, Fôlego e defesa ao redor da mira ----------
function desenharCombateHud(VW,VH){
  if(!p||estado!=='jogo'&&estado!=='pausa')return;
  const cx=VW/2,cy=VH/2;
  g.save();g.lineCap='round';
  if(carregando&&cargaVisual>0){
    const nv=nivelCarga,ini=-Math.PI/2;
    g.lineWidth=4;g.strokeStyle='rgba(244,236,220,.25)';g.beginPath();g.arc(cx,cy,22,0,TAU);g.stroke();
    g.strokeStyle=nv>=2?'#ffd166':nv>=1?'#f4ecdc':'rgba(244,236,220,.6)';g.beginPath();g.arc(cx,cy,22,ini,ini+TAU*cargaVisual);g.stroke();
    const marca=f=>{const a=ini+TAU*f;g.fillStyle='#1c1835';g.fillRect(cx+Math.cos(a)*22-2,cy+Math.sin(a)*22-2,4,4)};
    marca((COMBATE.carga1-COMBATE.inicioCarga)/(COMBATE.carga2-COMBATE.inicioCarga));
  }
  const fo=p.folego??100;
  if(folegoLigado()&&fo<99.5){
    const a0=Math.PI*.25,a1=Math.PI*.75;
    g.lineWidth=4;g.strokeStyle='rgba(20,14,40,.6)';g.beginPath();g.arc(cx,cy,34,a0,a1);g.stroke();
    g.strokeStyle=fo<25?'#e5586e':'#5fd0c0';g.beginPath();g.arc(cx,cy,34,a1-(a1-a0)*fo/100,a1);g.stroke();
  }
  const sq=seqDe(p);
  if(sq&&p.seqT!=null&&tempo-p.seqT<.9&&!carregando){ // em que passo da sequência você está
    const n_=sq.passos.length,feito=((p.seqI||0)-1)%n_+1;
    for(let i=0;i<n_;i++){const x=cx+(i-(n_-1)/2)*9,y=cy+24;g.fillStyle=i<feito?(i===n_-1?'#ffd166':'#f4ecdc'):'rgba(244,236,220,.25)';g.fillRect(x-2.5,y-2.5,5,5)}
  }
  if(p.defende){
    g.lineWidth=3;g.strokeStyle=tempo-(p.defIni??-9)<=COMBATE.janelaAparar?'#ffd166':'rgba(201,209,220,.8)';
    g.beginPath();g.moveTo(cx-14,cy-26);g.lineTo(cx,cy-31);g.lineTo(cx+14,cy-26);g.lineTo(cx+12,cy-14);g.lineTo(cx,cy-8);g.lineTo(cx-12,cy-14);g.closePath();g.stroke();
  }
  g.restore();
}
// barra de postura logo abaixo da barra de vida do monstro
function desenharPostura(e,s,w){
  if(!(e.pf>0)&&!(e.camb>0||e.cb))return;
  const f=e.camb>0||e.cb?1:e.pf;
  g.fillStyle='rgba(20,14,40,.7)';g.fillRect(s.x-w/2,s.y+6,w,3);
  g.fillStyle=e.camb>0||e.cb?'#fff6d8':'#ffd166';g.fillRect(s.x-w/2,s.y+6,w*f,3);
}

// ================= etapa 2: sequência de golpes por arma de perto =================
// cada passo: m = multiplicador de dano, rec = multiplicador da recarga, forma = arco | reverso | linha | vertical | anel | chute
// ang = meio ângulo do arco, alc = alcance extra, larg = meia largura da linha, emp = empurrão, post = postura extra, recup = trava curta
const SEQUENCIAS={
  espada:{nome:'Espada',passos:[
    {nome:'Corte',m:1,rec:1,forma:'arco',ang:1.25},
    {nome:'Corte reverso',m:1.05,rec:1,forma:'reverso',ang:1.35},
    {nome:'Estocada',m:1.5,rec:1.35,forma:'linha',alc:44,larg:20,post:1.5,emp:34}]},
  martelo:{nome:'Martelo',passos:[
    {nome:'Pancada',m:1,rec:1,forma:'arco',ang:1.1},
    {nome:'Pancada de volta',m:1.1,rec:1.05,forma:'reverso',ang:1.1},
    {nome:'Golpe no chão',m:1.75,rec:1.4,forma:'anel',post:2,emp:40,recup:.15}]},
  machado:{nome:'Machado',passos:[
    {nome:'Talho largo',m:1,rec:1,forma:'arco',ang:1.5},
    {nome:'Talho de volta',m:1.05,rec:1,forma:'reverso',ang:1.5},
    {nome:'Descida',m:2,rec:1.5,forma:'vertical',ang:.6,alc:10,post:1.8,recup:.2}]},
  adagas:{nome:'Adagas',passos:[
    {nome:'Corte',m:.9,rec:1,forma:'arco',ang:1},
    {nome:'Corte',m:.9,rec:1,forma:'reverso',ang:1},
    {nome:'Corte',m:1,rec:1,forma:'arco',ang:1},
    {nome:'Corte',m:1,rec:1,forma:'reverso',ang:1},
    {nome:'Estocada dupla',m:1.5,rec:1.3,forma:'linha',alc:24,larg:16,post:1.2,duplo:true}]},
  faixas:{nome:'Punhos',passos:[
    {nome:'Jab',m:.9,rec:1,forma:'arco',ang:.9},
    {nome:'Jab',m:.9,rec:1,forma:'reverso',ang:.9},
    {nome:'Cruzado',m:1.1,rec:1.1,forma:'arco',ang:1.1},
    {nome:'Chute',m:1.5,rec:1.3,forma:'chute',ang:1.4,alc:12,emp:44,post:1.4}]},
  runica:{nome:'Lâmina rúnica',passos:[
    {nome:'Corte',m:1,rec:1,forma:'arco',ang:1.2},
    {nome:'Corte reverso',m:1,rec:1,forma:'reverso',ang:1.2},
    {nome:'Runa',m:.8,rec:1.3,forma:'linha',alc:20,larg:22,runa:true}]}
};
const SEQ_DA_CLASSE={espadachim:'espada',paladino:'martelo',berserker:'machado',assassino:'adagas',monge:'faixas',arcano:'runica'};
const seqDe=(h=p)=>SEQUENCIAS[SEQ_DA_CLASSE[h.classe||'espadachim']]||null;
let runas=[];

// acerta tudo que cabe na forma do golpe; devolve quantos acertou
function areaDoGolpe(passo,alc,cb){
  const cx=Math.cos(p.dir),cy=Math.sin(p.dir);let n_=0;
  for(const e of [...inimigos]){
    const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);let dentro=false;
    if(passo.forma==='anel')dentro=d<alc+e.r;
    else if(passo.forma==='linha'){const t=dx*cx+dy*cy,lat=Math.abs(-dx*cy+dy*cx);dentro=t>-e.r&&t<alc+e.r&&lat<passo.larg+e.r}
    else{if(d<=alc+e.r){let g_=Math.atan2(dy,dx)-p.dir;g_=Math.atan2(Math.sin(g_),Math.cos(g_));dentro=Math.abs(g_)<passo.ang||d<e.r+p.r+6}}
    if(dentro){cb(e);n_++}
  }
  return n_;
}
function empurrar(e,k){
  if(e.boss||e.obj||e.hp<=0||!k)return;
  const an=Math.atan2(e.y-p.y,e.x-p.x);
  for(let i=k;i>0;i-=6){const nx=e.x+Math.cos(an)*i,ny=e.y+Math.sin(an)*i;if(!corrida.exp||EXP.livre(nx,ny,e.r)){e.x=nx;e.y=ny;break}}
}
function rastroDoGolpe(passo,alc,cor){
  const cx=Math.cos(p.dir),cy=Math.sin(p.dir);
  if(passo.forma==='anel'){for(let i=0;i<28;i++){const a=i/28*TAU;parts.push({x:p.x+Math.cos(a)*alc*.5,y:p.y+Math.sin(a)*alc*.5,vx:Math.cos(a)*alc*1.6,vy:Math.sin(a)*alc*1.6,v:.3,cor:'#c9b79a'})}return}
  if(passo.forma==='linha'){for(let i=4;i<16;i++){const t=i/16*alc;parts.push({x:p.x+cx*t,y:p.y+cy*t,vx:cx*60,vy:cy*60,v:.2,cor})}return}
  const ang=passo.ang||1.2,lado=passo.forma==='reverso'?-1:1;
  for(let i=0;i<12;i++){const a=p.dir+lado*(-ang+i/11*ang*2);parts.push({x:p.x+Math.cos(a)*alc*.8,y:p.y+Math.sin(a)*alc*.8,vx:-Math.sin(a)*lado*90,vy:Math.cos(a)*lado*90,v:.18,cor})}
}
// golpe básico das armas de perto; devolve true quando tratou o golpe
function golpeSequencia(){
  const s=seqDe();if(!s||p.forma==='urso')return false;
  if(p.cdCorte>0)return true;
  const base=ataqueBase(),seq=s.passos;
  if(tempo-(p.seqT??-9)>.9)p.seqI=0;
  const i=(p.seqI||0)%seq.length,passo=seq[i],ultimo=i===seq.length-1;
  p.seqI=i+1;p.seqT=tempo;p.sf=passo.forma;p.sn=i;
  const recBase=p.novo?ataqueDe().rec:.32;
  p.cdCorte=recBase*passo.rec*(1-(p.ritmo||0));p.corte=.16;p.ultima='corte';
  if(p.novo)p.golpeN=(p.golpeN||0)+1;
  const mult=passo.m*(ultimo&&p.combo?1.15:1),alc=(passo.forma==='anel'?base.alc*.95:base.alc)+(passo.alc||0);
  const cor=p.el==='fogo'?'#ff8a3d':p.el==='geada'?'#8fd3ff':p.el==='luz'?'#ffd166':'#f4ecdc';
  if(passo.post)golpeForte=passo.post>=1.5;
  const acertou=areaDoGolpe(passo,alc,e=>{
    ferir(e,base.dano*mult,'corte');
    if(passo.duplo&&e.hp>0)ferir(e,base.dano*mult*.3,'corte');
    if(passo.post&&e.hp>0&&!e.obj)ganharPostura(e,base.dano*mult*(passo.post-1),'corte');
    empurrar(e,passo.emp);
  });
  golpeForte=false;
  if(passo.runa){const q={x:p.x+Math.cos(p.dir)*Math.min(alc,70),y:p.y+Math.sin(p.dir)*Math.min(alc,70),t:.5,r:58,dano:base.dano*.9,dono:p};runas.push(q);parts.push({x:q.x,y:q.y,vx:0,vy:0,v:.5,cor:'#8fb8ff'})}
  if(passo.recup)p.recup=Math.max(p.recup||0,passo.recup);
  rastroDoGolpe(passo,alc,cor);
  if(passo.forma==='anel'||passo.forma==='vertical'){tremor=Math.max(tremor,.1);bip(90,.12,'sawtooth',.05)}
  else bip(ultimo?300:380+i*30,.045,'triangle');
  if(typeof rachaPerto==='function')rachaPerto(p,alc+10);
  if(p.novo&&M('onda')&&Math.random()<M('onda'))golpear({d:1.2,r:105,cor:NOVAS[p.novo].cor},Math.PI);
  return true;
}
function atualizarRunas(dt){
  for(const q of runas){
    q.t-=dt;if(q.t>0)continue;q.fora=true;usar(q.dono);
    explosoes.push({x:q.x,y:q.y,r:q.r,v:.3,max:.3,cor:'#8fb8ff'});bip(520,.12,'triangle',.05);
    for(const e of [...inimigos])if(Math.hypot(e.x-q.x,e.y-q.y)<q.r+e.r)ferir(e,q.dano,'arte');
  }
  runas=runas.filter(q=>!q.fora);principal();
}

// ================= etapa 3: golpes pesados, abertura e investida =================
// a cada quantos golpes o monstro solta um pesado (0 = nunca); elite solta mais
const PESADO_A_CADA={couraca:3,badalo:2,gosma:3,escudeiro:2,fole:3,toupeira:3,roseira:3,saltador:4,sanguessuga:4,arauto:0,brasa:0,vespa:0,cristal:0,livro:0,ventania:0,fenda:0,bombardeiro:0};
function prepararGolpe(e){
  e.golpes=(e.golpes||0)+1;
  let n_=PESADO_A_CADA[e.tipo]??0;if(e.elite&&n_)n_=Math.max(2,n_-1);
  e.pesado=n_>0&&e.golpes%n_===0;
  e.golpe=e.golpe0=e.pesado?COMBATE.preparoPesado:.4;
}
// a investida da couraça fere ao encostar; aparada, ela cambaleia; bloqueada, ela para
function investidaAcerta(e){
  for(const h of vivosH()){
    usar(h);if(dist(p,e)>p.r+e.r+4)continue;
    e.bateu=true;atacante=e;golpePesado=true;
    const def=p.defende;machucar(e.dano*COMBATE.multPesado,'investida');
    golpePesado=false;atacante=null;
    if(def||e.camb>0){e.carga=0;if(!(e.camb>0)){e.abertura=COMBATE.abertura;texto(e.x,e.y-e.r-20,'ABERTO','#8fb8ff')}}
    break;
  }
  principal();
}
// cor do aviso de cada monstro: vermelho (comum), laranja (pesado), branco (hora de aparar), azul escuro (aberto para punir)
function corAviso(e,t){
  if(e.golpe>0){
    if(e.golpe<=COMBATE.janelaAparar)return Math.floor(t*30)%2?0xf0e6c8:0xb8ae90;
    return e.pesado?(Math.floor(t*7)%2?0xd8620e:0x9a3c06):(Math.floor(t*14)%2?0xc01020:0x801018);
  }
  if(e.carga>0)return Math.floor(t*20)%2?0xd8620e:0x9a3c06;
  if(e.abertura>0||e.ab)return 0x1c2f66;
  return null;
}
