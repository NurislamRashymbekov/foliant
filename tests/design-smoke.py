from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root=Path(__file__).resolve().parents[1]
html=(root/'demo.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for w,h in [(1440,1000),(713,900),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html);page.locator('.hero').wait_for();assert page.locator('.hero-count strong').inner_text()=='19';assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
  if w!=713:page.screenshot(path=str(root/'docs'/('home-desktop.png' if w==1440 else 'home-mobile.png')),full_page=True)
  if w<900:page.locator('[data-action=menu]').click()
  page.locator('header a[data-route="/books"]').click();page.locator('.book-card').first.wait_for();assert page.locator('.result-line strong').inner_text()=='19 книг';assert page.locator('.book-card').count()==8
  if w==1440:page.screenshot(path=str(root/'docs/catalog-desktop.png'),full_page=True)
  page.locator('[data-action=page][data-id="3"]').click();page.wait_for_function('document.querySelectorAll(".book-card").length===3');page.locator('#book-search').fill('Грокаем алгоритмы');page.wait_for_function('document.querySelectorAll(".book-card").length===1 && document.querySelector(".book-title").textContent==="Грокаем алгоритмы"');page.locator('.book-title').click();page.locator('.detail-grid').wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
  page.locator('header a[data-route="/login"]').click();page.locator('#login-form').wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
  if w==390:page.screenshot(path=str(root/'docs/login-mobile.png'),full_page=True)
  page.locator('[data-action=demo-student]').click();page.locator('#password-form').wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
  if w==1440:page.screenshot(path=str(root/'docs/student-desktop.png'),full_page=True)
  page.locator('[data-action=logout]').click();page.locator('.hero').wait_for();page.locator('header a[data-route="/login"]').click();page.locator('[data-action=demo-admin]').click();page.locator('.stats.four').wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
  if w==1440:page.screenshot(path=str(root/'docs/admin-desktop.png'),full_page=True)
  assert not errors,errors;print('PASS',w,'px: 19 books, pagination, search, detail, student and admin, no horizontal overflow',flush=True);page.close()
 b.close()
