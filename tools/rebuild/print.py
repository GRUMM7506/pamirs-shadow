from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os,sys
P=Path(__file__).resolve().parent
dest=Path(sys.argv[1]);dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--disable-gpu','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1500,'height':950})
 page.goto((P.parents[1]/'docs'/'WORLD_4_REBUILD_ATLAS.html').as_uri())
 page.wait_for_timeout(200)
 for i,z in enumerate(['']+page.evaluate('Object.keys(names)')):
  data=page.evaluate((P/'sheet.js').read_text(),z)
  name='%02d-%s.png'%(i,z) if z else 'WORLD_4_REBUILD.png'
  (dest/name).write_bytes(base64.b64decode(data));print(name,len(data),flush=True)
