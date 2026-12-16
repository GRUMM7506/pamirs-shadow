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
    expect(wide.locator("#brief-metrics")).to_contain_text("22 ориентира")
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
    expect(wide.locator("#tour")).to_contain_text("1 / 168")
    wide.locator("#next").click()
    expect(wide.locator("#tour")).to_contain_text("2 / 168")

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
    assert not errors,errors
    assert not traffic,traffic
    print("PASS: offline desktop+mobile, EN/RU search, true touch pinch, keyboard, secret gates/return, PNG, exact trail; five screenshots.")
    browser.close()
