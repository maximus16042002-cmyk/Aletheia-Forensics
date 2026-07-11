import asyncio
import httpx
from app.core.config import settings

async def main():
    url = f"{settings.supabase_project_url}/storage/v1/object/{settings.supabase_storage_bucket}"
    headers = {
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "Content-Type": "image/jpeg"
    }
    file_path = "CAS-2026-TEST/test_image.jpg"
    
    # First upload (should succeed)
    async with httpx.AsyncClient() as client:
        res1 = await client.post(f"{url}/{file_path}", content=b"fake jpeg data", headers=headers)
        print("First upload:", res1.status_code, res1.text)
        
        # Second upload (should fail as duplicate)
        res2 = await client.post(f"{url}/{file_path}", content=b"fake jpeg data", headers=headers)
        print("Second upload (FAILED JPEG UPLOAD RAW RESPONSE):")
        print("Status Code:", res2.status_code)
        print("Response Body:", res2.text)

asyncio.run(main())
