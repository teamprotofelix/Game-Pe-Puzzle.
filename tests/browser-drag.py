from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json, re
root=Path.cwd()
def uri(p):
 mime={'webp':'image/webp','png':'image/png','wav':'audio/wav'}.get(p.suffix[1:],'application/octet-stream');return f'data:{mime};base64,'+base64.b64encode(p.read_bytes()).decode()
assets={p.relative_to(root).as_posix():uri(p) for p in (root/'assets').rglob('*') if p.suffix in ('.webp','.png')}
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="\./([^\"]+)"\s*>',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<link[^>]+>', '',html)
# Inline assets in markup and dynamic Image.src; test uses real bundle, with inspection hooks only in this test copy.
html=re.sub(r'src="\./(assets/[^\"]+)"',lambda m:'src="'+assets.get(m[1],'')+'"',html)
shim='''<script>const imgMap=MAP;const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get:desc.get,set(v){desc.set.call(this,imgMap[String(v).replace(/^\\.\\//,'')]||v)}});</script>'''.replace('MAP',json.dumps(assets))
bundle=(root/'js/app.bundle.js').read_text();bundle=bundle.replace('})();\n','window.__test={engine,renderer,assets};\n})();\n') if bundle.count('})();\n')==1 else bundle.rsplit('})();',1)[0]+'window.__test={engine,renderer,assets};})();'
html=re.sub(r'<script defer src="[^\"]+"></script>',lambda m:shim+'<script>'+bundle+'</script>',html)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);
 for width,height,touch in [(1280,900,False),(390,844,True)]:
  context=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,device_scale_factor=1);page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html,wait_until='domcontentloaded',timeout=30000);page.wait_for_function("window.__test && document.querySelector('#loading-mask').style.display==='none'",timeout=20000);page.locator('#continue-game').click();page.wait_for_function('window.__test.engine.active');
  assert page.evaluate('__test.assets.errors.length')==0
  # Determine actual invalid and valid swaps from current board, rather than guessing colors.
  pairs=page.evaluate('''()=>{let b=__test.engine.board;let valid=b.findMoves()[0],bad;for(let r=1;r<b.rows-1&&!bad;r++)for(let c=1;c<b.cols-1&&!bad;c++){let a={r,c},z={r,c:c+1};if(b.valid(a,z)&&b.get(r,c).type!==b.get(r,c+1).type&&!b.findMoves().some(([x,y])=>x.r===r&&x.c===c&&y.r===r&&y.c===c+1))bad=[a,z]}return {valid,bad}}''');assert pairs['bad']
  metrics=page.evaluate('__test.renderer.cellMetrics()');
  def coords(a):return (metrics['left']+(a['c']+.5)*metrics['cellW'],metrics['top']+(a['r']+.5)*metrics['cellH'])
  cdp=context.new_cdp_session(page) if touch else None
  def act(kind,x,y):
   if touch:
    cdp.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','move':'touchMove','up':'touchEnd','cancel':'touchCancel'}[kind],'touchPoints':[] if kind in ('up','cancel') else [{'x':x,'y':y,'id':1}]})
   else:
    if kind=='down':page.mouse.move(x,y);page.mouse.down()
    elif kind=='move':page.mouse.move(x,y)
    elif kind=='up':page.mouse.up()
    elif kind=='cancel':page.evaluate("document.querySelector('#puzzle-canvas').dispatchEvent(new PointerEvent('pointercancel',{pointerId:1}))");page.mouse.up()
  before=page.evaluate('JSON.stringify(__test.engine.board.snapshot())');moves=page.evaluate('__test.engine.moves');a,b=pairs['bad'];x,y=coords(a);xx,yy=coords(b)
  # Capture actual sprite coordinates from Canvas drawImage, not just internal gesture state.
  page.evaluate('''()=>{let r=__test.renderer,ctx=r.ctx,orig=ctx.drawImage;window.drawLog=[];ctx.drawImage=function(img,...args){if(args.length===4&&img===__test.assets.get('selected:'+__test.engine.board.get(%d,%d).type))drawLog.push(args);return orig.call(this,img,...args)};const draw=r.draw.bind(r);r.draw=(...args)=>{drawLog=[];draw(...args)}}'''%(a['r'],a['c']))
  act('down',x,y);page.wait_for_timeout(80);start=page.evaluate('drawLog.at(-1)');act('move',x+(xx-x)*.52,y+(yy-y)*.52);page.wait_for_timeout(80);drag=page.evaluate('__test.renderer.drag');end=page.evaluate('drawLog.at(-1)');assert drag and .43<drag['progress']<.62,(touch,drag);assert abs(end[0]-start[0])>30,(start,end);assert page.evaluate('JSON.stringify(__test.engine.board.snapshot())')==before
  act('up',xx,yy);page.wait_for_function("__test.renderer.phase?.rejected===true",timeout=3000);page.wait_for_function("!__test.engine.locked",timeout=3000);assert page.evaluate('JSON.stringify(__test.engine.board.snapshot())')==before;assert page.evaluate('__test.engine.moves')==moves
  # a short drag returns instead of committing
  act('down',x,y);act('move',x+(xx-x)*.18,y+(yy-y)*.18);page.wait_for_timeout(50);act('up',x,y);page.wait_for_function('!__test.engine.locked');assert page.evaluate('__test.engine.moves')==moves
  a,b=pairs['valid'];x,y=coords(a);xx,yy=coords(b);act('down',x,y);act('move',x+(xx-x)*.65,y+(yy-y)*.65);page.wait_for_timeout(60);assert page.evaluate('__test.renderer.drag.progress')>.5;act('up',xx,yy);page.wait_for_function('!__test.engine.locked',timeout=20000);assert page.evaluate('__test.engine.moves')==moves-1;assert page.evaluate('__test.engine.score')>0;assert not errors,errors
  print(f'{width}x{height} {"touch" if touch else "mouse"}: live rendered movement, invalid return, short drag, valid swap passed; score {page.evaluate("__test.engine.score")}')
  context.close()
 browser.close()
