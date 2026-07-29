import urllib.request
import json
import time

base_url = 'https://aletheia-forensics-production.up.railway.app'

print("--- Login ---")
req = urllib.request.Request(
    f'{base_url}/api/v1/auth/login', 
    data=json.dumps({'email': 'admin@aletheia.ai', 'password': 'Admin123!'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)
res = urllib.request.urlopen(req)
token = json.loads(res.read())['access_token']
headers = {'Authorization': f'Bearer {token}'}

print("\n--- Get Latest Case & Evidence ---")
cases_req = urllib.request.Request(f'{base_url}/api/v1/cases', headers=headers)
cases_res = urllib.request.urlopen(cases_req)
cases = json.loads(cases_res.read())
case_id = cases[0]['id']

evidence_req = urllib.request.Request(f'{base_url}/api/v1/cases/{case_id}/evidence', headers=headers)
evidence_res = urllib.request.urlopen(evidence_req)
evidence_list = json.loads(evidence_res.read())['evidence']
evidence_id = evidence_list[0]['id']

print("\n--- Check Analysis Results ---")
analysis_req = urllib.request.Request(f'{base_url}/api/v1/cases/{case_id}/evidence/{evidence_id}/analysis', headers=headers)
analysis_res = urllib.request.urlopen(analysis_req)
results = json.loads(analysis_res.read())

for r in results:
    print(f"Type: {r['analysis_type']}, Status: {r['status']}")
    if r['status'] == 'FAILED':
        print(f"Error: {r.get('error_message')}")
