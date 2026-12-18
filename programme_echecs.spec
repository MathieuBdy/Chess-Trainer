# Recette PyInstaller : python -m PyInstaller --noconfirm --clean programme_echecs.spec
# Produit dist/ProgrammeEchecs/ (dossier) avec ProgrammeEchecs.exe et les fichiers de la page.
# Mode « dossier » plutôt qu'un seul .exe : démarrage plus rapide et moins de fausses alertes antivirus.

a = Analysis(
    ['programme_echecs.py'],
    datas=[('app', 'app')],
    excludes=['tkinter', 'unittest', 'pydoc', 'test'],
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='ProgrammeEchecs',
    icon='icone.ico',
    console=False,
    upx=False,
)
coll = COLLECT(exe, a.binaries, a.datas, name='ProgrammeEchecs', upx=False)
