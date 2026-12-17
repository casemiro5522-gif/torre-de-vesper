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
  carga1:.6,carga2:1.2,carga3:1.8, // segundos segurando o ataque para cada nível
  inicioCarga:.25,      // antes disso, segurar ainda conta como clique
  multCarga:[1,2,3,4],
  custoEsquiva:22,custoCarga:20,
  cambaleia:1.5,danoCambaleando:1.5,
  velMarcha:.8,         // passo do herói (pedido: andar mais devagar); a esquiva não muda
  // etapa 3: golpes pesados
  filaMax:2,avisoTiro:.3,vidaFuria:.4,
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
  if(!p.classe||p.classe==='espadachim')return{dano:p.dano*(1+.06*gg('fio')+(tempo<(p.respAte||0)?.25*gg('resposta'):0)),alc:p.alcance+6*gg('bracolongo'),ang:1.25};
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
  if(p.protegido>0)d*=.7;
  if(gg('aco'))d*=1-.04*gg('aco');
  if(!p.defende||danoZona||p.esq>0)return d;
  if(tempo-(p.defIni??-9)<=COMBATE.janelaAparar*(gg('janela')?1.5:1)){aparar();return 0}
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
  if(tecnica('contra'))p.contraT=1.5;
  p.cdArte=Math.max(0,(p.cdArte||0)-(ehGuerreiro()?1:.5)); // aparar devolve tempo da arte (Guerreiro: 1 s)
  if(gg('resposta'))p.respAte=tempo+2;
  if(gg('bastiao')){const v=curaDe(p.max*.04);p.hp=Math.min(p.max,p.hp+v);texto(p.x,p.y-24,'+'+v,'#5fd0c0')}
  if(gg('vinganca')&&typeof onda==='function')onda(110,p.dano*1.6,'#5fd0c0');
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
    if(!(e.atord>0)){atordoar(e,3);e.abertura=0;texto(e.x,e.y-e.r-40,'POSTURA QUEBRADA','#ffd166')}
  }else{
    e.camb=COMBATE.cambaleia;e.golpe=0;e.carga=0;e.mirando=false;e.estocada=0;
    texto(e.x,e.y-e.r-24,'CAMBALEIA','#ffd166');
  }
}
const multPostura=e=>(e.camb>0?COMBATE.danoCambaleando:e.abertura>0?COMBATE.danoAberto:1)*(e.marcado>0?1.25:1);
function atualizarPosturas(dt){
  for(const e of inimigos){
    if(e.obj)continue;
    if(e.preso>0)e.preso-=dt;if(e.marcado>0)e.marcado-=dt;if(e.cego>0)e.cego-=dt;if(e.medo>0)e.medo-=dt;
    if(e.post>0){e.postT=(e.postT||0)+dt;if(e.postT>2.2)e.post=Math.max(0,e.post-postMax(e)*.18*dt)}
    e.pf=e.post>0?Math.min(1,e.post/postMax(e)):0;
  }
}

// ---------- golpe carregado ----------
function golpeCarregado(nv){
  nv=clamp(nv|0,1,tecnica('carga3')?3:2);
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
    cargaLonge(nv,a,mult);
    p.recup=.12+.06*nv;
  }
  golpeForte=false;
  tremor=Math.max(tremor,.08*nv);bip(nv>=2?180:260,.14,'sawtooth',.06);
}

// ---------- por quadro, para cada herói (p já é o herói) ----------
function combateHeroi(dt){
  if(p.recup>0)p.recup=Math.max(0,p.recup-dt);
  if(p.semGuarda>0)p.semGuarda=Math.max(0,p.semGuarda-dt);
  acaoArma(dt);efeitosUnicas(dt);
  if(p.folego==null)p.folego=100;
  p.folT=(p.folT||0)+dt;
  if(p.folT>.6&&p.folego<100)p.folego=Math.min(100,p.folego+(p.defende?15:45)*dt);
}
const fatorVelCombate=()=>COMBATE.velMarcha*(p.defende?COMBATE.velDefesa:1)*(p.recup>0?.35:1)*(p.mira?.55:1);

// ---------- entrada local (mouse e teclado) ----------
let mouseDir=false,cargaIni=0,carregando=false,nivelCarga=0,cargaVisual=0;
const querDefender=()=>estado==='jogo'&&(apertado('defesa')||mouseDir&&!(p&&acaoDe(p)));
const querAcao=()=>estado==='jogo'&&mouseDir&&!!(p&&acaoDe(p));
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
  carregando=true;nivelCarga=tecnica('carga3')&&t>=COMBATE.carga3?3:t>=COMBATE.carga2?2:t>=COMBATE.carga1?1:0;
  return true;
}
function entradaCombate(){
  const quer=querDefender();
  const qa=querAcao();
  if(coop.papel==='convidado'){if(!!meu.df!==quer||!!meu.aa!==qa){meu.df=quer;meu.aa=qa;mandarComandos()}meu.cn=nivelCarga}
  else if(p){mudarDefesa(p,quer);p.acao=qa}
  zoomMira+=((p&&(p.mira||coop.papel==='convidado'&&qa&&acaoDe(p)==='mirar')?.72:1)-zoomMira)*.25;
  const fimCarga=tecnica('carga3')?COMBATE.carga3:COMBATE.carga2;
  if(!carregando)cargaVisual=0;else cargaVisual=Math.min(1,((performance.now()-cargaIni)/1000-COMBATE.inicioCarga)/(fimCarga-COMBATE.inicioCarga));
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
    g.strokeStyle=nv>=3?'#ff8a3d':nv>=2?'#ffd166':nv>=1?'#f4ecdc':'rgba(244,236,220,.6)';g.beginPath();g.arc(cx,cy,22,ini,ini+TAU*cargaVisual);g.stroke();
    const marca=f=>{const a=ini+TAU*f;g.fillStyle='#1c1835';g.fillRect(cx+Math.cos(a)*22-2,cy+Math.sin(a)*22-2,4,4)};
    {const fim=tecnica('carga3')?COMBATE.carga3:COMBATE.carga2;marca((COMBATE.carga1-COMBATE.inicioCarga)/(fim-COMBATE.inicioCarga));if(tecnica('carga3'))marca((COMBATE.carga2-COMBATE.inicioCarga)/(fim-COMBATE.inicioCarga))}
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
  const base=ataqueBase(),seq=tecnica('quarto')?[...s.passos,PASSO_EXTRA]:s.passos;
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
    let crit_=p.critCerto>0?2:1;if(crit_>1){p.critCerto=0;texto(e.x,e.y-e.r-18,'CRÍTICO','#ffd166')}
    if(p.contraT>0){crit_*=2;p.contraT=0;texto(e.x,e.y-e.r-30,'CONTRA-ATAQUE','#ffd166')}
    ferir(e,base.dano*mult*crit_,'corte');aoGolpeBasico(e,base.dano*mult*crit_);
    if(passo.duplo&&e.hp>0)ferir(e,base.dano*mult*.3,'corte');
    if(passo.post&&e.hp>0&&!e.obj)ganharPostura(e,base.dano*mult*(passo.post-1),'corte');
    empurrar(e,passo.emp);
  });
  golpeForte=false;
  if(passo.runa){const q={x:p.x+Math.cos(p.dir)*Math.min(alc,70),y:p.y+Math.sin(p.dir)*Math.min(alc,70),t:.5,r:58,dano:base.dano*.9,dono:p};runas.push(q);parts.push({x:q.x,y:q.y,vx:0,vy:0,v:.5,cor:'#8fb8ff'})}
  if(passo.recup)p.recup=Math.max(p.recup||0,passo.recup);
  if(ultimo)movimentoFinal(passo,alc,base.dano*mult);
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
function prepararGolpe(e,h){
  if(e.cego>0||e.medo>0||h&&h.oculto>0){e.recarga=.25;return}
  // fila de ataque: no máximo dois monstros preparando golpe contra o mesmo herói
  if(h){let n_=0;for(const o of inimigos)if(o!==e&&o.golpe>0&&!o.obj&&o.hp>0&&dist(o,h)<o.r+h.r+40)n_++;if(n_>=COMBATE.filaMax){e.recarga=.25;return}}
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
  if(e.tiroT>0||e.ta)return Math.floor(t*24)%2?0xffe08a:0xb89038; // brilho amarelo: vai atirar
  if(e.abertura>0||e.ab)return 0x1c2f66;
  return null;
}

// ================= etapa 4: armas à distância e magia =================
// família da arma de longe; cada uma tem sequência, carregado e clique direito próprios
function familia(h=p){
  if(!h||corpoACorpo(h))return null;
  const c=h.classe;
  if(c==='mago')return 'fogo';
  if(c==='arqueiro')return h.besta?'besta':'arco';
  if(c==='necromante'||c==='bruxo')return 'sombra';
  if(c==='druida')return 'vivo';
  if(c==='invocador')return 'cetro';
  return null;
}
const ACAO_DIREITO={fogo:'canalizar',arco:'mirar',besta:'mirar',sombra:'ceifar',cetro:'chamar',vivo:null};
const NOME_ACAO={canalizar:'Chama contínua',mirar:'Mirar',ceifar:'Ceifar',chamar:'Chamar servos'};
const acaoDe=(h=p)=>opc('botaoDireito')==='arte'?null:ACAO_DIREITO[familia(h)]||null;
const recargaBase=()=>p.novo?ataqueDe().rec:(BASICOS[p.classe]?.recarga||.4);
function lancar_(k,a,extra={}){ // projétil reto a partir do herói, na direção da mira
  const v=extra.vel||a.vel||520,dir=p.dir+(extra.desvio||0);
  const m={dono:p,k,x:p.x+Math.cos(dir)*18,y:p.y+Math.sin(dir)*18,vx:Math.cos(dir)*v,vy:Math.sin(dir)*v,ox:p.x,oy:p.y,r:6,resta:(a.alc||340),...extra};
  delete m.vel;delete m.desvio;magias.push(m);return m;
}
// golpe básico das armas de longe; devolve true quando tratou o disparo
function tiroSequencia(){
  const f=familia();if(!f)return false;
  if(p.cdCorte>0||p.recup>0||p.defende)return true;
  const corte=ACOES_CLASSE[p.classe]?.corte||ACOES_CLASSE[p.novo]?.corte;if(!corte)return false;
  const ultimo=magias.length;
  if(f==='besta'){ // virote pesado: um disparo forte e lento
    corte();if(p.cdCorte>0){p.cdCorte=Math.max(p.cdCorte,.9*(1-(p.ritmo||0)));for(const m of magias.slice(ultimo))if(m.dono===p){m.dano*=2.8*(p.mira?1.25:1);m.r=7;m.virote=true}}
    return true;
  }
  if(f==='arco'){ // flechas rápidas; mirando, acertam mais forte
    corte();if(p.mira)for(const m of magias.slice(ultimo))if(m.dono===p)m.dano*=1.25;
    return true;
  }
  if(tempo-(p.seqT??-9)>1.1)p.seqI=0;
  const nSeq=tecnica('quarto')?2:3,i=(p.seqI||0)%nSeq,a=ataqueBase();
  if(i<nSeq-1){corte();if(p.cdCorte>0){p.seqI=i+1;p.seqT=tempo}return true}
  // terceiro disparo: cada família tem o seu
  p.seqI=0;p.seqT=tempo;p.corte=.16;p.ultima='corte';
  const n0esp=magias.length;
  if(f==='fogo'){corte();const base=magias[magias.length-1];if(base&&base.dono===p)for(const d of [-.22,.22]){const m={...base,vx:Math.cos(p.dir+d)*Math.hypot(base.vx,base.vy),vy:Math.sin(p.dir+d)*Math.hypot(base.vx,base.vy)};magias.push(m)}especialLonge(n0esp);return true}
  p.cdCorte=recargaBase()*1.2*(1-(p.ritmo||0));
  if(f==='sombra'){lancar_('salto',a,{dano:a.dano*1.3,r:8,efeito:'salta'});bip(260,.08,'sine',.05)}
  else if(f==='vivo'){lancar_('raiz',a,{dano:a.dano*1.2,r:8,efeito:'prende'});bip(330,.07,'triangle',.05)}
  else if(f==='cetro'){lancar_('marca',a,{dano:a.dano*1.1,r:8,efeito:'marca'});bip(700,.07,'triangle',.05)}
  especialLonge(n0esp);
  return true;
}
function especialLonge(n0){ // contra-ataque e movimento da arma rara no disparo especial
  const novos=magias.slice(n0).filter(m=>m.dono===p);
  if(p.contraT>0){p.contraT=0;for(const m of novos)m.dano*=2;texto(p.x,p.y-40,'CONTRA-ATAQUE','#ffd166')}
  if((p.movArma==='leque'||p.movArma==='onda')&&novos[0]){const m=novos[0],v=Math.hypot(m.vx,m.vy);for(const s of [-.3,.3]){const g_=Math.atan2(m.vy,m.vx)+s;magias.push({...m,vx:Math.cos(g_)*v,vy:Math.sin(g_)*v})}}
}
// golpe carregado das armas de longe
function cargaLonge(nv,a,mult){
  const f=familia(),alc=(a.alc||340);
  if(f==='fogo'){magias.push({dono:p,k:'bola',x:p.x,y:p.y,vx:Math.cos(p.dir)*460,vy:Math.sin(p.dir)*460,r:12+3*nv,resta:alc*1.3,dano:a.dano*mult*1.1});if(p.calor!=null&&typeof aquecer==='function')aquecer(10*nv)}
  else if(f==='arco')lancar_('perfurante',a,{vel:900,r:6+2*nv,resta:alc*1.5,dano:a.dano*mult*(p.mira?1.25:1),perfura:new Set()});
  else if(f==='besta')lancar_('explosiva',a,{vel:800,r:9,resta:alc*1.3,dano:a.dano*mult*1.6});
  else if(f==='sombra')lancar_('carga',a,{vel:640,r:8+3*nv,resta:alc*1.2,dano:a.dano*mult,efeito:'drena'});
  else if(f==='vivo')lancar_('raiz',a,{vel:560,r:9+2*nv,resta:alc*1.1,dano:a.dano*mult,efeito:'espinheiro'});
  else if(f==='cetro')lancar_('marca',a,{vel:640,r:8+2*nv,resta:alc*1.2,dano:a.dano*mult,efeito:'ordem'});
  else lancar_('carga',a,{vel:720,r:7+3*nv,resta:alc*1.25,dano:a.dano*mult});
}
// efeito especial quando o projétil acerta (chamado por classes.js, antes do dano)
function efeitoTiro(m,alvo,d){
  const ef=m.efeito||(m.virote?'virote':null);if(!ef)return;
  if(ef==='salta'){
    const outro=vivos().filter(e=>e!==alvo&&!e.voando&&Math.hypot(e.x-alvo.x,e.y-alvo.y)<170).sort((a,b)=>Math.hypot(a.x-alvo.x,a.y-alvo.y)-Math.hypot(b.x-alvo.x,b.y-alvo.y))[0];
    if(outro){for(let i=0;i<8;i++){const u=i/7;parts.push({x:alvo.x+(outro.x-alvo.x)*u,y:alvo.y+(outro.y-alvo.y)*u,vx:0,vy:0,v:.25,cor:'#b98cff'})}ferir(outro,d*.6,'corte')}
  }else if(ef==='prende'){alvo.preso=Math.max(alvo.preso||0,.7);texto(alvo.x,alvo.y-alvo.r-16,'PRESO','#8ed16a')}
  else if(ef==='marca'){alvo.marcado=Math.max(alvo.marcado||0,5);texto(alvo.x,alvo.y-alvo.r-16,'MARCADO','#5fd0c0')}
  else if(ef==='drena'){const c=Math.round(d*.2);p.hp=Math.min(p.max,p.hp+c);if(p.classe==='necromante')p.almas=Math.min(100,(p.almas||0)+8);texto(p.x,p.y-26,'+'+c,'#5fd0c0')}
  else if(ef==='espinheiro'){acertar(alvo.x,alvo.y,85,d*.5,{cor:'#8ed16a'});for(const e of vivos())if(Math.hypot(e.x-alvo.x,e.y-alvo.y)<85+e.r)e.preso=Math.max(e.preso||0,1.2)}
  else if(ef==='ordem'){for(const e of vivos())if(Math.hypot(e.x-alvo.x,e.y-alvo.y)<90+e.r)e.marcado=Math.max(e.marcado||0,8);texto(alvo.x,alvo.y-alvo.r-16,'ATAQUEM!','#5fd0c0')}
  else if(ef==='virote'&&!alvo.obj)ganharPostura(alvo,d*.8,'corte');
}
// clique direito das armas de longe (segurar ou apertar)
function acaoArma(dt){
  if(p.contraT>0)p.contraT-=dt;atualizarEco(dt);
  if(p.cdCeifa>0)p.cdCeifa-=dt;if(p.cdChamar>0)p.cdChamar-=dt;if(p.protegido>0)p.protegido-=dt;
  const ac=acaoDe(),ativo=!!(p.acao&&ac&&!(p.recup>0)&&p.hp>0&&!(p.esq>0));
  p.mira=ativo&&ac==='mirar';
  if(!ativo){p.acaoAntes=false;return}
  const borda=!p.acaoAntes;p.acaoAntes=true;const a=ataqueBase();
  if(ac==='canalizar'){
    if(p.superq>0)return;
    p.tCanal=(p.tCanal||0)-dt;if(p.tCanal>0)return;p.tCanal=.12;
    for(const e of [...inimigos]){const d=dist(p,e);if(d>140+e.r)continue;let g_=Math.atan2(e.y-p.y,e.x-p.x)-p.dir;g_=Math.atan2(Math.sin(g_),Math.cos(g_));if(Math.abs(g_)<.5)ferir(e,a.dano*.32,'arte')}
    for(let i=0;i<10;i++){const g2=p.dir+rnd(-.42,.42),v=rnd(240,440);parts.push({x:p.x+Math.cos(g2)*42,y:p.y+Math.sin(g2)*42,vx:Math.cos(g2)*v,vy:Math.sin(g2)*v,v:.34,cor:['#ffd166','#ff9a3d','#ff5a2a'][i%3],h:44+rnd(-6,4),s:rnd(3.5,6.5),cresce:1})} // chama na altura da mão, larga e crescendo
    if(p.classe==='mago'&&typeof aquecer==='function')aquecer(3.5);
    p.corte=.1;
  }else if(ac==='ceifar'&&borda&&!(p.cdCeifa>0)){
    p.cdCeifa=.7;p.corte=.16;p.ultima='corte';let n_=0;
    for(const e of [...inimigos]){const d=dist(p,e);if(d>76+e.r)continue;let g_=Math.atan2(e.y-p.y,e.x-p.x)-p.dir;g_=Math.atan2(Math.sin(g_),Math.cos(g_));if(Math.abs(g_)<1.2||d<e.r+p.r+6){ferir(e,a.dano*.9,'corte');n_++}}
    if(n_){if(p.classe==='necromante')p.almas=Math.min(100,(p.almas||0)+5*n_);else{const c=Math.round(p.max*.03*n_);p.hp=Math.min(p.max,p.hp+c);texto(p.x,p.y-26,'+'+c,'#c77dff')}}
    for(let i=0;i<12;i++){const g2=p.dir-1.2+i/11*2.4;parts.push({x:p.x+Math.cos(g2)*60,y:p.y+Math.sin(g2)*60,vx:-Math.sin(g2)*80,vy:Math.cos(g2)*80,v:.2,cor:'#b98cff'})}
    bip(200,.08,'sawtooth',.05);
  }else if(ac==='chamar'&&borda&&!(p.cdChamar>0)){
    p.cdChamar=6;p.protegido=3;
    (p.servos||[]).forEach((q,i,l)=>{const g2=i/Math.max(1,l.length)*TAU;q.x=p.x+Math.cos(g2)*40;q.y=p.y+Math.sin(g2)*40;faiscas(q.x,q.y,'#5fd0c0',6)});
    texto(p.x,p.y-34,'AO MEU LADO!','#5fd0c0');bip(620,.15,'triangle',.06);
  }
}
let zoomMira=1;

// ================= etapa 5: inimigos comuns =================
const DE_LONGE=new Set(['vespa','cristal','roseira','arauto','bombardeiro','fenda']);
// projéteis de monstro saem 0,3 s depois de um brilho amarelo; cambalear cancela o disparo
function avisarTiro(e,fn){
  if(!e||e.hp<=0||e.cego>0||e.medo>0||vivosH().every(h=>h.oculto>0))return;(e.disparos=e.disparos||[]).push(fn);
  if(!(e.tiroT>0))e.tiroT=COMBATE.avisoTiro;
}
function aoMorrerInimigo(e){
  if(e.tipo==='brasa'&&!e.obj)zona(null,{x:e.x,y:e.y,r:44,av:.6,dano:e.dano,nome:'brasa estourando',cor:'#ff6a3d'});
}
// por quadro: disparos avisados, fúria com pouca vida e cerco ao redor do herói
function atualizarInimigos(dt){
  for(const e of inimigos){
    if(e.obj||e.boss||e.hp<=0)continue;
    if(e.tiroT>0){e.tiroT-=dt;if(e.tiroT<=0){const l=e.disparos||[];e.disparos=[];if(!(e.camb>0)&&e.hp>0)for(const f of l)f()}}
    if(!e.furioso&&e.max>0&&e.hp<e.max*COMBATE.vidaFuria&&!(e.nasce>0)){e.furioso=true;e.vel*=1.2;texto(e.x,e.y-e.r-22,'ENFURECIDO','#ff6a5a')}
    if(e.furioso&&e.t>0)e.t-=dt*.35; // ataques especiais um pouco mais frequentes
  }
  // cerco: com 3 ou mais monstros de perto em volta, cada um procura um lado diferente do herói
  for(const h of vivosH()){
    const perto=inimigos.filter(e=>!e.obj&&!e.boss&&e.hp>0&&!DE_LONGE.has(e.tipo)&&!(e.nasce>0)&&!(e.camb>0)&&!(e.preso>0)&&!(e.golpe>0)&&!(e.carga>0)&&dist(e,h)<220);
    if(perto.length<3)continue;
    const ang=e=>Math.atan2(e.y-h.y,e.x-h.x),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
    let sx=0,sy=0;for(const e of perto){sx+=Math.cos(ang(e));sy+=Math.sin(ang(e))}
    const meio_=Math.atan2(sy,sx),rel=e=>wrap(ang(e)-meio_),n_=perto.length,vao=TAU/n_*.9;
    perto.sort((a,b)=>rel(a)-rel(b));
    perto.forEach((e,k)=>{
      const dif=(k-(n_-1)/2)*vao-rel(e);if(Math.abs(dif)<.05)return;
      const d=dist(e,h),v=Math.min(1,Math.abs(dif))*70*dt*Math.sign(dif),a=ang(e)+Math.PI/2;
      const nx=e.x+Math.cos(a)*v,ny=e.y+Math.sin(a)*v;
      if(!corrida.exp||EXP.livre(nx,ny,e.r)){e.x=nx;e.y=ny}
    });
  }
  principal();
}

// ================= etapa 6: habilidades que eram repetidas =================
// Mesmos nomes, lugar na árvore, recarga e custo; o que muda é o que fazem.
// Cada função recebe (q, dano, cor); devolver false deixa o motor antigo agir também (usado nos poderes temporários).
function noCone(raio,ang,cb){for(const e of [...inimigos]){const d=dist(p,e);if(d>raio+e.r)continue;let g_=Math.atan2(e.y-p.y,e.x-p.x)-p.dir;g_=Math.atan2(Math.sin(g_),Math.cos(g_));if(Math.abs(g_)<ang||d<e.r+p.r+6)cb(e,d)}}
function anelVisual(x,y,r,cor){explosoes.push({x,y,r,v:.3,max:.3,cor})}
function moverAte(al,passo_){ // anda em linha até o ponto, parando na parede; passo_ é chamado a cada pedaço
  const g_=Math.atan2(al.y-p.y,al.x-p.x);let resta=Math.hypot(al.x-p.x,al.y-p.y);
  while(resta>0){const s=Math.min(8,resta),x=p.x+Math.cos(g_)*s,y=p.y+Math.sin(g_)*s;if(corrida.exp&&!EXP.livre(x,y,p.r))break;p.x=x;p.y=y;resta-=s;if(passo_)passo_(g_)}
  return g_;
}
const UNICAS={
  // ---- ondas ----
  'Clarão Sagrado'(q,dano,cor){mirar();const r=raioNovo(q.r)*1.35;noCone(r,.9,e=>{ferir(e,dano,'arte');if(!e.boss&&!e.obj){e.cego=Math.max(e.cego||0,1.4);e.golpe=0}});
    for(let i=0;i<20;i++){const g2=p.dir+rnd(-.85,.85),v=rnd(250,420);parts.push({x:p.x,y:p.y,vx:Math.cos(g2)*v,vy:Math.sin(g2)*v,v:.35,cor:'#fff2b0'})}texto(p.x,p.y-34,'CEGOS','#ffd166')},
  'Redemoinho'(q,dano,cor){p.giro=1.6;p.giroT=0;p.giroD=dano*.45;p.giroR=raioNovo(q.r);p.giroC=cor;texto(p.x,p.y-34,'RODOPIO','#e5586e')},
  'Brado'(q,dano,cor){const r=raioNovo(q.r)*1.3;anelVisual(p.x,p.y,r,cor);tremor=Math.max(tremor,.2);
    for(const e of [...inimigos])if(!e.obj&&dist(p,e)<r+e.r){ferir(e,dano*.4,'arte');if(!e.boss&&!e.elite){e.medo=2.5;e.golpe=0}}texto(p.x,p.y-34,'FUJAM!','#e5586e')},
  'Explosão de Chi'(q,dano,cor){const f=.5+1.5*clamp((p.rec||0)/100,0,1),r=raioNovo(q.r);p.rec=0;anelVisual(p.x,p.y,r,cor);if(q.limpa)tiros=tiros.filter(t=>t.meu||dist(p,t)>r);
    for(const e of [...inimigos])if(dist(p,e)<r+e.r)ferir(e,dano*f,'arte');texto(p.x,p.y-34,`CHI ×${f.toFixed(1)}`,cor)},
  'Chute Giratório'(q,dano,cor){const r=raioNovo(q.r);anelVisual(p.x,p.y,r,cor);golpeForte=true;
    for(const e of [...inimigos])if(dist(p,e)<r+e.r){ferir(e,dano,'arte');if(e.hp>0&&!e.obj){ganharPostura(e,dano*1.2,'arte');empurrar(e,70);if(q.lento)lentear(e,durNova(q.lento))}}golpeForte=false},
  'Repulsão'(q,dano,cor){const r=raioNovo(q.r)*1.2;anelVisual(p.x,p.y,r,cor);let n_=0;
    for(const t of tiros)if(!t.meu&&dist(p,t)<r){const alvo=vivos().sort((a,b)=>dist(t,a)-dist(t,b))[0];if(alvo){Object.assign(t,{meu:true,dono:p,alvo,v:480,dano:Math.max(t.dano,dano*.6),volta:undefined,cor:'#8fb8ff'});n_++}else t.fora=true}
    for(const e of [...inimigos])if(!e.obj&&dist(p,e)<r+e.r){ferir(e,dano*.3,'arte');empurrar(e,60)}texto(p.x,p.y-34,n_?`DEVOLVIDOS ${n_}`:'REPULSÃO','#8fb8ff')},
  'Pulso de Pedra'(q,dano,cor){const g=(p.servos||[]).find(s=>s.tipo==='golem'),c=g||p,r=raioNovo(q.r);anelVisual(c.x,c.y,r,'#aab2c2');tremor=Math.max(tremor,.18);
    if(g)faiscas(g.x,g.y,'#aab2c2',18);for(const e of [...inimigos])if(Math.hypot(e.x-c.x,e.y-c.y)<r+e.r){if(q.para&&e.boss&&e.canal)atordoar(e);ferir(e,dano,'arte');if(!e.obj)e.preso=Math.max(e.preso||0,1)}},
  'Bomba de Fumaça'(q,dano,cor){const r=raioNovo(q.r);anelVisual(p.x,p.y,r,'#8a8598');if(q.limpa)tiros=tiros.filter(t=>t.meu||dist(p,t)>r);
    for(const e of [...inimigos])if(dist(p,e)<r+e.r){ferir(e,dano,'arte');if(q.lento)lentear(e,durNova(q.lento));e.golpe=0}
    p.oculto=3;for(let i=0;i<30;i++)parts.push({x:p.x+rnd(-r,r)*.6,y:p.y+rnd(-r,r)*.6,vx:rnd(-30,30),vy:rnd(-30,30),v:1.2,cor:'#8a8598'});texto(p.x,p.y-34,'SUMIU NA FUMAÇA','#c9c0e8')},
  // ---- poderes temporários: o motor antigo aplica os números; aqui entra o efeito próprio ----
  'Cem Punhos'(q){p.efCem=durNova(q.dur);return false},
  'Frenesi'(q){p.efFrenesi=durNova(q.dur);p.frenesiN=0;return false},
  'Sede de Sangue'(q){p.efSede=durNova(q.dur);return false},
  'Fúria Celeste'(q){p.efCeleste=durNova(q.dur);return false},
  'Acelerar'(q){p.efAcelerar=durNova(q.dur);return false},
  'Pacto de Poder'(q){const c=Math.round(p.hp*.15);if(p.hp-c>1){p.hp-=c;texto(p.x,p.y-26,'-'+c,'#c77dff')}return false},
  // ---- saltos ----
  'Investida com Escudo'(q,dano,cor){const al=mirado(q.alc);p.inv=Math.max(p.inv,.5);const levados=new Set();
    moverAte(al,g_=>{for(const e of inimigos)if(!e.obj&&!e.boss&&dist(p,e)<p.r+e.r+14){levados.add(e);const nx=p.x+Math.cos(g_)*(p.r+e.r+10),ny=p.y+Math.sin(g_)*(p.r+e.r+10);if(!corrida.exp||EXP.livre(nx,ny,e.r)){e.x=nx;e.y=ny}}});
    golpeForte=true;for(const e of levados){ferir(e,dano,'arte');if(e.hp>0)ganharPostura(e,dano,'arte')}golpeForte=false;faiscas(p.x,p.y,cor,16);tremor=Math.max(tremor,.2)},
  'Salto Esmagador'(q,dano,cor){const al=mirado(q.alc);p.inv=Math.max(p.inv,.45);moverAte(al);const r=raioNovo(q.r);anelVisual(p.x,p.y,r,cor);golpeForte=true;
    for(const e of [...inimigos])if(dist(p,e)<r+e.r){ferir(e,dano,'arte');if(e.hp>0&&!e.obj)ganharPostura(e,dano*.8,'arte')}golpeForte=false;tremor=Math.max(tremor,.25)},
  'Dragão Ascendente'(q,dano,cor){const r=raioNovo(q.r);mirar();
    noCone(r,1.1,e=>{if(q.para&&e.boss&&e.canal)atordoar(e);ferir(e,dano,'arte');if(e.hp>0&&!e.boss&&!e.obj){e.camb=Math.max(e.camb||0,1);e.golpe=0}});
    for(let i=0;i<18;i++)parts.push({x:p.x+Math.cos(p.dir)*30+rnd(-10,10),y:p.y+Math.sin(p.dir)*30+rnd(-10,10),vx:rnd(-20,20),vy:rnd(-20,20),v:.5,cor});texto(p.x,p.y-34,'DRAGÃO!','#f2a65a')},
  'Passo do Vento'(q,dano,cor){const al=mirado(q.alc);p.inv=Math.max(p.inv,.4);const cortados=new Set();
    moverAte(al,()=>{for(const e of inimigos)if(!e.obj&&dist(p,e)<p.r+e.r+10&&!cortados.has(e)){cortados.add(e);ferir(e,dano,'arte')}parts.push({x:p.x,y:p.y,vx:0,vy:0,v:.3,cor:'#d8f0e8'})})},
  'Salto Arcano'(q,dano,cor){const ox=p.x,oy=p.y,al=mirado(q.alc);p.inv=Math.max(p.inv,.3);moverAte(al);faiscas(ox,oy,cor,12);faiscas(p.x,p.y,cor,12);
    runas.push({x:ox,y:oy,t:.6,r:raioNovo(q.r)*1.2,dano:dano*1.2,dono:p});texto(ox,oy-20,'RUNA','#8fb8ff')},
  'Investida Bruta'(q,dano,cor){const al=mirado(q.alc);p.inv=Math.max(p.inv,.45);const batidos=new Set();
    moverAte(al,()=>{for(const e of inimigos)if(!e.obj&&dist(p,e)<p.r+e.r+12&&!batidos.has(e)){batidos.add(e);ferir(e,dano,'arte');empurrar(e,90)}});tremor=Math.max(tremor,.2)},
  'Passo das Sombras'(q,dano,cor){const e=vivos().filter(e=>!e.obj&&dist(p,e)<q.alc+60).sort((a,b)=>dist(p,a)-dist(p,b))[0];
    faiscas(p.x,p.y,'#6b5a8a',14);
    if(e){const g_=Math.atan2(p.y-e.y,p.x-e.x)+Math.PI,nx=e.x+Math.cos(g_)*(e.r+p.r+8),ny=e.y+Math.sin(g_)*(e.r+p.r+8);if(!corrida.exp||EXP.livre(nx,ny,p.r)){p.x=nx;p.y=ny}p.dir=Math.atan2(e.y-p.y,e.x-p.x);ferir(e,dano,'arte')}
    else moverAte(mirado(q.alc));
    p.critCerto=2.5;p.inv=Math.max(p.inv,.3);faiscas(p.x,p.y,'#6b5a8a',14);texto(p.x,p.y-34,'PRÓXIMO GOLPE CRÍTICO','#b9a4ff')}
};
const DESC_UNICAS={
  'Clarão Sagrado':'Cone de luz à frente: causa dano e cega os monstros por 1,4 s (não atacam).',
  'Redemoinho':'Rodopia por 1,6 s acertando tudo ao redor várias vezes, andando livremente.',
  'Brado':'Grito que causa pouco dano e faz os monstros comuns fugirem por 2,5 s.',
  'Explosão de Chi':'Gasta todo o Chi: quanto mais Chi, mais forte a explosão (até 2×).',
  'Chute Giratório':'Chute em volta que empurra longe e enche bastante a postura.',
  'Repulsão':'Devolve os projéteis inimigos próximos contra eles e empurra quem está perto.',
  'Pulso de Pedra':'O guardião de pedra esmaga o chão onde está (ou você, sem guardião) e prende quem estiver em volta por 1 s.',
  'Bomba de Fumaça':'Fumaça que deixa lento e some com você por 3 s: os monstros não conseguem te atacar.',
  'Cem Punhos':'Por um tempo, cada golpe básico acerta duas vezes.',
  'Frenesi':'Por um tempo, cada golpe básico deixa o próximo mais rápido (até +40%).',
  'Sede de Sangue':'Por um tempo, os golpes básicos curam 15% do dano causado.',
  'Fúria Celeste':'Por um tempo, cada golpe básico chama um raio de luz sobre o alvo.',
  'Acelerar':'Por um tempo, as habilidades recarregam no dobro da velocidade.',
  'Pacto de Poder':'Custa 15% da vida atual em troca de muito dano por um tempo.',
  'Investida com Escudo':'Avança empurrando os monstros à frente; no fim, todos levam dano e perdem postura.',
  'Salto Esmagador':'Salta até o ponto e esmaga o chão: dano em área e muita postura.',
  'Dragão Ascendente':'Gancho à frente: os monstros atingidos cambaleiam por 1 s.',
  'Passo do Vento':'Corrida rápida que corta tudo pelo caminho.',
  'Salto Arcano':'Teleporta até o ponto e deixa uma runa onde estava, que explode logo depois.',
  'Investida Bruta':'Investida do urso que atropela e empurra longe quem estiver no caminho.',
  'Passo das Sombras':'Aparece atrás do monstro mais próximo e o fere; o próximo golpe é crítico garantido.'
};
// troca a descrição na árvore (o motor gera o texto antigo a partir dos números)
for(const no of Object.values(typeof NOS!=='undefined'?NOS:{}))if(DESC_UNICAS[no.nome]&&NOVAS[no.cls]){
  no.desc=DESC_UNICAS[no.nome];
  for(const l of Object.values(ARVORES[no.cls]))for(const it of l)if(it[0]===no.id)it[4]=no.desc;
}
// efeitos por quadro dessas habilidades (p é o herói)
function efeitosUnicas(dt){
  for(const k of ['efCem','efFrenesi','efSede','efCeleste','efAcelerar','oculto','critCerto'])if(p[k]>0)p[k]-=dt;
  if(!(p.efFrenesi>0)&&p.frenesiN){p.ritmo=(p.ritmo||0)-p.frenesiN*.04;p.frenesiN=0}
  if(p.efAcelerar>0)for(const k of ['cdArte','cdEsp','cdS3','cdSup'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
  if(p.giro>0){p.giro-=dt;p.giroT-=dt;if(p.giroT<=0){p.giroT=.25;anelVisual(p.x,p.y,p.giroR,p.giroC);for(const e of [...inimigos])if(dist(p,e)<p.giroR+e.r)ferir(e,p.giroD,'arte')}}
}
// cada acerto do golpe básico de perto passa por aqui
function aoGolpeBasico(e,d){
  if(e.obj)return;
  if(p.efCem>0&&e.hp>0)ferir(e,d*.5,'corte');
  if(p.efFrenesi>0&&(p.frenesiN||0)<10){p.frenesiN=(p.frenesiN||0)+1;p.ritmo=(p.ritmo||0)+.04}
  if(p.efSede>0){const c=Math.max(1,Math.round(d*.15));p.hp=Math.min(p.max,p.hp+c)}
  if(p.efCeleste>0){explosoes.push({x:e.x,y:e.y,r:40,v:.25,max:.25,cor:'#ffe9a8'});for(const o of [...inimigos])if(Math.hypot(o.x-e.x,o.y-e.y)<40+o.r)ferir(o,d*.5,'arte')}
}

// ================= etapa 7: chefes =================
// 1) contato não fere (só golpes avisados); 2) ataques grandes terminam numa abertura para punir;
// 3) cada chefe de andar ganha uma combinação assinatura; 4) postura quebrada derruba por 3 s;
// 5) a troca de fase deixa um perigo novo na arena; 6) ataques repetidos da Rainha viram variantes próprias.
const ABERTURA_CHEFE={investida:1.2,triplice:1.4,badalada:1.6,martelada:1,sopro:1.6,mergulho:1.8,succao:1.6,nevasca:1.6,sentenca:1.2,bote:1.2,falsobau:1.2,foice:1,sacrificio:1.8,
  teiabote:0,tresbadaladas:2,costas:1.6,retornoforja:1.6,banquete:1.6,cerco:1.6,cruz:2,danca:1.4};
function usarAtaqueChefe(b,nome){
  const d=ATK[nome](b),ab=ABERTURA_CHEFE[nome]||0;
  if(ab)depois(b,Math.max(.3,d-.2),()=>abrirChefe(b,ab));
  return d+ab;
}
function abrirChefe(b,t,txt='OFEGANTE'){
  if(b.hp<=0||b.atord>0)return;b.abertura=t;b.corrida=null;
  texto(b.x,b.y-b.r-28,txt,'#8fb8ff');bip(330,.15,'triangle',.05);
}
// assinaturas
Object.assign(ATK,{
  // Rainha das Aranhas: teia que prende e bote sobre quem ficou preso; errou, fica presa na própria teia
  teiabote(b){const x=p.x,y=p.y;zona(null,{x,y,r:70,av:.5,dur:2.2,dano:0,lento:true,cor:'#eee'});
    depois(b,.6,()=>zona(b,{x,y,r:80,av:.8,dano:24,nome:'bote na teia'}));
    depois(b,1.4,()=>{b.x=x;b.y=y;const longe=vivosH().every(h=>Math.hypot(h.x-x,h.y-y)>85);if(longe)abrirChefe(b,2.2,'PRESA NA TEIA')});return 2.2},
  // Sineiro: três badaladas crescentes; depois da terceira o sino trava
  tresbadaladas(b){[120,175,235].forEach((r,i)=>depois(b,i*.9,()=>zona(b,{x:b.x,y:b.y,r,av:.7,dano:16+i*4,nome:['primeira','segunda','terceira'][i]+' badalada'})));return 3},
  // Cavaleiro: tríplice cada vez mais rápida e aparição pelas costas
  costas(b){[0,1,2].forEach(i=>depois(b,i*.75,()=>investir(b,.55-i*.08,620+i*60,.34,15)));
    depois(b,2.5,()=>{const g_=ang(p,b)+Math.PI,q=dentro(p.x+Math.cos(g_)*90,p.y+Math.sin(g_)*90);zona(b,{x:q.x,y:q.y,r:48,av:.6,dano:0,cor:'#888'});
      depois(b,.6,()=>{b.x=q.x;b.y=q.y;zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:.8,r:150,av:.55,dano:22,nome:'golpe pelas costas'})})});return 3.8},
  // Ferreira: martelada que estilhaça; os estilhaços voltam para a bigorna
  retornoforja(b){zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:.65,r:230,av:.85,dano:24,nome:'martelada'});
    depois(b,.9,()=>{for(let i=0;i<10;i++)tiro(b,i/10*TAU,230,{dano:12,volta:.9,pausa:.4,nome:'estilhaço que volta',cor:'#8fd3ff'})});return 2.6},
  // Mímico: devora moedas espalhadas e cospe tudo de volta
  banquete(b){for(let i=0;i<5;i++){const q=dentro(b.x+rnd(-220,220),b.y+rnd(-60,200));zona(b,{x:q.x,y:q.y,r:40,av:.9+i*.1,dano:14,nome:'moeda caindo',cor:'#ffd166'})}
    depois(b,1.6,()=>{const a=ang(b,p);for(let i=-5;i<=5;i++)tiro(b,a+i*.14,240,{dano:11,nome:'moedas cuspidas',cor:'#ffd166'})});return 2.6},
  // Rei: correntes puxam para o meio de um círculo de magia
  cerco(b){const c={x:p.x,y:p.y};for(let i=0;i<6;i++){const a=i/6*TAU;zona(b,{x:c.x+Math.cos(a)*130,y:c.y+Math.sin(a)*130,r:46,av:1+i*.05,dano:17,nome:'círculo do Rei',cor:'#9b4dca'})}
    depois(b,.3,()=>zona(b,{x:c.x,y:c.y,r:60,av:1.4,dano:22,nome:'centro do círculo',cor:'#6c3f9e'}));return 2.4},
  // Rainha Vésper: lanças em cruz sobre você, depois orbes que caem no caminho
  cruz(b){const c={x:p.x,y:p.y};for(const a of [0,Math.PI/2])zona(b,{k:'linha',x:c.x-Math.cos(a)*600,y:c.y-Math.sin(a)*600,a,len:1200,w:34,av:.9,dano:20,nome:'lança em cruz',cor:'#ffd166'});
    depois(b,1.1,()=>{for(let i=0;i<4;i++){const q=dentro(p.x+rnd(-120,120),p.y+rnd(-100,100));zona(b,{x:q.x,y:q.y,r:50,av:.8+i*.15,dano:17,nome:'orbe do eclipse',cor:'#c77dff'})}});return 2.6},
  // variantes próprias da Rainha (no lugar de investida, teleporte e guardas)
  danca(b){[0,1,2].forEach(i=>depois(b,i*.5,()=>{const a=ang(b,p);b.x+=Math.cos(a)*60;b.y+=Math.sin(a)*60;const q=dentro(b.x,b.y);b.x=q.x;b.y=q.y;zona(b,{k:'cone',x:b.x,y:b.y,a,ab:.7,r:140,av:.45,dano:16,nome:'passo de dança'})}));return 2},
  eclipse(b){const q=dentro(p.x+rnd(-140,140),p.y+rnd(-120,120));zona(b,{x:q.x,y:q.y,r:70,av:.8,dano:18,nome:'eclipse',cor:'#c77dff'});depois(b,.8,()=>{b.x=q.x;b.y=q.y;for(let i=0;i<8;i++)tiro(b,i/8*TAU,200,{dano:11,nome:'luz do eclipse',cor:'#ffd166'})});return 2},
  sentinelas(b){for(let i=0;i<3;i++){const a=ang(b,p)+(i-1)*.9;zona(b,{k:'linha',x:b.x,y:b.y,a,len:520,w:26,av:1,dur:1.6,dano:15,nome:'sentinela de luz',cor:'#ffe9a8'})}return 2.2}
});
const ASSINATURA={aranha:'teiabote',sineiro:'tresbadaladas',cavaleiro:'costas',ferreira:'retornoforja',mimico:'banquete',rei:'cerco',rainha:'cruz'};
const TROCA_RAINHA={investida:'danca',teleporte:'eclipse',guardas:'sentinelas'};
for(const [id,atk] of Object.entries(ASSINATURA)){
  const d=BOSSES[id];if(!d)continue;
  d.fases.forEach((f,i)=>{if(i>=1||d.fases.length===1)f.ataques=[...f.ataques,atk]}); // a assinatura entra em todas as fases, no fim do ciclo
  if(d.fases.length>1)d.fases[0].ataques=[...d.fases[0].ataques,atk];
}
if(BOSSES.rainha)BOSSES.rainha.fases.forEach(f=>f.ataques=f.ataques.map(a=>TROCA_RAINHA[a]||a));
// perigo que fica na arena a partir da 2ª fase (fixo: não some com troca de fase nem atordoamento)
const PERIGO_FASE={
  aranha:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:60,av:.8,dur:1e9,dano:0,lento:true,cor:'#eee',fixa:true})}},
  sineiro:b=>{for(const x of [W*.25,W*.75])zona(null,{x,y:H*.55,r:48,av:1,dur:1e9,dano:8,nome:'sino rachado',cor:'#c99a55',fixa:true})},
  cavaleiro:b=>{for(let i=0;i<4;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:40,av:1,dur:1e9,dano:8,nome:'brasa da armadura',cor:'#ff8a3d',fixa:true})}},
  mimico:b=>{for(let i=0;i<4;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:38,av:1,dur:1e9,dano:8,nome:'moeda amaldiçoada',cor:'#ffd166',fixa:true})}},
  rei:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:52,av:1,dur:1e9,dano:8,nome:'selo do Rei',cor:'#9b4dca',fixa:true})}}
};
for(const [id,fn] of Object.entries(PERIGO_FASE)){
  const f=BOSSES[id]?.fases?.[1];if(!f)continue;const antes=f.entrar;
  f.entrar=b=>{if(antes)antes(b);fn(b);texto(b.x,b.y-b.r-40,'A ARENA MUDOU','#ffd166')};
}

// assinaturas dos chefes lendários e secretos (uma por chefe, no fim do ciclo de ataques)
Object.assign(ATK,{
  // Carrasco: marca quem ele julga; três lâminas descem sobre a marca, seguindo você; se errar todas, a lâmina prende no chão
  execucao(b){const alvo=p;zona(null,{x:alvo.x,y:alvo.y,r:56,av:.5,dur:1,dano:0,lento:true,cor:'#6d7280'});let acertou=false;
    [0,1,2].forEach(i=>depois(b,.6+i*.55,()=>{const a=i*1.05+rnd(-.2,.2),c={x:alvo.x,y:alvo.y};zona(b,{k:'linha',x:c.x-Math.cos(a)*320,y:c.y-Math.sin(a)*320,a,len:640,w:30,av:.5,dano:19,nome:'lâmina da sentença',cor:'#c9cfdc'});
      depois(b,.5,()=>{if(vivosH().some(h=>Math.hypot(h.x-c.x,h.y-c.y)<40))acertou=true})}));
    depois(b,2.6,()=>{if(!acertou)abrirChefe(b,2,'LÂMINA PRESA')});return 2.8},
  // Dragão: sopro largo e, enquanto você foge do fogo, meteoros caem onde você estava
  tempestade(b){const a=ang(b,p);if(typeof canalVisual==='function')canalVisual(b);zona(b,{k:'cone',x:b.x,y:b.y,a,ab:.7,r:420,av:1.1,dano:24,nome:'sopro em leque',cor:'#ff8a3d'});
    depois(b,1,()=>{for(let i=0;i<6;i++){const q=dentro(p.x+rnd(-150,150),p.y+rnd(-120,120));zona(b,{x:q.x,y:q.y,r:46,av:.7+i*.12,dano:16,nome:'meteoro',cor:'#ff6a2a'})}});
    depois(b,2.2,()=>zona(b,{x:b.x,y:b.y,r:150,av:.8,dano:18,nome:'onda de calor',cor:'#ffb347'}));return 3.2},
  // Devorador: tentáculos varrem em cruz girando e a boca morde à frente
  engolir(b){for(let i=0;i<2;i++)zona(b,{k:'linha',x:b.x,y:b.y,a:ang(b,p)+.8+i*Math.PI/2,len:620,w:40,av:1,dur:2.4,gira:.6,dano:16,nome:'tentáculo que varre',cor:'#5fbf47'});
    depois(b,1.4,()=>zona(b,{k:'cone',x:b.x,y:b.y,a:ang(b,p),ab:.55,r:330,av:.9,dano:28,nome:'mordida divina',cor:'#c8405a'}));return 3},
  // Colecionador: três cabeças cercam você e se chocam no meio
  colecao(b){const c={x:p.x,y:p.y};for(let i=0;i<3;i++){const a=i/3*TAU+rnd(0,1),q=dentro(c.x+Math.cos(a)*170,c.y+Math.sin(a)*170);zona(b,{x:q.x,y:q.y,r:34,av:.6,dano:12,nome:'cabeça colecionada',cor:'#a84a6f'});
      depois(b,.7,()=>tiro({...b,x:q.x,y:q.y},Math.atan2(c.y-q.y,c.x-q.x),260,{dano:13,nome:'cabeça arremessada',cor:'#d8d2c2'}))}
    depois(b,1.2,()=>zona(b,{x:c.x,y:c.y,r:58,av:.6,dano:20,nome:'choque das cabeças',cor:'#ff5d8f'}));return 2.4},
  // Relojoeiro: as doze horas batem em volta de você, uma por vez; à meia-noite, o centro
  meianoite(b){const c={x:p.x,y:p.y},ini=ang(c,b);for(let i=0;i<12;i++){const a=ini+i/12*TAU;zona(b,{x:c.x+Math.cos(a)*120,y:c.y+Math.sin(a)*120,r:36,av:.55+i*.12,dano:13,nome:(i+1)+' horas',cor:'#d9b45a'})}
    depois(b,.5,()=>zona(b,{x:c.x,y:c.y,r:62,av:1.6,dano:22,nome:'meia-noite',cor:'#2f8f8a'}));return 2.4},
  // Jogador Caído: as suas próprias manobras, viradas contra você: três investidas e a arte em área no fim
  ecojogador(b){[0,1,2].forEach(i=>depois(b,i*.6,()=>investir(b,.45,700,.3,14)));
    depois(b,2,()=>zona(b,{x:b.x,y:b.y,r:135,av:.6,dano:20,nome:'arte em área do caído',cor:'#5fd0c0'}));return 2.8}
});
Object.assign(ABERTURA_CHEFE,{execucao:0,tempestade:1.8,engolir:2,colecao:1.6,meianoite:2,ecojogador:1.4});
const ASSINATURA2={carrasco:'execucao',dragao:'tempestade',devorador:'engolir',colecionador:'colecao',relojoeiro:'meianoite',caido:'ecojogador'};
for(const [id,atk] of Object.entries(ASSINATURA2)){const d=BOSSES[id];if(!d?.fases)continue;d.fases.forEach(f=>{if(!f.ataques.includes(atk))f.ataques=[...f.ataques,atk]})}
Object.assign(PERIGO_FASE,{
  carrasco:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:46,av:1,dur:1e9,dano:8,nome:'poça de almas',cor:'#6d7280',fixa:true})}},
  dragao:b=>{for(let i=0;i<4;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:44,av:1,dur:1e9,dano:9,nome:'chão em brasa',cor:'#ff6a2a',fixa:true})}},
  devorador:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:50,av:1,dur:1e9,dano:8,nome:'suco divino',cor:'#5fbf47',fixa:true})}},
  colecionador:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:40,av:1,dur:1e9,dano:8,nome:'cabeça esquecida',cor:'#a84a6f',fixa:true})}},
  relojoeiro:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:60,av:.8,dur:1e9,dano:0,lento:true,cor:'#2f8f8a',fixa:true})}},
  caido:b=>{for(let i=0;i<3;i++){const q=dentro(rnd(80,W-80),rnd(110,H-60));zona(null,{x:q.x,y:q.y,r:40,av:1,dur:1e9,dano:8,nome:'cicatriz do caído',cor:'#8b8b96',fixa:true})}}
});
for(const id of Object.keys(ASSINATURA2)){const f=BOSSES[id]?.fases?.[1],fn=PERIGO_FASE[id];if(!f||!fn||f._perigo)continue;const antes=f.entrar;f._perigo=1;
  f.entrar=b=>{if(antes)antes(b);fn(b);texto(b.x,b.y-b.r-40,'A ARENA MUDOU','#ffd166')}}

// ================= etapa 8: evolução e equipamento =================
// 1) habilidades ativas ganham graus 2 e 3 (mais dano e menos recarga; no grau 3 o comportamento muda)
// 2) técnicas da arma compradas com pontos da partida (o Guerreiro também usa, pela tecla T)
// 3) combinação entre ramos: usar habilidades de ramos diferentes em seguida dá +25% de dano
// 4) armas raras trazem um movimento especial no golpe final
const GRAU_MAX_ATIVA=3;
let grauUso=1;
const TXT_GRAU3={tiro:'dispara 2 projéteis a mais',onda:'fica 25% maior e deixa lento',golpe:'fica mais largo e mais longo',area:'dura 50% mais',salto:'alcança 30% mais longe',buff:'dura 50% mais',cura:'cura 30% mais',escudo:'protege 30% mais',servo:'chama uma criatura a mais',maldicao:'atinge uma área 30% maior',armadilha:'causa 30% mais dano',base:'dispara uma cópia a mais de cada projétil'};
function grau3(k,q){
  q={...q};
  if(k==='tiro'){q.n=(q.n||1)+2;if(!q.abre||q.abre<.3)q.abre=.5}
  else if(k==='onda'){q.r=q.r*1.25;q.lento=Math.max(q.lento||0,1.5)}
  else if(k==='golpe'){q.ang=(q.ang||1)*1.3;q.r=q.r*1.15}
  else if(k==='area'){if(q.dur)q.dur*=1.5;else q.r*=1.25}
  else if(k==='salto')q.alc*=1.3;
  else if(k==='buff')q.dur*=1.5;
  else if(k==='cura'||k==='escudo')q.f*=1.3;
  else if(k==='servo')q.n=(q.n||1)+1;
  else if(k==='maldicao')q.r*=1.3;
  else if(k==='armadilha')q.d*=1.3;
  return q;
}
// graus nas ativas: sobe o máximo de 1 para 3 (saves antigos continuam válidos) e explica na árvore
for(const no of Object.values(NOS)){
  if(no.tipo!=='A')continue;
  no.max=GRAU_MAX_ATIVA;
  const k=HAB[no.id]?.novo?.k||'base';
  no.desc+=` Graus 2 e 3: +20% de dano e −10% de recarga por grau; no grau 3 ${TXT_GRAU3[k]||TXT_GRAU3.base}.`;
  for(const l of Object.values(ARVORES[no.cls]))for(const it of l)if(it[0]===no.id){it[2]=GRAU_MAX_ATIVA;it[4]=no.desc}
}
// chamado por usarHab no lugar de h.usar()
function usarComGrau(id,h){
  const g=Math.min(GRAU_MAX_ATIVA,p.arv?.[id]||1),no=NOS[id];
  let mult=1+.2*(g-1);
  if(no&&p.ramoAnt&&p.ramoAnt!==no.ramo&&tempo-(p.tRamo??-9)<4){mult*=1.25;texto(p.x,p.y-46,'COMBINAÇÃO','#ffd166')}
  if(no){p.ramoAnt=no.ramo;p.tRamo=tempo}
  const d0=p.dano,n0=magias.length;p.dano=d0*mult;grauUso=g;
  try{h.usar()}finally{p.dano=d0;grauUso=1}
  if(g>=3&&!p.novo)for(const m of magias.slice(n0))if(m.dono===p&&['bola','perfurante','flecha','raio','explosiva'].includes(m.k)&&!m.copia)
    for(const s of [-.2,.2]){const v=Math.hypot(m.vx,m.vy),a=Math.atan2(m.vy,m.vx)+s;magias.push({...m,copia:true,vx:Math.cos(a)*v,vy:Math.sin(a)*v,perfura:m.perfura?new Set():m.perfura})}
}
const fatorRecargaGrau=id=>1-.1*(Math.min(GRAU_MAX_ATIVA,p.arv?.[id]||1)-1);

// ---------- técnicas da arma ----------
const TECNICAS={
  quarto:{nome:'Golpe final extra',desc:'Perto: a sequência ganha um giro no fim. Longe: o disparo especial sai a cada 2 tiros.'},
  carga3:{nome:'Carga máxima',desc:'Segurando 1,8 s, o golpe carregado chega ao nível 3 (4× o dano).'},
  contra:{nome:'Contra-ataque',desc:'Depois de aparar, o próximo golpe em até 1,5 s causa o dobro.'}
};
const tecnica=(k,h=p)=>!!h?.tec?.[k];
function comprarTecnica(h,k){
  if(!TECNICAS[k]||tecnica(k,h)||pontosPartida(h)<1)return false;
  h.tec={...(h.tec||{}),[k]:1};return true;
}
const PASSO_EXTRA={nome:'Giro final',m:1.3,rec:1.3,forma:'anel',post:1.3,emp:30};
function telaTecnicas(){telaGuerreiro()} // o Guerreiro agora tem árvore própria; as técnicas ficam na mesma tela
// ---------- árvore do Guerreiro na partida: Lâmina, Guarda e Contra-ataque ----------
// as três Artes são a primeira habilidade de cada ramo; a Arte escolhida fora da partida vem de graça
const ARV_GUERREIRO={
  'Lâmina':[['linha','A',1,'Arte em Linha','Corte que atravessa a linha à frente: 280% do dano.'],['fio','P',3,'Fio afiado','+6% de dano dos cortes por grau.'],['bracolongo','P',3,'Braço longo','+6 de alcance dos cortes por grau.'],['terceiro','M',1,'Terceiro corte','Todo 3º corte básico é 60% mais forte.'],['mestre','E',1,'Mestre da lâmina','Arte em Linha com +40% de dano e alcance maior.']],
  'Guarda':[['guardia','A',1,'Arte Guardiã','Onda de 150% do dano que apaga tiros inimigos e reflete os próximos por 2 s.'],['aco','P',3,'Pele de aço','-4% de dano recebido por grau.'],['janela','M',1,'Aparar fácil','Janela de aparar 50% maior.'],['vigor','P',3,'Vigor','+8% de vida máxima por grau.'],['bastiao','E',1,'Bastião','Aparar recupera 4% da vida.']],
  'Contra-ataque':[['area','A',1,'Arte em Área','Onda de 240% do dano em volta que apaga tiros.'],['resposta','P',3,'Resposta','Depois de aparar, seus cortes por 2 s causam +25% por grau.'],['ritmo','P',3,'Ritmo','Cortes 6% mais rápidos por grau.'],['veloz','M',1,'Arte veloz','A Arte recarrega 20% mais rápido.'],['vinganca','E',1,'Vingança','Aparar solta uma onda de 160% do dano em volta.']]
};
const NO_G={};Object.entries(ARV_GUERREIRO).forEach(([ramo,l])=>l.forEach(([id,tipo,max,nome,desc],i)=>NO_G[id]={id,ramo,linha:i,tipo,max,nome,desc}));
const ehGuerreiro=(h=p)=>!!h&&!h.classe;
const garv=(h=p)=>h.garv||(h.garv={[h.arte||'area']:1},h.garvLivre=h.arte||'area',h.garv);
const gg=(id,h=p)=>ehGuerreiro(h)?(garv(h)[id]||0):0;
const custoG=(h,id)=>id===(h.garvLivre||'area')?0:CUSTO[NO_G[id].tipo];
const pontosGuerreiro=h=>ehGuerreiro(h)&&h.garv?Object.entries(h.garv).reduce((s,[id,g])=>s+(NO_G[id]?custoG(h,id)*g:0),0):0;
function bloqueioG(h,id){
  const no=NO_G[id];if(!no)return 'Não existe';const g=garv(h)[id]||0;
  if(g>=no.max)return 'Completo';
  if((h.nivel||1)<NIVEIS_PARTIDA[no.linha])return 'Nível '+NIVEIS_PARTIDA[no.linha]+' da partida';
  if(no.linha>0){const ant=ARV_GUERREIRO[no.ramo][no.linha-1][0];if(!garv(h)[ant])return 'Aprenda antes: '+NO_G[ant].nome}
  if(pontosPartida(h)<custoG(h,id))return 'Faltam pontos';
  return null;
}
function comprarGuerreiro(h,id){
  if(!ehGuerreiro(h)||bloqueioG(h,id))return false;
  const a=garv(h);a[id]=(a[id]||0)+1;
  if(id==='ritmo')h.ritmo=(h.ritmo||0)+.06;
  if(id==='veloz')h.arteCd=(h.arteCd||5)*.8;
  if(id==='terceiro')h.combo=1;
  if(id==='vigor'){const m0=h.max;h.max=Math.round(h.max*1.08);h.hp=Math.min(h.max,h.hp+(h.max-m0))}
  if(NO_G[id].tipo==='A')h.arte=id; // a Arte recém-aprendida já fica na tecla
  return true;
}
function escolherArteG(h,id){if(ehGuerreiro(h)&&NO_G[id]?.tipo==='A'&&garv(h)[id]){h.arte=id;return true}return false}
let noG=null;
function telaGuerreiro(){
  if(estado==='jogo')pausaDeMenu();
  const a=garv(p),livres=Math.max(0,pontosPartida(p)),TIPO={A:'Arte',P:'Passiva',M:'Melhoria',E:'Especialização'};
  if(!NO_G[noG])noG=p.arte||'area';
  const no=NO_G[noG],g_=a[no.id]||0,motivo=bloqueioG(p,no.id),custo=custoG(p,no.id),prox=(p.nivel||1)*40-(p.xp||0);
  mostrar(`<h2>Habilidades da partida</h2>
  <p>Guerreiro • nível ${p.nivel} da partida • <b style="color:#5fd0c0">${livres} ponto${livres===1?'':'s'}</b> para gastar • próximo nível em ${Math.max(0,Math.ceil(prox))} de experiência • aparar recarrega a Arte em 1 s</p>
  <div class="arvoreTela"><div class="arvoreCol">
  <div class="arvore arvore2" style="grid-template-columns:repeat(3,1fr)">${Object.entries(ARV_GUERREIRO).map(([ramo,l])=>`<div class="ramo galho"><h3>${ramo}</h3><div class="nos">${l.map(([id,tipo])=>{
    const g=a[id]||0,m=bloqueioG(p,id),est=g?'tem':m&&m!=='Faltam pontos'?'preso':'livre';
    return `<button class="no no2 ${est} t${tipo} ${id===no.id?'sel':''}" data-no="${id}" title="${NO_G[id].nome}"><span class="orbe">${typeof HUD!=='undefined'&&HUD.icone?HUD.icone(NO_G[id].nome):''}${p.arte===id?'<i class="tk">1</i>':''}</span><small>${NO_G[id].nome}</small></button>`}).join('')}</div></div>`).join('')}</div>
  <div class="tronco"><svg viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">${[67,200,333].map((x,k)=>`<path d="M${x} 0 C ${x} 40, 200 30, 200 70" class="${Object.values(ARV_GUERREIRO)[k].some(([id])=>a[id])?'aceso':''}"/>`).join('')}</svg></div>
  </div>
  <div class="detalhe"><b>${no.nome}</b> <small>${TIPO[no.tipo]} • nível ${NIVEIS_PARTIDA[no.linha]} da partida${no.max>1?` • ${g_}/${no.max}`:''}${custo?` • ${custo} ponto${custo===1?'':'s'}${no.max>1?' por grau':''}`:' • grátis'}</small><p>${no.desc}</p>
  <div class="linha">${g_<no.max?`<button class="principal" id="comprar" ${motivo?'disabled':''}>${motivo||(g_?'Subir grau':'Aprender')}</button>`:''}
  ${g_&&no.tipo==='A'?`<button id="usarArte" class="${p.arte===no.id?'principal':''}" ${p.arte===no.id?'disabled':''}>${p.arte===no.id?'Arte em uso (tecla 1)':'Usar como Arte'}</button>`:''}</div>
  ${htmlTecnicas()}
  <p class="legenda-arv"><i class="lg tA"></i>Arte <i class="lg tP"></i>Passiva <i class="lg tM"></i>Melhoria <i class="lg tE"></i>Especialização</p></div>
  </div>
  <div class="linha"><button id="v">Voltar ao jogo (T)</button></div>`);
  const manter=fn=>d=>{const t=tela.scrollTop;fn(d);telaGuerreiro();tela.scrollTop=t};
  const depois=()=>{if(typeof convidadoArvore==='function'&&convidadoArvore())setTimeout(()=>{if(estado==='pausa'&&tela.querySelector('.arvore [data-no]'))telaGuerreiro()},300)};
  clicar('[data-no]',manter(d=>noG=d.no));
  if($('comprar'))$('comprar').onclick=()=>{manter(()=>{if(pedirAprender('gv:'+no.id))bip(780,.2,'triangle',.06)})({});depois()};
  if($('usarArte'))$('usarArte').onclick=()=>{manter(()=>pedirAprender('ga:'+no.id))({});depois()};
  ligarTecnicas(telaGuerreiro);$('v').onclick=jogar;
}
function telaTecnicasAntiga(){ // Guerreiro: sem árvore de classe, gasta os pontos da partida nas técnicas
  if(estado==='jogo')pausaDeMenu();
  const livres=Math.max(0,pontosPartida(p));
  mostrar(`<h2>Técnicas da partida</h2><p>Guerreiro • nível ${p.nivel} da partida • <b style="color:#5fd0c0">${livres} ponto${livres===1?'':'s'}</b> • cada técnica custa 1 ponto</p>
  <div class="arvore tecnicasTela"><span data-no hidden></span>${htmlTecnicas()}</div><div class="linha"><button id="v">Voltar ao jogo (T)</button></div>`);
  ligarTecnicas(telaTecnicas);$('v').onclick=jogar;
}
const htmlTecnicas=()=>`<div class="tecnicas"><h4>Técnicas da arma</h4>${Object.entries(TECNICAS).map(([k,t])=>`<button data-tec="${k}" class="${tecnica(k)?'tem':''}" ${tecnica(k)||pontosPartida(p)<1?'disabled':''}><b>${t.nome}</b><small>${t.desc}${tecnica(k)?' • aprendida':' • 1 ponto'}</small></button>`).join('')}</div>`;
function ligarTecnicas(redesenhar){
  clicar('[data-tec]',d=>{if(pedirAprender('tec:'+d.tec))bip(780,.2,'triangle',.06);redesenhar();if(convidadoArvore())setTimeout(()=>{if(estado==='pausa'&&tela.querySelector('.arvore [data-no]'))redesenhar()},300)});
}

// ---------- movimentos especiais das armas raras ----------
const MOV_TXT={onda:'o golpe final solta uma onda que atravessa os inimigos',eco:'o golpe final se repete meio segundo depois',tremor:'o golpe final faz o chão tremer em volta',leque:'o disparo especial sai com dois projéteis a mais'};
{const MOV_CLASSE={espadachim:'onda',paladino:'tremor',berserker:'eco',assassino:'eco',monge:'eco',arcano:'onda',mago:'leque',arqueiro:'leque',necromante:'leque',bruxo:'leque',druida:'leque',invocador:'leque'};
  for(const [cls,m] of Object.entries(MOV_CLASSE)){const it=ITENS['arma_'+cls+'_2'];if(it&&!it.mov){it.mov=m;it.desc+=` • Movimento: ${MOV_TXT[m]}`}}
  for(const id of ['foice','presa','cabeca']){const it=ITENS[id];if(it&&!it.mov){it.mov='onda';it.desc+=` • Movimento: ${MOV_TXT.onda} (de perto) ou ${MOV_TXT.leque} (de longe)`}}}
function movimentoFinal(passo,alc,dano){ // golpe final da sequência de perto
  const m=p.movArma;if(!m)return;
  if(m==='onda'||m==='leque')lancar_('perfurante',{alc:300},{vel:620,r:12,resta:300,dano:dano*.8,perfura:new Set()});
  else if(m==='eco'){p.ecoT=.45;p.ecoDado={passo,alc,dano:dano*.5}}
  else if(m==='tremor'){acertar(p.x,p.y,95,dano*.6,{cor:'#c9b79a'});tremor=Math.max(tremor,.15)}
}
function atualizarEco(dt){
  if(!(p.ecoT>0))return;p.ecoT-=dt;if(p.ecoT>0)return;
  const e_=p.ecoDado;p.ecoDado=null;if(!e_)return;
  areaDoGolpe(e_.passo,e_.alc,e=>ferir(e,e_.dano,'corte'));rastroDoGolpe(e_.passo,e_.alc,'#b9a4ff');bip(420,.05,'triangle');
}
