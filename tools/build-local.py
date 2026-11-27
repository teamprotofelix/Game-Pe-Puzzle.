"""Self-contained classic-script bundler. Preserves ESM sources for tests, yet supports file:// offline."""
from pathlib import Path
import re
R=Path(__file__).resolve().parents[1]
modules=['js/puzzle/Board.js','data/levels.js','data/patent-cases.js','js/systems/SaveSystem.js','js/engine/AssetManager.js','js/engine/AudioManager.js','js/engine/Renderer.js','js/engine/GameEngine.js','js/engine/DragGesture.js','js/main.js']
code=['/* Claim Match v3 offline classic bundle: compiled from project source modules. */','(function(){','"use strict";']
for file in modules:
 s=(R/file).read_text(encoding='utf-8')
 s=re.sub(r'^import\s+.*?\s+from\s+[\'"].*?[\'"],?;?\s*$', '', s, flags=re.M)
 s=re.sub(r'\bexport\s+(?=(?:class|const|let|var|function)\b)','',s)
 if re.search(r'^\s*(import|export)\s',s,re.M):raise RuntimeError('unparsed import/export in '+file)
 code+=['\n/* '+file+' */\n',s]
code+=['})();\n']
(R/'js/app.bundle.js').write_text('\n'.join(code),encoding='utf-8')
print('Bundled',len(modules),'modules into',R/'js/app.bundle.js')
