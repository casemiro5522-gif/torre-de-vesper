"use strict";
// Progressão permanente: Memórias, itens de exploração, fabricação, conquistas, títulos e subida salva.
const MATS={fibra:'Fibra',minerio:'Minério',eter:'Éter'};
const matDoAndar=a=>a<4?'fibra':a<8?'minerio':'eter';
[
['fibra',0,'faixa','Faixa de Fibra','acessorio',{vida:10},'+10 de vida'],
['fibra',0,'canivete','Canivete de Campo','arma',{dano:3},'+3 de dano'],
['fibra',1,'gibao','Gibão Trançado','armadura',{reducao:.07},'7% menos dano'],
['minerio',1,'aro','Aro de Minério','acessorio',{dano:4},'+4 de dano'],
['minerio',2,'sabre','Sabre Forjado','arma',{dano:8,alcance:5},'+8 de dano, corte mais longo'],
['minerio',2,'cota','Cota de Elos','armadura',{reducao:.12,vida:10},'12% menos dano, +10 de vida'],
['eter',1,'conta','Conta de Éter','acessorio',{arteCd:.1},'Arte 10% mais rápida'],
['eter',2,'vagalume','Vagalume','companheiro',{pet:.4,petCd:1.6,cor:'#ffd166'},'Pet de luz que atira'],
['eter',2,'lamina_eter','Lâmina de Éter','arma',{dano:10,el:'luz'},'+10 de dano de luz'],
['minerio',3,'botas_carto','Botas do Cartógrafo','acessorio',{vel:.1,semLento:1},'+10% velocidade, imune a lentidão'],
['eter',5,'amanhecer','Lâmina do Amanhecer','arma',{dano:20,alcance:14,el:'luz'},'+20 de dano de luz, corte longo']
].forEach(([boss,rar,id,nome,esp,ef,desc])=>ITENS[id]={boss,rar,id,nome,esp,ef,desc});

const RECEITAS=[
  ['faixa',{fibra:4},30],['canivete',{fibra:5},40],['gibao',{fibra:8},80],
  ['aro',{minerio:5},80],['sabre',{minerio:8},180],['cota',{minerio:8,sineiro:1},180],
  ['conta',{eter:5},100],['vagalume',{eter:8,aranha:1},220],['lamina_eter',{eter:9,ferreira:1},250]
];
const nomeMat=k=>MATS[k]||'material: '+(BOSSES[k]?.nome||k);
const podeFabricar=([id,mats,ouro])=>!(id in arsenal.itens)&&arsenal.ouro>=ouro&&Object.entries(mats).every(([k,n])=>(arsenal.mats[k]||0)>=n);
function fabricar(r){if(!podeFabricar(r))return;arsenal.ouro-=r[2];for(const k in r[1])arsenal.mats[k]-=r[1][k];arsenal.itens[r[0]]=0;gravar()}

// campos novos, sem apagar o que já foi salvo
for(const [k,v] of Object.entries({memorias:0,arvore:{lamina:0,guarda:0,caminho:0},conquistas:[],titulo:null,secretas:0,ascMax:0,arte:'area',dia:{}}))if(arsenal[k]===undefined)arsenal[k]=v;

const RAMOS={
  lamina:['Lâmina','+3% de dano por passo','Passo 3: Arte em linha. Passo 5: todo 3º corte é 60% mais forte'],
  guarda:['Guarda','+5 de vida por passo','Passo 3: Arte guardiã. Passo 5: +1 poção'],
  caminho:['Caminho','+1,6% de velocidade por passo','Passo 5: o jogo avisa onde há sala secreta']
};
const ARTES={area:['Arte em área',()=>true],linha:['Arte em linha',()=>arsenal.arvore.lamina>=3],guardia:['Arte guardiã',()=>arsenal.arvore.guarda>=3]};
function subirRamo(k){const n=arsenal.arvore[k];if(n>=5||arsenal.memorias<n+1)return;arsenal.memorias-=n+1;arsenal.arvore[k]++;gravar()}

// teto de poder permanente na Masmorra: dano +80%, vida +60%; valor cheio a partir do andar 7
const fatorAndar=a=>a>=7?1:.5+(a-1)/12;
function prepararMasmorra(h){
  aplicarEquip(h);
  const t=arsenal.arvore;
  const dano=Math.min(18*.8,h.dano-18+18*.03*t.lamina),vida=Math.min(60,h.max-100+5*t.guarda);
  h.perm={dano,vida,f:0};h.dano=18;h.max=100;
  h.vel*=1+.016*t.caminho;if(t.guarda>=5)h.pocoes++;if(t.lamina>=5)h.combo=1;
  h.arte=ARTES[arsenal.arte]?.[1]()?arsenal.arte:'area';
  h.hp=h.max;return h;
}
function ajustarPoder(h,a){
  if(!h.perm)return;const f=fatorAndar(a),d=f-h.perm.f;
  h.dano+=h.perm.dano*d;h.max+=Math.round(h.perm.vida*d);h.hp=Math.min(h.max,h.hp+Math.max(0,Math.round(h.perm.vida*d)));h.perm.f=f;
}

const CONQUISTAS={
  luz:['Primeira Luz','Vencer o primeiro boss','2 Memórias',()=>arsenal.memorias+=2],
  arranhao:['Sem Arranhão','Concluir um andar sem sofrer dano','Baú de material',()=>{for(const k in MATS)arsenal.mats[k]=(arsenal.mats[k]||0)+4}],
  firme:['Passo Firme','Chegar ao andar 6 sem usar poção','Título Inabalável',()=>{}],
  carto:['Cartógrafo','Achar 10 salas secretas','Botas do Cartógrafo',()=>arsenal.itens.botas_carto??=0],
  cacador:['Caçador de Ecos','Vencer 6 bosses diferentes','5 Memórias',()=>arsenal.memorias+=5],
  coroa:['Coroa Intacta','Terminar a torre sem usar poção','Título e capa dourada',()=>{}],
  alem:['Além do Fim','Terminar a torre na Ascensão V','Lâmina do Amanhecer',()=>arsenal.itens.amanhecer??=0]
};
const TITULO_CONQ={firme:'Inabalável',coroa:'Coroa Intacta'};
function conquistar(id){
  if(arsenal.conquistas.includes(id))return;
  arsenal.conquistas.push(id);CONQUISTAS[id][3]();gravar();
  if(p)texto(p.x,p.y-48,'CONQUISTA: '+CONQUISTAS[id][0],'#ffd166');bip(990,.4,'triangle',.07);
}
const titulos=()=>[...Object.values(BOSSES).filter(b=>arsenal.vitorias[b.id]).map(b=>b.titulo),...arsenal.conquistas.map(c=>TITULO_CONQ[c]).filter(Boolean)];

function lerSubida(){try{return JSON.parse(localStorage.getItem('vesper-subida-v1'))}catch(e){return null}}
function salvarSubida(){try{localStorage.setItem('vesper-subida-v1',JSON.stringify({andar,p,corrida:{...corrida,luta:null,venceuBoss:null,mapa:null}}))}catch(e){}}
function apagarSubida(){try{localStorage.removeItem('vesper-subida-v1')}catch(e){}}
