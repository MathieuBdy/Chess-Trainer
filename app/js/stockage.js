/* ===== Enregistrement de la progression dans un fichier (application Windows) =====
   Dans l'application installée, le lanceur (programme_echecs.py) sert la page depuis 127.0.0.1 et
   garde la progression dans un fichier JSON du dossier Documents. Ce script, chargé avant tous
   les autres :
   1. au démarrage, remplit le stockage du navigateur à partir de ce fichier ;
   2. ensuite, renvoie chaque modification au fichier (regroupées toutes les 0,3 s environ).
   Le fichier a le même format qu'une sauvegarde téléchargée (« chess-trainer-progression »).
   Ailleurs (claude.ai, GitHub Pages, simple serveur local), le serveur ne répond pas : rien ne change. */
const STOCKAGE = (() => {
  const API = '/api/progression', PREFIXE = 'echiquier-', EXCLUES = ['echiquier-evals-v1'];
  const suivie = k => typeof k === 'string' && k.startsWith(PREFIXE) && !EXCLUES.includes(k);
  const inactif = { actif: false, info: null, erreur: null, flush() {}, ouvrirDossier() {} };
  if (location.protocol !== 'http:' || location.hostname !== '127.0.0.1' || window.claude) return inactif;

  let info = null, jeton = '', t = null, erreur = null, sale = false;
  const ls = window.localStorage;
  function cles() { const r = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (suivie(k)) r.push(k); } return r.sort(); }
  function corps() {
    const d = {}; for (const k of cles()) { const v = ls.getItem(k); if (v !== null) d[k] = v; }
    const n = new Date(), z = x => String(x).padStart(2, '0');
    return JSON.stringify({ format: 'chess-trainer-progression', version: 1, page: 'Programme d\'échecs',
      date: n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate()) + ' ' + z(n.getHours()) + ':' + z(n.getMinutes()), donnees: d });
  }

  /* 1. Lecture du fichier, en synchrone : les autres scripts lisent le stockage dès leur chargement */
  try {
    const x = new XMLHttpRequest(); x.open('GET', API, false); x.send();
    if (x.status !== 200) return inactif;
    const r = JSON.parse(x.responseText);
    if (!r || r.application !== 'programme-echecs') return inactif;
    info = r.info || {}; jeton = r.jeton || '';
    const p = r.progression;
    if (p && p.donnees && typeof p.donnees === 'object') {
      for (const k of cles()) ls.removeItem(k);
      for (const [k, v] of Object.entries(p.donnees)) if (suivie(k) && typeof v === 'string') ls.setItem(k, v);
    } else sale = true;                       // premier lancement : le fichier sera créé
  } catch (e) { return inactif; }

  /* 2. Envoi des modifications */
  function envoyer(sync) {
    clearTimeout(t); t = null;
    if (!sale) return;
    sale = false;
    const b = corps();
    try {
      if (sync) {
        const x = new XMLHttpRequest(); x.open('POST', API, false);
        x.setRequestHeader('Content-Type', 'application/json'); x.setRequestHeader('X-Jeton', jeton); x.send(b);
        erreur = x.status === 200 ? null : 'le fichier n\'a pas pu être écrit (' + x.status + ')';
      } else {
        fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Jeton': jeton }, body: b })
          .then(r => { erreur = r.ok ? null : 'le fichier n\'a pas pu être écrit (' + r.status + ')'; }, () => { erreur = 'l\'application ne répond plus'; sale = true; });
      }
    } catch (e) { erreur = e.message; sale = true; }
  }
  const planifier = () => { sale = true; if (!t) t = setTimeout(() => envoyer(false), 300); };
  const S = Storage.prototype, set = S.setItem, del = S.removeItem, clr = S.clear;
  S.setItem = function (k, v) { set.call(this, k, v); if (this === ls && suivie(k)) planifier(); };
  S.removeItem = function (k) { del.call(this, k); if (this === ls && suivie(k)) planifier(); };
  S.clear = function () { clr.call(this); if (this === ls) planifier(); };
  addEventListener('pagehide', () => envoyer(true));
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') envoyer(true); });
  if (sale) planifier();
  setInterval(() => fetch('/api/vie').catch(() => {}), 15000);   // l'application sait ainsi que la fenêtre est ouverte

  return {
    actif: true,
    get info() { return info; },
    get erreur() { return erreur; },
    flush() { envoyer(true); },
    ouvrirDossier() { fetch('/api/ouvrir-dossier', { method: 'POST', headers: { 'X-Jeton': jeton } }).catch(() => {}); }
  };
})();
