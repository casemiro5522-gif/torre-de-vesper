"use strict";
// Menu principal e telas ligadas a ele. Só apresentação: nenhuma regra ou dado do jogo muda aqui.
const icUI=n=>`<svg viewBox="0 0 512 512" aria-hidden="true">${IC[n]||''}</svg>`;
const logoUI=()=>`<h1 class="logo" aria-label="Torre de Vésper"><i></i><span class="sup">TORRE DE</span><span>VÉSPER</span><small>RPG • MASMORRAS • AVENTURA</small></h1>`;
const ligar=(id,f)=>{if($(id))$(id).onclick=f};

function retratoUI(){
  try{if(em3d()&&R3D.pronto)return `<img alt="Seu personagem" src="${R3D.previa(arsenal.classe,arsenal.raca,-.45,150,192)}">`}catch(e){}
  return RETRATOS[arsenal.classe]||'';
}

function menu(){
  estado='menu';if(coop.papel)sairSala();EXP.sair();corrida={feitos:[]};fichaPartida=null;
  const outros=!SO_EXPEDICAO,s=EXP.ler(),sub=outros&&lerSubida(),cls=CLASSES[arsenal.classe];
  const nivel=arsenal.classes[arsenal.classe]?.nivel;
  const botao=(id,ic,texto,cl='')=>`<button id="${id}" class="${cl}">${icUI(ic)}<span>${texto}</span></button>`;
  const atalhos=[['con','trophy','Conquistas'],['rec','crown','Recordes'],['ars','knapsack','Inventário'],
    ...(arsenal.classe!=='espadachim'?[['arv','skills','Árvore']]:[]),
    ['mem','spell-book',`Memórias (${arsenal.memorias})`],['fab','anvil','Fabricação']];
  mostrar(`<div class="esq">${logoUI()}
    <nav class="menu">
      ${s?botao('seguir','play-button',`Continuar (andar ${s.andar})`,'principal'):''}
      ${sub?botao('cont','play-button',`Continuar subida (andar ${sub.andar})`,'principal'):''}
      ${botao('exp','star-formation',s?'Novo jogo':'Começar a expedição',s?'':'principal')}
      ${botao('per','visored-helm','Personalização')}
      ${botao('cfg','cog','Configurações')}
      ${botao('como','scroll-quill','Como jogar')}
      ${botao('cre','open-book','Créditos')}
    </nav>
    <p class="versao">versão 1.0</p>
    ${outros?'':'<div class="outros"><button id="onl">Expedição online (até 3)</button></div>'}
    ${outros?'<div class="outros"><button id="mas">Nova subida</button><button id="ini">Subida clássica</button><button id="dia">Semente do dia</button><button id="for">Andares Fortalecidos</button><button id="onl">Jogar online</button><button id="ecos">Salão dos Ecos</button></div>':''}
    ${outros&&arsenal.ascMax?`<div class="outros">Ascensão: ${[0,1,2,3,4,5].slice(0,arsenal.ascMax+1).map(i=>`<button data-asc="${i}" class="${(arsenal.ascEscolhida||0)===i?'principal':''}">${i}</button>`).join('')}</div>`:''}
    <div class="atalhos">${atalhos.map(([id,ic,t])=>`<button id="${id}">${icUI(ic)}<span>${t}</span></button>`).join('')}</div>
  </div>
  <aside class="dir">
    <section class="quadro"><header>${icUI('scroll-quill')}Novidades</header><img class="capa-foto" alt="" src="img/novidade.jpg">
      <div class="corpo"><h3>Agora em primeira pessoa</h3><p>Olhe com o mouse, veja a arma na mão e sinta cada golpe. Os monstros avisam antes de bater.</p><button id="nov">Ver detalhes</button></div></section>
    <section class="quadro"><header>${icUI('visored-helm')}Seu personagem</header>
      <div class="corpo"><div class="ficha-heroi"><div class="foto">${retratoUI()}</div>
        <div><h3>${cls.nome}</h3><p>${RACAS[arsenal.raca].nome}${nivel?` · Nível ${nivel}`:''}</p><p>Dificuldade: ${DIF[arsenal.dif]?.nome||'Normal'}</p><p>Ouro: ${arsenal.ouro}</p><p>Itens: ${Object.keys(arsenal.itens).length}</p></div></div>
        <button id="det">Ver detalhes</button></div></section>
  </aside>
  <button class="sair" id="sai">${icUI('exit-door')}Voltar ao título</button>`);
  tela.classList.add('capa');
  ligar('seguir',()=>EXP.continuar());
  ligar('exp',()=>{const s=EXP.ler();if(!s)return EXP.iniciar();
    mostrar(`<h2>Começar de novo?</h2><p>A expedição salva no andar ${s.andar} será apagada. Itens, ouro e Memórias continuam com você.</p><div class="linha"><button class="principal" id="nao">Voltar</button><button id="sim">Nova expedição</button></div>`);
    $('nao').onclick=menu;$('sim').onclick=()=>EXP.iniciar();$('nao').focus({preventScroll:true})});
  ligar('cont',continuarSubida);
  ligar('ini',()=>{modo='torre';p=aplicarEquip(novoHeroi());corrida={feitos:[]};andar=1;iniciarAndar();jogar()});
  ligar('mas',()=>iniciarSubida());ligar('dia',()=>iniciarSubida({diario:true}));ligar('for',telaFortes);ligar('onl',()=>telaOnline());ligar('ecos',telaEcos);
  clicar('[data-asc]',d=>{arsenal.ascEscolhida=+d.asc;gravar();menu()});
  ligar('per',()=>telaPersonagem(0));ligar('det',()=>telaPersonagem(0));
  ligar('cfg',telaConfig);ligar('cre',telaCreditos);ligar('como',telaComoJogar);ligar('nov',telaNovidades);ligar('rec',telaRecordes);
  ligar('con',telaConquistas);ligar('ars',telaArsenal);ligar('arv',()=>telaArvore());ligar('mem',telaMemorias);ligar('fab',telaFabrica);
  ligar('sai',telaTitulo);
}

function telaTitulo(){
  estado='menu';
  mostrar(`${logoUI()}<button class="principal" id="entrar">Entrar</button>`);
  tela.classList.add('capa','titulo');$('entrar').onclick=menu;
}

function telaConfig(){
  estado='menu';
  mostrar(`<h2>Configurações</h2>
  <div class="linha">Dificuldade: ${Object.entries(DIF).map(([k,d])=>`<button data-dif="${k}" class="${arsenal.dif===k?'principal':''}">${d.nome}</button>`).join('')}</div>
  <div class="linha"><button id="som">Som: ${som?'ligado':'desligado'}</button><button id="trilha">Sons: ${arsenal.somAntigo?'antigos':'novos'}</button>${PC?'<button id="cheia">Tela cheia (F)</button>':''}</div>
  ${arsenal.somAntigo?'':`<div class="volumes">${[['efeitos','Efeitos'],['musica','Música'],['ambiente','Ambiente']].map(([k,t])=>`<label>${t} <input type="range" min="0" max="100" step="5" data-vol="${k}" value="${Math.round(((arsenal.volumes||{})[k]??{efeitos:.9,musica:.5,ambiente:.6}[k])*100)}"></label>`).join('')}</div>`}
  <div class="volumes"><label>Sensibilidade do mouse <input type="range" min="0.3" max="3" step="0.1" id="sens" value="${arsenal.sensMouse||1}"> <b id="sensV">${(arsenal.sensMouse||1).toFixed(1)}</b></label>
  <label><input type="checkbox" id="invY" ${arsenal.inverterY?'checked':''}> Inverter o eixo vertical da câmera</label></div>
  <p>Olhar: mouse (clique na tela para prender o cursor; Esc solta). Mover: WASD ou setas, para onde você olha. ${controlesDe(arsenal.classe)} Esquiva: L ou Shift. Poção: H. Habilidade: U. Inventário: I. Mapa: M. Pausa: P ou Esc.</p>
  <button class="principal" id="v">Voltar</button>`);
  clicar('[data-dif]',d=>{arsenal.dif=d.dif;gravar();telaConfig()});
  ligar('som',()=>{som=!som;arsenal.mudo=!som;gravar();telaConfig()});
  ligar('trilha',()=>{arsenal.somAntigo=!arsenal.somAntigo;gravar();telaConfig()});
  tela.querySelectorAll('[data-vol]').forEach(r=>r.oninput=()=>{arsenal.volumes=arsenal.volumes||{efeitos:.9,musica:.5,ambiente:.6};arsenal.volumes[r.dataset.vol]=r.value/100;Sons.aplicarVolumes()});
  tela.querySelectorAll('[data-vol]').forEach(r=>r.onchange=gravar);
  $('sens').oninput=e=>{arsenal.sensMouse=+e.target.value;$('sensV').textContent=arsenal.sensMouse.toFixed(1)};$('sens').onchange=gravar;
  $('invY').onchange=e=>{arsenal.inverterY=e.target.checked;gravar()};
  ligar('cheia',telaCheia);ligar('v',menu);
}

function telaRecordes(){
  estado='menu';
  const salvo=EXP.ler()?.andar||0,alto=Math.max(recorde,salvo);
  const vencidos=Object.entries(arsenal.vitorias).filter(([id])=>BOSSES[id]);
  mostrar(`<h2>Recordes</h2><p>Guardados neste navegador.</p>
  <p>Andar mais alto: <b>${alto||'nenhum ainda'}</b></p><p>Chefes diferentes vencidos: <b>${vencidos.length} de ${Object.keys(BOSSES).length}</b></p>
  ${vencidos.length?`<div class="cartas">${vencidos.map(([id,n])=>`<div class="it"><b>${BOSSES[id].nome}</b><small>Vitórias: ${n}</small></div>`).join('')}</div>`:''}
  <button class="principal" id="v">Voltar</button>`);
  ligar('v',menu);
}

function telaNovidades(){
  estado='menu';
  const item=(t,d)=>`<div class="it"><b>${t}</b><small>${d}</small></div>`;
  mostrar(`<h2>Novidades</h2><div class="cartas novidades">
  ${item('Primeira pessoa','Você vê pelos olhos do herói, com a arma equipada na mão. Mouse para olhar, WASD para andar, Espaço para esquivar.')}
  ${item('Combate com peso','Pausa no impacto, monstros empurrados e golpes inimigos com preparo visível: quando um monstro para e pisca em vermelho, recue ou esquive.')}
  ${item('Habilidades na partida','Cada nível da partida dá 1 ponto. Aperte T e escolha o que aprender; cada expedição vira uma build diferente.')}
  ${item('Andares mais cheios','De 15 a 19 salas por andar, com tamanhos variados, atalhos, passagens secretas e armadilhas, e menos caminhada entre as lutas.')}
  ${item('Um ambiente por faixa','Cripta nos andares 1 a 3, águas de 4 a 6, forja de lava em 7 e 9, gelo no 8 e o topo da torre no 10, cada um com a sua cor de luz.')}
  ${item('Equipamento visível','Cada peça tem forma própria no personagem: placas, cota, manto, elmos, manoplas, botas, anéis e amuleto.')}
  ${item('Inventário novo','Seu herói em 3D no centro, os 10 espaços em volta e a mochila em grade com filtros.')}
  ${item('Expedição online','Até 3 jogadores: cada um abre baús e compra no comerciante com o próprio prêmio, e o grupo sobe junto.')}
  ${item('Sons novos','Efeitos, música que muda com a situação e som ambiente por andar, com volumes separados nas Configurações.')}
  </div><div class="linha"><button class="principal" id="v">Voltar</button></div>`);
  ligar('v',menu);
}

function telaCreditos(){
  estado='menu';
  mostrar(`<h2>Créditos</h2><p><b>Ícones:</b> game-icons.net, de Lorc, Delapouite e colaboradores, licença CC BY 3.0.</p><p><b>Fontes:</b> Cinzel e Alegreya Sans, licença SIL Open Font 1.1.</p><p><b>Bibliotecas:</b> three.js e PeerJS, licença MIT.</p><button class="principal" id="v">Voltar</button>`);
  ligar('v',menu);
}

// ---------- Como jogar ----------
function telaComoJogar(){
  mostrar(`<h2>Como jogar</h2>
  <p>Suba os dez andares da Torre de Vésper. Em cada andar, ache a chave do guardião, abra a porta da sala dele e vença. Se cair, a expedição acaba, mas o nível da sua classe continua subindo de uma partida para a outra.</p>
  <div class="volumes" style="text-align:left;max-width:560px">
    <p><b>Mouse</b>: olhar (clique na tela para prender o cursor; Esc solta e abre o menu)</p>
    <p><b>WASD</b>: andar para onde você olha</p>
    <p><b>Clique</b>: atacar · <b>Botão direito</b>: arte da classe · <b>Espaço</b> ou <b>Shift</b>: esquivar</p>
    <p><b>1, 2, 3</b>: habilidades · <b>R</b>: suprema · <b>H</b>: poção</p>
    <p><b>T</b>: habilidades da partida (cada nível dá 1 ponto) · <b>I</b>: inventário · <b>M</b>: mapa · <b>F</b>: tela cheia</p>
  </div>
  <p>Dica: quando um monstro para e pisca em vermelho, ele vai bater. Recue ou esquive. A seta vermelha na borda da tela mostra quem está atrás de você.</p>
  <div class="linha"><button class="principal" id="v">Voltar</button></div>`);
  $('v').onclick=menu;
}
