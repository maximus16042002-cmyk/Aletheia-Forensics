import httpx
import asyncio

async def main():
    async with httpx.AsyncClient() as client:
        res = await client.post("http://localhost:8000/api/v1/auth/login", json={"email": "admin@aletheia.ai", "password": "Admin123!"})
        print(res.status_code)
        print(res.text)

asyncio.run(main())
