"""Run with CHROME_PATH set to Chromium. No server, network, account or game storage."""
import os,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]/'docs'
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
d=json.loads((base/'WORLD_4_REBUILD.json').read_text())
src=(base/'WORLD_4_REBUILD_ATLAS.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--disable-gpu','--disable-dev-shm-usage'])
 errors=[];calls=[]
 for mobile in [False,True]:
  page=b.new_page(viewport={'width':393 if mobile else 1490,'height':852 if mobile else 960},has_touch=mobile,is_mobile=mobile,device_scale_factor=2 if mobile else 1)
  page.set_default_timeout(5000);page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:calls.append(r.url) if r.url!=src else None)
  ev=page.evaluate;loc=page.locator
  page.goto(src);page.wait_for_timeout(250)
  def shot(n):
   page.wait_for_timeout(130);page.screenshot(path=out/(n+'.png'))
  def seek(i):
   loc('#q').fill(i);loc('#q').press('Enter')
   assert ev('selected')==i
  assert ev('JSON.stringify(D.meta)') and ev('scopeRooms.length')==250
  assert ev('document.documentElement.scrollWidth<=innerWidth')
  if not mobile:shot('01-world')
  loc('#base').click();assert ev('scopeRooms.length')==169
  loc('#plan').click()
  loc('#safe').click();loc('#q').fill('x_stage');assert not loc('#hits button').count()
  assert not ev("scopeRooms.some(r=>r.secret)")
  loc('#q').fill('');loc('#safe').click()
  for i in range(8):
   l=loc('#layers button').nth(i);l.click()
   assert ev('scopeRooms.filter(matches).length')>0
   assert len(ev('[...layersOn]'))==1
   l.click()
  loc('#reach').click();assert ev('available.size')==10
  loc('#choices button').nth(0).click();assert ev('available.size')>10
  loc('#choices button').nth(1).click();loc('#choices button').nth(2).click()
  if mobile:shot('04-mobile-access')
  loc('#choices button').last.click();assert ev('available.size')==250
  loc('#reach').click()
  loc('#zone').select_option('lake');page.wait_for_timeout(120)
  if not mobile:shot('02-lake')
  if mobile:
   seek('k_sharif_arch');page.wait_for_timeout(170);assert loc('#body .full').count()>=4
   shot('05-mobile-room');loc('#shrink').click()
   loc('#zone').select_option('');page.wait_for_timeout(110)
   cdp=page.context.new_cdp_session(page)
   def touch(t,points):
    cdp.send('Input.dispatchTouchEvent',dict(type=t,touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(points)]))
   k=ev('K');touch('touchStart',[(145,440),(238,440)])
   for i in range(1,10):touch('touchMove',[(145-7*i,440),(238+7*i,440)])
   touch('touchEnd',[]);page.wait_for_timeout(160);assert ev('K')>k*1.6,(ev('K'),k)
   loc('#fit').tap();loc('#mobileOpen').tap();loc('#overview').tap();loc('#body .primary').tap()
   for i in range(1,5):loc('#next').tap()
   assert ev('selected')=='c_shrine'
   shot('06-mobile-walk')
  else:
   loc('#q').fill('Сапожная Шарифа');loc('#hits button').first.click()
   assert ev('selected')=='k_sharif_shop'
   loc('#body .full').first.click();assert ev('selected')=='k_sharif_arch'
   assert ev("new Set(edges(R[selected]).filter(e=>e.b=='k_sharif_shop').map(e=>e.entryId)).size")==2
   seek('l_crown');shot('03-crown')
   loc('#zone').select_option('');page.wait_for_timeout(80)
   k=ev('K');page.mouse.move(400,480);page.mouse.wheel(0,-230);page.wait_for_timeout(170);assert ev('K')>k
   x=ev('X');page.mouse.down();page.mouse.move(475,448,steps=5);page.mouse.up();assert ev('X')>x+65
   loc('#fit').click()
   x,y=ev("()=>{let a=worldLabels.find(l=>l.z=='ruins'),c=C.getBoundingClientRect();return [c.left+a.x+3,c.top+a.y+4]}")
   page.mouse.click(x,y);assert ev('zone')=='ruins'
   x,y=ev("()=>{let [x,y]=center(R.r_shrine),c=C.getBoundingClientRect();return [c.left+sx(x),c.top+sy(y)]}")
   page.mouse.click(x,y);assert ev('selected')=='r_shrine'
   loc('#zone').select_option('');loc('#overview').click()
   loc('#body .item').nth(3).click();shot('07-ridge')
   loc('#overview').click();loc('#body .primary').first.click()
   for i,s in enumerate(d['walk']):
    if i:loc('#next').click()
    assert ev('[step,selected]')==[i,s['room']],(i,ev('selected'))
    if s['room']=='h_throne':assert 'ending:duty' in loc('#body').inner_text()
   loc('#next').click();assert ev('mode')=='world'
   print('All',len(d['walk']),'steps OK',flush=True)
  page.close()
 assert not errors and not calls,(errors,calls)
 print('393 × 852 and 1490 × 960 OK, no external requests or script errors')
