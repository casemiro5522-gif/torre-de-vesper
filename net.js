"use strict";
// Conexão direta entre navegadores (WebRTC, via PeerJS). A sala é um código curto.
const Rede=(()=>{
  const PREFIXO='torre-de-vesper-';
  let peer=null,eu={peer:'',sameTab:true,presence:{}};
  const outros=new Map();
  const mandar=c=>{try{if(c.open)c.send(eu.presence)}catch(e){}};
  function ligar(conn){
    const reg={peer:conn.peer,sameTab:false,presence:{},conn};
    conn.on('data',d=>{if(d&&typeof d==='object')reg.presence=d});
    conn.on('open',()=>{outros.set(conn.peer,reg);mandar(conn)});
    conn.on('close',()=>outros.delete(conn.peer));
    conn.on('error',()=>outros.delete(conn.peer));
    conn.on('iceStateChanged',s=>{if(s==='failed'||s==='disconnected'||s==='closed')outros.delete(conn.peer)});
  }
  function abrir(id){
    return new Promise((ok,erro)=>{
      if(typeof Peer!=='function')return erro(new Error('sem-biblioteca'));
      const opts={...(window.PEER_OPTS||{})};
      peer=id?new Peer(id,opts):new Peer(opts);
      const t=setTimeout(()=>erro(new Error('tempo')),15000);
      peer.on('open',i=>{clearTimeout(t);eu.peer=i;ok()});
      peer.on('error',e=>{clearTimeout(t);erro(new Error(e.type||'erro'))});
    });
  }
  function fechar(){
    for(const r of outros.values())try{r.conn.close()}catch(e){}
    outros.clear();try{peer?.destroy()}catch(e){}
    peer=null;eu={peer:'',sameTab:true,presence:{}};
  }
  return{
    async criar(){
      fechar();
      const letras='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const codigo=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>letras[n%letras.length]).join('');
      await abrir(PREFIXO+codigo);
      peer.on('connection',c=>{if(outros.size<6)ligar(c);else c.close()});
      return codigo;
    },
    async entrar(codigo){
      fechar();await abrir();
      const id=PREFIXO+codigo,conn=peer.connect(id,{reliable:true,serialization:'json'});
      ligar(conn);
      await new Promise((ok,erro)=>{
        const t=setTimeout(()=>erro(new Error('tempo')),15000);
        conn.on('open',()=>{clearTimeout(t);ok()});
        peer.on('error',e=>{clearTimeout(t);erro(new Error(e.type||'erro'))});
      });
      return id;
    },
    fechar,
    peers:()=>[eu,...outros.values()],
    presence(patch){Object.assign(eu.presence,patch);for(const r of outros.values())mandar(r.conn)}
  };
})();
