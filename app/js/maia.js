/* ===== Moteur Maia-3 (jeu « humain » à un niveau Elo donné) =====
   Bibliothèques (scripts) : onnxruntime-web, chess.js et maia3-js servis avec la page (vendor/lib/),
   via l'import map d'index.html, pour fonctionner hors ligne. maia3-js retombe sur jsDelivr en secours.
   Fichiers binaires : servis par l'artifact lui-même (vendor/), car la page n'a pas le droit de
   télécharger des fichiers sur un CDN. Le modèle est en base64 dans un .txt (le serveur refuse les .onnx).
   Chargement paresseux : rien n'est téléchargé tant que Maia n'est pas choisie comme adversaire.
   Tests hors ligne : définir window.MAIA_MODULE = 'http://localhost:8765/tools/fake-maia.js'. */
const Maia = (() => {
  const VER = { maia: '0.2.0', ort: '1.22.0' };
  const MODULE = new URL('vendor/lib/maia3-js/index.web.js', document.baseURI).href;
  const MODULE_CDN = 'https://cdn.jsdelivr.net/npm/maia3-js@' + VER.maia + '/dist/web/index.web.js';
  const FILES = { wasm: 'vendor/ort-wasm-simd-threaded.wasm', model: 'vendor/maia3_5m.onnx.b64.txt', glue: 'vendor/lib/onnxruntime-web/ort-wasm-simd-threaded.js' };
  const SIZE = 11210254 + 30066696;   // octets à télécharger la première fois (pour la progression)
  const CACHE = 'echiquier-maia-' + VER.ort + '-' + VER.maia;
  let status = 'off', maia = null, job = 0, got = 0, error = '', tick = 0;
  const subs = new Set();
  const setStatus = s => { status = s; subs.forEach(f => f(s)); };

  function unb64(t) {
    t = t.trim();
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t);
    const b = atob(t), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  /* Télécharge un fichier de la page, avec cache durable (Cache Storage) et progression */
  async function grab(url) {
    let c = null;
    try { c = await caches.open(CACHE); const hit = await c.match(url); if (hit) { const b = await hit.arrayBuffer(); got += b.byteLength; setStatus('loading'); return b; } } catch (e) { c = null; }
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' : HTTP ' + r.status);
    const rd = r.body.getReader(), parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      parts.push(value); n += value.length; got += value.length;
      if (Date.now() - tick > 200) { tick = Date.now(); setStatus('loading'); }   // progression, sans tout redessiner à chaque paquet
    }
    const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    if (c) c.put(url, new Response(out.slice().buffer)).catch(() => {});
    return out.buffer;
  }
  async function load() {
    if (window.MAIA_MODULE) {                       // faux moteur pour les tests
      const M = await import(window.MAIA_MODULE);
      maia = new M.Maia3({}); await maia.load(); return;
    }
    const [ort, M] = await Promise.all([import('onnxruntime-web'), import(MODULE).catch(() => import(MODULE_CDN))]);
    const [wasm, b64] = await Promise.all([grab(FILES.wasm), grab(FILES.model)]);
    ort.env.wasm.wasmBinary = wasm; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = { mjs: new URL(FILES.glue, document.baseURI).href };   // petit module d'amorçage, servi avec la page
    const bytes = unb64(new TextDecoder().decode(b64));
    maia = new M.Maia3({ variant: '5m', modelBytes: bytes });
    await maia.load();
  }
  function init() {
    if (status === 'loading' || status === 'ready') return;
    got = 0; error = ''; setStatus('loading');
    load().then(() => setStatus('ready'), e => { error = (e && e.message) || String(e); maia = null; setStatus('failed'); });
  }
  return {
    get status() { return status; },
    get error() { return error; },
    /* part téléchargée, entre 0 et 1 */
    get progress() { return Math.min(1, got / SIZE); },
    size: SIZE,
    onStatus(f) { subs.add(f); },
    init,
    /* j = {fen, baseFen, moves (UCI depuis baseFen), elo, oppoElo, onBest(uci), onFail} */
    play(j) {
      const id = ++job;
      const go = () => {
        if (id !== job) return;
        if (status !== 'ready') { j.onFail && j.onFail(); return; }
        const q = { fen: j.fen, selfElo: j.elo, oppoElo: j.oppoElo || j.elo, temperature: 1, topP: 0.98 };
        if (j.moves && j.moves.length) { q.priorMoves = j.moves; if (j.baseFen) q.baseFen = j.baseFen; }
        maia.predict(q).then(r => { if (id === job && j.onBest) j.onBest(r.bestMove); },
          e => { if (id !== job) return;
            /* historique refusé : on retente sur la position seule */
            if (q.priorMoves) maia.predict({ fen: j.fen, selfElo: q.selfElo, oppoElo: q.oppoElo, temperature: 1, topP: 0.98 }).then(r => { if (id === job) j.onBest(r.bestMove); }, () => { if (id === job && j.onFail) j.onFail(); });
            else if (j.onFail) j.onFail(); });
      };
      if (status === 'ready') { go(); return; }
      init();
      if (status === 'failed') { j.onFail && j.onFail(); return; }
      const wait = s => { if (s === 'ready' || s === 'failed') { subs.delete(wait); go(); } };
      subs.add(wait);
    },
    stop() { job++; }
  };
})();
