import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import { Wallet, Plus, X, DollarSign } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const Accounts = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [creating, setCreating] = useState(false);
  const [depositing, setDepositing] = useState(false);
  const [newAccountType, setNewAccountType] = useState('CHECKING');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/accounts`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      setAccounts(response.data);
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async () => {
    setCreating(true);
    setError('');
    
    try {
      await axios.post(`${API_URL}/api/accounts`, 
        { accountType: newAccountType, currency: 'USD' },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setSuccess('Account created successfully!');
      setShowModal(false);
      fetchAccounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create account');
    } finally {
      setCreating(false);
    }
  };

  const handleDeposit = async () => {
    if (!selectedAccount || !depositAmount) return;
    setDepositing(true);
    setError('');
    
    try {
      await axios.post(`${API_URL}/api/accounts/${selectedAccount.accountNumber}/deposit`,
        { amount: parseFloat(depositAmount) },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setSuccess(`$${depositAmount} deposited successfully!`);
      setShowDepositModal(false);
      setDepositAmount('');
      setSelectedAccount(null);
      fetchAccounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deposit');
    } finally {
      setDepositing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const accountTypes = [
    { value: 'CHECKING', label: 'Checking Account', description: 'For everyday transactions' },
    { value: 'SAVINGS', label: 'Savings Account', description: 'Earn interest on your savings' },
    { value: 'TRADING', label: 'Trading Account', description: 'For investment activities' }
  ];

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-[#163329] mb-2" data-testid="accounts-title">
            Your Accounts
          </h1>
          <p className="text-[#5C6A63]">Manage your bank accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          data-testid="create-account-button"
          className="flex items-center gap-2 px-4 py-2 bg-[#1A362D] text-white rounded-md hover:bg-[#254D40] transition-all"
        >
          <Plus className="w-4 h-4" />
          New Account
        </button>
      </div>

      {/* Success message */}
      {success && (
        <div className="mb-6 p-4 bg-[#2D6B4F]/10 border border-[#2D6B4F]/30 rounded-lg text-[#2D6B4F]">
          {success}
        </div>
      )}

      {/* Accounts Grid */}
      {loading ? (
        <div className="text-center py-12 text-[#5C6A63]">Loading accounts...</div>
      ) : accounts.length === 0 ? (
        <div className="bg-white border border-[#E4E6E1] rounded-lg p-12 text-center">
          <Wallet className="w-16 h-16 text-[#8A9A92] mx-auto mb-4" />
          <h3 className="font-serif text-xl text-[#163329] mb-2">No accounts yet</h3>
          <p className="text-[#5C6A63] mb-6">Create your first account to get started</p>
          <button
            onClick={() => setShowModal(true)}
            data-testid="create-first-account"
            className="px-6 py-3 bg-[#1A362D] text-white rounded-md hover:bg-[#254D40] transition-all"
          >
            Create Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts.map((account) => (
            <div
              key={account.id}
              data-testid={`account-item-${account.accountNumber}`}
              className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden hover:shadow-md transition-all"
            >
              <div 
                className="h-24 relative"
                style={{
                  backgroundImage: 'url(https://static.prod-images.emergentagent.com/jobs/842dcd6d-afba-4773-ab91-c4748d0fb959/images/fd3902818c901d4b5e2124eb90c5428facf1398aec778a942439627bba1192cc.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="absolute inset-0 bg-[#1A362D]/60 flex items-center justify-center">
                  <span className="text-white/80 text-sm font-mono">{account.accountNumber}</span>
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    account.accountType === 'CHECKING' ? 'bg-[#1A362D]/10 text-[#1A362D]' :
                    account.accountType === 'SAVINGS' ? 'bg-[#2D6B4F]/10 text-[#2D6B4F]' :
                    'bg-[#C46B5A]/10 text-[#C46B5A]'
                  }`}>
                    {account.accountType}
                  </span>
                  <span className="text-xs text-[#8A9A92]">{account.currency}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm text-[#5C6A63] mb-1">Balance</p>
                  <p 
                    className="font-mono text-2xl text-[#163329]"
                    data-testid={`balance-${account.accountNumber}`}
                  >
                    {formatCurrency(account.balance)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedAccount(account);
                    setShowDepositModal(true);
                  }}
                  data-testid={`deposit-${account.accountNumber}`}
                  className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#2D6B4F]/10 text-[#2D6B4F] rounded-md hover:bg-[#2D6B4F]/20 transition-all text-sm font-medium"
                >
                  <DollarSign className="w-4 h-4" />
                  Deposit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Account Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-[#E4E6E1]">
              <h3 className="font-serif text-xl text-[#163329]">Create New Account</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#8A9A92] hover:text-[#163329]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div className="mb-4 p-3 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 rounded-lg text-[#9E2A2B] text-sm">
                  {error}
                </div>
              )}

              <p className="text-sm text-[#5C6A63] mb-4">Select the type of account you want to create</p>
              
              <div className="space-y-3">
                {accountTypes.map(({ value, label, description }) => (
                  <label
                    key={value}
                    className={`block p-4 border rounded-lg cursor-pointer transition-all ${
                      newAccountType === value
                        ? 'border-[#1A362D] bg-[#1A362D]/5'
                        : 'border-[#E4E6E1] hover:border-[#1A362D]/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={value}
                      checked={newAccountType === value}
                      onChange={(e) => setNewAccountType(e.target.value)}
                      className="sr-only"
                      data-testid={`account-type-${value.toLowerCase()}`}
                    />
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-[#163329]">{label}</p>
                        <p className="text-sm text-[#5C6A63]">{description}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 ${
                        newAccountType === value
                          ? 'border-[#1A362D] bg-[#1A362D]'
                          : 'border-[#E4E6E1]'
                      }`}>
                        {newAccountType === value && (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-white" />
                          </div>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-[#E4E6E1]">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-[#E4E6E1] text-[#163329] rounded-md hover:bg-[#F0F2EC] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={createAccount}
                disabled={creating}
                data-testid="confirm-create-account"
                className="flex-1 px-4 py-2 bg-[#1A362D] text-white rounded-md hover:bg-[#254D40] transition-all disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {showDepositModal && selectedAccount && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-[#E4E6E1]">
              <h3 className="font-serif text-xl text-[#163329]">Deposit Funds</h3>
              <button
                onClick={() => {
                  setShowDepositModal(false);
                  setSelectedAccount(null);
                  setDepositAmount('');
                }}
                className="text-[#8A9A92] hover:text-[#163329]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div className="mb-4 p-3 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 rounded-lg text-[#9E2A2B] text-sm">
                  {error}
                </div>
              )}

              <div className="bg-[#F0F2EC] rounded-lg p-4 mb-6">
                <p className="text-sm text-[#5C6A63] mb-1">Depositing to</p>
                <p className="font-mono text-[#163329]">{selectedAccount.accountNumber}</p>
                <p className="text-xs text-[#8A9A92] mt-1">{selectedAccount.accountType}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  Amount (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9A92]">$</span>
                  <input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="0.00"
                    min="0.01"
                    step="0.01"
                    data-testid="deposit-amount-input"
                    className="w-full pl-8 pr-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] font-mono focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-[#E4E6E1]">
              <button
                onClick={() => {
                  setShowDepositModal(false);
                  setSelectedAccount(null);
                  setDepositAmount('');
                }}
                className="flex-1 px-4 py-2 border border-[#E4E6E1] text-[#163329] rounded-md hover:bg-[#F0F2EC] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeposit}
                disabled={depositing || !depositAmount}
                data-testid="confirm-deposit"
                className="flex-1 px-4 py-2 bg-[#2D6B4F] text-white rounded-md hover:bg-[#2D6B4F]/90 transition-all disabled:opacity-50"
              >
                {depositing ? 'Depositing...' : 'Deposit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Accounts;
