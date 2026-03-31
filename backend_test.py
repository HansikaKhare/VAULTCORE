import requests
import sys
import json
from datetime import datetime

class VaultCoreAPITester:
    def __init__(self, base_url="https://fintech-acid.preview.emergentagent.com"):
        self.base_url = base_url
        self.access_token = None
        self.refresh_token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_accounts = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        if self.access_token and 'Authorization' not in test_headers:
            test_headers['Authorization'] = f'Bearer {self.access_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        if data:
            print(f"   Data: {json.dumps(data, indent=2)}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            print(f"   Response Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error Response: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Error Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self, email, password):
        """Test login and get tokens"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "api/auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'accessToken' in response:
            self.access_token = response['accessToken']
            self.refresh_token = response['refreshToken']
            self.user_data = response.get('user', {})
            print(f"   ✅ Login successful for user: {self.user_data.get('email', 'Unknown')}")
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "api/auth/me",
            200
        )
        return success

    def test_create_account(self, account_type, initial_deposit=1000.0):
        """Test creating a new account"""
        success, response = self.run_test(
            f"Create {account_type} Account",
            "POST",
            "api/accounts",
            200,
            data={
                "accountType": account_type,
                "initialDeposit": initial_deposit
            }
        )
        if success and 'accountNumber' in response:
            self.created_accounts.append(response)
            print(f"   ✅ Created account: {response['accountNumber']}")
            return response['accountNumber']
        return None

    def test_get_accounts(self):
        """Test getting user accounts"""
        success, response = self.run_test(
            "Get User Accounts",
            "GET",
            "api/accounts",
            200
        )
        if success and isinstance(response, list):
            print(f"   ✅ Found {len(response)} accounts")
            return response
        return []

    def test_get_account_balance(self, account_number):
        """Test getting account balance"""
        success, response = self.run_test(
            f"Get Account Balance - {account_number}",
            "GET",
            f"api/accounts/{account_number}/balance",
            200
        )
        if success and 'balance' in response:
            print(f"   ✅ Balance: ${response['balance']}")
            return response['balance']
        return None

    def test_transfer_money(self, from_account, to_account, amount, description="Test transfer"):
        """Test money transfer"""
        success, response = self.run_test(
            f"Transfer ${amount} from {from_account} to {to_account}",
            "POST",
            "api/transfers",
            200,
            data={
                "fromAccountNumber": from_account,
                "toAccountNumber": to_account,
                "amount": amount,
                "description": description
            }
        )
        if success:
            if response.get('requiresVerification'):
                print(f"   ⚠️ Transfer requires 2FA verification")
                print(f"   Transaction ID: {response.get('transactionId')}")
                return response.get('transactionId')
            else:
                print(f"   ✅ Transfer completed successfully")
                return True
        return False

    def test_transaction_history(self, account_number):
        """Test getting transaction history"""
        success, response = self.run_test(
            f"Get Transaction History - {account_number}",
            "GET",
            f"api/transfers/history/{account_number}",
            200
        )
        if success and 'content' in response:
            transactions = response['content']
            print(f"   ✅ Found {len(transactions)} transactions")
            return transactions
        return []

    def test_refresh_token(self):
        """Test token refresh"""
        if not self.refresh_token:
            print("❌ No refresh token available")
            return False
            
        success, response = self.run_test(
            "Refresh Token",
            "POST",
            "api/auth/refresh",
            200,
            data={"refreshToken": self.refresh_token}
        )
        if success and 'accessToken' in response:
            self.access_token = response['accessToken']
            self.refresh_token = response['refreshToken']
            print(f"   ✅ Token refreshed successfully")
            return True
        return False

    def test_verify_transfer(self, transaction_id, verification_code):
        """Test 2FA verification for high-value transfer"""
        success, response = self.run_test(
            f"Verify Transfer - {transaction_id}",
            "POST",
            "api/transfers/verify",
            200,
            data={
                "transactionId": transaction_id,
                "verificationCode": verification_code
            }
        )
        if success:
            print(f"   ✅ 2FA verification successful")
            return True
        return False

    def test_logout(self):
        """Test logout"""
        if not self.refresh_token:
            print("❌ No refresh token available for logout")
            return False
            
        success, response = self.run_test(
            "Logout",
            "POST",
            "api/auth/logout",
            200,
            data={"refreshToken": self.refresh_token}
        )
        if success:
            print(f"   ✅ Logout successful")
            self.access_token = None
            self.refresh_token = None
            return True
        return False

def main():
    print("🚀 Starting VaultCore Financial API Tests")
    print("=" * 50)
    
    # Setup
    tester = VaultCoreAPITester()
    
    # Test credentials from test_credentials.md
    admin_email = "admin@vaultcore.com"
    admin_password = "Admin@VaultCore123"

    # Test 1: Login
    if not tester.test_login(admin_email, admin_password):
        print("❌ Login failed, stopping tests")
        return 1

    # Test 2: Get current user
    tester.test_get_current_user()

    # Test 3: Create accounts
    checking_account = tester.test_create_account("CHECKING", 5000.0)
    savings_account = tester.test_create_account("SAVINGS", 10000.0)

    # Test 4: Get all accounts
    accounts = tester.test_get_accounts()

    # Test 5: Get account balances
    if checking_account:
        tester.test_get_account_balance(checking_account)
    if savings_account:
        tester.test_get_account_balance(savings_account)

    # Test 6: Transfer money using existing funded accounts
    funded_accounts = [acc for acc in accounts if acc['balance'] > 0]
    if len(funded_accounts) >= 2:
        from_account = funded_accounts[0]['accountNumber']
        to_account = funded_accounts[1]['accountNumber']
        
        print(f"\n💰 Testing transfers with funded accounts:")
        print(f"   From: {from_account} (${funded_accounts[0]['balance']})")
        print(f"   To: {to_account} (${funded_accounts[1]['balance']})")
        
        # Test small transfer (should work immediately)
        transfer_result = tester.test_transfer_money(from_account, to_account, 100.0, "Small test transfer")
        
        # Test high-value transfer (should trigger 2FA)
        if funded_accounts[0]['balance'] > 15000:
            print(f"\n🔐 Testing high-value transfer (>$10,000) to trigger 2FA...")
            high_value_result = tester.test_transfer_money(from_account, to_account, 15000.0, "High-value test transfer")
            if isinstance(high_value_result, str):  # Transaction ID returned for 2FA
                print(f"   🔑 2FA required - Transaction ID: {high_value_result}")
                # Note: In real testing, we'd get the verification code from backend logs
                # For now, we'll just verify the 2FA flow was triggered
        
        # Test 7: Get transaction history
        tester.test_transaction_history(from_account)
        tester.test_transaction_history(to_account)
    else:
        print(f"\n⚠️ Not enough funded accounts for transfer testing")
        print(f"   Found {len(funded_accounts)} funded accounts, need at least 2")
        
        # Still test transaction history for any accounts
        if accounts:
            tester.test_transaction_history(accounts[0]['accountNumber'])

    # Test 8: Refresh token
    tester.test_refresh_token()

    # Test 9: Logout
    tester.test_logout()

    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())