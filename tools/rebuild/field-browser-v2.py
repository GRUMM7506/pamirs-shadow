"""Chromium screenshot and touch/keyboard smoke test for the generated offline atlas."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(os.environ.get("ATLAS_SCREENSHOTS", str(ROOT / "atlas-screenshots")))
OUT.mkdir(parents=True, exist_ok=True)
URL = (ROOT / "docs/WORLD_4_EXPEDITION.html").as_uri()
with sync_playwright() as p:
    options = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        options["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**options)
    errors = []
    traffic = []
    def page_for(**kw):
        page = browser.new_page(offline=True, accept_downloads=True, **kw)
        page.set_default_timeout(6000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: traffic.append(r.url) if r.url.startswith(("http:", "https:")) else None)
        page.goto(URL)
        return page

    wide = page_for(viewport={"width":1480, "height":990})
    expect(wide.locator("#body h2")).to_contain_text("Слышно до города")
    wide.screenshot(path=OUT / "01-world.png")
    wide.locator("#landmarks").click()
    expect(wide.locator("#brief-metrics")).to_contain_text("50 ориентира")
    wide.screenshot(path=OUT / "02-landmarks.png")
    wide.locator("#zone").select_option("lake")
    wide.screenshot(path=OUT / "03-lake.png")
    wide.locator("#q").fill("Lower Pier")
    wide.locator("#hits button").first.click()
    expect(wide.locator("#body h2")).to_contain_text("Пирс")
    expect(wide.locator(".compare-plans")).to_contain_text("Проект")
    expect(wide.locator("#body")).not_to_contain_text("девятую строку")
    wide.screenshot(path=OUT / "04-pier.png")
    wide.locator("#base").click()
    expect(wide.locator("#body")).to_contain_text("1 × 1")
    wide.locator("#plan").click()
    expect(wide.locator("#body")).to_contain_text("4 × 2")
    wide.locator("#map").focus()
    start = wide.evaluate("X")
    wide.keyboard.press("ArrowLeft")
    assert wide.evaluate("X") > start
    with wide.expect_download() as download:
        wide.locator("#print").click()
    assert download.value.suggested_filename.endswith(".png")
    wide.evaluate("region('')")
    wide.get_by_role("button", name="Пройти путь с Крыш", exact=False).click()
    expect(wide.locator("#tour")).to_contain_text("1 / 170")
    wide.locator("#next").click()
    expect(wide.locator("#tour")).to_contain_text("2 / 170")

    phone = page_for(viewport={"width":393, "height":852}, device_scale_factor=2, is_mobile=True, has_touch=True)
    phone.locator("#zone").select_option("lake")
    canvas = phone.locator("#map").bounding_box()
    cdp = phone.context.new_cdp_session(phone)
    def touch(typ, pts):
        cdp.send("Input.dispatchTouchEvent", {"type":typ,"touchPoints":[{"x":x,"y":y,"id":i} for i,(x,y) in enumerate(pts)]})
    x=canvas["width"]/2; y=canvas["y"]+canvas["height"]/2
    start = phone.evaluate("K")
    touch("touchStart",[(x-31,y),(x+31,y)])
    touch("touchMove",[(x-72,y),(x+72,y)])
    touch("touchEnd",[])
    assert phone.evaluate("K") > start*1.5 and phone.evaluate("selected")=="" 
    phone.locator("#safe").tap()
    phone.locator("#q").fill("Second Moon")
    expect(phone.locator("#hits")).to_contain_text("Совпадений нет")
    phone.locator("#safe").tap()
    phone.locator("#q").fill("Second Moon")
    expect(phone.locator("#hits button")).to_have_count(1)
    phone.locator("#q").fill("")
    phone.locator("#free").tap()
    phone.evaluate("""()=>{trip.at='l_pier';trip.seen=new Set(['l_pier']);trip.trail=['l_pier'];panel();}""")
    phone.get_by_role("button",name="EN",exact=True).tap()
    expect(phone.locator("#body h2")).to_have_text("Lower Pier")
    phone.get_by_role("button",name="Inspect seam").tap()
    expect(phone.locator(".locked",has_text="Second Moon")).to_be_visible()
    phone.evaluate("trip.keys.add('ab:swim');panel()")
    phone.get_by_role("button",name="Second Moon",exact=False).tap()
    expect(phone.locator("#body h2")).to_have_text("Second Moon")
    phone.get_by_role("button",name="Inspect seam").tap()
    expect(phone.locator(".locked",has_text="Reeds")).to_be_visible()
    phone.screenshot(path=OUT / "05-mobile-secret.png")
    phone.locator("#body button.primary",has_text="pull both ropes").tap()
    phone.get_by_role("button",name="Reeds",exact=False).tap()
    expect(phone.locator("#body h2")).to_have_text("Reeds")
    phone.get_by_role("button",name="Second Moon",exact=False).tap()
    phone.get_by_role("button",name="Lower Pier",exact=False).tap()
    expect(phone.locator("#body h2")).to_have_text("Lower Pier")
    # Use the actual authored Pamir route through the browser; fixture skips the earlier campaign.
    phone.evaluate("openBook('frontiers',4)")
    expect(phone.locator("#body h2")).to_contain_text("Дальше Теневого моста")
    expect(phone.locator("#body")).to_contain_text("Чайхана")
    phone.screenshot(path=OUT / "06-mobile-frontier.png")
    phone.get_by_role("button",name="Подсказка к тайнику",exact=False).tap()
    expect(phone.locator("#body h2")).to_contain_text("Мешок под снеговой бровкой")
    expect(phone.locator("#body")).to_contain_text("60 монет")
    phone.evaluate("openBook('free');en=false;panel()")

    for i in range(len(wide.evaluate('D.ends'))):
        page = phone if i == 4 else wide
        page.evaluate("""i=>{const f=D.ends[i];trip={at:f.trail[0],seen:new Set([f.trail[0]]),keys:new Set(),trail:[f.trail[0]],via:[],look:false};openBook('free');}""", i)
        info = page.evaluate("""i=>{const f=D.ends[i];return {...f,names:f.trail.map(i=>R[i].name),cacheName:R[f.cache].name,ids:D.validation.rim[i]}}""", i)
        road, end = info["names"][1:]
        click = lambda loc: loc.tap() if i == 4 else loc.click()
        locator = lambda key: page.locator(f'#body button[onclick="camp(\'go\',\'{key}\')"]')
        expect(page.locator(".locked",has_text=road)).to_be_visible()
        page.evaluate("keys=>{for(const k of keys)trip.keys.add(k);panel()}", info["need"])
        click(locator(info["ids"]["entry"]))
        expect(page.locator("#body h2")).to_have_text(road)
        expect(page.locator(".locked",has_text=end)).to_be_visible()
        expect(locator(info["ids"]["cache"])).to_have_count(0)
        click(page.get_by_role("button",name="Осмотреть",exact=False))
        click(locator(info["ids"]["cache"]))
        expect(page.locator("#body h2")).to_have_text(info["cacheName"])
        click(page.locator("#body button.primary",has_text="Открыть тайник"))
        expect(page.locator("#body button.primary",has_text="Открыть тайник")).to_have_count(0)
        expect(page.locator("#body")).to_contain_text("Тайник открыт")
        click(page.get_by_role("button",name=road,exact=False))
        expect(page.locator(".locked",has_text=end)).to_be_visible()
        click(page.locator("#body button.primary",has_text="Пройти испытание"))
        click(locator(info["ids"]["outbound"]))
        # Retreat before collecting the final reward; visit again and collect it once.
        click(locator(info["ids"]["return"][0]))
        click(locator(info["ids"]["outbound"]))
        click(page.locator("#body button.primary"))
        expect(page.locator("#body")).to_contain_text("Награда получена")
        expect(page.locator("#body button.primary")).to_have_count(0)
        if i == 4:
            page.screenshot(path=OUT / "07-mobile-teahouse.png")
        for e in info["ids"]["return"]:
            click(locator(e))
        expect(page.locator("#body h2")).to_have_text(info["names"][0])
    wide.evaluate("openBook('frontiers',4)")
    wide.screenshot(path=OUT / "08-pamir-frontier.png")
    wide.locator("#safe").click()
    wide.locator("#q").fill("Мешок под снеговой бровкой")
    expect(wide.locator("#hits")).to_contain_text("Совпадений нет")
    assert not wide.evaluate("scopeRooms.some(r=>r.rim)")
    wide.locator("#safe").click()
    wide.locator("#zone").select_option("city")
    wide.get_by_role("button",name="Душанбе с нуля: до и после",exact=False).click()
    expect(wide.locator("#body h2")).to_have_text("Душанбе с нуля")
    assert wide.evaluate("edges(R.c_roof).map(e=>e.b).join()")=="c_market"
    wide.locator("#base").click()
    assert set(wide.evaluate("edges(R.c_roof).map(e=>e.b)"))=={"c_alley","c_antenna"}
    wide.locator("#plan").click()
    wide.get_by_role("button",name="Душанбе с нуля: до и после",exact=False).click()
    wide.screenshot(path=OUT / "09-city-overview.png")
    wide.get_by_role("button",name="Фонарная петля",exact=True).click()
    assert wide.evaluate("cityTrail")==2
    wide.screenshot(path=OUT / "12-lantern-loop.png")
    wide.get_by_role("button",name="Нижний пандус",exact=True).click()
    expect(wide.locator(".compare-plans")).to_contain_text("До · 1 × 1")
    expect(wide.locator(".compare-plans")).to_contain_text("Проект · 3 × 2")
    wide.locator("#base").click()
    assert wide.evaluate("R.c_rating_ramp.shape.join('/')")=="1"
    assert wide.evaluate("R.c_rating_ramp.rows.length")>0
    assert wide.evaluate("scopeRooms.filter(r=>r.zone==='city').length")==28
    wide.locator("#plan").click()
    assert wide.evaluate("R.c_rating_ramp.shape.join('/')")=="010/111"
    wide.screenshot(path=OUT / "10-city-ramp.png")
    wide.evaluate("""()=>{openBook('free');trip={at:'c_rating_scan',seen:new Set(['c_rating_scan']),keys:new Set(),trail:['c_rating_scan'],via:[],look:false};panel()}""")
    expect(wide.locator(".locked",has_text="Склад табличек")).to_be_visible()
    for start, end, opposite in [
        ("c_rating_scan", "Склад табличек", "Старый турникет"),
        ("c_address_storehouse", "Старый турникет", "Склад табличек"),
    ]:
        wide.evaluate("""room=>{trip.at=room;trip.keys=new Set();trip.seen=new Set([room]);trip.trail=[room];trip.via=[];panel()}""", start)
        for key in ["c_service_bridge_hatch", "c_rating_wheel"]:
            wide.evaluate("key=>{trip.keys=new Set([key]);panel()}", key)
            expect(wide.locator(".locked",has_text=end)).to_be_visible()
            expect(wide.get_by_role("button",name=end,exact=False)).to_have_count(0)
        wide.evaluate("trip.keys.add('c_service_bridge_hatch');panel()")
        wide.get_by_role("button",name=end,exact=False).click()
        expect(wide.locator("#body h2")).to_have_text(end)
        wide.get_by_role("button",name=opposite,exact=False).click()
        expect(wide.locator("#body h2")).to_have_text(opposite)
    phone.evaluate("openBook('frontiers', D.ends.findIndex(r=>r.id==='neon'))")
    expect(phone.locator("#body h2")).to_contain_text("За последней вывеской")
    expect(phone.locator("#body")).to_contain_text("Чайхана над проводами")
    phone.screenshot(path=OUT / "11-city-mobile.png")
    wide.locator("#zone").select_option("")
    wide.get_by_role("button",name="Вся экспедиция · 10 регионов").click()
    expect(wide.locator("#body h2")).to_have_text("Вся экспедиция")
    expect(wide.locator("#body")).to_contain_text("Воздушник фонарщиков")
    wide.screenshot(path=OUT / "13-world-connections.png")
    wide.locator("#paper-button").click()
    expect(wide.locator("#paper figure img")).to_be_visible()
    wide.locator("#paper-close").click()
    expect(wide.locator("#paper")).to_be_hidden()
    # Mobile preview with scripts blocked: map and all region sheets are still readable.
    paper = page_for(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,java_script_enabled=False)
    expect(paper.locator("#paper h1")).to_have_text("Вся карта экспедиции")
    expect(paper.locator("#paper figure img")).to_be_visible()
    expect(paper.locator("#paper details")).to_have_count(10)
    paper.locator("#paper summary").first.tap()
    expect(paper.locator("#paper details").first.locator("img")).to_be_visible()
    paper.screenshot(path=OUT / "14-mobile-no-scripts.png")
    # Canvas can be unavailable even if scripts are allowed; neither case should show blank.
    degraded = browser.new_page(offline=True,viewport={"width":393,"height":852},is_mobile=True)
    degraded.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
    degraded.goto(URL)
    expect(degraded.locator("#paper h1")).to_be_visible()
    expect(degraded.locator("#paper figure img")).to_be_visible()
    expect(degraded.locator("#paper-close")).to_be_hidden()
    assert not errors,errors
    assert not traffic,traffic
    print("PASS: offline desktop+mobile, EN/RU search, true touch pinch, keyboard, secret gates/return, PNG, exact trail; ten reward routes, city before/after and shortcut gate incl. return; static world and 10 sheets with JavaScript blocked or Canvas unavailable.")
    browser.close()
