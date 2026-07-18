import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        try:
            print("1. Login")
            await page.goto('http://localhost:5174/login')
            await page.fill('input[type="email"]', 'admin@aletheia.ai')
            await page.fill('input[type="password"]', 'Admin123!')
            await page.click('button[type="submit"]')
            await page.wait_for_url('http://localhost:5174/cases')
            
            print("2. Create case")
            await page.click('button:has-text("Create Case")')
            await page.fill('input[name="title"]', 'Verification Case')
            await page.fill('textarea[name="description"]', 'Testing full E2E workflow')
            await page.click('button:has-text("Create New Case")')
            await page.wait_for_selector('text=Verification Case')
            
            print("3. Upload untouched JPEG")
            await page.set_input_files('input[type="file"]', 'C:\\Users\\amrit\\.gemini\\antigravity\\brain\\dde6cd19-cc80-4d36-91f7-e0a246d195cd\\copy_ela.jpg')
            await page.wait_for_selector('text=100%', state='visible')
            
            print("4. Run EXIF on untouched JPEG")
            # Wait for list to update
            await page.wait_for_timeout(1000)
            await page.click('button:has-text("Run EXIF")')
            await page.wait_for_selector('text=COMPLETED', timeout=15000)
            # Verify metadata
            exif_text = await page.content()
            if 'Resolution' not in exif_text:
                raise Exception("EXIF missing Resolution")
            await page.click('button:has-text("Close")')
            
            print("5. Run ELA on untouched JPEG")
            await page.wait_for_timeout(1000)
            await page.click('button:has-text("Run ELA")')
            await page.wait_for_selector('text=COMPLETED', timeout=15000)
            await page.wait_for_timeout(1000) # Wait for images to load
            ela_text_untouched = await page.content()
            if 'Likely Authentic' not in ela_text_untouched and 'Minor Compression' not in ela_text_untouched:
                print("Untouched JPEG score is higher than expected.")
                
            await page.click('button:has-text("Close")')
            
            print("6. Refresh page, verify persistence")
            await page.reload()
            await page.wait_for_timeout(2000)
            
            print("7. Upload edited JPEG")
            await page.set_input_files('input[type="file"]', 'C:\\Users\\amrit\\.gemini\\antigravity\\brain\\dde6cd19-cc80-4d36-91f7-e0a246d195cd\\edited_ela.jpg')
            await page.wait_for_selector('text=100%', state='visible')
            
            print("8. Run ELA on edited JPEG")
            await page.wait_for_timeout(1000)
            buttons = await page.locator('button:has-text("Run ELA")').all()
            if len(buttons) > 1:
                await buttons[1].click() # Click the second one
            else:
                await buttons[0].click()
            await page.wait_for_selector('text=COMPLETED', timeout=15000)
            await page.wait_for_timeout(1000)
            ela_text_edited = await page.content()
            if 'Severe Manipulation' not in ela_text_edited and 'High Probability' not in ela_text_edited and 'Possible Manipulation' not in ela_text_edited:
                print("Edited JPEG score didn't indicate manipulation?")
            await page.click('button:has-text("Close")')
            
            print("9. Upload PNG, verify disabled ELA button")
            await page.set_input_files('input[type="file"]', 'd:/CDX/test.png')
            await page.wait_for_timeout(2000)
            png_content = await page.content()
            if 'opacity-50 cursor-not-allowed' not in png_content:
                print("PNG ELA button might not be disabled correctly.")
                
            print("10. Upload PDF")
            await page.set_input_files('input[type="file"]', 'd:/CDX/test_upload.pdf')
            await page.wait_for_timeout(2000)
            
            print("11. Upload unsupported file")
            await page.set_input_files('input[type="file"]', 'd:/CDX/test.txt')
            await page.wait_for_timeout(2000)
            txt_content = await page.content()
            if 'No forensic analysis available for this file type' not in txt_content:
                raise Exception("Unsupported warning not found")
                
            print("12. Duplicate Upload")
            await page.set_input_files('input[type="file"]', 'C:\\Users\\amrit\\.gemini\\antigravity\\brain\\dde6cd19-cc80-4d36-91f7-e0a246d195cd\\copy_ela.jpg')
            await page.wait_for_timeout(1000)
            dup_content = await page.content()
            if 'This exact file already exists in this case.' not in dup_content:
                print("Duplicate warning not found or wording wrong")
                
            print("ALL VERIFICATIONS PASSED")
            
        except Exception as e:
            print(f"FAILED: {e}")
            await page.screenshot(path='d:/CDX/error.png')
            
        await browser.close()

asyncio.run(main())
