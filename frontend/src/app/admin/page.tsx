'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  ShieldCheck,
  Building2,
  Check,
  X,
  Trash2,
  Search,
  Eye,
  Power,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import VerificationBadge from '@/components/VerificationBadge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { RoomListing, User } from '@/lib/types';

interface OverviewStats {
  totalUsers: number;
  verifiedUsers: number;
  pendingVerifications: number;
  totalRooms: number;
  activeRooms: number;
}

export default function AdminPanelPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'verifications' | 'users' | 'rooms'>('verifications');
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<User[]>([]);
  const [roomsList, setRoomsList] = useState<RoomListing[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const [ov, us, vr, rm] = await Promise.all([
        apiFetch<{ stats: OverviewStats }>('/api/admin/overview'),
        apiFetch<{ users: User[] }>(`/api/admin/users?search=${encodeURIComponent(userSearch)}`),
        apiFetch<{ requests: User[] }>('/api/admin/verifications?status=all'),
        apiFetch<{ rooms: RoomListing[] }>('/api/admin/rooms'),
      ]);
      setStats(ov.stats);
      setUsersList(us.users);
      setVerificationRequests(vr.requests);
      setRoomsList(rm.rooms);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user, userSearch]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleReview = async (userId: string, action: 'approve' | 'reject') => {
    try {
      await apiFetch(`/api/admin/verifications/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          reviewNote: reviewNotes[userId] || '',
        }),
      });
      await loadAdminData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update verification.');
    }
  };

  const handleToggleRoomStatus = async (room: RoomListing) => {
    try {
      const nextStatus = room.status === 'active' ? 'inactive' : 'active';
      await apiFetch(`/api/admin/rooms/${room._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadAdminData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update room status.');
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!confirm('Delete this room listing permanently?')) return;
    try {
      await apiFetch(`/api/admin/rooms/${roomId}`, { method: 'DELETE' });
      await loadAdminData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete room.');
    }
  };

  if (user && user.role !== 'admin') {
    return (
      <AppShell>
        <div className="rounded-2xl bg-white border border-rose-200 p-8 text-center">
          <h2 className="text-lg font-bold text-slate-900">Admin Access Required</h2>
          <p className="text-sm text-slate-500 mt-1">
            Sign in with an administrator account (e.g. admin@nestmate.dev) to access this panel.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Overview Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Registered Users</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalUsers}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Pending Verifications</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.pendingVerifications}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Verified Users</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.verifiedUsers}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Active Room Listings</p>
              <p className="text-2xl font-bold text-brand-700 mt-1">
                {stats.activeRooms} / {stats.totalRooms}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('verifications')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              tab === 'verifications'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Identity Verifications
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              tab === 'users' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" />
            Registered Users
          </button>
          <button
            type="button"
            onClick={() => setTab('rooms')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              tab === 'rooms' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Manage Room Listings
          </button>
        </div>

        {/* TAB 1: VERIFICATION REQUESTS */}
        {tab === 'verifications' && (
          <div className="space-y-4">
            {loading ? (
              <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ) : verificationRequests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                No verification requests found.
              </div>
            ) : (
              verificationRequests.map((reqUser) => (
                <div
                  key={reqUser._id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={
                        reqUser.avatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(reqUser.name)}&background=2d7ff9&color=fff`
                      }
                      alt={reqUser.name}
                      className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{reqUser.name}</h3>
                        <VerificationBadge status={reqUser.verification?.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{reqUser.email}</p>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-700">
                        <span>
                          <strong>Doc Type:</strong> {reqUser.verification?.documentType || 'N/A'}
                        </span>
                        <span>
                          <strong>Doc Number:</strong>{' '}
                          {reqUser.verification?.documentNumber || 'N/A'}
                        </span>
                        {reqUser.verification?.documentUrl && (
                          <a
                            href={reqUser.verification.documentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View ID Document
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Review note (optional)"
                      value={reviewNotes[reqUser._id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [reqUser._id]: e.target.value }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleReview(reqUser._id, 'approve')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview(reqUser._id, 'reject')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: REGISTERED USERS */}
        {tab === 'users' && (
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <h3 className="text-sm font-bold text-slate-900">All Registered Users</h3>
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, city..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Budget</th>
                    <th className="px-4 py-3">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              u.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=2d7ff9&color=fff`
                            }
                            alt={u.name}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{u.name}</p>
                            <p className="text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize font-medium text-slate-700">{u.role}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {u.location?.city ? `${u.location.area}, ${u.location.city}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {u.budget?.max ? `$${u.budget.min}–$${u.budget.max}` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <VerificationBadge status={u.verification?.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MANAGE ROOM LISTINGS */}
        {tab === 'rooms' && (
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">All Room Listings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Rent / Deposit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roomsList.map((room) => (
                    <tr key={room._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{room.title}</p>
                        <p className="text-slate-500">{room.roomType}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{room.owner?.name || 'Unknown'}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {room.location.area}, {room.location.city}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        ${room.rent}/mo • Dep ${room.deposit}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            room.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {room.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRoomStatus(room)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {room.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(room._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
