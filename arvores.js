"use strict";
// Árvores de habilidades (documento aprovado): 4 ramos por classe, especializações e supremas.
// Cada nó é uma ficha de dados; o efeito das passivas é lido com n('id') no combate.

const NIVEIS_LINHA=[1,3,5,10,15,20,25];
const CUSTO={A:2,P:1,M:1,E:3,S:5};
// [id, tipo, graus, nome, descrição]
const ARVORES={
  mago:{
    'Destruição':[['bola','A',1,'Bola de Fogo','Projétil que explode e queima.'],['explosao','A',1,'Explosão Flamejante','Empurra quem está perto e interrompe bosses.'],['bolamaior','M',3,'Bola maior','+15% de área da Bola de Fogo por grau.'],['pilar','A',1,'Pilar de Chamas','Coluna de fogo no ponto mirado.'],['demolidor','E',1,'Demolidor','Todas as explosões ficam 30% maiores.'],['pilartriplo','M',1,'Pilar triplo','O Pilar de Chamas cria três colunas.'],['critflam','P',3,'Crítico flamejante','+7% de chance de crítico por grau.']],
    'Combustão':[['brasa','P',3,'Brasa persistente','Queimadura 30% mais forte e mais longa por grau.'],['incendiaria','M',1,'Bola incendiária','A Bola de Fogo deixa o chão em chamas.'],['reacao','P',3,'Reação em cadeia','Quem morre queimando pode passar o fogo adiante.'],['febre','P',3,'Febre','A queimadura acumula: +1 pilha por grau.'],['piromante','E',1,'Piromante','Inimigos que morrem queimando explodem.'],['inferno','A',1,'Inferno','Uma grande área fica em chamas por 6 s.'],['combfinal','P',1,'Combustão final','Queimadura tripla em quem está com pouca vida.']],
    'Magia Arcana':[['mente','P',3,'Mente clara','Recargas 7% menores por grau.'],['lanca','A',1,'Lança Arcana','Atravessa a linha, sem fogo, e interrompe.'],['passocinzas','A',1,'Passo de Cinzas','Teleporte curto que deixa cinzas em brasa.'],['escudo','A',1,'Escudo de Mana','Absorve dano por 6 s.'],['arcanista','E',1,'Arcanista','Habilidades alternam fogo e éter (éter: +25% de dano).'],['sobrecarga','P',3,'Sobrecarga','Com Calor alto, +9% de dano por grau.'],['recargainst','M',1,'Recarga instantânea','15% de chance de a habilidade não recarregar.']],
    'Cataclismo':[['calorint','P',3,'Calor interno','+5% de dano por grau.'],['explampla','M',3,'Explosão ampla','+15% de área da Explosão por grau.'],['superutil','P',1,'Superaquecer útil','Ao superaquecer, solta uma onda de fogo.'],['meteoros','A',1,'Chuva de Meteoros','Seis impactos numa área.'],['cataclista','E',1,'Cataclista','A suprema recarrega com o dano causado.'],['colossal','M',3,'Meteoro colossal','Meteoros maiores e +15% de dano por grau.'],['apocalipse','S',1,'Apocalipse','Após 2 s, a arena inteira explode.']]
  },
  arqueiro:{
    'Precisão':[['olho','P',3,'Olho treinado','+6% de chance de crítico por grau.'],['letal','M',3,'Distância letal','+10% de dano de longe por grau.'],['fraco','P',3,'Ponto fraco','+9% de dano contra bosses por grau.'],['preciso','A',1,'Disparo Preciso','Carrega 1 s: dano enorme, crítico certo, interrompe.'],['atirador','E',1,'Atirador','O dobro do bônus de distância.'],['brutal','P',3,'Crítico brutal','Críticos causam +30% por grau.'],['executor','M',1,'Disparo executor','Disparo Preciso em dobro contra feridos.']],
    'Velocidade':[['maos','P',3,'Mãos rápidas','Ataque 9% mais rápido por grau.'],['movimento','P',1,'Disparo em movimento','+15% de dano enquanto anda.'],['dupla','M',1,'Flecha dupla','A cada 3 ataques, duas flechas.'],['embalo','P',3,'Embalo','Acertos seguidos aceleram o ataque.'],['ventaniaE','E',1,'Ventania','Cada acerto adianta o próximo ataque.'],['rajada','A',1,'Rajada','Doze flechas em sequência.'],['rarefeito','M',1,'Tempo rarefeito','Suas habilidades deixam os inimigos lentos.']],
    'Sobrevivência':[['leves','P',3,'Passos leves','+6% de velocidade por grau.'],['passo','A',1,'Passo Sombrio','Esquiva longa que deixa uma sombra explosiva.'],['espinhos','A',1,'Armadilha de Espinhos','Fere quem pisar.'],['gelo','A',1,'Armadilha de Gelo','Congela quem pisar.'],['cacador','E',1,'Caçador','Até 3 armadilhas e +35% contra inimigos lentos.'],['instinto','P',1,'Instinto','Esquiva recarrega 35% mais rápido.'],['folego','P',1,'Último fôlego','Uma vez por andar, sobrevive com 1 de vida.']],
    'Mestre das Flechas':[['perfurante','A',1,'Flecha Perfurante','Atravessa todos na linha.'],['ponta','M',1,'Ponta de fogo','Suas flechas queimam.'],['chuva','A',1,'Chuva de Flechas','Área marcada recebe flechas por 2 s.'],['explosiva','A',1,'Flecha Explosiva','Explode no impacto.'],['arsenalista','E',1,'Arsenalista','Flechas alternam fogo, geada e luz.'],['leque','M',1,'Leque de 5 flechas','A cada 4 ataques, cinco flechas.'],['tempestade','S',1,'Tempestade de Flechas','Flechas em todas as direções por 4 s.']]
  },
  necromante:{
    'Exército':[['esqueleto','A',1,'Invocar Esqueleto','Guerreiro que atrai inimigos.'],['ossos','M',3,'Ossos fortes','Servos com +25% de vida por grau.'],['legiao','P',3,'Legião','+1 no limite de servos por grau.'],['arqesq','A',1,'Arqueiro Esqueleto','Servo que atira de longe.'],['general','E',1,'General','Servos evoluem duas vezes.'],['exercito','A',1,'Exército dos Mortos','Seis mortos-vivos por 12 s.'],['rei','S',1,'Rei dos Mortos','Um servo gigante por 20 s.']],
    'Magia Sombria':[['toque','P',3,'Toque frio','+8% de dano por grau.'],['drenar','A',1,'Drenar Vida','Feixe que fere, cura e interrompe.'],['maldicao','A',1,'Maldição Sombria','Alvos batem menos e sofrem mais dano.'],['praga','M',3,'Praga que se espalha','Raios envenenam os inimigos próximos.'],['amaldicoador','E',1,'Amaldiçoador','Maldições se acumulam até 3 vezes.'],['agonia','P',3,'Agonia','Amaldiçoados perdem vida com o tempo.'],['massa','M',1,'Maldição em massa','A maldição atinge a arena toda.']],
    'Sacrifício':[['colheita','P',3,'Colheita','+25% de Almas por grau.'],['pacto','A',1,'Pacto de Sangue','Troca 15% da vida por 45 Almas.'],['sangue','P',1,'Sangue por Almas','Sem Almas, paga com vida.'],['cadaverica','A',1,'Explosão Cadavérica','Detona os corpos caídos.'],['ceifador','E',1,'Ceifador','Gasta vida no lugar de Almas e causa +25%.'],['instaveis','M',1,'Cadáveres instáveis','Inimigos mortos podem explodir.'],['banquete','P',1,'Banquete','Cada morte cura 3% da vida.']],
    'Lich':[['essencia','P',3,'Essência morta','Almas voltam sozinhas mais rápido.'],['armossos','P',3,'Armadura de ossos','-6% de dano recebido por grau.'],['nova','A',1,'Nova Gélida','Onda que fere e deixa lentos.'],['espectral','A',1,'Forma Espectral','4 s intangível e veloz.'],['lich','E',1,'Lich','Na Forma Espectral, dispara raios em volta.'],['filacterio','P',1,'Filactério','Revive uma vez por subida.'],['ascensao','M',1,'Ascensão do Lich','Forma Espectral dura o dobro e causa +30%.']]
  }
};
const PRIMEIRA={mago:'bola',arqueiro:'perfurante',necromante:'esqueleto'};
const SEGUNDA={mago:'explosao',arqueiro:'passo',necromante:'drenar'};
const NOS={};
for(const [cls,ramos] of Object.entries(ARVORES))Object.entries(ramos).forEach(([ramo,l])=>l.forEach(([id,tipo,max,nome,desc],i)=>NOS[id]={id,cls,ramo,linha:i,tipo,max,nome,desc}));

const n=id=>p?.arv?.[id]||0;
const custoGrau=id=>id===PRIMEIRA[NOS[id].cls]?0:CUSTO[NOS[id].tipo];
// árvore da partida: cada expedição nova começa só com a primeira habilidade
let fichaPartida=null;
function novaFichaPartida(cls){
  fichaPartida=ARVORES[cls]&&PRIMEIRA[cls]?{cls,arv:{[PRIMEIRA[cls]]:1},barra:[PRIMEIRA[cls],null,null],sup:null,nivel:arsenal.classes[cls]?.nivel||1,resets:0}:null;
  return fichaPartida;
}
function fichaArvore(cls){
  if(fichaPartida&&fichaPartida.cls===cls)return fichaPartida;
  const f=arsenal.classes[cls];
  if(!f.arv){
    f.arv={};f.barra=[PRIMEIRA[cls],null,null];f.sup=null;f.resets=0;
    // quem já tinha a segunda habilidade continua com ela
    if(f.nivel>=NIVEL_S2){f.arv[SEGUNDA[cls]]=1;f.barra[1]=SEGUNDA[cls]}
  }
  f.arv[PRIMEIRA[cls]]=1;return f;
}
const pontosUsados=arv=>Object.entries(arv).reduce((s,[id,g])=>s+(NOS[id]?custoGrau(id)*g:0),0);
const pontosLivres=cls=>pontosClasse(arsenal.classes[cls].nivel)-pontosUsados(fichaArvore(cls).arv);
function motivoBloqueio(cls,id){
  const no=NOS[id],f=fichaArvore(cls),arv=f.arv,g=arv[id]||0;
  if(g>=no.max)return 'Completo';
  if(f.nivel<NIVEIS_LINHA[no.linha])return `Exige nível ${NIVEIS_LINHA[no.linha]} da classe`;
  if(no.linha>0&&!g){
    const ramo=ARVORES[cls][no.ramo],anterior=ramo.slice(0,no.linha).some(([q])=>arv[q]);
    const gastos=ramo.reduce((s,[q])=>s+(arv[q]||0)*custoGrau(q),0);
    if(!anterior&&gastos<5)return 'Exige um nó anterior deste ramo';
  }
  if(no.tipo==='E'&&Object.keys(arv).some(q=>NOS[q]?.tipo==='E'&&q!==id))return 'Só uma especialização';
  if(pontosLivres(cls)<custoGrau(id))return 'Faltam pontos';
  return '';
}
function comprarNo(cls,id){
  if(motivoBloqueio(cls,id))return false;
  const f=fichaArvore(cls);f.arv[id]=(f.arv[id]||0)+1;
  if(NOS[id].tipo==='A'&&!f.barra.includes(id)){const i=f.barra.indexOf(null);if(i>=0)f.barra[i]=id}
  if(NOS[id].tipo==='S')f.sup=id;
  gravar();return true;
}
const custoRedefinir=cls=>fichaArvore(cls).resets?300:0;
function redefinirArvore(cls){
  const f=fichaArvore(cls),c=custoRedefinir(cls);if(arsenal.ouro<c)return false;
  arsenal.ouro-=c;f.resets++;f.arv={[PRIMEIRA[cls]]:1};f.barra=[PRIMEIRA[cls],null,null];f.sup=null;gravar();return true;
}
function vestirArvore(h,cls,arv,barra,sup){
  h.arv={...arv};h.slots=[0,1,2].map(i=>arv[barra[i]]&&NOS[barra[i]]?.tipo==='A'?barra[i]:null);h.sup=arv[sup]&&NOS[sup]?.tipo==='S'?sup:null;
  Object.assign(h,{cdS3:0,cdSup:0,escudo:0,tEscudo:0,espectro:0,embalo:0,tEmbalo:0,n4:0,folegoUsado:false,filUsado:false,eter:false,pend:[],parado:true});
  h.vel*=1+.06*(arv.leves||0);
}
const armadura=h=>.06*(h.arv?.armossos||0);

// ---------- números de combate ----------
let campos=[],corpos=[];
function limparCampos(){campos=[];corpos=[];if(p?.pend)p.pend=[];if(p&&p.folegoUsado)p.folegoUsado=false}
const area=r=>r*(n('demolidor')?1.3:1);
const poder=()=>p.dano*(1+.05*n('calorint')+.08*n('toque')+(p.calor>=MAGO.calorForte?.09*n('sobrecarga'):0)+(n('ceifador')?.25:0)+(p.espectro>0&&n('ascensao')?.3:0))*(p.classe==='mago'?bonusCalor():1)*(p.eter?1.25:1);
function modDano(e,fonte){ // vale para qualquer dano causado por um herói com classe
  if(!p.arv||e.obj)return 1;
  let m=1;
  if(e.maldito>0)m*=1+.25*(e.pilhas||1);
  if(e.boss)m*=1+.09*n('fraco');
  if(p.novo){if(e.boss)m*=1+M('boss');if(e.hp<e.max*.35)m*=1+M('executa')}
  if(n('cacador')&&e.frio>0)m*=1.35;
  if(n('critflam')&&fonte!=='pet'&&Math.random()<.07*n('critflam')){m*=1.8;texto(e.x,e.y-e.r-18,'CRÍTICO','#ffd166')}
  return m;
}
function queimar(e,seg=3){
  if(e.obj||e.hp<=0||e.nasce>0||p.eter)return;
  e.queima=Math.max(e.queima||0,seg*(1+.3*n('brasa')));e.queimador=p;e.pilhasQ=Math.min(1+n('febre'),(e.pilhasQ||0)+1);
}
const forcaQueima=e=>(1+.3*n('brasa'))*(1+.35*((e.pilhasQ||1)-1))*(n('combfinal')&&e.hp<e.max*.3?3:1);
const lentear=(e,seg)=>{if(!e.boss&&!e.obj)e.frio=Math.max(e.frio||0,seg)};
function amaldicoar(e,seg=6){if(e.obj||e.hp<=0)return;e.maldito=seg;e.pilhas=n('amaldicoador')?Math.min(3,(e.pilhas||0)+1):1;if(e.boss&&e.canal)atordoar(e)}
function acertar(x,y,r,dano,extra){ // dano em área, imediato
  explosoes.push({x,y,r,v:.3,max:.3,...(extra?.cor?{cor:extra.cor}:{})});
  for(const e of [...inimigos])if(Math.hypot(e.x-x,e.y-y)<r+e.r){
    if(extra?.interrompe&&e.boss&&e.canal)atordoar(e);
    ferir(e,dano,'arte');
    if(extra?.queima)queimar(e,extra.queima);
    if(extra?.frio)lentear(e,extra.frio);
    if(n('rarefeito'))lentear(e,2);
  }
  rachaPerto({x,y},r+30);
}
const campo=c=>{if(campos.length<40)campos.push({dono:p,t:0,av:0,pulso:0,r:50,dur:0,dano:0,cor:'#ff8a3d',...c})};
const pontoMirado=(alc=420)=>{const a=mirar(),d=Math.hypot(a.x-p.x,a.y-p.y),f=d>alc?alc/d:1;p.dir=Math.atan2(a.y-p.y,a.x-p.x);return{x:clamp(p.x+(a.x-p.x)*f,30,MW-30),y:clamp(p.y+(a.y-p.y)*f,55,MH-30)}};
function andarAte(dist_){
  const [mx,my]=direcaoDe(p),a=Math.hypot(mx,my)>.15?Math.atan2(my,mx):p.dir;
  p.x=clamp(p.x+Math.cos(a)*dist_,30,MW-30);p.y=clamp(p.y+Math.sin(a)*dist_,55,MH-30);
}

// ---------- servos ----------
function novoServo(tipo,temp){
  const base=Math.round(p.max*NECRO.esqueleto.vida*(1+.25*n('ossos'))*(tipo==='rei'?4:tipo==='arqueiro'?.7:1));
  return{x:clamp(p.x+rnd(-55,55),30,MW-30),y:clamp(p.y+rnd(-55,55),55,MH-30),r:tipo==='rei'?24:11,hp:base,max:base,t:0,salas:0,evoluiu:false,nv:0,tipo:tipo||'guerreiro',temp:temp||0};
}
const limiteServos=()=>NECRO.esqueleto.limite+n('legiao');
const fixos=()=>p.servos.filter(q=>!q.temp).length;

// ---------- habilidades ativas ----------
// custo: Calor gerado (mago), Foco (arqueiro) ou Almas (necromante)
const HAB={
  bola:{curto:'Bola',cd:3,custo:30,usar(){
    const s=MAGO.bola,alvo=mirar(),a=Math.atan2(alvo.y-p.y,alvo.x-p.x),d=clamp(Math.hypot(alvo.x-p.x,alvo.y-p.y),60,520);p.dir=a;bip(240,.25,'sawtooth',.05);
    magias.push({dono:p,k:'bola',x:p.x,y:p.y,vx:Math.cos(a)*s.vel,vy:Math.sin(a)*s.vel,r:12,resta:mira?d:520,dano:poder()*s.dano});rachaPerto(p,150)}},
  explosao:{curto:'Explosão',cd:7,custo:35,usar(){
    const s=MAGO.explosao,r=area(s.raio*(1+.15*n('explampla')));p.inv=Math.max(p.inv,.3);tremor=.25;bip(120,.4,'sawtooth',.08);
    tiros=tiros.filter(t=>t.meu||dist(p,t)>r+10);
    explosoes.push({x:p.x,y:p.y,r,v:.35,max:.35});
    for(const e of [...inimigos])if(dist(p,e)<r+e.r){
      if(e.boss&&e.canal)atordoar(e);
      ferir(e,poder()*s.dano,'arte');
      if(!e.boss&&!e.obj&&e.hp>0){const a=Math.atan2(e.y-p.y,e.x-p.x);e.x+=Math.cos(a)*60;e.y+=Math.sin(a)*60;queimar(e)}
    }
    rachaPerto(p,160)}},
  pilar:{curto:'Pilar',cd:8,custo:30,usar(){
    const c=pontoMirado(),l=n('pilartriplo')?[[0,0],[-75,35],[75,35]]:[[0,0]];
    for(const [dx,dy] of l)campo({k:'pilar',x:c.x+dx,y:c.y+dy,r:area(50),dur:3,av:.35,dano:poder()*1.1,queima:2});bip(180,.4,'sawtooth',.07)}},
  lanca:{curto:'Lança',cd:3.5,custo:20,usar(){
    mirar();const antes=p.elClasse;p.elClasse=null;
    disparar('perfurante',{vel:640},{r:9,resta:900,dano:poder()*2.4,perfura:new Set(),arcana:true});p.elClasse=antes;bip(700,.2,'triangle',.06)}},
  passocinzas:{curto:'Passo',cd:5,custo:20,usar(){
    campo({k:'fogo',x:p.x,y:p.y,r:area(55),dur:2.5,dano:poder()*.7,queima:2});p.inv=Math.max(p.inv,.5);andarAte(170);faiscas(p.x,p.y,'#ff8a3d',16);bip(300,.2,'sine',.06)}},
  escudo:{curto:'Escudo',cd:14,custo:25,usar(){p.escudo=Math.round(p.max*.35);p.tEscudo=6;texto(p.x,p.y-30,'ESCUDO','#8fd3ff');bip(520,.3,'triangle',.06)}},
  meteoros:{curto:'Meteoros',cd:16,custo:45,usar(){
    const c=pontoMirado(),k=n('colossal');
    for(let i=0;i<6;i++)campo({k:'meteoro',x:clamp(c.x+(i?rnd(-130,130):0),30,MW-30),y:clamp(c.y+(i?rnd(-95,95):0),55,MH-30),r:area(55*(1+.1*k)),av:.6+i*.18,dano:poder()*1.7*(1+.15*k),queima:2});bip(90,.5,'sawtooth',.08)}},
  inferno:{curto:'Inferno',cd:20,custo:45,usar(){const c=pontoMirado();campo({k:'fogo',x:c.x,y:c.y,r:area(150),dur:6,av:.4,dano:poder()*.9,queima:2});bip(80,.6,'sawtooth',.08)}},
  apocalipse:{curto:'Apocalipse',cd:45,custo:60,usar(){campo({k:'apocalipse',x:corrida.exp?p.x:W/2,y:corrida.exp?p.y:H/2,r:700,av:2,dano:poder()*9,cor:'#ff6b4a'});p.inv=Math.max(p.inv,2);texto(p.x,p.y-50,'APOCALIPSE','#ff6b4a');bip(60,1.2,'sawtooth',.09)}},
  perfurante:{curto:'Perfurar',cd:2.5,custo:35,usar(){
    const s=ARQUEIRO.perfurante;mirar();p.corte=.16;bip(900,.2,'sawtooth',.05);
    disparar('perfurante',ARQUEIRO.flecha,{r:9,resta:900,dano:poder()*s.dano,perfura:new Set()});rachaPerto(p,150)}},
  passo:{curto:'Passo',cd:4,custo:30,usar(){
    const s=ARQUEIRO.passo;p.inv=Math.max(p.inv,.6);bip(200,.25,'sine',.07);
    magias.push({dono:p,k:'sombra',x:p.x,y:p.y,vx:0,vy:0,r:area(s.raio),t:.7,dano:poder()*s.dano});
    const [mx,my]=direcaoDe(p),a=Math.hypot(mx,my)>.15?Math.atan2(my,mx):p.dir+Math.PI;
    p.x=clamp(p.x+Math.cos(a)*190,30,MW-30);p.y=clamp(p.y+Math.sin(a)*190,55,MH-30)}},
  preciso:{curto:'Preciso',cd:8,custo:45,usar(){p.pend.push({k:'preciso',t:1});texto(p.x,p.y-30,'mirando…','#ffd166');bip(400,.9,'sine',.04)}},
  rajada:{curto:'Rajada',cd:9,custo:40,usar(){for(let i=0;i<12;i++)p.pend.push({k:'rajada',t:i*.08});bip(700,.3,'triangle',.06)}},
  espinhos:{curto:'Espinhos',cd:6,custo:25,usar(){armar('espinhos')}},
  gelo:{curto:'Gelo',cd:8,custo:25,usar(){armar('gelo')}},
  chuva:{curto:'Chuva',cd:9,custo:40,usar(){const c=pontoMirado();campo({k:'chuva',x:c.x,y:c.y,r:area(95),dur:2,av:.4,dano:poder()*1.5,cor:'#8ed16a'});bip(600,.4,'triangle',.06)}},
  explosiva:{curto:'Explosiva',cd:5,custo:35,usar(){mirar();p.corte=.16;disparar('explosiva',{vel:620},{r:9,resta:700,dano:poder()*2.6});bip(500,.2,'sawtooth',.06)}},
  tempestade:{curto:'Tempestade',cd:40,custo:80,usar(){for(let i=0;i<40;i++)p.pend.push({k:'tempestade',t:i*.1,a:i*.55});texto(p.x,p.y-50,'TEMPESTADE','#8ed16a');bip(300,1,'sawtooth',.08)}},
  esqueleto:{curto:'Invocar',cd:1,custo:30,pode:()=>fixos()<limiteServos()||'limite de servos',usar(){const q=novoServo('guerreiro');p.servos.push(q);faiscas(q.x,q.y,'#3ddc84',14);bip(150,.3,'square',.05);rachaPerto(p,150)}},
  arqesq:{curto:'Atirador',cd:1.5,custo:40,pode:()=>fixos()<limiteServos()||'limite de servos',usar(){const q=novoServo('arqueiro');p.servos.push(q);faiscas(q.x,q.y,'#3ddc84',14);bip(170,.3,'square',.05)}},
  drenar:{curto:'Drenar',cd:5,custo:25,pode:()=>!!maisPerto(NECRO.drenar.alcance)||'sem alvo perto',usar(){
    const s=NECRO.drenar,e=maisPerto(s.alcance);bip(520,.35,'sine',.07);
    if(e.boss&&e.canal)atordoar(e);ferir(e,poder()*s.dano,'arte');
    const c=Math.round(p.max*s.cura*(corrida.asc>=2?.65:1));p.hp=Math.min(p.max,p.hp+c);texto(p.x,p.y-24,'+'+c,'#5fd0c0');
    explosoes.push({feixe:e,dono:p,v:.35,max:.35})}},
  maldicao:{curto:'Maldição',cd:8,custo:25,usar(){
    const c=pontoMirado(),todos_=n('massa'),r=todos_?900:area(110);explosoes.push({x:c.x,y:c.y,r:todos_?260:r,v:.4,max:.4,cor:'#9b4dca'});
    for(const e of inimigos)if(Math.hypot(e.x-c.x,e.y-c.y)<r+e.r)amaldicoar(e);bip(110,.4,'square',.05)}},
  pacto:{curto:'Pacto',cd:10,custo:0,pode:()=>p.hp>p.max*.2||'pouca vida',usar(){p.hp-=Math.round(p.max*.15);p.almas=Math.min(100,p.almas+45);texto(p.x,p.y-30,'+45 Almas','#3ddc84');faiscas(p.x,p.y,'#e5586e',18);bip(200,.3,'sawtooth',.05)}},
  cadaverica:{curto:'Corpos',cd:6,custo:20,pode:()=>corpos.length+p.servos.length>0||'sem corpos',usar(){
    const l=corpos.splice(0,6);if(!l.length){const q=p.servos.shift();l.push(q)}
    for(const c of l)acertar(c.x,c.y,area(85),poder()*2.2,{cor:'#3ddc84',interrompe:true});bip(90,.4,'sawtooth',.08);tremor=.2}},
  exercito:{curto:'Exército',cd:30,custo:60,usar(){for(let i=0;i<6;i++){const q=novoServo('guerreiro',12);p.servos.push(q);faiscas(q.x,q.y,'#3ddc84',8)}bip(100,.6,'square',.07)}},
  rei:{curto:'Rei',cd:45,custo:70,usar(){const q=novoServo('rei',20);p.servos.push(q);faiscas(q.x,q.y,'#ffd166',30);tremor=.3;texto(q.x,q.y-40,'REI DOS MORTOS','#ffd166');bip(70,.8,'sawtooth',.09)}},
  nova:{curto:'Nova',cd:8,custo:30,usar(){const r=area(150);tiros=tiros.filter(t=>t.meu||dist(p,t)>r);acertar(p.x,p.y,r,poder()*1.8,{cor:'#8fd3ff',frio:3,interrompe:true});bip(400,.4,'triangle',.06)}},
  espectral:{curto:'Espectro',cd:16,custo:35,usar(){p.espectro=n('ascensao')?8:4;p.inv=Math.max(p.inv,p.espectro);texto(p.x,p.y-30,n('lich')?'FORMA DE LICH':'FORMA ESPECTRAL','#b9fbd8');bip(880,.5,'sine',.06)}}
};
function armar(k){
  const max=n('cacador')?3:1,minhas=campos.filter(c=>c.k===k||c.k==='espinhos'||c.k==='gelo').filter(c=>c.dono===p);
  if(minhas.length>=max)campos.splice(campos.indexOf(minhas[0]),1);
  campo({k,x:p.x,y:p.y,r:area(40),dur:18,av:.3,dano:poder()*(k==='espinhos'?2.4:1),cor:k==='gelo'?'#8fd3ff':'#8ed16a'});bip(240,.15,'square',.05);
}
const CD_SLOT=['cdArte','cdEsp','cdS3','cdSup'];
function usarHab(i){
  const id=i===3?p.sup:p.slots?.[i];
  if(!id){texto(p.x,p.y-30,i===3?'sem suprema (árvore)':'vazio: compre na árvore','#a89fc4');return}
  const h=HAB[id],cd=CD_SLOT[i];
  if(p[cd]>0)return;
  if(p.classe==='mago'&&p.superq>0){texto(p.x,p.y-30,'superaquecido','#e5586e');return}
  if(p.novo){ // classes novas: um recurso próprio, ou a própria vida
    const r=NOVAS[p.novo].rec,custo=h.custo*(1-M('custo'));
    if(r.vida){const v=Math.round(p.max*custo/100);if(p.hp<=v+1){texto(p.x,p.y-30,'pouca vida','#a89fc4');return}p.hp-=v}
    else{if(p.rec<custo){texto(p.x,p.y-30,'falta '+r.nome,'#a89fc4');return}p.rec-=custo}
    usarComGrau(id,h);p.ultima=i===0?'arte':'hab2';
    p[cd]=Math.random()<M('eco')?.2:h.cd*(1-M('cd'))*p.arteCd/5*fatorRecargaGrau(id);return;
  }
  const pode=h.pode?h.pode():true;if(pode!==true){texto(p.x,p.y-30,pode,'#a89fc4');return}
  if(p.classe==='arqueiro'&&!gastar('foco',h.custo,'Foco'))return;
  if(p.classe==='necromante'&&h.custo){
    const vida=Math.round(p.max*h.custo/400);
    if(n('ceifador')&&p.hp>vida+1)p.hp-=vida;
    else if(p.almas>=h.custo)p.almas-=h.custo;
    else if(n('sangue')&&p.hp>vida+1)p.hp-=vida;
    else{texto(p.x,p.y-30,'falta Almas','#a89fc4');return}
  }
  p.eter=false;if(n('arcanista')){p.alterna=!p.alterna;p.eter=p.alterna;if(p.eter)texto(p.x,p.y-44,'éter','#b9a4ff')}
  usarComGrau(id,h);
  if(p.classe==='arqueiro')trocarElemento();
  if(p.ciclo&&p.classe!=='arqueiro')trocarElemento();
  p.ultima=i===0?'arte':'hab2';p.eter=false;
  p[cd]=n('recargainst')&&Math.random()<.15?.2:h.cd*(1-.07*n('mente'))*p.arteCd/5*fatorRecargaGrau(id);
  if(p.classe==='mago'){
    aquecer(h.custo);
    if(p.superq>0&&n('superutil'))acertar(p.x,p.y,area(150),p.dano*2.4,{queima:3,interrompe:true});
  }
}
const ACOES_HAB={arte:()=>usarHab(0),hab2:()=>usarHab(1),hab3:()=>usarHab(2),supr:()=>usarHab(3)};

// ---------- passo de cada quadro ----------
function atualizarArvore(dt){ // chamado com p = cada herói com classe
  for(const k of ['cdS3','cdSup','tEscudo','espectro','tEmbalo'])p[k]=Math.max(0,(p[k]||0)-dt);
  if(!p.tEscudo)p.escudo=0;if(!p.tEmbalo)p.embalo=0;
  const [mx,my]=direcaoDe(p);p.parado=Math.hypot(mx,my)<.15;
  if(p.espectro>0){
    if(!p.parado){p.x=clamp(p.x+mx*p.vel*.5*dt,30,MW-30);p.y=clamp(p.y+my*p.vel*.5*dt,55,MH-30)}
    if(n('lich')){p.tRaio=(p.tRaio||0)-dt;if(p.tRaio<=0){p.tRaio=.35;const e=maisPerto(320);if(e){ferir(e,p.dano*1.1,'arte');explosoes.push({feixe:e,dono:p,v:.15,max:.15})}}}
  }
  if(p.classe==='necromante')p.almas=Math.min(100,p.almas+1.5*n('essencia')*dt);
  for(const q of p.pend){
    q.t-=dt;if(q.t>0)continue;q.feito=true;
    if(q.k==='preciso'){
      const e=maisPerto(900);mirar();if(e&&!mira)p.dir=Math.atan2(e.y-p.y,e.x-p.x);
      disparar('perfurante',{vel:1200},{r:12,resta:1100,dano:poder()*6*(1+.3*n('brutal')),perfura:new Set(),executa:n('executor')});bip(1200,.25,'sawtooth',.08);tremor=.2;
    }else{
      const a=q.k==='tempestade'?q.a:(mirar(),p.dir+rnd(-.12,.12));
      magias.push({dono:p,k:'flecha',x:p.x,y:p.y,vx:Math.cos(a)*700,vy:Math.sin(a)*700,r:5,resta:520,ox:p.x,oy:p.y,dano:poder()*(q.k==='tempestade'?1:.7)});
      bip(640,.03,'triangle');
    }
  }
  p.pend=p.pend.filter(q=>!q.feito);
}
function atualizarCampos(dt){
  for(const c of campos){
    usar(c.dono);
    if(c.av>0){
      c.av-=dt;
      if(c.av<=0&&c.k==='meteoro'){acertar(c.x,c.y,c.r,c.dano,{queima:c.queima,interrompe:true});tremor=Math.max(tremor,.18);bip(70,.2,'sawtooth',.06);c.fora=true}
      if(c.av<=0&&c.k==='queda'){acertar(c.x,c.y,c.r,c.dano,{queima:c.queima,frio:c.lento,cor:c.cor,interrompe:true});if(c.veneno)for(const e of vivos())if(!e.obj&&Math.hypot(e.x-c.x,e.y-c.y)<c.r+e.r)e.veneno=c.veneno;tremor=Math.max(tremor,.2);c.fora=true}
      if(c.av<=0&&c.k==='apocalipse'){acertar(c.x,c.y,700,c.dano,{queima:3,interrompe:true});tiros=tiros.filter(t=>t.meu);tremor=.8;faiscas(W/2,H/2,'#ffd166',90);c.fora=true}
      continue;
    }
    c.dur-=dt;c.pulso-=dt;if(c.dur<=0)c.fora=true;
    if(c.segue){c.x=p.x;c.y=p.y}
    if(c.puxa)for(const e of vivos())if(!e.boss&&!e.obj){const d=Math.hypot(e.x-c.x,e.y-c.y);if(d<c.r*1.3&&d>12){const nx=e.x+(c.x-e.x)/d*90*dt,ny=e.y+(c.y-e.y)/d*90*dt;if(!corrida.exp||EXP.livre(nx,ny,e.r*.8)){e.x=nx;e.y=ny}}}
    if(c.k==='espinhos'||c.k==='gelo'){
      const e=vivos().find(e=>!e.voando&&!e.obj&&Math.hypot(e.x-c.x,e.y-c.y)<e.r+c.r);
      if(e){c.fora=true;acertar(c.x,c.y,c.r*1.8,c.dano,{cor:c.cor,frio:c.k==='gelo'?4:1.5})}
    }else if(c.pulso<=0){
      c.pulso=.4;
      for(const e of vivos())if(!e.voando&&Math.hypot(e.x-c.x,e.y-c.y)<c.r+e.r){ferir(e,c.dano*.4,'arte');if(c.queima)queimar(e,c.queima);if(c.lento)lentear(e,c.lento);if(c.veneno&&!e.obj)e.veneno=c.veneno;if(c.maldiz)amaldicoar(e,3);if(n('rarefeito'))lentear(e,2)}
      if(c.k==='chuva')for(let i=0;i<6;i++)parts.push({x:c.x+rnd(-c.r,c.r)*.8,y:c.y+rnd(-c.r,c.r)*.8,vx:0,vy:60,v:.25,cor:'#d8f0c0'});
    }
  }
  campos=campos.filter(c=>!c.fora);
  for(const e of inimigos){
    if(e.frio>0)e.frio-=dt;
    if(e.maldito>0)e.maldito-=dt;
  }
  for(const c of corpos)c.t-=dt;corpos=corpos.filter(c=>c.t>0);
}
function agonizar(dt){ // dano contínuo das maldições
  const nec=vivosH().find(h=>h.arv?.agonia);if(!nec)return;usar(nec);
  for(const e of [...inimigos])if(e.maldito>0&&e.hp>0&&!e.obj&&!(e.invul>0)&&!e.voando){e.hp-=p.dano*.12*n('agonia')*(e.pilhas||1)*dt;if(e.hp<=0)morrer(e)}
}

// ---------- reações ----------
function aoMorrerArvore(e){
  if(!p.arv||e.boss||e.obj)return;
  corpos.push({x:e.x,y:e.y,t:12});if(corpos.length>12)corpos.shift();
  if(p.classe==='necromante'){p.almas=Math.min(100,p.almas+NECRO.almaMorte*.25*n('colheita'));if(n('banquete'))p.hp=Math.min(p.max,p.hp+p.max*.03)}
  if(e.queima>0){
    if(n('reacao')&&Math.random()<.34*n('reacao'))for(const o of inimigos)if(o!==e&&dist(o,e)<95)queimar(o);
    if(n('piromante'))campo({k:'meteoro',x:e.x,y:e.y,r:area(70),av:.12,dano:p.dano*1.5,queima:2});
  }
  if(n('instaveis')&&Math.random()<.3)campo({k:'meteoro',x:e.x,y:e.y,r:area(75),av:.2,dano:p.dano*1.6,cor:'#3ddc84'});
}
function absorver(d){ // escudo do mago
  if(!(p.escudo>0))return d;
  const a=Math.min(p.escudo,d);p.escudo-=a;texto(p.x,p.y-34,'-'+Math.round(a)+' escudo','#8fd3ff');return d-a;
}
function segundaChance(){
  if((n('folego')||p.mod?.folego)&&!p.folegoUsado){p.folegoUsado=true;p.hp=1;p.inv=2;texto(p.x,p.y-40,'ÚLTIMO FÔLEGO','#ffd166');return true}
  if(n('filacterio')&&!corrida.filacterio){corrida.filacterio=true;p.hp=Math.round(p.max*.4);p.inv=2.5;texto(p.x,p.y-40,'FILACTÉRIO','#3ddc84');return true}
  return false;
}

// ---------- desenho 2D dos campos (também usado no chão do 3D) ----------
function desenharCampos(){
  for(const c of campos){
    g.save();
    if(c.k==='apocalipse'){g.globalAlpha=.12+.35*(1-c.av/2);g.fillStyle='#ff6b4a';g.fillRect(0,0,W,H)}
    else{
      const cor=c.k==='meteoro'?(c.cor||'#ff8a3d'):c.k==='pilar'||c.k==='fogo'?'#ff8a3d':c.cor;
      g.globalAlpha=c.av>0?.18:c.k==='espinhos'||c.k==='gelo'?.45:.32;circulo(c.x,c.y,c.r,cor);
      g.globalAlpha=.85;g.strokeStyle=cor;g.lineWidth=3;g.beginPath();g.arc(c.x,c.y,c.r,0,TAU);g.stroke();
      if(c.k==='espinhos'||c.k==='gelo')for(let i=0;i<6;i++){const a=i/6*TAU;circulo(c.x+Math.cos(a)*c.r*.55,c.y+Math.sin(a)*c.r*.55,4,'#f4ecdc')}
    }
    g.restore();
  }
}

// ---------- tela da árvore ----------
let noEscolhido=null;
function telaArvore(cls=arsenal.classe,voltar=menu){
  estado='menu';if(cls==='espadachim')return telaPersonagem();
  const f=fichaArvore(cls),c=CLASSES[cls],livres=pontosLivres(cls);
  if(!noEscolhido||NOS[noEscolhido].cls!==cls)noEscolhido=PRIMEIRA[cls];
  const no=NOS[noEscolhido],g_=f.arv[no.id]||0,motivo=motivoBloqueio(cls,no.id),custo=custoGrau(no.id),TIPO={A:'Ativa',P:'Passiva',M:'Melhoria',E:'Especialização',S:'Suprema'};
  const tecla=id=>f.sup===id?'R':f.barra.indexOf(id)>=0?f.barra.indexOf(id)+1:'';
  const linhaMax=NIVEIS_LINHA.filter(q=>f.nivel>=q).length;
  mostrar(`<h2>Árvore do ${c.nome}</h2>
  <p>As habilidades agora são aprendidas durante a expedição: cada nível da partida dá 1 ponto (tecla T).<br>Nível ${f.nivel} da classe: libera as linhas 1 a ${linhaMax} da árvore. A próxima linha abre no nível ${NIVEIS_LINHA[linhaMax]||'—'} da classe.</p>
  <div class="arvore">${Object.entries(ARVORES[cls]).map(([ramo,l])=>`<div class="ramo"><h3>${ramo}</h3>${l.map(([id,tipo,max,nome],i)=>{
    const g=f.arv[id]||0,m=motivoBloqueio(cls,id),est=g?'tem':m&&m!=='Faltam pontos'?'preso':'livre';
    const aberta=f.nivel>=NIVEIS_LINHA[i];
    return `<button class="no ${aberta?'livre':'preso'} t${tipo} ${id===no.id?'sel':''}" data-no="${id}"><b>${nome}</b><small>Classe Nv ${NIVEIS_LINHA[i]} • partida Nv ${NIVEIS_PARTIDA[i]} • ${max>1?`até ${max} graus`:TIPO[tipo]}</small></button>`}).join('')}</div>`).join('')}</div>
  <div class="detalhe"><b>${no.nome}</b> <small>${TIPO[no.tipo]}${custo?` • ${custo} ponto${custo===1?'':'s'}${no.max>1?' por grau':''}`:' • grátis'}</small><p>${no.desc}</p>
  <p><small>${f.nivel>=NIVEIS_LINHA[no.linha]?'Liberada: pode ser aprendida na expedição a partir do nível '+NIVEIS_PARTIDA[no.linha]+' da partida.':'Exige nível '+NIVEIS_LINHA[no.linha]+' da classe.'}</small></p></div>
  <div class="linha"><button class="principal" id="v">Voltar</button></div>`);
  const manter=fn=>d=>{const t=tela.scrollTop,x=tela.querySelector('.arvore').scrollLeft;fn(d);telaArvore(cls,voltar);tela.scrollTop=t;tela.querySelector('.arvore').scrollLeft=x};
  clicar('[data-no]',manter(d=>noEscolhido=d.no));
  $('v').onclick=voltar;
}
for(const k of ['mago','arqueiro','necromante'])fichaArvore(k);

// ---------- árvore da partida: pontos pelo nível da partida ----------
// Números iniciais (hipótese para ajustar jogando): 2 pontos no começo e 1 por nível.
const NIVEIS_PARTIDA=[1,2,4,6,9,12,15],PONTOS_INICIO=2;
const arvoreNaPartida=h=>!!(h&&h.classe&&ARVORES[h.classe]&&h.arvRun);
const nvClasseDe=h=>h.remoto?(h.nvClasse||1):(h.nvc??arsenal.classes[h.classe]?.nivel??1);
const pontosPartida=h=>PONTOS_INICIO+(h.nivel||1)-1-pontosUsados(h.arv||{})-Object.keys(h.tec||{}).length-(typeof pontosGuerreiro==='function'?pontosGuerreiro(h):0); // técnicas da arma custam 1 ponto
function bloqueioPartida(h,id){
  const no=NOS[id];if(!no||no.cls!==h.classe)return 'Não é desta classe';
  const arv=h.arv||{},g=arv[id]||0;
  if(g>=no.max)return 'Completo';
  if(nvClasseDe(h)<NIVEIS_LINHA[no.linha])return `Exige nível ${NIVEIS_LINHA[no.linha]} da classe`;
  if((h.nivel||1)<NIVEIS_PARTIDA[no.linha])return `Exige nível ${NIVEIS_PARTIDA[no.linha]} na partida`;
  if(no.linha>0&&!g){
    const ramo=ARVORES[no.cls][no.ramo],anterior=ramo.slice(0,no.linha).some(([q])=>arv[q]);
    const gastos=ramo.reduce((s,[q])=>s+(arv[q]||0)*custoGrau(q),0);
    if(!anterior&&gastos<5)return 'Exige um nó anterior deste ramo';
  }
  if(no.tipo==='E'&&Object.keys(arv).some(q=>NOS[q]?.tipo==='E'&&q!==id))return 'Só uma especialização';
  if(pontosPartida(h)<custoGrau(id))return 'Faltam pontos';
  return '';
}
const modDaArvore=arv=>{const m={};for(const [nid,g] of Object.entries(arv||{}))for(const [k,v] of Object.entries(NOS[nid]?.ef||{}))m[k]=(m[k]||0)+v*g;return m};
// aprende um nó no herói em jogo, aplicando só o que muda (mesma conta da montagem do herói)
function aprenderPartida(h,id){
  if(typeof id==='string'&&id.startsWith('tec:'))return comprarTecnica(h,id.slice(4));
  if(typeof id==='string'&&id.startsWith('gv:'))return comprarGuerreiro(h,id.slice(3)); // árvore do Guerreiro
  if(typeof id==='string'&&id.startsWith('ga:'))return escolherArteG(h,id.slice(3));
  if(!arvoreNaPartida(h)||bloqueioPartida(h,id))return false;
  const proprio=h===p&&!!fichaPartida&&!h.remoto,montado0=proprio?EXP.construir():null;
  const no=NOS[id],a=h.novo?modDaArvore(h.arv):null,leves0=h.arv?.leves||0;
  h.arv={...(h.arv||{}),[id]:(h.arv?.[id]||0)+1};
  h.slots=[0,1,2].map(i=>h.slots?.[i]||null);
  if(no.tipo==='A'&&!h.slots.includes(id)){const i=h.slots.indexOf(null);if(i>=0)h.slots[i]=id}
  if(no.tipo==='S')h.sup=id;
  if(h.novo){
    const b=modDaArvore(h.arv),d=k=>(b[k]||0)-(a[k]||0);
    h.mod=b;h.vel*=(1+(b.vel||0))/(1+(a.vel||0));
    // a % de vida vale sobre a vida de base, não sobre a ganha nos níveis (como na montagem do herói)
    const antes=h.max;
    if(proprio){fichaPartida.arv=h.arv;h.max+=EXP.construir().max-montado0.max}
    else{const base=(h.max-8*((h.nivel||1)-1))/(1+(a.vida||0));h.max=Math.round(h.max+base*((b.vida||0)-(a.vida||0)))}
    if(h.hp>0)h.hp=Math.min(h.max,h.hp+Math.max(0,h.max-antes));
    h.reducao=(h.reducao||0)+d('def');h.ritmo=(h.ritmo||0)+d('ritmo');h.crit=(h.crit||0)+d('crit');h.roubo=(h.roubo||0)+d('roubo');
  }else{const l=h.arv.leves||0;if(l!==leves0)h.vel*=(1+.06*l)/(1+.06*leves0)}
  if(h===p&&fichaPartida){fichaPartida.arv=h.arv;fichaPartida.barra=[...h.slots];fichaPartida.sup=h.sup}
  return true;
}
function trocarTeclaPartida(h,id,i){
  if(!arvoreNaPartida(h)||!h.arv?.[id]||NOS[id]?.tipo!=='A'||!(i>=0&&i<3))return;
  h.slots=[0,1,2].map(k=>h.slots?.[k]||null);const j=h.slots.indexOf(id);if(j>=0)h.slots[j]=h.slots[i];h.slots[i]=id;
  if(h===p&&fichaPartida)fichaPartida.barra=[...h.slots];
}
// convidado: o pedido vai para o anfitrião, que é quem manda no herói
const convidadoArvore=()=>coop.papel==='convidado';
function pedirAprender(id){if(convidadoArvore()){meu.ar=(meu.ar||[]).concat(id);return true}return aprenderPartida(p,id)}
function pedirTecla(id,i){if(convidadoArvore()){meu.br=[id,i,(meu.br?.[2]||0)+1];return}trocarTeclaPartida(p,id,i)}

let noPartida=null;
function telaArvorePartida(){
  if(p&&!p.classe&&corrida.expedicao){telaTecnicas();return}
  if(!arvoreNaPartida(p))return;
  if(estado==='jogo')pausaDeMenu();
  const cls=p.classe,c=CLASSES[cls],livres=pontosPartida(p),TIPO={A:'Ativa',P:'Passiva',M:'Melhoria',E:'Especialização',S:'Suprema'};
  if(!noPartida||NOS[noPartida]?.cls!==cls)noPartida=PRIMEIRA[cls];
  const no=NOS[noPartida],g_=p.arv?.[no.id]||0,motivo=bloqueioPartida(p,no.id),custo=custoGrau(no.id);
  const tecla=id=>p.sup===id?'R':(p.slots||[]).indexOf(id)>=0?(p.slots.indexOf(id)+1):'';
  const prox=(p.nivel||1)*40-(p.xp||0);
  mostrar(`<h2>Habilidades da partida</h2>
  <p>${c.nome} • nível ${p.nivel} da partida • <b style="color:${c.cor}">${livres} ponto${livres===1?'':'s'}</b> para gastar • próximo nível em ${Math.max(0,Math.ceil(prox))} de experiência${emGrupo()?' • a partida continua para o grupo':''}</p>
  <div class="arvoreTela">
  <div class="arvoreCol">
  <div class="arvore arvore2">${Object.entries(ARVORES[cls]).map(([ramo,l])=>`<div class="ramo galho"><h3>${ramo}</h3><div class="nos">${l.map(([id,tipo,max],i)=>{
    const g=p.arv?.[id]||0,m=bloqueioPartida(p,id),est=g?'tem':m&&m!=='Faltam pontos'?'preso':'livre';
    return `<button class="no no2 ${est} t${tipo} ${id===no.id?'sel':''}" data-no="${id}" title="${NOS[id].nome}"><span class="orbe">${typeof HUD!=='undefined'&&HUD.icone?HUD.icone(NOS[id].nome):''}${tecla(id)?`<i class="tk">${tecla(id)}</i>`:''}</span><b>${NOS[id].nome}</b>${max>1?`<i class="gr">${g}/${max}</i>`:''}<small>Nv ${NIVEIS_PARTIDA[i]} • ${max>1?`${g}/${max}`:g?'✓':TIPO[tipo]}</small></button>`}).join('')}</div></div>`).join('')}</div>
  <div class="tronco"><svg viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">${[50,150,250,350].map((x,k)=>`<path d="M${x} 0 C ${x} 40, 200 30, 200 70" class="${Object.values(ARVORES[cls])[k].some(([id])=>p.arv?.[id])?'aceso':''}"/>`).join('')}</svg><span>${c.nome}</span></div>
  </div>
  <div class="detalhe"><b>${no.nome}</b> <small>${TIPO[no.tipo]} • nível ${NIVEIS_PARTIDA[no.linha]} da partida${no.max>1?` • ${g_}/${no.max}`:''}${custo?` • ${custo} ponto${custo===1?'':'s'}${no.max>1?' por grau':''}`:' • grátis'}</small><p>${no.desc}</p>
  <div class="linha">${g_<no.max?`<button class="principal" id="comprar" ${motivo?'disabled':''}>${motivo||(g_?'Subir grau':'Aprender')}</button>`:''}
  ${g_&&no.tipo==='A'?[0,1,2].map(i=>`<button data-tecla="${i}" class="${(p.slots||[])[i]===no.id?'principal':''}">Tecla ${i+1}</button>`).join(''):''}</div>
  ${htmlTecnicas()}
  <p class="legenda-arv"><i class="lg tA"></i>Ativa <i class="lg tP"></i>Passiva <i class="lg tM"></i>Melhoria <i class="lg tE"></i>Especialização <i class="lg tS"></i>Suprema</p></div>
  </div>
  <div class="linha"><button id="v">Voltar ao jogo (T)</button></div>`);
  const manter=fn=>d=>{const t=tela.scrollTop,x=tela.querySelector('.arvore').scrollLeft;fn(d);telaArvorePartida();tela.scrollTop=t;tela.querySelector('.arvore').scrollLeft=x};
  clicar('[data-no]',manter(d=>noPartida=d.no));
  clicar('[data-tecla]',d=>{manter(q=>pedirTecla(no.id,+q.tecla))(d);depoisDoAnfitriao()});
  const depoisDoAnfitriao=()=>{if(convidadoArvore())setTimeout(()=>{if(estado==='pausa'&&tela.querySelector('.arvore [data-no]'))manter(()=>{})({})},300)};
  if($('comprar'))$('comprar').onclick=()=>{manter(()=>{if(pedirAprender(no.id))bip(780,.2,'triangle',.06)})({});depoisDoAnfitriao()};
  ligarTecnicas(telaArvorePartida);
  $('v').onclick=jogar;
}
