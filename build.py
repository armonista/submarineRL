"""Rebuild the standalone offline game from its source files."""
from pathlib import Path
import json,zipfile
root=Path(__file__).resolve().parent
html=(root/'screen.html').read_text(encoding='utf-8')
html=html.replace('<!--LOBBY-->',(root/'lobby.html').read_text(encoding='utf-8'))
html=html.replace('<div class="brand">','<div class="brand" id="toHome" role="button" tabindex="0" aria-label="Back to title">')
html=html.replace('</style>',(root/'lobby.css').read_text(encoding='utf-8')+'</style>')
html=html.replace('/*POSTER*/',(root/'poster.js').read_text(encoding='utf-8'))
html=html.replace('/*VIEWS*/',(root/'views.js').read_text(encoding='utf-8'))
for slot, file in [('STYLE','abyss.css'),('ENGINE','engine.js'),('SONAR','sonar.js'),
                   ('RADIO','radio.js'),('PILOT','pilot.js'),('WEIGHTS','checkpoints.json')]:
    content=(root/file).read_text(encoding='utf-8')
    if slot=='WEIGHTS':
        assert len(json.loads(content))==3
    html=html.replace('/*'+slot+'*/',content)
(root/'Abyss-Relay.html').write_text(html,encoding='utf-8')
if (root/'README.md').exists() and (root/'STUDY.md').exists():
    files=['README.md','STUDY.md','Abyss-Relay.html','build.py','screen.html','abyss.css','engine.js',
           'sonar.js','pilot.js','radio.js','RelayDeck/RelayDeck.ino','checkpoints.json',
           'poster.js','views.js','lobby.html','lobby.css',
           'train_dqn.py','export.cjs','tests.cjs','benchmark.cjs','results.json']
    with zipfile.ZipFile(root/'Abyss-Relay.zip','w',zipfile.ZIP_DEFLATED) as z:
        for file in files:
            z.write(root/file,'Abyss-Relay/'+file)
    with zipfile.ZipFile(root/'Abyss-Relay.zip') as z:
        assert z.testzip() is None
print('Game size',len(html))
