/* ===== Revue automatique d'une partie =====
   1. revueEvaluer : Stockfish évalue chaque position de la ligne principale (avec la mémoire des évaluations).
   2. revueClasser : classe les coups des deux camps.
      - Formule de Lichess : baisse des chances de gain du joueur, sur 100. Gaffe ≥ 15, erreur ≥ 10, imprécision ≥ 5.
      - Règles de mat, que la formule seule rate quand la partie est déjà décidée : mat forcé perdu (« mat raté »)
        en 3 coups ou moins, et mat concédé (l'adversaire mate en 5 ou moins alors qu'il ne le pouvait pas avant le coup).
   3. revueBilan : pour le camp de l'élève, moments clés, points forts, précision et étiquettes du carnet.
   Les textes produits ici ne citent que des coups calculés par Stockfish : la couche Claude s'appuie dessus.
   Une évaluation (« ev ») est vue des Blancs : {cp} ou {mate}, ou {fin: '1-0'|'0-1'|'1/2-1/2'} pour une partie finie ;
   pv = meilleure suite en UCI depuis la position. */
const REVUE = { gaffe: 15, erreur: 10, imprecision: 5, matRate: 3, matConcede: 5, moments: 6, forts: 3, plies: 6 };

/* Ligne principale : [racine, 1er coup, 2e coup, …] */
function revueLigne(game) {
  const out = [game.root];
  let n = game.root;
  while (n.children.length) { n = n.children[0]; out.push(n); }
  return out;
}
/* Signature de la ligne principale, pour savoir si une revue correspond encore à la partie affichée */
function revueCle(game) { return toFEN(game.root.s) + '|' + revueLigne(game).slice(1).map(n => n.san).join(' '); }

function revueFin(s) {
  if (legal(s).length) return null;
  return { fin: inCheck(s) ? (s.turn === 'w' ? '0-1' : '1-0') : '1/2-1/2', pv: [] };
}
/* Chances de gain des Blancs, de 0 à 100 */
function revueWin(e) { return e.fin ? (e.fin === '1-0' ? 100 : e.fin === '0-1' ? 0 : 50) : scorePct(e); }

/* Évalue chaque position, une à une. opt = { depth, onProgress(i, total) } ; la fonction ajoute opt.annuler().
   Rejette {code:'annule'} (annulée) ou {code:'moteur'} (moteur indisponible). */
function revueEvaluer(nodes, opt) {
  const evs = new Array(nodes.length).fill(null);
  return new Promise((resolve, reject) => {
    let i = 0, fini = false;
    opt.annuler = () => { if (!fini) { fini = true; reject({ code: 'annule' }); } };
    const step = () => {
      if (fini) return;
      if (i >= nodes.length) { fini = true; resolve(evs); return; }
      const k = i, s = nodes[k].s;
      if (opt.onProgress) opt.onProgress(k, nodes.length);
      const fin = revueFin(s);
      if (fin) { evs[k] = fin; i++; setTimeout(step, 0); return; }
      const c = EvalCache.get(s);
      if (c && c.d >= opt.depth && c.l && c.l[0]) {
        evs[k] = Object.assign({}, c.sc, { pv: (c.l[0][1] || []).slice(0, 12), d: c.d });
        i++; setTimeout(step, 0); return;
      }
      let last = null;
      Engine.start({
        fen: toFEN(s), multipv: 1, go: 'depth ' + opt.depth,
        onInfo: info => { if (info.multipv === 1) last = info; },
        onBest: () => {
          if (fini) return;
          if (last) {
            const sc = whiteScore(last, s.turn);
            evs[k] = Object.assign({}, sc, { pv: last.pv.slice(0, 12), d: last.depth });
            if (!(c && c.d >= last.depth)) EvalCache.put(s, { sc, d: last.depth, ok: false, l: [[sc, last.pv.slice(0, 14)]] });
          }
          i++; step();
        },
        onFail: () => { if (!fini) { fini = true; reject({ code: 'moteur' }); } }
      });
    };
    step();
  });
}

/* Classe chaque coup de la ligne principale. Renvoie un tableau aligné sur les coups (index = ply - 1). */
function revueClasser(nodes, evs) {
  const coups = [];
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i], av = evs[i - 1], ap = evs[i];
    if (!av || !ap) { coups.push(null); continue; }
    const j = n.color, sg = j === 'w' ? 1 : -1, gagne = j === 'w' ? '1-0' : '0-1', perd = j === 'w' ? '0-1' : '1-0';
    const pourJ = e => j === 'w' ? revueWin(e) : 100 - revueWin(e);
    const matPour = e => e.fin ? (e.fin === gagne ? 0 : null) : e.mate != null && e.mate * sg > 0 ? e.mate * sg : null;
    const matContre = e => e.fin ? (e.fin === perd ? 0 : null) : e.mate != null && e.mate * sg < 0 ? -e.mate * sg : null;
    const perte = Math.max(0, pourJ(av) - pourJ(ap));
    const mr = matPour(av), ma = matPour(ap), cb = matContre(av), ca = matContre(ap);
    const matRate = mr != null && ma == null && mr <= REVUE.matRate ? mr : null;
    const matConcede = ca != null && cb == null && ca <= REVUE.matConcede ? ca : null;
    let cls = perte >= REVUE.gaffe ? '??' : perte >= REVUE.erreur ? '?' : perte >= REVUE.imprecision ? '?!' : '';
    if (matConcede != null) cls = '??';
    else if (matRate != null && (cls === '' || cls === '?!')) cls = '?';
    const best = uciLine(nodes[i - 1].s, av.pv || [], 1)[0] || null;
    coups.push({
      i, n, joueur: j, perte, cls, matRate, matConcede, av, ap,
      avant: pourJ(av), apres: pourJ(ap),
      precision: Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * perte) - 3.1669)),
      meilleurJoue: !!(best && sameMove(best.m, n.m)),
      mat: ap.fin === gagne
    });
  }
  return coups;
}

/* « 17.Ng5 », « 17…Qxg5 » ; une ligne : « 17.h3 Qd7 18.Nf1 » */
const revueCoup = x => x.num + (x.color === 'w' ? '.' : '…') + x.san;
function revueSuite(moves, max) {
  return moves.slice(0, max || REVUE.plies).map((x, k) => x.color === 'w' ? x.num + '.' + x.san : k === 0 ? x.num + '…' + x.san : x.san).join(' ');
}
function revueLibelle(m) {
  if (m.matConcede != null) return m.matConcede === 0 ? 'Laisse un mat' : 'Laisse un mat en ' + m.matConcede;
  if (m.matRate != null) return 'Mat en ' + m.matRate + ' raté';
  return m.cls === '??' ? 'Gaffe' : m.cls === '?' ? 'Erreur' : m.cls === '?!' ? 'Imprécision' : '';
}

/* Moment clé : les faits (coups calculés par Stockfish) et un texte simple */
function revueMoment(c, coups, nodes) {
  const prev = coups[c.i - 2];
  const occasion = !!(prev && prev.joueur !== c.joueur && prev.cls === '??');   // l'adversaire venait de gaffer
  const avant = nodes[c.i - 1].s, apres = c.n.s, adv = c.joueur === 'w' ? 'b' : 'w';
  const meilleure = uciLine(avant, c.av.pv || [], REVUE.plies);
  const punition = uciLine(apres, c.ap.pv || [], REVUE.plies);
  let gain = null;
  if (punition.length) {
    const last = punition[Math.min(3, punition.length - 1)];
    gain = matOf(makeMove(last.s, last.m), adv) - matOf(apres, adv);
  }
  let tag = null;
  if (c.matConcede != null) tag = 'menace';
  else if (c.matRate != null) tag = c.matRate <= 1 ? 'mat-rate' : c.matRate === 2 ? 'mat2-rate' : 'mat3-rate';
  else if (occasion) tag = meilleure[0] && /x/.test(meilleure[0].san) ? 'prise-ratee' : 'occasion-ratee';
  else if (punition[0] && /x/.test(punition[0].san) && punition[0].m.to === c.n.m.to) tag = 'en-prise';
  const t = [];
  if (occasion) t.push(`Ton adversaire venait de faire une gaffe (${revueCoup(prev.n)}).`);
  if (c.matRate != null && meilleure.length) t.push(`Tu avais un mat en ${c.matRate} : ${revueSuite(meilleure, c.matRate * 2 - 1)}.`);
  else if (meilleure.length) t.push(`Meilleur : ${revueSuite(meilleure, 3)}.`);
  if (c.matConcede != null && punition.length) t.push(`Après ton coup, l'adversaire mate en ${c.matConcede} : ${revueSuite(punition, c.matConcede * 2 - 1)}.`);
  else if (punition.length && gain >= 2) t.push(`La réponse qui punit : ${revueSuite(punition, 3)} (l'adversaire gagne environ ${gain} points de matériel).`);
  else if (punition.length) t.push(`La réponse la plus forte : ${revueSuite(punition, 3)}.`);
  if (c.perte >= 1) t.push(`Tes chances de gain passent de ${Math.round(c.avant)} % à ${Math.round(c.apres)} %.`);
  return {
    i: c.i, node: c.n, cls: c.cls, perte: Math.round(c.perte), matRate: c.matRate, matConcede: c.matConcede,
    occasion, prev: occasion ? revueCoup(prev.n) : null, meilleure, punition, gain, tag,
    avant: Math.round(c.avant), apres: Math.round(c.apres),
    libelle: revueLibelle(c), coup: revueCoup(c.n), texte: t.join(' ')
  };
}

/* Bilan du camp de l'élève */
function revueBilan(nodes, evs, camp) {
  const coups = revueClasser(nodes, evs);
  const mien = coups.filter(c => c && c.joueur === camp), autre = coups.filter(c => c && c.joueur !== camp);
  const prec = l => l.length ? Math.round(l.reduce((a, c) => a + c.precision, 0) / l.length) : null;
  const compte = { '??': 0, '?': 0, '?!': 0 };
  mien.forEach(c => { if (c.cls in compte) compte[c.cls]++; });
  const grav = c => c.matConcede != null ? 200 - c.matConcede : c.perte + (c.matRate != null ? 30 - c.matRate : 0);
  const moments = mien.filter(c => c.cls === '??' || c.cls === '?').sort((a, b) => grav(b) - grav(a)).slice(0, REVUE.moments)
    .sort((a, b) => a.i - b.i).map(c => revueMoment(c, coups, nodes));
  const forts = [];
  for (const c of mien) {
    const prev = coups[c.i - 2];
    if (c.mat) forts.push({ i: c.i, node: c.n, coup: revueCoup(c.n), tag: 'mat', poids: 100, texte: `Tu finis par un mat : ${revueCoup(c.n)}.` });
    else if (prev && prev.joueur !== camp && (prev.cls === '??' || prev.matConcede != null) && c.perte < 3 && c.matRate == null)
      forts.push({ i: c.i, node: c.n, coup: revueCoup(c.n), tag: /x/.test(c.n.san) ? 'gratuit' : 'punit', poids: prev.perte,
        texte: `Tu punis la gaffe ${revueCoup(prev.n)} avec ${revueCoup(c.n)}.` });
  }
  forts.sort((a, b) => b.poids - a.poids).splice(REVUE.forts);
  forts.sort((a, b) => a.i - b.i);
  return {
    camp, compte, coups, moments, forts,
    precision: prec(mien), precisionAdv: prec(autre),
    matsRates: mien.filter(c => c.matRate != null).length, matsConcedes: mien.filter(c => c.matConcede != null).length
  };
}

/* Ajoute la revue à une partie : symboles, commentaire, meilleure suite en variante, évaluations.
   notes = commentaires de Claude par ply ({i: texte}) et bilan, facultatifs. Ne double pas une revue déjà ajoutée. */
function revueAnnoter(game, evs, bilan, notes) {
  const nodes = revueLigne(game), N = { '??': 4, '?': 2, '?!': 6 };
  nodes.forEach((n, i) => { const e = evs[i]; if (i && e && !e.fin && n.ev == null) n.ev = Object.assign({}, e.mate != null ? { mate: e.mate } : { cp: e.cp }, { d: e.d || 0 }); });
  for (const c of bilan.coups) {
    if (!c || c.joueur !== bilan.camp || !N[c.cls]) continue;
    const n = nodes[c.i];
    n.nags = n.nags.filter(x => ![2, 4, 6].includes(x)).concat(N[c.cls]);
  }
  for (const m of bilan.moments) {
    const n = nodes[m.i], note = notes && notes.moments && notes.moments[m.i];
    const txt = 'Stockfish : ' + m.libelle.toLowerCase() + '. ' + m.texte + (note ? ' ' + note : '');
    if (!/Stockfish :/.test(n.comment)) n.comment = (n.comment ? n.comment + ' ' : '') + txt;
    if (!m.meilleure.length || sameMove(m.meilleure[0].m, n.m)) continue;
    let v = n.parent;
    m.meilleure.slice(0, 4).forEach((x, k) => { v = addMove(v, x.m); if (k === 0 && !v.comment) v.comment = 'Meilleur selon Stockfish.'; });
  }
  for (const f of bilan.forts) {
    const n = nodes[f.i], note = notes && notes.forts && notes.forts[f.i];
    if (!n.nags.includes(1) && f.tag !== 'mat') n.nags.push(1);
    if (note && !/Stockfish :/.test(n.comment)) n.comment = (n.comment ? n.comment + ' ' : '') + note;
  }
  const c = bilan.compte;
  const resume = `Revue Stockfish : précision ${bilan.precision} % ; ${c['??']} gaffe${c['??'] > 1 ? 's' : ''}, ${c['?']} erreur${c['?'] > 1 ? 's' : ''}, ${c['?!']} imprécision${c['?!'] > 1 ? 's' : ''}` +
    (bilan.matsRates ? `, ${bilan.matsRates} mat${bilan.matsRates > 1 ? 's' : ''} raté${bilan.matsRates > 1 ? 's' : ''}` : '') + '.';
  if (!/Revue Stockfish :/.test(game.root.comment))
    game.root.comment = [game.root.comment, resume, notes && notes.bilan].filter(Boolean).join(' ');
}
