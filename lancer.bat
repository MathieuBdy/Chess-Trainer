@echo off
rem Lance le programme sans le compiler (Python 3.10 ou plus récent doit être installé).
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  echo Première utilisation : installation de pywebview...
  py -3 -m venv .venv 2>nul || python -m venv .venv || goto erreur
  .venv\Scripts\python.exe -m pip install --quiet --upgrade pip
  .venv\Scripts\python.exe -m pip install --quiet -r requirements.txt || goto erreur
)
start "" .venv\Scripts\pythonw.exe programme_echecs.py %*
exit /b 0
:erreur
echo Python est introuvable ou l'installation a échoué. Voir README.md.
pause
exit /b 1
