from playwright.sync_api import sync_playwright
from pathlib import Path
import os
html=(Path(__file__).resolve().parents[1]/'demo.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for sandbox in [True,False]:
  page=b.new_page(viewport={'width':713,'height':900});page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  if sandbox:
   page.route("https://preview.test/", lambda route: route.fulfill(content_type="text/html", body="<!doctype html><title>Preview</title>"))
   page.goto("https://preview.test/")
   page.set_content('<iframe sandbox="allow-scripts" style="width:100%;height:850px"></iframe>');page.locator('iframe').evaluate('(f,h)=>f.srcdoc=h',html);f=page.frame_locator('iframe')
  else: page.set_content(html);f=page
  def click(selector): f.locator(selector).click()
  def wait(selector): f.locator(selector).wait_for()
  def fill(name,value): f.locator('[name='+name+']').fill(value)
  def login(): click('header a[data-route="/login"]');wait('#login-form')
  def logout(): click('[data-action=logout]');wait('.hero')
  wait('.hero');login();click('#login-form [type=submit]');assert f.locator('[name=email]').evaluate('(e)=>!e.validity.valid')
  fill('email','student@foliant.demo');fill('password','wrong');click('#login-form [type=submit]');wait('.form-message:text("Неверный логин")')
  click('[data-action=demo-student]');wait('#password-form');logout();login();click('[data-action=demo-admin]');wait('.stats.four');click('aside a[data-route="/admin/categories"]');click('[data-action=add-category]');fill('name','Sandbox test');click('#category-form button');wait('td:text("Sandbox test")');logout();login();click('a[data-route="/forgot-password"]');click('[data-action=demo-recovery]');click('#forgot-form [type=submit]');wait('.recovery-next:not([hidden])');f.get_by_role('link',name='Перейти к администратору').click();click('[data-action=demo-admin]');wait('[data-action=approve-recovery]');click('[data-action=approve-recovery]');f.locator('[name=verified]').check();click('#approve-recovery-form [type=submit]');wait('.reset-code');code=f.locator('.reset-code').inner_text();f.locator('dialog [data-action=close]').first.click();logout();login();click('a[data-route="/forgot-password"]');click('[data-action=demo-recovery]');click('#forgot-form [type=submit]');f.get_by_role('link',name='Ввести полученный код').click();fill('code',code);fill('newPassword','NewPass123!');fill('confirmPassword','NewPass123!');click('#reset-form [type=submit]');wait('#login-form');fill('password','NewPass123!');f.locator('[name=password]').press('Enter');wait('#password-form');logout();login();click('[data-action=reset-demo]');click('#confirm-action');wait('#login-form');click('[data-action=demo-student]');wait('#password-form');assert not errors,errors;print('PASS', 'sandbox allow-scripts only' if sandbox else 'normal document', 'validation, wrong password, both demo roles, category create, recovery, Enter key, demo reset',flush=True);page.close()
 b.close()
