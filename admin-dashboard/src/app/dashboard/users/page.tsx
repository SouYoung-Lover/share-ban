'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatDate } from '@/lib/utils';
import { Users, Search, Shield, ShoppingBag, User as UserIcon, Loader2, MoreVertical } from 'lucide-react';

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: string;
  avatar_url: string | null;
  shop_name: string | null;
  created_at: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'buyer' | 'seller' | 'admin'>('all');
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const fetchUsers = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      let query = supabaseAdmin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (roleFilter !== 'all') {
        query = query.eq('role', roleFilter);
      }

      const { data, error } = await query;
      if (error) console.error('Error fetching users:', error);
      setUsers(data || []);
    } catch (err) {
      console.error('Users fetch exception:', err);
    } finally {
      clearTimeout(loadingTimeout.current);
      setLoading(false);
    }
  };
  useRefreshOnFocus(fetchUsers);
  const changeRole = async (userId: string, newRole: string) => {
    setProcessing(true);
    try {
      const { error } = await supabaseAdmin
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      alert(`User role updated to ${newRole}`);
      setActionUserId(null);
      fetchUsers();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      user.full_name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q) ||
      user.shop_name?.toLowerCase().includes(q)
    );
  });

  const roleCounts = {
    all: users.length,
    buyer: users.filter((u) => u.role === 'buyer').length,
    seller: users.filter((u) => u.role === 'seller').length,
    admin: users.filter((u) => u.role === 'admin').length,
  };

  const roleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-3.5 h-3.5" />;
      case 'seller':
        return <ShoppingBag className="w-3.5 h-3.5" />;
      default:
        return <UserIcon className="w-3.5 h-3.5" />;
    }
  };

  const roleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'text-red-400 bg-red-500/10';
      case 'seller':
        return 'text-green-400 bg-green-500/10';
      default:
        return 'text-blue-400 bg-blue-500/10';
    }
  };

  const filters = [
    { key: 'all', label: 'All Users' },
    { key: 'buyer', label: 'Buyers' },
    { key: 'seller', label: 'Sellers' },
    { key: 'admin', label: 'Admins' },
  ] as const;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
          <Users className="w-6 h-6 text-blue-400" />
          User Management
        </h1>
        <p className="text-sm text-[#666] mt-1">View and manage all platform users</p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or shop..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#14161d] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setRoleFilter(f.key)}
              className={`px-3 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
                roleFilter === f.key
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-[#14161d] text-[#888] border border-[#262a32] hover:border-[#33373f]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {Object.entries(roleCounts).map(([role, count]) => (
          <div key={role} className="bg-[#14161d] border border-[#262a32] rounded-lg px-4 py-3 text-center">
            <div className="text-xl font-bold text-white">{count}</div>
            <div className="text-xs text-[#666] capitalize">{role === 'all' ? 'Total' : role + 's'}</div>
          </div>
        ))}
      </div>

      {/* User Table */}
      {loading ? (
        <div className="flex items-center justify-center h-[40vh]">
          <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
        </div>
      ) : (
        <div className="bg-[#14161d] border border-[#262a32] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#666] border-b border-[#262a32]">
                <th className="text-left px-5 py-3 font-medium">User</th>
                <th className="text-left px-5 py-3 font-medium">Email</th>
                <th className="text-left px-5 py-3 font-medium">Role</th>
                <th className="text-left px-5 py-3 font-medium">Shop</th>
                <th className="text-left px-5 py-3 font-medium">Joined</th>
                <th className="text-right px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-[#666]">
                    No users found
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-[#1a1c24] hover:bg-[#1a1c24] transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#262a32] flex items-center justify-center text-xs font-bold uppercase">
                          {user.full_name?.[0] || user.email?.[0] || '?'}
                        </div>
                        <span className="font-medium text-white">{user.full_name || '—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[#aaa]">{user.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${roleColor(
                          user.role
                        )}`}
                      >
                        {roleIcon(user.role)}
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[#aaa]">{user.shop_name || '—'}</td>
                    <td className="px-5 py-3 text-[#aaa]">{formatDate(user.created_at)}</td>
                    <td className="px-5 py-3 text-right relative">
                      <button
                        onClick={() =>
                          setActionUserId(actionUserId === user.id ? null : user.id)
                        }
                        className="p-1.5 rounded hover:bg-[#262a32] transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-[#666]" />
                      </button>
                      {actionUserId === user.id && (
                        <div className="absolute right-5 top-12 z-10 bg-[#1a1c24] border border-[#33373f] rounded-lg shadow-xl py-1 min-w-[160px]">
                          {['buyer', 'seller', 'admin'].map((role) => (
                            <button
                              key={role}
                              onClick={() => changeRole(user.id, role)}
                              disabled={processing || user.role === role}
                              className={`w-full text-left px-4 py-2 text-sm hover:bg-[#262a32] transition-colors capitalize flex items-center gap-2 ${
                                user.role === role
                                  ? 'text-[#444] cursor-not-allowed'
                                  : 'text-white'
                              }`}
                            >
                              {roleIcon(role)}
                              Set as {role}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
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
