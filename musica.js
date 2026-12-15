"use strict";
// Música e efeitos gerados pelo navegador (sem arquivos de áudio).
// Só escuta o estado do jogo, então funciona igual para anfitrião e convidados.
const Musica=(()=>{
  let saida=null,ruidoBuf=null,passo=0,proximo=0,faixaAtual='';
  const nota=n=>440*Math.pow(2,(n-69)/12);
  function preparar(){
    ac=ac||new AudioContext();
    if(saida)return;
    saida=ac.createGain();saida.gain.value=0;saida.connect(ac.destination);
    ruidoBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const d=ruidoBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  function tom(freq,quando,dur,tipo,vol,destino,fim){
    const o=ac.createOscillator(),a=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(freq,quando);
    if(fim)o.frequency.exponentialRampToValueAtTime(fim,quando+dur);
    a.gain.setValueAtTime(.0001,quando);a.gain.exponentialRampToValueAtTime(vol,quando+Math.min(.03,dur/4));a.gain.exponentialRampToValueAtTime(.0001,quando+dur);
    o.connect(a).connect(destino||ac.destination);o.start(quando);o.stop(quando+dur+.02);
  }
  function ruido(quando,dur,vol,corte,tipo='lowpass',destino){
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=ruidoBuf;f.type=tipo;f.frequency.value=corte;
    a.gain.setValueAtTime(vol,quando);a.gain.exponentialRampToValueAtTime(.0001,quando+dur);
    s.connect(f).connect(a).connect(destino||ac.destination);s.start(quando,Math.random()*.5);s.stop(quando+dur+.02);
  }

  // ---------- música ----------
  const MENOR=[0,2,3,5,7,8,10],FRIGIO=[0,1,3,5,7,8,10],DORICO=[0,2,3,5,7,9,10],HARMONICO=[0,2,3,5,7,8,11];
  // nota base, escala, batidas por minuto, timbre da melodia
  const ANDARES=[[45,DORICO,76,'triangle'],[43,MENOR,70,'sine'],[41,FRIGIO,72,'triangle'],[47,DORICO,80,'sine'],[40,FRIGIO,84,'square'],
    [46,MENOR,68,'sine'],[42,HARMONICO,72,'triangle'],[48,DORICO,88,'triangle'],[44,HARMONICO,82,'square'],[38,FRIGIO,90,'triangle']];
  const PROGRESSAO=[0,0,5,3,0,6,5,4];
  function faixa(){
    if(estado==='menu'||!p)return{id:'menu',base:45,escala:MENOR,bpm:64,timbre:'sine'};
    const[base,escala,bpm,timbre]=ANDARES[(andar-1)%10];
    if(inimigos.some(e=>e.boss))return{id:'chefe'+andar,base:base-2,escala:HARMONICO,bpm:132,timbre:'square',chefe:true};
    return{id:'andar'+andar,base,escala,bpm,timbre,luta:inimigos.some(e=>!e.obj&&e.hp>0)};
  }
  const grau=(f,i)=>f.base+f.escala[((i%7)+7)%7]+12*Math.floor(i/7);
  function tocarPasso(f,i,t,dur){
    const compasso=Math.floor(i/8)%8,b=i%8,raiz=PROGRESSAO[compasso];
    if(b===0)for(const g of [0,2,4])tom(nota(grau(f,raiz+g)+12),t,dur*8,'sine',.035,saida);          // acorde de fundo
    if(f.chefe){
      tom(nota(grau(f,raiz)-12),t,dur*.9,'sawtooth',b%2?.035:.07,saida);
      if(b%4===0)tom(120,t,.14,'sine',.28,saida,40);
      if(b%4===2)ruido(t,.1,.1,2500,'highpass',saida);
    }else{
      if(b===0||b===4)tom(nota(grau(f,raiz)-12),t,dur*3.5,'triangle',.08,saida);
      if(f.luta&&b%4===0)tom(100,t,.12,'sine',.14,saida,45);
      if(f.luta&&b%2===1)ruido(t,.05,.025,5000,'highpass',saida);
    }
    // melodia: desenho fixo por trecho, para soar como tema e não como sorteio
    const DESENHO=[0,null,4,2,null,7,null,4,2,null,5,4,null,2,1,null];
    const m=DESENHO[(i+(compasso>3?5:0))%16];
    if(m!==null&&(f.chefe||f.luta||i%2===0))tom(nota(grau(f,raiz+m)+24),t,dur*(f.chefe?1:2.2),f.timbre,f.timbre==='square'?.018:.04,saida);
  }
  function tocarMusica(){
    const t=ac.currentTime,f=faixa();
    const volume=!som||document.hidden||Sons.ativo?0:estado==='pausa'?.25:1;
    saida.gain.setTargetAtTime(volume,t,.15);
    if(!volume)return;
    if(f.id!==faixaAtual){faixaAtual=f.id;passo=0;proximo=t+.05}
    if(proximo<t)proximo=t+.05;
    const dur=30/f.bpm;
    while(proximo<t+.25){tocarPasso(f,passo++,proximo,dur);proximo+=dur}
  }

  // ---------- efeitos de acordo com o que acontece ----------
  let antes=null;const ultimo={};
  function efeito(nome,min,fn){const t=ac.currentTime;if(t-(ultimo[nome]||0)<min)return;ultimo[nome]=t;fn(t)}
  function escutar(){
    if(!som||!p||estado==='menu'||Sons.ativo){antes=null;return}
    const agora={vivos:inimigos.filter(e=>e.hp>0&&!e.obj).length,golpes:inimigos.filter(e=>e.flash>0).length,hp:p.hp,expl:explosoes.length,
      chefe:inimigos.some(e=>e.boss),portal:!!portal,bau:!!corrida.sala?.bau,sala:andar+':'+(corrida.sala?.tipo||'')};
    const a=antes;antes=agora;if(!a||a.sala!==agora.sala)return;
    if(agora.golpes>a.golpes)efeito('golpe',.07,t=>{ruido(t,.07,.12,1400);tom(170,t,.07,'square',.04,null,80)});
    if(agora.vivos<a.vivos)efeito('morte',.08,t=>{ruido(t,.22,.14,900);tom(300,t,.2,'sawtooth',.05,null,60)});
    if(agora.expl>a.expl)efeito('explosao',.15,t=>{ruido(t,.5,.3,600);tom(90,t,.45,'sine',.25,null,30)});
    if(agora.hp<a.hp-1)efeito('dor',.2,t=>{tom(220,t,.18,'sawtooth',.09,null,70);ruido(t,.1,.1,800)});
    if(agora.chefe&&!a.chefe)efeito('gongo',1,t=>{for(const f of [55,82,110,165])tom(f,t,2.2,'sine',.14);ruido(t,.8,.12,300)});
    if((agora.portal&&!a.portal)||(a.bau&&!agora.bau))efeito('sino',.3,t=>[72,76,79,84].forEach((n,i)=>tom(nota(n),t+i*.08,.3,'triangle',.06)));
  }

  const liberar=()=>{try{preparar();if(ac.state==='suspended')ac.resume()}catch(e){}};
  addEventListener('pointerdown',liberar,true);addEventListener('keydown',liberar,true);
  setInterval(()=>{if(!saida||ac.state!=='running')return;tocarMusica();escutar()},40);
  return{liberar,get faixa(){return faixaAtual},get nivel(){return saida?saida.gain.value:0},tocarPasso,faixaDe:faixa};
})();
