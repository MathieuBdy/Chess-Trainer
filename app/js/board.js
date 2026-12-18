/* ===== Composant échiquier réutilisable ===== */
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const OUTL = { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };
const PNAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const SHAPE_COLS = { g: '#15781b', r: '#b52a2a', b: '#1f4fb0', y: '#e09400', e: '#2b6fd6' };
let SPR = null;            // images des pièces (jeu cburnett) quand la feuille de style a chargé
const MET = {};
const BOARDS = [];

function loadSprites() {
  if (SPR) return true;
  try {
    const pr = document.createElement('div'); pr.className = 'cg-wrap probe';
    pr.innerHTML = Object.values(PNAMES).map(n => `<piece class="${n} white"></piece><piece class="${n} black"></piece>`).join('');
    document.body.appendChild(pr);
    const m = {}; let ok = true;
    for (const el of pr.children) {
      const u = getComputedStyle(el).backgroundImage.match(/url\(["']?(data:image\/svg\+xml[^"')]+)["']?\)/);
      if (!u) { ok = false; break; }
      const k = Object.keys(PNAMES).find(x => PNAMES[x] === el.classList[0]);
      m[el.classList[1] === 'white' ? k.toUpperCase() : k] = u[1];
    }
    pr.remove();
    if (ok) SPR = m;
  } catch (e) {}
  return !!SPR;
}
function metric(ch, size) {
  const key = ch + size;
  if (!MET[key]) {
    const c = metric.c || (metric.c = document.createElement('canvas').getContext('2d'));
    c.font = size + 'px "Noto Sans Symbols 2","Segoe UI Symbol","Apple Symbols","DejaVu Sans",serif';
    const m = c.measureText(ch + '︎');
    MET[key] = m.actualBoundingBoxAscent != null ? { dx: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, dy: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 } : { dx: -size * .4, dy: size * .32 };
  }
  return MET[key];
}
function pieceSVG(p, x, y, size) {
  size = size || 100;
  if (SPR) return `<image href="${SPR[p]}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"/>`;
  const t = p.toLowerCase(), w = p === p.toUpperCase(), fs = size * .8, g = GLYPH[t], m = metric(g, fs);
  const st = `font-size:${fs}px`;
  if (w) return `<text class="pc pw" x="${x + m.dx}" y="${y + m.dy}" style="${st}">${g}︎</text>`;
  const o = metric(OUTL[t], fs);
  return `<text class="pc pb" x="${x + m.dx}" y="${y + m.dy}" style="${st}">${g}︎</text><text class="pc pd" x="${x + o.dx}" y="${y + o.dy}" style="${st}">${OUTL[t]}︎</text>`;
}
function pieceImg(p) {
  return SPR ? `<img alt="" src="${SPR[p]}">` : `<span class="gly">${GLYPH[p.toLowerCase()]}︎</span>`;
}
function refreshBoards() { for (const k in MET) delete MET[k]; for (const b of BOARDS) b.render(); }

/*
  createBoard(svg, opts)
  opts.static        : pas d'interaction (miniatures)
  opts.coords        : afficher les coordonnées (défaut true)
  opts.movable()     : true si l'utilisateur peut jouer le camp au trait
  opts.onMove(m)     : coup légal choisi (promotion déjà résolue)
  opts.onShapes()    : les dessins ont changé
  opts.clearOnSelect : toucher une pièce efface les dessins
  opts.onClear(old)  : appelé après un effacement automatique
*/
function createBoard(svg, opts) {
  opts = opts || {};
  const B = { s: null, last: null, shapes: [], eng: [], flipped: false, sel: null, annMode: false, annCol: 'g' };
  let drag = null, ann = null, pend = null, promoEl = null;
  const disp = i => B.flipped ? 63 - i : i;
  const cx = i => (disp(i) & 7) * 100 + 50, cy = i => (disp(i) >> 3) * 100 + 50;

  function arrow(f, t, c, op, wd) {
    const x1 = cx(f), y1 = cy(f), x2 = cx(t), y2 = cy(t);
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const ex = x2 - ux * 34, ey = y2 - uy * 34, sx = x1 + ux * 22, sy = y1 + uy * 22;
    const hx = x2 - ux * 6, hy = y2 - uy * 6, px = -uy, py = ux, hw = wd * 1.45;
    return `<g opacity="${op}" fill="${SHAPE_COLS[c]}" stroke="${SHAPE_COLS[c]}"><line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke-width="${wd}" stroke-linecap="round"/>` +
      `<polygon points="${hx},${hy} ${ex - ux * 4 + px * hw},${ey - uy * 4 + py * hw} ${ex - ux * 4 - px * hw},${ey - uy * 4 - py * hw}" stroke="none"/></g>`;
  }

  B.render = function () {
    const s = B.s; if (!s) return;
    const out = [];
    for (let i = 0; i < 64; i++) {
      const d = disp(i), dark = ((i & 7) + (i >> 3)) % 2 === 1;
      out.push(`<rect x="${(d & 7) * 100}" y="${(d >> 3) * 100}" width="100" height="100" fill="${dark ? 'var(--sqd)' : 'var(--sql)'}"/>`);
    }
    const hl = (i, f) => out.push(`<rect x="${cx(i) - 50}" y="${cy(i) - 50}" width="100" height="100" fill="${f}"/>`);
    if (B.last) { hl(B.last.from, 'rgba(255,214,0,.42)'); hl(B.last.to, 'rgba(255,214,0,.5)'); }
    if (B.sel != null) hl(B.sel, 'rgba(20,110,40,.5)');
    if (!opts.static && inCheck(s)) { const k = s.b.indexOf(s.turn === 'w' ? 'K' : 'k'); out.push(`<circle cx="${cx(k)}" cy="${cy(k)}" r="50" fill="url(#${svg.id}-chk)"/>`); }
    if (opts.coords !== false) for (let c = 0; c < 8; c++) {
      const fi = B.flipped ? 7 - c : c, rk = B.flipped ? c + 1 : 8 - c;
      out.push(`<text class="co" x="${c * 100 + 92}" y="794" text-anchor="end" fill="${c % 2 === 0 ? 'var(--sql)' : 'var(--sqd)'}">${'abcdefgh'[fi]}</text>`);
      out.push(`<text class="co" x="5" y="${c * 100 + 17}" fill="${c % 2 === 0 ? 'var(--sqd)' : 'var(--sql)'}">${rk}</text>`);
    }
    const shapes = B.shapes.slice();
    if (ann && ann.to != null && ann.to !== ann.from) shapes.push({ t: 'a', f: ann.from, to: ann.to, c: ann.c, pre: 1 });
    for (const sh of shapes) if (sh.t === 'c') out.push(`<circle cx="${cx(sh.s)}" cy="${cy(sh.s)}" r="45" fill="none" stroke="${SHAPE_COLS[sh.c]}" stroke-width="7" opacity=".85"/>`);
    for (let i = 0; i < 64; i++) {
      const p = s.b[i]; if (!p) continue;
      if (drag && drag.moved && drag.from === i) continue;
      out.push(pieceSVG(p, cx(i), cy(i)));
    }
    if (B.sel != null) for (const m of legal(s).filter(m => m.from === B.sel)) {
      if (s.b[m.to] || m.flag === 'e') out.push(`<circle cx="${cx(m.to)}" cy="${cy(m.to)}" r="44" fill="none" stroke="rgba(0,40,0,.28)" stroke-width="9"/>`);
      else out.push(`<circle cx="${cx(m.to)}" cy="${cy(m.to)}" r="15" fill="rgba(0,40,0,.28)"/>`);
    }
    B.eng.forEach((a, k) => out.push(arrow(a.f, a.to, 'e', k ? .32 : .62, k ? 9 : 13)));
    for (const sh of shapes) if (sh.t === 'a') out.push(arrow(sh.f, sh.to, sh.c, sh.pre ? .55 : .8, 15));
    if (drag && drag.moved) out.push(`<g id="${svg.id}-ghost" transform="translate(${drag.x},${drag.y})">${pieceSVG(s.b[drag.from], 0, 0, 112)}</g>`);
    svg.innerHTML = `<defs><radialGradient id="${svg.id}-chk"><stop offset="0" stop-color="#ff2a2a"/><stop offset=".55" stop-color="#e01010" stop-opacity=".75"/><stop offset="1" stop-color="#e01010" stop-opacity="0"/></radialGradient></defs>` + out.join('');
  };
  B.set = function (s, last, shapes) { B.s = s; B.last = last || null; if (shapes) B.shapes = shapes; B.sel = null; cancelPromo(); B.render(); };
  BOARDS.push(B);
  if (opts.static) return B;

  /* ---- promotion ---- */
  promoEl = document.createElement('div'); promoEl.className = 'promo'; promoEl.setAttribute('role', 'dialog'); promoEl.setAttribute('aria-label', 'Choisir la pièce de promotion');
  svg.parentElement.appendChild(promoEl);
  function askPromo(ms) {
    pend = ms;
    const w = B.s.turn === 'w';
    promoEl.innerHTML = 'qrbn'.split('').map(p => `<button data-p="${p}" aria-label="${{ q: 'Dame', r: 'Tour', b: 'Fou', n: 'Cavalier' }[p]}" class="${w ? '' : 'dk'}">${pieceImg(w ? p.toUpperCase() : p)}</button>`).join('') + `<button class="x" data-p="x">Annuler</button>`;
    promoEl.classList.add('on');
    promoEl.querySelector('button').focus();
  }
  function cancelPromo() { pend = null; if (promoEl) promoEl.classList.remove('on'); }
  B.cancelPromo = cancelPromo;
  B.promoOpen = () => !!pend;
  promoEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !pend) return;
    const ms = pend; cancelPromo(); B.sel = null;
    if (b.dataset.p === 'x') { B.render(); return; }
    opts.onMove(ms.find(m => m.promo === b.dataset.p));
  });
  function tryMove(from, to) {
    const ms = legal(B.s).filter(m => m.from === from && m.to === to);
    if (!ms.length) return false;
    if (ms.length > 1) { askPromo(ms); return true; }
    B.sel = null; opts.onMove(ms[0]);
    return true;
  }

  /* ---- souris / doigt ---- */
  function sqAt(e) {
    const r = svg.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return -1;
    return disp(y * 8 + x);
  }
  function pt(e) { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 800]; }
  const canMove = () => !opts.movable || opts.movable();
  svg.addEventListener('contextmenu', e => e.preventDefault());
  svg.addEventListener('pointerdown', e => {
    if (pend || !B.s) return;
    const sq = sqAt(e); if (sq < 0) return;
    if (e.button === 2 || (B.annMode && e.button === 0)) {
      const c = e.button === 2 ? (e.shiftKey && e.altKey ? 'y' : e.shiftKey ? 'r' : e.altKey ? 'b' : 'g') : B.annCol;
      ann = { from: sq, to: sq, c }; svg.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    if (e.button !== 0) return;
    const p = B.s.b[sq];
    if (B.sel != null && B.sel !== sq && canMove() && legal(B.s).some(m => m.from === B.sel && m.to === sq)) { tryMove(B.sel, sq); return; }
    if (p && opts.clearOnSelect && B.shapes.length) { const old = B.shapes; B.shapes = []; opts.onClear && opts.onClear(old); }
    if (p && canMove() && (p === p.toUpperCase() ? 'w' : 'b') === B.s.turn) {
      const [x, y] = pt(e);
      drag = { from: sq, sx: x, sy: y, x, y, moved: false, wasSel: B.sel === sq };
      B.sel = sq; svg.setPointerCapture(e.pointerId); B.render();
    } else { B.sel = null; B.render(); }
  });
  svg.addEventListener('pointermove', e => {
    if (ann) { const sq = sqAt(e); if (sq >= 0 && sq !== ann.to) { ann.to = sq; B.render(); } return; }
    if (!drag) return;
    const [x, y] = pt(e); drag.x = x; drag.y = y;
    if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > 12) { drag.moved = true; B.render(); return; }
    const g = document.getElementById(svg.id + '-ghost'); if (g) g.setAttribute('transform', `translate(${x},${y})`);
  });
  svg.addEventListener('pointerup', e => {
    if (ann) {
      const a = ann; ann = null;
      const to = sqAt(e) >= 0 ? sqAt(e) : a.to;
      const sh = B.shapes;
      const i = to === a.from ? sh.findIndex(s => s.t === 'c' && s.s === to) : sh.findIndex(s => s.t === 'a' && s.f === a.from && s.to === to);
      const nw = to === a.from ? { t: 'c', s: to, c: a.c } : { t: 'a', f: a.from, to, c: a.c };
      if (i >= 0) { const old = sh.splice(i, 1)[0]; if (old.c !== a.c) sh.push(nw); } else sh.push(nw);
      B.render(); opts.onShapes && opts.onShapes(); return;
    }
    if (!drag) return;
    const d = drag; drag = null;
    const to = sqAt(e);
    if (d.moved) { if (to < 0 || to === d.from || !canMove() || !tryMove(d.from, to)) { B.sel = to === d.from ? d.from : null; B.render(); } }
    else if (d.wasSel) { B.sel = null; B.render(); }
  });
  svg.addEventListener('pointercancel', () => { drag = null; ann = null; B.render(); });
  return B;
}
