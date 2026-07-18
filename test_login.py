import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        try:
            await page.goto('http://localhost:5174/login')
            await page.fill('input[type="email"]', 'admin@aletheia.ai')
            await page.fill('input[type="password"]', 'Admin123!')
            await page.click('button[type="submit"]')
            await page.wait_for_timeout(2000)
            await page.screenshot(path='d:/CDX/after_login.png')
            print("Login test complete")
        finally:
            await browser.close()
asyncio.run(main())
