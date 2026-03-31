import requests
import json

# Test 2FA verification
base_url = "https://fintech-acid.preview.emergentagent.com"

# Login first
login_response = requests.post(f"{base_url}/api/auth/login", json={
    "email": "admin@vaultcore.com",
    "password": "Admin@VaultCore123"
})

if login_response.status_code == 200:
    token = login_response.json()['accessToken']
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    
    # Verify the transfer with the code from logs
    verify_response = requests.post(f"{base_url}/api/transfers/verify", json={
        "transactionId": "eb948434-64e3-49e5-983b-ad043d23e3da",
        "verificationCode": "449512"
    }, headers=headers)
    
    print(f"Verification Response Status: {verify_response.status_code}")
    print(f"Verification Response: {json.dumps(verify_response.json(), indent=2)}")
    
    if verify_response.status_code == 200:
        print("✅ 2FA verification successful!")
    else:
        print("❌ 2FA verification failed")
else:
    print(f"❌ Login failed: {login_response.status_code}")