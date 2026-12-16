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
  cambaleia:1.5,danoCambaleando:1.5
};
let danoZona=false,atacante=null,golpeForte=false;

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
const multPostura=e=>e.camb>0?COMBATE.danoCambaleando:1;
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
  if(p.folego==null)p.folego=100;
  p.folT=(p.folT||0)+dt;
  if(p.folT>.6&&p.folego<100)p.folego=Math.min(100,p.folego+(p.defende?15:45)*dt);
}
const fatorVelCombate=()=>(p.defende?COMBATE.velDefesa:1)*(p.recup>0?.35:1);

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
