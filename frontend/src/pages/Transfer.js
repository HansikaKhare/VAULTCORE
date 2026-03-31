import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import { ArrowRight, AlertTriangle, CheckCircle, Shield } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const Transfer = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [transferring, setTransferring] = useState(false);
  const [formData, setFormData] = useState({
    fromAccountNumber: '',
    toAccountNumber: '',
    amount: '',
    description: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // 2FA Verification
  const [pendingVerification, setPendingVerification] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/accounts`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      setAccounts(response.data);
      if (response.data.length > 0) {
        setFormData(prev => ({ ...prev, fromAccountNumber: response.data[0].accountNumber }));
      }
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setTransferring(true);

    try {
      const response = await axios.post(`${API_URL}/api/transfers`, formData, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (response.data.requiresVerification) {
        setPendingVerification(response.data);
      } else {
        setSuccess(`Transfer of $${formData.amount} completed successfully!`);
        setFormData(prev => ({ ...prev, amount: '', description: '', toAccountNumber: '' }));
        fetchAccounts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Transfer failed');
    } finally {
      setTransferring(false);
    }
  };

  const handleVerification = async (e) => {
    e.preventDefault();
    setVerifying(true);
    setError('');

    try {
      await axios.post(`${API_URL}/api/transfers/verify`, {
        transactionId: pendingVerification.transactionId,
        verificationCode
      }, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      setSuccess(`High-value transfer of $${pendingVerification.amount} completed successfully!`);
      setPendingVerification(null);
      setVerificationCode('');
      setFormData(prev => ({ ...prev, amount: '', description: '', toAccountNumber: '' }));
      fetchAccounts();
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const selectedFromAccount = accounts.find(a => a.accountNumber === formData.fromAccountNumber);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-[#163329] mb-2" data-testid="transfer-title">
          Transfer Money
        </h1>
        <p className="text-[#5C6A63]">Send money between accounts</p>
      </div>

      {/* Success message */}
      {success && (
        <div className="mb-6 p-4 bg-[#2D6B4F]/10 border border-[#2D6B4F]/30 rounded-lg flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-[#2D6B4F]" />
          <span className="text-[#2D6B4F]">{success}</span>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mb-6 p-4 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-[#9E2A2B]" />
          <span className="text-[#9E2A2B]" data-testid="transfer-error">{error}</span>
        </div>
      )}

      {/* 2FA Verification Modal */}
      {pendingVerification && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="p-6 border-b border-[#E4E6E1]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#D4A373]/20 rounded-full flex items-center justify-center">
                  <Shield className="w-6 h-6 text-[#D4A373]" />
                </div>
                <div>
                  <h3 className="font-serif text-xl text-[#163329]">Verification Required</h3>
                  <p className="text-sm text-[#5C6A63]">High-value transaction detected</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="bg-[#F0F2EC] rounded-lg p-4 mb-6">
                <p className="text-sm text-[#5C6A63] mb-2">Transaction Details</p>
                <p className="font-mono text-lg text-[#163329]">{formatCurrency(pendingVerification.amount)}</p>
                <p className="text-sm text-[#8A9A92] mt-1">
                  {pendingVerification.fromAccountNumber} → {pendingVerification.toAccountNumber}
                </p>
              </div>

              <p className="text-sm text-[#5C6A63] mb-4">
                {pendingVerification.verificationMessage}
              </p>
              <p className="text-xs text-[#8A9A92] mb-4 p-3 bg-[#F8F9F5] rounded border border-[#E4E6E1]">
                Check your backend console for the verification code (MOCK 2FA)
              </p>

              <form onSubmit={handleVerification}>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  data-testid="verification-code-input"
                  className="w-full px-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] font-mono text-center text-xl tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                  maxLength={6}
                  required
                />
                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setPendingVerification(null)}
                    className="flex-1 px-4 py-2 border border-[#E4E6E1] text-[#163329] rounded-md hover:bg-[#F0F2EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={verifying || verificationCode.length !== 6}
                    data-testid="verify-transfer-button"
                    className="flex-1 px-4 py-2 bg-[#1A362D] text-white rounded-md hover:bg-[#254D40] disabled:opacity-50"
                  >
                    {verifying ? 'Verifying...' : 'Verify & Send'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="bg-white border border-[#E4E6E1] rounded-lg p-6">
          {loading ? (
            <div className="text-center py-8 text-[#5C6A63]">Loading accounts...</div>
          ) : accounts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-[#5C6A63] mb-4">You need at least one account to make transfers</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* From Account */}
              <div>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  From Account
                </label>
                <select
                  name="fromAccountNumber"
                  value={formData.fromAccountNumber}
                  onChange={handleChange}
                  data-testid="from-account-select"
                  className="w-full px-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                  required
                >
                  {accounts.map(account => (
                    <option key={account.id} value={account.accountNumber}>
                      {account.accountType} - {account.accountNumber} ({formatCurrency(account.balance)})
                    </option>
                  ))}
                </select>
              </div>

              {/* To Account */}
              <div>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  To Account Number
                </label>
                <input
                  type="text"
                  name="toAccountNumber"
                  value={formData.toAccountNumber}
                  onChange={handleChange}
                  placeholder="Enter destination account number"
                  data-testid="to-account-input"
                  className="w-full px-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] font-mono focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                  required
                />
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  Amount (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9A92]">$</span>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0.01"
                    step="0.01"
                    data-testid="amount-input"
                    className="w-full pl-8 pr-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] font-mono focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                    required
                  />
                </div>
                {parseFloat(formData.amount) > 10000 && (
                  <p className="mt-2 text-sm text-[#D4A373] flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    This amount requires 2FA verification
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-[#163329] mb-2">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Enter transfer description"
                  data-testid="description-input"
                  className="w-full px-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
                />
              </div>

              <button
                type="submit"
                disabled={transferring}
                data-testid="transfer-submit-button"
                className="w-full py-3 px-4 bg-[#1A362D] text-white font-medium rounded-md hover:bg-[#254D40] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {transferring ? 'Processing...' : (
                  <>
                    Send Transfer
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Preview */}
        <div className="bg-[#F0F2EC] rounded-lg p-6">
          <h3 className="font-serif text-lg text-[#163329] mb-6">Transfer Preview</h3>
          
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-white rounded-lg p-4 border border-[#E4E6E1]">
                <p className="text-xs text-[#8A9A92] mb-1">FROM</p>
                <p className="font-mono text-sm text-[#163329]">
                  {formData.fromAccountNumber || '---'}
                </p>
                {selectedFromAccount && (
                  <p className="text-xs text-[#5C6A63] mt-1">
                    Balance: {formatCurrency(selectedFromAccount.balance)}
                  </p>
                )}
              </div>
              <ArrowRight className="w-5 h-5 text-[#8A9A92] flex-shrink-0" />
              <div className="flex-1 bg-white rounded-lg p-4 border border-[#E4E6E1]">
                <p className="text-xs text-[#8A9A92] mb-1">TO</p>
                <p className="font-mono text-sm text-[#163329]">
                  {formData.toAccountNumber || '---'}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 border border-[#E4E6E1] text-center">
              <p className="text-xs text-[#8A9A92] mb-2">AMOUNT</p>
              <p className="font-serif text-4xl text-[#163329]">
                {formData.amount ? formatCurrency(formData.amount) : '$0.00'}
              </p>
            </div>

            {formData.description && (
              <div className="bg-white rounded-lg p-4 border border-[#E4E6E1]">
                <p className="text-xs text-[#8A9A92] mb-1">DESCRIPTION</p>
                <p className="text-sm text-[#163329]">{formData.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Transfer;
