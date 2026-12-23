"use strict";
// Expedição: um andar em mapa contínuo, com paredes, portas, chaves e minimapa.
// Modo à parte: a Subida, a Masmorra e os Ecos não passam por aqui.
// Etapa 1: só o andar 1, jogador sozinho, sem salvar no meio.
const EXP=(()=>{
  // gerador 1: 4×4 células (expedições salvas antes da etapa 4); gerador 2: 6×6 células, andar bem maior
  const TS=48;let COLS=4,LINHAS=4,CW=18,CH=14,NX=COLS*CW,NY=LINHAS*CH,GV=1;
  // gerador 1: 4x4; 2: 6x6 (salas demais, muita caminhada); 3: 5x5, mais denso — o das partidas novas
  const medidas=v=>{GV=v===3?3:v===2?2:1;[COLS,LINHAS,CW,CH]=GV===3?[5,5,20,14]:GV===2?[6,6,20,14]:[4,4,18,14];NX=COLS*CW;NY=LINHAS*CH};
  const NOME={entrada:'Entrada',salao:'Salão das colunas',biblioteca:'Biblioteca',prisao:'Prisão',cripta:'Cripta',caverna:'Caverna',templo:'Templo',tesouro:'Tesouro',descanso:'Descanso',mercador:'Comerciante',guardiao:'Sala do guardião',enigma:'Sala do enigma'};
  // chefe obrigatório de cada andar, e os chefes opcionais de dois deles
  const CHEFE_DE={2:'aranha',3:'sineiro',5:'cavaleiro',6:'ferreira',8:'mimico',9:'rei',10:'rainha'},DESAFIO_DE={4:'carrasco',7:'dragao'};
  const ENIGMAS=['alavancas','placas','braseiros'],CORES_ENIGMA=['#e5586e','#7fd66b','#4f9dff','#ffd166'];
  // 0 parede, 1 chão, 2 obstáculo (tem chão, mas não se atravessa), 3 porta fechada
  const mapa=()=>corrida.exp;
  const tile=(i,j)=>i<0||j<0||i>=NX||j>=NY?0:mapa().t[j*NX+i];
  const solido=(i,j)=>tile(i,j)!==1;
  const centro=(i,j)=>({x:(i+.5)*TS,y:(j+.5)*TS});

  // ---------- geração ----------
  function gerar(semente,nivel=1,v=corrida.gerador||1){
    medidas(v);
    for(let tentativa=0;;tentativa++){const m=tentar(semente+nivel*7919+tentativa*977,nivel);if(m)return m}
  }
  function tentar(semente,nivel){
    const total=GV===3?(nivel<4?15:nivel<8?17:19):GV===2?(nivel<4?22:nivel<8?25:28):nivel<4?12:nivel<8?13:14;
    const r=acaso(semente),entre=(a,b)=>a+Math.floor(r()*(b-a+1)),sortear=l=>l[Math.floor(r()*l.length)];
    const grade=new Map(),salas=[],ligacoes=[];
    const criarSala=(cx,cy,pai)=>{
      // no gerador 2 as salas têm tamanhos bem diferentes: salões, salas médias e câmaras pequenas
      const tam=GV>=2?r():-1,w=tam<0?entre(10,14):tam<.25?entre(15,18):tam<.65?entre(12,14):entre(9,11),h=tam<0?entre(8,10):tam<.25?entre(11,12):tam<.65?entre(9,11):entre(7,9),s={id:salas.length,cx,cy,w,h,x:cx*CW+Math.floor((CW-w)/2),y:cy*CH+Math.floor((CH-h)/2),prof:pai?pai.prof+1:0,filhos:0,vizinhas:[],tipo:'',visitada:false,ativada:false};
      grade.set(cx+','+cy,s);salas.push(s);
      if(pai){ligacoes.push([pai,s]);pai.filhos++;pai.vizinhas.push(s);s.vizinhas.push(pai);s.pai=pai}
      return s;
    };
    const lados=s=>[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[s.cx+a,s.cy+b]).filter(([x,y])=>x>=0&&y>=0&&x<COLS&&y<LINHAS&&!grade.has(x+','+y));
    criarSala(entre(0,COLS-1),LINHAS-1);
    while(salas.length<total){const s=sortear(salas.filter(s=>lados(s).length));const [x,y]=sortear(lados(s));criarSala(x,y,s)}
    const inicio=salas[0],folhas=salas.filter(s=>s!==inicio&&!s.filhos).sort((a,b)=>b.prof-a.prof);
    if(folhas.length<3)return null;
    const [guardiao,tesouro,daChave]=folhas;
    inicio.tipo='entrada';guardiao.tipo='guardiao';tesouro.tipo='tesouro';
    const livres=salas.filter(s=>!s.tipo);
    const embaralhar=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
    embaralhar(livres);
    const tipos=['descanso','mercador','enigma','salao','biblioteca','prisao','cripta','caverna','templo','salao','cripta'];
    // no mapa maior só existe um descanso, um comerciante e um enigma; o resto repete as salas comuns
    const comuns=['salao','biblioteca','prisao','cripta','caverna','templo'];
    livres.forEach((s,i)=>s.tipo=GV>=2?(i<3?tipos[i]:comuns[(i-3)%comuns.length]):tipos[i%tipos.length]);
    // um ou dois atalhos, nunca para as salas trancadas
    const trancadas=new Set([guardiao,tesouro]);let atalhos=0;
    for(const a of embaralhar(salas.slice()))for(const b of salas){
      if(atalhos>=(GV===3?4:GV===2?5:2)||a.id>=b.id||trancadas.has(a)||trancadas.has(b)||a.vizinhas.includes(b)||Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy)!==1)continue;
      ligacoes.push([a,b]);a.vizinhas.push(b);b.vizinhas.push(a);atalhos++;
    }

    const t=new Array(NX*NY).fill(0),cavar=(i,j,v=1)=>{t[j*NX+i]=v};
    for(const s of salas)for(let j=s.y;j<s.y+s.h;j++)for(let i=s.x;i<s.x+s.w;i++){
      const quina=s.tipo==='caverna'&&Math.min(i-s.x,s.x+s.w-1-i)+Math.min(j-s.y,s.y+s.h-1-j)<2;
      if(!quina)cavar(i,j);
    }
    const portas=[];
    for(const [a,b] of ligacoes){
      const deitado=a.cy===b.cy,[p1,p2]=deitado?(a.cx<b.cx?[a,b]:[b,a]):(a.cy<b.cy?[a,b]:[b,a]);
      // corredor reto de 2 blocos, no trecho que as duas salas têm em comum
      const ini=Math.max(deitado?p1.y:p1.x,deitado?p2.y:p2.x),fim=Math.min(deitado?p1.y+p1.h:p1.x+p1.w,deitado?p2.y+p2.h:p2.x+p2.w);
      const faixa=Math.floor((ini+fim)/2)-1,de=deitado?p1.x+p1.w:p1.y+p1.h,ate=deitado?p2.x:p2.y;
      for(let k=de-2;k<ate+2;k++)for(let l=0;l<2;l++)deitado?cavar(k,faixa+l):cavar(faixa+l,k);
      const trancada=trancadas.has(a)?a:trancadas.has(b)?b:null;
      if(trancada){
        const k=trancada===p2?ate-1:de;
        const blocos=[0,1].map(l=>deitado?[k,faixa+l]:[faixa+l,k]);
        blocos.forEach(([i,j])=>cavar(i,j,3));
        portas.push({blocos,deitado,chave:trancada===guardiao?'guardiao':'ferro',aberta:false,...centro(deitado?k:faixa+.5,deitado?faixa+.5:k)});
      }
    }

    // obstáculos: blocos soltos no miolo da sala, sempre com passagem em volta
    const miolo=(s,i,j)=>i>s.x+1&&i<s.x+s.w-2&&j>s.y+1&&j<s.y+s.h-2;
    const obstaculos=[],por=(i,j,k)=>{if(t[j*NX+i]!==1)return;cavar(i,j,2);obstaculos.push({i,j,k})};
    for(const s of salas){
      const meioX=s.x+(s.w>>1),meioY=s.y+(s.h>>1);
      for(let j=s.y;j<s.y+s.h;j++)for(let i=s.x;i<s.x+s.w;i++){
        if(!miolo(s,i,j)||(Math.abs(i-meioX)<2&&Math.abs(j-meioY)<2))continue;
        const u=i-s.x,v=j-s.y;
        if(s.tipo==='salao'&&u%6===2&&v%6===2)por(i,j,'pilar'); // menos colunas (só tira; saves antigos continuam seguros)
        else if(s.tipo==='biblioteca'&&u%3===2&&v%2===0)por(i,j,'estante');
        else if(s.tipo==='cripta'&&u%3===2&&v%3===2)por(i,j,'tumulo');
        else if(s.tipo==='prisao'&&u%4===2&&v%2===0)por(i,j,'grade');
        else if(s.tipo==='caverna'&&u%2===0&&v%2===0&&r()<.45)por(i,j,r()<.3?'cristal':'rocha');
        else if((s.tipo==='templo'||s.tipo==='guardiao')&&(u===2||u===s.w-3)&&(v===2||v===s.h-3))por(i,j,'pilar');
      }
    }
    const meio=s=>centro(s.x+(s.w>>1),s.y+(s.h>>1));
    const itens=[],poe=(k,s,dx=0,dy=0,extra)=>{const q=meio(s);itens.push({k,x:q.x+dx,y:q.y+dy,...extra})};
    const salaDe=tipo=>salas.find(s=>s.tipo===tipo);
    // a chave do guardião fica numa ponta; a de ferro, em outra sala aberta
    poe('chave',daChave,0,0,{chave:'guardiao'});
    const comFerro=sortear(salas.filter(s=>![inicio,tesouro,guardiao,daChave].includes(s)));
    poe('chave',comFerro,0,comFerro.tipo==='descanso'||comFerro.tipo==='mercador'?70:0,{chave:'ferro'});
    const extras=embaralhar(salas.filter(s=>!['entrada','guardiao','tesouro','descanso','mercador','enigma'].includes(s.tipo)));
    const bau=(tipo,s,dx=0,dy=-70,extra={})=>poe('bau',s,dx,dy,{tipo,...extra});
    bau('epico',tesouro,-60,0);bau('raro',tesouro,60,0);
    const maldita=extras.find(s=>s.tipo==='cripta'||s.tipo==='prisao');if(maldita&&r()<.6)bau('amaldicoado',maldita,0,70);
    const outras=extras.filter(s=>s!==maldita);
    (GV===3?['comum','incomum','incomum','raro','raro']:GV===2?['comum','comum','incomum','incomum','raro','raro']:['comum','incomum','raro']).forEach((tipo,i)=>bau(tipo,outras[i%outras.length]));
    // enigma: o cofre só abre quando ele é resolvido
    const se=salaDe('enigma'),enigma={tipo:ENIGMAS[(nivel+Math.floor(r()*3))%3],feito:false,passo:0,mostra:0};
    if(se){
      bau('epico',se,0,-120,{preso:true});
      const q=meio(se);
      if(enigma.tipo==='alavancas'){
        enigma.ordem=embaralhar([0,1,2]);
        for(let i=0;i<3;i++)itens.push({k:'alavanca',n:i,x:q.x+(i-1)*130,y:q.y+50});
        enigma.ordem.forEach((c,i)=>itens.push({k:'pista',n:c,x:q.x+(i-1)*48,y:q.y-55}));
      }else if(enigma.tipo==='placas'){
        enigma.ordem=[0,1,2,3].map(()=>Math.floor(r()*4));
        [[-110,0],[0,-55],[110,0],[0,95]].forEach(([dx,dy],i)=>itens.push({k:'placa',n:i,x:q.x+dx,y:q.y+dy}));
        itens.push({k:'runa',x:q.x,y:q.y+20});
      }else{
        [[-90,-30],[90,-30],[90,90],[-90,90]].forEach(([dx,dy],i)=>itens.push({k:'braseiro',n:i,x:q.x+dx,y:q.y+dy,aceso:true}));
        // começa de tudo aceso e desfaz alguns toques, então sempre tem solução
        const bs=itens.filter(i=>i.k==='braseiro'),a=Math.floor(r()*4);for(const i of [a,(a+1+Math.floor(r()*3))%4])virar(bs,i);
        if(bs.every(b=>b.aceso))virar(bs,a);
      }
    }
    if(salaDe('descanso'))poe('fonte',salaDe('descanso'));
    if(salaDe('mercador'))poe('mercador',salaDe('mercador'));

    // parede rachada com um baú secreto atrás, no lado de cima de uma sala
    const fechado=(i,j)=>i>0&&j>0&&i<NX-1&&j<NY-1&&t[j*NX+i]===0;let secretas=0;
    for(const s of embaralhar(salas.filter(s=>!['entrada','guardiao','enigma'].includes(s.tipo)))){
      const vagas=[];
      for(let i=s.x+2;i<=s.x+s.w-4;i++){
        let ok=t[s.y*NX+i]===1&&t[s.y*NX+i+1]===1;
        for(let a=-2;ok&&a<=3;a++)for(let j=s.y-4;j<s.y;j++)if(!fechado(i+a,j)){ok=false;break}
        if(ok)vagas.push(i);
      }
      if(!vagas.length)continue;
      const i=sortear(vagas),cavarDepois=[];
      for(let j=s.y-3;j<=s.y-2;j++)for(let a=-1;a<=2;a++)cavarDepois.push([i+a,j]);
      portas.push({blocos:[[i,s.y-1],[i+1,s.y-1]],cavarDepois,deitado:false,chave:'rachada',aberta:false,x:(i+1)*TS,y:(s.y-.5)*TS});
      itens.push({k:'bau',tipo:'secreto',x:(i+1)*TS,y:(s.y-2)*TS,oculto:true});
      for(const [a,c] of cavarDepois)t[c*NX+a]=4; // reserva o espaço para a próxima não cair em cima
      if(++secretas>=(GV>=2?2:1))break;
    }

    // confere se dá para chegar em tudo (contando portas como passagem)
    const visto=new Uint8Array(NX*NY),fila=[];const q0=meio(inicio),o=(q0.y/TS|0)*NX+(q0.x/TS|0);visto[o]=1;fila.push(o);
    for(let n=0;n<fila.length;n++)for(const d of [1,-1,NX,-NX]){const k=fila[n]+d;if(k>=0&&k<NX*NY&&!visto[k]&&(t[k]===1||t[k]===3)){visto[k]=1;fila.push(k)}}
    for(const q of itens){if(q.oculto)continue;const i=q.x/TS|0,j=q.y/TS|0;if(t[j*NX+i]===2){t[j*NX+i]=1;const n=obstaculos.findIndex(o=>o.i===i&&o.j===j);obstaculos.splice(n,1)}if(!visto[j*NX+i])return null}
    if(salas.some(s=>{const q=meio(s);return !visto[(q.y/TS|0)*NX+(q.x/TS|0)]&&t[(q.y/TS|0)*NX+(q.x/TS|0)]!==2}))return null;

    for(let k=0;k<t.length;k++)if(t[k]===4)t[k]=0;
    // salas apagadas: escuras até alguém acender o fogaréu do meio
    for(const s of salas){
      if(['entrada','guardiao','tesouro','descanso','mercador','enigma'].includes(s.tipo)||r()>=.24)continue;
      let q=meio(s);for(const dx of [0,TS*1.5,-TS*1.5,TS*3]){const c={x:q.x+dx,y:q.y};const i=c.x/TS|0,j=c.y/TS|0;if(t[j*NX+i]===1&&!itens.some(o=>Math.hypot(o.x-c.x,o.y-c.y)<80)){q=c;break}}
      if(t[(q.y/TS|0)*NX+(q.x/TS|0)]!==1)continue;
      s.apagada=true;itens.push({k:'fogareu',sala:s.id,x:q.x,y:q.y,aceso:false,n:s.id});
    }
    for(const s of salas){delete s.pai;s.vizinhas=s.vizinhas.map(v=>v.id)}
    return{gv:GV,nivel,enigma,nx:NX,ny:NY,ts:TS,t,salas,portas,obstaculos,itens,visto:new Array(NX*NY).fill(0),chaves:{ferro:0,guardiao:0},baus:0,pronto:false,versao:Math.random()};
  }

  const virar=(bs,i)=>{for(const k of [i,(i+1)%4,(i+3)%4])bs[k].aceso=!bs[k].aceso};

  // ponto livre mais próximo, para nada nascer dentro de uma pedra
  function vago(x,y){
    for(let d=0;d<=240;d+=24)for(let k=0;k<8;k++){const q={x:x+Math.cos(k*.785)*d,y:y+Math.sin(k*.785)*d};if(livre(q.x,q.y,22))return q}
    return{x,y};
  }

  // ---------- início ----------
  // o herói da Expedição usa o equipamento inteiro, mais a Árvore de Memórias
  function construir(){
    const h=aplicarEquip(novoHeroi()),a=arsenal.arvore;
    h.dano+=18*.03*a.lamina;h.max+=5*a.guarda;h.vel*=1+.016*a.caminho;if(a.guarda>=5)h.pocoes++;if(a.lamina>=5)h.combo=1;
    h.arte=ARTES[arsenal.arte]?.[1]()?arsenal.arte:'area';h.hp=h.max;
    const v=vestirClasse(h);return vestirRaca(v,arsenal.raca,v.classe||'espadachim');
  }
  // troca de equipamento no meio da partida: aplica só a diferença, sem curar de graça
  function mudarEquip(fazer){
    if(!(corrida.exp||corrida.expedicao)||estado==='menu'||estado==='fim'){fazer();return}
    const a=construir();fazer();const b=construir(),parte_=p.hp/p.max;
    for(const k of ['dano','max','alcance','reducao','roubo','ouroExtra','crit','ritmo'])p[k]=(p[k]||0)+(b[k]||0)-(a[k]||0);
    for(const k of ['vel','arteCd','esqMult'])if(a[k])p[k]*=b[k]/a[k];
    for(const k of ['el','veneno','semLento','ciclo','montaria','contraAtaque','incendeia'])p[k]=b[k];
    if(b.res)Object.assign(p,{res:b.res,mCura:b.mCura,mXp:b.mXp,saque:b.saque});
    if(a.pet?.cor!==b.pet?.cor||a.pet?.dano!==b.pet?.dano)p.pet=b.pet;
    if(a.hab?.id!==b.hab?.id)p.hab=b.hab;
    p.max=Math.round(p.max);p.hp=Math.max(1,Math.min(p.max,Math.round(p.max*parte_)));
  }
  const CHAVE_SAVE='vesper-expedicao-v1';
  const ler=()=>{try{return JSON.parse(localStorage.getItem(CHAVE_SAVE))}catch(e){return null}};
  const apagar=()=>{if(corrida.grupo)return;try{localStorage.removeItem(CHAVE_SAVE)}catch(e){}};
  const salvarAndar=()=>{if(corrida.grupo)return;try{localStorage.setItem(CHAVE_SAVE,JSON.stringify({andar,p,equip:arsenal.equip,corrida:{semente:corrida.semente,tempo:corrida.tempo,baus:corrida.baus,usouPocao:corrida.usouPocao,dif:corrida.dif,gerador:corrida.gerador||1}}))}catch(e){}};
  const chaveBau=q=>q.tipo+':'+Math.round(q.x)+','+Math.round(q.y);
  const anotar=()=>{if(corrida.grupo)return;const s=ler();if(!s)return;s.abertos=corrida.abertos;s.enigma=corrida.enigmaFeito;s.perda=corrida.perda;s.corrida.baus=corrida.baus;try{localStorage.setItem(CHAVE_SAVE,JSON.stringify(s))}catch(e){}};
  function iniciar(semente=Math.floor(Math.random()*1e9),nivel=1){
    apagar();modo='torre';novaFichaPartida(arsenal.classe);p=construir();p.arvRun=!!fichaPartida;
    corrida={feitos:[],tempo:0,semente,luta:null,expedicao:true,baus:0,dif:arsenal.dif,gerador:3};andar=nivel;
    entrarAndar();
  }
  // online: o anfitrião começa uma expedição nova com o grupo
  function iniciarGrupo(remotos){
    modo='torre';novaFichaPartida(arsenal.classe);p=construir();p.arvRun=!!fichaPartida;p.rastro=[];
    for(const h of remotos)h.arvRun=!!(h.classe&&ARVORES[h.classe]);
    coop.herois=[p,...remotos];
    corrida={feitos:[],tempo:0,semente:Math.floor(Math.random()*1e9),luta:null,expedicao:true,grupo:true,baus:0,dif:arsenal.dif,abertos:[],enigmaFeito:false,perda:0,gerador:3};andar=1;
    entrarAndar();
  }
  // convidado: o mesmo andar sai da mesma semente
  function mapaDoGrupo(semente,nivel,v){const m=gerar(semente,nivel,v);m.nBase=m.itens.length;m.semente=semente;return m}
  function revelarConvidado(){revelar();const s=salaEm(p.x,p.y);if(s)s.visitada=true}
  function continuar(){
    const s=ler();if(!s)return menu();
    modo='torre';p=s.p;andar=s.andar;corrida={feitos:[],luta:null,expedicao:true,...s.corrida};
    arsenal.classe=p.classe||'espadachim';if(RACAS[p.raca])arsenal.raca=p.raca;
    // partida salva com a árvore da partida continua com ela; saves antigos seguem com a árvore permanente
    fichaPartida=p.arvRun&&p.classe&&ARVORES[p.classe]?{cls:p.classe,arv:{...p.arv},barra:[0,1,2].map(i=>p.slots?.[i]||null),sup:p.sup||null,nivel:arsenal.classes[p.classe]?.nivel||1,resets:0}:null;
    const feito={abertos:s.abertos||[],enigmaFeito:s.enigma,perda:s.perda||0};
    // equipamento trocado no menu depois de salvar passa a valer
    const agora=arsenal.equip;arsenal.equip=s.equip;mudarEquip(()=>arsenal.equip=agora);
    gravar();entrarAndar(feito);
  }
  function entrarAndar(feito){
    const m=gerar(corrida.semente,andar);m.nBase=m.itens.length;corrida.exp=m;
    Object.assign(corrida,{abertos:[],enigmaFeito:false,perda:0},feito);
    MW=NX*TS;MH=NY*TS;
    limparArena();
    const s=m.salas[0],q=centro(s.x+(s.w>>1),s.y+(s.h>>1));
    p.x=p.ox=q.x;p.y=p.oy=q.y;p.dir=-Math.PI/2;
    (p.servos||[]).forEach((v,i)=>{v.x=v.ox=q.x+(i-1)*30;v.y=v.oy=q.y+30});
    if(emGrupo())coop.herois.slice(1).forEach((h,i)=>{h.x=q.x+(i?40:-40);h.y=q.y+20;h.ox=h.oy=undefined;h.rastro=[];h.inv=1;if(h.hp<=0)h.hp=Math.round(h.max*.5)});
    povoar(m);rondas(m);
    for(const q of m.itens)if(q.k==='bau'&&corrida.abertos.includes(chaveBau(q)))q.fora=true;
    if(corrida.enigmaFeito){m.enigma.feito=true;for(const q of m.itens){if(q.preso)q.preso=false;if(q.k==='braseiro')q.aceso=true;if(q.k==='alavanca')q.puxada=true}}
    p.max-=corrida.perda;p.hp=Math.min(p.hp,p.max);
    fluxo.t=0;fluxo.d=null;aviso=2.5;revelar();salvarAndar();anotar();jogar();
  }
  function povoar(m){
    // armadilhas e barris em algumas salas e corredores
    const r=acaso(corrida.semente+5);
    for(const s of m.salas){
      if(['entrada','descanso','mercador','tesouro','guardiao','enigma'].includes(s.tipo))continue;
      for(let n=0,postos=0;n<30&&postos<(andar<5?2:3);n++){
        const i=s.x+2+Math.floor(r()*(s.w-4)),j=s.y+2+Math.floor(r()*(s.h-4));
        if(tile(i,j)!==1)continue;const c=centro(i,j);
        if(m.itens.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<90))continue;
        perigos.push(postos?{k:'barril',x:c.x,y:c.y,r:16,pavio:0}:{k:'espinhos',x:c.x,y:c.y,r:36,t:r()*1.5,ciclo:0});postos++;
      }
    }
    if(m.gv>=2){
      const corredor=[];for(let j=1;j<NY-1;j++)for(let i=1;i<NX-1;i++)if(tile(i,j)===1&&!salaEm((i+.5)*TS,(j+.5)*TS))corredor.push([i,j]);
      for(let n=0,postos=0;n<60&&postos<(andar<5?4:6)&&corredor.length;n++){
        const [i,j]=corredor[Math.floor(r()*corredor.length)],c=centro(i,j);
        if(perigos.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<300)||m.portas.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<120))continue;
        perigos.push({k:'espinhos',x:c.x,y:c.y,r:36,t:r()*1.5,ciclo:0});postos++;
      }
    }
  }
  function lugar(s,longeDe){
    for(let n=0;n<40;n++){
      const i=s.x+1+Math.floor(Math.random()*(s.w-2)),j=s.y+1+Math.floor(Math.random()*(s.h-2)),c=centro(i,j);
      if(tile(i,j)===1&&dist(c,longeDe)>200)return c;
    }
    return centro(s.x+(s.w>>1),s.y+(s.h>>1));
  }
  // os monstros de uma sala só aparecem quando alguém entra nela
  function ativar(s){
    s.ativada=true;
    if(['entrada','descanso','mercador','enigma'].includes(s.tipo))return;
    // o monstro do andar aparece em dobro; os dos andares anteriores completam
    const doAndar=DO_ANDAR[andar-1],antes=andar>1?DO_ANDAR[andar-2]:'saltador';
    const base=['brasa',doAndar,antes,doAndar,andar>1?'vespa':'brasa',andar>3?'couraca':'brasa',...extrasDoAndar()].sort(()=>Math.random()-.5);
    const por=(tipo)=>{const c=lugar(s,p),e=criar(tipo,c.x,c.y);e.ox=c.x;e.oy=c.y;inimigos.push(e);return e};
    if(s.tipo==='guardiao'){
      elite();const e=inimigos[inimigos.length-1],c=lugar(s,p);Object.assign(e,{x:c.x,y:c.y,ox:c.x,oy:c.y,guardiao:true});e.hp=e.max=Math.round(e.max*1.6);
      for(let i=0;i<4;i++)por(base[i%base.length]);
      texto(e.x,e.y-50,'O Guardião desperta','#ff8fa0');return;
    }
    const n=(s.tipo==='tesouro'?3:3+Math.floor(Math.random()*3))+Math.floor(andar/4);
    // emboscada: os monstros esperavam do lado de dentro da porta e saem já perto de você
    if(s.tipo!=='tesouro'&&!s.apagada&&Math.random()<.22){
      for(let i=0;i<n;i++){let c=null;for(let k=0;k<30&&!c;k++){const i_=s.x+1+Math.floor(Math.random()*(s.w-2)),j_=s.y+1+Math.floor(Math.random()*(s.h-2)),q=centro(i_,j_),dd=dist(q,p);if(tile(i_,j_)===1&&dd>110&&dd<240)c=q}
        if(!c)c=lugar(s,p);const e=criar(base[i%base.length],c.x,c.y);e.ox=c.x;e.oy=c.y;e.nasce=.25;inimigos.push(e)}
      texto(p.x,p.y-60,'Emboscada!','#e5586e');tremor=Math.max(tremor,.2);bip(140,.25,'sawtooth',.06);return;
    }
    // os outros estavam ali o tempo todo: alguns dormem (no escuro, quase todos)
    const sono=s.apagada?.7:.45;
    for(let i=0;i<n;i++){const e=por(base[i%base.length]);if(Math.random()<sono&&e.tipo!=='fenda'){e.sono=true;e.dorme=1e9;e.nasce=0}}
  }
  // ---------- quem mora na masmorra: dorme, patrulha, acorda com barulho ----------
  const MELEE=new Set(['brasa','saltador','sanguessuga','badalo','livro','fenda','fole','escudeiro','gosma','toupeira']);
  function acordar(e,atraso=0){
    if(!e.sono)return;if(atraso>0){if(!(e.acordaEm>0))e.acordaEm=atraso;return}
    e.sono=false;e.dorme=0;e.acordaEm=0;e.t=rnd(.5,1.1);texto(e.x,e.y-e.r-26,'!','#ffd166');
    for(const q of inimigos)if(q!==e&&q.sono&&dist(q,e)<320)acordar(q,rnd(.3,1.2)); // acorda os vizinhos aos poucos
  }
  function morador(e,dt){
    if(e.sono){
      if(e.acordaEm>0){e.acordaEm-=dt;if(e.acordaEm<=0){e.acordaEm=0;acordar(e)}return e.sono}
      let ok=e.flash>0;
      for(const h of vivosH()){if(ok)break;const d=dist(h,e);
        if(d<150&&!(h.esq>0&&d>90))ok=true; // chegou perto demais
        else if(d<330&&h.corte>0&&ve(e,h))ok=true; // barulho de luta por perto
        else if(d<470&&inimigos.some(q=>q!==e&&!q.sono&&q.flash>0&&dist(q,e)<320))ok=true;
      }
      if(ok)acordar(e);
      e.x=e.ox??e.x;e.y=e.oy??e.y;return e.sono;
    }
    if(e.ronda&&!e.caca){
      for(const h of vivosH()){const d=dist(h,e);if(d<160||(d<430&&ve(e,h))||e.flash>0){e.caca=true;texto(e.x,e.y-e.r-26,'!','#ffd166');for(const q of inimigos)if(q.ronda&&q!==e&&dist(q,e)<240)q.caca=true;break}}
      if(e.caca)return false;
      const r=e.ronda,k=r.pts[r.i],c=centro(k%NX,k/NX|0),ang=Math.atan2(c.y-e.y,c.x-e.x);
      e.x+=Math.cos(ang)*e.vel*.5*dt;e.y+=Math.sin(ang)*e.vel*.5*dt;e.ang=ang;
      if(Math.hypot(c.x-e.x,c.y-e.y)<14){r.i+=r.d;if(r.i>=r.pts.length||r.i<0){r.d*=-1;r.i+=2*r.d;r.i=Math.max(0,Math.min(r.pts.length-1,r.i))}}
      return true;
    }
    if(e.cacador){ // o caçador fareja: se ficou longe demais, reaparece mais perto, fora da vista
      e.fareja=(e.fareja||0)-dt;
      if(e.fareja<=0){e.fareja=7;const h=maisPertoDe(e);if(dist(h,e)>1300){const c=pontoLonge(700,1000);if(c){e.x=e.ox=c.x;e.y=e.oy=c.y}}}
    }
    return false;
  }
  // caminho por tiles entre dois pontos (para as patrulhas)
  function caminho(a,b){
    const N=NX*NY,ant=new Int32Array(N).fill(-1),t=mapa().t,fila=[a];ant[a]=a;
    for(let n=0;n<fila.length;n++){const k=fila[n];if(k===b)break;for(const v of [1,-1,NX,-NX]){const q=k+v;if(q>=0&&q<N&&ant[q]<0&&t[q]===1){ant[q]=k;fila.push(q)}}}
    if(ant[b]<0)return null;const l=[];for(let k=b;k!==a;k=ant[k])l.push(k);l.push(a);return l.reverse();
  }
  function pontoLonge(min,max){
    const t=mapa().t;
    for(let n=0;n<200;n++){const k=Math.floor(Math.random()*t.length);if(t[k]!==1)continue;const c=centro(k%NX,k/NX|0);
      const d=Math.min(...vivosH().map(h=>dist(h,c)));if(d<min||d>max)continue;if(vivosH().some(h=>ve(h,c)))continue;if(!livre(c.x,c.y,22))continue;return c}
    return null;
  }
  const meioS=s=>centro(s.x+(s.w>>1),s.y+(s.h>>1));
  function rondas(m){
    if(coop.papel==='convidado')return;
    const comb=m.salas.filter(s=>!['entrada','descanso','mercador','enigma','guardiao'].includes(s.tipo)),ini=meioS(m.salas[0]);
    const n=Math.min(5,2+Math.floor(andar/3));
    for(let g=0,tent=0;g<n&&tent<30;tent++){
      const A=comb[Math.floor(Math.random()*comb.length)],B=comb[Math.floor(Math.random()*comb.length)];if(!A||A===B)continue;
      const qa=meioS(A),qb=meioS(B);if(dist(qa,ini)<700&&dist(qb,ini)<700)continue;
      const l=caminho((qa.y/TS|0)*NX+(qa.x/TS|0),(qb.y/TS|0)*NX+(qb.x/TS|0));if(!l||l.length<8)continue;
      const pts=l.filter((k,i)=>i%2===0||i===l.length-1);
      const meioK=pts[pts.length>>1],c=centro(meioK%NX,meioK/NX|0);if(dist(c,ini)<650)continue;
      const tipos=['brasa',DO_ANDAR[andar-1],andar>1?'vespa':'brasa'];
      const q=1+(Math.random()<.5?1:0);
      for(let i=0;i<q;i++){const e=criar(tipos[(g+i)%tipos.length],c.x+i*26,c.y+i*10);e.ox=e.x;e.oy=e.y;e.nasce=0;e.ronda={pts,i:pts.length>>1,d:i?-1:1};inimigos.push(e)}
      g++;
    }
  }
  // ---------- o caçador do andar ----------
  function cacador(m,dt){
    if(coop.papel==='convidado'||m.cacador||m.pronto)return;
    m.tAndar=(m.tAndar||0)+dt;if(m.tAndar<360)return;
    const c=pontoLonge(900,1600)||pontoLonge(600,2400);if(!c)return;
    m.cacador=true;const e=criar('couraca',c.x,c.y);
    Object.assign(e,{cacador:true,elite:true,ox:c.x,oy:c.y,nasce:0});e.hp=e.max=e.max*3.2;e.dano*=1.3;e.vel*=1.15;e.r*=1.3;e.xp*=4;inimigos.push(e);
    texto(p.x,p.y-70,'Algo está caçando você...','#e5586e');bip(70,.6,'sawtooth',.06);
  }
  function cacadorCaiu(e){
    const m=mapa();if(!m)return;m.itens.push({k:'bau',tipo:'raro',...vago(e.x,e.y)});
    texto(e.x,e.y-60,'O Caçador caiu!','#ffd166');
  }
  // ---------- cercar: com 3 ou mais por perto, um segura e os outros dão a volta ----------
  const cerco={t:-1};
  const VAGAS=[2.1,-2.1,Math.PI,1.15,-1.15,2.7,-2.7];
  function flanco(e,al,a,d){
    if(e.boss||e.obj||!MELEE.has(e.tipo)||e.sono||(e.ronda&&!e.caca))return a;
    if(cerco.t!==tempo){cerco.t=tempo;
      for(const q of inimigos)q._vaga=undefined;
      for(const h of vivosH()){
        const l=inimigos.filter(q=>!q.boss&&!q.obj&&q.hp>0&&MELEE.has(q.tipo)&&!q.sono&&!(q.ronda&&!q.caca)&&!(q.nasce>0)&&maisPertoDe(q)===h&&dist(q,h)<450).sort((x,y)=>dist(x,h)-dist(y,h));
        if(l.length<3)continue;const aF=Math.atan2(l[0].y-h.y,l[0].x-h.x);
        l.forEach((q,i)=>{if(i)q._vaga=aF+VAGAS[(i-1)%VAGAS.length]});
      }
    }
    if(e._vaga===undefined||d<70||e._ataca>tempo)return a;
    const pt={x:al.x+Math.cos(e._vaga)*85,y:al.y+Math.sin(e._vaga)*85};
    if(Math.hypot(pt.x-e.x,pt.y-e.y)<30){e._ataca=tempo+2.5;return a} // chegou ao lado ou atrás: agora ataca de lá
    if(!livre(pt.x,pt.y,Math.min(e.r,20)))return a;
    return Math.atan2(pt.y-e.y,pt.x-e.x);
  }
  const noEscuro=()=>{const m=mapa();if(!m||!p)return false;const s=salaEm(p.x,p.y);return !!(s&&s.apagada&&!m.itens.some(q=>q.k==='fogareu'&&q.sala===s.id&&q.aceso))};

  // ---------- colisão ----------
  function livre(x,y,r){
    for(let j=Math.floor((y-r)/TS);j<=Math.floor((y+r)/TS);j++)for(let i=Math.floor((x-r)/TS);i<=Math.floor((x+r)/TS);i++){
      if(!solido(i,j))continue;
      const cx=clamp(x,i*TS,(i+1)*TS),cy=clamp(y,j*TS,(j+1)*TS);
      if((x-cx)**2+(y-cy)**2<r*r)return false;
    }
    return true;
  }
  // leva o corpo da última posição válida até a nova, em passos curtos, deslizando nas paredes
  function mover(o,r){
    if(o.ox===undefined){
      if(!livre(o.x,o.y,r))for(let d=12,ok=false;!ok&&d<200;d+=12)for(let k=0;k<8;k++){const x=o.x+Math.cos(k*.785)*d,y=o.y+Math.sin(k*.785)*d;if(livre(x,y,r)){o.x=x;o.y=y;ok=true;break}}
      o.ox=o.x;o.oy=o.y}
    const dx=o.x-o.ox,dy=o.y-o.oy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
    let x=o.ox,y=o.oy;
    for(let k=0;k<n;k++){
      if(livre(x+dx/n,y,r))x+=dx/n;
      if(livre(x,y+dy/n,r))y+=dy/n;
    }
    o.x=o.ox=x;o.y=o.oy=y;
  }
  const parede=(x,y)=>{if(!corrida.exp)return false;const k=tile(x/TS|0,y/TS|0);return k===0||k===3};
  function ve(a,b){
    const d=dist(a,b),n=Math.ceil(d/14);
    for(let k=1;k<n;k++){const u=k/n;if(solido((a.x+(b.x-a.x)*u)/TS|0,(a.y+(b.y-a.y)*u)/TS|0))return false}
    return true;
  }

  // ---------- caminho até o herói ----------
  const fluxo={t:0,d:null};
  function calcularFluxo(){
    const d=new Int16Array(NX*NY).fill(-1),fila=[];
    for(const h of vivosH()){const k=(h.y/TS|0)*NX+(h.x/TS|0);if(d[k]<0){d[k]=0;fila.push(k)}}
    for(let n=0;n<fila.length;n++){
      const k=fila[n];if(d[k]>60)continue;
      for(const v of [1,-1,NX,-NX]){const q=k+v;if(q>=0&&q<NX*NY&&d[q]<0&&mapa().t[q]===1){d[q]=d[k]+1;fila.push(q)}}
    }
    fluxo.d=d;
  }
  function seguir(e,dt){
    if(!fluxo.d||!e.vel)return;
    const i=e.x/TS|0,j=e.y/TS|0;let melhor=null,md=1e9;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const d=fluxo.d[(j+b)*NX+i+a];if(d>=0&&d<md){md=d;melhor=[i+a,j+b]}}
    if(!melhor)return;
    const c=centro(...melhor),ang=Math.atan2(c.y-e.y,c.x-e.x);e.x+=Math.cos(ang)*e.vel*dt;e.y+=Math.sin(ang)*e.vel*dt;
  }

  // ---------- regras do andar ----------
  let avisoPorta=0;
  function revelar(){
    const m=mapa(),ci=p.x/TS|0,cj=p.y/TS|0;
    for(let j=cj-7;j<=cj+7;j++)for(let i=ci-9;i<=ci+9;i++)if(i>=0&&j>=0&&i<NX&&j<NY&&(i-ci)**2+((j-cj)*1.25)**2<90)m.visto[j*NX+i]=1;
  }
  const salaEm=(x,y)=>{const i=x/TS|0,j=y/TS|0;return mapa().salas.find(s=>i>=s.x&&i<s.x+s.w&&j>=s.y&&j<s.y+s.h)};
  function atualizar(dt){
    const m=mapa();corrida.tempo+=dt;avisoPorta-=dt;cacador(m,dt);
    // paredes: todos voltam para dentro do mapa
    for(const h of todos()){mover(h,h.r);for(const s of h.servos||[]){if(dist(s,h)>420){s.x=s.ox=h.x;s.y=s.oy=h.y}else mover(s,s.r)}}
    for(const e of inimigos)if(!e.obj)mover(e,Math.min(e.r,22));
    tiros=tiros.filter(t=>t.meu&&t.alvo?true:!parede(t.x,t.y));
    if((fluxo.t-=dt)<=0){fluxo.t=.25;calcularFluxo()}
    revelar();
    // com o mouse parado, a mira acompanha a câmera
    if(mira&&mira.sx!==undefined){const c=foco(false),q=em3d()?R3D.noChao(mira.sx,mira.sy):{x:mira.sx+c.x-W/2,y:mira.sy+c.y-H/2};mira.x=q.x;mira.y=q.y}
    for(const h of vivosH()){const s=salaEm(h.x,h.y);
      if(s){if(h===p)s.visitada=true;if(!s.ativada&&h.x>(s.x+.8)*TS&&h.x<(s.x+s.w-.8)*TS&&h.y>(s.y+.8)*TS&&h.y<(s.y+s.h-.8)*TS)ativar(s)}}
    const perto=q=>vivosH().reduce((m,h)=>Math.min(m,dist(h,q)),1e9);
    for(const porta of m.portas){
      if(porta.aberta)continue;
      if(porta.chave==='rachada'){
        if(p.corte>0&&Math.hypot(p.x-porta.x,p.y-porta.y-TS/2)<85){
          porta.aberta=true;for(const [i,j] of [...porta.blocos,...porta.cavarDepois])m.t[j*NX+i]=1;m.versao=Math.random();
          for(const q of m.itens)if(q.oculto&&Math.hypot(q.x-porta.x,q.y-porta.y)<TS*4)q.oculto=false;
          faiscas(porta.x,porta.y+20,'#c9c0e8',30);texto(porta.x,porta.y,'Passagem secreta!','#5fd0c0');bip(160,.4,'sawtooth',.07);tremor=.3;
        }
        continue;
      }
      if(perto(porta)>p.r+62)continue;
      if(m.chaves[porta.chave]>0){
        m.chaves[porta.chave]--;porta.aberta=true;for(const [i,j] of porta.blocos)m.t[j*NX+i]=1;m.versao=Math.random();
        faiscas(porta.x,porta.y,'#ffd166',26);texto(porta.x,porta.y-40,'Porta aberta','#ffd166');bip(300,.35,'triangle',.07);tremor=.2;
      }else if(avisoPorta<=0){avisoPorta=1.6;texto(p.x,p.y-34,porta.chave==='ferro'?'Precisa da chave de ferro':'Precisa da chave do guardião','#f4ecdc');bip(120,.12)}
    }
    for(const q of m.itens){
      if(q.fora||q.oculto)continue;
      const grupo=emGrupo()&&q.k!=='mercador',d=grupo?perto(q):dist(p,q);
      if(q.k==='chave'&&perto(q)<p.r+24){q.fora=true;m.chaves[q.chave]++;texto(q.x,q.y-30,q.chave==='ferro'?'Chave de ferro':'Chave do guardião','#ffd166');bip(760,.25,'triangle',.07);faiscas(q.x,q.y,'#ffd166',14)}
      else if(q.k==='bau'){if(d<p.r+30&&!q.visto){q.visto=true;if(q.preso){texto(q.x,q.y-40,'Cofre selado: resolva o enigma','#c77dff')}else if(grupo)bauDoGrupo(q);else if(tocarBau(q))return}else if(d>p.r+70)q.visto=false}
      else if(['alavanca','placa','runa','braseiro'].includes(q.k)){
        const perto=d<p.r+(q.k==='placa'?20:24);
        if(perto&&!q.pisado){q.pisado=true;tocarEnigma(q)}else if(d>p.r+40)q.pisado=false;
      }
      else if(q.k==='fogareu'){if(!q.aceso&&d<p.r+34){q.aceso=true;faiscas(q.x,q.y,'#ff9a3d',22);texto(q.x,q.y-50,'A sala se ilumina','#ffd166')}}
      else if(q.k==='fonte'&&d<p.r+30&&p.hp<p.max){q.fora=true;for(const h of vivosH()){usar(h);cura(.6)}principal();bip(520,.3,'sine',.06)}
      else if(q.k==='mercador'){if(d<p.r+34&&!q.aberto){q.aberto=true;lojaExp(q);if(!semPausa)return}if(d>120)q.aberto=false}
      else if((q.k==='saida'||q.k==='desafio')&&emGrupo())escadaDoGrupo(q,dt);
      else if(q.k==='saida'||q.k==='desafio'){if(d<p.r+28&&!q.visto){q.visto=true;confirmarSaida(q);return}if(d>p.r+80)q.visto=false}
    }
    const en=m.enigma;
    if(en.mostra>0){ // as placas piscam na ordem certa
      const antes=en.mostra;en.mostra-=dt;const i=Math.floor((2.8-en.mostra)/.7);
      if(i!==Math.floor((2.8-antes)/.7)||antes>=2.8){const q=m.itens.find(q=>q.k==='placa'&&q.n===en.ordem[Math.min(3,i)]);if(q&&i<4){q.brilho=performance.now();bip(300+en.ordem[i]*120,.3,'triangle',.07)}}
    }
    const chefe=m.salas.find(s=>s.tipo==='guardiao');
    if(!m.pronto&&chefe.ativada&&!inimigos.some(e=>e.guardiao)){
      m.pronto=true;const c=centro(chefe.x+(chefe.w>>1),chefe.y+(chefe.h>>1));
      m.itens.push({k:'bau',tipo:andar%3===0?'lendario':'raro',...vago(c.x,c.y)},{k:'saida',...vago(c.x,c.y-120)});
      for(const q of m.itens)if(q.k==='bau'&&corrida.abertos.includes(chaveBau(q)))q.fora=true;
      if(DESAFIO_DE[andar])m.itens.push({k:'desafio',...vago(c.x-150,c.y-60)});
    }
  }
  // ---------- baús ----------
  const BAUS={
    comum:{nome:'Baú comum',cor:'#b8b2c8',chances:[70,30],ouro:25,mats:2,peca:.4},
    incomum:{nome:'Baú incomum',cor:'#7fd66b',chances:[0,75,25],ouro:40,mats:3,peca:.75},
    raro:{nome:'Baú raro',cor:'#4f9dff',chances:[0,0,80,20],ouro:60,mats:3,peca:1},
    epico:{nome:'Baú épico',cor:'#c77dff',chances:[0,0,0,80,20],ouro:90,mats:4,peca:1},
    lendario:{nome:'Baú lendário',cor:'#f2a65a',chances:[0,0,0,0,90,10],ouro:150,mats:5,peca:1},
    amaldicoado:{nome:'Baú amaldiçoado',cor:'#e5586e',chances:[0,0,0,70,30],ouro:100,mats:4,peca:1},
    secreto:{nome:'Baú secreto',cor:'#5fd0c0',chances:[0,0,0,60,40],ouro:110,mats:5,peca:1}
  };
  const soConquista=['botas_carto','amanhecer'];
  function sortearPeca(chances){
    let n=Math.random()*chances.reduce((a,b)=>a+b,0),r=0;while(n>=chances[r])n-=chances[r++];
    const pool=Object.values(ITENS).filter(i=>i.rar===r&&serve(i)&&!soConquista.includes(i.id));
    const novos=pool.filter(i=>!(i.id in arsenal.itens)),l=novos.length?novos:pool;
    return l[Math.floor(Math.random()*l.length)];
  }
  function guardar(it){
    if(it.id in arsenal.itens){const o=20*(it.rar+1);arsenal.ouro+=o;arsenal.mats[it.boss]=(arsenal.mats[it.boss]||0)+1;return{it,repetido:o}}
    arsenal.itens[it.id]=0;return{it};
  }
  function premioDoBau(tipo){
    const b=BAUS[tipo],itens=[],linhas=[];
    const ouro=Math.round(b.ouro*(1+(p.ouroExtra||0)+(p.saque?.25:0)));arsenal.ouro+=ouro;linhas.push(`+${ouro} ouro`);
    const mat=['fibra','fibra','minerio','eter'][Math.floor(Math.random()*4)];arsenal.mats[mat]=(arsenal.mats[mat]||0)+b.mats;linhas.push(`+${b.mats} ${MATS[mat]}`);
    if(tipo==='comum'&&Math.random()<.25&&coop.papel!=='convidado'){p.pocoes++;linhas.push('+1 poção')}
    if(Math.random()<b.peca+(p.saque?.15:0)){const it=sortearPeca(b.chances);if(it)itens.push(guardar(it))}
    if(tipo==='lendario'){
      const set=Object.values(ITENS).filter(i=>i.conjunto&&serve(i)&&!(i.id in arsenal.itens));
      if(set.length)itens.push(guardar(set[Math.floor(Math.random()*set.length)]));
    }
    if(tipo==='secreto'){arsenal.secretas++;arsenal.memorias++;linhas.push('+1 Memória')}
    gravar();if(arsenal.secretas>=10)conquistar('carto');
    return{itens,linhas};
  }
  function tocarBau(q){
    const b=BAUS[q.tipo];
    if(q.tipo==='raro'){
      const s=salaEm(q.x,q.y);
      if(s&&s.tipo!=='tesouro'&&(!s.ativada||inimigos.some(e=>Math.hypot(e.x-q.x,e.y-q.y)<430))){texto(q.x,q.y-40,'Protegido: derrote os monstros da sala','#8fd3ff');q.visto=false;return false}
    }
    if(q.tipo==='amaldicoado'){
      estado='pausa';
      mostrar(`<h2 style="color:${b.cor}">Baú amaldiçoado</h2><p>O prêmio é melhor, mas você perde 15% da vida máxima até o fim do andar.</p><div class="linha"><button id="nao" class="principal">Deixar fechado</button><button id="sim">Abrir</button></div>`);
      $('nao').onclick=jogar;$('sim').onclick=()=>{const x=Math.round(p.max*.15);p.max-=x;corrida.perda=(corrida.perda||0)+x;p.hp=Math.min(p.hp,p.max);abrir(q)};
      return true;
    }
    abrir(q);return true;
  }
  // em grupo o baú abre sem parar a partida, e cada jogador sorteia o próprio prêmio para a sua classe
  function bauDoGrupo(q){
    if(q.tipo==='raro'){const s=salaEm(q.x,q.y);if(s&&s.tipo!=='tesouro'&&(!s.ativada||inimigos.some(e=>Math.hypot(e.x-q.x,e.y-q.y)<430))){texto(q.x,q.y-40,'Protegido: derrote os monstros da sala','#8fd3ff');q.visto=false;return}}
    q.fora=true;q.abriu=performance.now();corrida.baus++;corrida.abertos.push(chaveBau(q));
    faiscas(q.x,q.y,BAUS[q.tipo].cor,30);texto(q.x,q.y-50,BAUS[q.tipo].nome+': um prêmio para cada um','#ffd166');
    coop.saques.push([++coop.nSaque,q.tipo]);
    avisoPremio(q.tipo,premioDoBau(q.tipo));
  }
  function avisoPremio(tipo,r){
    const l=r.itens.map(({it,repetido})=>repetido?`${it.nome} (repetido)`:it.nome);
    HUD.aviso(`${BAUS[tipo].nome}: ${[...l,...r.linhas].join(' • ')}`,r.itens.length?COR_RAR[Math.max(...r.itens.map(x=>x.it.rar))]:BAUS[tipo].cor);
  }
  let pendente=null;
  function abrir(q){
    const m=mapa();q.fora=true;q.abriu=performance.now();corrida.baus++;corrida.abertos.push(chaveBau(q));anotar();
    tela.hidden=true;estado='bau';for(const k in teclas)teclas[k]=false;mouseAtaca=false;
    const r=premioDoBau(q.tipo),raro=r.itens.reduce((a,x)=>Math.max(a,x.it.rar),0);
    bip(500+raro*90,.35,'triangle',.08);if(raro>=2)setTimeout(()=>bip(750+raro*110,.5,'sine',.07),220);
    faiscas(q.x,q.y,BAUS[q.tipo].cor,30);
    const vez={};pendente=()=>{if(pendente&&corrida.exp===m&&estado==='bau'){pendente=null;telaPremio(q.tipo,r)}};
    setTimeout(()=>pendente&&pendente(),900);
  }
  const pular=()=>pendente&&pendente();
  function telaPremio(tipo,r,depois){
    const b=BAUS[tipo];estado='pausa';
    mostrar(`<h2 style="color:${b.cor}">${b.nome}</h2><p>${r.linhas.join(' • ')}</p>
    <div class="cartas">${r.itens.map(({it,repetido})=>`<div class="it" ${corRar(it)}><b>${it.nome}</b>${etiqueta(it)}<small>${it.desc}</small>
      ${repetido?`<small>Repetido: virou ${repetido} ouro e 1 material</small>`:`${Inventario.comparacao(it.id)}<div class="linha"><button data-eq="${it.id}">Equipar</button></div>`}</div>`).join('')}</div>
    <div class="linha"><button class="principal" id="v">Continuar</button><button id="i">Inventário (I)</button></div>`);
    clicar('[data-eq]',d=>{mudarEquip(()=>equipar(d.eq));telaPremio(tipo,r,depois);$('v').focus({preventScroll:true})});
    tela.querySelectorAll('[data-eq]').forEach(x=>{if(Object.values(arsenal.equip).includes(x.dataset.eq)){x.textContent='Em uso';x.disabled=true}});
    $('v').onclick=depois||jogar;$('i').onclick=()=>telaInventario(depois?()=>telaPremio(tipo,r,depois):jogar);
    $('v').focus({preventScroll:true});
  }

  // ---------- enigmas ----------
  function resolver(){
    const m=mapa();m.enigma.feito=true;corrida.enigmaFeito=true;anotar();
    for(const q of m.itens)if(q.preso){q.preso=false;q.visto=false;faiscas(q.x,q.y,'#c77dff',30)}
    texto(p.x,p.y-44,'O cofre se abriu!','#c77dff');bip(880,.45,'triangle',.08);arsenal.memorias++;gravar();texto(p.x,p.y-62,'+1 Memória','#c77dff');
  }
  function tocarEnigma(q){
    const m=mapa(),en=m.enigma;if(en.feito)return;
    if(q.k==='braseiro'){
      const bs=m.itens.filter(i=>i.k==='braseiro');virar(bs,q.n);bip(q.aceso?620:240,.15,'triangle');
      if(bs.every(b=>b.aceso))resolver();return;
    }
    if(q.k==='runa'){if(en.mostra<=0){en.passo=0;en.mostra=2.8;texto(q.x,q.y-30,'Observe a ordem','#5fd0c0')}return}
    if(q.k==='placa'&&en.mostra>0)return;
    q.brilho=performance.now();
    if(q.n===en.ordem[en.passo]){
      en.passo++;bip(400+en.passo*130,.2,'triangle',.06);
      if(q.k==='alavanca')q.puxada=true;
      if(en.passo===en.ordem.length)resolver();
    }else{
      en.passo=0;bip(110,.3,'sawtooth',.06);texto(q.x,q.y-30,'Ordem errada','#e5586e');
      for(const a of m.itens)if(a.k==='alavanca')a.puxada=false;
    }
  }
  const DICA_ENIGMA={alavancas:'Puxe as alavancas na ordem das pedras coloridas',placas:'Pise na runa, observe e repita a ordem nas placas',braseiros:'Acenda os quatro braseiros. Cada toque vira também os vizinhos'};

  // ---------- comerciante ----------
  function lojaExp(q){
    if(!q.oferta){
      const r=andar<4?1:andar<7?2:3;
      q.oferta=Object.values(ITENS).filter(i=>i.rar===r&&serve(i)&&!soConquista.includes(i.id)&&!(i.id in arsenal.itens)&&i.esp!=='habilidade'&&i.esp!=='companheiro').sort(()=>Math.random()-.5).slice(0,3).map(i=>i.id);
    }
    if(coop.papel==='convidado')estado='pausa';else pausaDeMenu();
    const preco=it=>[40,90,180,320,500,800][it.rar];
    mostrar(`<h2>Comerciante</h2><p>Seu ouro: ${arsenal.ouro}</p>
    <div class="cartas">${q.oferta.map(id=>{const it=ITENS[id],tem=id in arsenal.itens;return `<div class="it" ${corRar(it)}><b>${it.nome}</b>${etiqueta(it)}<small>${it.desc}</small>${tem?'<small>Já é seu</small>':Inventario.comparacao(id)+`<div class="linha"><button data-compra="${id}" ${arsenal.ouro<preco(it)?'disabled':''}>Comprar: ${preco(it)} ouro</button></div>`}</div>`}).join('')}</div>
    <div class="linha"><button id="poc" ${arsenal.ouro<40?'disabled':''}>Poção: 40 de ouro</button><button id="afiar" ${arsenal.ouro<120?'disabled':''}>Pedra de afiar (+4 de dano): 120 de ouro</button></div>
    <button class="principal" id="v">Sair</button>`);
    const pagar=(v,f)=>{arsenal.ouro-=v;gravar();f();lojaExp(q)};
    clicar('[data-compra]',d=>pagar(preco(ITENS[d.compra]),()=>{arsenal.itens[d.compra]=0;gravar()}));
    const conv=coop.papel==='convidado'; // o convidado avisa o anfitrião, que guarda o herói dele
    $('poc').onclick=()=>pagar(40,()=>conv?meu.cp[0]++:p.pocoes++);$('afiar').onclick=()=>pagar(120,()=>conv?meu.cp[1]++:p.dano+=4);
    $('v').onclick=jogar;$('v').focus({preventScroll:true});
  }

  // ---------- saída, chefe e próximo andar ----------
  // em grupo a escada e o chefe só avançam com todos vivos parados na frente dela por 3 segundos
  function escadaDoGrupo(q,dt){
    const vivos=vivosH(),aqui=vivos.filter(h=>dist(h,q)<110).length;
    if(!aqui){q.espera=0;q.fala=0;return}
    const id=q.k==='desafio'?DESAFIO_DE[andar]:CHEFE_DE[andar],def=id&&BOSSES[id];
    q.fala=(q.fala||0)-dt;
    if(aqui<vivos.length){q.espera=0;if(q.fala<=0){q.fala=1.2;texto(q.x,q.y-60,`Esperando todos aqui: ${aqui}/${vivos.length}`,'#f4ecdc')}return}
    q.espera=(q.espera||0)+dt;
    if(q.fala<=0){q.fala=1;texto(q.x,q.y-60,`${def?'Chefe: '+def.nome:'Subindo'} em ${Math.max(1,Math.ceil(3-q.espera))}…`,'#ffd166')}
    if(q.espera>=3){q.espera=0;if(semPausa)jogar();def?enfrentarChefe(id,q.k==='desafio'):subir()}
  }
  function confirmarSaida(q){
    const id=q.k==='desafio'?DESAFIO_DE[andar]:CHEFE_DE[andar],def=id&&BOSSES[id];
    const faltam=mapa().itens.filter(i=>i.k==='bau'&&!i.fora&&!i.oculto).length;
    estado='pausa';
    mostrar(`<h2>${def?def.nome:'Escada para o andar '+(andar+1)}</h2>
    <p>${q.k==='desafio'?'Desafio opcional: um chefe mais forte que o andar. Vencendo, você ganha um baú lendário.':def?'O chefe do andar espera na arena. Depois de entrar, não dá para voltar.':'Você não poderá voltar a este andar.'}${faltam?` Ainda há ${faltam} ${faltam===1?'baú fechado':'baús fechados'} neste andar.`:''}</p>
    <div class="linha"><button class="principal" id="nao">Ainda não</button><button id="sim">${def?'Enfrentar':'Subir'}</button></div>`);
    $('nao').onclick=jogar;
    $('sim').onclick=()=>def?enfrentarChefe(id,q.k==='desafio'):subir();
    $('nao').focus({preventScroll:true});
  }
  function enfrentarChefe(id,opcional){
    corrida.opcional=opcional;corrida.exp=null;MW=W;MH=H;mapaGrande=false;
    entrarBoss(id);for(const h of todos()){h.ox=h.oy=undefined;h.y=H-90;(h.servos||[]).forEach(v=>{v.ox=v.oy=undefined;v.x=h.x;v.y=h.y})}
    cam3p.yaw=-Math.PI/2; // a câmera começa de frente para o chefe
    jogar();
  }
  function depoisDoChefe(b){
    if(b.id==='rainha'){
      arsenal.venceu=true;gravar();apagar();if(!corrida.usouPocao)conquistar('coroa');
      fim(true);return;
    }
    if(corrida.opcional){
      corrida.opcional=false;corrida.baus++;estado='pausa';
      telaPremio('lendario',premioDoBau('lendario'),subir);return;
    }
    subir();
  }
  function subir(){
    estado='escolha';if(emGrupo())abrirEscolhaGrupo();
    const op=MELHORIAS.map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,3);
    mostrar(`<h2>Andar ${andar} conquistado</h2><p>+1 Memória. Escolha uma melhoria para o resto da expedição.</p><div class="cartas">${op.map(i=>{const [n,d]=melhoriaTexto(i,MELHORIAS[i]);return `<button data-i="${i}">${n}<small>${d}</small></button>`}).join('')}</div>`);
    arsenal.memorias++;gravar();
    clicar('[data-i]',d=>{
      const i=+d.i;MELHORIAS[i][2](p);if(i!==6)(p.melhorias=p.melhorias||[]).push(i);
      p.max+=corrida.perda||0; // a maldição acaba no fim do andar
      p.hp=Math.min(p.max,p.hp+curaDe(p.max*.4));
      const seguir=()=>{andar++;if(andar>=6&&!corrida.usouPocao)conquistar('firme');entrarAndar()};
      if(emGrupo()){coop.depois=seguir;coop.minhaFeita=true;mostrar('<h2>Escolha feita</h2><p id="falta"></p>');atualizarEspera();return}
      seguir();
    });
  }
  // continuar só existe para quem não morreu
  const morreu=()=>apagar();

  function sair(){MW=W;MH=H;mapaGrande=false}

  // ---------- câmera e desenho ----------
  const cam={x:0,y:0,m:null};
  function foco(anda=true){
    const m=mapa();
    if(cam.m!==m){cam.m=m;cam.x=p.x;cam.y=p.y}
    else if(anda){cam.x+=(p.x-cam.x)*.18;cam.y+=(p.y-cam.y)*.18}
    return cam;
  }
  let mapaGrande=false;
  const alternarMapa=()=>mapaGrande=!mapaGrande;
  const CORES={entrada:'#6a6472',salao:'#726b78',biblioteca:'#7a5436',prisao:'#7a5a44',cripta:'#56606a',caverna:'#55483f',templo:'#8a7f98',tesouro:'#8a6e34',descanso:'#6f503c',mercador:'#6e4a2f',guardiao:'#7d4a5c'};
  function desenharMinimapa(){
    const m=mapa(),k=mapaGrande?9:3,w=NX*k,h=NY*k,x0=mapaGrande?(W-w)/2:W-w-10,y0=mapaGrande?(H-h)/2+10:42;
    g.fillStyle='rgba(14,11,31,.82)';g.fillRect(x0-4,y0-4,w+8,h+8);g.strokeStyle='#6a5a3a';g.lineWidth=2;g.strokeRect(x0-4,y0-4,w+8,h+8);
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
      const c=j*NX+i;if(!m.visto[c]||!m.t[c])continue;
      g.fillStyle=m.t[c]===3?'#ffd166':m.t[c]===2?'#3a3350':'#a9a1bd';g.fillRect(x0+i*k,y0+j*k,k,k);
    }
    const marca=(q,cor,t=k+2)=>{if(!m.visto[(q.y/TS|0)*NX+(q.x/TS|0)])return;g.fillStyle=cor;g.fillRect(x0+q.x/TS*k-t/2,y0+q.y/TS*k-t/2,t,t)};
    const COR={chave:'#ffd166',fonte:'#4f9dff',mercador:'#9be15d',saida:'#5fd0c0',desafio:'#e5586e'};
    for(const q of m.itens)if(!q.fora&&!q.oculto&&(q.k==='bau'||COR[q.k]))marca(q,q.k==='bau'?BAUS[q.tipo].cor:COR[q.k]);
    for(const e of inimigos)marca(e,'#e5586e',e.guardiao?k+4:k);
    marca(p,'#ffffff',k+3);
    if(mapaGrande){
      for(const s of m.salas)if(s.visitada)escrever(NOME[s.tipo],x0+(s.x+s.w/2)*k,y0+(s.y+s.h/2)*k,13,'#f4ecdc','center');
      escrever('Toque no mapa ou aperte M para fechar',W/2,y0+h+22,13,'#f4ecdc','center');
    }
  }
  function cliqueNoMapa(x,y){ // o canto do minimapa abre e fecha o mapa grande
    if(!corrida.exp)return false;
    if(mapaGrande||(x>W-NX*3-14&&y>38&&y<42+NY*3+4)){alternarMapa();return true}
    return false;
  }
  function desenharHud(){
    const m=mapa();
    escrever(`Chaves: ${m.chaves.ferro} de ferro, ${m.chaves.guardiao} do guardião`,590,temClasse()?52:23,13,'#ffd166');
    const s=salaEm(p.x,p.y);if(s)escrever(NOME[s.tipo],18,54,14,'#f4ecdc');
    if(s?.tipo==='enigma'&&!m.enigma.feito)escrever(DICA_ENIGMA[m.enigma.tipo],W/2,H-52,14,'#c77dff','center');
    desenharMinimapa();
  }
  // versão 2D (quando o visual 3D está desligado)
  function desenhar2D(){
    const m=mapa(),f=foco();
    g.save();g.translate(W/2-f.x,H/2-f.y);
    const i0=Math.max(0,(f.x-W/2)/TS|0),i1=Math.min(NX-1,(f.x+W/2)/TS|0+1),j0=Math.max(0,(f.y-H/2)/TS|0),j1=Math.min(NY-1,(f.y+H/2)/TS|0+1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const k=m.t[j*NX+i];if(!k)continue;
      const s=salaEm((i+.5)*TS,(j+.5)*TS);
      g.fillStyle=k===3?'#8a5a2b':s?CORES[s.tipo]:'#5a5466';g.fillRect(i*TS,j*TS,TS-1,TS-1);
      if(k===2){g.fillStyle='#2c2738';g.fillRect(i*TS+7,j*TS+7,TS-15,TS-15)}
    }
    const COR={chave:'#ffd166',fonte:'#4f9dff',mercador:'#9be15d',saida:'#5fd0c0',desafio:'#e5586e'};
    for(const q of m.itens){
      if(q.fora||q.oculto)continue;
      const agora=performance.now(),brilha=q.brilho&&agora-q.brilho<500;
      if(q.k==='bau'){circulo(q.x,q.y,16,BAUS[q.tipo].cor)}
      else if(q.k==='alavanca'){circulo(q.x,q.y,13,CORES_ENIGMA[q.n]);g.fillStyle='#f4ecdc';g.fillRect(q.x-3,q.y-(q.puxada?2:26),6,26)}
      else if(q.k==='pista'){circulo(q.x,q.y,9,CORES_ENIGMA[q.n])}
      else if(q.k==='placa'){g.globalAlpha=brilha?1:.45;g.fillStyle=CORES_ENIGMA[q.n];g.fillRect(q.x-20,q.y-20,40,40);g.globalAlpha=1}
      else if(q.k==='runa'){circulo(q.x,q.y,14,'#c77dff')}
      else if(q.k==='braseiro'||q.k==='fogareu'){circulo(q.x,q.y,15,q.aceso?'#ff9a3d':'#3a3350')}
      else circulo(q.x,q.y,16,COR[q.k]);
      const nome=rotuloDe(q);if(nome)escrever(nome,q.x,q.y+34,13,'#f4ecdc','center');
    }
    g.restore();
  }
  const rotuloDe=q=>q.k==='bau'?(q.preso?'Cofre selado':BAUS[q.tipo].nome):q.k==='saida'?(CHEFE_DE[andar]?'Sala do chefe':'Escada'):q.k==='desafio'?'Desafio: '+BOSSES[DESAFIO_DE[andar]].nome:{chave:'Chave',fonte:'Fonte',mercador:'Comerciante',runa:'Runa'}[q.k];
  function rotulos(diz){
    const m=mapa();
    for(const q of m.itens){
      if(q.fora||q.oculto||dist(p,q)>330)continue;
      const nome=rotuloDe(q);if(nome)diz(nome,q.x,q.y+34,0,13,q.k==='bau'?BAUS[q.tipo].cor:'#f4ecdc');
    }
    for(const q of m.portas)if(!q.aberta&&dist(p,q)<(q.chave==='rachada'?150:300))diz(q.chave==='rachada'?'Parede rachada: golpeie':q.chave==='ferro'?'Porta de ferro':'Porta do guardião',q.x,q.y,86,13,'#ffd166');
  }
  // ---------- dados para a interface em tela cheia ----------
  const visto=q=>mapa().visto[(q.y/TS|0)*NX+(q.x/TS|0)];
  function objetivo(){
    const m=mapa();if(!m)return null;
    const sala=m.salas.find(s=>s.tipo==='guardiao'),porta=m.portas.find(q=>q.chave==='guardiao'&&!q.aberta);
    const se=q=>q&&visto(q)?{x:q.x,y:q.y}:null,meio=s=>({x:(s.x+s.w/2)*TS,y:(s.y+s.h/2)*TS});
    let texto,alvo=null;
    if(m.pronto){texto=CHEFE_DE[andar]?'Entre na sala do chefe':'Suba pela escada';alvo=se(m.itens.find(q=>q.k==='saida'))}
    else if(sala.ativada)texto='Derrote o guardião do andar';
    else if(porta&&!m.chaves.guardiao){texto='Ache a chave do guardião';alvo=se(m.itens.find(q=>q.k==='chave'&&q.chave==='guardiao'&&!q.fora))}
    else if(porta){texto='Abra a porta do guardião';alvo=se(porta)}
    else{texto='Chegue à sala do guardião';alvo=se(meio(sala))}
    const s=salaEm(p.x,p.y);
    return{texto,alvo,sala:s?NOME[s.tipo]:'',ferro:m.chaves.ferro,guardiao:m.chaves.guardiao,baus:m.baus||corrida.baus||0,
      dica:s?.tipo==='enigma'&&!m.enigma.feito?DICA_ENIGMA[m.enigma.tipo]:''};
  }
  // mapa: no canto mostra o entorno do herói; grande mostra o andar inteiro
  const MARCA={chave:'#ffd166',fonte:'#4f9dff',mercador:'#9be15d',saida:'#5fd0c0',desafio:'#e5586e'};
  function miniMapa(x,w,h,grande){
    const m=mapa();x.clearRect(0,0,w,h);if(!m)return;
    const k=grande?Math.min(w/NX,h/NY):w/26,ox=grande?(w-NX*k)/2:w/2-p.x/TS*k,oy=grande?(h-NY*k)/2:h/2-p.y/TS*k;
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
      const c=j*NX+i;if(!m.visto[c]||!m.t[c])continue;
      x.fillStyle=m.t[c]===3?'#ffd166':m.t[c]===2?'#2c2634':'#8d849a';x.fillRect(ox+i*k,oy+j*k,k+.6,k+.6);
    }
    const marca=(q,cor,t)=>{if(!visto(q))return;x.fillStyle='#100c17';x.fillRect(ox+q.x/TS*k-t/2-1,oy+q.y/TS*k-t/2-1,t+2,t+2);x.fillStyle=cor;x.fillRect(ox+q.x/TS*k-t/2,oy+q.y/TS*k-t/2,t,t)};
    const t=Math.max(4,k*1.1);
    for(const q of m.itens)if(!q.fora&&!q.oculto&&(q.k==='bau'||MARCA[q.k]))marca(q,q.k==='bau'?BAUS[q.tipo].cor:MARCA[q.k],t);
    for(const e of inimigos)marca(e,'#ff5468',e.guardiao?t*1.6:t*.8);
    x.save();x.translate(ox+p.x/TS*k,oy+p.y/TS*k);x.rotate((p.dir||0)+Math.PI/2);const r=Math.max(6,k*1.2);
    x.beginPath();x.moveTo(0,-r);x.lineTo(r*.7,r*.7);x.lineTo(0,r*.3);x.lineTo(-r*.7,r*.7);x.closePath();x.fillStyle='#5fd0ff';x.strokeStyle='#06101a';x.lineWidth=2;x.stroke();x.fill();x.restore();
    if(grande){x.font='700 13px Alegreya,sans-serif';x.textAlign='center';x.fillStyle='#fff';x.strokeStyle='rgba(10,7,22,.9)';x.lineWidth=3;
      for(const s of m.salas)if(s.visitada){const a=ox+(s.x+s.w/2)*k,c=oy+(s.y+s.h/2)*k;x.strokeText(NOME[s.tipo],a,c);x.fillText(NOME[s.tipo],a,c)}}
  }
  const mapaAberto=()=>mapaGrande;
  // convidado: anda no mapa dele mesmo, com as mesmas paredes
  const passo=(o,r)=>mover(o,r);
  return{morador,flanco,cacadorCaiu,noEscuro,lojaExp,passo,avisoPremio,iniciarGrupo,mapaDoGrupo,revelarConvidado,objetivo,miniMapa,mapaAberto,TS,BAUS,CHEFE_DE,DESAFIO_DE,CORES_ENIGMA,construir,mudarEquip,pular,premioDoBau,iniciar,continuar,ler,morreu,depoisDoChefe,subir,gerar,atualizar,sair,ve,seguir,parede,livre,foco,desenharHud,desenhar2D,rotulos,alternarMapa,cliqueNoMapa,salaEm,NOME,CORES};
})();
