import requests
import json

# Test high-value transfer to trigger 2FA
base_url = "https://fintech-acid.preview.emergentagent.com"

# Login first
login_response = requests.post(f"{base_url}/api/auth/login", json={
    "email": "admin@vaultcore.com",
    "password": "Admin@VaultCore123"
})

if login_response.status_code == 200:
    token = login_response.json()['accessToken']
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    
    # Test high-value transfer (>$10,000)
    transfer_response = requests.post(f"{base_url}/api/transfers", json={
        "fromAccountNumber": "VC62898796976677",  # Account with $37,600
        "toAccountNumber": "VC57877907528247",    # Account with $12,000
        "amount": 15000.0,
        "description": "High-value test transfer for 2FA"
    }, headers=headers)
    
    print(f"Transfer Response Status: {transfer_response.status_code}")
    print(f"Transfer Response: {json.dumps(transfer_response.json(), indent=2)}")
    
    if transfer_response.status_code == 200:
        response_data = transfer_response.json()
        if response_data.get('requiresVerification'):
            print(f"\n✅ 2FA triggered successfully!")
            print(f"Transaction ID: {response_data.get('transactionId')}")
            print(f"Verification Message: {response_data.get('verificationMessage')}")
            print("\n🔍 Check backend logs for verification code...")
        else:
            print("❌ 2FA was not triggered for high-value transfer")
else:
    print(f"❌ Login failed: {login_response.status_code}")