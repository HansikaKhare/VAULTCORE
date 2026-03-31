import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const History = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingTx, setLoadingTx] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      fetchTransactions();
    }
  }, [selectedAccount, page]);

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/accounts`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      setAccounts(response.data);
      if (response.data.length > 0) {
        setSelectedAccount(response.data[0].accountNumber);
      }
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    setLoadingTx(true);
    try {
      const response = await axios.get(
        `${API_URL}/api/transfers/history/${selectedAccount}?page=${page}&size=20`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setTransactions(response.data.content || []);
      setTotalPages(response.data.totalPages || 0);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      setTransactions([]);
    } finally {
      setLoadingTx(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-[#163329] mb-2" data-testid="history-title">
          Transaction History
        </h1>
        <p className="text-[#5C6A63]">View your ledger entries</p>
      </div>

      {/* Account Selector */}
      {!loading && accounts.length > 0 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-[#163329] mb-2">
            Select Account
          </label>
          <select
            value={selectedAccount}
            onChange={(e) => {
              setSelectedAccount(e.target.value);
              setPage(0);
            }}
            data-testid="history-account-select"
            className="w-full max-w-md px-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D]"
          >
            {accounts.map(account => (
              <option key={account.id} value={account.accountNumber}>
                {account.accountType} - {account.accountNumber}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Transactions Table */}
      <div className="bg-white border border-[#E4E6E1] rounded-lg overflow-hidden">
        <div className="p-6 border-b border-[#E4E6E1]">
          <h3 className="font-serif text-xl text-[#163329]">Ledger Entries</h3>
        </div>

        {loading || loadingTx ? (
          <div className="p-8 text-center text-[#5C6A63]">Loading transactions...</div>
        ) : accounts.length === 0 ? (
          <div className="p-12 text-center">
            <Search className="w-12 h-12 text-[#8A9A92] mx-auto mb-4" />
            <p className="text-[#5C6A63]">No accounts found</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <Search className="w-12 h-12 text-[#8A9A92] mx-auto mb-4" />
            <p className="text-[#5C6A63]">No transactions for this account</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="transactions-table">
                <thead className="bg-[#F0F2EC]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Reference
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-[#5C6A63] uppercase tracking-wider">
                      Balance After
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6E1]">
                  {transactions.map((tx, index) => (
                    <tr 
                      key={tx.id} 
                      className="hover:bg-[#F0F2EC] transition-all"
                      data-testid={`transaction-row-${index}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#163329]">
                        {formatDate(tx.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          tx.entryType === 'CREDIT' 
                            ? 'bg-[#2D6B4F]/10 text-[#2D6B4F]' 
                            : 'bg-[#9E2A2B]/10 text-[#9E2A2B]'
                        }`}>
                          {tx.entryType === 'CREDIT' ? (
                            <ArrowDownRight className="w-3 h-3" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          {tx.entryType}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-[#5C6A63] max-w-xs truncate">
                        {tx.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-[#8A9A92] font-mono">
                        {tx.referenceNumber}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-right font-mono text-sm ${
                        tx.entryType === 'CREDIT' ? 'text-[#2D6B4F]' : 'text-[#9E2A2B]'
                      }`}>
                        {tx.entryType === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-mono text-sm text-[#163329]">
                        {formatCurrency(tx.balanceAfter)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-[#E4E6E1] flex items-center justify-between">
                <p className="text-sm text-[#5C6A63]">
                  Page {page + 1} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="px-4 py-2 border border-[#E4E6E1] rounded-md text-sm text-[#163329] hover:bg-[#F0F2EC] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="px-4 py-2 border border-[#E4E6E1] rounded-md text-sm text-[#163329] hover:bg-[#F0F2EC] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default History;
