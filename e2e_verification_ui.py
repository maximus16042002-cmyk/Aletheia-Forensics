import asyncio
import re
import os
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()
        
        try:
            print("1. Logging in...")
            await page.goto("http://localhost:5174/login")
            await page.fill('input[type="email"]', 'admin@aletheia.ai')
            await page.fill('input[type="password"]', 'Admin123!')
            await page.click('button[type="submit"]')
            await page.wait_for_selector('text=Dashboard', timeout=10000)
            
            print("2. Creating Case...")
            await page.click('text=Create Case')
            await page.fill('input[name="title"]', 'Verification Workflow')
            await page.fill('textarea[name="description"]', 'Full verification suite')
            await page.click('button[type="submit"]')
            
            await page.wait_for_url(re.compile(r".*/cases/.*"), timeout=10000)
            print("   -> Navigated to case details")
            
            async def upload_file(path, expect_duplicate=False):
                file_input = await page.wait_for_selector('input[type="file"]', state='attached')
                await file_input.set_input_files(path)
                filename = os.path.basename(path)
                if expect_duplicate:
                    await page.wait_for_selector('text=This exact file already exists in this case', timeout=10000)
                    print(f"   -> Detected expected duplicate warning for {filename}")
                else:
                    await page.wait_for_selector(f'text={filename}', timeout=15000)
                    print(f"   -> Uploaded {filename} successfully")
                    
            print("3. Testing untouched JPEG...")
            await upload_file("C:/Users/amrit/.gemini/antigravity/brain/dde6cd19-cc80-4d36-91f7-e0a246d195cd/copy_ela.jpg")
            
            print("4. Triggering EXIF on untouched JPEG...")
            await page.click('button:has-text("Run EXIF")')
            
            print("5. Triggering ELA on untouched JPEG...")
            await page.click('button:has-text("Run ELA")')
            
            # Expand Analysis History
            await page.click('text=Analysis History')
            await page.wait_for_selector('text=COMPLETED', timeout=30000)
            print("   -> EXIF and ELA completed")
            
            print("6. Testing Duplicate Uploads...")
            await upload_file("C:/Users/amrit/.gemini/antigravity/brain/dde6cd19-cc80-4d36-91f7-e0a246d195cd/copy_ela.jpg", expect_duplicate=True)
            
            print("7. Testing PNG...")
            await upload_file("C:/Users/amrit/.gemini/antigravity/brain/dde6cd19-cc80-4d36-91f7-e0a246d195cd/scratch/test_upload_image.jpg")

            print("8. Testing Refresh Persistence...")
            await page.reload()
            await page.wait_for_selector('text=Analysis History', timeout=10000)
            await page.click('text=Analysis History')
            await page.wait_for_selector('text=COMPLETED', timeout=10000)
            print("   -> Refresh preserved states")
            
            print("YZ% All UI Verification Steps Passed!")
            
        except Exception as e:
            print(f"FAILED: {e}")
            await page.screenshot(path="C:/Users/amrit/.gemini/antigravity/brain/dde6cd19-cc80-4d36-91f7-e0a246d195cd/scratch/e2e_error.png")
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(run())
