/* ===== Moteur de règles : FEN, coups légaux, SAN ===== */
const FILES = 'abcdefgh';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const sqName = i => FILES[i & 7] + (8 - (i >> 3));
const sqIdx = n => (8 - +n[1]) * 8 + FILES.indexOf(n[0]);
const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
const KN = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const KG = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const RO = [[1,0],[-1,0],[0,1],[0,-1]];
const BI = [[1,1],[1,-1],[-1,1],[-1,-1]];
const inB = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;

function parseFEN(f) {
  const p = String(f).trim().split(/\s+/);
  const rows = (p[0] || '').split('/');
  if (rows.length !== 8) throw new Error('FEN invalide : 8 rangées attendues');
  const b = new Array(64).fill(null);
  rows.forEach((row, r) => {
    let c = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) c += +ch;
      else if (/[pnbrqkPNBRQK]/.test(ch)) { if (c > 7) throw new Error('FEN invalide'); b[r * 8 + c] = ch; c++; }
      else throw new Error('FEN invalide : caractère « ' + ch + ' »');
    }
    if (c !== 8) throw new Error('FEN invalide : rangée ' + (8 - r));
  });
  if (b.filter(x => x === 'K').length !== 1 || b.filter(x => x === 'k').length !== 1) throw new Error('FEN invalide : il faut un roi de chaque couleur');
  const turn = p[1] === 'b' ? 'b' : 'w';
  let cas = p[2] && p[2] !== '-' ? p[2] : '';
  cas = [...cas].filter(c => (c === 'K' && b[60] === 'K' && b[63] === 'R') || (c === 'Q' && b[60] === 'K' && b[56] === 'R') ||
    (c === 'k' && b[4] === 'k' && b[7] === 'r') || (c === 'q' && b[4] === 'k' && b[0] === 'r')).join('');
  const ep = p[3] && /^[a-h][36]$/.test(p[3]) ? sqIdx(p[3]) : -1;
  return { b, turn, cas, ep, half: +p[4] || 0, full: Math.max(1, +p[5] || 1) };
}

function toFEN(s) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let row = '', e = 0;
    for (let c = 0; c < 8; c++) {
      const p = s.b[r * 8 + c];
      if (!p) e++; else { if (e) row += e; e = 0; row += p; }
    }
    if (e) row += e;
    rows.push(row);
  }
  return rows.join('/') + ' ' + s.turn + ' ' + (s.cas || '-') + ' ' + (s.ep >= 0 ? sqName(s.ep) : '-') + ' ' + s.half + ' ' + s.full;
}

function attacked(b, i, by) {
  const x = i & 7, y = i >> 3, W = by === 'w';
  const pd = W ? 1 : -1;
  for (const dx of [-1, 1]) { const X = x + dx, Y = y + pd; if (inB(X, Y) && b[Y * 8 + X] === (W ? 'P' : 'p')) return true; }
  for (const [dx, dy] of KN) { const X = x + dx, Y = y + dy; if (inB(X, Y) && b[Y * 8 + X] === (W ? 'N' : 'n')) return true; }
  for (const [dx, dy] of KG) { const X = x + dx, Y = y + dy; if (inB(X, Y) && b[Y * 8 + X] === (W ? 'K' : 'k')) return true; }
  const slide = (dirs, set) => {
    for (const [dx, dy] of dirs) {
      let X = x + dx, Y = y + dy;
      while (inB(X, Y)) {
        const p = b[Y * 8 + X];
        if (p) { if (colorOf(p) === by && set.includes(p.toLowerCase())) return true; break; }
        X += dx; Y += dy;
      }
    }
    return false;
  };
  return slide(RO, 'rq') || slide(BI, 'bq');
}

function pseudo(s) {
  const b = s.b, ms = [], W = s.turn === 'w';
  const add = (from, to, flag) => {
    const p = b[from];
    if (p.toLowerCase() === 'p' && (to >> 3) === (W ? 0 : 7)) for (const pr of 'qrbn') ms.push({ from, to, promo: pr, flag });
    else ms.push({ from, to, flag });
  };
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p || colorOf(p) !== s.turn) continue;
    const t = p.toLowerCase(), x = i & 7, y = i >> 3;
    if (t === 'p') {
      const d = W ? -1 : 1, y1 = y + d;
      if (inB(x, y1) && !b[y1 * 8 + x]) {
        add(i, y1 * 8 + x);
        const y2 = y + 2 * d;
        if (y === (W ? 6 : 1) && !b[y2 * 8 + x]) add(i, y2 * 8 + x, 'b');
      }
      for (const dx of [-1, 1]) {
        const X = x + dx; if (!inB(X, y1)) continue;
        const j = y1 * 8 + X, q = b[j];
        if (q && colorOf(q) !== s.turn) add(i, j);
        else if (!q && j === s.ep) add(i, j, 'e');
      }
    } else if (t === 'n' || t === 'k') {
      for (const [dx, dy] of t === 'n' ? KN : KG) {
        const X = x + dx, Y = y + dy; if (!inB(X, Y)) continue;
        const q = b[Y * 8 + X];
        if (!q || colorOf(q) !== s.turn) add(i, Y * 8 + X);
      }
    } else {
      const dirs = t === 'r' ? RO : t === 'b' ? BI : RO.concat(BI);
      for (const [dx, dy] of dirs) {
        let X = x + dx, Y = y + dy;
        while (inB(X, Y)) {
          const q = b[Y * 8 + X];
          if (!q) add(i, Y * 8 + X);
          else { if (colorOf(q) !== s.turn) add(i, Y * 8 + X); break; }
          X += dx; Y += dy;
        }
      }
    }
  }
  const opp = W ? 'b' : 'w';
  if (W && b[60] === 'K' && !attacked(b, 60, opp)) {
    if (s.cas.includes('K') && b[63] === 'R' && !b[61] && !b[62] && !attacked(b, 61, opp) && !attacked(b, 62, opp)) ms.push({ from: 60, to: 62, flag: 'k' });
    if (s.cas.includes('Q') && b[56] === 'R' && !b[57] && !b[58] && !b[59] && !attacked(b, 59, opp) && !attacked(b, 58, opp)) ms.push({ from: 60, to: 58, flag: 'q' });
  }
  if (!W && b[4] === 'k' && !attacked(b, 4, opp)) {
    if (s.cas.includes('k') && b[7] === 'r' && !b[5] && !b[6] && !attacked(b, 5, opp) && !attacked(b, 6, opp)) ms.push({ from: 4, to: 6, flag: 'k' });
    if (s.cas.includes('q') && b[0] === 'r' && !b[1] && !b[2] && !b[3] && !attacked(b, 3, opp) && !attacked(b, 2, opp)) ms.push({ from: 4, to: 2, flag: 'q' });
  }
  return ms;
}

function makeMove(s, m) {
  const b = s.b.slice(), p = b[m.from], W = s.turn === 'w';
  const cap = b[m.to] || m.flag === 'e';
  b[m.to] = m.promo ? (W ? m.promo.toUpperCase() : m.promo) : p;
  b[m.from] = null;
  if (m.flag === 'e') b[(m.from >> 3) * 8 + (m.to & 7)] = null;
  if (m.flag === 'k') { const r = W ? 56 : 0; b[r + 5] = b[r + 7]; b[r + 7] = null; }
  if (m.flag === 'q') { const r = W ? 56 : 0; b[r + 3] = b[r]; b[r] = null; }
  let cas = s.cas;
  if (p === 'K') cas = cas.replace(/[KQ]/g, '');
  if (p === 'k') cas = cas.replace(/[kq]/g, '');
  const corner = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  for (const q of [m.from, m.to]) if (corner[q]) cas = cas.replace(corner[q], '');
  return {
    b, cas, turn: W ? 'b' : 'w',
    ep: m.flag === 'b' ? (m.from + m.to) / 2 : -1,
    half: p.toLowerCase() === 'p' || cap ? 0 : s.half + 1,
    full: W ? s.full : s.full + 1
  };
}

const kingSq = (s, c) => s.b.indexOf(c === 'w' ? 'K' : 'k');
const inCheck = s => attacked(s.b, kingSq(s, s.turn), s.turn === 'w' ? 'b' : 'w');
function legal(s) {
  return pseudo(s).filter(m => {
    const n = makeMove(s, m);
    return !attacked(n.b, kingSq(n, s.turn), n.turn);
  });
}

function toSAN(s, m, list) {
  list = list || legal(s);
  const p = s.b[m.from], t = p.toLowerCase();
  let out;
  if (m.flag === 'k') out = 'O-O';
  else if (m.flag === 'q') out = 'O-O-O';
  else {
    const cap = s.b[m.to] || m.flag === 'e';
    if (t === 'p') out = (cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    else {
      const amb = list.filter(o => o.to === m.to && o.from !== m.from && s.b[o.from] === p);
      let dis = '';
      if (amb.length) {
        const sf = amb.some(o => (o.from & 7) === (m.from & 7)), sr = amb.some(o => (o.from >> 3) === (m.from >> 3));
        dis = !sf ? FILES[m.from & 7] : !sr ? sqName(m.from)[1] : sqName(m.from);
      }
      out = t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
    }
  }
  const n = makeMove(s, m);
  if (inCheck(n)) out += legal(n).length ? '+' : '#';
  return out;
}

function parseSAN(s, tok) {
  const list = legal(s);
  let c = tok.replace(/[+#?!]+$/g, '').replace(/[+#]/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O');
  if (c === 'O-O' || c === 'O-O-O') return list.find(m => m.flag === (c === 'O-O' ? 'k' : 'q')) || null;
  const r = c.match(/^([NBRQK])?([a-h])?([1-8])?[x:-]?([a-h][1-8])(?:=?([NBRQnbrq]))?$/);
  if (!r) return null;
  const [, pc, ff, fr, to, pr] = r;
  const type = (pc || 'P').toLowerCase(), dest = sqIdx(to);
  const found = list.filter(m => {
    const p = s.b[m.from];
    if (p.toLowerCase() !== type || m.to !== dest) return false;
    if (ff && FILES[m.from & 7] !== ff) return false;
    if (fr && sqName(m.from)[1] !== fr) return false;
    if ((m.promo || '') !== (pr ? pr.toLowerCase() : '')) return false;
    return true;
  });
  return found.length === 1 ? found[0] : null;
}

/* ===== Arbre de la partie ===== */
let NID = 0;
const newNode = (parent, s, m, san) => ({
  id: ++NID, parent, s, m, san, children: [], comment: '', nags: [], shapes: [], ev: null,
  num: parent ? parent.s.full : 0, color: parent ? parent.s.turn : null
});
function newGame(fen) {
  const s = parseFEN(fen || START);
  return { headers: {}, root: newNode(null, s, null, null), startFEN: fen && toFEN(s) !== START ? toFEN(s) : null };
}
function addMove(node, m) {
  const ex = node.children.find(c => c.m.from === m.from && c.m.to === m.to && (c.m.promo || '') === (m.promo || ''));
  if (ex) return ex;
  const san = toSAN(node.s, m);
  const n = newNode(node, makeMove(node.s, m), m, san);
  node.children.push(n);
  return n;
}

/* ===== PGN ===== */
const NAG_SYM = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!' };
const SYM_NAG = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };
const SHAPE_COL = { G: 'g', R: 'r', B: 'b', Y: 'y' };

function readComment(txt, node) {
  let t = txt;
  t = t.replace(/\[%csl\s+([^\]]*)\]/g, (_, v) => {
    v.split(',').map(x => x.trim()).filter(Boolean).forEach(x => {
      const mm = x.match(/^([GRBY])([a-h][1-8])$/);
      if (mm) node.shapes.push({ t: 'c', s: sqIdx(mm[2]), c: SHAPE_COL[mm[1]] });
    });
    return '';
  });
  t = t.replace(/\[%cal\s+([^\]]*)\]/g, (_, v) => {
    v.split(',').map(x => x.trim()).filter(Boolean).forEach(x => {
      const mm = x.match(/^([GRBY])([a-h][1-8])([a-h][1-8])$/);
      if (mm) node.shapes.push({ t: 'a', f: sqIdx(mm[2]), to: sqIdx(mm[3]), c: SHAPE_COL[mm[1]] });
    });
    return '';
  });
  /* Évaluation moteur (format Lichess, vue des Blancs) : [%eval 0.42] ou [%eval #-3], avec profondeur facultative [%eval 0.42,22] */
  t = t.replace(/\[%eval\s+([^\],\s]+)\s*(?:,\s*(\d+))?\s*\]/g, (_, v, d) => {
    const mm = v.match(/^#(-?\d+)$/), x = parseFloat(v);
    if (mm) node.ev = { mate: +mm[1], d: +(d || 0) };
    else if (isFinite(x)) node.ev = { cp: Math.round(x * 100), d: +(d || 0) };
    return '';
  });
  t = t.replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  if (t) node.comment = node.comment ? node.comment + ' ' + t : t;
}

/* Découpe un fichier PGN en parties : une nouvelle partie commence à la première ligne
   d'en-tête ([Tag "…"]) qui suit des coups. Renvoie le texte de chaque partie. */
function splitPGN(text) {
  const out = [];
  let cur = [], moves = false;
  for (const l of String(text).replace(/\r/g, '').replace(/^\uFEFF/, '').split('\n')) {
    const hdr = /^\s*\[\w+\s+"/.test(l);
    if (hdr && moves) { out.push(cur.join('\n').trim()); cur = []; moves = false; }
    if (!hdr && l.trim()) moves = true;
    cur.push(l);
  }
  if (moves) out.push(cur.join('\n').trim());
  return out;
}
/* En-têtes d'une partie sans lire les coups (rapide, pour lister un fichier) */
function pgnHeaders(text) {
  const h = {}, re = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]/gm;
  let m;
  while ((m = re.exec(text))) if (!(m[1] in h)) h[m[1]] = m[2].replace(/\\(.)/g, '$1');
  return h;
}
function parsePGN(text) {
  text = String(text).replace(/\r/g, '').replace(/^\uFEFF/, '');
  const headers = {};
  let i = 0;
  const hre = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*/;
  let rest = text, h;
  while ((h = rest.match(hre))) { headers[h[1]] = h[2].replace(/\\(.)/g, '$1'); rest = rest.slice(h[0].length); }
  const fen = headers.FEN || null;
  const g = newGame(fen);
  g.headers = headers;
  const stack = [];
  let cur = g.root, last = null;
  const toks = rest.match(/\{[^}]*\}|;[^\n]*|\$\d+|\(|\)|1-0|0-1|1\/2-1\/2|\*|[^\s(){};$]+/g) || [];
  for (i = 0; i < toks.length; i++) {
    const tk = toks[i];
    if (tk[0] === '{') { readComment(tk.slice(1, -1), last || cur); continue; }
    if (tk[0] === ';') { readComment(tk.slice(1), last || cur); continue; }
    if (tk[0] === '$') { const n = +tk.slice(1); if (last && n) last.nags.push(n); continue; }
    if (tk === '(') {
      if (!last) throw new Error('Variante sans coup avant elle');
      stack.push({ cur, last }); cur = last.parent; last = null; continue;
    }
    if (tk === ')') { const st = stack.pop(); if (!st) throw new Error('Parenthèse fermante en trop'); cur = st.cur; last = st.last; continue; }
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tk)) { if (!stack.length) { if (!headers.Result) headers.Result = tk; break; } continue; }
    let t = tk.replace(/^\d+\.+/, '');
    if (!t || /^\d+\.*$/.test(t)) continue;
    const suf = t.match(/(!!|\?\?|!\?|\?!|!|\?)$/);
    if (suf) t = t.slice(0, -suf[1].length);
    if (/^(e\.p\.|ep)$/i.test(t)) continue;
    const m = parseSAN(cur.s, t);
    if (!m) throw new Error('Coup illégal ou illisible : « ' + tk + ' » (après ' + (cur.san ? cur.num + (cur.color === 'w' ? '.' : '...') + cur.san : 'la position de départ') + ')');
    const n = addMove(cur, m);
    if (suf) n.nags.push(SYM_NAG[suf[1]]);
    cur = n; last = n;
  }
  return g;
}

const COL_SHAPE = { g: 'G', r: 'R', b: 'B', y: 'Y' };
function commentOut(n) {
  const cs = n.shapes.filter(x => x.t === 'c').map(x => COL_SHAPE[x.c] + sqName(x.s));
  const ca = n.shapes.filter(x => x.t === 'a').map(x => COL_SHAPE[x.c] + sqName(x.f) + sqName(x.to));
  let parts = [];
  if (n.ev) parts.push('[%eval ' + (n.ev.mate != null ? '#' + n.ev.mate : (n.ev.cp / 100).toFixed(2)) + (n.ev.d ? ',' + n.ev.d : '') + ']');
  if (cs.length) parts.push('[%csl ' + cs.join(',') + ']');
  if (ca.length) parts.push('[%cal ' + ca.join(',') + ']');
  if (n.comment) parts.push(n.comment.replace(/[{}]/g, ''));
  return parts.length ? '{' + parts.join(' ') + '}' : '';
}
function moveOut(n, force) {
  const num = n.color === 'w' ? n.num + '. ' : force ? n.num + '... ' : '';
  const nags = n.nags.map(x => NAG_SYM[x] ? '' : ' $' + x).join('');
  const sym = n.nags.map(x => NAG_SYM[x] || '').join('');
  const c = commentOut(n);
  return num + n.san + sym + nags + (c ? ' ' + c : '');
}
function lineOut(node, force) {
  const out = [];
  let cur = node;
  while (cur.children.length) {
    const main = cur.children[0];
    out.push(moveOut(main, force));
    force = !!commentOut(main);
    for (const v of cur.children.slice(1)) {
      const inner = [moveOut(v, true)];
      const tail = lineOut(v, !!commentOut(v));
      if (tail) inner.push(tail);
      out.push('(' + inner.join(' ') + ')');
      force = true;
    }
    cur = main;
  }
  return out.join(' ');
}
function toPGN(g) {
  const h = Object.assign({}, g.headers);
  const order = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
  const def = { Event: '?', Site: '?', Date: '????.??.??', Round: '?', White: '?', Black: '?', Result: '*' };
  if (g.startFEN) { h.SetUp = '1'; h.FEN = g.startFEN; }
  const lines = order.map(k => '[' + k + ' "' + String(h[k] || def[k]).replace(/["\\]/g, '\\$&') + '"]');
  for (const k of Object.keys(h)) if (!order.includes(k)) lines.push('[' + k + ' "' + String(h[k]).replace(/["\\]/g, '\\$&') + '"]');
  const rc = commentOut(g.root);
  const body = (rc ? rc + ' ' : '') + lineOut(g.root, true);
  return lines.join('\n') + '\n\n' + (body ? body + ' ' : '') + (h.Result || '*') + '\n';
}

if (typeof module !== 'undefined') module.exports = { START, parseFEN, toFEN, legal, makeMove, toSAN, parseSAN, inCheck, newGame, addMove, parsePGN, toPGN, sqName, sqIdx };
