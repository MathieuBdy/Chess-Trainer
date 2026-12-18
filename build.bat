@echo off
rem Fabrique dist\ProgrammeEchecs\ProgrammeEchecs.exe et dist\ProgrammeEchecs-windows.zip
rem (Python 3.10 ou plus récent doit être installé).
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  py -3 -m venv .venv 2>nul || python -m venv .venv || goto erreur
)
.venv\Scripts\python.exe -m pip install --quiet --upgrade pip
.venv\Scripts\python.exe -m pip install --quiet -r requirements.txt pyinstaller || goto erreur
.venv\Scripts\python.exe -m PyInstaller --noconfirm --clean programme_echecs.spec || goto erreur
powershell -NoProfile -Command "Compress-Archive -Path dist\ProgrammeEchecs -DestinationPath dist\ProgrammeEchecs-windows.zip -Force" || goto erreur
echo.
echo Terminé : dist\ProgrammeEchecs\ProgrammeEchecs.exe
echo Archive à partager : dist\ProgrammeEchecs-windows.zip
pause
exit /b 0
:erreur
echo.
echo Échec de la fabrication : voir les messages ci-dessus.
pause
exit /b 1
