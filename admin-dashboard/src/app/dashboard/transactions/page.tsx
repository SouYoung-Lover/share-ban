'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatDate, formatCurrency } from '@/lib/utils';
import { ArrowUpDown, Search, Loader2, Filter, DollarSign } from 'lucide-react';

interface Transaction {
  id: string;
  amount: number;
  status: string;
  payment_method: string | null;
  escrow_release_at: string | null;
  dispute_status: string | null;
  created_at: string;
  buyer: {
    full_name: string;
    email: string;
  } | null;
  seller: {
    full_name: string;
    email: string;
    shop_name: string | null;
  } | null;
  listing: {
    price: number;
    product: {
      name: string;
    } | null;
  } | null;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [totals, setTotals] = useState({ revenue: 0, escrow: 0, refunded: 0, count: 0 });

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetchTransactions();
  }, [statusFilter, sortAsc]);

  const fetchTransactions = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      let query = supabaseAdmin
        .from('orders')
        .select(`
          id, amount, status, payment_method, escrow_release_at, dispute_status, created_at,
          buyer:profiles!buyer_id(full_name, email),
          seller:profiles!seller_id(full_name, email, shop_name),
          listing:listings!listing_id(price, product:products!product_id(name))
        `)
        .order('created_at', { ascending: sortAsc });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Error fetching transactions:', error.message);
      }

      const txns = (data || []) as unknown as Transaction[];
      setTransactions(txns);

      const revenue = txns
        .filter((t) => ['paid', 'completed'].includes(t.status))
        .reduce((sum, t) => sum + parseFloat(String(t.amount)), 0);
      const escrow = txns
        .filter((t) => t.status === 'paid')
        .reduce((sum, t) => sum + parseFloat(String(t.amount)), 0);
      const refunded = txns
        .filter((t) => t.status === 'refunded')
        .reduce((sum, t) => sum + parseFloat(String(t.amount)), 0);

      setTotals({ revenue, escrow, refunded, count: txns.length });
    } catch (err) {
      console.error('Transactions fetch exception:', err);
    } finally {
      clearTimeout(loadingTimeout.current);
      setLoading(false);
    }
  };
  useRefreshOnFocus(fetchTransactions);
  const filteredTransactions = transactions.filter((txn) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      txn.id.toLowerCase().includes(q) ||
      txn.buyer?.full_name?.toLowerCase().includes(q) ||
      txn.buyer?.email?.toLowerCase().includes(q) ||
      txn.seller?.full_name?.toLowerCase().includes(q) ||
      txn.seller?.shop_name?.toLowerCase().includes(q) ||
      txn.listing?.product?.name?.toLowerCase().includes(q)
    );
  });

  const statuses = ['all', 'pending', 'paid', 'completed', 'disputed', 'refunded'];

  const statusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'text-yellow-400 bg-yellow-500/10',
      paid: 'text-green-400 bg-green-500/10',
      completed: 'text-blue-400 bg-blue-500/10',
      disputed: 'text-red-400 bg-red-500/10',
      refunded: 'text-gray-400 bg-gray-500/10',
    };
    return colors[status] || 'text-gray-400 bg-gray-500/10';
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
          <DollarSign className="w-6 h-6 text-cyan-400" />
          Transactions
        </h1>
        <p className="text-sm text-[#666] mt-1">Monitor all marketplace transactions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="bg-[#14161d] border border-[#262a32] rounded-lg px-4 py-3">
          <div className="text-xs text-[#666]">Total Transactions</div>
          <div className="text-xl font-bold mt-1 text-white">{totals.count}</div>
        </div>
        <div className="bg-[#14161d] border border-[#262a32] rounded-lg px-4 py-3">
          <div className="text-xs text-[#666]">Total Revenue</div>
          <div className="text-xl font-bold mt-1 text-green-400">{formatCurrency(totals.revenue)}</div>
        </div>
        <div className="bg-[#14161d] border border-[#262a32] rounded-lg px-4 py-3">
          <div className="text-xs text-[#666]">In Escrow</div>
          <div className="text-xl font-bold mt-1 text-orange-400">{formatCurrency(totals.escrow)}</div>
        </div>
        <div className="bg-[#14161d] border border-[#262a32] rounded-lg px-4 py-3">
          <div className="text-xs text-[#666]">Refunded</div>
          <div className="text-xl font-bold mt-1 text-red-400">{formatCurrency(totals.refunded)}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, buyer, seller, or listing..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#14161d] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <div className="flex gap-2 items-center">
          <Filter className="w-4 h-4 text-[#666]" />
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 text-xs rounded-lg transition-colors capitalize ${
                statusFilter === s
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'bg-[#14161d] text-[#888] border border-[#262a32] hover:border-[#33373f]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-[40vh]">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
        </div>
      ) : (
        <div className="bg-[#14161d] border border-[#262a32] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#666] border-b border-[#262a32]">
                <th className="text-left px-5 py-3 font-medium">Order ID</th>
                <th className="text-left px-5 py-3 font-medium">Listing</th>
                <th className="text-left px-5 py-3 font-medium">Buyer</th>
                <th className="text-left px-5 py-3 font-medium">Seller</th>
                <th className="text-left px-5 py-3 font-medium">Amount</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-left px-5 py-3 font-medium">Escrow Until</th>
                <th
                  className="text-left px-5 py-3 font-medium cursor-pointer hover:text-white transition-colors"
                  onClick={() => setSortAsc(!sortAsc)}
                >
                  <span className="flex items-center gap-1">
                    Date <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#666]">
                    No transactions found
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((txn) => (
                  <tr
                    key={txn.id}
                    className="border-b border-[#1a1c24] hover:bg-[#1a1c24] transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-white">
                      #{txn.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-5 py-3 max-w-[180px] truncate text-white">
                      {(txn.listing as any)?.product?.name || '—'}
                    </td>
                    <td className="px-5 py-3 text-white">{txn.buyer?.full_name || '—'}</td>
                    <td className="px-5 py-3 text-white">
                      {txn.seller?.shop_name || txn.seller?.full_name || '—'}
                    </td>
                    <td className="px-5 py-3 font-medium text-white">
                      {formatCurrency(parseFloat(String(txn.amount)))}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusColor(
                          txn.status
                        )}`}
                      >
                        {txn.status}
                      </span>
                      {txn.dispute_status && (
                        <span className="ml-1 text-xs text-red-400">({txn.dispute_status})</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#aaa]">
                      {txn.escrow_release_at ? formatDate(txn.escrow_release_at) : '—'}
                    </td>
                    <td className="px-5 py-3 text-[#aaa]">{formatDate(txn.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
