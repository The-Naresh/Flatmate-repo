'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Search,
  PlusSquare,
  UserCircle,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  Building2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import VerificationBadge from '@/components/VerificationBadge';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/find': 'Find Flatmates & Rooms',
  '/my-listings': 'My Listings',
  '/post-room': 'My Listings',
  '/profile': 'My Profile',
  '/admin': 'Admin Panel',
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f9f8f5]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
          <p className="text-sm text-slate-500 font-medium">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/find', label: 'Find', icon: Search },
    { href: '/my-listings', label: 'My Listings', icon: Building2 },
    { href: '/profile', label: 'My Profile', icon: UserCircle },
    ...(user.role === 'admin'
      ? [{ href: '/admin', label: 'Admin Panel', icon: ShieldCheck }]
      : []),
  ];

  const pageTitle = PAGE_TITLES[pathname] || 'SpaceMate';

  return (
    <div className="min-h-screen flex text-slate-900">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white/95 backdrop-blur-md border-r border-slate-200/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-sm shadow-brand-600/25 group-hover:scale-105 transition-transform">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900">SpaceMate</span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold -mt-1">
                Flatmate MVP
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-brand-50/90 text-brand-700 shadow-sm border border-brand-100/90 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-600" />
                )}
                <Icon className={`h-4 w-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  user.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0f766e&color=fff`
                }
                alt={user.name}
                className="h-9 w-9 rounded-full object-cover border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <VerificationBadge status={user.verification?.status} />
              {user.role === 'admin' && (
                <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                  Admin
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/find"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition shadow-sm"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              Explore Matches & Rooms
            </Link>
            <Link
              href="/my-listings?tab=add"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:from-brand-700 hover:to-brand-800 shadow-sm shadow-brand-600/20 transition"
            >
              <PlusSquare className="h-3.5 w-3.5" />
              Post Room
            </Link>
            <Link href="/profile" className="flex items-center gap-2 pl-1">
              <img
                src={
                  user.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0f766e&color=fff`
                }
                alt={user.name}
                className="h-8 w-8 rounded-full object-cover border border-slate-200"
              />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
