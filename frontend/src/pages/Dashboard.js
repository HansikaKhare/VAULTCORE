import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import { Wallet, TrendingUp, ArrowUpRight, ArrowDownRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const Dashboard = () => {
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const totalBalance = accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-[#163329] mb-2" data-testid="dashboard-title">
          Welcome back, {user?.firstName}
        </h1>
        <p className="text-[#5C6A63]">Here's your financial overview</p>
      </div>

      {/* Total Balance Card */}
      <div 
        className="relative overflow-hidden rounded-xl p-8 mb-8"
        style={{
          backgroundImage: 'url(https://static.prod-images.emergentagent.com/jobs/842dcd6d-afba-4773-ab91-c4748d0fb959/images/fd3902818c901d4b5e2124eb90c5428facf1398aec778a942439627bba1192cc.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="relative z-10">
          <p className="text-white/80 text-sm mb-2 font-sans">Total Balance</p>
          <h2 
            className="font-serif text-5xl text-white tracking-tight"
            data-testid="total-balance"
          >
            {formatCurrency(totalBalance)}
          </h2>
          <p className="text-white/60 mt-2 font-mono text-sm">
            {accounts.length} account{accounts.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <button
          onClick={() => navigate('/transfer')}
          data-testid="quick-transfer-button"
          className="bg-white border border-[#E4E6E1] rounded-lg p-6 text-left hover:shadow-md hover:-translate-y-[2px] transition-all"
        >
          <div className="w-12 h-12 bg-[#1A362D]/10 rounded-lg flex items-center justify-center mb-4">
            <ArrowUpRight className="w-6 h-6 text-[#1A362D]" />
          </div>
          <h3 className="font-medium text-[#163329] mb-1">Send Money</h3>
          <p className="text-sm text-[#5C6A63]">Transfer to another account</p>
        </button>

        <button
          onClick={() => navigate('/accounts')}
          data-testid="quick-accounts-button"
          className="bg-white border border-[#E4E6E1] rounded-lg p-6 text-left hover:shadow-md hover:-translate-y-[2px] transition-all"
        >
          <div className="w-12 h-12 bg-[#C46B5A]/10 rounded-lg flex items-center justify-center mb-4">
            <Plus className="w-6 h-6 text-[#C46B5A]" />
          </div>
          <h3 className="font-medium text-[#163329] mb-1">New Account</h3>
          <p className="text-sm text-[#5C6A63]">Open a new account</p>
        </button>

        <button
          onClick={() => navigate('/history')}
          data-testid="quick-history-button"
          className="bg-white border border-[#E4E6E1] rounded-lg p-6 text-left hover:shadow-md hover:-translate-y-[2px] transition-all"
        >
          <div className="w-12 h-12 bg-[#2D6B4F]/10 rounded-lg flex items-center justify-center mb-4">
            <TrendingUp className="w-6 h-6 text-[#2D6B4F]" />
          </div>
          <h3 className="font-medium text-[#163329] mb-1">View History</h3>
          <p className="text-sm text-[#5C6A63]">See all transactions</p>
        </button>
      </div>

      {/* Accounts List */}
      <div className="bg-white border border-[#E4E6E1] rounded-lg">
        <div className="p-6 border-b border-[#E4E6E1]">
          <h3 className="font-serif text-xl text-[#163329]">Your Accounts</h3>
        </div>
        
        {loading ? (
          <div className="p-6 text-center text-[#5C6A63]">Loading accounts...</div>
        ) : accounts.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet className="w-12 h-12 text-[#8A9A92] mx-auto mb-4" />
            <p className="text-[#5C6A63] mb-4">No accounts yet</p>
            <button
              onClick={() => navigate('/accounts')}
              data-testid="create-first-account-button"
              className="px-6 py-2 bg-[#1A362D] text-white rounded-md hover:bg-[#254D40] transition-all"
            >
              Create Your First Account
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E6E1]">
            {accounts.map((account) => (
              <div 
                key={account.id}
                data-testid={`account-card-${account.accountNumber}`}
                className="p-6 hover:bg-[#F0F2EC] transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      account.accountType === 'CHECKING' ? 'bg-[#1A362D]/10' :
                      account.accountType === 'SAVINGS' ? 'bg-[#2D6B4F]/10' : 'bg-[#C46B5A]/10'
                    }`}>
                      <Wallet className={`w-5 h-5 ${
                        account.accountType === 'CHECKING' ? 'text-[#1A362D]' :
                        account.accountType === 'SAVINGS' ? 'text-[#2D6B4F]' : 'text-[#C46B5A]'
                      }`} />
                    </div>
                    <div>
                      <p className="font-medium text-[#163329]">{account.accountType}</p>
                      <p className="text-sm text-[#8A9A92] font-mono">{account.accountNumber}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p 
                      className="font-mono text-lg text-[#163329]"
                      data-testid={`account-balance-${account.accountNumber}`}
                    >
                      {formatCurrency(account.balance)}
                    </p>
                    <p className="text-xs text-[#8A9A92]">{account.currency}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
