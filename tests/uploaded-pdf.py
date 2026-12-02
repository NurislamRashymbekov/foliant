"""Verify PDF attachment, reading, and progress in the single-file build."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
pdf = (root / "public/sample.pdf").read_bytes() + b"\n% uploaded fixture\n"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.set_content((root / "demo.html").read_text())
    page.locator('header [data-route="/login"]').click()
    page.get_by_role("button", name="Войти как администратор").click()
    page.locator('aside [data-route="/admin/books"]').click()
    row = page.locator("tbody tr").filter(has_text="Дюна")
    row.get_by_role("button", name="Изменить").click()
    page.locator('input[name=pdf]').set_input_files(
        {"name": "reading.pdf", "mimeType": "application/pdf", "buffer": pdf}
    )
    page.get_by_role("button", name="Сохранить книгу").click()
    expect(page.locator("dialog")).not_to_be_visible()
    page.get_by_role("button", name="Выйти").click()
    page.locator('header [data-route="/login"]').click()
    page.get_by_role("button", name="Войти как студент").click()
    expect(page.locator('#password-form')).to_be_visible()
    page.locator('header [data-route="/books"]').click()
    page.get_by_role("link", name="Дюна", exact=True).click()
    page.get_by_role("link", name="Читать онлайн").click()
    expect(page.locator(".reader-paper canvas")).to_be_visible()
    expect(page.locator(".reader-count")).to_have_text("из 3")
    page.get_by_role("button", name="Следующая страница").click()
    expect(page.locator(".reader-paper canvas")).to_have_attribute("aria-label", "Страница 2 из 3")
    page.get_by_role("button", name="Увеличить масштаб").click()
    expect(page.locator(".reader-zoom")).to_have_text("125%")
    page.locator(".reader-heading a[data-route]").click()
    page.get_by_role("link", name="Читать онлайн").click()
    expect(page.locator(".reader-paper canvas")).to_have_attribute("aria-label", "Страница 2 из 3")
    browser.close()
    print("PASS: uploaded PDF rendered, paged, zoomed and resumed offline")
