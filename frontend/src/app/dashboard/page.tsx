'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  PlusSquare,
  UserCheck,
  ArrowRight,
  MapPin,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Heart,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import VerificationBadge from '@/components/VerificationBadge';
import { apiFetch } from '@/lib/api';
import { FlatmateCandidate, ProfileCompletion, RoomListing, User } from '@/lib/types';

interface DashboardResponse {
  user: User;
  profileCompletion: ProfileCompletion;
  recommendedFlatmates: FlatmateCandidate[];
  recentRooms: RoomListing[];
  stats: {
    totalMatches: number;
    sentInterests: number;
    receivedInterests: number;
    activeListings: number;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<DashboardResponse>('/api/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const expressInterest = async (flatmateId: string) => {
    try {
      const res = await apiFetch<{ status: 'sent' | 'mutual' }>(
        `/api/flatmates/${flatmateId}/interest`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              recommendedFlatmates: prev.recommendedFlatmates.map((f) =>
                f._id === flatmateId ? { ...f, interestStatus: res.status } : f
              ),
            }
          : prev
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not express interest.');
    }
  };

  return (
    <AppShell>
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          <div className="h-44 rounded-2xl bg-white border border-slate-200/70" />
          <div className="h-44 rounded-2xl bg-white border border-slate-200/70" />
          <div className="h-72 rounded-2xl bg-white border border-slate-200/70 md:col-span-2" />
        </div>
      ) : error || !data ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-700 text-sm">
          {error || 'Unable to load dashboard.'}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Welcome Banner + Profile Completion */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="relative overflow-hidden lg:col-span-2 rounded-2xl bg-gradient-to-br from-brand-900 via-teal-900 to-slate-900 p-6 sm:p-7 text-white shadow-lg shadow-teal-950/15 flex flex-col justify-between">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />
              <div className="relative">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/10 px-3 py-1 text-xs font-medium text-brand-200 mb-3">
                  <Sparkles className="h-3.5 w-3.5" />
                  Welcome back to SpaceMate
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Hello, {data.user.name.split(' ')[0]}!
                </h2>
                <p className="mt-2 text-sm text-slate-300 max-w-xl">
                  Discover compatible flatmates tailored to your budget and lifestyle, or browse newly posted rooms in{' '}
                  <span className="font-semibold text-white">
                    {data.user.location?.city || 'your preferred city'}
                  </span>
                  .
                </p>
              </div>

              <div className="relative mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 px-3.5 py-2.5">
                  <p className="text-xs text-slate-300">Mutual Matches</p>
                  <p className="text-xl font-bold mt-0.5">{data.stats.totalMatches}</p>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 px-3.5 py-2.5">
                  <p className="text-xs text-slate-300">Interests Sent</p>
                  <p className="text-xl font-bold mt-0.5">{data.stats.sentInterests}</p>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 px-3.5 py-2.5">
                  <p className="text-xs text-slate-300">Received</p>
                  <p className="text-xl font-bold mt-0.5">{data.stats.receivedInterests}</p>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 px-3.5 py-2.5">
                  <p className="text-xs text-slate-300">Available Rooms</p>
                  <p className="text-xl font-bold mt-0.5">{data.stats.activeListings}</p>
                </div>
              </div>
            </div>

            {/* Profile Completion Card */}
            <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">Profile Completion</h3>
                  <span className="text-sm font-bold text-brand-600">
                    {data.profileCompletion.percentage}%
                  </span>
                </div>
                <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all duration-500"
                    style={{ width: `${data.profileCompletion.percentage}%` }}
                  />
                </div>

                {data.profileCompletion.missing.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-medium text-slate-500">Complete next to boost matches:</p>
                    <ul className="space-y-1.5">
                      {data.profileCompletion.missing.slice(0, 3).map((item) => (
                        <li key={item} className="flex items-center gap-2 text-xs text-slate-600">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Your profile is 100% complete and verified!
                  </div>
                )}
              </div>

              <Link
                href="/profile"
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Update My Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Navigation */}
          <section>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Quick Navigation
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href="/find?tab=flatmate"
                className="group rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-brand-300 hover:shadow-sm transition flex items-center gap-3.5"
              >
                <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Find Flatmates</p>
                  <p className="text-xs text-slate-500">Filter by lifestyle & match %</p>
                </div>
              </Link>

              <Link
                href="/find?tab=room"
                className="group rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-brand-300 hover:shadow-sm transition flex items-center gap-3.5"
              >
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Browse Rooms</p>
                  <p className="text-xs text-slate-500">Compare rent, photos & deposit</p>
                </div>
              </Link>

              <Link
                href="/my-listings?tab=add"
                className="group rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-brand-300 hover:shadow-sm transition flex items-center gap-3.5"
              >
                <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                  <PlusSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Post a Room</p>
                  <p className="text-xs text-slate-500">List & manage your property</p>
                </div>
              </Link>

              <Link
                href="/profile"
                className="group rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-brand-300 hover:shadow-sm transition flex items-center gap-3.5"
              >
                <div className="h-11 w-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Verify Identity</p>
                  <p className="text-xs text-slate-500">Build trust with flatmates</p>
                </div>
              </Link>
            </div>
          </section>

          {/* Recommended Flatmates */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Recommended Flatmates</h3>
                <p className="text-xs text-slate-500">Ranked by location, budget, and lifestyle compatibility</p>
              </div>
              <Link
                href="/find?tab=flatmate"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {data.recommendedFlatmates.map((person) => (
                <div
                  key={person._id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            person.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(person.name)}&background=0f766e&color=fff`
                          }
                          alt={person.name}
                          className="h-12 w-12 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">{person.name}</h4>
                          <p className="text-xs text-slate-500">
                            {person.location?.city || 'Looking for flatmate'}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                        {person.compatibilityScore}% Match
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {person.location?.area || person.location?.city || 'Flexible'}
                      </span>
                      <span className="font-semibold text-slate-800">
                        ${person.budget?.min}–${person.budget?.max}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {person.lifestyle?.sleepSchedule && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {person.lifestyle.sleepSchedule}
                        </span>
                      )}
                      {person.lifestyle?.cleanliness && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {person.lifestyle.cleanliness}
                        </span>
                      )}
                      {person.lifestyle?.smoking && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {person.lifestyle.smoking}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <VerificationBadge status={person.verification?.status} />
                    <button
                      type="button"
                      disabled={person.interestStatus === 'sent' || person.interestStatus === 'mutual'}
                      onClick={() => expressInterest(person._id)}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        person.interestStatus === 'mutual'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : person.interestStatus === 'sent'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-brand-600 text-white hover:bg-brand-700'
                      }`}
                    >
                      <Heart className="h-3.5 w-3.5" />
                      {person.interestStatus === 'mutual'
                        ? 'Mutual Match'
                        : person.interestStatus === 'sent'
                        ? 'Interested'
                        : 'Connect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recently Added Rooms */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Recently Added Rooms</h3>
                <p className="text-xs text-slate-500">Freshly listed rooms with verified details</p>
              </div>
              <Link
                href="/find?tab=room"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                Browse all rooms
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {data.recentRooms.map((room) => (
                <Link
                  key={room._id}
                  href={`/find?tab=room&roomId=${room._id}`}
                  className="group rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div className="relative h-40 bg-slate-100 overflow-hidden">
                    <img
                      src={
                        room.photos?.[0] ||
                        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={room.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-900/75 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white">
                      {room.roomType}
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
                      ${room.rent}/mo
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 line-clamp-1">{room.title}</h4>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {room.location.area}, {room.location.city}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Deposit: ${room.deposit}</span>
                      <span className="font-medium text-slate-700 truncate max-w-[110px]">
                        {room.owner?.name || 'Owner'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
