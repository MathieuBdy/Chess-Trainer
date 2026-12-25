{
const SAMPLE = "[Event \"Partie d'exemple\"]\n[Site \"?\"]\n[Date \"2026.12.09\"]\n[White \"Élève\"]\n[Black \"Bot 1200\"]\n[Result \"*\"]\n[Opening \"Système de Londres\"]\n\n{Partie d'exemple fictive : clique sur les coups, utilise les flèches du clavier, ajoute tes propres variantes.} 1. d4 d5 2. Bf4 {[%csl Gf4] Le fou sort AVANT e3 : sinon il resterait enfermé derrière ses pions. C'est l'idée de base du Londres.} 2... Nf6 3. e3 e6 4. Nf3 c5 5. c3 {[%cal Gc3d4,Ge3d4] Le triangle c3-d4-e3 rend le centre très solide.} 5... Nc6 6. Nbd2 Bd6 {Les Noirs proposent l'échange des fous de cases noires.} 7. Bg3 {[%cal Gf4g3] On garde le fou : il surveille e5 et h2-b8.} 7... O-O 8. Bd3 b6 9. Ne5 {[%csl Ge5][%cal Gf2f4,Gd1f3] Plan typique : cavalier en e5, puis f4 et Qf3 pour attaquer le roque.} 9... Bb7 (9... Bxe5 10. dxe5 Nd7 11. f4 {Le pion e5 gagne de l'espace et chasse le cavalier de f6, le meilleur défenseur du roi noir.}) 10. f4 Ne7 11. Qf3 Nf5 12. Bxf5 exf5 {[%csl Rf5,Rf7] Pions doublés en f pour les Noirs. Le cavalier e5 reste solidement installé, soutenu par d4 et f4.} 13. O-O *\n";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAGCLS = { 1: 'good', 3: 'good', 2: 'bad', 6: 'bad', 4: 'blun', 5: 'int' };
const NAGSYM = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!' };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
/* Téléphone, échiquier épinglé : ramène le début du texte juste sous l'échiquier */
function remonter(vue) {
  if (!matchMedia('(max-width:899px) and (min-height:520px)').matches) return;
  const a = document.querySelector('#v-' + vue + ' .app'), y = a.getBoundingClientRect().top + window.scrollY;
  if (window.scrollY > y) window.scrollTo(0, y);
}
const plur = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');
const today = () => { const d = new Date(); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
function material(s) { let d = 0; for (const p of s.b) if (p) d += (p === p.toUpperCase() ? 1 : -1) * VAL[p.toLowerCase()]; return d; }
function pathOf(n) { const p = []; while (n.parent) { p.unshift(n.parent.children.indexOf(n)); n = n.parent; } return p; }
function follow(g, p) { let n = g.root; for (const i of p || []) { if (!n.children[i]) break; n = n.children[i]; } return n; }
function lastNode(g) { let n = g.root; while (n.children[0]) n = n.children[0]; return n; }

let tt;
function toast(msg, undo) {
  $('toastT').textContent = msg; $('toast').classList.add('on');
  $('toastB').hidden = !undo; $('toastB').onclick = () => { $('toast').classList.remove('on'); undo(); };
  clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), undo ? 6000 : 2200);
}
/* ===== Pont vers une IA, par copier-coller =====
   La page prépare une demande complète ; on la colle dans l'IA de son choix (Claude, ChatGPT, Gemini…),
   puis on colle sa réponse ici. iaExtraire retrouve l'objet JSON au milieu du texte. Toute réponse est
   ensuite vérifiée par le programme, comme une réponse de Claude obtenue directement dans claude.ai. */
const IA_FIN = 'Réponds avec un seul objet JSON, dans un bloc de code, sans texte avant ni après.';
const iaDemande = consigne => consigne + '\n\n' + IA_FIN;
function iaExtraire(txt) {
  let t = String(txt || '').replace(/^\uFEFF/, '').trim();
  if (!t) throw new Error('la réponse est vide');
  const bloc = /```[a-zA-Z]*\s*([\s\S]*?)```/.exec(t); if (bloc && bloc[1].includes('{')) t = bloc[1].trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('aucun objet JSON trouvé (as-tu copié toute la réponse ?)');
  t = t.slice(a, b + 1);
  const sansVirgule = x => x.replace(/,\s*([}\]])/g, '$1');
  for (const x of [t, sansVirgule(t), sansVirgule(t.replace(/[\u201C\u201D]/g, '"'))]) { try { return JSON.parse(x); } catch (e) {} }
  throw new Error('le JSON de la réponse est mal formé (réponse coupée ?)');
}
/* La capacité « sample » (demander à Claude) n'existe que dans l'artifact claude.ai : null ailleurs */
const IA_SAMPLE = (async () => { try { return window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { return null; } })();
const isoJour = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/* Garde les phrases dont chaque coup cité (notation anglaise) figure dans l'ensemble ok ; compte les autres */
const IA_COUPS = /\b(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?)/g;
function iaFiltre(t, ok, compte) {
  return String(t || '').split(/(?<=[.!?…])\s+/).filter(ph => {
    const bon = (ph.match(IA_COUPS) || []).every(x => ok.has(x));
    if (!bon && compte) compte.n++;
    return bon;
  }).join(' ').trim();
}
const sanNu = san => san.replace(/[+#?!]/g, '');

function copy(txt, what, outEl) {
  const fall = () => { outEl.style.display = 'block'; outEl.value = txt; outEl.rows = Math.min(10, txt.split('\n').length + 1); outEl.focus(); outEl.select(); toast(what + ' sélectionné : Ctrl+C pour copier'); };
  try { navigator.clipboard.writeText(txt).then(() => { outEl.style.display = 'none'; toast(what + ' copié'); }, fall); } catch (e) { fall(); }
}
/* Pièces prises par le camp c (donc de la couleur adverse), comme sur Chess.com.
   Calcul à partir de la seule position : jeu complet moins pièces présentes.
   Une pièce promue en surnombre (2e dame…) correspond à un pion parti à la promotion, pas à une prise. */
const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 };
function captured(s, c) {
  const n = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const p of s.b) if (p && (p === p.toUpperCase() ? 'b' : 'w') === c && p.toLowerCase() in n) n[p.toLowerCase()]++;
  let promo = 0; const miss = {};
  for (const t of 'nbrq') { promo += Math.max(0, n[t] - FULL[t]); miss[t] = Math.max(0, FULL[t] - n[t]); }
  miss.p = Math.max(0, FULL.p - n.p - promo);
  return miss;
}
const CAPN = { p: ['pion', 'pions'], n: ['cavalier', 'cavaliers'], b: ['fou', 'fous'], r: ['tour', 'tours'], q: ['dame', 'dames'] };
function capsHTML(s, c) {
  const miss = captured(s, c), w = c === 'b', grp = [], lab = [];   // c prend les pièces de l'autre couleur
  for (const t of 'pnbrq') {
    if (!miss[t]) continue;
    const p = w ? t.toUpperCase() : t;
    const one = SPR ? `<img alt="" src="${SPR[p]}">` : `<span class="gly">${(w ? OUTL : GLYPH)[t]}︎</span>`;
    grp.push(`<span class="cg">${one.repeat(miss[t])}</span>`);
    lab.push(miss[t] + ' ' + CAPN[t][miss[t] > 1 ? 1 : 0]);
  }
  return grp.length ? `<span class="caps" role="img" aria-label="Pièces prises : ${lab.join(', ')}">${grp.join('')}</span>` : '';
}
const BARS = new Set();
function playerBar(el, g, s, c) {
  el._pb = [g, s, c]; BARS.add(el);
  const h = g.headers, name = c === 'w' ? h.White : h.Black, elo = c === 'w' ? h.WhiteElo : h.BlackElo;
  const d = material(s) * (c === 'w' ? 1 : -1);
  el.className = 'pl' + (s.turn === c ? ' turn' : '');
  el.innerHTML = `<span class="dot ${c}"></span><span class="nm">${esc(name && name !== '?' ? name : c === 'w' ? 'Blancs' : 'Noirs')}</span>` + (elo && elo !== '?' ? `<span class="elo">${esc(elo)}</span>` : '') +
    capsHTML(s, c) + (d > 0 ? `<span class="adv" title="Avance matérielle">+${d}</span>` : '');
}
/* redessine les bandeaux quand les images des pièces arrivent */
function refreshBars() { for (const el of BARS) playerBar(el, ...el._pb); }
/* =================================================================== ANALYSE */
const A = (() => {
  const KEY = 'echiquier-analyse-v1', EKEY = 'echiquier-moteur';
  let game, cur, flipped = false, engOn = !!store.get(EKEY), lines = [], lineNode = null, uiT = null, active = false;
  /* Aperçu d'une ligne du moteur : la partie n'est pas modifiée.
     pv = { node (position réelle), moves (copie figée de la ligne), k (coup affiché), sc (score de la ligne), shapes } */
  let pv = null, paused = false, exemple = false, libre = false;   // exemple : partie d'exemple chargée d'office au premier lancement   // paused : moteur réservé à la revue de la partie
  /* Analyse rapide : un échiquier à part, jamais enregistré. L'analyse en cours attend dans « garde »
     (et reste telle quelle dans le navigateur) jusqu'au retour. */
  let garde = null;                                  // null, ou { game, cur, flipped, libre, exemple } mis de côté
  const pvState = () => pv ? makeMove(pv.moves[pv.k].s, pv.moves[pv.k].m) : cur.s;
  const board = createBoard($('aBd'), {
    movable: () => !pv,
    onMove: m => go(addMove(cur, m)),
    onShapes: () => { renderList(); save(); }
  });
  /* libre : la partie a été chargée sans noms de joueurs (PGN nu, nouvelle partie) ; seules ces parties ont des en-têtes modifiables */
  const sansNoms = h => ![h.White, h.Black].some(x => x && x !== '?');
  const snap = () => ({ pgn: toPGN(game), path: pathOf(cur), flipped, libre });
  const save = () => { if (!garde) store.set(KEY, snap()); };
  function restore(d) { try { game = parsePGN(d.pgn); cur = follow(game, d.path); flipped = !!d.flipped; libre = d.libre != null ? !!d.libre : sansNoms(game.headers); return true; } catch (e) { return false; } }

  function renderBoard() {
    board.flipped = flipped;
    if (pv) { board.s = pvState(); board.last = pv.moves[pv.k].m; board.shapes = pv.shapes; board.eng = []; board.render(); return; }
    const fx = R.fleches(cur);   // flèches d'un moment de la revue, affichées sans être enregistrées
    board.s = cur.s; board.last = cur.m; board.shapes = fx.length ? cur.shapes.concat(fx) : cur.shapes;
    board.eng = engOn && lineNode === cur ? lines.filter(Boolean).slice(0, 2).map(l => l.info.pv[0]).filter(Boolean).map(u => ({ f: sqIdx(u.slice(0, 2)), to: sqIdx(u.slice(2, 4)) })) : [];
    board.render();
  }
  function renderMeta() {
    playerBar($('aTop'), game, pvState(), flipped ? 'w' : 'b');
    playerBar($('aBot'), game, pvState(), flipped ? 'b' : 'w');
    renderPv(); renderRapide();
    const s = pvState(), n = legal(s).length, chk = inCheck(s), side = s.turn === 'w' ? 'Blancs' : 'Noirs';
    const st = !n ? (chk ? `<b class="alert">Échec et mat</b>` : `<b>Pat</b>`) : chk ? `<b class="alert">Échec</b> · trait aux ${side}` : `Trait aux <b>${side}</b>`;
    const where = cur.parent ? `Après ${cur.num}${cur.color === 'w' ? '.' : '…'} ${cur.san}` : 'Position de départ';
    if (pv) { const x = pv.moves[pv.k]; $('aStatus').innerHTML = `<span>${st}</span><span class="rev">Aperçu de la ligne du moteur : après ${x.num}${x.color === 'w' ? '.' : '…'} ${esc(x.san)}</span>`; }
    else $('aStatus').innerHTML = `<span>${st}</span><span>${esc(where)}</span>`;
    $('aWhere').textContent = where;
    const h = game.headers, nom = x => x && x !== '?' ? x : '';
    $('aTitre').textContent = nom(h.White) || nom(h.Black) ? `${nom(h.White) || '?'} – ${nom(h.Black) || '?'}${h.Result && h.Result !== '*' ? ' · ' + h.Result : ''}` : garde ? 'Analyse rapide' : 'Rejoue, commente, vérifie avec le moteur';
    $('aOpening').textContent = [h.ECO, h.Opening].filter(x => x && x !== '?').join(' · ');
    for (const el of document.querySelectorAll('#v-partie [data-h]')) {
      const v = h[el.dataset.h] || (el.tagName === 'SELECT' ? '*' : '');
      if (document.activeElement !== el) el.value = v === '?' || v === '????.??.??' ? '' : v;
    }
    $('aLichess').href = 'https://lichess.org/analysis/standard/' + toFEN(cur.s).replace(/ /g, '_');
    if (document.activeElement !== $('aCmt')) $('aCmt').value = cur.comment;
    for (const b of document.querySelectorAll('#aNags button')) { b.disabled = !cur.parent; b.setAttribute('aria-pressed', cur.nags.includes(+b.dataset.n)); }
    $('aDelete').disabled = !cur.parent;
    let v = false; for (let x = cur; x.parent; x = x.parent) if (x.parent.children[0] !== x) { v = true; break; }
    $('aPromote').disabled = !v;
    $('aPrev').disabled = $('aStart').disabled = !pv && !cur.parent;
    $('aNext').disabled = $('aEnd').disabled = pv ? pv.k >= pv.moves.length - 1 : !cur.children.length;
    $('aEv').classList.toggle('flip', flipped);
  }
  const nagHTML = n => n.nags.filter(x => NAGSYM[x]).map(x => `<span class="ng ${NAGCLS[x]}">${NAGSYM[x]}</span>`).join('');
  /* évaluation enregistrée après le coup ; plus pâle tant que le calcul n'est pas allé au bout */
  const evHTML = n => n.ev ? `<span class="ev${n.ev.d >= EV_FULL ? '' : ' part'}" title="${n.ev.d ? 'Profondeur ' + n.ev.d : 'Évaluation importée'}">${barText(n.ev)}</span>` : '';
  function vSpan(n, force) {
    const num = n.color === 'w' ? n.num + '.' : force ? n.num + '…' : '';
    return `<span class="v${n === cur ? ' on' : ''}" data-id="${n.id}">${num}${esc(n.san)}${nagHTML(n)}${evHTML(n)}</span>` + (n.comment ? ` <span class="cmt">${esc(n.comment)}</span>` : '');
  }
  function inline(v) {
    const parts = [vSpan(v, true)];
    let c = v, force = !!v.comment;
    while (c.children.length) {
      const m = c.children[0];
      parts.push(vSpan(m, force)); force = !!m.comment;
      for (const sub of c.children.slice(1)) { parts.push(`<div class="var">(${inline(sub)})</div>`); force = true; }
      c = m;
    }
    return parts.join(' ');
  }
  function renderList() {
    const r = game.root, h = [];
    if (r.comment) h.push(`<div class="blk pre"><p class="cmt">${esc(r.comment)}</p></div>`);
    if (!r.children.length) h.push(`<div class="empty-sheet pre">Joue un coup sur l'échiquier ou importe une partie.</div>`);
    let node = r, cont = r.children[0] && r.children[0].color === 'b';
    while (node.children.length) {
      const m = node.children[0], vars = node.children.slice(1);
      const cell = `<span class="m${m === cur ? ' on' : ''}" data-id="${m.id}"><span>${esc(m.san)}${nagHTML(m)}</span>${evHTML(m)}</span>`;
      if (m.color === 'w') h.push(`<span class="n">${m.num}</span>`, cell);
      else { if (cont) h.push(`<span class="n">${m.num}</span><span class="m empty">…</span>`); h.push(cell); }
      if (m.comment || vars.length) {
        if (m.color === 'w') h.push(`<span class="m empty">…</span>`);
        h.push(`<div class="blk">${m.comment ? `<p class="cmt">${esc(m.comment)}</p>` : ''}${vars.map(v => `<div class="var">(${inline(v)})</div>`).join('')}</div>`);
        cont = true;
      } else cont = false;
      node = m;
    }
    $('aMl').innerHTML = h.join('');
    const on = $('aMl').querySelector('.on'), sh = $('aSheet');
    if (on) {
      const t = on.offsetTop, b = t + on.offsetHeight;
      if (t < sh.scrollTop + 8) sh.scrollTop = t - 40;
      else if (b > sh.scrollTop + sh.clientHeight - 8) sh.scrollTop = b - sh.clientHeight + 40;
    }
  }
  let filled = null;
  function renderAll() { if (filled !== game) { fillEvals(game.root); filled = game; } renderBoard(); renderMeta(); renderList(); engUI(); R.sync(); }
  function findId(id, n) { n = n || game.root; if (n.id === id) return n; for (const c of n.children) { const f = findId(id, c); if (f) return f; } return null; }
  function go(n) { if (!n) return; pv = null; cur = n; board.sel = null; board.cancelPromo(); renderAll(); save(); startEngine(); }

  /* ---- moteur ---- */
  /* Reprend pour un nœud ce que la mémoire des positions sait déjà */
  function fromCache(node) {
    const c = EvalCache.get(node.s);
    if (c && (!node.ev || (node.ev.d || 0) <= c.d)) node.ev = Object.assign({}, c.sc, { d: c.d });
    return c;
  }
  function fillEvals(n) { for (const c of n.children) { fromCache(c); fillEvals(c); } }
  let evDirty = false;
  function record(node, final) {
    const ls = lines.filter(Boolean);
    if (!ls.length) return;
    const d = Math.max(...ls.map(l => l.info.depth)), top = ls[0];
    if (!final && (top.info.multipv !== 1 || d < EV_MIN)) return;
    const prev = EvalCache.get(node.s);
    if (prev && prev.ok && !final) return;
    const dd = final ? Math.max(d, EV_FULL) : d;   // un mat trouvé peut finir avant la profondeur 22
    EvalCache.put(node.s, { sc: top.sc, d: dd, ok: !!final, l: ls.map(l => [l.sc, l.info.pv.slice(0, 14)]) });
    const before = node.ev ? JSON.stringify(node.ev) : '';
    node.ev = Object.assign({}, top.sc, { d: dd });
    if (JSON.stringify(node.ev) !== before) evDirty = true;
  }
  function startEngine() {
    lines = []; lineNode = cur;
    const c = fromCache(cur);
    if (c) lines = c.l.map((x, i) => ({ info: { depth: c.d, multipv: i + 1, pv: x[1] }, sc: x[0] }));
    if (!engOn || !active || paused) return;
    if (!legal(cur.s).length) { Engine.stop(); engUI(); return; }
    if (c && c.ok) { Engine.stop(); engUI(); renderBoard(); return; }   // déjà calculée jusqu'au bout : on ne relance pas
    const node = cur; let cached = lines.length;
    Engine.start({
      fen: toFEN(node.s), multipv: 3, go: 'depth ' + EV_FULL,
      onInfo: info => {
        if (node !== cur) return;
        if (cached && info.depth <= c.d) return;   // on garde les lignes en mémoire tant que le calcul ne va pas plus loin
        if (cached) { lines = []; cached = 0; }
        lines[info.multipv - 1] = { info, sc: whiteScore(info, node.s.turn) };
        record(node, false);
        if (!uiT) uiT = setTimeout(() => { uiT = null; engUI(); renderBoard(); if (evDirty) { evDirty = false; renderList(); save(); } }, 180);
      },
      onBest: () => { if (node !== cur) return; record(node, true); evDirty = false; engUI(); renderList(); save(); },
      onFail: () => engUI()
    });
    engUI();
  }
  function engUI() {
    $('aEngBtn').setAttribute('aria-pressed', engOn);
    $('aEngBtn').textContent = engOn ? 'Arrêter le moteur' : 'Activer le moteur';
    $('aEv').hidden = !engOn;
    const msg = $('aEngMsg'), st = Engine.status;
    if (!engOn) { $('aEval').textContent = ''; $('aEvTxt').textContent = ''; $('aLines').innerHTML = ''; $('aEngInfo').textContent = Engine.name; msg.hidden = false; msg.textContent = 'La barre à gauche du plateau penche du côté qui domine. Le chiffre est en pions : +1 ≈ un pion d\'avance pour les Blancs, −1 pour les Noirs ; #3 = mat forcé en 3 coups. En dessous, les 3 meilleurs coups : clique sur un coup pour voir la ligne sur l\'échiquier, sans modifier la partie.'; return; }
    if (paused) { msg.hidden = false; msg.textContent = 'Revue de la partie en cours : le moteur reprend juste après.'; $('aLines').innerHTML = ''; return; }
    if (st === 'failed') { msg.hidden = false; msg.textContent = 'Le moteur n\'a pas pu se charger dans ce navigateur. Le bouton « Ouvrir sur Lichess » permet d\'analyser la position là-bas.'; $('aLines').innerHTML = ''; $('aEval').textContent = ''; $('aEvTxt').textContent = ''; setBar({ cp: 0 }, ''); return; }
    if (!legal(cur.s).length) {
      const mate = inCheck(cur.s);
      $('aEval').textContent = mate ? (cur.s.turn === 'w' ? '0-1' : '1-0') : '½-½';
      $('aLines').innerHTML = ''; msg.hidden = false; msg.textContent = mate ? 'Échec et mat.' : 'Pat.';
      $('aEvTxt').textContent = mate ? (cur.s.turn === 'w' ? 'Les Noirs ont maté' : 'Les Blancs ont maté') : 'Partie nulle';
      setBar(mate ? { mate: cur.s.turn === 'w' ? -1 : 1 } : { cp: 0 }, $('aEval').textContent); return;
    }
    const ls = lineNode === cur ? lines.filter(Boolean) : [];
    if (!ls.length) {
      msg.hidden = false; msg.textContent = st === 'loading' ? 'Chargement du moteur (environ 2 Mo, une seule fois par visite)…' : 'Calcul en cours…'; $('aLines').innerHTML = '';
      if (cur.ev) { $('aEval').textContent = scoreText(cur.ev); $('aEvTxt').textContent = scoreWords(cur.ev) + ' (évaluation enregistrée)'; setBar(cur.ev); }
      else { $('aEval').textContent = ''; $('aEvTxt').textContent = ''; $('aEvL').textContent = '…'; }
      return;
    }
    msg.hidden = true;
    $('aEval').textContent = scoreText(ls[0].sc);
    $('aEvTxt').textContent = scoreWords(ls[0].sc);
    const cc = EvalCache.get(cur.s);
    $('aEngInfo').textContent = Engine.name + ' · profondeur ' + ls[0].info.depth + (cc && cc.ok && ls[0].info.depth >= cc.d ? ' · en mémoire' : '');
    setBar(ls[0].sc);
    $('aLines').innerHTML = ls.map((l, i) => {
      const mv = uciLine(cur.s, l.info.pv, 12);
      const txt = mv.map((x, k) => `<span class="v" data-l="${i}" data-k="${k}">${x.color === 'w' ? x.num + '. ' : k === 0 ? x.num + '… ' : ''}${esc(x.san)}</span>`).join(' ');
      return `<div class="eline"><span class="sc">${scoreText(l.sc)}</span><span class="mv">${txt}</span></div>`;
    }).join('');
  }
  /* Barre : la part blanche monte quand les Blancs dominent ; le score s'écrit au bout du camp qui mène */
  function setBar(sc, label) {
    if (pv && label == null) sc = pv.sc;   // pendant un aperçu, la barre suit la ligne affichée
    const pct = scorePct(sc), white = pct >= 50, lab = $('aEvL');
    $('aEvB').style.flexBasis = (100 - pct).toFixed(1) + '%';
    lab.textContent = label != null ? label : barText(sc);
    lab.className = 'evl ' + (white ? 'w ' : 'b ') + (white !== flipped ? 'bot' : 'top');
    $('aEv').setAttribute('aria-label', 'Évaluation ' + (lab.textContent || 'en attente') + (label == null ? ' : ' + scoreWords(sc) : ''));
    $('aEv').title = label == null ? scoreText(sc) + ' · ' + scoreWords(sc) : (lab.textContent || '');
  }
  /* Clic sur un coup d'une ligne : aperçu sur l'échiquier, sans toucher à la partie */
  $('aLines').addEventListener('click', e => {
    const t = e.target.closest('[data-l]'); if (!t || lineNode !== cur) return;
    const l = lines.filter(Boolean)[+t.dataset.l]; if (!l) return;
    const moves = uciLine(cur.s, l.info.pv, 12); if (!moves.length) return;
    pv = { node: cur, moves, k: Math.min(+t.dataset.k, moves.length - 1), sc: l.sc, shapes: [] };
    board.sel = null; board.cancelPromo(); showPv();
  });
  function showPv() { renderBoard(); renderMeta(); if ($('aEv').hidden === false) setBar(pv.sc); }
  function pvStep(d) {
    if (!pv) return;
    const k = pv.k + d;
    if (k < 0) { exitPv(); return; }          // avant le premier coup : retour à la partie
    pv.k = Math.min(k, pv.moves.length - 1); showPv();
  }
  function exitPv() { if (!pv) return; pv = null; renderAll(); }
  function keepPv() {
    if (!pv) return;
    let n = pv.node; for (const x of pv.moves.slice(0, pv.k + 1)) n = addMove(n, x.m);
    const variant = n.parent && n.parent.children[0] !== n;
    go(n); save();
    toast(variant ? 'Ligne du moteur gardée comme variante' : 'Ligne du moteur ajoutée à la partie');
  }
  function renderPv() {
    const box = $('aPv'); box.hidden = !pv; if (!pv) return;
    $('aPvSc').textContent = scoreText(pv.sc);
    $('aPvLine').innerHTML = pv.moves.map((x, k) => `<span class="v${k === pv.k ? ' on' : ''}" data-k="${k}">${x.color === 'w' ? x.num + '. ' : k === 0 ? x.num + '… ' : ''}${esc(x.san)}</span>`).join(' ');
    $('aPvKeep').textContent = pv.node.children.length ? 'Garder comme variante' : 'Ajouter à la partie';
    $('aPvPrev').disabled = false; $('aPvNext').disabled = pv.k >= pv.moves.length - 1;
  }
  $('aPvLine').addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (t && pv) { pv.k = +t.dataset.k; showPv(); } });
  $('aPvPrev').onclick = () => pvStep(-1);
  $('aPvNext').onclick = () => pvStep(1);
  $('aPvBack').onclick = exitPv;
  $('aPvKeep').onclick = keepPv;
  $('aEngBtn').onclick = () => {
    engOn = !engOn; store.set(EKEY, engOn);
    if (engOn) startEngine(); else { Engine.stop(); lines = []; }
    renderBoard(); engUI();
  };
  Engine.onStatus(() => { if (active) engUI(); });

  /* ---- navigation ---- */
  /* Pendant un aperçu, les flèches parcourent la ligne du moteur ; ⏮ et Échap ramènent à la partie */
  const prev = () => pv ? pvStep(-1) : cur.parent && go(cur.parent);
  const next = () => pv ? pvStep(1) : cur.children[0] && go(cur.children[0]);
  const start = () => pv ? exitPv() : go(game.root);
  const end = () => { if (pv) { pv.k = pv.moves.length - 1; showPv(); return; } let n = cur; while (n.children[0]) n = n.children[0]; go(n); };
  const flip = () => { flipped = !flipped; renderAll(); save(); };
  $('aPrev').onclick = prev; $('aNext').onclick = next; $('aStart').onclick = start; $('aEnd').onclick = end; $('aFlip').onclick = flip;
  $('aMl').addEventListener('click', e => { const t = e.target.closest('[data-id]'); if (t) go(findId(+t.dataset.id)); });

  /* ---- édition ---- */
  $('aDelete').onclick = () => {
    if (!cur.parent) return;
    const p = cur.parent, back = toPGN(game), path = pathOf(cur);
    p.children.splice(p.children.indexOf(cur), 1);
    go(p);
    toast('Suite supprimée', () => { game = parsePGN(back); go(follow(game, path)); });
  };
  $('aPromote').onclick = () => {
    let n = cur;
    while (n.parent && n.parent.children[0] === n) n = n.parent;
    if (!n.parent) return;
    const ch = n.parent.children; ch.splice(ch.indexOf(n), 1); ch.unshift(n);
    renderAll(); save();
  };
  $('aNags').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !cur.parent) return;
    const v = +b.dataset.n, had = cur.nags.includes(v);
    cur.nags = cur.nags.filter(x => x > 6);
    if (!had) cur.nags.unshift(v);
    renderMeta(); renderList(); save();
  });
  $('aCmt').addEventListener('input', () => { cur.comment = $('aCmt').value.replace(/[{}]/g, ''); renderList(); save(); });
  $('aAnn').onclick = () => { board.annMode = !board.annMode; $('aAnn').setAttribute('aria-pressed', board.annMode); };
  $('aCols').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    board.annCol = b.dataset.c;
    for (const x of document.querySelectorAll('#aCols [data-c]')) x.setAttribute('aria-pressed', x === b);
  });
  $('aClear').onclick = () => { const old = cur.shapes.slice(), node = cur; cur.shapes.length = 0; renderBoard(); renderList(); save(); if (old.length) toast('Dessins effacés', () => { node.shapes.push(...old); renderBoard(); renderList(); save(); }); };
  for (const el of document.querySelectorAll('#v-partie [data-h]')) el.addEventListener('input', () => {
    if (!libre) return;   // informations d'une partie importée : verrouillées
    const v = el.value.trim();
    if (v) game.headers[el.dataset.h] = v; else delete game.headers[el.dataset.h];
    renderMeta(); save();
  });

  /* ---- import / export ---- */
  $('aCopyPGN').onclick = () => copy(toPGN(game), 'PGN', $('aOut'));
  $('aCopyFEN').onclick = () => copy(toFEN(cur.s), 'FEN', $('aOut'));
  /* flip : true pour voir la partie du côté des Noirs, false côté Blancs, absent pour garder l'orientation */
  function load(text, label, flip) {
    $('aErr').textContent = '';
    const t = String(text || '').trim();
    if (!t) { $('aErr').textContent = 'Rien à charger : colle d\'abord un PGN ou un FEN.'; return false; }
    const several = splitPGN(t);
    if (several.length > 1) { G.show(several, 'fichier'); return true; }   // fichier de plusieurs parties : on choisit dans la liste
    let g;
    try { g = /^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}(\s|$)/.test(t) ? newGame(t) : parsePGN(t); }
    catch (e) { $('aErr').textContent = e.message; return false; }
    if (garde) poser(garde);                         // une partie chargée devient l'analyse en cours : l'essai rapide se ferme
    const back = snap();
    game = g; cur = game.root; board.sel = null; exemple = false; libre = sansNoms(g.headers);
    if (flip != null) flipped = !!flip;
    if (active) { renderAll(); startEngine(); }
    save();
    if (location.hash !== '#analyse') location.hash = 'analyse';   // depuis « Choisir une partie »
    toast(label || 'Partie chargée', () => { garde = null; pv = null; restore(back); if (active) { renderAll(); startEngine(); } save(); });
    return true;
  }
  $('aLoad').onclick = () => load($('aImp').value);
  $('aFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { $('aImp').value = t; load(t, 'Fichier chargé'); e.target.value = ''; });
  });
  $('aNew').onclick = () => load(START, 'Nouvelle partie');
  $('aSample').onclick = () => load(SAMPLE, 'Partie d\'exemple chargée');

  /* ---- analyse rapide ---- */
  const etat = () => ({ game, cur, flipped, libre, exemple });
  /* Remet un état mis de côté à la place de l'échiquier rapide */
  function poser(e) { garde = null; pv = null; ({ game, cur, flipped, libre, exemple } = e); board.sel = null; board.cancelPromo(); }
  const afficher = () => { demande = false; if (active) { renderAll(); startEngine(); } };
  const contenu = g => g.root.children.length > 0 || !sansNoms(g.headers);
  const nomPartie = g => sansNoms(g.headers) ? '' : (g.headers.White || '?') + ' – ' + (g.headers.Black || '?');
  let demande = false;                               // « Garder cette analyse » attend une confirmation
  /* fen absent : échiquier vierge ; sinon, départ de cette position */
  function rapide(fen) {
    const g = newGame(fen), avant = garde && contenu(game) ? etat() : null, principale = garde;
    R.annuler();
    if (!garde) garde = etat();
    pv = null; game = g; cur = g.root; exemple = false; libre = true; if (!fen) flipped = false;
    board.sel = null; board.cancelPromo();
    afficher();
    if (location.hash !== '#analyse') location.hash = 'analyse';
    if (avant) toast('Échiquier rapide effacé', () => { if (garde !== principale) return; ({ game, cur, flipped, libre, exemple } = avant); pv = null; afficher(); });
    else toast(garde.exemple ? 'Analyse rapide ouverte' : 'Ton analyse en cours est mise de côté');
  }
  function revenir() {
    if (!garde) return;
    const essai = etat(), garder = contenu(game);
    poser(garde); afficher();
    toast('Retour à ton analyse', garder ? () => { if (garde) return; garde = etat(); ({ game, cur, flipped, libre, exemple } = essai); pv = null; afficher(); } : undefined);
  }
  function adopter() {
    const g = garde, essai = etat();
    garde = null; afficher(); save();
    toast('Analyse gardée : elle est maintenant enregistrée', () => { poser(g); save(); garde = etat(); ({ game, cur, flipped, libre, exemple } = essai); pv = null; afficher(); });
  }
  function renderRapide() {
    $('v-analyse').classList.toggle('rapide', !!garde);
    $('aRap').hidden = $('aRapPos').hidden = !!garde;
    $('aRapBan').hidden = !garde;
    if (!garde) return;
    const vide = !contenu(game), nom = nomPartie(garde.game);
    $('aRapTxt').innerHTML = demande
      ? `<b>Remplacer ton analyse en cours${nom ? ' (' + esc(nom) + ')' : ''} ?</b> Celle-ci prendra sa place et sera enregistrée.`
      : `<b>Analyse rapide, non enregistrée.</b> Elle s'efface si tu recharges la page.${garde.exemple ? '' : ` Ton analyse${nom ? ' ' + esc(nom) : ' en cours'} t'attend, intacte.`}`;
    $('aRapRet').hidden = $('aRapNeuf').hidden = demande;
    $('aRapRet').textContent = garde.exemple ? 'Fermer' : 'Revenir à mon analyse';
    $('aRapNeuf').disabled = vide && !game.startFEN;
    $('aRapGar').hidden = demande; $('aRapGar').disabled = vide;
    $('aRapOui').hidden = $('aRapNon').hidden = !demande;
  }
  $('aRap').onclick = $('aRapNeuf').onclick = $('pRap').onclick = () => rapide();
  $('aRapPos').onclick = () => rapide(toFEN(pvState()));
  $('aRapRet').onclick = revenir;
  $('aRapGar').onclick = () => { if (!garde.exemple && contenu(garde.game)) { demande = true; renderRapide(); $('aRapOui').focus(); } else adopter(); };
  $('aRapOui').onclick = adopter;
  $('aRapNon').onclick = () => { demande = false; renderRapide(); };

  function boot(d) {
    if (!(d && d.pgn && restore(d))) {
      const s = store.get(KEY);
      if (!(s && restore(s))) { game = parsePGN(SAMPLE); cur = follow(game, Array(17).fill(0)); exemple = true; }
    }
  }
  return {
    boot, snap, load, render: () => renderAll(), rapide, revenir,
    get estRapide() { return !!garde; },
    /* l'analyse enregistrée, même quand un échiquier rapide est affiché */
    get principale() { return garde ? garde.game : game; },
    snapPrincipal() { return garde ? { pgn: toPGN(garde.game), path: pathOf(garde.cur), flipped: garde.flipped, libre: garde.libre } : snap(); },
    /* retour à l'état du premier lancement (partie d'exemple d'office) */
    vider() { garde = null; pv = null; try { localStorage.removeItem(KEY); } catch (e) {} boot(); },
    get game() { return game; },
    get flipped() { return flipped; },
    get cur() { return cur; },
    get libre() { return libre; },
    get exemple() { return exemple; },
    /* une partie est chargée : des coups, ou des noms de joueurs */
    get hasGame() { if (garde) return true; if (exemple) return false; const h = game.headers; return game.root.children.length > 0 || [h.White, h.Black].some(x => x && x !== '?'); },
    /* pour la revue : réserver le moteur, aller à un coup, annuler une modification */
    pause(on) { paused = !!on; if (on) { Engine.stop(); lines = []; } engUI(); if (!on) startEngine(); },
    goNode: n => go(n),
    restoreSnap(d) { restore(d); renderAll(); save(); },
    changed() { renderAll(); save(); },
    enter() { active = true; renderAll(); startEngine(); },
    leave() { active = false; pv = null; R.annuler(); Engine.stop(); },
    key(e) {
      if (e.key === 'Escape' && board.promoOpen()) { board.cancelPromo(); board.sel = null; renderBoard(); return; }
      if (e.key === 'Escape' && pv) { e.preventDefault(); exitPv(); return; }
      const k = { ArrowLeft: prev, ArrowRight: next, ArrowUp: start, ArrowDown: end, Home: start, End: end, f: flip }[e.key];
      if (k) { e.preventDefault(); k(); }
    }
  };
})();

/* =================================================================== JOUER */
const J = (() => {
  const KEY = 'echiquier-partie-v1';
  const LV = [null,
    { skill: 0, go: 'depth 1', t: 'Niveau 1 : pour s\'échauffer, l\'ordinateur commet de vraies erreurs.' },
    { skill: 2, go: 'depth 2', t: 'Niveau 2 : encore fragile, mais prend ce qu\'on lui laisse.' },
    { skill: 4, go: 'depth 3', t: 'Niveau 3 : punit régulièrement les pièces en prise.' },
    { skill: 6, go: 'depth 4', t: 'Niveau 4 : voit les petites combinaisons à deux coups.' },
    { skill: 9, go: 'depth 6', t: 'Niveau 5 : solide tactiquement, rarement une pièce offerte.' },
    { skill: 12, go: 'depth 8', t: 'Niveau 6 : bon joueur de club.' },
    { skill: 16, go: 'depth 12', t: 'Niveau 7 : très fort.' },
    { skill: 20, go: 'movetime 1500', t: 'Niveau 8 : pleine force, hors de portée humaine.' }];
  /* Maia : niveaux Elo sur l'échelle blitz de Lichess */
  const MAIA = { min: 600, max: 1800, step: 100, def: 1000 };
  const maiaTxt = e => 'Maia ' + e + ' (échelle Lichess) : ' + (
    e <= 700 ? 'joue comme un débutant, laisse souvent des pièces en prise et rate des mats simples.'
    : e <= 1000 ? 'joueur occasionnel : pare les menaces directes, rate encore les tactiques à deux coups.'
    : e <= 1300 ? 'joueur de club débutant : prend ce qu\'on lui laisse, plans encore hésitants.'
    : e <= 1600 ? 'joueur de club régulier : ouvertures correctes, punit la plupart des erreurs.'
    : 'bon joueur de club. Maia ne calcule pas de variantes : même à ce niveau, elle peut commettre de grosses gaffes tactiques.');
  let P = null, cur = null, view = null, thinking = false, active = false, pick = 'w', eng = 'sf';
  const lv = { sf: 3, maia: MAIA.def };   // dernier niveau choisi pour chaque moteur
  const isMaia = () => P && P.engine === 'maia';
  const stopAI = () => { Engine.stop(); Maia.stop(); thinking = false; };
  /* view : nœud affiché pendant la revue de la partie (null = position actuelle) */
  const shown = () => view || cur;
  const board = createBoard($('jBd'), {
    movable: () => P && !P.over && !thinking && !view && cur.s.turn === P.color,
    onMove: m => userMove(m),
    clearOnSelect: true,
    onShapes: () => {}
  });
  const snap = () => P ? { pgn: toPGN(P.game), color: P.color, level: P.level, engine: P.engine, over: P.over, flipped: board.flipped } : null;
  const save = () => store.set(KEY, snap());
  function restore(d) {
    try { const g = parsePGN(d.pgn); P = { game: g, color: d.color, level: d.level, engine: d.engine === 'maia' ? 'maia' : 'sf', over: d.over || null }; cur = lastNode(g); view = null; board.flipped = !!d.flipped; return true; } catch (e) { return false; }
  }
  function newPlay(color, level, engine) {
    if (thinking) stopAI();
    engine = engine === 'maia' ? 'maia' : 'sf';
    const g = newGame();
    const me = 'Moi', ai = engine === 'maia' ? 'Maia 3' : 'Stockfish niv. ' + level;
    g.headers = { Event: 'Partie contre l\'ordinateur', Date: today(), White: color === 'w' ? me : ai, Black: color === 'w' ? ai : me, Result: '*' };
    if (engine === 'maia') { g.headers[color === 'w' ? 'BlackElo' : 'WhiteElo'] = String(level); Maia.init(); }
    P = { game: g, color, level, engine, over: null }; cur = g.root; view = null;
    board.flipped = color === 'b'; board.shapes = [];
    save(); render(); maybeEngine();
  }
  function finish(o) { P.over = o; P.game.headers.Result = o.result; save(); }
  function after() { const e = endState(cur); if (e) finish(e); save(); render(); maybeEngine(); }
  function userMove(m) { cur = addMove(cur, m); after(); }
  function maybeEngine() {
    if (!P || P.over || !active || thinking || cur.s.turn === P.color) return;
    const node = cur, t0 = Date.now();
    thinking = true; render();
    if (isMaia()) {
      const moves = []; for (let n = node; n.parent; n = n.parent) moves.unshift(sqName(n.m.from) + sqName(n.m.to) + (n.m.promo || ''));
      const wait = 700 + Math.random() * 900;   // temps de « réflexion » humain
      Maia.play({
        fen: toFEN(node.s), baseFen: toFEN(P.game.root.s), moves, elo: P.level,
        onBest: u => setTimeout(() => {
          thinking = false;
          if (node !== cur || !P || P.over) { render(); return; }
          const mv = uciLine(node.s, [u], 1)[0];
          if (!mv) { render(); return; }
          cur = addMove(node, mv.m); after();
        }, Math.max(0, wait - (Date.now() - t0))),
        onFail: () => { thinking = false; render(); }
      });
      return;
    }
    const L = LV[P.level];
    Engine.start({
      fen: toFEN(node.s), multipv: 1, skill: L.skill, go: L.go,
      onBest: u => setTimeout(() => {
        thinking = false;
        if (node !== cur || !P || P.over) { render(); return; }
        const mv = uciLine(node.s, [u], 1)[0];
        if (!mv) { render(); return; }
        cur = addMove(node, mv.m); after();
      }, Math.max(0, 450 - (Date.now() - t0))),
      onFail: () => { thinking = false; render(); }
    });
  }
  function render() {
    if (!P) return;
    const v = shown();
    board.s = v.s; board.last = v.m; board.render();
    const top = board.flipped ? 'w' : 'b';
    playerBar($('jTop'), P.game, v.s, top);
    playerBar($('jBot'), P.game, v.s, top === 'w' ? 'b' : 'w');
    $('jInfo').textContent = (isMaia() ? 'Maia ' + P.level : 'Niveau ' + P.level) + ' · tu as les ' + (P.color === 'w' ? 'Blancs' : 'Noirs');
    const st = isMaia() ? Maia.status : Engine.status;
    let s;
    if (P.over) s = `<b>Partie terminée</b> · ${esc(P.over.reason)}`;
    else if (st === 'failed') s = `<b class="alert">Moteur indisponible</b>`;
    else if (thinking && st === 'loading') s = `Chargement de Maia<span class="think"><i></i><i></i><i></i></span>`;
    else if (thinking) s = `${isMaia() ? 'Maia' : 'L\'ordinateur'} réfléchit<span class="think"><i></i><i></i><i></i></span>`;
    else s = inCheck(cur.s) ? `<b class="alert">Échec</b> · à toi de jouer` : `<b>À toi de jouer</b>`;
    if (view) s = `<span class="rev">Revue</span> · ${view.parent ? `après ${view.num}${view.color === 'w' ? '.' : '…'} ${esc(view.san)}` : 'position de départ'} · ⏭ ou ↓ pour revenir à la partie`;
    $('jStatus').innerHTML = `<span>${s}</span>`;
    const res = $('jResult');
    if (P.over) {
      const r = P.over.result, won = (r === '1-0' && P.color === 'w') || (r === '0-1' && P.color === 'b');
      res.hidden = false; res.textContent = (r === '1/2-1/2' ? 'Nulle' : won ? 'Victoire' : 'Défaite') + ' · ' + r.replace('1/2-1/2', '½-½');
    } else res.hidden = true;
    const ms = []; for (let n = cur; n.parent; n = n.parent) ms.unshift(n);
    $('jList').innerHTML = ms.length ? ms.map((n, i) => (n.color === 'w' ? `<span class="n">${n.num}.</span>` : i === 0 ? `<span class="n">${n.num}…</span>` : '') + `<span class="m${n === cur ? ' last' : ''}${n === view ? ' view' : ''}" data-i="${i}">${esc(n.san)}</span>`).join(' ') : '<span class="n">Aucun coup pour l\'instant.</span>';
    const on = view && $('jList').querySelector('.view'), jl = $('jList');
    if (!on) jl.scrollTop = jl.scrollHeight;
    else if (on.offsetTop < jl.scrollTop + 8 || on.offsetTop + on.offsetHeight > jl.scrollTop + jl.clientHeight - 8) jl.scrollTop = on.offsetTop - jl.clientHeight / 2;
    $('jPrev').disabled = $('jStart').disabled = !v.parent;
    $('jNext').disabled = $('jEnd').disabled = !view;
    $('jBack').disabled = !cur.parent || !!(P.over && P.over.reason === 'abandon');
    $('jResign').disabled = !!P.over || !cur.parent;
    $('jAnalyse').disabled = !cur.parent;
    const msg = $('jMsg');
    if (isMaia()) msg.textContent = st === 'loading' ? 'Chargement de Maia : ' + Math.round(Maia.progress * Maia.size / 1048576) + ' Mo sur ' + Math.round(Maia.size / 1048576) + ' (une seule fois, ensuite le navigateur le garde en mémoire)…' : st === 'failed' ? 'Maia n\'a pas pu se charger dans ce navigateur (' + Maia.error + '). Choisis Stockfish pour jouer.' : '';
    else msg.textContent = st === 'loading' ? 'Chargement du moteur (environ 2 Mo)…' : st === 'failed' ? 'Le moteur n\'a pas pu se charger dans ce navigateur : le jeu contre l\'ordinateur n\'est pas disponible ici.' : '';
  }
  /* ---- revue de la partie : on se déplace dans les coups déjà joués, sans rien modifier ---- */
  function goView(n) {
    if (!P || !n) return;
    view = n === cur ? null : n;
    board.sel = null; board.cancelPromo(); render();
  }
  const prev = () => { const v = shown(); if (v.parent) goView(v.parent); };
  const next = () => { if (!view) return; let n = cur; while (n.parent && n.parent !== view) n = n.parent; goView(n); };
  const start = () => P && goView(P.game.root);
  const end = () => goView(cur);
  const flip = () => { board.flipped = !board.flipped; save(); render(); };
  $('jStart').onclick = start; $('jPrev').onclick = prev; $('jNext').onclick = next; $('jEnd').onclick = end;
  $('jList').addEventListener('click', e => {
    const t = e.target.closest('[data-i]'); if (!t || !P) return;
    const ms = []; for (let n = cur; n.parent; n = n.parent) ms.unshift(n);
    goView(ms[+t.dataset.i]);
  });
  $('jBack').onclick = () => {
    if (!P || !cur.parent) return;
    if (thinking) stopAI();
    view = null;
    let n = cur.parent;
    if (n.s.turn !== P.color && n.parent) n = n.parent;
    n.children = []; cur = n; P.over = null; P.game.headers.Result = '*';
    board.shapes = []; save(); render(); maybeEngine();
  };
  $('jFlip').onclick = flip;
  $('jResign').onclick = () => {
    if (!P || P.over) return;
    if (thinking) stopAI();
    view = null;
    finish({ result: P.color === 'w' ? '0-1' : '1-0', reason: 'abandon' }); render();
  };
  $('jAnalyse').onclick = () => {
    if (!P) return;
    if (A.load(toPGN(P.game), 'Partie chargée dans l\'analyse')) location.hash = 'analyse';
  };
  $('jColor').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; pick = b.dataset.c;
    for (const x of document.querySelectorAll('#jColor [data-c]')) x.setAttribute('aria-pressed', x === b);
  });
  /* Choix de l'adversaire : le curseur de niveau change d'échelle selon le moteur */
  function setEng(e) {
    eng = e === 'maia' ? 'maia' : 'sf';
    for (const x of document.querySelectorAll('#jEng [data-e]')) x.setAttribute('aria-pressed', x.dataset.e === eng);
    const r = $('jLvl');
    if (eng === 'maia') { r.min = MAIA.min; r.max = MAIA.max; r.step = MAIA.step; }
    else { r.min = 1; r.max = 8; r.step = 1; }
    r.value = lv[eng];
    $('jLvlLab').textContent = eng === 'maia' ? 'Niveau Elo de Maia' : 'Niveau de Stockfish';
    lvlTxt();
  }
  const lvlTxt = () => {
    const v = +$('jLvl').value; lv[eng] = v;
    $('jLvlOut').textContent = v;
    $('jLvlTxt').textContent = eng === 'maia' ? maiaTxt(v) : LV[v].t;
  };
  $('jLvl').addEventListener('input', lvlTxt);
  $('jEng').addEventListener('click', e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    setEng(b.dataset.e);
    if (eng === 'maia') Maia.init();   // on commence le téléchargement dès le choix
  });
  $('jNew').onclick = () => {
    const c = pick === 'r' ? (Math.random() < .5 ? 'w' : 'b') : pick;
    newPlay(c, +$('jLvl').value, eng);
    toast('Nouvelle partie contre ' + (eng === 'maia' ? 'Maia ' + $('jLvl').value : 'Stockfish') + ' : tu as les ' + (c === 'w' ? 'Blancs' : 'Noirs'));
  };
  Engine.onStatus(() => { if (active && !isMaia()) render(); });
  Maia.onStatus(() => { if (active && isMaia()) render(); });
  function boot(d) {
    if (!(d && d.pgn && restore(d))) { const s = store.get(KEY); if (!(s && restore(s))) P = null; }
    if (P) lv[P.engine] = P.level;
    setEng(P ? P.engine : 'sf');
  }
  return {
    boot, snap,
    get inProgress() { return P && !P.over && cur && cur.parent ? cur.s.full : 0; },
    enter() {
      active = true;
      if (isMaia()) Maia.init(); else Engine.init();
      if (!P) newPlay('w', +$('jLvl').value, eng);
      render(); maybeEngine();
    },
    leave() { active = false; if (thinking) stopAI(); },
    key(e) {
      if (e.key === 'Escape' && board.promoOpen()) { board.cancelPromo(); board.sel = null; board.render(); return; }
      if (!P) return;
      const k = { ArrowLeft: prev, ArrowRight: next, ArrowUp: start, ArrowDown: end, Home: start, End: end, f: flip }[e.key];
      if (k) { e.preventDefault(); k(); }
    }
  };
})();

/* =================================================================== OUVERTURES */
const O = (() => {
  const KEY = 'echiquier-ouvertures-v1';
  let M = store.get(KEY) || {};
  let op = OPENINGS[0], line = null, mode = null, ply = 0, s = null, last = null, errors = 0, hints = 0, hintLv = 0, busy = false, done = false, fbk = null, expl = '';
  const board = createBoard($('oBd'), {
    movable: () => mode === 'train' && !busy && !done && s && s.turn === op.side,
    onMove: m => userMove(m)
  });
  const box = id => M[id] || 0;
  const label = k => (Math.floor(k / 2) + 1) + (k % 2 ? '…' : '.');
  function posAt(l, k) { let st = parseFEN(START), lm = null; for (let i = 0; i < k; i++) { lm = parseSAN(st, l.moves[i][0]); st = makeMove(st, lm); } return { st, lm }; }
  function save() { store.set(KEY, M); }
  function dots(n) { return `<span class="dots" title="Maîtrise ${n}/5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; }
  function renderPanel() {
    $('oPick').innerHTML = OPENINGS.map(o => `<button class="btn" data-o="${o.id}" aria-pressed="${o === op}">${esc(o.name)}<small>${esc(o.short)}</small></button>`).join('');
    $('oIntro').textContent = op.intro;
    $('oLines').innerHTML = op.lines.map(l => `<div class="lrow${l === line ? ' cur' : ''}"><div><b>${esc(l.name)}</b>${dots(box(l.id))}</div><div class="row"><button class="btn" data-l="${l.id}" data-a="d">Découvrir</button><button class="btn" data-l="${l.id}" data-a="t">S'entraîner</button></div></div>`).join('');
  }
  function show() {
    const side = op.side === 'w' ? 'Blancs' : 'Noirs';
    board.flipped = op.side === 'b';
    $('v-ouvertures').classList.toggle('choix', !line);      // sur téléphone, pas d'échiquier vide au-dessus du répertoire
    if (!line) {
      board.set(parseFEN(START), null, []);
      $('oTitle').textContent = op.name; $('oMode').textContent = 'tu as les ' + side;
      $('oFb').innerHTML = ''; $('oText').textContent = 'Choisis une ligne : « Découvrir » pour la voir coup par coup avec les explications, « S\'entraîner » pour la rejouer de mémoire.';
      $('oLine').innerHTML = ''; $('oBtns').innerHTML = ''; $('oStatus').innerHTML = `<span>Tu joues les <b>${side}</b></span>`;
      return;
    }
    $('oTitle').textContent = line.name;
    if (mode === 'disc') {
      const p = posAt(line, ply);
      board.set(p.st, p.lm, p.lm ? [{ t: 'a', f: p.lm.from, to: p.lm.to, c: line.moves[ply - 1] && ((ply - 1) % 2 === 0) === (op.side === 'w') ? 'g' : 'b' }] : []);
      $('oMode').textContent = 'Découverte · ' + ply + '/' + line.moves.length;
      $('oFb').innerHTML = '';
      $('oText').innerHTML = ply === 0 ? esc(op.intro) + '<br>Clique sur « Suivant » ou utilise la flèche → du clavier.' : `<span class="mvname">${label(ply - 1)} ${esc(line.moves[ply - 1][0])}</span> : ${esc(line.moves[ply - 1][1])}`;
      $('oLine').innerHTML = line.moves.map((m, k) => `<span class="v${k === ply - 1 ? ' on' : ''}${k >= ply ? ' fut' : ''}" data-k="${k + 1}">${k % 2 ? '' : label(k) + ' '}${esc(m[0])}</span>`).join(' ');
      $('oBtns').innerHTML = `<button class="btn" data-b="prev" ${ply ? '' : 'disabled'}>◀ Précédent</button><button class="btn main" data-b="next" ${ply < line.moves.length ? '' : 'disabled'}>Suivant ▶</button><button class="btn" data-b="train">S'entraîner</button>`;
      $('oStatus').innerHTML = `<span>Flèche verte : ton coup · flèche bleue : le coup adverse</span>`;
      return;
    }
    board.s = s; board.last = last; board.render();
    $('oMode').textContent = 'Entraînement · ' + Math.min(ply, line.moves.length) + '/' + line.moves.length;
    $('oFb').innerHTML = fbk ? `<span class="fb ${fbk.k}">${esc(fbk.t)}</span>` : '';
    $('oText').innerHTML = expl || 'Rejoue la ligne de mémoire : l\'ordinateur joue les coups adverses.';
    $('oLine').innerHTML = line.moves.slice(0, ply).map((m, k) => `<span class="v">${k % 2 ? '' : label(k) + ' '}${esc(m[0])}</span>`).join(' ');
    $('oBtns').innerHTML = done
      ? `<button class="btn" data-b="again">Rejouer cette ligne</button><button class="btn main" data-b="mix">Ligne suivante ▶</button><button class="btn" data-b="disc">Revoir les explications</button>`
      : `<button class="btn" data-b="hint">Indice</button><button class="btn" data-b="show">Voir le coup</button><button class="btn" data-b="again">Recommencer</button>`;
    $('oStatus').innerHTML = `<span>${done ? 'Ligne terminée' : busy ? 'L\'adversaire joue…' : '<b>À toi</b> : le coup du répertoire'}</span><span>Erreurs : ${errors} · indices : ${hints}</span>`;
  }
  function discover(l, k) { line = l; mode = 'disc'; ply = k || 0; renderPanel(); show(); remonter('ouvertures'); }
  function train(l) {
    line = l; mode = 'train'; ply = 0; errors = 0; hints = 0; hintLv = 0; done = false; expl = ''; last = null;
    s = parseFEN(START); fbk = { k: 'todo', t: op.side === 'w' ? 'Tu commences.' : 'L\'adversaire commence.' };
    board.shapes = []; renderPanel(); show(); remonter('ouvertures'); autoplay();
  }
  function mix() {
    const w = op.lines.map(l => 2 ** (5 - box(l.id)));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), k = 0;
    while (r > w[k]) { r -= w[k]; k++; }
    let pick = op.lines[Math.min(k, op.lines.length - 1)];
    if (pick === line && op.lines.length > 1 && Math.random() < .7) pick = op.lines[(op.lines.indexOf(pick) + 1) % op.lines.length];
    train(pick);
  }
  function play(k) { const m = parseSAN(s, line.moves[k][0]); last = m; s = makeMove(s, m); }
  function autoplay() {
    if (mode !== 'train' || done) return;
    if (ply >= line.moves.length) { end(); return; }
    if (s.turn === op.side) { show(); return; }
    busy = true; show();
    const myLine = line, myPly = ply;
    setTimeout(() => {
      if (line !== myLine || ply !== myPly || mode !== 'train') return;
      play(ply);
      expl += (expl ? '<br>' : '') + `<span class="mvname">${label(ply)} ${esc(line.moves[ply][0])}</span> : ${esc(line.moves[ply][1])}`;
      ply++; busy = false; hintLv = 0;
      if (ply >= line.moves.length) { end(); return; }
      fbk = { k: 'todo', t: 'À toi : quel est le coup du répertoire ?' };
      show();
    }, 650);
  }
  function userMove(m) {
    const exp = parseSAN(s, line.moves[ply][0]);
    if (!sameMove(exp, m)) {
      errors++; busy = true;
      const keep = s, keepLast = last;
      board.s = makeMove(s, m); board.last = m; board.render();
      fbk = { k: 'ko', t: 'Ce n\'est pas le coup du répertoire. Réessaie.' };
      setTimeout(() => { s = keep; last = keepLast; busy = false; show(); }, 650);
      show(); board.s = makeMove(keep, m); board.last = m; board.render();
      return;
    }
    play(ply);
    expl = `<span class="mvname">✓ ${label(ply)} ${esc(line.moves[ply][0])}</span> : ${esc(line.moves[ply][1])}`;
    fbk = { k: 'ok', t: 'Bien joué !' };
    board.shapes = []; ply++; hintLv = 0;
    autoplay();
    if (!busy && !done) show();
  }
  function end() {
    done = true; busy = false;
    const perfect = !errors && !hints, b = box(line.id);
    M[line.id] = perfect ? Math.min(5, b + 1) : Math.min(b, 1); save();
    fbk = perfect ? { k: 'done', t: 'Ligne rejouée sans faute ! Maîtrise ' + M[line.id] + '/5' } : { k: 'info', t: 'Ligne terminée avec ' + errors + ' erreur(s) et ' + hints + ' indice(s). Elle reviendra plus souvent.' };
    renderPanel(); show();
  }
  function hint() {
    if (done || busy || s.turn !== op.side) return;
    const m = parseSAN(s, line.moves[ply][0]); hints++; hintLv++;
    board.shapes = hintLv > 1 ? [{ t: 'a', f: m.from, to: m.to, c: 'g' }] : [{ t: 'c', s: m.from, c: 'g' }];
    fbk = { k: 'info', t: hintLv > 1 ? 'La flèche montre le coup.' : 'Le cercle montre la pièce à jouer.' };
    show();
  }
  $('oPick').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; op = OPENINGS.find(o => o.id === b.dataset.o); line = null; mode = null; renderPanel(); show(); });
  $('oLines').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const l = op.lines.find(x => x.id === b.dataset.l); if (b.dataset.a === 'd') discover(l); else train(l); });
  $('oMix').onclick = mix;
  $('oLine').addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (t && mode === 'disc') { ply = +t.dataset.k; show(); } });
  $('oBtns').addEventListener('click', e => {
    const b = e.target.closest('[data-b]'); if (!b) return;
    const a = b.dataset.b;
    if (a === 'prev' && ply) { ply--; show(); }
    if (a === 'next' && ply < line.moves.length) { ply++; show(); }
    if (a === 'train' || a === 'again') train(line);
    if (a === 'disc') discover(line);
    if (a === 'mix') mix();
    if (a === 'hint') hint();
    if (a === 'show' && !done && !busy && s.turn === op.side) { hints += 2; userMove(parseSAN(s, line.moves[ply][0])); }
  });
  return {
    select(id) { op = OPENINGS.find(o => o.id === id) || op; line = null; mode = null; },
    get mastered() { return OPENINGS.reduce((a, o) => a + o.lines.filter(l => box(l.id) >= 3).length, 0); },
    get total() { return OPENINGS.reduce((a, o) => a + o.lines.length, 0); },
    enter() { M = store.get(KEY) || M; renderPanel(); show(); },
    key(e) {
      if (mode !== 'disc') return;
      if (e.key === 'ArrowRight' && ply < line.moves.length) { ply++; show(); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && ply) { ply--; show(); e.preventDefault(); }
    }
  };
})();

/* =================================================================== LEÇONS */
const L = (() => {
  const KEY = 'echiquier-lecons-v1';
  let P = store.get(KEY) || {}, les = null, k = 0, pending = null;
  const board = createBoard($('lBd'), { movable: () => runner.movable(), onMove: m => runner.onMove(m) });
  const runner = createRunner(board, {
    onStatus: (kind, t) => fb(kind, t),
    onDone: () => { mark(); renderNav(); }
  });
  const okSet = id => (P[id] && P[id].ok) || [];
  const isDone = l => okSet(l.id).length >= l.steps.length;
  function save() { store.set(KEY, P); }
  function mark() { const o = P[les.id] || (P[les.id] = { ok: [] }); if (!o.ok.includes(k)) o.ok.push(k); save(); }
  function fb(kind, t) { $('lFb').innerHTML = t ? `<span class="fb ${kind}">${esc(t)}</span>` : ''; }
  function catalogue() {
    les = null; $('lLesson').hidden = true; $('lCat').hidden = false; $('lBack').textContent = '← Menu';
    $('lSub').textContent = 'Toutes les leçons sont accessibles, dans l\'ordre que tu veux';
    $('lCat').innerHTML = LESSON_THEMES.map(th => `<h2>${esc(th.name)}</h2><div class="grid">` + LESSONS.filter(l => l.theme === th.id).map(l => {
      const n = okSet(l.id).length, st = isDone(l) ? '<em>Terminée ✓</em>' : n ? `<em>${n}/${l.steps.length} étapes</em>` : '<em class="new">Nouvelle</em>';
      return `<button class="lcard" data-id="${l.id}"><b>${esc(l.title)}</b><span>${esc(l.sum)}</span>${st}</button>`;
    }).join('') + '</div>').join('');
  }
  function open(id) {
    les = LESSONS.find(l => l.id === id); if (!les) { catalogue(); return; }
    const ok = okSet(id); k = 0; while (k < les.steps.length - 1 && ok.includes(k)) k++;
    if (isDone(les)) k = 0;
    $('lCat').hidden = true; $('lLesson').hidden = false; $('lBack').textContent = '← Leçons';
    $('lSub').textContent = LESSON_THEMES.find(t => t.id === les.theme).name;
    if (les.steps.some(st => st.t === 'defi')) Engine.init();
    renderStep(); window.scrollTo(0, 0);
  }
  function renderNav() {
    const ok = okSet(les.id);
    $('lCount').textContent = 'Étape ' + (k + 1) + '/' + les.steps.length;
    $('lBar').innerHTML = les.steps.map((_, i) => `<i class="${ok.includes(i) ? 'ok' : ''}${i === k ? ' cur' : ''}"></i>`).join('');
    $('lPrev').disabled = k === 0;
    $('lNext').textContent = k === les.steps.length - 1 ? 'Terminer la leçon' : ok.includes(k) ? 'Étape suivante ▶' : 'Passer ▶';
  }
  function renderStep() {
    const st = les.steps[k];
    $('lTitle').textContent = les.title;
    $('lText').textContent = st.t === 'quiz' ? st.q : st.text;
    $('lOpts').innerHTML = ''; $('lTools').innerHTML = ''; fb('', '');
    runner.step = null;
    if (st.t === 'info' || st.t === 'quiz') {
      const s = parseFEN(st.fen);
      board.flipped = s.turn === 'b' && st.t === 'quiz';
      board.set(s, null, shp(st.shapes));
      if (st.t === 'info') mark();
      else $('lOpts').innerHTML = st.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o)}</button>`).join('');
    } else {
      runner.start(Object.assign({}, st, { shapes: shp(st.shapes) }));
      if (st.t === 'mate') fb('todo', 'Mat en ' + st.n + '.');
      $('lTools').innerHTML = `<button class="btn" data-t="hint">Indice</button><button class="btn" data-t="retry">Recommencer</button>` + (st.t === 'defi' ? `<button class="btn" data-t="undo">Reprendre un coup</button>` : '');
    }
    renderNav(); remonter('lecons');
  }
  $('lCat').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) open(b.dataset.id); });
  $('lOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const st = les.steps[k], i = +b.dataset.i;
    if (i === st.ok) { b.classList.add('good'); fb('ok', 'Exact !'); $('lText').textContent = st.q + ' ' + st.after; mark(); renderNav(); }
    else { b.classList.add('bad'); fb('ko', 'Pas tout à fait. Réessaie.'); }
  });
  $('lTools').addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    if (b.dataset.t === 'hint') runner.hint();
    if (b.dataset.t === 'retry') renderStep();
    if (b.dataset.t === 'undo') runner.undo();
  });
  $('lPrev').onclick = () => { if (k) { Engine.stop(); k--; renderStep(); } };
  $('lNext').onclick = () => {
    Engine.stop();
    if (k < les.steps.length - 1) { k++; renderStep(); return; }
    const t = isDone(les) ? 'Leçon terminée ✓' : 'Leçon parcourue : il reste des étapes à réussir.';
    catalogue(); toast(t);
  };
  /* Pendant une leçon, le lien du haut ramène à la liste des leçons, sinon au menu principal */
  $('lBack').onclick = e => { if (!les) return; e.preventDefault(); Engine.stop(); catalogue(); window.scrollTo(0, 0); };
  return {
    open(id) { pending = id; },
    get done() { return LESSONS.filter(isDone).length; },
    get total() { return LESSONS.length; },
    enter() { P = store.get(KEY) || P; if (pending) { const id = pending; pending = null; open(id); } else catalogue(); },
    leave() { Engine.stop(); }
  };
})();

/* =================================================================== EXERCICES */
const X = (() => {
  const KEY = 'echiquier-exercices-v1';
  let S = Object.assign({ done: {}, streak: 0, best: 0, n: 0, ok: 0 }, store.get(KEY) || {});
  S.menace = Object.assign({ n: 0, ok: 0, streak: 0, best: 0, vus: {} }, S.menace || {});
  /* tab : exercice ouvert ('menace', 'safe', 'pos'), ou null sur le menu des exercices */
  let tab = null, pool = null, item = null, answered = false, exo = null;
  const board = createBoard($('xBd'), { movable: () => tab === 'menace' ? ME.movable() : tab === 'pos' && !!exo && runner.movable(), onMove: m => tab === 'menace' ? ME.onMove(m) : runner.onMove(m) });
  const runner = createRunner(board, {
    onStatus: (kind, t) => { $('xFb2').innerHTML = t ? `<span class="fb ${kind}">${esc(t)}</span>` : ''; },
    onDone: () => { S.done[exo.id] = true; save(); titrePos(); renderList(); }
  });
  const save = () => store.set(KEY, S);
  function buildPool() {
    const set = new Set();
    const addLine = (g) => { let n = g.root; while (n.children[0]) { n = n.children[0]; if (n.parent && n.parent.s.full >= 4) set.add(toFEN(n.s)); } };
    for (const p of COACH.parties) try { addLine(parsePGN(p.pgn)); } catch (e) {}
    try { addLine(parsePGN(SAMPLE)); } catch (e) {}
    for (const o of OPENINGS) for (const l of o.lines) { let s = parseFEN(START); l.moves.forEach(([san], i) => { s = makeMove(s, parseSAN(s, san)); if (i >= 7) set.add(toFEN(s)); }); }
    pool = [...set];
  }
  const pts = g => { const v = Math.abs(g); return v + (v > 1 ? ' points' : ' point'); };
  /* La position proposée est gardée (S.secu) : on la retrouve en revenant, tant qu'on n'y a pas répondu */
  function nextDrill() {
    if (!pool) buildPool();
    item = null;
    for (let tries = 0; tries < 60; tries++) {
      const s = parseFEN(pool[Math.floor(Math.random() * pool.length)]);
      if (!legal(s).length || inCheck(s)) continue;
      const ms = legal(s).filter(m => s.b[m.from].toLowerCase() !== 'k' && !m.flag);
      const scored = ms.map(m => Object.assign({ m }, moveSafety(s, m)));
      const wantBad = Math.random() < .5;
      const arr = scored.filter(x => wantBad ? x.gain <= -2 : x.gain >= 0 && s.b[x.m.from].toLowerCase() !== 'p');
      if (!arr.length) continue;
      item = Object.assign({ s }, arr[Math.floor(Math.random() * arr.length)]);
      break;
    }
    if (!item) return;
    S.secu = { fen: toFEN(item.s), m: sqName(item.m.from) + sqName(item.m.to) }; save();
    showDrill(); remonter('exercices');
  }
  function reprendreDrill() {
    if (item && !answered) { showDrill(); return; }
    try {
      const s = parseFEN(S.secu.fen), m = legal(s).find(x => sqName(x.from) + sqName(x.to) === S.secu.m);
      if (m) { item = Object.assign({ s, m }, moveSafety(s, m)); showDrill(); return; }
    } catch (e) {}
    nextDrill();
  }
  function showDrill() {
    answered = false;
    board.flipped = item.s.turn === 'b';
    board.set(item.s, null, [{ t: 'a', f: item.m.from, to: item.m.to, c: 'y' }]);
    $('xWho').textContent = (item.s.turn === 'w' ? 'Les Blancs' : 'Les Noirs') + ' jouent ' + toSAN(item.s, item.m);
    $('xFb').innerHTML = ''; $('xExpl').textContent = '';
    phaseDrill(true);
    $('xStatus').innerHTML = '<span>Coup proposé : flèche jaune</span>';
    renderScore();
  }
  function phaseDrill(cherche) {
    $('xQ').hidden = $('xSafeBtn').hidden = $('xLoseBtn').hidden = !cherche;
    $('xNext').textContent = cherche ? 'Passer ▶' : 'Position suivante ▶'; $('xNext').classList.toggle('main', !cherche);
  }
  function answer(saysSafe) {
    if (answered || !item) return;
    answered = true;
    const safe = item.gain >= 0, ok = saysSafe === safe;
    S.n++; if (ok) { S.ok++; S.streak++; S.best = Math.max(S.best, S.streak); } else S.streak = 0;
    S.secu = null; save();
    phaseDrill(false);
    $('xFb').innerHTML = `<span class="fb ${ok ? 'ok' : 'ko'}">${ok ? 'Bonne réponse !' : 'Raté.'}</span>`;
    const san = toSAN(item.s, item.m);
    const shapes = [];
    let txt;
    if (safe) txt = san + ' est sûr : aucune prise adverse ne gagne de matériel' + (item.gain > 0 ? ', et ce coup gagne même ' + pts(item.gain) + '.' : '.');
    else {
      const r = item.reply, rs = r ? toSAN(item.s2, r) : '';
      if (r) shapes.push({ t: 'a', f: r.from, to: r.to, c: 'r' });
      const tgt = r ? sqName(r.to) : '';
      const me = item.s.turn;
      const lostGuard = r && r.to !== item.m.to && attacked(item.s.b, r.to, me) && !attacked(item.s2.b, r.to, me);
      txt = `Après ${san}, l'adversaire répond ${rs} et tu perds environ ${pts(item.gain)} de matériel.` + (r && r.to === item.m.to ? (PVAL[item.s.b[item.m.from].toLowerCase()] > PVAL[item.s2.b[r.from].toLowerCase()] ? ` Ta pièce en ${tgt} peut être prise par une pièce qui vaut moins qu'elle.` : ` Ta pièce en ${tgt} est attaquée plus de fois qu'elle n'est défendue.`) : lostGuard ? ` En partant, ta pièce ne protégeait plus ${tgt}.` : r ? ` La case ${tgt} n'est pas assez défendue.` : '');
    }
    $('xExpl').textContent = txt;
    board.set(item.s2, item.m, shapes);
    $('xStatus').innerHTML = '<span>Position après le coup proposé' + (safe ? '' : ' ; flèche rouge : la prise adverse') + '</span>';
    renderScore();
  }
  function renderScore() { $('xScore').innerHTML = `<span>Série : <b>${S.streak}</b></span><span>Record : <b>${S.best}</b></span><span>Réussite : <b>${S.n ? Math.round(100 * S.ok / S.n) : 0} %</b> sur ${S.n}</span>`; }
  /* Tes positions : numérotées de la partie la plus ancienne à la plus récente, donc les nouvelles arrivent à la fin.
     Pas de titre avant d'avoir trouvé : il donnerait souvent la solution (« La fourchette ratée »). */
  function ordrePos() {
    const cle = e => { const p = COACH.parties.find(g => g.id === e.partie), m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(p && p.date || ''); return (m ? m[3] + m[2] + m[1] : '9') + ' ' + (e.partie || ''); };
    return EXOS.map((e, i) => ({ e, i, k: cle(e) })).sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i).map(x => x.e);
  }
  const contreQui = p => /noir/i.test(p.couleur || '') ? p.blancs : p.noirs;
  function renderList() {
    const l = ordrePos(); let h = '', part = {};
    l.forEach((e, i) => {
      if (e.partie !== part) {
        part = e.partie; const p = COACH.parties.find(g => g.id === part);
        h += (i ? '</div>' : '') + `<p class="xgrp">${p ? 'Partie du ' + esc(p.date) + (contreQui(p) ? ' contre ' + esc(contreQui(p)) : '') : 'Autres positions'}</p><div class="xgrid">`;
      }
      h += `<button class="xnum${S.done[e.id] ? ' ok' : ''}${e === exo ? ' cur' : ''}" data-id="${esc(e.id)}" aria-label="Position ${i + 1}${S.done[e.id] ? ', résolue' : ''}"${e === exo ? ' aria-current="true"' : ''}>${i + 1}</button>`;
    });
    $('xList').innerHTML = l.length ? h + '</div><p class="hint">En vert : positions résolues. Le nom d\'une position s\'affiche une fois que tu l\'as trouvée.</p>' : '';
  }
  function titrePos() {
    const l = ordrePos();
    $('xTitle').textContent = 'Position ' + (l.indexOf(exo) + 1) + (S.done[exo.id] && exo.titre ? ' : ' + exo.titre : '');
    $('xFrom').textContent = (D.exemple ? 'Exemple · ' : '') + plur(X.doneCount, 'résolue') + ' sur ' + l.length;
  }
  /* Sans dossier, pas de positions personnelles : on l'explique au lieu d'un échiquier vide */
  function emptyPos() {
    exo = null;
    $('xTitle').textContent = 'Tes positions'; $('xFrom').textContent = ''; $('xFb2').innerHTML = '';
    $('xText').textContent = "Pas encore de positions : elles viennent des parties analysées de ton dossier de coaching. Importe ton dossier dans le module Coaching, ou découvre-le avec un exemple.";
    $('xHint').hidden = $('xRetry').hidden = $('xNext2').hidden = true;
    board.set(parseFEN(START), null, []);
    $('xStatus').innerHTML = '';
    renderList();
  }
  function openExo(id) {
    if (!EXOS.length) return emptyPos();
    $('xHint').hidden = $('xRetry').hidden = $('xNext2').hidden = false;
    exo = EXOS.find(e => e.id === id) || ordrePos().find(e => !S.done[e.id]) || ordrePos()[0];
    if (S.pos !== exo.id) { S.pos = exo.id; save(); }
    titrePos();
    $('xText').textContent = exo.text;
    runner.start(exo);
    $('xStatus').innerHTML = `<span>${runner.side === 'w' ? 'Les Blancs' : 'Les Noirs'} jouent</span>`;
    renderList(); remonter('exercices');
  }
  /* ---- « Que menace l'adversaire ? » : séries de 10 positions (js/data-menaces.js) ----
     L'élève joue, à la place de l'adversaire, le coup que celui-ci menace, ou répond « Aucune menace ».
     Seule une bonne réponse du premier coup, sans indice, compte dans le score. */
  const ME = (() => {
    const TAILLE = 10, TYPES = { mat: 'Mat', prise: 'Pièce à prendre', double: 'Attaque double', aucune: 'Aucune menace' };
    let serie = null, c = null, timer = null;
    const uci = m => sqName(m.from) + sqName(m.to) + (m.promo || '');
    const coup = (s, u) => legal(s).find(m => uci(m) === u);
    const fleche = (m, col) => ({ t: 'a', f: m.from, to: m.to, c: col });
    const camp = s => s.turn === 'w' ? 'Les Blancs' : 'Les Noirs';
    const san = (s, m) => (s.turn === 'b' ? '...' : '') + toSAN(s, m);
    const melange = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    /* Positions jamais vues d'abord, puis les ratées, puis les plus anciennes ; de la plus facile à la plus difficile */
    function tirer() {
      const vus = S.menace.vus, rang = x => { const v = vus[x.id]; return !v ? 0 : v.ok ? 2 : 1; };
      const trier = l => melange(l.slice()).sort((a, b) => rang(a) - rang(b) || ((vus[a.id] || {}).t || 0) - ((vus[b.id] || {}).t || 0));
      const calmes = Math.random() < .5 ? 2 : 3, vraies = MENACES.filter(x => x.type !== 'aucune'), l = [];
      [3, 3, TAILLE - 6 - calmes].forEach((n, k) => l.push(...trier(vraies.filter(x => x.niv === k + 1)).slice(0, n)));
      for (const x of trier(MENACES.filter(x => x.type === 'aucune')).slice(0, calmes)) l.splice(Math.floor(Math.random() * (l.length + 1)), 0, x);
      return l;
    }
    function nouvelle(items) { serie = { items: items || tirer(), i: 0, res: [] }; charger(); garder(); }
    /* La série en cours est enregistrée : on la reprend là où on en était, même après avoir fermé la page */
    function garder() {
      S.menace.serie = { ids: serie.items.map(x => x.id), i: serie.i, res: serie.res, bilan: !!serie.bilan, err: c.erreurs, aide: c.aide };
      save();
    }
    function reprendre() {
      const g = S.menace.serie, items = g && Array.isArray(g.ids) ? g.ids.map(id => MENACES.find(x => x.id === id)) : [];
      if (!items.length || items.includes(undefined) || !items[g.i]) return false;
      serie = { items, i: g.i, res: g.res || [], bilan: g.bilan };
      charger(); c.erreurs = g.err || 0; c.aide = g.aide || 0;
      const note = serie.res[serie.i];
      if (note) { c.fini = true; c.fb = [note === 'ok' ? 'ok' : note === 'aide' ? 'info' : 'ko', note === 'ko' ? 'La réponse' : 'Trouvé', c.x.txt]; }
      return true;
    }
    function charger() {
      const x = serie.items[serie.i], av = parseFEN(x.av), dernier = coup(av, x.m), s = makeMove(av, dernier);
      /* q : la même position, comme si l'adversaire pouvait rejouer tout de suite */
      c = { x, av, s, q: Object.assign({}, s, { turn: av.turn, ep: -1 }), dernier, fini: false, erreurs: 0, aide: 0, bloque: true, fb: null };
      afficher(); remonter('exercices');
      board.flipped = s.turn === 'b';
      board.set(c.av, null, []);
      const moi = c;
      clearTimeout(timer);
      timer = setTimeout(() => { if (c !== moi) return; c.bloque = false; if (tab === 'menace') placer(); }, 700);
    }
    /* Échiquier selon l'état : on cherche (à l'adversaire de rejouer), ou la correction */
    function placer() {
      board.flipped = c.s.turn === 'b';
      if (!c.fini) { board.set(c.q, c.dernier, c.aide > 1 && c.x.sol ? [{ t: 'c', s: coup(c.q, c.x.sol[0]).from, c: 'r' }] : []); return; }
      const sh = [fleche(coup(c.s, c.x.rep[0]), 'g')];
      if (c.x.sol) sh.push(fleche(coup(c.q, c.x.sol[0]), 'r'));      // en dernier : jamais cachée par la verte
      board.set(c.s, c.dernier, sh);
    }
    function barre() {
      $('xmBar').innerHTML = serie.items.map((x, i) => `<i class="${serie.res[i] || ''}${i === serie.i && !serie.bilan ? ' cur' : ''}"></i>`).join('');
      $('xmBar').setAttribute('aria-label', serie.bilan ? 'Série terminée' : 'Position ' + (serie.i + 1) + ' sur ' + serie.items.length);
      const M = S.menace;
      $('xmScore').innerHTML = `<span>D'affilée : <b>${M.streak}</b></span><span>Record : <b>${M.best}</b></span><span>Réussite : <b>${M.n ? Math.round(100 * M.ok / M.n) : 0} %</b> sur ${M.n}</span>`;
    }
    function afficher() {
      const fin = !!serie.bilan;
      $('xmJeu').hidden = fin; $('xmBilan').hidden = !fin;
      barre();
      if (fin) { bilan(); return; }
      const qui = camp(c.av), eux = c.av.turn === 'w' ? 'Blancs' : 'Noirs';
      $('xmNum').textContent = 'position ' + (serie.i + 1) + ' sur ' + serie.items.length;
      $('xmQ').innerHTML = `${qui} viennent de jouer <b class="mvname">${esc(san(c.av, c.dernier))}</b>. S'ils pouvaient rejouer tout de suite, que feraient-ils ? <b>Joue ce coup à leur place</b>, ou réponds « Aucune menace ».`;
      $('xmFb').innerHTML = c.fb ? `<span class="fb ${c.fb[0]}">${esc(c.fb[1])}</span>` : '';
      $('xmExpl').textContent = c.fb && c.fb[2] || '';
      $('xmRep').textContent = c.fini ? (c.x.type === 'aucune' ? 'Un bon coup pour toi : ' : 'Ta meilleure réponse : ') + c.x.rep.map(u => san(c.s, coup(c.s, u))).join(' ou ') + ' (flèche verte).' : '';
      $('xmQ').hidden = c.fini; $('xmCherche').hidden = c.fini; $('xmSuite').hidden = !c.fini;
      $('xmNext').textContent = serie.i + 1 < serie.items.length ? 'Position suivante ▶' : 'Voir le bilan ▶';
      $('xStatus').innerHTML = c.fini ? `<span>À toi de jouer${c.x.sol ? ' ; flèche rouge : la menace' : ''}</span>` : `<span>Tu as les <b>${eux === 'Noirs' ? 'Blancs' : 'Noirs'}</b> ; bouge une pièce des <b>${eux}</b></span>`;
    }
    function dire(k, t, d) { c.fb = [k, t, d]; afficher(); }
    /* Fin de la position : note = 'ok' (du premier coup), 'aide' (trouvée après une erreur ou un indice), 'ko' (réponse montrée) */
    function finir(note, titre) {
      const M = S.menace, ok = note === 'ok';
      c.fini = true; c.bloque = false; clearTimeout(timer);
      serie.res[serie.i] = note;
      M.n++; if (ok) { M.ok++; M.streak++; M.best = Math.max(M.best, M.streak); } else M.streak = 0;
      M.vus[c.x.id] = { ok: ok ? 1 : 0, t: Date.now() };
      garder();
      dire(ok ? 'ok' : note === 'aide' ? 'info' : 'ko', titre, c.x.txt);
      placer(); remonter('exercices');
    }
    const trouve = t => finir(c.erreurs || c.aide ? 'aide' : 'ok', c.erreurs ? t + ' Trouvé, mais pas du premier coup.' : c.aide ? t + ' Trouvé avec un indice.' : t);
    function onMove(m) {
      const u = uci(m), x = c.x;
      if (x.sol && x.sol.includes(u)) { trouve('Oui, c\'est la menace !'); return; }
      const nom = san(c.q, m), sec = moveSafety(c.q, m), prise = !!c.q.b[m.to];
      const demi = x.demi && x.demi.includes(u);
      if (!demi) { c.erreurs++; garder(); }
      const moi = c, s2 = makeMove(c.q, m);
      c.bloque = true; board.set(s2, m, !demi && sec.gain < 0 && sec.reply ? [fleche(sec.reply, 'g')] : []);
      if (demi) dire('info', 'Bien vu, mais il y a plus fort.', nom + ' te gênerait déjà. Cherche un coup encore plus grave.');
      else dire('ko', 'Ce n\'est pas une vraie menace.', sec.gain < 0 && sec.reply ? `Après ${nom}, tu réponds ${san(s2, sec.reply)} et c'est l'adversaire qui perd du matériel.` : prise && sec.gain === 0 ? `${nom} ne serait qu'un échange.` : `${nom} ne te ferait pas perdre grand-chose.`);
      timer = setTimeout(() => { if (c !== moi) return; c.bloque = false; if (tab === 'menace') placer(); }, 1300);
    }
    function aucune() {
      if (c.fini || c.bloque) return;
      if (!c.x.sol) { trouve('Exact, rien à craindre !'); return; }
      c.erreurs++; garder(); dire('ko', 'Si, il y a une menace.', 'Regarde ses échecs, puis ses prises, puis les coups qui attaquent deux pièces à la fois.');
    }
    function indice() {
      if (c.fini) return;
      c.aide++; garder();
      const T = { mat: 'Ton roi est-il à l\'abri ? Passe en revue tous ses échecs.', prise: 'Une de tes pièces est mal défendue. Passe en revue toutes ses prises.', double: 'Cherche un coup qui attaque deux cibles en même temps.', aucune: 'Vérifie chaque échec et chaque prise : est-ce que l\'un d\'eux lui rapporte vraiment quelque chose ?' };
      dire('info', 'Indice', c.aide > 1 && c.x.sol ? 'Le cercle rouge montre la pièce dangereuse.' : T[c.x.type]);
      if (!c.bloque) placer();
    }
    function suivante() {
      if (!c.fini) return;
      if (serie.i + 1 < serie.items.length) { serie.i++; charger(); garder(); return; }
      serie.bilan = true; garder(); afficher(); remonter('exercices');
    }
    function bilan() {
      const n = serie.items.length, ok = serie.res.filter(r => r === 'ok').length, rate = serie.items.filter((x, i) => serie.res[i] !== 'ok');
      $('xmNote').textContent = ok + ' sur ' + n;
      $('xmMot').textContent = ok === n ? 'Sans faute : le réflexe est là. À refaire en partie, à chaque coup adverse.' : ok >= n * .7 ? 'Bonne série. Regarde ce qui t\'a échappé, puis applique la même question en partie.' : 'C\'est en répétant que le réflexe vient. Prends ton temps : échecs, prises, puis attaques doubles.';
      const lignes = Object.keys(TYPES).map(t => { const ix = serie.items.map((x, i) => i).filter(i => serie.items[i].type === t); return ix.length ? `<dt>${TYPES[t]}</dt><dd>${ix.filter(i => serie.res[i] === 'ok').length} sur ${ix.length}</dd>` : ''; });
      $('xmTypes').innerHTML = lignes.join('');
      $('xmRates').hidden = !rate.length; $('xmRates').textContent = rate.length > 1 ? 'Revoir les ' + rate.length + ' ratées' : 'Revoir la ratée';
      $('xStatus').innerHTML = '<span>Série terminée</span>';
    }
    $('xmNon').onclick = aucune;
    $('xmHint').onclick = indice;
    $('xmVoir').onclick = () => { if (!c.fini) finir('ko', 'La réponse'); };
    $('xmNext').onclick = suivante;
    $('xmNew').onclick = () => nouvelle();
    $('xmRates').onclick = () => nouvelle(serie.items.filter((x, i) => serie.res[i] !== 'ok'));
    return {
      movable: () => !!c && !c.fini && !c.bloque,
      onMove,
      enter() { if (!serie && !reprendre()) nouvelle(); else { c.bloque = false; clearTimeout(timer); afficher(); placer(); } },
      /* Pour le menu : [état de la série, cases de la barre] */
      get resume() {
        const g = S.menace.serie, r = g && g.res || [], ok = r.filter(x => x === 'ok').length;
        if (!g || !g.ids) return { txt: 'Commencer une série', cases: [] };
        return { txt: g.bilan ? 'Dernière série : ' + ok + ' sur ' + g.ids.length : 'Reprendre la série : position ' + (g.i + 1) + ' sur ' + g.ids.length, cases: g.ids.map((_, i) => r[i] || '') };
      },
      key(e) {
        if (serie.bilan) return;
        if (c.fini) { if (e.key === 'Enter' || e.key === 'ArrowRight') suivante(); return; }
        if (e.key === 'a') aucune(); if (e.key === 'i') indice();
      }
    };
  })();
  /* ---- Menu des exercices, puis un exercice à la fois. Adresses : #exercices, #exercices/menaces, /securite, /positions ---- */
  const ADR = { menaces: 'menace', securite: 'safe', positions: 'pos' };
  const NOM = { menace: 'Que menace-t-il ?', safe: 'Pièce en sécurité ?', pos: 'Tes positions' };
  function menu() {
    tab = null;
    $('xMenu').hidden = false; $('xApp').hidden = true;
    $('xRet').textContent = '← Menu'; $('xRet').href = '#accueil'; $('xH1').textContent = 'Exercices';
    const m = ME.resume, M = S.menace, n = EXOS.length, f = X.doneCount;
    const taux = (o, vide) => o.n ? `Réussite : ${Math.round(100 * o.ok / o.n)} % sur ${o.n} · record ${o.best}` : vide;
    const carte = (adr, t, d, st, barre) => `<a class="lcard xcard" href="#exercices/${adr}" style="color:inherit;text-decoration:none"><b>${t}</b><span>${d}</span>${barre || ''}<em>${st}</em></a>`;
    $('xCartes').innerHTML =
      carte('menaces', 'Que menace l\'adversaire ?', 'Trouve ce que prépare le dernier coup adverse. Séries de 10 positions.<br>' + taux(M, 'Pas encore de résultat'), m.txt, m.cases.length ? `<div class="stepbar" aria-hidden="true">${m.cases.map(c => `<i class="${c}"></i>`).join('')}</div>` : '') +
      carte('securite', 'Pièce en sécurité ?', 'Un coup est proposé : est-il sûr, ou perd-il du matériel ?<br>' + taux(S, 'Pas encore de résultat'), S.secu ? 'Reprendre la position en cours' : S.streak ? 'Continuer : série de ' + S.streak : 'Commencer') +
      carte('positions', 'Tes positions', n ? 'Les moments clés de tes parties analysées.<br>' + plur(f, 'position') + (f > 1 ? ' résolues' : ' résolue') + ' sur ' + n : 'Les moments clés de tes parties. Il faut d\'abord un dossier de coaching.', !n ? 'Voir comment faire' : f === n ? 'Toutes résolues ✓' : S.pos ? 'Reprendre' : 'Commencer', n ? `<div class="stepbar" aria-hidden="true"><i class="ok" style="flex:${f}"></i><i style="flex:${n - f}"></i></div>` : '');
  }
  function setTab(t) {
    tab = t;
    $('xMenu').hidden = true; $('xApp').hidden = false;
    $('xRet').textContent = '← Exercices'; $('xRet').href = '#exercices'; $('xH1').textContent = NOM[t];
    $('xMenace').hidden = t !== 'menace'; $('xSafe').hidden = t !== 'safe'; $('xPos').hidden = t !== 'pos';
    if (t === 'menace') ME.enter(); else if (t === 'safe') reprendreDrill(); else openExo(exo ? exo.id : S.pos);
  }
  const aller = sous => { if (ADR[sous]) setTab(ADR[sous]); else menu(); };
  $('xSafeBtn').onclick = () => answer(true);
  $('xLoseBtn').onclick = () => answer(false);
  $('xNext').onclick = nextDrill;
  $('xHint').onclick = () => runner.hint();
  $('xRetry').onclick = () => { if (exo) openExo(exo.id); };
  /* Suivante : la prochaine non résolue, sinon simplement la suivante */
  $('xNext2').onclick = () => { if (!exo) return; const l = ordrePos(), i = l.indexOf(exo), suite = l.slice(i + 1).concat(l.slice(0, i)); openExo((suite.find(e => !S.done[e.id]) || suite[0] || exo).id); };
  $('xList').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) openExo(b.dataset.id); });
  return {
    /* Adresse d'un exercice depuis un lien du carnet ('menace', 'securite' ou l'id d'une position) */
    adresse(id) {
      if (id === 'menace') return 'exercices/menaces';
      if (id === 'securite') return 'exercices/securite';
      exo = EXOS.find(e => e.id === id) || exo;
      return 'exercices/positions';
    },
    /* nouveau dossier : positions et pool à reconstruire, sans quitter l'exercice ouvert */
    reset() { pool = null; exo = null; if (view === 'exercices') { if (!tab) menu(); else if (tab === 'pos') setTab('pos'); } },
    oublier(ids) { if (ids.some(i => S.done[i])) { ids.forEach(i => { delete S.done[i]; }); save(); } },
    get best() { return S.best; },
    get stats() { return S; },
    get doneCount() { return EXOS.filter(e => S.done[e.id]).length; },
    enter: aller, sous: aller,
    key(e) { if (tab === 'menace') { ME.key(e); return; } if (tab === 'safe') { if (e.key === 's') answer(true); if (e.key === 'p') answer(false); if (e.key === 'Enter' || e.key === 'ArrowRight') { if (answered) nextDrill(); } } }
  };
})();

/* =================================================================== SAUVEGARDE DE LA PROGRESSION
   Tout ce que la page garde dans ce navigateur (clés « echiquier-… », sauf le cache des évaluations
   du moteur) part dans un fichier .json, avec le carnet de coaching affiché, même s'il vient du
   dossier.json publié avec la page (absent des autres copies). On le restaure ici, dans un autre navigateur ou une autre
   copie de la page (GitHub, application locale). Dans claude.ai, le téléchargement passe par la
   capacité « downloads » ; ailleurs, par un lien de téléchargement classique. */
const SV = (() => {
  const FORMAT = 'chess-trainer-progression', PREFIXE = 'echiquier-', EXCLUES = ['echiquier-evals-v1'];
  const DATE_KEY = 'sauvegarde-derniere', AVANT_KEY = 'sauvegarde-avant-restauration', FAIT_KEY = 'sauvegarde-restauree';
  const RAPPEL_JOURS = 7;
  const NOMS = { 'echiquier-lecons-v1': 'leçons', 'echiquier-ouvertures-v1': 'ouvertures', 'echiquier-exercices-v1': 'exercices',
    'echiquier-partie-v1': 'partie en cours', 'echiquier-analyse-v1': 'analyse en cours', 'echiquier-revue': 'revue de partie',
    'echiquier-import': 'compte Chess.com ou Lichess', 'echiquier-dossier': 'carnet de coaching', 'echiquier-moteur': 'réglage du moteur' };
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const autonome = !window.claude;          // page servie hors de claude.ai (GitHub, serveur local)
  let dl = null, enAttente = null;          // enAttente : sauvegarde lue, en attente de confirmation
  if (!autonome && window.claude.use) window.claude.use('downloads').then(x => { dl = x; render(); }, () => {});

  const deux = n => String(n).padStart(2, '0');
  const horodatage = (d = new Date()) => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()) + ' ' + deux(d.getHours()) + ':' + deux(d.getMinutes());
  const enFR = h => { const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/.exec(h || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] + (m[4] ? ' à ' + m[4] + ' h ' + m[5] : '') : String(h || '?'); };
  const joursDepuis = h => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(h || ''); if (!m) return Infinity; return Math.floor((Date.now() - new Date(+m[1], m[2] - 1, +m[3]).getTime()) / 864e5); };

  function cles() {
    const r = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIXE) && !EXCLUES.includes(k)) r.push(k); } } catch (e) {}
    return r.sort();
  }
  function instantane() { const d = {}; for (const k of cles()) { const v = ls.get(k); if (v !== null) d[k] = v; } return d; }
  /* Ce qui part dans la sauvegarde : l'état du navigateur, plus le carnet affiché s'il est publié avec la page */
  function aSauver() { const d = instantane(); if (D.actuel) d[DOSSIER_KEY] = JSON.stringify(D.actuel); return d; }
  const nbParties = v => { try { return plur((JSON.parse(v).parties || []).length, 'partie'); } catch (e) { return '?'; } };
  const contenu = donnees => { const l = Object.keys(donnees).map(k => (NOMS[k] || k.slice(PREFIXE.length)) + (k === DOSSIER_KEY ? ' avec ' + nbParties(donnees[k]) : '')); return l.length ? l.join(', ') : 'rien encore'; };
  const fichier = () => JSON.stringify({ format: FORMAT, version: 1, date: horodatage(), page: 'Programme d\'échecs', donnees: aSauver() }, null, 1);
  const nomFichier = () => { const d = new Date(); return 'progression-echecs-' + d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()) + '.json'; };

  /* Lecture d'une sauvegarde : renvoie { s } si elle est valide, sinon { e: [erreurs] } */
  function lire(txt) {
    let s;
    try { s = JSON.parse(txt); } catch (e) { return { e: ['le texte n\'est pas du JSON valide (' + e.message + ')'] }; }
    if (!s || typeof s !== 'object') return { e: ['le fichier est vide ou mal formé'] };
    if (s.format === 'chess-trainer-dossier') return { e: ['c\'est un dossier de coaching, pas une sauvegarde : importe-le dans la carte « Ton dossier de coaching »'] };
    if (s.format !== FORMAT) return { e: ['ce n\'est pas une sauvegarde de progression (format attendu : « ' + FORMAT + ' »)'] };
    if (s.version !== 1) return { e: ['version de sauvegarde inconnue (' + s.version + ') : mets la page à jour'] };
    if (!s.donnees || typeof s.donnees !== 'object' || Array.isArray(s.donnees)) return { e: ['la sauvegarde ne contient pas de données'] };
    const e = [];
    for (const [k, v] of Object.entries(s.donnees)) {
      if (!k.startsWith(PREFIXE) || EXCLUES.includes(k)) { e.push('clé inattendue : ' + k); continue; }
      if (typeof v !== 'string') { e.push('valeur illisible pour ' + k); continue; }
      try { JSON.parse(v); } catch (x) { e.push('valeur abîmée pour ' + k); }
    }
    return e.length ? { e } : { s };
  }

  /* Remplace la progression de ce navigateur par donnees, en gardant l'état actuel pour pouvoir revenir */
  function appliquer(donnees, message) {
    const avant = JSON.stringify({ date: horodatage(), donnees: instantane() });
    for (const k of cles()) ls.del(k);
    const ok = Object.entries(donnees).every(([k, v]) => ls.set(k, v));
    if (!ok) {                                      // stockage plein ou refusé : on remet l'état d'avant
      const a = JSON.parse(avant).donnees;
      for (const k of cles()) ls.del(k);
      for (const [k, v] of Object.entries(a)) ls.set(k, v);
      $('svConf').innerHTML = '<p><span class="fb ko">Restauration impossible</span> : ce navigateur refuse d\'enregistrer les données. Rien n\'a changé.</p>';
      return;
    }
    ls.set(AVANT_KEY, avant); ls.set(FAIT_KEY, message); ls.del('exemple-actif');
    STOCKAGE.flush();                               // application Windows : le fichier suit avant le rechargement
    location.reload();                              // chaque module relit son état au démarrage
  }

  function proposer(txt) {
    const r = lire(txt);
    if (r.e) {
      enAttente = null;
      $('svConf').innerHTML = `<p style="margin-top:10px"><span class="fb ko">Sauvegarde illisible</span></p><ul class="dos">${r.e.slice(0, 6).map(x => `<li>${esc(x)}</li>`).join('')}${r.e.length > 6 ? `<li>… et ${r.e.length - 6} autres</li>` : ''}</ul>`;
      return;
    }
    const donnees = Object.assign({}, r.s.donnees), recu = donnees[DOSSIER_KEY], ici = ls.get(DOSSIER_KEY);
    let carnet;
    /* Sans carnet lisible dans la sauvegarde, celui de ce navigateur est gardé */
    const garder = () => { delete donnees[DOSSIER_KEY]; if (ici !== null) donnees[DOSSIER_KEY] = ici; };
    const reste = D.actuel ? 'ton carnet actuel (' + plur(D.actuel.parties ? D.actuel.parties.length : 0, 'partie') + ') est gardé' : 'le carnet restera vide';
    if (recu === undefined) { garder(); carnet = `<span class="fb ko">Sans carnet de coaching</span> : ${esc(reste)}.`; }
    else {
      const d = JSON.parse(recu), p = D.publie;
      if (checkDossier(d).length) { garder(); carnet = `<span class="fb ko">Carnet de coaching illisible</span> dans cette sauvegarde : ${esc(reste)}.`; }
      else {
        carnet = `<span class="fb ok">Avec ton carnet de coaching</span> : ${esc(nbParties(recu))}, mis à jour le ${esc(dateFR(d.maj))}.`;
        if (p && JSON.stringify(p) === recu) delete donnees[DOSSIER_KEY];      // déjà publié avec cette page : pas de copie en double
        else if (p && p.maj > d.maj) carnet += ` Celui publié avec cette page (${esc(dateFR(p.maj))}) est plus récent : c'est lui qui restera affiché.`;
      }
    }
    enAttente = { date: r.s.date, donnees };
    $('svConf').innerHTML = `<div style="margin-top:10px"><p>Sauvegarde du <b>${esc(enFR(r.s.date))}</b> : ${esc(contenu(r.s.donnees))}.</p>
      <p>${carnet}</p>
      <p>Elle va <b>remplacer</b> ta progression actuelle dans ce navigateur. Tu pourras revenir en arrière juste après.</p>
      <div class="row" style="margin-top:6px"><button class="btn main" id="svOk">Restaurer cette sauvegarde</button><button class="btn" id="svNon">Annuler</button></div></div>`;
    $('svOk').focus();
  }

  async function telecharger() {
    const txt = fichier(), nom = nomFichier();
    if (dl) {
      try { await dl.save({ filename: nom, data: txt }); }
      catch (e) { if (!e || e.code !== 'declined') toast('Téléchargement impossible ici : utilise « Copier la sauvegarde »'); return; }
    } else if (autonome) {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
      a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } else return;
    ls.set(DATE_KEY, horodatage()); toast('Sauvegarde téléchargée : ' + nom); render();
  }

  function render() {
    const derniere = ls.get(DATE_KEY), j = joursDepuis(derniere), n = cles().length, auto = STOCKAGE.actif;
    const vieille = !auto && n && (!derniere || j >= RAPPEL_JOURS);
    $('svOu').textContent = auto ? 'Application installée' : 'Dans ce navigateur';
    $('svAuto').hidden = !auto;
    if (auto) {
      const i = STOCKAGE.info || {}, err = STOCKAGE.erreur;
      $('svAuto').innerHTML = `<p><span class="fb ${err ? 'ko' : 'ok'}">${err ? 'Problème d\'enregistrement' : 'Enregistrement automatique'}</span></p>
        <p>${err ? esc('Attention : ' + err + '. ') : ''}Chaque changement est écrit dans le fichier <b>${esc(i.fichier || '?')}</b>. Une copie datée est gardée chaque jour dans le sous-dossier <b>${esc(i.copies_nom || 'copies')}</b> (les ${esc(i.copies_max || 14)} dernières).</p>
        <div class="row" style="margin:6px 0 14px"><button class="btn" id="svDossier">Ouvrir le dossier</button></div>`;
    }
    $('svEtat').innerHTML = (auto
      ? `<p>Tu peux aussi exporter ta progression dans un fichier à part, pour la transporter vers un autre ordinateur ou vers la version en ligne.</p>`
      : `<p>Ta progression (${esc(contenu(aSauver()))}) est gardée dans ce navigateur seulement. Elle disparaît si tu vides les données du site : garde une sauvegarde à jour, sur ton ordinateur ou dans un dossier synchronisé.</p>`) + `
      <p class="hint" style="margin-bottom:8px">${derniere ? 'Dernière sauvegarde : le ' + esc(enFR(derniere)) + (j >= 1 ? ' (il y a ' + j + ' jour' + (j > 1 ? 's' : '') + ')' : '') + '.' : 'Aucune sauvegarde pour l\'instant.'}${vieille ? ' <span class="fb ko">Pense à en faire une.</span>' : ''}</p>`;
    $('svDl').hidden = !(autonome || dl);
    $('svCopy').classList.toggle('main', !(autonome || dl));
    $('svAvantRow').hidden = !ls.get(AVANT_KEY);
  }
  /* Ligne d'état sous les tuiles de l'accueil */
  function accueil() {
    const derniere = ls.get(DATE_KEY), j = joursDepuis(derniere), n = cles().length, el = $('svAcc');
    if (STOCKAGE.actif) { el.className = STOCKAGE.erreur ? 'ko' : ''; el.textContent = STOCKAGE.erreur ? 'Problème d\'enregistrement automatique : ouvre cette page pour le détail' : 'Progression enregistrée automatiquement sur ton ordinateur'; return; }
    el.className = n && (!derniere || j >= RAPPEL_JOURS) ? 'ko' : '';
    el.textContent = derniere ? 'Dernière sauvegarde le ' + enFR(derniere).replace(/ à .*/, '') + (j >= RAPPEL_JOURS && n ? ' : pense à en refaire une' : '')
      : n ? 'Aucune sauvegarde de ta progression pour l\'instant' : '';
  }

  $('svDl').onclick = telecharger;
  $('svAuto').addEventListener('click', e => { if (e.target.id === 'svDossier') STOCKAGE.ouvrirDossier(); });
  $('svCopy').onclick = () => { copy(fichier(), 'Sauvegarde', $('svOut')); ls.set(DATE_KEY, horodatage()); render(); };
  $('svImpF').onclick = () => $('svFile').click();
  $('svFile').onchange = () => {
    const f = $('svFile').files[0]; if (!f) return;
    f.text().then(proposer, () => { $('svConf').innerHTML = '<p style="margin-top:10px"><span class="fb ko">Fichier illisible</span></p>'; });
    $('svFile').value = '';
  };
  $('svImpC').onclick = () => { const o = $('svPaste').hidden; $('svPaste').hidden = !o; $('svImpC').setAttribute('aria-expanded', String(o)); if (o) $('svTxt').focus(); };
  $('svTxtOk').onclick = () => proposer($('svTxt').value);
  $('svConf').addEventListener('click', e => {
    if (e.target.id === 'svNon') { enAttente = null; $('svConf').innerHTML = ''; }
    if (e.target.id === 'svOk' && enAttente) appliquer(enAttente.donnees, 'Progression restaurée (sauvegarde du ' + enFR(enAttente.date) + ')');
  });
  $('svAvant').onclick = () => {
    let a; try { a = JSON.parse(ls.get(AVANT_KEY)); } catch (e) { a = null; }
    if (!a || !a.donnees) { ls.del(AVANT_KEY); render(); return; }
    appliquer(a.donnees, 'Retour à l\'état du ' + enFR(a.date));
  };
  const fait = ls.get(FAIT_KEY);
  if (fait) { ls.del(FAIT_KEY); setTimeout(() => toast(fait), 600); }
  return { render, accueil };
})();

/* =================================================================== COACHING */
const CO = (() => {
  function count(list) { const c = {}; for (const x of list) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]); }
  function bars(entries, dict, cls) {
    const max = Math.max(1, ...entries.map(e => e[1]));
    return entries.map(([k, v]) => `<div class="bar ${cls}"><span>${esc(dict[k] || k)}</span><span class="tr"><i style="width:${(100 * v / max).toFixed(0)}%"></i></span><b>${v}</b></div>`).join('');
  }
  /* Carte « dossier » : explication et import si vide, source et actions sinon */
  function renderDossier() {
    const has = !!DOSSIER_SRC, ex = D.exemple;
    $('cEx').hidden = !ex;
    document.querySelectorAll('#v-coaching .cplein').forEach(el => { el.hidden = !has; });
    if (ex) $('cBil').hidden = true;               // pas de bilan par IA sur un carnet fictif
    const dos = $('cDos');
    if (has) $('cCol2').appendChild(dos); else $('cCol1').prepend(dos);
    $('cDosT').textContent = ex ? 'Dossier d\'exemple' : has ? 'Ton dossier de coaching' : 'Aucun dossier de coaching';
    $('cDosSrc').textContent = ex ? 'élève inventé' : has ? (DOSSIER_SRC === 'publie' ? 'publié avec la page' : 'importé dans ce navigateur') : '';
    let h;
    if (ex) h = `<p>Les parties, le profil et les exercices affichés sont ceux de <b>Magnus</b>, un élève inventé. ${D.actuel ? 'Ton propre carnet est intact : il revient dès que tu quittes l\'exemple.' : 'Ton carnet se créera avec ta première partie analysée, ou en important un dossier : l\'exemple disparaîtra alors tout seul.'}</p>`;
    else if (has) {
      h = `<p>${COACH.eleve ? 'Dossier de <b>' + esc(COACH.eleve) + '</b>, mis' : 'Mis'} à jour le ${esc(dateFR(COACH.maj))} : ${plur(COACH.parties.length, 'partie')} ${COACH.parties.length > 1 ? 'analysées' : 'analysée'}, ${plur(EXOS.length, 'exercice')}.</p>`;
      if (DOSSIER_SRC === 'publie' && D.importe) h += `<p class="hint">Un dossier importé (mis à jour le ${esc(dateFR(D.importe.maj))}) est aussi gardé dans ce navigateur : le plus récent est affiché.</p>`;
      if (DOSSIER_SRC === 'importe' && D.publie) h += `<p class="hint">Le dossier publié avec la page (mis à jour le ${esc(dateFR(D.publie.maj))}) est plus ancien : celui gardé dans ce navigateur (importé ou complété ici) est affiché.</p>`;
    } else h = `<p>Le carnet se remplit avec ton <b>dossier de coaching</b> : un fichier <b>dossier.json</b> préparé par ton coach après l'analyse de tes parties. Il contient :</p>
      <ul><li>tes parties commentées ;</li><li>tes erreurs récurrentes et tes points forts ;</li><li>tes priorités et ta routine ;</li><li>des exercices tirés de tes propres positions.</li></ul>
      <p>Deux façons de le remplir :</p>
      <ul><li>importer ici le dossier préparé par ton coach : il reste dans ce navigateur, rien n'est envoyé ailleurs ;</li>
      <li>ou analyser une partie (<a href="#analyse">Analyse</a>, puis « Lancer la revue ») et cliquer sur <b>Ajouter au carnet</b> : le carnet se crée tout seul.</li></ul>`;
    $('cDosTxt').innerHTML = h;
    $('cVoirEx').hidden = ex; $('cVoirEx').textContent = has ? 'Voir l\'exemple' : 'Découvrir avec un exemple';
    $('cVoirEx').classList.toggle('main', !has);
    $('cImpF').textContent = has && !ex ? 'Importer un autre dossier' : 'Importer un fichier';
    $('cCopy').hidden = !has || ex;
    $('cDel').hidden = !D.importe || ex;
  }
  function render() {
    renderDossier();
    const xs = X.stats;
    $('cStats').innerHTML = [
      [L.done + '/' + L.total, 'leçons terminées'],
      [O.mastered + '/' + O.total, 'lignes d\'ouverture maîtrisées (3 points ou plus)'],
      ...(EXOS.length ? [[X.doneCount + '/' + EXOS.length, 'positions de tes parties résolues']] : []),
      [xs.menace.best, 'record d\'affilée « que menace l\'adversaire ? »'],
      [xs.best, 'record de série « pièce en sécurité ? »']
    ].map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    if (!DOSSIER_SRC) { $('cMaj').textContent = 'Aucun dossier chargé'; return; }
    $('cMaj').textContent = D.exemple ? 'Exemple' : 'Mis à jour le ' + dateFR(COACH.maj);
    $('cProfil').innerHTML = COACH.profil.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    $('cPrio').innerHTML = COACH.priorites.map(p => `<li><b>${esc(p.titre)}</b><p>${esc(p.pourquoi)}</p><div class="row">${p.liens.map(([m, id, lab]) => `<button class="btn" data-m="${esc(m)}" data-id="${esc(id)}">${esc(lab)}</button>`).join('')}</div></li>`).join('');
    $('cErr').innerHTML = bars(count(COACH.parties.flatMap(p => p.erreurs || [])), COACH.tags, '');
    $('cForts').innerHTML = bars(count(COACH.parties.flatMap(p => p.forts || [])), COACH.forts, 'good');
    $('cGames').innerHTML = COACH.parties.map(p => `<div class="game"><h3>${esc(p.date)} · ${esc(p.blancs)} – ${esc(p.noirs)}</h3><p>${esc(p.cadence)} · tu avais les ${esc(p.couleur)} · ${esc(p.ouverture)} · <b>${esc(p.resultat)}</b></p><p>${esc(p.resume)}</p><div class="row"><button class="btn" data-g="${esc(p.id)}">Ouvrir l'analyse annotée</button><button class="btn" data-m="exercices" data-id="${esc((EXOS.find(e => e.partie === p.id) || {}).id || 'securite')}">Exercices de cette partie</button></div></div>`).join('');
    $('cRoutine').innerHTML = COACH.routine.map(r => `<li>${esc(r)}</li>`).join('');
    $('cBilClaude').disabled = $('cBilPont').disabled = !COACH.parties.length;
    if (!COACH.parties.length) $('cBilMsg').innerHTML = '<p class="hint">Ajoute d\'abord au moins une partie analysée.</p>';
    else if (/^Ajoute d/.test($('cBilMsg').textContent)) $('cBilMsg').innerHTML = '';
  }

  /* ---- Bilan de mes parties : une IA propose profil, priorités et routine ; le programme vérifie, l'élève valide ---- */
  let prop = null, bilRun = null, sampleC = null;
  const catalogue = () => ({
    lecons: new Map(LESSONS.map(l => [l.id, l.title])),
    ouvertures: new Map(OPENINGS.map(o => [o.id, o.name])),
    exercices: new Map([['menace', 'Que menace l\'adversaire ?'], ['securite', 'Pièce en sécurité ?'], ...EXOS.map(x => [x.id, x.titre || x.id])])
  });
  function consigneBilan() {
    const cat = catalogue(), tags = Object.assign({}, COACH.tags), forts = Object.assign({}, COACH.forts);
    const compte = l => Object.entries(l.reduce((c, k) => (c[k] = (c[k] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1]);
    const err = compte(COACH.parties.flatMap(p => p.erreurs || [])).map(([k, n]) => `- ${tags[k] || k} : ${n}`).join('\n');
    const fo = compte(COACH.parties.flatMap(p => p.forts || [])).map(([k, n]) => `- ${forts[k] || k} : ${n}`).join('\n');
    const parties = COACH.parties.map(p => `- ${p.date} · ${p.blancs} – ${p.noirs} · ${p.cadence} · ${p.couleur} · ${p.resultat} · ${p.ouverture}\n  Résumé : ${p.resume}\n  Erreurs : ${(p.erreurs || []).map(k => tags[k] || k).join(', ') || 'aucune'} ; points forts : ${(p.forts || []).map(k => forts[k] || k).join(', ') || 'aucun'}`).join('\n');
    const liste = (m, map) => [...map].map(([id, t]) => `- ${m} / ${id} : ${t}`).join('\n');
    return `Tu es l'entraîneur d'échecs d'un élève${COACH.eleve ? ' (' + COACH.eleve + ')' : ''}. Voici son carnet : ses parties analysées (les erreurs et points forts ont été repérés par le programme avec le moteur Stockfish), son profil, ses priorités et sa routine actuels. Propose une mise à jour du profil, des priorités et de la routine.

Règles :
- Écris en français, en tutoyant l'élève, avec des phrases simples, bienveillantes et franches.
- Profil : 4 à 7 lignes, chacune [libellé court, texte]. Garde les informations utiles du profil actuel (classement, objectif, format d'entraînement…) et mets à jour le bilan des parties.
- Priorités : 2 à 4, de la plus importante à la moins importante. Pour chacune : « titre » (une consigne courte à appliquer pendant les parties), « pourquoi » (1 à 3 phrases qui s'appuient sur des parties précises, en citant leur date), « liens » (1 à 3 éléments choisis UNIQUEMENT dans le catalogue ci-dessous, sous la forme ["module", "id", "libellé à afficher"]).
- Routine : 3 à 5 étapes courtes pour une séance quotidienne.
- Ne cite que des coups qui figurent déjà dans les résumés ci-dessous, écrits exactement comme eux. N'invente aucun coup ni aucune variante.

Profil actuel :
${COACH.profil.map(([k, v]) => `- ${k} : ${v}`).join('\n') || '(vide)'}

Priorités actuelles :
${COACH.priorites.map(p => `- ${p.titre}`).join('\n') || '(aucune)'}

Routine actuelle :
${COACH.routine.map(r => `- ${r}`).join('\n') || '(aucune)'}

Parties analysées (${COACH.parties.length}) :
${parties}

Erreurs, toutes parties confondues :
${err || '(aucune)'}

Points forts, toutes parties confondues :
${fo || '(aucun)'}

Catalogue des liens possibles (module / id : titre) :
${liste('lecons', cat.lecons)}
${liste('ouvertures', cat.ouvertures)}
${liste('exercices', cat.exercices)}

Réponds uniquement avec un objet JSON de cette forme :
{"profil": [["Classement", "…"], ["Objectif", "…"]], "priorites": [{"titre": "…", "pourquoi": "…", "liens": [["lecons", "t-fourchette", "Leçon : la fourchette"]]}], "routine": ["…", "…"]}`;
  }
  /* Vérifie une proposition : formes, liens existants, coups cités présents dans les parties */
  function verifierBilan(v) {
    if (!v || typeof v !== 'object') throw new Error('la réponse ne contient pas d\'objet');
    const ok = new Set(), cat = catalogue(), cpt = { n: 0 };
    for (const p of COACH.parties) {
      try { const g = parsePGN(p.pgn); let n = g.root; while (n.children.length) { n = n.children[0]; ok.add(sanNu(n.san)); } } catch (e) {}
      (String(p.resume || '').match(IA_COUPS) || []).forEach(x => ok.add(x));
    }
    const txt = (t, max) => iaFiltre(String(t || '').trim(), ok, cpt).slice(0, max || 400);
    let liensEcartes = 0;
    const r = {
      profil: (Array.isArray(v.profil) ? v.profil : []).filter(x => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string')
        .map(([k, t]) => [k.trim().slice(0, 60), txt(t)]).filter(([k, t]) => k && t).slice(0, 8),
      priorites: (Array.isArray(v.priorites) ? v.priorites : []).filter(p => p && typeof p.titre === 'string' && p.titre.trim()).slice(0, 5).map(p => ({
        titre: txt(p.titre, 160), pourquoi: txt(p.pourquoi, 600),
        liens: (Array.isArray(p.liens) ? p.liens : []).filter(l => {
          const bon = Array.isArray(l) && l.length === 3 && cat[l[0]] && cat[l[0]].has(l[1]) && typeof l[2] === 'string';
          if (!bon) liensEcartes++;
          return bon;
        }).slice(0, 4).map(l => [l[0], l[1], l[2].slice(0, 80)])
      })).filter(p => p.titre),
      routine: (Array.isArray(v.routine) ? v.routine : []).filter(x => typeof x === 'string').map(x => txt(x, 200)).filter(Boolean).slice(0, 8)
    };
    if (!r.profil.length && !r.priorites.length && !r.routine.length) throw new Error('aucun élément utilisable (profil, priorités, routine)');
    r.ecartees = cpt.n; r.liensEcartes = liensEcartes;
    return r;
  }
  function montrerProp() {
    const el = $('cBilProp');
    if (!prop) { el.innerHTML = ''; return; }
    const nb = (a, m) => a.length ? '' : `<p class="hint">Pas de ${m} dans la proposition : l'actuel sera gardé.</p>`;
    el.innerHTML = `<div class="prop">
      <h3>Profil</h3>${nb(prop.profil, 'profil')}<dl class="kv">${prop.profil.map(([k, t]) => `<dt>${esc(k)}</dt><dd>${esc(t)}</dd>`).join('')}</dl>
      <h3>Priorités</h3>${nb(prop.priorites, 'priorités')}<ol>${prop.priorites.map(p => `<li><b>${esc(p.titre)}</b>${p.pourquoi ? ' ' + esc(p.pourquoi) : ''}${p.liens.length ? `<span class="liens">${p.liens.map(l => esc(l[2])).join(' · ')}</span>` : ''}</li>`).join('')}</ol>
      <h3>Routine</h3>${nb(prop.routine, 'routine')}<ol>${prop.routine.map(r => `<li>${esc(r)}</li>`).join('')}</ol>
      ${prop.ecartees || prop.liensEcartes ? `<p class="rnote" style="margin-top:8px">${[prop.ecartees && prop.ecartees + ' phrase' + (prop.ecartees > 1 ? 's écartées' : ' écartée') + ' (coup absent de tes parties)', prop.liensEcartes && prop.liensEcartes + ' lien' + (prop.liensEcartes > 1 ? 's écartés' : ' écarté') + ' (introuvable dans le programme)'].filter(Boolean).join(' ; ')}.</p>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn main" id="cBilOk">Mettre à jour le carnet</button><button class="btn" id="cBilNon">Ignorer cette proposition</button></div>
    </div>`;
    $('cBilOk').focus();
  }
  function recevoir(v) {
    try { prop = verifierBilan(v); $('cBilMsg').innerHTML = ''; $('cBilBox').hidden = true; $('cBilPont').setAttribute('aria-expanded', 'false'); }
    catch (e) { prop = null; $('cBilMsg').innerHTML = `<p class="err" role="alert">Proposition inutilisable : ${esc(e.message)}.</p>`; }
    montrerProp();
  }
  $('cBilPont').onclick = () => { const o = $('cBilBox').hidden; $('cBilBox').hidden = !o; $('cBilPont').setAttribute('aria-expanded', String(o)); };
  $('cBilCopier').onclick = () => copy(iaDemande(consigneBilan()), 'Demande', $('cBilOut'));
  $('cBilLire').onclick = () => {
    let v; try { v = iaExtraire($('cBilTxt').value); } catch (e) { $('cBilMsg').innerHTML = `<p class="err" role="alert">Réponse illisible : ${esc(e.message)}.</p>`; return; }
    recevoir(v);
  };
  $('cBilClaude').onclick = async () => {
    if (!sampleC || bilRun) return;
    bilRun = new AbortController(); $('cBilClaude').disabled = true;
    $('cBilMsg').innerHTML = '<p>Claude relit tes parties (souvent 20 à 60 secondes)…</p>';
    try { recevoir(await sampleC.json(consigneBilan(), { modelTier: 'default', signal: bilRun.signal })); }
    catch (e) {
      const code = e && e.code;
      $('cBilMsg').innerHTML = `<p class="err" role="alert">${code === 'rate_limited' ? 'Limite d\'utilisation de Claude atteinte : réessaie plus tard, ou utilise le copier-coller.' : 'Claude n\'a pas pu répondre. Réessaie, ou utilise le copier-coller.'}</p>`;
    } finally { bilRun = null; $('cBilClaude').disabled = !COACH.parties.length; }
  };
  $('cBilProp').addEventListener('click', e => {
    if (e.target.id === 'cBilNon') { prop = null; montrerProp(); }
    if (e.target.id === 'cBilOk' && prop) {
      const p = prop;
      const errs = D.modifier(d => { if (p.profil.length) d.profil = p.profil; if (p.priorites.length) d.priorites = p.priorites; if (p.routine.length) d.routine = p.routine; }, 'Carnet mis à jour');
      if (errs.length) $('cBilMsg').innerHTML = `<p class="err" role="alert">Mise à jour impossible : ${esc(errs[0])}.</p>`;
      else { prop = null; montrerProp(); $('cBilTxt').value = ''; window.scrollTo({ top: 0, behavior: 'smooth' }); }
    }
  });
  IA_SAMPLE.then(x => { if (x) { sampleC = x; $('cBilClaude').hidden = false; } });
  /* Import : fichier ou texte collé, vérifié avant d'être gardé */
  function importer(txt) {
    const e = D.importer(txt);
    if (e.length) {
      $('cImpErr').innerHTML = `<span class="fb ko">Import impossible</span><ul class="dos">${e.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}${e.length > 8 ? `<li>… et ${e.length - 8} autres</li>` : ''}</ul>`;
      return;
    }
    $('cImpErr').innerHTML = ''; $('cImpTxt').value = ''; $('cPaste').hidden = true; $('cImpC').setAttribute('aria-expanded', 'false');
    toast(DOSSIER_SRC === 'importe' ? 'Dossier importé' : 'Dossier importé, mais le dossier publié avec la page est plus récent');
  }
  $('cImpF').onclick = () => $('cFile').click();
  $('cFile').onchange = () => {
    const f = $('cFile').files[0]; if (!f) return;
    f.text().then(importer, () => { $('cImpErr').innerHTML = '<span class="fb ko">Fichier illisible</span>'; });
    $('cFile').value = '';
  };
  $('cImpC').onclick = () => { const o = $('cPaste').hidden; $('cPaste').hidden = !o; $('cImpC').setAttribute('aria-expanded', String(o)); if (o) $('cImpTxt').focus(); };
  $('cImpOk').onclick = () => importer($('cImpTxt').value);
  $('cCopy').onclick = () => { if (D.actuel) copy(JSON.stringify(D.actuel, null, 1), 'Dossier', $('cOut')); };
  $('cDel').onclick = () => D.retirer();
  $('cVoirEx').onclick = () => { D.montrerExemple(); window.scrollTo(0, 0); };
  $('cExNon').onclick = () => { D.quitterExemple(); toast('Exemple retiré'); window.scrollTo(0, 0); };
  $('v-coaching').addEventListener('click', e => {
    const b = e.target.closest('[data-m],[data-g]'); if (!b) return;
    if (b.dataset.g) { const p = COACH.parties.find(x => x.id === b.dataset.g); if (p && A.load(p.pgn, 'Partie annotée chargée dans l\'analyse')) location.hash = 'analyse'; return; }
    const m = b.dataset.m, id = b.dataset.id;
    if (m === 'lecons') L.open(id); if (m === 'ouvertures') O.select(id);
    location.hash = m === 'exercices' ? X.adresse(id) : m;
  });
  return { enter: render };
})();

/* =================================================================== ACCUEIL */
const H = (() => {
  function camp() {
    const o = [], back = 'RNBQKBNR';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
      o.push(`<rect x="${c * 100}" y="${r * 100}" width="100" height="100" fill="${(c + r) % 2 ? 'var(--sqd)' : 'var(--sql)'}"/>`);
      o.push(pieceSVG(r ? back[c] : 'P', c * 100 + 50, r * 100 + 50, 96));
    }
    $('campSvg').innerHTML = o.join('');
  }
  const ICONS = ['analyse', 'jouer', 'ouvertures', 'lecons', 'exercices', 'coaching'];
  function icons() { for (const id of ICONS) $('t-' + id).innerHTML = tileIcon(id); }
  function chips() {
    $('c-ouvertures').textContent = O.mastered + '/' + O.total + ' lignes maîtrisées';
    $('c-lecons').textContent = L.done + '/' + L.total + ' leçons terminées';
    $('tAnalyse').href = A.hasGame ? '#analyse' : '#partie';
    $('c-exercices').textContent = (EXOS.length ? X.doneCount + '/' + EXOS.length + ' positions · ' : '') + 'record ' + X.best;
    $('hEx').hidden = !!DOSSIER_SRC;
    $('c-coaching').textContent = D.exemple ? 'Exemple affiché' : DOSSIER_SRC ? 'Mis à jour le ' + dateFR(COACH.maj) : 'Aucun dossier : à importer';
  }
  function resume() {
    const h = [];
    const a = A.game;
    if (A.estRapide) h.push('<a href="#analyse">Reprendre l\'analyse rapide <small>non enregistrée</small></a>');
    else if (a && a.root.children.length) {
      const W = a.headers.White, Bk = a.headers.Black;
      h.push(`<a href="#analyse">Reprendre l'analyse${W && Bk && W !== '?' ? ` <small>${esc(W)} – ${esc(Bk)}</small>` : ''}</a>`);
    }
    const p = J.inProgress;
    if (p) h.push(`<a href="#jouer">Reprendre la partie <small>coup ${p}</small></a>`);
    if (!A.estRapide) h.push('<button type="button" id="hRap">Analyse rapide <small>échiquier vierge</small></button>');
    $('resume').innerHTML = h.join('');
  }
  $('resume').addEventListener('click', e => { if (e.target.closest('#hRap')) A.rapide(); });
  $('hEx').onclick = () => { D.montrerExemple(); location.hash = 'coaching'; };
  return { camp, icons, enter() { resume(); chips(); SV.accueil(); } };
})();

/* =================================================================== REVUE DE LA PARTIE (dans Analyse)
   Couche 1 : Stockfish passe sur chaque position (js/revue.js) ; moments clés, points forts, courbe.
   Couche 2, sur demande : Claude commente ces moments via la capacité « sample » de l'artifact, avec le
   compte Claude de la personne qui utilise la page. Claude ne reçoit que des faits calculés par Stockfish,
   et toute phrase qui cite un coup absent de ces faits est écartée. */
const R = (() => {
  const KEY = 'echiquier-revue';
  let st = store.get(KEY);        // { cle, depth, camp, evs, notes } : dernière revue
  let run = null, claudeRun = null, err = '', sample = null, focus = null, memo = null, lastCle = null, pont = false;
  const game = () => A.game;
  const valide = () => !!(st && st.evs && st.cle === revueCle(game()));
  /* Bilan de la revue pour la partie affichée (recalculé si la partie ou le camp change) */
  function bilan() {
    if (!valide()) return null;
    if (!memo || memo.g !== game() || memo.camp !== st.camp || memo.cle !== st.cle) memo = { g: game(), camp: st.camp, cle: st.cle, b: revueBilan(revueLigne(game()), st.evs, st.camp) };
    return memo.b;
  }
  /* Camp de l'élève : son pseudo, son prénom du dossier, « Moi »… sinon le côté vers lequel le plateau est tourné */
  function campAuto() {
    const h = game().headers, imp = store.get('echiquier-import');
    const noms = [imp && imp.user, COACH.eleve, 'moi', 'élève', 'eleve', 'vous', 'toi'].filter(Boolean).map(x => String(x).toLowerCase());
    const w = (h.White || '').toLowerCase(), b = (h.Black || '').toLowerCase();
    if (noms.includes(w) && !noms.includes(b)) return 'w';
    if (noms.includes(b) && !noms.includes(w)) return 'b';
    return A.flipped ? 'b' : 'w';
  }
  const tagOf = m => (st.notes && st.notes.tags && st.notes.tags[m.i]) || m.tag;
  const qui = () => st && st.notes && st.notes.source === 'ia' ? 'IA' : 'Claude';   // auteur des commentaires affichés
  const nag = c => ({ '??': 4, '?': 2, '?!': 6 })[c];

  /* Courbe : chances de gain des Blancs, coup par coup. Zone blanche sous la courbe, noire au-dessus :
     le graphique blanchit quand les Blancs dominent. Par-dessus, en HTML : graduations par numéro de coup,
     traits rouges cliquables sur les moments clés, trait bleu sur la position affichée, repère au survol. */
  const pctX = (i, n) => (n > 1 ? i / (n - 1) * 100 : 0);
  function graph(b) {
    const ev = st.evs, n = ev.length, W = 300, H = 88, x = i => pctX(i, n) / 100 * W, y = e => H - (e ? revueWin(e) : 50) / 100 * H;
    const pts = ev.map((e, i) => x(i).toFixed(1) + ',' + y(e).toFixed(1)).join(' ');
    /* graduations : tous les 5 coups (10 au-delà de 40 coups) ; ply du coup N des Blancs = 2N − 1 */
    const nodes = revueLigne(game()), coups = Math.ceil((n - 1) / 2), pas = coups > 40 ? 10 : 5, grad = [];
    for (let c = pas; c <= coups; c += pas) { const i = 2 * c - 1; if (i < n) grad.push([c, i]); }
    const grille = grad.map(([, i]) => `<line x1="${x(i).toFixed(1)}" y1="0" x2="${x(i).toFixed(1)}" y2="${H}" stroke="#888" stroke-width="1" opacity=".45" vector-effect="non-scaling-stroke"/>`).join('');
    const marks = b.moments.map(m => `<button class="rgm" data-act="voir" data-i="${m.i}" style="left:${pctX(m.i, n).toFixed(2)}%" aria-label="Moment clé : ${esc(m.coup)}, ${esc(m.libelle)}" title="${esc(m.coup)} · ${esc(m.libelle)}"></button>`).join('');
    return `<div class="rg" id="rGraph">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <rect width="${W}" height="${H}" fill="#2f2d2b"/>
          <polygon points="0,${H} ${pts} ${W},${H}" fill="#f3f1ee"/>
          ${grille}
          <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#888" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
          <polyline points="${pts}" fill="none" stroke="#8a8580" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="rghov" hidden></div><div class="rgtip" hidden></div>
        ${marks}
        <div class="rgcur" hidden></div><div class="rgdot" hidden></div>
      </div>
      <div class="rgax" aria-hidden="true">${grad.map(([c, i]) => `<span style="left:${pctX(i, n).toFixed(2)}%">${c}</span>`).join('')}</div>`;
  }
  /* Position affichée sur la courbe : le coup courant, ou s'il est dans une variante, le dernier coup commun avec la partie */
  function posCur() {
    const box = $('rGraph'); if (!box || !valide()) return;
    const nodes = revueLigne(game()), n = st.evs.length;
    let c = A.cur, i = -1;
    while (c && (i = nodes.indexOf(c)) < 0) c = c.parent;
    const cur = box.querySelector('.rgcur'), dot = box.querySelector('.rgdot');
    cur.hidden = dot.hidden = i < 0;
    renderMom(i);
    if (i < 0) return;
    const x = pctX(i, n).toFixed(2) + '%', e = st.evs[i];
    cur.style.left = dot.style.left = x;
    dot.style.top = Math.max(6, Math.min(94, 100 - (e ? revueWin(e) : 50))).toFixed(1) + '%';   // reste visible au bord
  }
  /* Coup sous le pointeur (indice dans la ligne principale) */
  function plyAt(box, clientX) {
    const r = box.getBoundingClientRect(), n = st.evs.length;
    return Math.max(0, Math.min(n - 1, Math.round((clientX - r.left) / r.width * (n - 1))));
  }
  function survol(box, clientX) {
    const i = plyAt(box, clientX), n = st.evs.length, nodes = revueLigne(game()), e = st.evs[i];
    const hov = box.querySelector('.rghov'), tip = box.querySelector('.rgtip'), x = pctX(i, n);
    hov.hidden = tip.hidden = false;
    hov.style.left = x.toFixed(2) + '%';
    tip.style.left = Math.max(12, Math.min(88, x)).toFixed(2) + '%';
    tip.textContent = (i ? revueCoup(nodes[i]) : 'Départ') + (e ? ' · ' + (e.fin ? (e.fin === '1/2-1/2' ? '½-½' : e.fin) : barText(e)) : '');
  }
  /* Deux cartes : en haut (sous l'échiquier) lancement, courbe et moment affiché ; en bas de la colonne droite, le détail */
  function render() {
    const top = $('rTopBody'), box = $('rBody'); if (!top || !box) return;
    const g = game(); if (!g) return;
    lastCle = revueCle(g);
    const n = revueLigne(g).length - 1;
    const errHTML = err ? `<p class="err" role="alert">${esc(err)}</p>` : '';
    $('rCard').hidden = true;
    if (run) {
      const pct = run.n ? Math.round(run.k / run.n * 100) : 0;
      $('rInfo').textContent = '';
      top.innerHTML = `<p>Stockfish analyse la partie : position ${run.k + 1} sur ${run.n}.</p>
        <div class="rprog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        <div class="row" style="margin-top:10px"><button class="btn" data-act="stop">Arrêter</button></div>`;
      return;
    }
    const b = bilan();
    const camp = st && valide() ? st.camp : campAuto();
    const campSel = `<label class="f" for="rCamp">Tes coups<select id="rCamp"><option value="w"${camp === 'w' ? ' selected' : ''}>Blancs</option><option value="b"${camp === 'b' ? ' selected' : ''}>Noirs</option></select></label>`;
    if (!b) {
      $('rInfo').textContent = '';
      top.innerHTML = (n < 2 ? `<p class="hint">Joue ou charge une partie pour en faire la revue.</p>` :
        `<p class="hint">Stockfish passe sur chaque coup et repère tes moments clés : gaffes, mats ratés ou laissés, gaffes adverses non punies. Quelques secondes à une minute selon l'appareil.</p>
        ${st && st.evs ? '<p class="rnote">La partie affichée a changé depuis la dernière revue.</p>' : ''}
        <div class="rform">${campSel}
          <label class="f" for="rDepth">Calcul<select id="rDepth">${[[12, 'Rapide'], [14, 'Normal'], [18, 'Approfondi (lent)']].map(([d, l]) => `<option value="${d}"${(st ? st.depth : 14) === d ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <div class="row"><button class="btn main" data-act="go">Lancer la revue</button></div>`) + errHTML;
      return;
    }
    const c = b.compte, nt = st.notes, pl = (k, m) => k + ' ' + m + (k > 1 ? 's' : '');
    $('rInfo').textContent = `précision ${b.precision} % · ${pl(c['??'], 'gaffe')} · ${pl(c['?'], 'erreur')}`;
    top.innerHTML = `${graph(b)}<div class="rmom" id="rMom" aria-live="polite"></div>`;
    $('rCard').hidden = false;
    const stats = [[b.precision + ' %', 'précision de tes coups (adversaire : ' + b.precisionAdv + ' %)'], [c['??'], 'gaffe' + (c['??'] > 1 ? 's' : '')], [c['?'], 'erreur' + (c['?'] > 1 ? 's' : '')], [c['?!'], 'imprécision' + (c['?!'] > 1 ? 's' : '')]];
    const mom = b.moments.map(m => `<li><button data-act="voir" data-i="${m.i}" aria-current="${!!(focus && focus.i === m.i)}">
        <b><span class="ng ${NAGCLS[nag(m.cls)]}">${m.cls}</span> ${esc(m.coup)} · ${esc(m.libelle)}</b>${tagOf(m) && COACH.tags[tagOf(m)] ? `<small>${esc(COACH.tags[tagOf(m)])}</small>` : ''}
        <span class="rtxt">${esc(m.texte)}</span>${nt && nt.moments && nt.moments[m.i] ? `<span class="rcl"><b>${qui()} :</b> ${esc(nt.moments[m.i])}</span>` : ''}</button></li>`).join('');
    const forts = b.forts.map(f => `<li><button data-act="voir" data-i="${f.i}" data-fort="1"><b><span class="ng good">!</span> ${esc(f.coup)}</b><span class="rtxt">${esc(f.texte)}</span>${nt && nt.forts && nt.forts[f.i] ? `<span class="rcl"><b>${qui()} :</b> ${esc(nt.forts[f.i])}</span>` : ''}</button></li>`).join('');
    const pontBtn = `<button class="btn" data-act="pont" aria-expanded="${pont}">${sample ? 'Avec une autre IA' : nt ? 'Refaire les commentaires' : 'Faire commenter par une IA'}</button>`;
    const cl = claudeRun ? `<p>Claude rédige ses commentaires (souvent 20 à 60 secondes)…</p><div class="row"><button class="btn" data-act="cstop">Arrêter</button></div>`
      : `<div class="row">${sample ? `<button class="btn" data-act="claude">${nt ? 'Refaire les commentaires de Claude' : 'Faire commenter par Claude'}</button>` : ''}${pontBtn}</div>
        <p class="hint">${sample ? 'Claude explique ces moments avec le vocabulaire du carnet, à partir des coups calculés par Stockfish. Ça utilise ton compte Claude ; la première fois, claude.ai te demande l\'autorisation. « Avec une autre IA » : par copier-coller, avec ChatGPT, Gemini…'
          : 'Une IA de ton choix (Claude, ChatGPT, Gemini…) explique ces moments à partir des coups calculés par Stockfish, par copier-coller. La page n\'envoie rien elle-même.'}</p>
        ${pont ? `<div class="pont">
          <ol>
            <li><b>Copie la demande</b>, puis colle-la dans une conversation avec l'IA de ton choix.<div class="row"><button class="btn main" data-act="pcopier">Copier la demande</button></div></li>
            <li><b>Copie toute la réponse de l'IA</b> et colle-la ci-dessous, telle quelle.<textarea id="rPontTxt" aria-label="Réponse de l'IA" placeholder="Colle ici la réponse de l'IA…"></textarea></li>
            <li><div class="row"><button class="btn main" data-act="plire">Lire la réponse</button><button class="btn" data-act="pont">Fermer</button></div></li>
          </ol>
          <p class="hint">Les commentaires sont vérifiés : une phrase qui cite un coup que Stockfish n'a pas calculé est écartée.</p>
          <textarea id="rPontOut" readonly aria-label="Demande à copier" style="display:none"></textarea>
        </div>` : ''}`;
    const pontVal = $('rPontTxt') ? $('rPontTxt').value : '';
    box.innerHTML = `<div class="rform">${campSel}</div><div class="stats">${stats.map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
      ${nt && (nt.bilan || nt.conseil) ? `<div class="rbilan">${nt.bilan ? `<p><b>Bilan ${qui() === 'Claude' ? 'de Claude' : 'de l\'IA'} :</b> ${esc(nt.bilan)}</p>` : ''}${nt.conseil ? `<p><b>À travailler :</b> ${esc(nt.conseil)}</p>` : ''}${nt.ecartees ? `<p class="rnote">${nt.ecartees} phrase${nt.ecartees > 1 ? 's' : ''} écartée${nt.ecartees > 1 ? 's' : ''} : coup non vérifié par Stockfish.</p>` : ''}</div>` : ''}
      ${cl}${errHTML}
      <h3>Moments clés</h3>${mom ? `<ol class="olist">${mom}</ol>` : '<p class="hint">Aucune gaffe ni erreur de ta part selon Stockfish. Bravo.</p>'}
      ${forts ? `<h3>Points forts</h3><ol class="olist">${forts}</ol>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn main" data-act="carnet">Ajouter au carnet</button><button class="btn" data-act="ajouter">Ajouter à la partie</button><button class="btn" data-act="copier">Copier pour le coach</button><button class="btn" data-act="refaire">Refaire la revue</button></div>
      <p class="hint">Courbe : zone blanche = chances de gain des Blancs ; trait bleu = position affichée ; traits rouges = tes moments clés. « Ajouter au carnet » range la partie dans ton carnet de coaching, avec ses erreurs, ses points forts et des exercices tirés de tes moments clés. « Ajouter à la partie » écrit les symboles, les commentaires et les meilleures suites dans la feuille de notation. « Copier pour le coach » copie la partie annotée sans toucher à la tienne.</p>
      <textarea id="rOut" readonly aria-label="Partie annotée à copier" style="display:none"></textarea>`;
    if ($('rPontTxt')) $('rPontTxt').value = pontVal;
    posCur();
  }
  /* Encadré sous la courbe : le moment clé ou le point fort de la position affichée, et les boutons pour passer au précédent ou au suivant */
  function renderMom(i) {
    const el = $('rMom'), b = bilan(); if (!el || !b) return;
    const nt = st.notes || {};
    const m = b.moments.find(x => x.i - 1 === i) || b.moments.find(x => x.i === i), f = !m && b.forts.find(x => x.i === i);
    const prev = b.moments.filter(x => x.i - 1 < i && x !== m).pop(), next = b.moments.find(x => x.i - 1 > i && x !== m);
    let h;
    if (m) h = `<p><b><span class="ng ${NAGCLS[nag(m.cls)]}">${m.cls}</span> ${esc(m.coup)} · ${esc(m.libelle)}</b>${m.i - 1 === i ? ' <small>(position avant le coup : flèche verte = meilleur, rouge = joué)</small>' : ''}</p>
      <p>${esc(m.texte)}</p>${nt.moments && nt.moments[m.i] ? `<span class="rcl"><b>${qui()} :</b> ${esc(nt.moments[m.i])}</span>` : ''}`;
    else if (f) h = `<p><b><span class="ng good">!</span> ${esc(f.coup)} · point fort</b></p><p>${esc(f.texte)}</p>${nt.forts && nt.forts[f.i] ? `<span class="rcl"><b>${qui()} :</b> ${esc(nt.forts[f.i])}</span>` : ''}`;
    else h = `<p class="vide">Pas de moment clé à cette position.</p>`;
    el.classList.toggle('vide', !m && !f);
    el.innerHTML = h + `<div class="row">${prev ? `<button class="btn" data-act="voir" data-i="${prev.i}" data-reste="1">◀ ${esc(prev.coup)}</button>` : ''}${next ? `<button class="btn" data-act="voir" data-i="${next.i}" data-reste="1">${esc(next.coup)} ▶</button>` : ''}</div>`;
  }
  async function lancer() {
    const g = game(), nodes = revueLigne(g);
    if (nodes.length < 3) return;
    err = ''; focus = null;
    const depth = +$('rDepth').value, camp = $('rCamp').value;
    const opt = { depth, onProgress: (k, n) => { run.k = k; run.n = n; render(); } };
    run = { k: 0, n: nodes.length, opt };
    A.pause(true); render();
    try {
      const evs = await revueEvaluer(nodes, opt);
      st = { cle: revueCle(g), depth, camp, evs, notes: null };
      store.set(KEY, st); memo = null;
      /* les évaluations s'affichent aussi dans la feuille de notation */
      nodes.forEach((n, i) => { const e = evs[i]; if (i && e && !e.fin && (!n.ev || (n.ev.d || 0) < (e.d || 0))) n.ev = Object.assign(e.mate != null ? { mate: e.mate } : { cp: e.cp }, { d: e.d || 0 }); });
    } catch (e) {
      if (e && e.code === 'moteur') err = 'Le moteur n\'a pas pu se charger dans ce navigateur.';
    } finally { run = null; A.pause(false); render(); A.changed(); }
  }

  /* ---- Couche Claude ---- */
  const LIGNE = n => revueSuite(revueLigne(game()).slice(1), 400);
  function consigne(b) {
    const g = game(), h = g.headers, cote = b.camp === 'w' ? 'Blancs' : 'Noirs', elo = b.camp === 'w' ? h.WhiteElo : h.BlackElo;
    const tags = Object.entries(COACH.tags).map(([k, v]) => `- ${k} : ${v}`).join('\n');
    const profil = (D.exemple ? [] : COACH.profil).map(([k, v]) => `- ${k} : ${v}`).join('\n');
    const mom = b.moments.map((m, k) => [
      `Moment ${k + 1} (id ${m.i}) : ${m.coup}, classé « ${m.libelle} » par Stockfish.`,
      `Position avant le coup (FEN) : ${toFEN(m.node.parent.s)}`,
      m.occasion ? `L'adversaire venait de jouer ${m.prev}, une gaffe.` : '',
      m.meilleure.length ? `Meilleur coup selon Stockfish : ${revueCoup(m.meilleure[0])} ; suite calculée : ${revueSuite(m.meilleure)}` : '',
      m.punition.length ? `Meilleure réponse de l'adversaire après ${m.coup} : ${revueSuite(m.punition)}${m.gain >= 2 ? ` (il gagne environ ${m.gain} points de matériel)` : ''}` : '',
      m.matRate != null ? `Avant ce coup, l'élève avait un mat en ${m.matRate}.` : '',
      m.matConcede != null ? `Après ce coup, l'adversaire a un mat en ${m.matConcede}.` : '',
      `Chances de gain de l'élève : ${m.avant} % avant le coup, ${m.apres} % après.`,
      `Étiquette proposée par le programme : ${m.tag || 'aucune'}.`
    ].filter(Boolean).join('\n')).join('\n\n');
    const forts = b.forts.map((f, k) => `Point fort ${k + 1} (id ${f.i}) : ${f.texte}`).join('\n');
    return `Tu es l'entraîneur d'échecs d'un élève qui progresse${elo && elo !== '?' ? ` (classement ${elo})` : ''}. Il avait les ${cote} dans cette partie. Stockfish l'a déjà analysée : voici les moments clés et les points forts qu'il a repérés, avec les coups qu'il a calculés.

Règles :
- Écris en français, en tutoyant l'élève, avec des phrases simples et bienveillantes, mais franches.
- Pour chaque moment : 2 ou 3 phrases. Dis ce qui s'est passé, puis la question que l'élève aurait dû se poser (par exemple « que menace le dernier coup adverse ? », « ma pièce est-elle défendue ? », « ai-je un échec, une prise ou une menace forte ? »).
- Ne cite que des coups présents dans les données ci-dessous, écrits exactement comme eux, en notation anglaise (N cavalier, B fou, R tour, Q dame, K roi). N'invente aucun coup ni aucune variante et ne calcule rien toi-même. Si les données ne suffisent pas, reste général.
- Étiquette : pour chaque moment, la clé de la liste ci-dessous qui décrit le mieux l'erreur, ou null. Tu peux garder celle proposée par le programme.
- Pour chaque point fort : une phrase d'encouragement précise.
- Bilan : 2 ou 3 phrases sur la partie. Conseil : une seule chose concrète à travailler.

Étiquettes possibles :
${tags}
${profil ? `\nProfil de l'élève :\n${profil}\n` : ''}
Partie : ${h.White || '?'} – ${h.Black || '?'}, résultat ${h.Result || '*'}${h.Date && !/\?/.test(h.Date) ? ', ' + h.Date : ''}.
Coups : ${LIGNE()}
Précision de l'élève selon Stockfish : ${b.precision} % ; gaffes ${b.compte['??']}, erreurs ${b.compte['?']}, imprécisions ${b.compte['?!']}.

${mom || 'Aucun moment clé : pas de gaffe ni d\'erreur.'}

${forts || 'Aucun point fort repéré par le programme.'}

Réponds uniquement avec un objet JSON de cette forme :
{"bilan": "…", "conseil": "…", "moments": [{"id": 17, "commentaire": "…", "etiquette": "en-prise"}], "forts": [{"id": 11, "commentaire": "…"}]}`;
  }
  /* Garde les phrases dont chaque coup cité figure dans la partie ou dans les suites calculées par Stockfish */
  function verifier(v, b) {
    const ok = new Set(), add = san => ok.add(sanNu(san));
    revueLigne(game()).slice(1).forEach(n => add(n.san));
    b.moments.forEach(m => { m.meilleure.forEach(x => add(x.san)); m.punition.forEach(x => add(x.san)); });
    const cpt = { n: 0 }, propre = t => iaFiltre(t, ok, cpt);
    const ids = new Set(b.moments.map(m => m.i)), fids = new Set(b.forts.map(f => f.i));
    const notes = { bilan: propre(v && v.bilan), conseil: propre(v && v.conseil), moments: {}, forts: {}, tags: {} };
    for (const m of (v && Array.isArray(v.moments) ? v.moments : [])) {
      const i = +(m && m.id); if (!ids.has(i)) continue;
      const t = propre(m.commentaire); if (t) notes.moments[i] = t;
      if (m.etiquette && COACH.tags[m.etiquette]) notes.tags[i] = m.etiquette;
    }
    for (const f of (v && Array.isArray(v.forts) ? v.forts : [])) {
      const i = +(f && f.id); if (!fids.has(i)) continue;
      const t = propre(f.commentaire); if (t) notes.forts[i] = t;
    }
    notes.ecartees = cpt.n;
    return notes;
  }
  async function commenter() {
    const b = bilan(); if (!b || !sample || claudeRun) return;
    err = ''; claudeRun = new AbortController(); render();
    try {
      const v = await sample.json(consigne(b), { modelTier: 'default', signal: claudeRun.signal });
      const notes = Object.assign(verifier(v, b), { source: 'claude' });
      if (!notes.bilan && !Object.keys(notes.moments).length && !Object.keys(notes.forts).length) err = 'La réponse de Claude n\'a pas pu être utilisée. Réessaie.';
      else { st.notes = notes; store.set(KEY, st); }
    } catch (e) {
      const code = e && e.code;
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { sample = null; err = 'Claude n\'est pas disponible ici, ou l\'autorisation a été refusée.'; }
      else if (code === 'rate_limited') err = 'Limite d\'utilisation de Claude atteinte : réessaie plus tard.';
      else if (code === 'session_expired') err = 'Ta session claude.ai a expiré : reconnecte-toi, puis réessaie.';
      else if (code !== 'cancelled') err = 'La réponse de Claude n\'a pas pu être utilisée. Réessaie.';
    } finally { claudeRun = null; render(); }
  }

  /* Pont copier-coller : la réponse collée passe par la même vérification qu'une réponse de Claude */
  function lirePont() {
    const b = bilan(); if (!b) return;
    err = '';
    let v;
    try { v = iaExtraire($('rPontTxt').value); }
    catch (e) { err = 'Réponse illisible : ' + e.message + '.'; render(); return; }
    const notes = verifier(v, b), nm = Object.keys(notes.moments).length, nf = Object.keys(notes.forts).length;
    if (!notes.bilan && !nm && !nf) { err = 'Aucun commentaire utilisable : vérifie que c\'est bien la réponse à la demande copiée pour cette partie.'; render(); return; }
    notes.source = 'ia'; st.notes = notes; store.set(KEY, st); pont = false; render();
    toast('Commentaires repris : ' + [nm && nm + ' moment' + (nm > 1 ? 's' : ''), nf && nf + ' point' + (nf > 1 ? 's' : '') + ' fort' + (nf > 1 ? 's' : ''), notes.bilan && 'bilan'].filter(Boolean).join(', '));
  }

  /* Fiche pour le carnet : tout est calculé par le programme (Stockfish) ; les commentaires de l'IA,
     s'il y en a, ne font que s'ajouter aux textes. */
  function fiche(b) {
    const g = game(), h = g.headers, v = x => x && x !== '?' ? String(x) : '';
    const dm = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(h.Date || ''), jour = isoJour();
    const date = dm ? `${dm[3]}/${dm[2]}/${dm[1]}` : jour.split('-').reverse().join('/');
    let x = 0; for (const ch of revueCle(g)) x = (x * 31 + ch.charCodeAt(0)) | 0;
    const id = 'p' + (dm ? dm[1] + dm[2] + dm[3] : jour.replace(/-/g, '')) + '-' + (x >>> 0).toString(36).slice(0, 5);
    const cote = b.camp === 'w' ? 'Blancs' : 'Noirs';
    const nom = c => { const n = v(c === 'w' ? h.White : h.Black), e = v(c === 'w' ? h.WhiteElo : h.BlackElo); return (n || (c === 'w' ? 'Blancs' : 'Noirs')) + (e ? ` (${e})` : ''); };
    const tc = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || '');
    const cadence = tc ? Math.round(tc[1] / 60) + ' min' + (tc[2] && +tc[2] ? ' + ' + tc[2] + ' s' : '') : 'sans pendule';
    const r = h.Result || '*', gagne = b.camp === 'w' ? '1-0' : '0-1';
    const resultat = r === '1/2-1/2' ? 'Nulle (½-½)' : r === gagne ? `Victoire (${r})` : r === '*' ? 'Partie non terminée' : `Défaite (${r})`;
    const nt = st.notes, c = b.compte, pl = (k, m) => k + ' ' + m + (k > 1 ? 's' : '');
    const resume = nt && nt.bilan ? nt.bilan + (nt.conseil ? ' À travailler : ' + nt.conseil : '')
      : `Revue Stockfish : précision ${b.precision} %, ${pl(c['??'], 'gaffe')}, ${pl(c['?'], 'erreur')}.` + (b.moments.length ? ' Moments clés : ' + b.moments.map(m => m.coup).join(', ') + '.' : '');
    const copie = parsePGN(toPGN(g)), bc = revueBilan(revueLigne(copie), st.evs, st.camp);
    bc.moments.forEach(m => { const o = b.moments.find(y => y.i === m.i); if (o) m.tag = tagOf(o); });
    annote(copie, bc);
    const partie = { id, date, blancs: nom('w'), noirs: nom('b'), cadence, couleur: cote, resultat, ouverture: v(h.Opening) || (v(h.ECO) ? 'ECO ' + h.ECO : 'non renseignée'), resume,
      erreurs: b.moments.map(tagOf).filter(Boolean), forts: [...new Set(b.forts.map(f => f.tag))], pgn: toPGN(copie) };
    const exos = [];
    for (const m of b.moments) {
      const best = m.meilleure[0]; if (!best || sameMove(best.m, m.node.m)) continue;
      const note = nt && nt.moments && nt.moments[m.i], intro = `Partie du ${date}, tu as les ${cote}. `;
      const ex = { id: id + '-' + m.i, partie: id, fen: toFEN(m.node.parent.s) };
      if (m.matRate != null && m.matRate >= 1 && m.matRate <= 4) Object.assign(ex, { titre: 'Le mat en ' + m.matRate + ' raté', t: 'mate', n: m.matRate, text: intro + `Tu as un mat en ${m.matRate}. Cherche d'abord les échecs.` });
      else if (m.occasion) Object.assign(ex, { titre: 'Punis la gaffe ' + m.prev, t: 'line', sol: [[best.san]], text: intro + `Ton adversaire vient de jouer ${m.prev}, une gaffe. Trouve le coup qui en profite.` });
      else Object.assign(ex, { titre: 'Mieux que ' + m.coup, t: 'line', sol: [[best.san]], text: intro + `Dans la partie, tu as joué ${m.coup} (${m.cls === '??' ? 'gaffe' : 'erreur'} selon Stockfish). Trouve le meilleur coup.` });
      ex.after = `Selon Stockfish, le meilleur était ${revueCoup(best)} : ${revueSuite(m.meilleure, 3)}.` + (note ? ' ' + note : '');
      exos.push(ex);
    }
    return { partie, exos, eleve: v(b.camp === 'w' ? h.White : h.Black) };
  }

  /* ---- actions ---- */
  /* depuis la liste, sur téléphone, on remonte à l'échiquier ; depuis la courbe, on reste sur place pour enchaîner les clics */
  function voir(i, remonter) {
    const nodes = revueLigne(game()), b = bilan(); if (!b) return;
    const m = b.moments.find(x => x.i === i);
    focus = m ? { i, avant: nodes[i - 1], joue: nodes[i].m, meilleur: m.meilleure[0] && m.meilleure[0].m } : null;
    A.goNode(m ? nodes[i - 1] : nodes[i]);
    render();
    if (remonter && window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function annote(g, b) {
    const nt = st.notes, b2 = Object.assign({}, b, { moments: b.moments.map(m => Object.assign({}, m, { tag: tagOf(m) })) });
    revueAnnoter(g, st.evs, b2, nt && { bilan: [nt.bilan, nt.conseil && 'À travailler : ' + nt.conseil].filter(Boolean).join(' '), moments: nt.moments, forts: nt.forts });
  }
  const clic = e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act;
    if (act === 'go') lancer();
    else if (act === 'stop') { if (run && run.opt.annuler) run.opt.annuler(); }
    else if (act === 'refaire') { st = null; memo = null; store.set(KEY, null); render(); }
    else if (act === 'claude') commenter();
    else if (act === 'pont') { pont = !pont; err = ''; render(); if (pont && $('rPontTxt')) $('rPontTxt').scrollIntoView({ block: 'nearest' }); }
    else if (act === 'pcopier') { const b = bilan(); if (b) copy(iaDemande(consigne(b)), 'Demande', $('rPontOut')); }
    else if (act === 'plire') lirePont();
    else if (act === 'carnet') {
      const b = bilan(); if (!b) return;
      const e = D.ajouterPartie(fiche(b));
      if (e.length) { err = 'Impossible d\'ajouter la partie au carnet : ' + e[0]; render(); }
    }
    else if (act === 'cstop') { if (claudeRun) claudeRun.abort(); }
    else if (act === 'voir') voir(+t.dataset.i, !!t.closest('#rBody'));   // depuis le détail (bas de page), on remonte
    else if (act === 'ajouter') {
      const b = bilan(); if (!b) return;
      const back = A.snap(); annote(game(), b); A.changed();
      toast('Revue ajoutée à la partie', () => A.restoreSnap(back));
    } else if (act === 'copier') {
      const b = bilan(); if (!b) return;
      const copie = parsePGN(toPGN(game())), bc = revueBilan(revueLigne(copie), st.evs, st.camp);
      bc.moments.forEach(m => { const o = b.moments.find(x => x.i === m.i); if (o) m.tag = tagOf(o); });
      annote(copie, bc);
      copy(toPGN(copie), 'Partie annotée', $('rOut'));
    }
  };
  /* les deux cartes (courbe en haut, détail en bas) partagent les mêmes gestionnaires */
  for (const el of [$('rTopBody'), $('rBody')]) {
  el.addEventListener('click', clic);
  el.addEventListener('change', e => {
    if (e.target.id === 'rCamp' && valide()) { st.camp = e.target.value; st.notes = null; store.set(KEY, st); memo = null; focus = null; render(); A.render(); }
  });
  el.addEventListener('click', e => {
    const box = e.target.closest('#rGraph'); if (!box || !valide() || e.target.closest('[data-act]')) return;
    focus = null; A.goNode(revueLigne(game())[plyAt(box, e.clientX)]);
  });
  el.addEventListener('pointermove', e => {
    const box = e.target.closest('#rGraph');
    if (box && valide() && e.pointerType !== 'touch') survol(box, e.clientX);
  });
  el.addEventListener('pointerout', e => {
    const box = e.target.closest('#rGraph');
    if (box && !box.contains(e.relatedTarget)) box.querySelectorAll('.rghov,.rgtip').forEach(x => { x.hidden = true; });
  });
  }
  /* La capacité « sample » n'existe que dans l'artifact claude.ai ; ailleurs, seul le pont copier-coller est proposé */
  IA_SAMPLE.then(x => { if (x) { sample = x; render(); } });
  return {
    render,
    /* appelé à chaque affichage de l'analyse : ne refait la carte que si la partie a changé */
    sync() { const g = game(); if (g && revueCle(g) !== lastCle) { focus = null; render(); } else posCur(); },
    annuler() { if (run && run.opt.annuler) run.opt.annuler(); if (claudeRun) claudeRun.abort(); },
    /* flèches du moment choisi : vert = meilleur coup, rouge = coup joué */
    fleches(node) {
      if (!focus || node !== focus.avant) return [];
      const out = [{ t: 'a', f: focus.joue.from, to: focus.joue.to, c: 'r' }];
      if (focus.meilleur) out.unshift({ t: 'a', f: focus.meilleur.from, to: focus.meilleur.to, c: 'g' });
      return out;
    }
  };
})();

/* =================================================================== MES PARTIES EN LIGNE
   Chess.com (API publique : PGN du mois) et Lichess (export des parties d'un joueur).
   Dans l'artifact claude.ai, la page ne peut appeler aucun autre site : on propose alors le lien
   qui télécharge le PGN, puis l'ouverture du fichier. Hébergée ailleurs (serveur local, GitHub Pages),
   la page appelle ces sites directement. */
const G = (() => {
  const KEY = 'echiquier-import', PAGE = 30;
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const SITES = { chesscom: 'Chess.com', lichess: 'Lichess' };
  let list = [], shown = PAGE, curIdx = -1;
  const pad = n => String(n).padStart(2, '0');
  const user = () => $('oUser').value.trim();
  const site = () => $('oSite').value;

  /* Adresses qui donnent le PGN (à ouvrir dans le navigateur, ou à appeler directement) */
  function links(st, u) {
    const e = encodeURIComponent(u);
    if (st === 'lichess') return [{ url: 'https://lichess.org/api/games/user/' + e + '?max=30&opening=true&clocks=false&evals=false', label: 'Tes 30 dernières parties' }];
    const d = new Date(), prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    return [d, prev].map(x => ({ url: 'https://api.chess.com/pub/player/' + e.toLowerCase() + '/games/' + x.getFullYear() + '/' + pad(x.getMonth() + 1) + '/pgn', label: 'Tes parties de ' + MOIS[x.getMonth()] + ' ' + x.getFullYear() }));
  }
  /* Appel direct ; lève {code:'bloque'|'introuvable'|'http'} */
  async function direct(st, u) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    const get = async (url, opt) => {
      let r;
      try { r = await fetch(url, Object.assign({ signal: ctl.signal }, opt)); } catch (e) { throw { code: 'bloque' }; }
      if (r.status === 404) throw { code: 'introuvable' };
      if (!r.ok) throw { code: 'http', status: r.status };
      return r;
    };
    try {
      if (st === 'lichess') return await (await get(links(st, u)[0].url, { headers: { Accept: 'application/x-chess-pgn' } })).text();
      const arch = ((await (await get('https://api.chess.com/pub/player/' + encodeURIComponent(u.toLowerCase()) + '/games/archives')).json()).archives || []).slice(-2).reverse();
      let txt = '';
      for (const a of arch) { txt += '\n\n' + await (await get(a + '/pgn')).text(); if (splitPGN(txt).length >= 10) break; }
      return txt;
    } finally { clearTimeout(t); }
  }
  /* Message quand l'appel direct est impossible : lien de téléchargement, puis ouverture du fichier */
  function manual(st, u) {
    const L = links(st, u);
    $('oMsg').innerHTML = `<p>Ici, la page n'a pas le droit d'appeler ${esc(SITES[st])} directement. Ça se fait en deux étapes :</p>
      <ol><li>Télécharge le fichier PGN :<div class="row">${L.map(l => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div></li>
      <li>Ouvre le fichier téléchargé :<div class="row"><label class="btn main" for="oFile" style="display:inline-flex;align-items:center">Ouvrir le fichier .pgn<input type="file" id="oFile" accept=".pgn,.txt,text/plain,application/x-chess-pgn" style="position:absolute;opacity:0;width:1px;height:1px"></label></div></li></ol>
      <p class="hint">Si le lien affiche le texte au lieu de télécharger un fichier, copie tout et colle-le dans « Importer ».</p>`;
    $('oFile').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { const g = splitPGN(t); if (g.length) show(g, 'fichier'); else $('oMsg').innerHTML = '<p class="err">Ce fichier ne contient aucune partie.</p>'; });
    });
  }
  async function go() {
    const st = site(), u = user();
    if (!u) { $('oMsg').innerHTML = '<p class="err">Indique ton pseudo.</p>'; $('oUser').focus(); return; }
    store.set(KEY, { site: st, user: u });
    $('oMsg').innerHTML = '<p>Recherche de tes parties sur ' + esc(SITES[st]) + '…</p>';
    $('oGo').disabled = true;
    try {
      const g = splitPGN(await direct(st, u));
      if (g.length) show(g, st);
      else $('oMsg').innerHTML = '<p>Aucune partie trouvée sur cette période.</p>';
    } catch (e) {
      if (e.code === 'introuvable') $('oMsg').innerHTML = `<p class="err">Pseudo « ${esc(u)} » introuvable sur ${esc(SITES[st])}.</p>`;
      else manual(st, u);
    } finally { $('oGo').disabled = false; }
  }

  /* Libellés d'une partie à partir de ses en-têtes */
  function cadence(tc) {
    if (!tc || tc === '-' || tc === '?') return '';
    let m = /^1\/(\d+)$/.exec(tc);
    if (m) { const j = Math.round(+m[1] / 86400); return j + (j > 1 ? ' jours' : ' jour') + ' par coup'; }
    m = /^(\d+)(?:\+(\d+))?$/.exec(tc);
    if (!m) return tc;
    const b = +m[1], base = b >= 60 ? Math.round(b / 60) + ' min' : b + ' s';
    return base + (m[2] && +m[2] ? ' + ' + m[2] + ' s' : '');
  }
  function fin(h) {
    const t = (h.Termination || '').toLowerCase();
    return /checkmate/.test(t) ? 'par mat' : /resign/.test(t) ? 'par abandon' : /time|temps/.test(t) ? 'au temps' : /stalemate/.test(t) ? 'par pat'
      : /repetition/.test(t) ? 'par répétition' : /agreement/.test(t) ? 'd\'un commun accord' : /insufficient/.test(t) ? 'matériel insuffisant' : /abandon/.test(t) ? 'partie abandonnée' : '';
  }
  function ouverture(h) {
    if (h.Opening && h.Opening !== '?') return h.Opening;
    const m = /\/openings\/([^/?#]+)/.exec(h.ECOUrl || '');
    return m ? decodeURIComponent(m[1]).replace(/-/g, ' ').replace(/\s+\d+\..*$/, '') : (h.ECO && h.ECO !== '?' ? h.ECO : '');
  }
  function info(pgn) {
    const h = pgnHeaders(pgn), me = user().toLowerCase();
    const col = me && (h.White || '').toLowerCase() === me ? 'w' : me && (h.Black || '').toLowerCase() === me ? 'b' : null;
    const elo = x => x && x !== '?' ? ' (' + x + ')' : '';
    const date = (h.UTCDate || h.Date || '').replace(/^(\d{4})\.(\d{2})\.(\d{2})$/, '$3/$2/$1').replace(/\?+/g, '');
    const time = h.EndTime || h.UTCTime || h.StartTime || '';
    const key = (h.UTCDate || h.Date || '') + ' ' + time;
    const variante = h.Variant && !/^(standard|chess)$/i.test(h.Variant) ? h.Variant : '';
    let titre, cls = '';
    if (col) {
      const opp = col === 'w' ? h.Black + elo(h.BlackElo) : h.White + elo(h.WhiteElo);
      const r = h.Result, gagne = r === (col === 'w' ? '1-0' : '0-1'), nul = r === '1/2-1/2';
      const verdict = nul ? 'Nulle' : r === '1-0' || r === '0-1' ? (gagne ? 'Victoire' : 'Défaite') : 'En cours';
      cls = gagne ? 'gagne' : nul || verdict === 'En cours' ? '' : 'perdu';
      titre = `<b class="${cls}">${verdict}</b> contre ${esc(opp)}`;
    } else titre = `<b>${esc((h.White || '?') + elo(h.WhiteElo))} – ${esc((h.Black || '?') + elo(h.BlackElo))}</b> ${esc(h.Result || '')}`;
    const sub = [date, col ? (col === 'w' ? 'Blancs' : 'Noirs') : '', cadence(h.TimeControl), ouverture(h), fin(h), variante ? 'variante ' + variante + ' (non prise en charge)' : '']
      .filter(Boolean).map(esc).join(' · ');
    return { pgn, h, col, key, variante, html: titre + '<small>' + sub + '</small>', label: date ? 'Partie du ' + date + ' chargée' : 'Partie chargée' };
  }
  function render() {
    $('oList').innerHTML = list.slice(0, shown).map((g, i) => `<li><button data-i="${i}" aria-current="${i === curIdx}"${g.variante ? ' disabled' : ''}>${g.html}</button></li>`).join('');
    $('oMore').hidden = list.length <= shown;
  }
  /* Affiche une liste de parties (textes PGN), les plus récentes d'abord */
  function show(pgns, src) {
    list = pgns.map(info).sort((a, b) => b.key.localeCompare(a.key));
    shown = PAGE; curIdx = -1;
    const n = list.length;
    $('oMsg').innerHTML = `<p>${n} partie${n > 1 ? 's' : ''} ${src === 'fichier' ? 'importée' : 'trouvée'}${n > 1 ? 's' : ''}${src === 'fichier' ? '' : ' sur ' + esc(SITES[src])} : choisis celle à analyser.</p>`;
    render();
    if (location.hash !== '#partie') location.hash = 'partie';
    setTimeout(() => $('aOnline').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  $('oGo').onclick = go;
  $('oUser').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('oMore').onclick = () => { shown += PAGE; render(); };
  $('oList').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const g = list[+b.dataset.i];
    if (A.load(g.pgn, g.label, g.col === 'b')) {
      curIdx = +b.dataset.i; render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  const saved = store.get(KEY);
  if (saved) { $('oSite').value = SITES[saved.site] ? saved.site : 'chesscom'; $('oUser').value = saved.user || ''; }
  return { show };
})();

/* =================================================================== DOSSIER DE L'ÉLÈVE
   Deux sources possibles : dossier.json publié avec la page (artifact personnel), ou un dossier
   importé et gardé dans ce navigateur. Si les deux existent, le plus récent (« maj ») l'emporte.
   Le dossier d'exemple (js/data-exemple.js) peut être affiché par-dessus : il n'est jamais enregistré,
   sauvegardé ni mélangé au vrai dossier (« actuel »), qui revient quand on quitte l'exemple. */
const estExemple = g => !!g && g.headers.Event === 'Exemple du programme';
const D = (() => {
  const EX_KEY = 'exemple-actif';                   // hors préfixe « echiquier- » : absent des sauvegardes
  let publie = null, importe = null, exemple = false;
  const marquer = on => { exemple = on; try { if (on) localStorage.setItem(EX_KEY, '1'); else localStorage.removeItem(EX_KEY); } catch (e) {} };
  const reel = () => publie && importe ? (importe.maj >= publie.maj ? 'importe' : 'publie') : publie ? 'publie' : importe ? 'importe' : null;
  const dossierReel = () => ({ publie, importe })[reel()] || null;
  const lire = () => { const d = store.get(DOSSIER_KEY); return d && !checkDossier(d).length ? d : null; };
  function choisir() {
    if (exemple) setDossier(DOSSIER_EXEMPLE, 'exemple'); else setDossier(dossierReel(), reel());
    X.reset();
    if (view === 'accueil' || view === 'coaching') MODS[view].enter();
  }
  async function charger() {
    try {
      const r = await fetch(DOSSIER_FICHIER, { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json(), e = checkDossier(d);
      if (e.length) { console.warn('dossier.json ignoré :', e); return; }
      publie = d; choisir();
    } catch (e) { /* pas de dossier publié, ou page ouverte depuis le disque : état vierge */ }
  }
  return {
    boot() { importe = lire(); try { exemple = localStorage.getItem(EX_KEY) === '1'; } catch (e) {} choisir(); charger(); },
    get actuel() { return dossierReel(); },
    get exemple() { return exemple; },
    montrerExemple() { marquer(true); choisir(); },
    /* Retire l'exemple et ses traces : exercices résolus, partie d'exemple ouverte dans l'analyse */
    quitterExemple() {
      marquer(false);
      X.oublier(DOSSIER_EXEMPLE.exercices.map(x => x.id));
      if (estExemple(A.principale)) A.vider();
      choisir();
    },
    get publie() { return publie; },
    get importe() { return importe; },
    importer(txt) {
      let d;
      try { d = JSON.parse(txt); } catch (e) { return ['le texte n\'est pas du JSON valide (' + e.message + ')']; }
      const e = checkDossier(d); if (e.length) return e;
      marquer(false); importe = d; store.set(DOSSIER_KEY, d); choisir();
      return [];
    },
    /* Change le dossier affiché (ou en crée un) et le garde dans ce navigateur, avec annulation possible.
       f reçoit une copie modifiable ; renvoie la liste des problèmes (vide si c'est fait). */
    modifier(f, message, nom) {
      const base = dossierReel(), avant = importe;
      const d = base ? JSON.parse(JSON.stringify(base)) : { format: DOSSIER_FORMAT, version: 1, eleve: nom || '', maj: '', profil: [], priorites: [], routine: [], parties: [], exercices: [] };
      f(d);
      d.maj = isoJour();
      const e = checkDossier(d); if (e.length) return e;
      marquer(false); importe = d; store.set(DOSSIER_KEY, d); choisir();
      toast(message, () => { importe = avant; if (avant) store.set(DOSSIER_KEY, avant); else try { localStorage.removeItem(DOSSIER_KEY); } catch (x) {} choisir(); });
      return [];
    },
    /* Ajoute (ou remplace) une partie analysée et ses exercices ; un exercice refusé par la vérification est laissé de côté */
    ajouterPartie(fi) {
      if (estExemple(A.game)) return ['cette partie fait partie de l\'exemple, elle ne va pas dans ton carnet'];
      const deja = !!((D.actuel || {}).parties || []).find(p => p.id === fi.partie.id);
      let exos = fi.exos.slice();
      const poser = d => {
        d.parties = (d.parties || []).filter(p => p.id !== fi.partie.id).concat(fi.partie);
        d.exercices = (d.exercices || []).filter(x => x.partie !== fi.partie.id).concat(exos);
      };
      const essai = JSON.parse(JSON.stringify(D.actuel || { format: DOSSIER_FORMAT, version: 1, maj: isoJour() }));
      essai.maj = isoJour(); poser(essai);
      const fautifs = checkDossier(essai).filter(m => /^exercice /.test(m)).map(m => m.split(' ')[1]);
      exos = exos.filter(x => !fautifs.includes(x.id));
      const n = exos.length;
      return D.modifier(poser, (deja ? 'Partie mise à jour dans le carnet' : 'Partie ajoutée au carnet') + (n ? ` (${n} exercice${n > 1 ? 's' : ''})` : ''), fi.eleve);
    },
    retirer() {
      const avant = importe; if (!avant) return;
      importe = null; try { localStorage.removeItem(DOSSIER_KEY); } catch (e) {}
      choisir();
      toast('Dossier importé retiré', () => { importe = avant; store.set(DOSSIER_KEY, avant); choisir(); });
    }
  };
})();

/* =================================================================== CHOISIR UNE PARTIE (page 1 de l'analyse)
   Mes parties en ligne (module G), Importer et les en-têtes de la partie en cours (gérés par A). */
const P = {
  enter() {
    A.render();
    const g = A.principale, n = revueLigne(g).length - 1, h = g.headers, v = x => x && x !== '?' ? x : '';
    const date = /\d/.test(h.Date || '') ? h.Date.replace(/^(\d{4})\.(\d{2})\.(\d{2})$/, '$3/$2/$1') : '';
    $('pInfo').textContent = n ? Math.ceil(n / 2) + ' coup' + (n > 2 ? 's' : '') : '';
    $('pSum').textContent = [v(h.White) || v(h.Black) ? (v(h.White) || '?') + ' – ' + (v(h.Black) || '?') : 'Joueurs non renseignés', date, h.Result && h.Result !== '*' ? h.Result : ''].filter(Boolean).join(' · ');
    $('pResume').textContent = !n && A.libre ? 'Nouvelle partie : joue les coups sur l\'échiquier de l\'analyse. Tu peux aussi indiquer les joueurs.'
      : A.exemple ? 'Aucune partie choisie (la partie d\'exemple est affichée) : choisis une de tes parties en ligne, importe un PGN, ou commence une nouvelle partie.'
      : A.libre ? 'Partie chargée sans informations : tu peux indiquer les joueurs, la date et le résultat, puis passer à l\'analyse.'
      : 'Informations reprises de la partie chargée.';
    const lib = A.libre && !A.estRapide;              // pendant une analyse rapide, la partie mise de côté ne se modifie pas
    if (A.estRapide) $('pResume').textContent = 'Mise de côté pendant ton analyse rapide.';
    $('pModif').hidden = !lib;
    if (!lib) { $('pEdit').hidden = true; $('pModif').setAttribute('aria-expanded', 'false'); }
    for (const el of document.querySelectorAll('#v-partie [data-h]')) el.disabled = !lib;
  }
};
$('pGo').onclick = () => { if (A.estRapide) A.revenir(); };
$('pModif').onclick = () => { const o = $('pEdit').hidden; $('pEdit').hidden = !o; $('pModif').setAttribute('aria-expanded', String(o)); if (o) $('hW').focus(); else P.enter(); };

/* =================================================================== ROUTEUR */
const MODS = { accueil: H, partie: P, analyse: A, jouer: J, ouvertures: O, lecons: L, exercices: X, coaching: CO, sauvegarde: { enter() { SV.render(); } } };
let view = null;
function route() {
  const [h, sous] = location.hash.slice(1).split('/');      // « exercices/menaces » : module, puis page du module
  const v = MODS[h] ? h : 'accueil';
  if (v === view) { if (MODS[v].sous) { MODS[v].sous(sous); window.scrollTo(0, 0); } return; }
  if (view && MODS[view].leave) MODS[view].leave();
  view = v;
  for (const k in MODS) $('v-' + k).hidden = k !== v;
  MODS[v].enter && MODS[v].enter(sous);
  window.scrollTo(0, 0);
}
document.addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (MODS[view] && MODS[view].key) MODS[view].key(e);
});

function boot(data) {
  data = data || {};
  loadSprites();
  A.boot(data.a); J.boot(data.j);
  D.boot();
  H.camp(); H.icons();
  window.addEventListener('hashchange', route);
  route();
  const css = $('pcss');
  if (!SPR && css) css.addEventListener('load', () => { if (loadSprites()) { refreshBoards(); refreshBars(); H.camp(); H.icons(); } });
  if (document.fonts) document.fonts.ready.then(() => { refreshBoards(); refreshBars(); H.camp(); H.icons(); });
}
window.claude?.hot?.snapshot?.(() => ({ a: A.snapPrincipal(), j: J.snap() }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
