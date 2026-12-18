@echo off
rem Lance le programme sans le compiler (Python 3.10 ou plus récent doit être installé).
cd /d "%~dp0"
where pyw >nul 2>nul && (start "" pyw -3 programme_echecs.py %*) || (start "" pythonw programme_echecs.py %*)
