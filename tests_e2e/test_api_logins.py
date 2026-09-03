import urllib.request, json

for email in ['officer.test@civicsaathi.gov.in', 'provider.test@civicsaathi.gov.in', 'analyst.test@civicsaathi.gov.in', 'admin.test@civicsaathi.gov.in']:
    req = urllib.request.Request(
        'http://localhost:8000/api/v1/auth/login',
        data=json.dumps({'email': email, 'password': 'TestPass123!'}).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req) as res:
            data = json.loads(res.read().decode())
            u = data['data']['user']
            print(f"SUCCESS: {email} -> role={u.get('role')}, status={u.get('status')}, mustChange={u.get('mustChangePassword')}")
    except Exception as e:
        print(f"FAILED: {email} -> {e}")
