'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard,
  ShieldCheck,
  AlertTriangle,
  Users,
  CreditCard,
  LogOut,
  Store,
  Megaphone,
  Package,
} from 'lucide-react';

const nav = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/kyc', label: 'KYC Queue', icon: ShieldCheck },
  { href: '/dashboard/disputes', label: 'Disputes', icon: AlertTriangle },
  { href: '/dashboard/users', label: 'Users', icon: Users },
  { href: '/dashboard/transactions', label: 'Transactions', icon: CreditCard },
  { href: '/dashboard/ads', label: 'Ads', icon: Megaphone },
  { href: '/dashboard/listings', label: 'Catalog', icon: Package },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-[#0e1016] border-r border-[#262a32] flex flex-col z-50">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-[#262a32]">
        <div className="flex items-center gap-2">
          <Store className="w-6 h-6 text-cyan-400" />
          <span className="text-lg font-bold text-white">Share-Ban</span>
        </div>
        <p className="text-xs text-[#666] mt-1">Admin Dashboard</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 font-medium'
                  : 'text-[#999] hover:text-white hover:bg-[#1a1c24]'
              }`}
            >
              <item.icon className="w-4.5 h-4.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-[#262a32]">
        <div className="px-3 py-2 text-xs text-[#666]">
          {profile?.full_name || profile?.email || 'Admin'}
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[#999] hover:text-red-400 hover:bg-red-500/5 transition-colors w-full"
        >
          <LogOut className="w-4.5 h-4.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
