import urllib.request
import json

base_url = 'https://aletheia-forensics-production.up.railway.app'

print("--- Login ---")
req = urllib.request.Request(
    f'{base_url}/api/v1/auth/login', 
    data=json.dumps({'email': 'admin@aletheia.ai', 'password': 'Admin123!'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)
res = urllib.request.urlopen(req)
token = json.loads(res.read())['access_token']
print("Token acquired.")

print("\n--- Create Case ---")
req = urllib.request.Request(
    f'{base_url}/api/v1/cases', 
    data=json.dumps({'title': 'Test Case', 'description': 'Testing endpoints'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'}
)
res = urllib.request.urlopen(req)
case_id = json.loads(res.read())['id']
print(f"Case ID: {case_id}")

print("\n--- Upload Evidence ---")
import requests
with open('test.jpg', 'rb') as f:
    files = {'file': ('test.jpg', f, 'image/jpeg')}
    headers = {'Authorization': f'Bearer {token}'}
    r = requests.post(f'{base_url}/api/v1/cases/{case_id}/evidence', files=files, headers=headers)
    if r.status_code == 201:
        evidence_id = r.json()['id']
        print(f"Evidence ID: {evidence_id}")
    else:
        print("Upload failed:", r.text)
        exit(1)

print("\n--- Run Analysis ---")
r = requests.post(f'{base_url}/api/v1/cases/{case_id}/evidence/{evidence_id}/analyze?analysis_type=EXIF', headers=headers)
if r.status_code == 200:
    print("Analysis triggered:", r.json())
else:
    print("Analysis failed:", r.text)
