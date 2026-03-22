'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatCurrency } from '@/lib/utils';
import {
  Users,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  Package,
  Clock,
} from 'lucide-react';

interface Stats {
  totalUsers: number;
  totalSellers: number;
  totalOrders: number;
  totalRevenue: number;
  pendingKyc: number;
  openDisputes: number;
  activeListings: number;
  escrowHeld: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalSellers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingKyc: 0,
    openDisputes: 0,
    activeListings: 0,
    escrowHeld: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      const [
        { count: totalUsers },
        { count: totalSellers },
        { count: totalOrderCount },
        { data: allOrders },
        { data: recentOrdersData },
        { count: pendingKyc },
        { count: openDisputes },
        { count: activeListings },
      ] = await Promise.all([
        supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'seller'),
        supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('orders').select('id, amount, status'),
        supabaseAdmin.from('orders').select('id, amount, status, created_at, buyer:profiles!buyer_id(full_name, email), seller:profiles!seller_id(full_name, email, shop_name)').order('created_at', { ascending: false }).limit(10),
        supabaseAdmin.from('seller_kyc').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabaseAdmin.from('disputes').select('*', { count: 'exact', head: true }).eq('status', 'open'),
        supabaseAdmin.from('listings').select('*', { count: 'exact', head: true }).eq('is_active', true),
      ]);

      const totalRevenue = allOrders?.filter(o => ['paid', 'completed'].includes(o.status))
        .reduce((sum, o) => sum + parseFloat(o.amount), 0) || 0;
      
      const escrowHeld = allOrders?.filter(o => o.status === 'paid')
        .reduce((sum, o) => sum + parseFloat(o.amount), 0) || 0;

      setStats({
        totalUsers: totalUsers || 0,
        totalSellers: totalSellers || 0,
        totalOrders: totalOrderCount || 0,
        totalRevenue,
        pendingKyc: pendingKyc || 0,
        openDisputes: openDisputes || 0,
        activeListings: activeListings || 0,
        escrowHeld,
      });

      setRecentOrders((recentOrdersData || []) as any[]);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      clearTimeout(loadingTimeout.current);
      setLoading(false);
    }
  };
  useRefreshOnFocus(fetchStats);
  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Active Sellers', value: stats.totalSellers, icon: ShoppingBag, color: 'text-green-400', bg: 'bg-green-500/10' },
    { label: 'Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Active Listings', value: stats.activeListings, icon: Package, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Pending KYC', value: stats.pendingKyc, icon: ShieldCheck, color: 'text-yellow-400', bg: 'bg-yellow-500/10', alert: stats.pendingKyc > 0 },
    { label: 'Open Disputes', value: stats.openDisputes, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', alert: stats.openDisputes > 0 },
    { label: 'In Escrow', value: formatCurrency(stats.escrowHeld), icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { label: 'Platform Fee (10%)', value: formatCurrency(stats.totalRevenue * 0.1), icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-[#666] mt-1">Overview of your marketplace</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`bg-[#14161d] border rounded-xl p-4 ${
              card.alert ? 'border-yellow-500/30' : 'border-[#262a32]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-[#666] font-medium">{card.label}</span>
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <div className="text-2xl font-bold text-white">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="bg-[#14161d] border border-[#262a32] rounded-xl">
        <div className="px-5 py-4 border-b border-[#262a32]">
          <h2 className="font-semibold text-white">Recent Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#666] border-b border-[#262a32]">
                <th className="text-left px-5 py-3 font-medium">Order ID</th>
                <th className="text-left px-5 py-3 font-medium">Buyer</th>
                <th className="text-left px-5 py-3 font-medium">Seller</th>
                <th className="text-left px-5 py-3 font-medium">Amount</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-[#666]">
                    No orders yet
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-[#1a1c24] hover:bg-[#1a1c24] transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-white">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-5 py-3 text-white">
                      {order.buyer?.full_name || order.buyer?.email || '—'}
                    </td>
                    <td className="px-5 py-3 text-white">
                      {order.seller?.shop_name || order.seller?.full_name || '—'}
                    </td>
                    <td className="px-5 py-3 font-medium text-white">
                      {formatCurrency(parseFloat(order.amount))}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-400' },
    paid: { bg: 'bg-green-500/10', text: 'text-green-400' },
    completed: { bg: 'bg-blue-500/10', text: 'text-blue-400' },
    disputed: { bg: 'bg-red-500/10', text: 'text-red-400' },
    refunded: { bg: 'bg-gray-500/10', text: 'text-gray-400' },
  };

  const c = config[status] || config.pending;

  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text} capitalize`}>
      {status}
    </span>
  );
}
