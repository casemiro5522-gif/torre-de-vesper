// Tocador da biblioteca Vésper (WebAudio, sem dependências). Uso:
//   await Som.iniciar('assets/');  Som.tocar('golpe_espada_1');  Som.variar('passo_pedra');
//   Som.tocar('goblin_ataque', {x: dx, z: dz});  Som.musica('mus_combate');  Som.ambiente('amb_cripta');
// Chame Som.iniciar depois de um clique (regra dos navegadores).
const Som = (() => {
  let ctx, base, cat = {}, buf = {}, bus = {}, atual = {};
  const vol = { efeitos: .9, musica: .5, ambiente: .6 };
  async function iniciar(pasta = 'assets/') {
    base = pasta; ctx = ctx || new AudioContext(); await ctx.resume();
    for (const k in vol) { bus[k] = ctx.createGain(); bus[k].gain.value = vol[k]; bus[k].connect(ctx.destination); }
    for (const s of await (await fetch(base + 'catalogo.json')).json()) cat[s.id] = s;
  }
  function carregar(id) {
    if (!cat[id]) throw new Error('Som inexistente: ' + id);
    return buf[id] = buf[id] || fetch(base + cat[id].arquivo).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a));
  }
  // x = direita(+)/esquerda(-), z = frente(-)/trás(+), em metros, relativo à câmera
  async function tocar(id, { x, z, volume = 1, tom = 1, abafado = false } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = await carregar(id);
    s.playbackRate.value = tom; g.gain.value = volume; s.connect(g);
    let fim = g;
    if (abafado) { const f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 900, Q: .7 }); fim = g.connect(f); } // parede no meio: som abafado
    if (x !== undefined) {
      const p = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2, maxDistance: 30, positionX: x, positionZ: z });
      fim = g.connect(p);
    }
    fim.connect(bus.efeitos); s.start(); return s;
  }
  const pontasCache = new WeakMap();
  function pontas(b) {
    if (pontasCache.has(b)) return pontasCache.get(b);
    const d = b.getChannelData(0), lim = 1e-4; let i = 0, j = d.length - 1;
    while (i < d.length && Math.abs(d[i]) < lim) i++; while (j > i && Math.abs(d[j]) < lim) j--;
    const r = [i / b.sampleRate, (j + 1) / b.sampleRate]; pontasCache.set(b, r); return r;
  }
  function variar(prefixo, op = {}) {
    const l = Object.keys(cat).filter(k => k === prefixo || new RegExp('^' + prefixo + '_\\d+$').test(k));
    return tocar(l[Math.random() * l.length | 0], { tom: .94 + Math.random() * .12, ...op });
  }
  async function laco(canal, id, fade = 1.5) {
    if (atual[canal]?.id === id) return;
    const velho = atual[canal], meu = atual[canal] = { id };
    if (velho?.g) { velho.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); velho.s.stop(ctx.currentTime + fade); }
    if (!id) return;
    const b = await carregar(id); if (atual[canal] !== meu) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.loop = true; const [ini, fim_] = pontas(b); s.loopStart = ini; s.loopEnd = Math.min(fim_, ini + cat[id].duracao); // pula o silêncio que o MP3 põe nas pontas
    g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, fade / 3);
    s.connect(g).connect(bus[canal]); s.start(); Object.assign(meu, { s, g });
  }
  return { iniciar, tocar, variar, musica: (id, f) => laco('musica', id, f), ambiente: (id, f) => laco('ambiente', id, f),
    volume: (canal, v) => { vol[canal] = v; if (bus[canal]) bus[canal].gain.value = v; } };
})();
