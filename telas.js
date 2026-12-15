"use strict";
// Molde comum das telas: moldura, ícones e categorias de equipamento. Só aparência; nenhuma regra mora aqui.
const Telas=(()=>{
  const ic=(n,cl='')=>`<svg class="ic ${cl}" viewBox="0 0 512 512" aria-hidden="true">${IC[n]||IC['magic-swirl']||''}</svg>`;
  // toda tela passa por aqui (mostrar); o menu e o título desfazem a moldura pelo CSS
  const moldura=html=>`<div class="moldura"><i class="canto c1"></i><i class="canto c2"></i><i class="canto c3"></i><i class="canto c4"></i>${html}</div>`;
  const ICONE_ESPACO={arma:'broadsword',secundaria:'round-shield',capacete:'visored-helm',peitoral:'breastplate',calcas:'leg-armor',luvas:'gauntlet',botas:'boots',anel1:'ring',anel2:'ring',amuleto:'gem-pendant',habilidade:'magic-swirl',companheiro:'paw'};
  const CATEGORIAS=[['tudo','Tudo',null],['armas','Armas',['arma','secundaria']],['armaduras','Armaduras',['capacete','peitoral','calcas','luvas','botas']],['acessorios','Acessórios',['anel','amuleto']],['outros','Outros',['habilidade','companheiro']]];
  return{ic,moldura,ICONE_ESPACO,CATEGORIAS};
})();
