"""Check complete editions through the catalog, including the offline reader."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 920})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto((root / "demo.html").as_uri())
        expect(page.locator(".shelf-book")).to_have_count(4)
        page.locator('header [data-route="/login"]').click()
        page.locator('[data-action="demo-student"]').click()
        expect(page.locator("#password-form")).to_be_visible()
        if page.locator("[data-action=menu]").is_visible():
            page.locator("[data-action=menu]").click()
        page.locator('header [data-route="/books"]').click()
        page.locator("#book-format").select_option("full")
        expect(page.locator(".book-card")).to_have_count(4)
        for title, count, ending in [
            ("Пиковая дама", 31, "княжне Полине"),
            ("Вокруг света за 80 дней", 237, "вокругъ свѣта"),
            ("Гордость и предубеждение", 502, "uniting them"),
            ("Введение в JavaScript", 9, "исходных двух"),
        ]:
            page.get_by_role("link", name=title, exact=True).last.click()
            page.get_by_role("link", name="Читать онлайн").click()
            expect(page.locator(".reader-count")).to_have_text(f"из {count}")
            expect(page.locator(".reader-toc")).to_be_visible()
            assert len(page.locator(".reader-text p").all_inner_texts()) >= 2
            page.locator(".reader-toc").select_option(index=1)
            assert int(page.locator("#reader-page").input_value()) > 1
            page.locator("#reader-page").fill(str(count))
            page.locator("#reader-page").press("Enter")
            expect(page.locator(".reader-text")).to_contain_text(ending)
            expect(page.locator('[data-reader="forward"]')).to_be_disabled()
            page.reload()
            expect(page.locator("#reader-page")).to_have_value(str(count))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator(".reader-heading .text-link").click()
            page.locator('.crumb [data-route="/books"]').click()
            page.locator("#book-format").select_option("full")
        assert not errors, errors
        page.close()
        print(f"PASS editions at {width}px", flush=True)
    browser.close()
