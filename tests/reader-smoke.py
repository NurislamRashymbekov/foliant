from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
html=(root/'demo.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for width,sandbox in [(713,True),(390,True),(1440,False)]:
  pg=b.new_page(viewport={'width':width,'height':920});pg.set_default_timeout(6000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  if sandbox:
   pg.route("https://preview.test/", lambda route: route.fulfill(content_type="text/html", body="<!doctype html><title>Preview</title>"))
   pg.goto("https://preview.test/")
   pg.set_content('<iframe sandbox="allow-scripts" style="width:100%;height:900px;border:0"></iframe>');pg.locator('iframe').evaluate('(f,h)=>f.srcdoc=h',html);f=pg.frame_locator('iframe')
  else:
   pg.set_content(html);f=pg
  def click(s):f.locator(s).first.click()
  f.locator('.hero').wait_for();click('header a[data-route="/login"]');click('[data-action=demo-student]');f.locator('#password-form').wait_for()
  # Navigate through real book links, not artificial direct reader mount.
  if f.locator("[data-action=menu]").is_visible():click('[data-action=menu]')
  click('header a[data-route="/books"]');f.locator('.book-card').first.wait_for();click('.book-card .cover-link');f.get_by_role('link',name='Читать онлайн').click();img=f.locator('.reader-paper .reader-text');img.wait_for();assert len(img.inner_text())>150;assert f.locator('.reader-count').inner_text()=='из 4';assert f.locator('[data-reader=prev]').is_disabled();assert f.locator('.reader-shell iframe').count()==0
  click('[data-reader=next]');assert '2 / 4' in img.locator('.reader-kicker').inner_text();click('[data-reader=in]');assert f.locator('.reader-zoom').inner_text()=='125%';click('[data-reader=fit]');assert f.locator('.reader-zoom').inner_text()=='100%';f.locator('#reader-page').fill('4');f.locator('#reader-page').press('Enter');assert '4 / 4' in img.locator('.reader-kicker').inner_text();assert f.locator('[data-reader=next]').is_disabled();click('[data-reader=prev]');assert '3 / 4' in img.locator('.reader-kicker').inner_text();click('.reader-heading a[data-route]');f.get_by_role('link',name='Читать онлайн').click();img.wait_for();assert '3 / 4' in img.locator('.reader-kicker').inner_text();assert f.locator('html').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert not errors,errors
  if not sandbox:pg.screenshot(path=str(root/'docs/reader-desktop.png'),full_page=True,animations='disabled')
  print('PASS reader',width,'sandbox' if sandbox else 'normal',flush=True);pg.close()
 b.close()
