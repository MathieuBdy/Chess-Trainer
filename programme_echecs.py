"""Programme d'échecs : application de bureau (Windows d'abord, Linux et macOS en bonus).

Le programme :
  1. sert la page web du dossier « app » sur http://127.0.0.1 (serveur local, invisible du réseau) ;
  2. l'ouvre dans une fenêtre de Microsoft Edge en mode application (sans barre d'adresse ni onglets),
     ou de Chrome à défaut ; sinon dans le navigateur par défaut ;
  3. enregistre la progression dans un fichier JSON du dossier Documents, à chaque changement,
     avec une copie datée par jour (les 14 dernières sont gardées).

Lancement :   python programme_echecs.py
Options :     --donnees DOSSIER   dossier où ranger la progression (par défaut : Documents/Programme échecs)
              --navigateur        ouvrir dans le navigateur par défaut au lieu d'une fenêtre
              --port N            port du serveur local (par défaut 8765, un autre s'il est pris)
Le dossier peut aussi être choisi avec la variable d'environnement PROGRAMME_ECHECS_DONNEES.
"""

from __future__ import annotations

import argparse
import datetime as dt
import http.server
import json
import logging
import os
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

NOM = "Programme d'échecs"
APPLICATION = "programme-echecs"          # renvoyé par l'API, pour que la page reconnaisse son serveur
VERSION = "1.1.0"
PORT_DEFAUT = 8765
FICHIER = "progression.json"
COPIES = "copies"
COPIES_MAX = 14
TAILLE_MAX = 10 * 1024 * 1024             # 10 Mo : bien au-delà d'une progression réelle
FORMAT = "chess-trainer-progression"
PREFIXE = "echiquier-"

# Types MIME imposés : sous Windows, le registre donne parfois text/plain pour .js,
# ce qui empêcherait les modules JavaScript de se charger.
TYPES = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".wasm": "application/wasm",
    ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8",
}


# ----------------------------------------------------------------------------- emplacements

def dossier_programme() -> Path:
    """Dossier des fichiers fournis avec le programme (y compris une fois compilé par PyInstaller)."""
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))


def dossier_documents() -> Path:
    """Le vrai dossier Documents, même s'il a été déplacé (par exemple dans OneDrive)."""
    if sys.platform == "win32":
        try:
            import ctypes
            from ctypes import wintypes

            class GUID(ctypes.Structure):
                _fields_ = [("a", wintypes.DWORD), ("b", wintypes.WORD), ("c", wintypes.WORD), ("d", ctypes.c_ubyte * 8)]

            # FOLDERID_Documents = {FDD39AD0-238F-46AF-ADB4-6C85480369C7}
            guid = GUID(0xFDD39AD0, 0x238F, 0x46AF, (ctypes.c_ubyte * 8)(0xAD, 0xB4, 0x6C, 0x85, 0x48, 0x03, 0x69, 0xC7))
            chemin = ctypes.c_wchar_p()
            if ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(guid), 0, None, ctypes.byref(chemin)) == 0:
                resultat = Path(chemin.value)
                ctypes.windll.ole32.CoTaskMemFree(chemin)
                return resultat
        except Exception:  # pragma: no cover - repli si l'API Windows n'est pas disponible
            pass
    return Path.home() / "Documents"


def dossier_systeme() -> Path:
    """Données techniques de la fenêtre (profil Edge dédié, caches), hors du dossier Documents."""
    if sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local"))
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share"))
    return base / "ProgrammeEchecs"


# ----------------------------------------------------------------------------- fichier de progression

class Progression:
    """Lecture et écriture sûres du fichier de progression."""

    def __init__(self, dossier: Path):
        self.dossier = dossier
        self.fichier = dossier / FICHIER
        self.copies = dossier / COPIES
        self.verrou = threading.Lock()
        dossier.mkdir(parents=True, exist_ok=True)

    def lire(self):
        if not self.fichier.exists():
            return None
        try:
            return json.loads(self.fichier.read_text(encoding="utf-8"))
        except (OSError, ValueError) as e:
            # Fichier abîmé : on le met de côté plutôt que de l'écraser, et on repart de la copie du jour la plus récente.
            logging.error("progression illisible (%s) : mise de côté", e)
            cote = self.fichier.with_name(f"progression-illisible-{dt.datetime.now():%Y-%m-%d-%H%M%S}.json")
            try:
                self.fichier.replace(cote)
            except OSError:
                pass
            for copie in sorted(self.copies.glob("progression-*.json"), reverse=True):
                try:
                    return json.loads(copie.read_text(encoding="utf-8"))
                except (OSError, ValueError):
                    continue
            return None

    @staticmethod
    def valider(d) -> str | None:
        if not isinstance(d, dict) or d.get("format") != FORMAT or d.get("version") != 1:
            return "format inattendu"
        donnees = d.get("donnees")
        if not isinstance(donnees, dict):
            return "pas de données"
        for k, v in donnees.items():
            if not (isinstance(k, str) and k.startswith(PREFIXE) and isinstance(v, str)):
                return f"entrée invalide : {k!r}"
        return None

    def ecrire(self, d: dict) -> None:
        texte = json.dumps(d, ensure_ascii=False, indent=1)
        with self.verrou:
            self.copie_du_jour()
            tmp = self.fichier.with_suffix(".tmp")
            tmp.write_text(texte, encoding="utf-8")
            for essai in range(5):                 # écriture atomique : jamais de fichier à moitié écrit
                try:
                    os.replace(tmp, self.fichier)
                    break
                except PermissionError:            # fichier momentanément pris (OneDrive, antivirus…)
                    if essai == 4:
                        raise
                    time.sleep(0.2)

    def copie_du_jour(self) -> None:
        """Avant la première écriture du jour, garde l'état précédent dans copies/progression-AAAA-MM-JJ.json."""
        if not self.fichier.exists():
            return
        self.copies.mkdir(exist_ok=True)
        cible = self.copies / f"progression-{dt.date.today():%Y-%m-%d}.json"
        if not cible.exists():
            shutil.copy2(self.fichier, cible)
            for vieille in sorted(self.copies.glob("progression-*.json"))[:-COPIES_MAX]:
                vieille.unlink(missing_ok=True)


# ----------------------------------------------------------------------------- serveur local

def fabriquer_gestionnaire(racine: Path, prog: Progression, jeton: str):
    class Gestionnaire(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(racine), **k)

        def log_message(self, fmt, *args):     # silencieux, sauf erreurs
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            super().end_headers()

        def guess_type(self, path):
            return TYPES.get(Path(str(path)).suffix.lower()) or super().guess_type(path)

        def repondre(self, code: int, obj) -> None:
            corps = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corps)))
            self.end_headers()
            self.wfile.write(corps)

        def hote_local(self) -> bool:
            # Refuse les requêtes qui ne visent pas 127.0.0.1 (protection contre le « DNS rebinding »)
            return self.headers.get("Host", "").split(":")[0] in ("127.0.0.1", "localhost")

        def do_GET(self):
            if not self.hote_local():
                return self.repondre(403, {"erreur": "hôte refusé"})
            if self.path.split("?")[0] == "/api/progression":
                return self.repondre(200, {
                    "application": APPLICATION, "version": VERSION, "jeton": jeton,
                    "progression": prog.lire(),
                    "info": {"fichier": str(prog.fichier), "dossier": str(prog.dossier),
                             "copies_nom": COPIES, "copies_max": COPIES_MAX},
                })
            if self.path.split("?")[0] == "/api/vie":
                VIE["derniere"] = time.monotonic()
                return self.repondre(200, {"ok": True})
            if self.path.split("?")[0] == "/api/ping":
                return self.repondre(200, {"application": APPLICATION, "version": VERSION})
            return super().do_GET()

        def do_POST(self):
            # Le jeton n'est lisible que par la page elle-même : un autre site ouvert dans un navigateur
            # ne peut ni le lire, ni envoyer cet en-tête sans autorisation (CORS non accordé).
            if not self.hote_local() or not secrets.compare_digest(self.headers.get("X-Jeton", ""), jeton):
                return self.repondre(403, {"erreur": "refusé"})
            chemin = self.path.split("?")[0]
            if chemin == "/api/progression":
                n = int(self.headers.get("Content-Length") or 0)
                if n <= 0 or n > TAILLE_MAX:
                    return self.repondre(413, {"erreur": "taille"})
                try:
                    d = json.loads(self.rfile.read(n).decode("utf-8"))
                except ValueError:
                    return self.repondre(400, {"erreur": "JSON invalide"})
                err = Progression.valider(d)
                if err:
                    return self.repondre(400, {"erreur": err})
                try:
                    prog.ecrire(d)
                except OSError as e:
                    logging.exception("écriture impossible")
                    return self.repondre(500, {"erreur": str(e)})
                return self.repondre(200, {"ok": True})
            if chemin == "/api/ouvrir-dossier":
                ouvrir_dossier(prog.dossier)
                return self.repondre(200, {"ok": True})
            return self.repondre(404, {"erreur": "inconnu"})

    return Gestionnaire


def ouvrir_dossier(d: Path) -> None:
    try:
        if sys.platform == "win32":
            os.startfile(d)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", str(d)])
        else:
            subprocess.Popen(["xdg-open", str(d)])
    except OSError:
        logging.exception("ouverture du dossier impossible")


def deja_lance(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/ping", timeout=1) as r:
            return json.load(r).get("application") == APPLICATION
    except Exception:
        return False


def demarrer_serveur(racine: Path, prog: Progression, port: int):
    jeton = secrets.token_urlsafe(24)
    gest = fabriquer_gestionnaire(racine, prog, jeton)
    for essai in (port, 0):                    # port habituel, sinon n'importe quel port libre
        try:
            serveur = http.server.ThreadingHTTPServer(("127.0.0.1", essai), gest)
            break
        except OSError:
            continue
    else:
        raise RuntimeError("impossible d'ouvrir un port local")
    serveur.daemon_threads = True
    threading.Thread(target=serveur.serve_forever, daemon=True).start()
    return serveur, serveur.server_address[1]


# ----------------------------------------------------------------------------- lancement

VIE = {"derniere": time.monotonic()}     # dernier signal de vie reçu de la page


def trouver_navigateur_app() -> str | None:
    """Microsoft Edge (toujours présent sur Windows 10 et 11), sinon Chrome ou Chromium.
    Ils ouvrent la page « en mode application » : une fenêtre sans barre d'adresse ni onglets."""
    candidats: list[Path] = []
    if sys.platform == "win32":
        for var in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            base = os.environ.get(var)
            if base:
                candidats += [Path(base) / "Microsoft/Edge/Application/msedge.exe",
                              Path(base) / "Google/Chrome/Application/chrome.exe"]
    elif sys.platform == "darwin":
        candidats += [Path("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
                      Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")]
    for c in candidats:
        if c.is_file():
            return str(c)
    for nom in ("msedge", "microsoft-edge", "google-chrome", "chromium", "chromium-browser"):
        trouve = shutil.which(nom)
        if trouve:
            return trouve
    return None


def message(texte: str) -> None:
    """Message visible même sans console (programme compilé en mode fenêtre)."""
    if sys.platform == "win32":
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, texte, NOM, 0x40)
            return
        except Exception:
            pass
    print(texte)


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=NOM)
    p.add_argument("--donnees", type=Path, help="dossier de la progression")
    p.add_argument("--navigateur", action="store_true", help="ouvrir dans le navigateur par défaut")
    p.add_argument("--port", type=int, default=PORT_DEFAUT)
    p.add_argument("--sans-fenetre", action="store_true", help=argparse.SUPPRESS)   # tests : serveur seul
    a = p.parse_args(argv)

    donnees = a.donnees or Path(os.environ.get("PROGRAMME_ECHECS_DONNEES") or dossier_documents() / NOM)
    systeme = dossier_systeme()
    systeme.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(filename=systeme / "journal.txt", level=logging.INFO, encoding="utf-8",
                        format="%(asctime)s %(levelname)s %(message)s")

    racine = dossier_programme() / "app"
    if not (racine / "index.html").exists():
        message(f"Fichiers de l'application introuvables dans {racine}.")
        return 1

    if deja_lance(a.port):
        message(f"{NOM} est déjà ouvert.")
        return 0

    prog = Progression(donnees)
    serveur, port = demarrer_serveur(racine, prog, a.port)
    url = f"http://127.0.0.1:{port}/"
    logging.info("démarrage %s sur %s, progression dans %s", VERSION, url, prog.fichier)

    if a.sans_fenetre:
        print(url, flush=True)
        try:
            threading.Event().wait()
        except KeyboardInterrupt:
            pass
        return 0

    navigateur = None if a.navigateur else trouver_navigateur_app()
    if not navigateur:
        # Pas d'Edge ni de Chrome : on ouvre le navigateur par défaut et on garde le serveur actif.
        webbrowser.open(url)
        print(f"{NOM} : {url}  (Ctrl+C pour arrêter)")
        try:
            threading.Event().wait()
        except KeyboardInterrupt:
            pass
        return 0

    profil = systeme / "fenetre"
    logging.info("fenêtre : %s", navigateur)
    debut = time.monotonic()
    proc = subprocess.Popen([
        navigateur, f"--app={url}", f"--user-data-dir={profil}",
        "--no-first-run", "--no-default-browser-check", "--disable-features=Translate",
        "--window-size=1320,900",
    ])
    proc.wait()
    # Normalement, la fenêtre fermée = le processus terminé. Par prudence, si le navigateur a rendu
    # la main tout de suite (fenêtre confiée à un autre processus), on attend que la page ne se
    # manifeste plus (elle envoie un signal de vie toutes les 15 s).
    if time.monotonic() - debut < 5:
        while time.monotonic() - VIE["derniere"] < 45:
            time.sleep(5)
    serveur.shutdown()
    return 0

if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # dernier filet : le programme compilé n'a pas de console
        logging.exception("erreur fatale")
        message(f"Erreur : {e}\nDétails dans {dossier_systeme() / 'journal.txt'}")
        sys.exit(1)
