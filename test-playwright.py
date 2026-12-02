"""Play Sunward Allotment in a real headless Chromium, check for console
errors and network requests, exercise plant/water/harvest/end-day, and
take the 4 real screenshots into screenshots/."""
import json, sys, threading, http.server, functools, time
from playwright.sync_api import sync_playwright

ROOT = "/home/hatch/workspace/makefun/best-gardening-game-repo"
GAME = ROOT + "/game"
SHOTS = ROOT + "/screenshots"
PORT = 8931

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=GAME)
httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, failed, requests = [], [], []

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda r: failed.append(r.url))
    page.on("request", lambda r: requests.append(r.url))

    # --- interactive play test on the plain game ---
    page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
    page.wait_for_timeout(600)
    g = page.evaluate("() => ({day: __game.day, coins: __game.coins, can: __game.can})")
    print("start state:", g)
    # Click seed row 1 (cloudbean, y ~ 116+30+68*1+31=~245?) — use evaluate to find row via layout: seedRowRect(1) y = 116+30+1*68=214, h 62 -> center y 245, x 100
    page.mouse.click(100, 245)  # select cloudbean
    page.mouse.click(336, 214)  # bed (0,0) center: x 248+88=336, y 116+98=214 -> plant
    st = page.evaluate("() => ({crop: __game.plots[0].crop, seeds: __game.seeds.cloudbean, planted: __game.stats.planted})")
    print("after plant:", st)
    assert st["crop"] == "cloudbean" and st["planted"] == 1, "plant failed"
    # Water the same bed (can tool is active; empty bed with can plants first, so click again to water)
    page.mouse.click(336, 214)
    st = page.evaluate("() => ({moisture: __game.plots[0].moisture, can: __game.can, watered: __game.stats.watered})")
    print("after water:", st)
    assert st["watered"] == 1 and st["moisture"] > 0.35, "water failed"
    # End day via Space
    page.keyboard.press("Space")
    page.wait_for_timeout(200)
    st = page.evaluate("() => ({day: __game.day, growth: __game.plots[0].growth, msg: __game.message})")
    print("after end day:", st)
    assert st["day"] == 2 and st["growth"] > 0, "end-day growth failed"
    # Force a ripe crop and harvest it with the hand tool
    page.evaluate("() => { __game.plots[0].growth = 1; __game.tool = 'hand'; }")
    page.mouse.click(336, 214)
    st = page.evaluate("() => ({harvestCount: __game.harvest.cloudbean, harvested: __game.stats.harvested, crop: __game.plots[0].crop})")
    print("after harvest:", st)
    assert st["harvested"] == 1 and st["harvestCount"] == 1, "harvest failed"
    # Sell it: SELL button for cloudbean row 1: harvestRowRect(1) y=116+108+44=268, sell btn x = 1012+8+244-52-? row x=1020,w=244 -> sell x 1020+192=1212..1256, y 275..301
    page.mouse.click(1234, 288)
    st = page.evaluate("() => ({coins: __game.coins, harvestCount: __game.harvest.cloudbean})")
    print("after sell:", st)
    assert st["harvestCount"] == 0 and st["coins"] > 40, "sell failed"
    print("PLAY TEST PASSED")

    # --- screenshots, one per staged shot ---
    for name in ["start", "growth", "harvest", "autumn"]:
        page.goto(f"http://127.0.0.1:{PORT}/index.html?shot={name}&seed=20261201", wait_until="networkidle")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/{'1234'[['start','growth','harvest','autumn'].index(name)]}-{name}.jpg", quality=82)
        st = page.evaluate("() => ({day: __game.day, weather: __game.weather, demand: __game.demand})")
        print("shot", name, st)

    print("CONSOLE ERRORS:", json.dumps(errors))
    print("FAILED REQUESTS:", json.dumps(failed))
    print("ALL REQUESTS:", len(requests), json.dumps(requests))
    browser.close()

httpd.shutdown()
sys.exit(1 if errors or failed else 0)
