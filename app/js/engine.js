/* ===== Moteur Stockfish, dans un Web Worker =====
   1er choix : Stockfish 19 « lite » mono-fil (stockfish.js de Nathan Rugg), servi par la page depuis vendor/.
     Le script trouve son .wasm grâce à l'adresse passée après le « # ».
   2e choix : le même script chargé via un worker blob (si le navigateur refuse le worker direct).
   Secours : Stockfish 10 en JavaScript depuis jsdelivr ou unpkg. */
const Engine = (() => {
  const URLS = ['https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js', 'https://unpkg.com/stockfish.js@10.0.2/stockfish.js'];
  const LOCAL_JS = 'vendor/stockfish-19-lite-single.js', LOCAL_WASM = 'vendor/stockfish-19-lite-single.wasm';
  let w = null, status = 'off', job = null, pending = null, searching = false, timer = null, tries = [], name = 'Stockfish 19';
  const subs = new Set();
  const setStatus = s => { status = s; subs.forEach(f => f(s)); };
  const send = c => { try { w && w.postMessage(c); } catch (e) {} };
  const blobWorker = src => new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));

  /* Les façons de démarrer le moteur, dans l'ordre d'essai */
  function attempts() {
    const legacy = { name: 'Stockfish 10', make: () => blobWorker('var U=' + JSON.stringify(window.ENGINE_URLS || URLS) + ';var ok=false;for(var i=0;i<U.length&&!ok;i++){try{importScripts(U[i]);ok=true}catch(e){}}if(!ok)postMessage("__fail__");') };
    if (window.ENGINE_URLS) return [legacy];   // tests : moteur simulé
    const js = new URL(window.ENGINE_LOCAL || LOCAL_JS, document.baseURI).href, wasm = '#' + encodeURIComponent(new URL(LOCAL_WASM, document.baseURI).href);
    return [
      { name: 'Stockfish 19', make: () => new Worker(js + wasm) },
      { name: 'Stockfish 19', make: () => new Worker(URL.createObjectURL(new Blob(['importScripts(' + JSON.stringify(js) + ')'], { type: 'application/javascript' })) + wasm) },
      legacy
    ];
  }
  function init() {
    if (w || status === 'failed') return;
    setStatus('loading');
    tries = attempts();
    next();
  }
  /* Essaie la façon suivante ; échec définitif quand il n'en reste plus */
  function next() {
    clearTimeout(timer);
    try { w && w.terminate(); } catch (e) {}
    w = null;
    const t = tries.shift();
    if (!t) { fail(); return; }
    name = t.name;
    try { w = t.make(); } catch (e) { next(); return; }
    w.onmessage = e => onLine(String(e.data));
    w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); if (status === 'ready') fail(); else next(); };
    send('uci');
    timer = setTimeout(() => { if (status !== 'ready') next(); }, 30000);
  }
  function fail() {
    clearTimeout(timer);
    try { w && w.terminate(); } catch (e) {}
    w = null; searching = false;
    const j = job || pending; job = pending = null;
    setStatus('failed');
    if (j && j.onFail) j.onFail();
  }
  function run(j) {
    job = j; searching = true;
    send('setoption name MultiPV value ' + (j.multipv || 1));
    send('setoption name Skill Level value ' + (j.skill == null ? 20 : j.skill));
    send('position fen ' + j.fen);
    send('go ' + (j.go || 'depth 18'));
  }
  function onLine(line) {
    if (line === '__fail__') { if (status === 'ready') fail(); else next(); return; }
    if (line === 'uciok') { send('isready'); return; }
    if (line === 'readyok' && status !== 'ready') {
      clearTimeout(timer); setStatus('ready');
      if (pending) { const p = pending; pending = null; run(p); }
      return;
    }
    if (line.startsWith('bestmove')) {
      searching = false;
      const j = job; job = null;
      if (j && !j.stale && j.onBest) j.onBest(line.split(' ')[1]);
      if (pending) { const p = pending; pending = null; run(p); }
      return;
    }
    if (line.startsWith('info') && job && !job.stale && job.onInfo && / pv /.test(line) && !/(lower|upper)bound/.test(line)) {
      const t = line.split(' '), g = k => { const i = t.indexOf(k); return i >= 0 ? t[i + 1] : null; };
      const si = t.indexOf('score');
      job.onInfo({
        depth: +g('depth'), multipv: +(g('multipv') || 1), nps: +(g('nps') || 0),
        cp: t[si + 1] === 'cp' ? +t[si + 2] : null, mate: t[si + 1] === 'mate' ? +t[si + 2] : null,
        pv: t.slice(t.indexOf('pv') + 1)
      });
    }
  }
  return {
    get status() { return status; },
    get name() { return name; },   // « Stockfish 19 » ou « Stockfish 10 » (secours)
    onStatus(f) { subs.add(f); },
    init,
    /* j = {fen, multipv, skill, go, onInfo, onBest, onFail} */
    start(j) {
      init();
      if (status === 'failed') { j.onFail && j.onFail(); return; }
      if (job) job.stale = true;
      if (status !== 'ready') { pending = j; return; }
      if (searching) { pending = j; send('stop'); return; }
      run(j);
    },
    stop() { pending = null; if (job) job.stale = true; if (searching) send('stop'); }
  };
})();

/* Convertit une suite UCI en coups (avec SAN) depuis une position */
function uciLine(s, pv, max) {
  const out = [];
  for (const u of pv.slice(0, max || 99)) {
    const from = sqIdx(u.slice(0, 2)), to = sqIdx(u.slice(2, 4)), pr = u[4] || '';
    const ls = legal(s);
    const m = ls.find(x => x.from === from && x.to === to && (x.promo || '') === pr);
    if (!m) break;
    out.push({ m, san: toSAN(s, m, ls), s, num: s.full, color: s.turn });
    s = makeMove(s, m);
  }
  return out;
}
/* Score vu des Blancs */
function whiteScore(info, turn) {
  const k = turn === 'w' ? 1 : -1;
  return info.mate != null ? { mate: info.mate * k } : { cp: info.cp * k };
}
function scoreText(sc) {
  if (sc.mate != null) return (sc.mate > 0 ? '#' : '#-') + Math.abs(sc.mate);
  const v = sc.cp / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
}
function scorePct(sc) {   // part blanche de la barre, 0..100
  if (sc.mate != null) return sc.mate > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * sc.cp)) - 1);
}

/* Texte court écrit dans la barre : +1.2, −0.4, +12, #3, #-3 */
function barText(sc) {
  if (sc.mate != null) return (sc.mate > 0 ? '#' : '#-') + Math.abs(sc.mate);
  const v = sc.cp / 100, a = Math.abs(v);
  if (a < 0.05) return '0.0';
  return (v > 0 ? '+' : '−') + (a < 10 ? a.toFixed(1) : Math.round(a));
}
/* Lecture en mots, pour un joueur qui apprend à lire l'évaluation */
function scoreWords(sc) {
  if (sc.mate != null) {
    const n = Math.abs(sc.mate), who = sc.mate > 0 ? 'Les Blancs' : 'Les Noirs';
    return who + ' matent en ' + n + ' coup' + (n > 1 ? 's' : '');
  }
  const a = Math.abs(sc.cp) / 100, side = sc.cp > 0 ? 'aux Blancs' : 'aux Noirs';
  if (a < 0.5) return 'Position équilibrée';
  if (a < 1.5) return 'Léger avantage ' + side;
  if (a < 3) return 'Net avantage ' + side;
  return 'Avantage décisif ' + side;
}

/* Profondeur visée, et profondeur à partir de laquelle on enregistre */
const EV_FULL = 22, EV_MIN = 14;

/* ===== Mémoire des évaluations, par position (navigateur) =====
   clé = FEN sans les compteurs de coups ; valeur = { sc (vue des Blancs), d (profondeur), ok (calcul terminé), l: [[sc, pv]], t } */
const EvalCache = (() => {
  const KEY = 'echiquier-evals-v1', MAX = 2000, KEEP = 1500;
  let db = null, timer = null;
  const load = () => { if (!db) { try { db = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { db = {}; } } return db; };
  const key = s => toFEN(s).split(' ').slice(0, 4).join(' ');
  function flush() {
    timer = null;
    const ks = Object.keys(db);
    if (ks.length > MAX) ks.sort((a, b) => db[a].t - db[b].t).slice(0, ks.length - KEEP).forEach(k => delete db[k]);
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  return {
    /* une évaluation faite par un autre moteur (ex. Stockfish 10) reste affichée mais sera recalculée */
    get(s) { const e = load()[key(s)]; if (!e) return null; return e.e === Engine.name ? e : Object.assign({}, e, { ok: false }); },
    put(s, e) { load()[key(s)] = Object.assign(e, { e: Engine.name, t: Date.now() }); if (!timer) timer = setTimeout(flush, 800); },
    count() { return Object.keys(load()).length; }
  };
})();
