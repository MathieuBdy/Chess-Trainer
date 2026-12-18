/* ===== Outils d'entraînement : recherche de mat, calcul des prises, déroulé des exercices ===== */
const PVAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const isMate = s => !legal(s).length && inCheck(s);
function endState(n) {   // n : nœud (avec parent) ou position seule
  const s = n.s || n, ls = legal(s);
  if (!ls.length) return inCheck(s) ? { result: s.turn === 'w' ? '0-1' : '1-0', reason: 'échec et mat' } : { result: '1/2-1/2', reason: 'pat' };
  if (s.half >= 100) return { result: '1/2-1/2', reason: 'règle des 50 coups' };
  if (n.s) {
    const key = x => toFEN(x).split(' ').slice(0, 4).join(' ');
    const k = key(s); let c = 0;
    for (let p = n; p; p = p.parent) if (key(p.s) === k) c++;
    if (c >= 3) return { result: '1/2-1/2', reason: 'triple répétition' };
  }
  const rest = s.b.filter(p => p && p.toLowerCase() !== 'k');
  if (!rest.length || (rest.length === 1 && /[nbNB]/.test(rest[0]))) return { result: '1/2-1/2', reason: 'matériel insuffisant' };
  return null;
}
function sameMove(a, b) { return a && b && a.from === b.from && a.to === b.to && (a.promo || '') === (b.promo || ''); }

/* Mat forcé en n coups au plus pour le camp au trait : renvoie le coup ou null */
function mateMove(s, n) {
  const ls = legal(s);
  const ordered = ls.map(m => ({ m, s2: makeMove(s, m) })).sort((a, b) => inCheck(b.s2) - inCheck(a.s2));
  for (const { m, s2 } of ordered) if (isMate(s2)) return m;
  if (n <= 1) return null;
  for (const { m, s2 } of ordered) {
    const rs = legal(s2);
    if (!rs.length) continue;           // pat
    if (rs.every(r => mateMove(makeMove(s2, r), n - 1))) return m;
  }
  return null;
}
/* Réponse qui retarde le plus le mat (n = coups restants à l'attaquant) */
function longestDefence(s, n) {
  let best = null, bestD = -1;
  for (const r of legal(s)) {
    const s2 = makeMove(s, r);
    let d = 1; while (d <= n && !mateMove(s2, d)) d++;
    if (d > bestD) { bestD = d; best = r; }
  }
  return best;
}

/* Calcul simple sur les prises (quiescence) : valeur matérielle pour le camp au trait */
function matOf(s, c) { let d = 0; for (const p of s.b) if (p) d += (colorOf(p) === c ? 1 : -1) * PVAL[p.toLowerCase()]; return d; }
function qsearch(s, a, b, depth) {
  const stand = matOf(s, s.turn);
  if (depth <= 0) return { v: stand };
  if (stand >= b) return { v: stand };
  let best = { v: stand };
  if (stand > a) a = stand;
  const caps = legal(s).filter(m => s.b[m.to] || m.flag === 'e').sort((x, y) => PVAL[(s.b[y.to] || 'p').toLowerCase()] - PVAL[(s.b[x.to] || 'p').toLowerCase()]);
  for (const m of caps) {
    const r = qsearch(makeMove(s, m), -b, -a, depth - 1);
    const v = -r.v;
    if (v > best.v) best = { v, m };
    if (v > a) a = v;
    if (a >= b) break;
  }
  return best;
}
/* Ce coup laisse-t-il du matériel ? gain < 0 = perte. reply = meilleure prise adverse */
function moveSafety(s, m) {
  const me = s.turn, before = matOf(s, me);
  const s2 = makeMove(s, m);
  if (isMate(s2)) return { gain: 99, reply: null };
  const r = qsearch(s2, -1e9, 1e9, 6);
  return { gain: -r.v - before, reply: r.m || null, s2 };
}

/*
  Déroulé d'un exercice sur un échiquier (createBoard).
  step.t : 'line' (sol = [[coups acceptés], réponse, [coups acceptés], ...]), 'mate' (n), 'defi' (goal 'mate' | 'promo')
  cb.onStatus(kind, text) : 'todo' | 'ok' | 'ko' | 'wait' | 'done' | 'info'
*/
function createRunner(board, cb) {
  const R = { step: null, s: null, last: null, idx: 0, left: 0, errors: 0, busy: false, done: false, side: 'w', hist: [] };
  const say = (k, t) => cb.onStatus && cb.onStatus(k, t);
  const show = () => { board.s = R.s; board.last = R.last; board.render(); };
  function apply(m) { R.hist.push({ s: R.s, last: R.last }); R.last = m; R.s = makeMove(R.s, m); }
  R.start = function (step) {
    R.step = step; R.s = parseFEN(step.fen); R.last = null; R.idx = 0; R.errors = 0; R.busy = false; R.done = false; R.hist = [];
    R.side = R.s.turn; R.left = step.n || 0; R.hintLevel = 0;
    board.flipped = R.side === 'b'; board.shapes = (step.shapes || []).map(x => Object.assign({}, x)); board.eng = []; board.sel = null;
    show();
    say('todo', step.t === 'defi' ? 'À toi de jouer.' : (R.side === 'w' ? 'Les Blancs jouent.' : 'Les Noirs jouent.'));
  };
  R.movable = () => R.step && !R.done && !R.busy && R.s.turn === R.side;
  function finish(text) { R.done = true; R.busy = false; show(); say('done', text); cb.onDone && cb.onDone(R.errors); }
  function reject(m, text) {
    R.errors++;
    R.busy = true;
    const keep = R.s, keepLast = R.last;
    board.s = makeMove(R.s, m); board.last = m; board.render();
    say('ko', text);
    setTimeout(() => { R.s = keep; R.last = keepLast; R.busy = false; show(); }, 650);
  }
  R.onMove = function (m) {
    if (!R.movable()) return;
    const st = R.step;
    board.shapes = [];
    if (st.t === 'line') {
      const acc = st.sol[R.idx].map(x => parseSAN(R.s, x)).filter(Boolean);
      if (!acc.some(a => sameMove(a, m))) { reject(m, 'Ce n\'est pas le coup attendu. Réessaie.'); return; }
      apply(m); R.idx++;
      if (R.idx >= st.sol.length) { finish(st.after || 'Bravo !'); return; }
      R.busy = true; show(); say('ok', 'Bien ! Réponse de l\'adversaire…');
      setTimeout(() => {
        const r = parseSAN(R.s, st.sol[R.idx]); R.idx++;
        if (r) apply(r);
        R.busy = false;
        if (R.idx >= st.sol.length) { finish(st.after || 'Bravo !'); return; }
        show(); say('todo', 'À toi : continue.');
      }, 600);
      return;
    }
    if (st.t === 'mate') {
      const s2 = makeMove(R.s, m);
      if (isMate(s2)) { apply(m); finish(st.after || 'Échec et mat !'); return; }
      if (R.left <= 1 || !legal(s2).length || !mateCheck(s2, R.left - 1)) { reject(m, 'Ce coup ne force pas le mat. Réessaie.'); return; }
      apply(m); R.left--;
      R.busy = true; show(); say('ok', 'Bien ! Réponse de l\'adversaire…');
      setTimeout(() => { apply(longestDefence(R.s, R.left)); R.busy = false; show(); say('todo', 'À toi : mat en ' + R.left + '.'); }, 600);
      return;
    }
    if (st.t === 'defi') {
      apply(m);
      if (goalReached(m)) { finish(st.after || 'Défi réussi !'); return; }
      const e = endState(R.s);
      if (e) { R.done = true; show(); say('ko', e.reason === 'pat' ? 'Pat : partie nulle. Recommence et laisse une case au roi.' : 'Partie nulle (' + e.reason + '). Recommence.'); return; }
      R.busy = true; show(); say('wait', 'Stockfish réfléchit…');
      const node = R.s;
      Engine.start({
        fen: toFEN(node), multipv: 1, skill: 20, go: 'depth 10',
        onBest: u => {
          if (R.s !== node) return;
          const mv = uciLine(node, [u], 1)[0];
          R.busy = false;
          if (!mv) { show(); return; }
          apply(mv.m); show();
          const e2 = endState(R.s);
          if (e2) { R.done = true; say('ko', 'Partie nulle (' + e2.reason + '). Recommence.'); return; }
          say('todo', 'À toi de jouer.');
        },
        onFail: () => { R.busy = false; say('ko', 'Le moteur n\'a pas pu se charger : ce défi n\'est pas disponible ici.'); }
      });
    }
  };
  function mateCheck(s2, n) { return legal(s2).every(r => mateMove(makeMove(s2, r), n)); }
  function goalReached(m) {
    const st = R.step;
    if (st.goal === 'mate') return isMate(R.s);
    if (st.goal === 'promo' && m.promo) {
      const opp = R.side === 'w' ? 'b' : 'w';
      return !attacked(R.s.b, m.to, opp) || attacked(R.s.b, m.to, R.side);
    }
    return false;
  }
  R.hint = function () {
    const st = R.step; if (!st || R.done) return;
    let m = null;
    if (st.t === 'line') m = parseSAN(R.s, st.sol[R.idx][0]);
    else if (st.t === 'mate') m = mateMove(R.s, R.left);
    if (m) {
      R.errors++;
      board.shapes = R.hintLevel ? [{ t: 'a', f: m.from, to: m.to, c: 'g' }] : [{ t: 'c', s: m.from, c: 'g' }];
      R.hintLevel = (R.hintLevel || 0) + 1; board.render();
      say('info', R.hintLevel > 1 ? 'La flèche montre le coup.' : 'Le cercle montre la pièce à jouer. Clique encore sur Indice pour voir le coup.');
      return;
    }
    if (st.t === 'defi') {
      say('wait', 'Je demande à Stockfish…');
      const node = R.s;
      Engine.start({ fen: toFEN(node), multipv: 1, skill: 20, go: 'depth 12', onBest: u => { if (R.s !== node) return; const mv = uciLine(node, [u], 1)[0]; if (mv) { board.shapes = [{ t: 'a', f: mv.m.from, to: mv.m.to, c: 'g' }]; board.render(); say('info', 'Suggestion : ' + mv.san); } }, onFail: () => say('ko', 'Moteur indisponible.') });
    }
  };
  R.undo = function () {   // défi : reprendre le dernier coup joué par l'élève
    if (!R.step || R.step.t !== 'defi' || R.busy) return;
    while (R.hist.length) { const h = R.hist.pop(); R.s = h.s; R.last = h.last; if (R.s.turn === R.side) break; }
    R.done = false; show(); say('todo', 'À toi de jouer.');
  };
  return R;
}
