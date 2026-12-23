"use strict";
// Dificuldade e multiplayer online (até 3). O anfitrião calcula a partida; os convidados enviam comandos.

// ---------- dificuldade ----------
const DIF={
  normal:{nome:'Normal (a anterior)',hp:1,dano:1,boss:1,teto:.3,pocao:.45},
  dificil:{nome:'Difícil',hp:1.6,dano:1.55,boss:1.3,teto:.42,pocao:.34},
  brutal:{nome:'Brutal',hp:2,dano:1.75,boss:1.55,teto:.5,pocao:.32}
};
if(!DIF[arsenal.dif])arsenal.dif='dificil';
const dif=()=>DIF[corrida.dif]||DIF[arsenal.dif];
const jogadores=()=>coop.papel==='anfitriao'?Math.max(1,coop.herois.length):1;
const fatorVida=()=>dif().hp*(1+.7*(jogadores()-1));
const fatorBoss=()=>dif().boss*(1+.8*(jogadores()-1));
const fatorDano=()=>dif().dano*(1+.06*(jogadores()-1));
const maisMonstros=n=>Math.round(n*(1+.4*(jogadores()-1)));

// ---------- heróis em campo ----------
const coop={papel:null,sala:null,herois:[],sair:[],ultimo:0,vitorias:[],recibo:{},saques:[],nSaque:0};
const emGrupo=()=>coop.papel==='anfitriao'&&coop.herois.length>0;
const todos=()=>emGrupo()?coop.herois:[p];
const vivosH=()=>todos().filter(h=>h&&h.hp>0);
// o motor foi feito para um herói: antes de calcular algo de alguém, ele vira o "p"
function usar(h){p=h;if(h.rastro)rastro=h.rastro;if(emGrupo())mira=h.mira||null}
function principal(){if(emGrupo())usar(coop.herois[0])}
function maisPertoDe(q){
  const v=vivosH();if(v.length<2)return v[0]||p;
  return v.reduce((m,h)=>dist(h,q)<dist(m,q)?h:m);
}
function alvoBoss(b,dt){
  if(!emGrupo())return p;
  b.trocaAlvo=(b.trocaAlvo||0)-dt;
  if(!b.heroi||b.heroi.hp<=0||b.trocaAlvo<=0||!coop.herois.includes(b.heroi)){const v=vivosH();b.heroi=v[Math.floor(Math.random()*v.length)]||p;b.trocaAlvo=5}
  return b.heroi;
}
// quem está mais perto de algo com que dá para interagir
function quemInterage(pontos){
  let m=vivosH()[0]||p,md=1e9;
  for(const h of vivosH())for(const q of pontos){const d=dist(h,q);if(d<md){md=d;m=h}}
  return m;
}
function posicionar(){
  if(!emGrupo())return;
  coop.herois.forEach((h,i)=>{
    h.x=W/2+(i?(i===1?-60:60):0);h.y=H-90;h.inv=1;h.lento=0;h.rastro=[];h.rev=0;
    if(h.hp<=0){h.hp=Math.round(h.max*.5);texto(h.x,h.y-30,'DE VOLTA','#5fd0c0')}
    if(h.servos)h.servos.forEach((q,k)=>{q.x=h.x+(k-1)*30;q.y=H-55});
  });
}
function caiu(){ // em grupo, quem cai pode ser levantado; a subida só acaba se todos caírem
  if(!emGrupo())return false;
  texto(p.x,p.y-30,'CAIU!','#e5586e');p.rev=0;
  return coop.herois.some(h=>h.hp>0);
}
function reanimar(dt){
  if(!emGrupo())return;
  for(const h of coop.herois){
    if(h.hp>0)continue;
    const ajuda=coop.herois.some(o=>o!==h&&o.hp>0&&dist(o,h)<50);
    h.rev=ajuda?(h.rev||0)+dt:0;
    if(h.rev>=2.5){h.hp=Math.round(h.max*.4);h.inv=2;h.rev=0;texto(h.x,h.y-30,'LEVANTOU!','#5fd0c0');bip(660,.3,'triangle')}
  }
}
function darXp(e){
  const lista=todos();
  for(const h of lista){
    usar(h);h.xp+=e.xp*(h.mXp||1);
    while(h.xp>=h.nivel*40){h.xp-=h.nivel*40;h.nivel++;h.max+=8;if(h.hp>0)h.hp=Math.min(h.max,h.hp+30);h.dano+=2;texto(h.x,h.y-30,'NÍVEL '+h.nivel,'#f2a65a');if(arvoreNaPartida(h))texto(h.x,h.y-50,'+1 PONTO DE HABILIDADE (T)','#ffd166');bip(660,.25,'triangle')}
    if(h.remoto)h.xpClasse=(h.xpClasse||0)+(e.xp||0);else ganharXpClasse(e.xp*(h.mXp||1));
    if(temClasse())aoDerrotar();
  }
}

// ---------- rede ----------
const MAX_J=3;
const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d;
const enviar=obj=>Rede.presence(obj);
const pares=()=>Rede.peers();
const meuPar=()=>pares().find(q=>q.sameTab);

// o que um herói precisa para ser recriado no computador do anfitrião
const CAMPOS={max:[40,900],dano:[5,200],vel:[120,400],arteCd:[1,8],alcance:[40,160],roubo:[0,20],reducao:[0,.4],ritmo:[0,.5],esqMult:[.4,1],pocoes:[0,6],veneno:[0,3],semLento:[0,1],combo:[0,1]};
// só os ids do que está vestido, para os outros jogadores verem a sua roupa
const pecasVisiveis=()=>{const o={};for(const k of ESPACOS_CORPO){const id=arsenal.equip[k];if(ITENS[id])o[k]=id}return o};
function meuHeroi(){
  const guardada=fichaPartida;novaFichaPartida(arsenal.classe);let h;
  try{h=vestirClasse(prepararMasmorra(novoHeroi()))}finally{fichaPartida=guardada}
  const st={};for(const k in CAMPOS)st[k]=h[k]||0;
  return{arv:h.arv||null,barra:h.slots||null,sup:h.sup||null,perm:{dano:h.perm.dano,vida:h.perm.vida},cls:h.classe||'espadachim',nv:h.classe?arsenal.classes[h.classe].nivel:1,st,el:h.el||null,eqv:pecasVisiveis(),rc:arsenal.raca,hab:h.hab?{id:h.hab.id,cd:h.hab.cd}:null};
}
function criarRemoto(par,d){
  const cls=CLASSES[d.cls]?d.cls:'espadachim',h=vestirClasse(novoHeroi(),cls);
  for(const k in CAMPOS){const [a,b]=CAMPOS[k];h[k]=num(d.st?.[k],a,b,h[k]||0)}
  h.el=['fogo','geada','luz'].includes(d.el)?d.el:null;
  h.eqv={};if(d.eqv&&typeof d.eqv==='object')for(const k of ESPACOS_CORPO)if(ITENS[d.eqv[k]])h.eqv[k]=d.eqv[k];
  h.raca=RACAS[d.rc]?d.rc:'humano';
  if(h.classe){ // a árvore do convidado vem dele; só aceita nós que existem na classe
    const arv={[PRIMEIRA[cls]]:1};for(const [id,v] of Object.entries(d.arv||{}))if(NOS[id]?.cls===cls)arv[id]=num(v,0,NOS[id].max,0);
    const vel=h.vel;vestirArvore(h,cls,arv,Array.isArray(d.barra)?d.barra:[],d.sup);h.vel=vel; // a velocidade recebida já conta a árvore
  }
  if(d.hab&&['reflexo','badalada','devorar','voltar'].includes(d.hab.id))h.hab={id:d.hab.id,cd:num(d.hab.cd,5,60,20)};
  Object.assign(h,{hp:h.max,cdHab:0,lento:0,reflete:0,contra:{},perm:{dano:num(d.perm?.dano,0,15),vida:num(d.perm?.vida,0,60),f:0},remoto:par,nvClasse:num(d.nv,1,30,1),xpClasse:0,rastro:[],cont:null,entrada:{}});
  return h;
}
const ACOES=['corte','arte','hab2','esquiva','pocao','hab','hab3','supr','carregado'];
function lerConvidados(){ // anfitrião: comandos de cada convidado
  for(const h of coop.herois.slice(1)){
    const par=pares().find(q=>q.peer===h.remoto),d=par?.presence?.c;
    if(!par){texto(h.x,h.y-30,'saiu da partida','#a89fc4');coop.herois.splice(coop.herois.indexOf(h),1);continue}
    if(!d)continue;
    h.entrada={mx:num(d.mx,-1,1),my:num(d.my,-1,1)};
    mudarDefesa(h,!!d.df);h.acao=!!d.aa;h.cargaNv=clamp(d.cn|0,1,3);
    h.mira=Array.isArray(d.m)?{x:num(d.m[0],0,MW),y:num(d.m[1],0,MH)}:null;
    if(corrida.exp&&typeof d.x==='number'&&typeof d.y==='number'&&!(h.esq>0)&&h.hp>0&&Math.hypot(d.x-h.x,d.y-h.y)<260){h.x=num(d.x,0,MW);h.y=num(d.y,0,MH);if(!h.mira&&typeof d.dr==='number')h.dir=d.dr}
    if(Array.isArray(d.cp)){h.compra=h.compra||[d.cp[0]|0,d.cp[1]|0];const np=Math.max(0,(d.cp[0]|0)-h.compra[0]),na=Math.max(0,(d.cp[1]|0)-h.compra[1]);if(np+na<=5){h.pocoes+=np;h.dano+=na*4}h.compra=[d.cp[0]|0,d.cp[1]|0]}
    if(Array.isArray(d.ar)){h.arFeito=Math.min(h.arFeito||0,d.ar.length);for(let i=h.arFeito;i<d.ar.length;i++)if(typeof d.ar[i]==='string')aprenderPartida(h,d.ar[i]);h.arFeito=d.ar.length}
    if(Array.isArray(d.br)&&d.br[2]!==h.brVisto){h.brVisto=d.br[2];if(typeof d.br[0]==='string')trocarTeclaPartida(h,d.br[0],d.br[1]|0)}
    const a=Array.isArray(d.a)?d.a:[];
    if(!h.cont){h.cont=ACOES.map((_,i)=>a[i]|0);continue}
    ACOES.forEach((n,i)=>{
      if((a[i]|0)===h.cont[i])return;h.cont[i]=a[i]|0;
      if(rodando()&&h.hp>0){usar(h);acoes[n]()}
    });
  }
  principal();
}

// ---------- fotografia da partida ----------
const R=Math.round;
function fotoHeroi(h){
  const o={eqv:h.remoto?h.eqv||{}:pecasVisiveis(),raca:h.remoto?h.raca:arsenal.raca,v:R((h.vel||200)*(h.lento>0?.55:1)*COMBATE.velMarcha*(h.defende?COMBATE.velDefesa:1)),e:h.esq>0?1:0,x:R(h.x),y:R(h.y),dir:+(h.dir||0).toFixed(2),hp:Math.ceil(h.hp),max:R(h.max),nivel:h.nivel,xp:R(h.xp),pocoes:h.pocoes,corte:h.corte>0?.1:0,inv:h.inv>0?1:0,classe:h.classe,alcance:R(h.alcance),r:14,
    slots:h.slots||null,sup:h.sup||null,arv:h.arvRun?h.arv:null,arvRun:h.arvRun?1:0,cdS3:+(h.cdS3||0).toFixed(1),cdSup:+(h.cdSup||0).toFixed(1),escudo:R(h.escudo||0),espectro:h.espectro>0?1:0,
    cdArte:+(h.cdArte||0).toFixed(1),cdEsp:+(h.cdEsp||0).toFixed(1),cdHab:R(h.cdHab||0),calor:R(h.calor||0),superq:h.superq>0?1:0,foco:R(h.foco||0),almas:R(h.almas||0),temHab:h.hab?1:0,nvc:h.remoto?h.nvClasse:h.classe?arsenal.classes[h.classe].nivel:1,
    s:(h.servos||[]).map(q=>[R(q.x),R(q.y),q.r,R(q.hp),R(q.max),q.evoluiu?1:0,q.tipo==='arqueiro'?1:q.tipo==='rei'?2:0]),id:h.remoto||'h',xc:h.xpClasse||0,rev:+(h.rev||0).toFixed(1),folego:R(h.folego??100),tec:h.tec||null,garv:h.garv||null,garvLivre:h.garvLivre||null,arte:h.arte||null,sf:h.corte>0?h.sf:0,sn:h.sn|0,defende:h.defende?1:0,defIni:h.defende&&tempo-(h.defIni??-9)<=COMBATE.janelaAparar?tempo:-9};
  return o;
}
function fotoInimigo(e){
  const o={t:e.tipo,x:R(e.x),y:R(e.y),r:R(e.r),hp:R(e.hp),max:R(e.max)};
  if(e.flash>0)o.f=1;if(e.voando>0&&!e.boss)o.vo=1;if(e.tipo==='escudeiro'&&e.ang!==undefined)o.an=+e.ang.toFixed(2);if(e.nasce>0)o.n=+e.nasce.toFixed(1);if(e.elite)o.e=1;if(e.obj){o.o=1;if(e.aceso)o.a=1;if(e.inquebravel)o.i=1;if(e.choca)o.c=+e.choca.toFixed(1);if(e.nucleo)o.nu=1}
  if(e.mirando){o.m=+e.ang.toFixed(2)}
  if(e.golpe>0)o.g=e.golpe<=COMBATE.janelaAparar?3:e.pesado?2:1;if(e.abertura>0)o.ab=1;if(e.carga>0)o.cr=1;if(e.pf>0)o.po=+e.pf.toFixed(2);if(e.camb>0)o.cb=1;if(e.tiroT>0)o.ta=1;
  if(!e.boss&&e.sono)o.do=1; // dormindo: o convidado vê o z z z
  if(e.boss){o.b=e.id;o.fa=e.fase;o.te=R(e.tempo);o.li=R(e.limite);if(e.canal)o.ca=e.canal.nome;if(e.fila?.length)o.fi=1;if(e.atord>0)o.at=1;if(e.voando>0)o.vo=1;if(e.dorme>0)o.do=1;if(e.eco)o.ec=1}
  return o;
}
const fotoZona=z=>[z.k,R(z.x),R(z.y),R(z.r),+z.a.toFixed(2),z.ab,R(z.w),R(z.len),+z.av.toFixed(2),+z.av0.toFixed(2),z.dano?1:0,z.cor||0,z.seguras?z.seguras.map(s=>[R(s.x),R(s.y),R(s.r)]):0];
function foto(){
  principal();
  const c=corrida,s=c.sala;
  const f={q:++coop.ultimo,es:semPausa&&estado==='pausa'?'jogo':estado,an:andar,av:+Math.max(0,aviso).toFixed(1),
    co:{masmorra:!!c.masmorra,asc:c.asc||0,passo:c.passo||0,salasFeitas:!!c.salasFeitas,n:c.mapa?.mapa.length||0,escuro:!!c.mapa?.escuro,racha:c.racha?[c.racha.x,c.racha.y,c.racha.aberta?1:0]:0,
      sala:s?{tipo:s.tipo,t:R(s.t),feita:!!s.feita,bau:s.bau?[R(s.bau.x),R(s.bau.y)]:0,ponto:s.ponto?s.ponto.tipo:0,portas:s.portas?s.portas.map(q=>[q.tipo,R(q.x),R(q.y)]):0}:0},
    po:portal?1:0,pt:portas.map(q=>[q.id,R(q.x),R(q.y)]),
    hs:coop.herois.map(fotoHeroi),in:(c.exp?inimigos.slice().sort((a,b)=>Math.min(...coop.herois.map(h=>dist(h,a)))-Math.min(...coop.herois.map(h=>dist(h,b)))):inimigos).slice(0,22).map(fotoInimigo),
    ti:tiros.slice(-40).map(t=>[R(t.x),R(t.y),t.r,t.meu?1:0,t.cor||0]),zo:zonas.slice(-14).map(fotoZona),pg:perigos.map(q=>[q.k,R(q.x),R(q.y),q.r,+((q.t||0)%3.6).toFixed(2),+(q.pavio||0).toFixed(2)]),cp:campos.slice(-14).map(c=>[c.k,R(c.x),R(c.y),R(c.r),+c.av.toFixed(2),c.cor]),
    ma:magias.slice(-18).map(m=>[m.k,R(m.x),R(m.y),R(m.r),R(m.vx||0),R(m.vy||0),m.t?+m.t.toFixed(2):0]),
    ex:explosoes.slice(-6).map(q=>[R(q.feixe?q.feixe.x:q.x),R(q.feixe?q.feixe.y:q.y),R(q.r||0),+q.v.toFixed(2),q.max,q.cor||0,q.feixe?q.dono:0]),
    tx:textos.slice(-6).map(t=>[R(t.x),R(t.y),String(t.s).slice(0,40),t.cor]),
    vb:coop.vitorias.slice(-4),sq:coop.saques.slice(-6),op:coop.opcoes||0,xg:c.expedicao?1:0,xp:c.exp?fotoMapa(c.exp):0};
  // limite de segurança por mensagem: corta o que é só enfeite primeiro
  for(const k of ['tx','ex','ti','ma','zo','in']){
    while(JSON.stringify(f).length>14000&&f[k].length>(k==='in'?6:0))f[k].shift();
  }
  return f;
}
const BRILHO=q=>q.brilho&&performance.now()-q.brilho<500;
function fotoMapa(m){
  const bits=q=>String.fromCharCode(48+(q.fora?1:0)+(q.oculto?2:0)+(q.aceso?4:0)+(q.puxada?8:0)+(q.preso?16:0)+(BRILHO(q)?32:0)+(q.abriu?64:0));
  return{gv:m.gv||1,s:m.semente??corrida.semente,it:m.itens.map(bits).join(''),ix:m.itens.slice(m.nBase).map(q=>[q.k,R(q.x),R(q.y),q.tipo||0]),
    po:m.portas.map(q=>q.aberta?1:0).join(''),ch:[m.chaves.ferro,m.chaves.guardiao],pr:m.pronto?1:0,ef:m.enigma.feito?1:0,bs:m.baus||corrida.baus||0,
    sa:m.salas.map(s=>s.ativada?1:0).join('')};
}
let mapaConv=null;
function aplicarMapa(x){
  if(!x){mapaConv=null;return null}
  if(!mapaConv||mapaConv.semente!==x.s||mapaConv.nivel!==andar||(mapaConv.gv||1)!==(x.gv||1))mapaConv=EXP.mapaDoGrupo(x.s,andar,x.gv||1);
  const m=mapaConv,TS=m.ts;
  // peças que apareceram depois (baú e escada do guardião)
  if(Array.isArray(x.ix)){m.itens.length=Math.min(m.itens.length,m.nBase+x.ix.length);for(let i=m.itens.length-m.nBase;i<x.ix.length;i++){const [k,px,py,tipo]=x.ix[i];m.itens.push({k:String(k),x:px,y:py,...(tipo?{tipo}:{})})}}
  String(x.it||'').split('').forEach((c,i)=>{const q=m.itens[i];if(!q)return;const b=c.charCodeAt(0)-48;
    q.fora=!!(b&1);q.oculto=!!(b&2);q.aceso=!!(b&4);q.puxada=!!(b&8);q.preso=!!(b&16);
    if(b&32){if(!BRILHO(q))q.brilho=performance.now()}if(b&64){q.abriu=q.abriu||performance.now()}});
  String(x.po||'').split('').forEach((c,i)=>{const q=m.portas[i];if(!q||q.aberta||c!=='1')return;
    q.aberta=true;for(const [a,b] of [...q.blocos,...(q.chave==='rachada'?q.cavarDepois:[])])m.t[b*m.nx+a]=1;m.versao=Math.random();
    if(q.chave==='rachada')for(const it of m.itens)if(it.oculto&&Math.hypot(it.x-q.x,it.y-q.y)<TS*4)it.oculto=false});
  String(x.sa||'').split('').forEach((c,i)=>{if(m.salas[i])m.salas[i].ativada=c==='1'});
  m.chaves.ferro=x.ch?.[0]|0;m.chaves.guardiao=x.ch?.[1]|0;m.pronto=!!x.pr;m.enigma.feito=!!x.ef;m.baus=x.bs|0;
  return m;
}
function transmitir(){
  if(coop.papel!=='anfitriao')return;
  enviar({h:{v:1,j:coop.herois.slice(1).map(h=>h.remoto),on:coop.herois.length?1:0},f:coop.herois.length?foto():null,c:null});
}

// ---------- convidado: redesenha a partida a partir da fotografia ----------
let local=null,saquesVistos=null;
// convidado: o próprio herói anda na hora, sem esperar a resposta do anfitrião
function preverConvidado(dt){
  if(!p||estado!=='jogo'||!corrida.exp||p.hp<=0){local=null;return}
  if(!local)local={x:p.x,y:p.y};
  const [mx,my]=direcaoDe({}),m=Math.hypot(mx,my);
  local.ox=local.x;local.oy=local.y;local.x+=mx*(p.v||200)*dt;local.y+=my*(p.v||200)*dt;EXP.passo(local,14);
  p.x=local.x;p.y=local.y;
  if(mira)p.dir=Math.atan2(mira.y-p.y,mira.x-p.x);
  else if(m>.15){p.dir=Math.atan2(my,mx);let alvo=null,md=(p.alcance||60)+45;for(const e of inimigos){const d=dist(p,e)-(e.r||14);if(d<md){md=d;alvo=e}}if(alvo)p.dir=Math.atan2(alvo.y-p.y,alvo.x-p.x)}
  meu.dr=p.dir;
  for(const q of corrida.exp.itens)if(q.k==='mercador'){const d=dist(p,q);if(d<(p.r||14)+34&&!q.aberto){q.aberto=true;EXP.lojaExp(q);return}if(d>120)q.aberto=false}
}
// convidado: cada baú aberto pelo grupo vira um sorteio próprio, para a classe dele
function receberSaques(lista){
  if(saquesVistos===null){saquesVistos=lista.length?lista[lista.length-1][0]:0;return}
  for(const [n,tipo] of lista)if(n>saquesVistos&&EXP.BAUS[tipo]){saquesVistos=n;EXP.avisoPremio(tipo,EXP.premioDoBau(tipo))}
}
let meu={mx:0,my:0,m:null,a:ACOES.map(()=>0),ch:null,cp:[0,0]},fotoQ=0,xpRecebido=0,vitoriasVistas=null,telaConv='';
const meuId=()=>meuPar()?.peer;
function aplicarFoto(f){
  if(!f||f.q===fotoQ)return;fotoQ=f.q;
  andar=clamp(f.an|0,1,10);aviso=num(f.av,0,9);modo='torre';
  const c=f.co||{},s=c.sala;
  corrida={feitos:[],masmorra:!!c.masmorra,asc:c.asc|0,passo:c.passo|0,salasFeitas:!!c.salasFeitas,mapa:{mapa:Array(clamp(c.n|0,0,8)),escuro:c.escuro,secreta:-1},
    racha:c.racha?{x:c.racha[0],y:c.racha[1],aberta:!!c.racha[2]}:null,
    sala:s?{tipo:s.tipo,t:s.t,feita:s.feita,bau:s.bau?{x:s.bau[0],y:s.bau[1]}:null,ponto:s.ponto&&SALAS[s.ponto]?{tipo:s.ponto,x:W/2,y:H/2}:null,portas:s.portas?s.portas.map(([tipo,x,y])=>({tipo,x,y})):null}:null};
  corrida.expedicao=!!f.xg;corrida.grupo=true;corrida.exp=aplicarMapa(f.xp);if(f.xp)corrida.semente=f.xp.s; // o cenário 3D usa a semente
  if(corrida.exp){MW=corrida.exp.nx*corrida.exp.ts;MH=corrida.exp.ny*corrida.exp.ts}else{MW=W;MH=H}
  portal=f.po?{x:W/2,y:110,r:28}:null;portas=(f.pt||[]).filter(q=>BOSSES[q[0]]).map(([id,x,y])=>({id,x,y,r:26}));
  coop.herois=(f.hs||[]).slice(0,MAX_J).map(o=>({...o,hab:o.temHab?{}:null,servos:(o.s||[]).map(([x,y,r,hp,max,ev,tp])=>({x,y,r,hp,max,evoluiu:!!ev,tipo:['guerreiro','arqueiro','rei'][tp]||'guerreiro'})),
    slots:[0,1,2].map(i=>HAB[o.slots?.[i]]?o.slots[i]:null),sup:HAB[o.sup]?o.sup:null,classe:CLASSES[o.classe]&&o.classe!=='espadachim'?o.classe:undefined}));
  p=coop.herois.find(h=>h.id===meuId())||coop.herois[0];
  if(!p)return;
  if(corrida.exp){
    if(local&&!p.e&&Math.hypot(p.x-local.x,p.y-local.y)<220){p.x=local.x;p.y=local.y;if(meu.dr!==undefined)p.dir=meu.dr}else local=null;
    EXP.revelarConvidado();
  }
  receberSaques(f.sq||[]);
  inimigos=(f.in||[]).map(o=>{
    const e={tipo:o.t,x:o.x,y:o.y,r:o.r,hp:o.hp,max:o.max,flash:o.f?1:0,nasce:o.n||0,elite:!!o.e,obj:!!o.o,aceso:!!o.a,inquebravel:!!o.i,choca:o.c,nucleo:!!o.nu,mirando:o.m!==undefined,ang:o.m,carga:0};if(o.vo)e.voando=1;if(o.do){e.dorme=1;e.sono=true}if(o.an!==undefined)e.ang=o.an;if(o.g){e.pesado=o.g===2;e.golpe0=e.pesado?.65:.4;e.golpe=o.g===3?.1:e.pesado?.3:.2}if(o.ab)e.ab=1;if(o.cr)e.carga=1;if(o.po)e.pf=o.po;if(o.cb)e.cb=1;if(o.ta)e.ta=1;
    if(o.b&&BOSSES[o.b])Object.assign(e,{boss:true,id:o.b,def:BOSSES[o.b],fase:clamp(o.fa|0,0,BOSSES[o.b].fases.length-1),tempo:o.te,limite:o.li,canal:o.ca?{nome:String(o.ca)}:null,fila:o.fi?[1]:[],atord:o.at?1:0,voando:o.vo?1:0,dorme:o.do?1:0,eco:!!o.ec});
    return e;
  }).filter(e=>e.boss||e.obj||MONSTROS[e.tipo]||['brasa','vespa','couraca'].includes(e.tipo));
  tiros=(f.ti||[]).map(([x,y,r,meu_,cor])=>({x,y,r,meu:!!meu_,cor:cor||undefined}));
  zonas=(f.zo||[]).map(([k,x,y,r,a,ab,w,len,av,av0,dano,cor,seg])=>({k,x,y,r,a,ab,w,len,av,av0,dano,cor:cor||undefined,seguras:seg?seg.map(([x,y,r])=>({x,y,r})):undefined}));
  magias=(f.ma||[]).map(([k,x,y,r,vx,vy,t])=>({k,x,y,r,vx,vy,t}));
  explosoes=(f.ex||[]).map(([x,y,r,v,max,cor,dono])=>dono?{feixe:{x,y},dono:coop.herois.find(h=>h.id===dono),v,max}:{x,y,r,v,max,cor:cor||undefined});
  perigos=(f.pg||[]).map(([k,x,y,r,t,pavio])=>({k,x,y,r,t,pavio}));
  campos=(f.cp||[]).map(([k,x,y,r,av,cor])=>({k,x,y,r,av,cor}));
  textos=(f.tx||[]).map(([x,y,s,cor])=>({x,y,s:String(s),cor,v:1}));
  // experiência e prêmios vão para o salvamento de quem está jogando
  if(p.classe&&p.xc>xpRecebido){ganharXpClasse(p.xc-xpRecebido)}xpRecebido=p.xc||0;
  const vb=f.vb||[];
  if(vitoriasVistas===null)vitoriasVistas=vb.length?vb[vb.length-1][0]:0;
  for(const [n,id] of vb)if(n>vitoriasVistas&&BOSSES[id]){vitoriasVistas=n;const r=premiar(BOSSES[id],{eco:false,feitos:[],ouroExtra:0});textos.push({x:W/2,y:H/2,s:`Você ganhou: ${r.drops[0].it.nome} e ${r.ouro} ouro`,cor:'#ffd166',v:4});coop.recibo={s:`Você ganhou ${r.drops[0].it.nome} e ${r.ouro} ouro`,ate:Date.now()+4000}}
  telaDoConvidado(f);
}
function telaDoConvidado(f){
  const op=f.es==='escolha'&&f.op?f.op:null;
  const chave=f.es+(op?op.n+':'+(meu.ch?.n===op.n):'');
  if(chave===telaConv)return;telaConv=chave;
  if(f.es==='jogo'){estado='jogo';tela.hidden=true;ajustarControles();document.activeElement?.blur();return}
  estado='convidado';
  if(op&&meu.ch?.n!==op.n){
    const lista=(op.de[meuId()]||[]).filter(i=>MELHORIAS[i]);
    mostrar(`<h2>Andar ${andar} conquistado</h2><p>Escolha a sua melhoria.</p><div class="cartas">${lista.map(i=>{const [n,d]=melhoriaTexto(i,MELHORIAS[i]);return `<button data-i="${i}">${n}<small>${d}</small></button>`}).join('')}</div>`);
    clicar('[data-i]',d=>{meu.ch={n:op.n,i:+d.i};telaConv='';mandarComandos();mostrar('<h2>Escolha feita</h2><p>Esperando os outros jogadores.</p>')});
    return;
  }
  const msg={escolha:['Escolha feita','Esperando os outros jogadores.'],evento:['O anfitrião está decidindo','Um evento, forja ou mercador.'],premio:['Boss derrotado','O anfitrião está vendo a recompensa. A sua já está no seu Arsenal.'],fim:['Fim da partida','Espere o anfitrião começar outra ou saia.'],pausa:['Pausado','O anfitrião pausou a partida.']}[f.es]||['Aguarde','O anfitrião está no menu.'];
  mostrar(`<h2>${msg[0]}</h2><p>${msg[1]}</p>${coop.recibo.ate>Date.now()?`<p>${coop.recibo.s}</p>`:''}<button id="sc">Sair da partida</button>`);
  $('sc').onclick=()=>{sairSala();menu()};
}
function mandarComandos(){
  if(coop.papel!=='convidado')return;
  const [mx,my]=direcaoDe({}); // já vem girado pela câmera
  enviar({h:null,f:null,j:coop.sala,d:coop.heroi,c:{mx:+mx.toFixed(2),my:+my.toFixed(2),m:mira?[R(mira.x),R(mira.y)]:null,a:meu.a,df:meu.df?1:0,aa:meu.aa?1:0,cn:meu.cn|0,ch:meu.ch,cp:meu.cp,ar:meu.ar||[],br:meu.br||null,...(local?{x:R(local.x),y:R(local.y),dr:+(p?.dir||0).toFixed(2)}:{})}});
}
function acaoConvidado(n){const i=ACOES.indexOf(n);if(i<0)return;meu.a[i]++;mandarComandos()}

// chamado a cada quadro
let relogioRede=0;
function rede(dt){
  if(!coop.papel)return;
  relogioRede+=dt;const hora=relogioRede>=.05;if(hora)relogioRede=0;
  if(coop.papel==='anfitriao'){
    if(coop.herois.length){lerConvidados();if(estado==='escolha')conferirEscolhas()}
    if(hora)transmitir();
  }else{
    const host=pares().find(q=>q.peer===coop.sala);
    if(!host?.presence?.h){if(coop.visto||!host&&(coop.semHost=(coop.semHost||0)+dt)>3){coop.semHost=0;sairSala();mostrarAviso('O anfitrião saiu','A partida terminou.')}return}
    coop.visto=true;
    if(host.presence.h.on&&host.presence.f){if(host.presence.h.j.includes(meuId()))aplicarFoto(host.presence.f);else if(telaConv!=='fora'){telaConv='fora';estado='convidado';mostrar('<h2>Partida em andamento</h2><p>Ela começou sem você ou já tem 3 jogadores.</p><button id="sc">Sair</button>');$('sc').onclick=()=>{sairSala();menu()}}}
    else if(telaConv!=='sala'){telaConv='sala';estado='menu';telaEspera()}
    preverConvidado(dt);
    if(hora)mandarComandos();
  }
}

// ---------- escolhas entre andares ----------
let rodada=0;
const sortearMelhorias=()=>MELHORIAS.map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,3);
function abrirEscolhaGrupo(){
  const de={};coop.herois.slice(1).forEach(h=>{de[h.remoto]=sortearMelhorias();h.escolheu=false});
  coop.opcoes={n:++rodada,de};coop.minhaFeita=false;
}
function aplicarMelhoria(h,i){usar(h);MELHORIAS[i][2](h);if(i!==6)(h.melhorias=h.melhorias||[]).push(i);h.hp=h.hp<=0?Math.round(h.max*.5):Math.min(h.max,h.hp+Math.round(h.max*.25));principal()}
function conferirEscolhas(){
  for(const h of coop.herois.slice(1)){
    const ch=pares().find(q=>q.peer===h.remoto)?.presence?.c?.ch;
    if(!h.escolheu&&ch&&ch.n===coop.opcoes?.n&&coop.opcoes.de[h.remoto]?.includes(ch.i)){aplicarMelhoria(h,ch.i);h.escolheu=true;atualizarEspera()}
  }
  if(coop.minhaFeita&&coop.herois.slice(1).every(h=>h.escolheu)){coop.minhaFeita=false;coop.opcoes=0;const f=coop.depois||proximoAndar;coop.depois=null;f()}
}
function atualizarEspera(){const e=$('falta');if(e)e.textContent=`Faltam ${coop.herois.slice(1).filter(h=>!h.escolheu).length} escolher.`}

// ---------- salas e telas ----------
function sairSala(){
  if(coop.papel)Rede.fechar();
  Object.assign(coop,{papel:null,sala:null,herois:[],opcoes:0,vitorias:[],visto:false,recibo:{},saques:[],nSaque:0});local=null;saquesVistos=null;
  meu={mx:0,my:0,m:null,a:ACOES.map(()=>0),ch:null,cp:[0,0]};fotoQ=0;xpRecebido=0;vitoriasVistas=null;telaConv='';p=null;mapaConv=null;if(corrida.grupo)corrida.exp=null;
}
function mostrarAviso(t,msg){estado='menu';mostrar(`<h2>${t}</h2><p>${msg}</p><button class="principal" id="v">Menu</button>`);$('v').onclick=menu}
const nomeClasse=c=>(CLASSES[c]||CLASSES.espadachim).nome;
function telaOnline(aviso_=''){
  estado='menu';sairSala();
  if(window.claude){mostrarAviso('Online só na versão site','Dentro do claude.ai a página não pode se conectar a outros jogadores. Abra o jogo publicado como site.');return}
  mostrar(`<h2>Jogar online</h2><p>Até ${MAX_J} jogadores. Personagem: <b>${nomeClasse(arsenal.classe)}</b>.</p>${aviso_?`<p style="color:var(--rubi)">${aviso_}</p>`:''}
  <div class="linha"><button class="principal" id="criar">Criar sala</button><button id="per">Trocar personagem</button></div>
  <div class="linha"><input id="cod" maxlength="5" placeholder="CÓDIGO" aria-label="Código da sala" autocomplete="off"><button id="entrar">Entrar na sala</button></div>
  <button id="v">Voltar</button>`);
  $('v').onclick=menu;$('per').onclick=telaPersonagem;$('criar').onclick=criarSala;
  $('entrar').onclick=()=>entrarNaSala($('cod').value.trim().toUpperCase());
}
const ERROS_REDE={'peer-unavailable':'Sala não encontrada. Confira o código.','tempo':'Não foi possível conectar. A rede pode estar bloqueando.','sem-biblioteca':'Falta o arquivo peerjs.min.js no site.'};
const erroRede=e=>ERROS_REDE[e.message]||'Falha na conexão. Verifique a internet e tente de novo.';
async function criarSala(){
  mostrar('<h2>Criando sala…</h2><button id="v">Cancelar</button>');$('v').onclick=()=>{Rede.fechar();menu()};
  const tela_=$('v');let codigo;
  try{codigo=await Rede.criar()}catch(e){if(tela_.isConnected)telaOnline(erroRede(e));return}
  if(!tela_.isConnected){Rede.fechar();return}
  coop.papel='anfitriao';coop.herois=[];
  let ultimo='';
  const prontos=()=>pares().filter(q=>!q.sameTab&&q.presence?.j===meuId()&&q.presence.d).slice(0,MAX_J-1);
  const listar=()=>{
    // para assim que a partida começa ou a sala é fechada
    if(coop.papel!=='anfitriao'||coop.herois.length||$('lista')!==lista)return;
    const l=prontos(),html=[`<div class="it"><b>Você</b><small>${nomeClasse(arsenal.classe)}</small></div>`,...l.map((q,i)=>`<div class="it"><b>Jogador ${i+2}</b><small>${nomeClasse(q.presence.d.cls)}</small></div>`)].join('');
    if(html!==ultimo){ultimo=html;$('lista').innerHTML=html}
    enviar({h:{v:1,j:l.map(q=>q.peer),on:0},f:null});
    setTimeout(listar,300);
  };
  mostrar(`<h2>Código da sala: <span class="codigo">${codigo}</span></h2><p>Passe este código aos amigos. Deixe esta janela visível durante a partida.</p>
  <div class="cartas" id="lista"></div><p>Dificuldade: <b>${DIF[arsenal.dif].nome}</b>. Os inimigos ficam mais fortes a cada jogador.</p>
  <div class="linha"><button class="principal" id="comecar">Começar</button><button id="v">Fechar sala</button></div>`);
  $('v').onclick=()=>{sairSala();menu()};
  $('comecar').onclick=()=>comecarGrupo(prontos());
  const lista=$('lista');listar();
}
function comecarGrupo(lista){
  coop.vitorias=[];coop.opcoes=0;coop.saques=[];coop.nSaque=0;
  // o grupo joga a Expedição; o modo antigo da torre só volta se SO_EXPEDICAO for desligado
  if(SO_EXPEDICAO){EXP.iniciarGrupo(lista.map(q=>{const h=criarRemoto(q.peer,q.presence.d);h.arFeito=(q.presence?.c?.ar||[]).length;h.brVisto=q.presence?.c?.br?.[2];return h}));transmitir();return}
  modo='torre';p=prepararMasmorra(novoHeroi());vestirClasse(p);p.rastro=[];
  coop.herois=[p,...lista.map(q=>criarRemoto(q.peer,q.presence.d))];
  corrida={feitos:[],masmorra:true,asc:arsenal.ascEscolhida||0,semente:Math.floor(Math.random()*1e9),tempo:0,forte:0,diario:false,dif:arsenal.dif,grupo:true};
  andar=1;iniciarAndar();jogar();transmitir();
}
async function entrarNaSala(codigo){
  if(codigo.length!==5){telaOnline('O código tem 5 letras ou números.');return}
  mostrar('<h2>Conectando…</h2><button id="v">Cancelar</button>');$('v').onclick=()=>{Rede.fechar();menu()};
  const tela_=$('v');let id;
  try{id=await Rede.entrar(codigo)}catch(e){Rede.fechar();if(tela_.isConnected)telaOnline(erroRede(e));return}
  if(!tela_.isConnected){Rede.fechar();return}
  coop.papel='convidado';coop.sala=id;coop.heroi=meuHeroi();coop.visto=false;telaConv='';
  estado='menu';telaEspera();mandarComandos();
}
function telaEspera(){
  telaConv='sala';
  mostrar(`<h2>Você entrou na sala</h2><p>Personagem: <b>${nomeClasse(coop.heroi.cls)}</b>. Esperando o anfitrião começar.</p><button id="sc">Sair da sala</button>`);
  $('sc').onclick=()=>{sairSala();menu()};
}

// ---------- desenho dos aliados ----------
function desenharAliados(eu){
  if(!coop.papel||coop.herois.length<2)return;
  coop.herois.forEach((h,i)=>{
    const local=h===eu;
    escrever(local?'você':'J'+(i+1),h.x,h.y+32,11,local?'#f4ecdc':'#a89fc4','center');
    if(h.hp<=0){g.strokeStyle='#e5586e';g.lineWidth=3;g.beginPath();g.arc(h.x,h.y,30,0,TAU);g.stroke();escrever('CAÍDO: fique perto',h.x,h.y-36,13,'#e5586e','center');if(h.rev>0){g.strokeStyle='#5fd0c0';g.beginPath();g.arc(h.x,h.y,35,-1.57,-1.57+TAU*h.rev/2.5);g.stroke()}}
    else barra(h.x-18,h.y-30,36,4,h.hp/h.max,local?'#5fd0c0':'#e5586e');
  });
}
