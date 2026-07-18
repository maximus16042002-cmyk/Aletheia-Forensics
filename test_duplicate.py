import asyncio
import httpx
from app.core.config import settings

async def main():
    headers = {
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "apikey": settings.supabase_service_role_key
    }
    # upload dummy file
    res1 = httpx.post(f"{settings.supabase_url}/storage/v1/object/forensics/test/test_dup.txt", headers=headers, content=b"123")
    print("res1", res1.status_code, res1.text)
    # upload again
    res2 = httpx.post(f"{settings.supabase_url}/storage/v1/object/forensics/test/test_dup.txt", headers=headers, content=b"123")
    print("res2", res2.status_code, res2.text)

asyncio.run(main())
