"use strict";
// Oito classes novas. Tudo é descrito por dados: golpe básico, recurso, habilidades e árvore.
// Os números são um ponto de partida, para ajustar jogando.

// ---------- modelos de habilidade ----------
const hab=(nome,curto,cd,custo,k,q={})=>({nome,curto,cd,custo,k,q});
const G=(q)=>q; // só para leitura

const NOVAS={
  paladino:{nome:'Paladino',papel:'Sustenta o grupo com luz',barras:[3,5,2],vida:20,vel:.94,cor:'#ffd166',veste:['#e8e2c8','#b9a25a','#ffd166'],arma:'martelo',
    atk:{nome:'Martelada',k:'arco',dano:1.05,rec:.42,alc:72,ang:1.25},rec:{nome:'Fé',max:100,ini:40,golpe:7,sofrer:8,regen:3},
    guia:'A Fé vem de acertar e de ser atingido.',
    ramos:{
      'Luz':[hab('Clarão Sagrado','Clarão',5,30,'onda',{d:2.2,r:125,cor:'#ffe27a',para:true}),['Fervor',{dano:.06}],['Luz ampla',{area:.12}],
        hab('Lança de Luz','Lança',6,30,'tiro',{d:3,n:1,vel:820,alc:520,perfura:true,r:10,cor:'#ffe27a'}),['Juízo',{boss:.08}],['Inquisidor',{hab:.25,boss:.1},'especial'],hab('Coluna do Céu','Coluna',40,80,'area',{d:7,r:170,av:1,cor:'#ffe27a',para:true})],
      'Fé':[hab('Imposição de Mãos','Curar',10,40,'cura',{f:.3}),['Devoção',{ganho:.15}],['Mãos quentes',{cura:.15}],
        hab('Consagrar','Consagrar',11,45,'area',{d:1,r:110,dur:5,eu:true,cor:'#ffd166'}),['Prece',{regen:1.5}],['Curandeiro',{cura:.3,curaAbate:.03},'especial'],hab('Milagre','Milagre',60,90,'cura',{f:1,inv:2})],
      'Égide':[hab('Escudo Divino','Escudo',12,35,'escudo',{f:.3,dur:6}),['Armadura bendita',{def:.04}],['Fôlego santo',{vida:.07}],
        hab('Investida com Escudo','Investida',7,25,'salto',{d:2,alc:200,r:70,para:true}),['Represália',{espinho:.6}],['Baluarte',{def:.08,vida:.1},'especial'],hab('Muralha de Luz','Muralha',45,80,'buff',{dur:8,def:.35,cor:'#ffe27a'})],
      'Cruzada':[hab('Golpe Cruzado','Cruzado',4,20,'golpe',{d:2.6,r:95,ang:1.1,cor:'#ffd166'}),['Braço forte',{basico:.08}],['Passo firme',{vel:.05}],
        hab('Grito de Guerra','Grito',18,35,'buff',{dur:7,dano:.3,ritmo:.15}),['Zelo',{ritmo:.06}],['Cruzado',{basico:.2,onda:.15},'especial'],hab('Fúria Celeste','Celeste',45,80,'buff',{dur:10,dano:.5,vel:.2,roubo:3,cor:'#ffd166'})]
    }},
  berserker:{nome:'Berserker',papel:'Dano alto, sem escudo',barras:[5,2,2],vida:10,vel:1,cor:'#e5586e',veste:['#8a3b2a','#4a2018','#e0c062'],arma:'machado',duas:true,
    atk:{nome:'Talho',k:'arco',dano:1.05,rec:.38,alc:74,ang:1.5},rec:{nome:'Fúria',max:100,ini:0,golpe:9,sofrer:14,regen:0,decai:5},
    guia:'A Fúria cresce no combate e esfria sem inimigos por perto.',
    ramos:{
      'Carnificina':[hab('Redemoinho','Girar',4,30,'onda',{d:2.3,r:110,cor:'#e5586e'}),['Brutalidade',{dano:.06}],['Machados longos',{area:.12}],
        hab('Rachar','Rachar',5,30,'golpe',{d:3.8,r:105,ang:.8,para:true,cor:'#ff8a3d'}),['Carrasco',{executa:.15}],['Carniceiro',{executa:.3,area:.15},'especial'],hab('Tempestade de Aço','Aço',35,70,'area',{d:1.8,r:140,dur:4,eu:true,segue:true,cor:'#e8ecf4'})],
      'Sangue':[hab('Sede de Sangue','Sede',14,25,'buff',{dur:8,roubo:4,cor:'#e5586e'}),['Couro grosso',{vida:.07}],['Cicatrizes',{def:.03}],
        hab('Devorar Feridas','Devorar',10,40,'cura',{f:.25}),['Saciar',{curaAbate:.02}],['Imortal',{folego:1,roubo:2},'especial'],hab('Fúria Imparável','Imparável',50,80,'buff',{dur:8,def:.4,dano:.3,roubo:3,cor:'#ff5d5d'})],
      'Salto':[hab('Salto Esmagador','Salto',6,20,'salto',{d:2.6,alc:240,r:95,para:true}),['Pernas fortes',{vel:.05}],['Impacto',{hab:.08}],
        hab('Brado','Brado',9,20,'onda',{d:.8,r:160,lento:3,limpa:true,para:true,cor:'#e0c062'}),['Impulso',{cd:.06}],['Meteoro',{hab:.25,eco:.15},'especial'],hab('Queda do Titã','Titã',40,70,'salto',{d:8,alc:300,r:160,para:true})],
      'Ira':[hab('Arremesso de Machado','Arremesso',3,20,'tiro',{d:2.2,n:1,vel:620,alc:380,perfura:true,r:11,cor:'#e8ecf4'}),['Ira crescente',{ganho:.15}],['Golpe rápido',{ritmo:.06}],
        hab('Frenesi','Frenesi',20,40,'buff',{dur:8,ritmo:.35,vel:.15,cor:'#ff8a3d'}),['Raiva fria',{crit:.05}],['Enfurecido',{basico:.25,ganho:.3},'especial'],hab('Mil Machados','Machados',35,75,'tiro',{d:1.6,n:14,abre:6.28,vel:520,alc:360,perfura:true,r:10,cor:'#e8ecf4'})]
    }},
  assassino:{nome:'Assassino',papel:'Crítico e furtividade',barras:[5,1,2],vida:-20,vel:1.12,cor:'#b9a4ff',veste:['#2b2740','#16122a','#b9a4ff'],arma:'adaga',duas:true,crit:.15,
    atk:{nome:'Punhalada',k:'arco',dano:.48,rec:.22,alc:60,ang:1},rec:{nome:'Energia',max:100,ini:100,regen:13},
    guia:'A Energia volta sozinha. Crítico alto e pouca vida.',
    ramos:{
      'Sombras':[hab('Sumir','Sumir',12,35,'buff',{dur:3,inv:3,dano:.6,vel:.3,cor:'#6b5a8a'}),['Lâmina oculta',{crit:.05}],['Passo leve',{vel:.05}],
        hab('Passo das Sombras','Sombra',5,25,'salto',{d:2.4,alc:260,r:60}),['Emboscada',{dano:.05}],['Fantasma',{cd:.15,vel:.08},'especial'],hab('Dança das Sombras','Dança',35,60,'buff',{dur:6,inv:6,dano:.4,ritmo:.3,cor:'#b9a4ff'})],
      'Veneno':[hab('Lâmina Envenenada','Veneno',8,30,'tiro',{d:1.4,n:3,abre:.5,vel:640,alc:340,veneno:5,r:6,cor:'#9be15d'}),['Toxina',{dano:.05}],['Ponta verde',{veneno:1},1],
        hab('Nuvem Tóxica','Nuvem',12,40,'area',{d:1.2,r:110,dur:6,veneno:4,cor:'#9be15d'}),['Ferrugem',{boss:.08}],['Envenenador',{veneno:1,executa:.25},'especial'],hab('Praga Negra','Praga',40,70,'area',{d:5,r:200,av:.8,veneno:8,cor:'#7fa84f'})],
      'Lâminas':[hab('Leque de Facas','Leque',4,30,'tiro',{d:1.3,n:7,abre:1.6,vel:700,alc:300,r:6,cor:'#e8ecf4'}),['Fio duplo',{basico:.08}],['Mãos ligeiras',{ritmo:.06}],
        hab('Retalhar','Retalhar',6,40,'golpe',{d:4,r:80,ang:.9,para:true,cor:'#b9a4ff'}),['Jugular',{executa:.14}],['Mestre das lâminas',{basico:.2,crit:.1},'especial'],hab('Mil Cortes','Cortes',30,70,'area',{d:2.4,r:130,dur:3,eu:true,segue:true,cor:'#b9a4ff'})],
      'Astúcia':[hab('Armadilha','Armadilha',6,25,'armadilha',{d:3}),['Reflexos',{def:.03}],['Constituição',{vida:.08}],
        hab('Bomba de Fumaça','Fumaça',14,35,'onda',{d:.6,r:150,lento:4,limpa:true,para:true,cor:'#8a8598',inv:1.5}),['Recuperar o fôlego',{regen:2}],['Sobrevivente',{folego:1,vida:.1},'especial'],hab('Marca da Morte','Marca',30,50,'maldicao',{d:4,r:170})]
    }},
  monge:{nome:'Monge',papel:'Velocidade e combos de perto',barras:[4,3,1],vida:0,vel:1.14,cor:'#f2a65a',veste:['#d9772a','#7a3f16','#f4ecdc'],arma:'faixas',
    atk:{nome:'Soco',k:'arco',dano:.55,rec:.2,alc:56,ang:1.1},rec:{nome:'Chi',max:100,ini:30,golpe:5,regen:2},
    guia:'Cada golpe junta Chi. O alcance é curto.',
    ramos:{
      'Punhos':[hab('Rajada de Socos','Rajada',4,25,'golpe',{d:3,r:80,ang:.9,para:true,cor:'#f2a65a'}),['Punho de ferro',{basico:.08}],['Sequência',{ritmo:.06}],
        hab('Dragão Ascendente','Dragão',7,35,'salto',{d:3,alc:150,r:80,para:true}),['Disciplina',{crit:.05}],['Mestre do punho',{basico:.2,onda:.2},'especial'],hab('Cem Punhos','Cem',35,75,'buff',{dur:8,ritmo:.35,dano:.4,cor:'#ff8a3d'})],
      'Energia':[hab('Onda de Chi','Onda',3,25,'tiro',{d:2.3,n:1,vel:600,alc:400,perfura:true,r:13,cor:'#8ff0e0'}),['Foco interior',{ganho:.15}],['Fluxo',{area:.12}],
        hab('Explosão de Chi','Explosão',9,45,'onda',{d:3,r:150,cor:'#8ff0e0',limpa:true}),['Meditação',{regen:1.5}],['Iluminado',{hab:.25,custo:.2},'especial'],hab('Sopro do Céu','Sopro',40,85,'tiro',{d:6,n:5,abre:.6,vel:700,alc:520,perfura:true,r:16,cor:'#8ff0e0'})],
      'Vento':[hab('Passo do Vento','Vento',4,20,'salto',{d:1.4,alc:240,r:55}),['Pés leves',{vel:.05}],['Serenidade',{cd:.06}],
        hab('Chute Giratório','Chute',5,25,'onda',{d:2,r:105,lento:2,cor:'#d8f0e8'}),['Esquivo',{def:.035}],['Vendaval',{vel:.1,eco:.15},'especial'],hab('Olho do Furacão','Furacão',35,70,'area',{d:1.6,r:140,dur:5,eu:true,segue:true,lento:1,cor:'#d8f0e8'})],
      'Espírito':[hab('Respirar','Respirar',11,30,'cura',{f:.25}),['Corpo são',{vida:.07}],['Calma',{cura:.15}],
        hab('Pele de Pedra','Pedra',15,35,'buff',{dur:7,def:.3,cor:'#aab2c2'}),['Harmonia',{curaAbate:.02}],['Eremita',{folego:1,cura:.2},'especial'],hab('Nirvana','Nirvana',60,90,'buff',{dur:6,inv:6,dano:.3,cura:1,cor:'#ffe9a8'})]
    }},
  arcano:{nome:'Cavaleiro Arcano',papel:'Lâmina e magia',barras:[4,3,3],vida:5,vel:1,cor:'#7fb5ff',veste:['#2c4a8a','#1a2a52','#8fd3ff'],arma:'lamina',
    atk:{nome:'Corte Rúnico',k:'arco',dano:.85,rec:.36,alc:76,ang:1.2},rec:{nome:'Runas',max:100,ini:60,golpe:5,regen:5},
    guia:'As habilidades são fortes, com recargas longas.',
    ramos:{
      'Lâmina':[hab('Lâmina Encantada','Encantar',16,30,'buff',{dur:8,dano:.4,cor:'#8fd3ff'}),['Fio rúnico',{basico:.08}],['Alcance arcano',{area:.12}],
        hab('Corte Dimensional','Corte',9,40,'tiro',{d:4,n:1,vel:760,alc:440,perfura:true,r:20,cor:'#8fd3ff'}),['Têmpera',{dano:.05}],['Espadachim rúnico',{basico:.2,onda:.2},'especial'],hab('Espadas Celestes','Espadas',45,80,'area',{d:6,r:180,av:.9,cor:'#8fd3ff',para:true})],
      'Barreira':[hab('Barreira','Barreira',15,35,'escudo',{f:.35,dur:7}),['Égide arcana',{def:.04}],['Vigor',{vida:.07}],
        hab('Repulsão','Repulsão',12,30,'onda',{d:1.5,r:140,limpa:true,para:true,cor:'#b9a4ff'}),['Refletir',{espinho:.7}],['Guardião',{def:.08,escudoAbate:.05},'especial'],hab('Fortaleza Arcana','Fortaleza',55,80,'buff',{dur:8,def:.45,inv:1,cor:'#8fd3ff'})],
      'Runas':[hab('Runa Explosiva','Runa',8,30,'armadilha',{d:4}),['Escriba',{regen:1.5}],['Economia',{custo:.08}],
        hab('Glifo de Fogo','Glifo',12,40,'area',{d:1.5,r:110,dur:5,queima:3,cor:'#ff8a3d'}),['Ciclo',{cd:.06}],['Runomante',{cd:.15,area:.2},'especial'],hab('Grande Glifo','Glifo+',45,85,'area',{d:2.4,r:220,dur:6,queima:3,lento:2,cor:'#b9a4ff'})],
      'Tempo':[hab('Salto Arcano','Saltar',6,20,'salto',{d:1.8,alc:260,r:80}),['Pressa',{vel:.05}],['Cadência',{ritmo:.06}],
        hab('Acelerar','Acelerar',20,40,'buff',{dur:8,ritmo:.3,vel:.2,cor:'#ffd166'}),['Previsão',{crit:.05}],['Cronomante',{eco:.25},'especial'],hab('Parar o Tempo','Parar',50,90,'onda',{d:2,r:600,lento:7,limpa:true,para:true,cor:'#b9a4ff'})]
    }},
  bruxo:{nome:'Bruxo',papel:'Maldições pagas com sangue',barras:[5,2,4],vida:15,vel:1,cor:'#c77dff',veste:['#3a1f45','#1d0f28','#c77dff'],arma:'foice',
    atk:{nome:'Seta Vil',k:'tiro',dano:.75,rec:.4,vel:500,alc:360,r:7,cor:'#c77dff'},rec:{nome:'Sangue',vida:true,max:100,ini:100},
    guia:'As habilidades custam vida. Maldições enfraquecem até chefes.',
    ramos:{
      'Maldição':[hab('Maldizer','Maldizer',6,6,'maldicao',{d:1.5,r:110}),['Língua negra',{dano:.06}],['Mau olhado',{dur:.2}],
        hab('Agonia','Agonia',9,8,'area',{d:1.4,r:120,dur:5,maldiz:true,cor:'#c77dff'}),['Ruína',{boss:.09}],['Amaldiçoador',{boss:.2,dur:.3},'especial'],hab('Fim dos Tempos','Fim',45,20,'maldicao',{d:8,r:420})],
      'Pacto':[hab('Pacto de Poder','Pacto',18,12,'buff',{dur:8,dano:.45,cor:'#e5586e'}),['Sangue denso',{vida:.08}],['Preço menor',{custo:.12}],
        hab('Sifão','Sifão',8,0,'tiro',{d:2,n:1,vel:560,alc:380,cura:.1,r:10,cor:'#e5586e'}),['Banquete',{curaAbate:.025}],['Vampiro',{roubo:3,curaAbate:.02},'especial'],hab('Avatar do Abismo','Abismo',60,25,'buff',{dur:10,dano:.6,vel:.2,roubo:4,cor:'#c77dff'})],
      'Abismo':[hab('Explosão Sombria','Sombria',4,7,'tiro',{d:2.8,n:1,vel:430,alc:400,raio:90,r:12,cor:'#8a55c4'}),['Vazio',{area:.12}],['Pressa vil',{cd:.06}],
        hab('Chuva Sombria','Chuva',11,10,'area',{d:2,r:130,dur:4,cor:'#8a55c4'}),['Profundezas',{hab:.08}],['Arauto do abismo',{hab:.25,area:.2},'especial'],hab('Buraco Negro','Buraco',40,20,'area',{d:3,r:190,dur:5,puxa:true,cor:'#6b4ab0'})],
      'Orbe':[hab('Orbe Errante','Orbe',5,6,'tiro',{d:1.6,n:3,abre:1,vel:340,alc:420,perfura:true,r:12,cor:'#b9a4ff'}),['Orbe afiado',{basico:.08}],['Canalizar',{ritmo:.06}],
        hab('Véu','Véu',14,8,'escudo',{f:.25,dur:6}),['Passo torto',{vel:.05}],['Ocultista',{basico:.2,lento:1},'especial'],hab('Constelação','Orbes',35,18,'tiro',{d:2.2,n:16,abre:6.28,vel:420,alc:380,perfura:true,r:12,cor:'#b9a4ff'})]
    }},
  druida:{nome:'Druida',papel:'Versátil, com forma de urso',barras:[3,3,3],vida:0,vel:1,cor:'#8ed16a',veste:['#4a6a3a','#2a3f22','#c9a86a'],arma:'cajado',
    atk:{nome:'Espinho',k:'tiro',dano:.7,rec:.38,vel:540,alc:360,r:6,cor:'#8ed16a'},rec:{nome:'Seiva',max:100,ini:70,golpe:3,regen:7},
    guia:'Na forma de urso, o golpe é de perto e você aguenta mais.',
    ramos:{
      'Fera':[hab('Forma de Urso','Urso',22,40,'buff',{dur:12,def:.3,dano:.35,forma:'urso',cor:'#a5702e'}),['Instinto',{dano:.05}],['Pelagem',{def:.035}],
        hab('Investida Bruta','Investida',7,25,'salto',{d:2.6,alc:220,r:80,para:true}),['Ferocidade',{basico:.08}],['Alfa',{vida:.12,basico:.2},'especial'],hab('Urso Ancestral','Ancestral',60,85,'buff',{dur:15,def:.45,dano:.7,roubo:4,forma:'urso',cor:'#ffd166'})],
      'Raízes':[hab('Raízes','Raízes',8,30,'area',{d:1.6,r:120,dur:3,lento:2,cor:'#8a6a3a',para:true}),['Solo fértil',{dur:.2}],['Ramagem',{area:.12}],
        hab('Espinheiro','Espinheiro',10,35,'armadilha',{d:4}),['Casca',{espinho:.6}],['Guardião do bosque',{area:.25,lento:1},'especial'],hab('Floresta Viva','Floresta',45,80,'area',{d:2.5,r:220,dur:7,lento:2,cor:'#5f9a4a'})],
      'Cura':[hab('Rebrotar','Curar',9,35,'cura',{f:.28}),['Orvalho',{cura:.15}],['Raiz profunda',{vida:.07}],
        hab('Casca de Carvalho','Casca',14,30,'escudo',{f:.3,dur:7}),['Primavera',{regen:1.5}],['Curandeiro da mata',{cura:.3,curaAbate:.025},'especial'],hab('Árvore da Vida','Vida',60,90,'cura',{f:1,inv:2})],
      'Tempestade':[hab('Raio','Raio',5,30,'area',{d:3,r:70,av:.45,cor:'#ffe27a',para:true}),['Vento norte',{hab:.08}],['Céu aberto',{cd:.06}],
        hab('Lâminas de Vento','Vento',7,35,'tiro',{d:1.8,n:5,abre:.9,vel:620,alc:420,perfura:true,r:10,cor:'#d8f0e8'}),['Trovoada',{crit:.05}],['Senhor do céu',{hab:.25,eco:.15},'especial'],hab('Grande Tempestade','Temporal',45,85,'area',{d:3,r:230,dur:6,segue:true,eu:true,cor:'#8fd3ff'})]
    }},
  invocador:{nome:'Invocador',papel:'Luta através das criaturas',barras:[3,2,4],vida:-10,vel:1,cor:'#5fd0c0',veste:['#1f5a66','#10303a','#8ff0e0'],arma:'cetro',
    atk:{nome:'Centelha',k:'tiro',dano:.55,rec:.45,vel:500,alc:340,r:6,cor:'#5fd0c0'},rec:{nome:'Vínculo',max:100,ini:80,golpe:3,regen:8},
    guia:'Suas criaturas lutam por você. Sem elas, você é fraco.',
    ramos:{
      'Familiar':[hab('Chamar Familiar','Familiar',2,30,'servo',{tipo:'familiar',n:1,teto:2}),['Elo',{servo:.15}],['Matilha',{limite:1},2],
        hab('Atiçar','Atiçar',14,30,'buff',{dur:8,servo:.6,cor:'#5fd0c0'}),['Instinto partilhado',{dano:.05}],['Mestre das feras',{limite:1,servo:.2},'especial'],hab('Grande Matilha','Matilha',40,80,'servo',{tipo:'familiar',n:6,dur:14})],
      'Guardião':[hab('Guardião de Pedra','Guardião',8,50,'servo',{tipo:'golem',n:1,teto:1}),['Pedra dura',{servo:.15}],['Abrigo',{def:.035}],
        hab('Pulso de Pedra','Pulso',7,30,'onda',{d:2,r:130,lento:2,para:true,cor:'#aab2c2'}),['Resiliência',{vida:.07}],['Geomante',{servo:.35,escudoAbate:.04},'especial'],hab('Colosso','Colosso',60,90,'servo',{tipo:'rei',n:1,dur:20})],
      'Espíritos':[hab('Espíritos Arqueiros','Espíritos',10,40,'servo',{tipo:'arqueiro',n:2,teto:2,dur:20}),['Foco espiritual',{regen:1.5}],['Permanência',{dur:.2}],
        hab('Fogo-fátuo','Fogo',6,30,'tiro',{d:2,n:4,abre:1.2,vel:420,alc:420,queima:3,r:8,cor:'#8ff0e0'}),['Chamado rápido',{cd:.06}],['Médium',{limite:1,custo:.2},'especial'],hab('Hoste Espiritual','Hoste',45,80,'servo',{tipo:'arqueiro',n:6,dur:12})],
      'Vínculo':[hab('Transferir Dor','Transferir',12,30,'cura',{f:.22}),['Vida partilhada',{vida:.07}],['Cetro afiado',{basico:.12}],
        hab('Manto do Vínculo','Manto',15,35,'escudo',{f:.3,dur:7}),['Colheita',{curaAbate:.02}],['Arquimago do vínculo',{hab:.25,custo:.2},'especial'],hab('Supernova','Supernova',45,90,'onda',{d:6,r:240,limpa:true,para:true,cor:'#8ff0e0'})]
    }}
};

// ---------- texto das árvores, gerado dos próprios números ----------
const pc=v=>Math.round(v*100)+'%';
const EF_TXT={dano:v=>`+${pc(v)} de dano`,basico:v=>`ataque básico +${pc(v)}`,hab:v=>`habilidades +${pc(v)} de dano`,area:v=>`+${pc(v)} de área`,cd:v=>`recargas ${pc(v)} menores`,custo:v=>`custo ${pc(v)} menor`,
  vida:v=>`+${pc(v)} de vida`,def:v=>`+${Math.round(v*1000)/10}% de defesa`,vel:v=>`+${pc(v)} de movimento`,ritmo:v=>`ataque ${pc(v)} mais rápido`,crit:v=>`+${pc(v)} de crítico`,roubo:v=>`+${v} de vida por golpe`,
  regen:v=>`+${v} de recurso por segundo`,ganho:v=>`+${pc(v)} de recurso por golpe`,cura:v=>`curas +${pc(v)}`,boss:v=>`+${pc(v)} contra chefes`,dur:v=>`efeitos duram ${pc(v)} mais`,servo:v=>`criaturas +${pc(v)} mais fortes`,
  limite:v=>`+${v} criatura no limite`,lento:()=>'golpes básicos deixam lentos',veneno:()=>'golpes básicos envenenam',queima:()=>'golpes básicos queimam',executa:v=>`+${pc(v)} em quem está abaixo de 35% de vida`,
  espinho:v=>`ao ser ferido, devolve ${pc(v)} do seu dano ao redor`,folego:()=>'sobrevive a um golpe fatal por andar',eco:v=>`${pc(v)} de chance de a habilidade recarregar na hora`,
  onda:v=>`${pc(v)} de chance de o golpe soltar uma onda`,escudoAbate:v=>`derrotar um inimigo dá escudo de ${pc(v)} da vida`,curaAbate:v=>`derrotar um inimigo cura ${pc(v)} da vida`};
const efTexto=ef=>{const t=Object.entries(ef).map(([k,v])=>EF_TXT[k](v)).join(', ');return t[0].toUpperCase()+t.slice(1)};
function habTexto({k,q}){
  const d=q.d?`${Math.round(q.d*100)}% do dano`:'',ex=[q.para&&'interrompe chefes',q.lento&&'deixa lentos',q.queima&&'queima',q.veneno&&'envenena',q.maldiz&&'amaldiçoa',q.limpa&&'apaga projéteis',q.puxa&&'puxa os inimigos',q.perfura&&'atravessa',q.cura&&k==='tiro'&&'cura ao acertar',q.inv&&'ficando intocável'].filter(Boolean);
  const base={onda:`Onda ao seu redor: ${d}`,golpe:`Golpe à frente: ${d}`,tiro:`${q.n>1?q.n+' projéteis':'Projétil'}: ${d}${q.n>1?' cada':''}`,area:q.dur?`Área por ${q.dur} s: ${d} a cada 1 s`:`Cai depois de um instante: ${d}`,
    salto:`Salta até o ponto mirado: ${d}`,cura:`Recupera ${pc(q.f||0)} da vida`,escudo:`Escudo de ${pc(q.f||0)} da vida por ${q.dur} s`,servo:`Chama ${q.n} ${{familiar:'familiar',golem:'guardião de pedra',arqueiro:'espírito arqueiro',rei:'colosso'}[q.tipo]}${q.dur?` por ${q.dur} s`:''}`,
    maldicao:`Amaldiçoa a área mirada: ${d}`,armadilha:`Armadilha no chão: ${d}`,buff:`Por ${q.dur} s: `+[q.dano&&`+${pc(q.dano)} de dano`,q.def&&`+${pc(q.def)} de defesa`,q.vel&&`+${pc(q.vel)} de movimento`,q.ritmo&&`ataque ${pc(q.ritmo)} mais rápido`,q.roubo&&`+${q.roubo} de vida por golpe`,q.servo&&`criaturas +${pc(q.servo)}`,q.cura&&'cura contínua',q.forma&&'forma de urso'].filter(Boolean).join(', ')}[k];
  return base+(ex.length?', '+ex.join(', '):'')+'.';
}

// ---------- registro: classes, habilidades e árvores ----------
for(const [id,d] of Object.entries(NOVAS)){
  CLASSES[id]={nome:d.nome,papel:d.papel,barras:d.barras,vida:d.vida,cor:d.cor,basico:d.atk.nome,guia:d.guia,novo:d};
  ARVORES[id]={};let primeira=0;
  Object.entries(d.ramos).forEach(([ramo,l],r)=>{
    ARVORES[id][ramo]=l.map((x,i)=>{
      const nid=`${id}_${r}_${i}`;
      if(x.k){
        const supreme=i===6;
        HAB[nid]={curto:x.curto,cd:x.cd,custo:x.custo,usar:()=>lancar(x),novo:x};
        if(x.q.para)INTERROMPE.push(nid);
        if(r===0&&i===0)PRIMEIRA[id]=nid;if(r===1&&i===0)SEGUNDA[id]=nid;
        return[nid,supreme?'S':'A',1,x.nome,habTexto(x)];
      }
      const [nome,ef,extra]=x,especial=extra==='especial',max=especial?1:typeof extra==='number'?extra:3;
      return[nid,especial?'E':max===1||i===2?'M':'P',max,nome,efTexto(ef)+(max>1?' por grau.':'.'),ef];
    });
  });
  for(const [ramo,l] of Object.entries(ARVORES[id]))l.forEach(([nid,tipo,max,nome,desc,ef],i)=>NOS[nid]={id:nid,cls:id,ramo,linha:i,tipo,max,nome,desc,ef});
  if(!arsenal.classes[id])arsenal.classes[id]={nivel:1,xp:0};
  TIPO_DANO[id]={paladino:'misto',berserker:'fis',assassino:'fis',monge:'fis',arcano:'misto',bruxo:'mag',druida:'misto',invocador:'mag'}[id];
}
if(CLASSES[classeSalva])arsenal.classe=classeSalva;
for(const id of Object.keys(NOVAS))fichaArvore(id);

// ---------- números do herói ----------
const M=(k,h=p)=>(h.mod?.[k]||0);
function vestirNova(h,cls){
  const d=NOVAS[cls],mod={};
  for(const [nid,g] of Object.entries(h.arv||{}))for(const [k,v] of Object.entries(NOS[nid]?.ef||{}))mod[k]=(mod[k]||0)+v*g;
  Object.assign(h,{novo:cls,mod,rec:d.rec.ini,buffs:[],forma:null,servos:[]});
  h.vel*=d.vel*(1+(mod.vel||0));h.max=Math.round(h.max*(1+(mod.vida||0)));h.hp=h.max;
  h.reducao=(h.reducao||0)+(mod.def||0);h.ritmo=(h.ritmo||0)+(mod.ritmo||0);h.crit=(h.crit||0)+(mod.crit||0)+(d.crit||0);h.roubo=(h.roubo||0)+(mod.roubo||0);
}
const bonusBuff=k=>(p.buffs||[]).reduce((s,b)=>s+(b[k]||0),0);
const forcaNova=()=>poder()*(1+M('dano')+bonusBuff('dano'));
const ganharRec=v=>{const d=NOVAS[p.novo];p.rec=Math.min(d.rec.max,(p.rec||0)+v)};
const raioNovo=r=>area(r)*(1+M('area'));
const durNova=s=>s*(1+M('dur'));
function curar(f){const v=curaDe(p.max*f*(1+M('cura')));p.hp=Math.min(p.max,p.hp+v);texto(p.x,p.y-30,'+'+v,'#5fd0c0')}

// ---------- golpe básico ----------
const emUrso=()=>p.forma==='urso';
const ataqueDe=()=>emUrso()?{k:'arco',dano:1,rec:.42,alc:78,ang:1.3}:NOVAS[p.novo].atk;
function atacarNova(){
  const a=ataqueDe();if(a.k!=='tiro'&&!emUrso()&&golpeSequencia())return;
  const forte=basico({recarga:a.rec});if(!forte)return;
  const dano=forcaNova()*a.dano*forte*(1+M('basico'));
  p.golpeN=(p.golpeN||0)+1;bip(a.k==='arco'?420:600,.045,'triangle');
  if(a.k==='tiro')disparar('novo',a,{r:a.r,resta:a.alc+(p.alcance-66)*4,dano,cor:a.cor,basico:true});
  else{
    const alc=a.alc+(p.alcance-66);
    for(const e of [...inimigos]){
      const d=dist(p,e);if(d>alc+e.r)continue;
      let g=Math.atan2(e.y-p.y,e.x-p.x)-p.dir;g=Math.atan2(Math.sin(g),Math.cos(g));
      if(Math.abs(g)<a.ang||d<e.r+p.r+6)ferir(e,dano,'corte');
    }
    rachaPerto(p,alc+10);
  }
  if(M('onda')&&Math.random()<M('onda'))golpear({d:1.2,r:105,cor:p.novo?NOVAS[p.novo].cor:'#f4ecdc'},Math.PI);
}
function golpear(q,ang,x=p.x,y=p.y){
  const r=raioNovo(q.r),dano=forcaNova()*q.d*(1+M('hab'));
  explosoes.push({x,y,r,v:.3,max:.3,cor:q.cor||NOVAS[p.novo].cor});
  for(const e of [...inimigos]){
    const d=Math.hypot(e.x-x,e.y-y);if(d>r+e.r)continue;
    let g=Math.atan2(e.y-y,e.x-x)-p.dir;g=Math.atan2(Math.sin(g),Math.cos(g));
    if(Math.abs(g)>ang&&d>e.r+p.r+10)continue;
    if(q.para&&e.boss&&e.canal)atordoar(e);
    ferir(e,dano,'arte');afligir(e,q);
  }
  rachaPerto({x,y},r+30);
}
function afligir(e,q){
  if(q.lento)lentear(e,durNova(q.lento));if(q.queima)queimar(e,q.queima);
  if(q.veneno&&!e.obj)e.veneno=durNova(q.veneno);if(q.maldiz)amaldicoar(e,durNova(4));
}
function mirado(alc){
  const q=mirar(),d=Math.hypot(q.x-p.x,q.y-p.y),f=d>alc?alc/d:1;
  return{x:clamp(p.x+(q.x-p.x)*f,30,MW-30),y:clamp(p.y+(q.y-p.y)*f,55,MH-30)};
}

// ---------- habilidades ----------
function lancar(x){
  const k=x.k,q=grauUso>=3?grau3(x.k,x.q):x.q,cor=q.cor||NOVAS[p.novo].cor,dano=forcaNova()*(q.d||0)*(1+M('hab'));
  bip(k==='cura'||k==='escudo'?520:220,.25,'sawtooth',.05);
  if(q.inv)p.inv=Math.max(p.inv,q.inv);
  if(typeof UNICAS!=='undefined'&&UNICAS[x.nome]&&UNICAS[x.nome](q,dano,cor)!==false)return; // etapa 6: habilidade com efeito próprio
  if(k==='onda'){if(q.limpa)tiros=tiros.filter(t=>t.meu||dist(p,t)>raioNovo(q.r));golpear({...q,cor},Math.PI);tremor=Math.max(tremor,.15)}
  else if(k==='golpe'){mirar();golpear({...q,cor},q.ang)}
  else if(k==='tiro'){
    mirar();const a=p.dir,total=q.abre>6,passo=q.n>1?q.abre/(total?q.n:q.n-1):0;
    for(let i=0;i<q.n;i++){
      p.dir=q.n>1?a-q.abre/2+passo*i:a;
      disparar('novo',q,{r:q.r,resta:q.alc,dano,cor,perfura:q.perfura?new Set():null,q,habil:true});
    }
    p.dir=a;
  }else if(k==='area'){
    const al=q.eu?{x:p.x,y:p.y}:mirado(420);
    if(q.dur)campo({k:'zona',x:al.x,y:al.y,r:raioNovo(q.r),dur:durNova(q.dur),dano,cor,queima:q.queima,lento:q.lento,veneno:q.veneno,maldiz:q.maldiz,puxa:q.puxa,segue:q.segue});
    else campo({k:'queda',x:al.x,y:al.y,r:raioNovo(q.r),av:q.av||.8,dano,cor,queima:q.queima,veneno:q.veneno,lento:q.lento});
  }else if(k==='salto'){
    const al=mirado(q.alc),g=Math.atan2(al.y-p.y,al.x-p.x);let resta=Math.hypot(al.x-p.x,al.y-p.y);
    p.inv=Math.max(p.inv,.45);faiscas(p.x,p.y,cor,12);
    while(resta>0){const s=Math.min(8,resta),x=p.x+Math.cos(g)*s,y=p.y+Math.sin(g)*s;if(corrida.exp&&!EXP.livre(x,y,p.r))break;p.x=x;p.y=y;resta-=s}
    p.ox=p.x;p.oy=p.y;golpear({...q,cor},Math.PI);faiscas(p.x,p.y,cor,18);tremor=Math.max(tremor,.2);
  }else if(k==='cura'){curar(q.f);faiscas(p.x,p.y,'#5fd0c0',24)}
  else if(k==='escudo'){p.escudo=Math.round(p.max*q.f);p.tEscudo=durNova(q.dur);texto(p.x,p.y-30,'ESCUDO','#8fd3ff')}
  else if(k==='buff'){
    const b={t:durNova(q.dur),dano:q.dano||0,def:q.def||0,vel:q.vel||0,ritmo:q.ritmo||0,roubo:q.roubo||0,servo:q.servo||0,cura:q.cura||0,forma:q.forma,cor};
    p.vel*=1+b.vel;p.reducao=(p.reducao||0)+b.def;p.ritmo=(p.ritmo||0)+b.ritmo;p.roubo+=b.roubo;if(b.forma)p.forma=b.forma;
    p.buffs.push(b);faiscas(p.x,p.y,cor,26);texto(p.x,p.y-40,b.forma?'FORMA DE URSO':'PODER',cor);
  }else if(k==='servo'){
    for(let i=0;i<q.n;i++){
      const s=novoServo(q.tipo==='golem'?'golem':q.tipo==='familiar'?'familiar':q.tipo,q.dur?durNova(q.dur):0);
      s.max=s.hp=Math.round(s.max*(q.tipo==='golem'?2.6:q.tipo==='familiar'?.8:1)*(1+M('servo')));
      if(q.tipo==='golem'){s.r=18}
      if(!q.dur){const iguais=p.servos.filter(x=>x.tipo===s.tipo&&!x.temp);if(iguais.length>=(q.teto||1)+M('limite'))p.servos.splice(p.servos.indexOf(iguais[0]),1)}
      p.servos.push(s);faiscas(s.x,s.y,cor,14);
    }
  }else if(k==='maldicao'){
    const al=mirado(420),r=raioNovo(q.r);explosoes.push({x:al.x,y:al.y,r,v:.4,max:.4,cor:'#c77dff'});
    for(const e of [...inimigos])if(Math.hypot(e.x-al.x,e.y-al.y)<r+e.r){amaldicoar(e,durNova(6));ferir(e,dano,'arte')}
  }else if(k==='armadilha'){
    campo({k:'espinhos',x:p.x,y:p.y,r:raioNovo(40),dur:18,av:.3,dano,cor});
  }
}

// ---------- passo de cada quadro ----------
function fimBuff(b){p.vel/=1+b.vel;p.reducao-=b.def;p.ritmo-=b.ritmo;p.roubo-=b.roubo;if(b.forma&&!p.buffs.some(x=>x!==b&&x.forma))p.forma=null}
function limparBuffs(){for(const h of (typeof todos==='function'&&p?todos():[])){if(!h.buffs)continue;const eu=p;p=h;for(const b of h.buffs)fimBuff(b);h.buffs=[];h.forma=null;p=eu}}
function atualizarNova(dt){
  const d=NOVAS[p.novo],perto=vivos().some(e=>dist(p,e)-e.r<220);
  if(!d.rec.vida)p.rec=clamp(p.rec+((d.rec.regen||0)+M('regen'))*dt-(perto?0:(d.rec.decai||0))*dt,0,d.rec.max);
  for(const b of p.buffs){b.t-=dt;if(b.cura&&p.hp>0)p.hp=Math.min(p.max,p.hp+p.max*.08*dt)}
  for(const b of p.buffs.filter(b=>b.t<=0))fimBuff(b);
  p.buffs=p.buffs.filter(b=>b.t>0);
}
// projétil das classes novas
function voarNovo(m,fim){
  if(m.perfura){
    for(const e of vivos())if(!e.voando&&!m.perfura.has(e)&&Math.hypot(e.x-m.x,e.y-m.y)<e.r+m.r){m.perfura.add(e);acertouNovo(m,e)}
    if(fim)m.fora=true;return;
  }
  const alvo=vivos().find(e=>!e.voando&&Math.hypot(e.x-m.x,e.y-m.y)<e.r+m.r);
  if(!alvo&&!fim)return;
  m.fora=true;
  if(m.q?.raio){acertar(m.x,m.y,raioNovo(m.q.raio),m.dano,{cor:m.cor});rachaPerto(m,40)}
  else if(alvo)acertouNovo(m,alvo);
}
function acertouNovo(m,e){
  if(m.q?.para&&e.boss&&e.canal)atordoar(e);
  ferir(e,m.dano,m.basico?'corte':'arte');if(m.q)afligir(e,m.q);
  if(m.q?.cura)curar(m.q.cura);
}
// acertos, golpes recebidos e abates
function aoAcertar(e,fonte){
  if(e.obj||fonte!=='corte')return;
  const d=NOVAS[p.novo];if(d.rec.golpe)ganharRec(d.rec.golpe*(1+M('ganho')));
  if(M('lento'))lentear(e,1.5);if(M('veneno'))e.veneno=durNova(3);if(M('queima'))queimar(e,2);
}
function sofreuNova(){
  const d=NOVAS[p.novo];if(d.rec.sofrer)ganharRec(d.rec.sofrer);
  if(M('espinho'))golpear({d:M('espinho'),r:95,cor:'#aab2c2'},Math.PI);
}
function abateuNova(){
  if(M('curaAbate'))p.hp=Math.min(p.max,p.hp+curaDe(p.max*M('curaAbate')));
  if(M('escudoAbate')){p.escudo=Math.min(p.max*.4,(p.escudo||0)+p.max*M('escudoAbate'));p.tEscudo=Math.max(p.tEscudo||0,5)}
}

// ---------- combate, desenho e telas genéricas ----------
for(const [id,d] of Object.entries(NOVAS)){
  ACOES_CLASSE[id]={corte:atacarNova};
  BASICOS[id]=d.atk.k==='tiro'?{alcance:d.atk.alc}:{alcance:d.atk.alc};
  RECURSO[id]=()=>[d.rec.vida?p.hp/p.max:p.rec/d.rec.max,d.cor,0];
  DESENHO[id]=()=>{
    const {x,y,dir}=p;circulo(x,y+13,12,'rgba(0,0,0,.3)');
    if(p.inv>0&&Math.floor(tempo*16)%2)g.globalAlpha=.45;
    circulo(x,y,emUrso()?p.r+6:p.r,emUrso()?'#8a5a2b':d.veste[0]);circulo(x+Math.cos(dir)*5,y+Math.sin(dir)*5,7,'#f4d9b5');
    const a=dir+(p.corte>0?.35:.95);g.strokeStyle=d.cor;g.lineWidth=4;g.beginPath();g.moveTo(x+Math.cos(a)*10,y+Math.sin(a)*10);g.lineTo(x+Math.cos(a)*28,y+Math.sin(a)*28);g.stroke();
    g.globalAlpha=1;
  };
  RETRATOS[id]=svg(tunica(d.veste[0])+rosto+`<rect x="34" y="-40" width="8" height="80" rx="3" fill="${d.cor}"/>`);
}
