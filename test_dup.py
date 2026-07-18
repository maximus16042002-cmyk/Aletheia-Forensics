import httpx
import os
from dotenv import load_dotenv

load_dotenv('d:/CDX/backend/.env')
res = httpx.post(
    f"{os.environ['SUPABASE_PROJECT_URL']}/storage/v1/object/forensics/test/test_dup.txt",
    headers={
        'Authorization': f"Bearer {os.environ['SUPABASE_SERVICE_ROLE_KEY']}",
        'apikey': os.environ['SUPABASE_SERVICE_ROLE_KEY']
    },
    content=b'123'
)
print("1st", res.status_code, res.text)
res2 = httpx.post(
    f"{os.environ['SUPABASE_PROJECT_URL']}/storage/v1/object/forensics/test/test_dup.txt",
    headers={
        'Authorization': f"Bearer {os.environ['SUPABASE_SERVICE_ROLE_KEY']}",
        'apikey': os.environ['SUPABASE_SERVICE_ROLE_KEY']
    },
    content=b'123'
)
print("2nd", res2.status_code, res2.text)
