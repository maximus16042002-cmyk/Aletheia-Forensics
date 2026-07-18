import httpx
import asyncio

async def main():
    async with httpx.AsyncClient() as client:
        res = await client.post("http://localhost:8000/api/v1/auth/login", json={"email": "admin@aletheia.ai", "password": "Admin123!"})
        token = res.json()["access_token"]
        
        # We need an existing case ID. Let's just create one.
        res2 = await client.post("http://localhost:8000/api/v1/cases", headers={"Authorization": f"Bearer {token}"}, json={"title": "Test Case", "description": "Test"})
        case_id = res2.json()["id"]
        
        # Upload a file
        files = {'file': ('test.txt', b'hello world', 'text/plain')}
        res3 = await client.post(f"http://localhost:8000/api/v1/cases/{case_id}/evidence", headers={"Authorization": f"Bearer {token}"}, files=files)
        print("1st upload:", res3.status_code)
        
        # Upload the same file again
        files = {'file': ('test.txt', b'hello world', 'text/plain')}
        res4 = await client.post(f"http://localhost:8000/api/v1/cases/{case_id}/evidence", headers={"Authorization": f"Bearer {token}"}, files=files)
        print("2nd upload:", res4.status_code, res4.text)

asyncio.run(main())
