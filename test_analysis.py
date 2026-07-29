import urllib.request
import json
import requests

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

print(f"Case ID: {case_id}")
print(f"Evidence ID: {evidence_id}")

print("\n--- Run ELA ---")
r_ela = requests.post(f'{base_url}/api/v1/cases/{case_id}/evidence/{evidence_id}/analyze?analysis_type=ELA', headers=headers)
if r_ela.status_code == 200:
    print("ELA triggered:", r_ela.json())
else:
    print("ELA failed:", r_ela.text)

print("\n--- Run AI_DETECTION ---")
r_ai = requests.post(f'{base_url}/api/v1/cases/{case_id}/evidence/{evidence_id}/analyze?analysis_type=AI_DETECTION', headers=headers)
if r_ai.status_code == 200:
    print("AI_DETECTION triggered:", r_ai.json())
else:
    print("AI_DETECTION failed:", r_ai.text)
