/* ===== Dossier de l'élève =====
   Le programme démarre vierge : le carnet de coaching (profil, parties annotées, étiquettes,
   priorités, routine, exercices tirés des parties) vient d'un dossier JSON, hors du code.
   Format décrit dans docs/dossier.md. Ce fichier ne touche pas au navigateur : il sert aussi
   à tools/verify.js. Le chargement (fichier publié ou import) est dans js/app.js. */
const DOSSIER_FORMAT = 'chess-trainer-dossier';
const DOSSIER_KEY = 'echiquier-dossier';
const DOSSIER_FICHIER = 'dossier.json';

/* État courant : vide tant qu'aucun dossier n'est chargé */
let COACH = dossierVide(), EXOS = [], DOSSIER_SRC = null;   // DOSSIER_SRC : 'publie', 'importe' ou null

function dossierVide() {
  return { eleve: '', maj: '', profil: [], priorites: [], routine: [], parties: [], tags: Object.assign({}, TAGS_DEFAUT), forts: Object.assign({}, FORTS_DEFAUT) };
}

/* « 2026-12-15 » → « 15 décembre 2026 » */
function dateFR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return iso || '';
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return (+m[3]) + ' ' + mois[+m[2] - 1] + ' ' + m[1];
}

/* Vérifie un dossier ; renvoie la liste des problèmes (vide si tout va bien).
   Contrôles faits dans le navigateur à l'import : structure, PGN lisibles, FEN valides, coups légaux.
   tools/verify.js ajoute la vérification des mats. */
function checkDossier(d) {
  const E = [];
  if (!d || typeof d !== 'object' || Array.isArray(d)) return ['le contenu n\'est pas un objet JSON'];
  if (d.format !== DOSSIER_FORMAT) E.push('champ « format » absent ou différent de « ' + DOSSIER_FORMAT + ' »');
  if (d.version !== 1) E.push('« version » non prise en charge : ' + d.version + ' (attendu : 1)');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.maj || '')) E.push('« maj » attendu au format AAAA-MM-JJ');
  const str = v => typeof v === 'string';
  const list = k => {
    if (d[k] === undefined) return [];
    if (!Array.isArray(d[k])) { E.push('« ' + k + ' » doit être une liste'); return []; }
    return d[k];
  };
  for (const k of ['tags', 'forts']) if (d[k] !== undefined && (typeof d[k] !== 'object' || Array.isArray(d[k]))) E.push('« ' + k + ' » doit être un objet { clé: libellé }');
  list('profil').forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2 || !str(p[0]) || !str(p[1])) E.push('profil n° ' + (i + 1) + ' : attendu ["libellé", "texte"]'); });
  list('routine').forEach((r, i) => { if (!str(r)) E.push('routine n° ' + (i + 1) + ' : texte attendu'); });
  list('priorites').forEach((p, i) => {
    if (!p || !str(p.titre)) E.push('priorité n° ' + (i + 1) + ' : « titre » manquant');
    if (p && p.liens !== undefined && (!Array.isArray(p.liens) || p.liens.some(l => !Array.isArray(l) || l.length !== 3)))
      E.push('priorité n° ' + (i + 1) + ' : « liens » attendus comme [["module", "id", "libellé"], …]');
  });
  const ids = new Set();
  list('parties').forEach((p, i) => {
    const tag = 'partie ' + ((p && p.id) || 'n° ' + (i + 1));
    if (!p || !str(p.id)) { E.push(tag + ' : « id » manquant'); return; }
    if (ids.has(p.id)) E.push(tag + ' : id en double');
    ids.add(p.id);
    if (!str(p.pgn)) E.push(tag + ' : « pgn » manquant');
    else try { parsePGN(p.pgn); } catch (e) { E.push(tag + ' : PGN illisible (' + e.message + ')'); }
    for (const k of ['erreurs', 'forts']) if (p[k] !== undefined && (!Array.isArray(p[k]) || !p[k].every(str))) E.push(tag + ' : « ' + k + ' » doit être une liste de clés');
  });
  const xids = new Set();
  list('exercices').forEach((x, i) => {
    const tag = 'exercice ' + ((x && x.id) || 'n° ' + (i + 1));
    if (!x || !str(x.id)) { E.push(tag + ' : « id » manquant'); return; }
    if (xids.has(x.id) || x.id === 'securite' || x.id === 'menace') E.push(tag + ' : id en double ou réservé');
    xids.add(x.id);
    if (x.partie !== undefined && !ids.has(x.partie)) E.push(tag + ' : partie « ' + x.partie + ' » introuvable');
    if (x.t !== 'line' && x.t !== 'mate') E.push(tag + ' : « t » doit valoir "line" ou "mate"');
    let s; try { s = parseFEN(x.fen); } catch (e) { E.push(tag + ' : FEN invalide'); return; }
    if (x.t === 'mate' && !(x.n >= 1 && x.n <= 4)) E.push(tag + ' : « n » (mat en n) attendu entre 1 et 4');
    if (x.t === 'line') {
      if (!Array.isArray(x.sol) || !x.sol.length) { E.push(tag + ' : « sol » manquant'); return; }
      for (const st of x.sol) {
        const a = Array.isArray(st) ? st : [st];
        a.forEach(san => { if (!parseSAN(s, san)) E.push(tag + ' : coup illégal ' + san); });
        const m = parseSAN(s, a[0]); if (!m) break;
        s = makeMove(s, m);
      }
    }
  });
  return E;
}

/* Installe un dossier déjà vérifié (ou null pour revenir à l'état vierge) */
function setDossier(d, src) {
  if (!d) { COACH = dossierVide(); EXOS = []; DOSSIER_SRC = null; return; }
  COACH = {
    eleve: d.eleve || '', maj: d.maj, profil: d.profil || [], priorites: (d.priorites || []).map(p => Object.assign({ pourquoi: '', liens: [] }, p)),
    routine: d.routine || [], parties: d.parties || [],
    tags: Object.assign({}, TAGS_DEFAUT, d.tags || {}), forts: Object.assign({}, FORTS_DEFAUT, d.forts || {})
  };
  EXOS = d.exercices || [];
  DOSSIER_SRC = src;
}
