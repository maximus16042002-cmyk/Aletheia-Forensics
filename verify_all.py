import urllib.request
import json
import uuid

base_url = 'https://aletheia-forensics-production.up.railway.app'

print("--- Verifying Login ---")
req = urllib.request.Request(
    f'{base_url}/api/v1/auth/login', 
    data=json.dumps({'email': 'admin@aletheia.ai', 'password': 'Admin123!'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)
res = urllib.request.urlopen(req)
data = json.loads(res.read())
token = data['access_token']
print("Login successful! Token acquired.")

print("\n--- Verifying Upload ---")
# To verify upload, we need multipart/form-data.
# Instead of doing that in raw Python, let's just use requests or httpx if available, or we can use curl.
print("Token:", token[:20] + "...")
