'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Users,
  Building2,
  MapPin,
  Search,
  Heart,
  X,
  CheckCircle2,
  Sparkles,
  Phone,
  Mail,
  Calendar,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Lock,
  Send,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import VerificationBadge from '@/components/VerificationBadge';
import LocationMapPreview from '@/components/LocationMapPreview';
import { apiFetch } from '@/lib/api';
import { FlatmateCandidate, RoomInquiry, RoomListing } from '@/lib/types';

function FindContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: 'flatmate' | 'room' | 'requests' =
    tabParam === 'room' ? 'room' : tabParam === 'requests' ? 'requests' : 'flatmate';
  const initialRoomId = searchParams.get('roomId');

  const [activeTab, setActiveTab] = useState<'flatmate' | 'room' | 'requests'>(initialTab);

  // Flatmate state
  const [flatmates, setFlatmates] = useState<FlatmateCandidate[]>([]);
  const [loadingFlatmates, setLoadingFlatmates] = useState(true);
  const [flatmateFilters, setFlatmateFilters] = useState({
    location: '',
    minBudget: '',
    maxBudget: '',
    sleepSchedule: '',
    smoking: '',
  });
  const [selectedFlatmate, setSelectedFlatmate] = useState<FlatmateCandidate | null>(null);

  // Room state
  const [rooms, setRooms] = useState<RoomListing[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomFilters, setRoomFilters] = useState({
    location: '',
    minRent: '',
    maxRent: '',
    roomType: '',
  });
  const [selectedRoom, setSelectedRoom] = useState<RoomListing | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // Sent requests state
  const [sentRequests, setSentRequests] = useState<RoomInquiry[]>([]);
  const [loadingSent, setLoadingSent] = useState(true);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'room' || tabParam === 'flatmate' || tabParam === 'requests') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const fetchFlatmates = useCallback(async () => {
    setLoadingFlatmates(true);
    try {
      const params = new URLSearchParams();
      if (flatmateFilters.location) params.set('location', flatmateFilters.location);
      if (flatmateFilters.minBudget) params.set('minBudget', flatmateFilters.minBudget);
      if (flatmateFilters.maxBudget) params.set('maxBudget', flatmateFilters.maxBudget);
      if (flatmateFilters.sleepSchedule) params.set('sleepSchedule', flatmateFilters.sleepSchedule);
      if (flatmateFilters.smoking) params.set('smoking', flatmateFilters.smoking);

      const res = await apiFetch<{ flatmates: FlatmateCandidate[] }>(
        `/api/flatmates?${params.toString()}`
      );
      setFlatmates(res.flatmates);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFlatmates(false);
    }
  }, [flatmateFilters]);

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const params = new URLSearchParams();
      if (roomFilters.location) params.set('location', roomFilters.location);
      if (roomFilters.minRent) params.set('minRent', roomFilters.minRent);
      if (roomFilters.maxRent) params.set('maxRent', roomFilters.maxRent);
      if (roomFilters.roomType) params.set('roomType', roomFilters.roomType);

      const res = await apiFetch<{ rooms: RoomListing[] }>(`/api/rooms?${params.toString()}`);
      setRooms(res.rooms);

      if (initialRoomId) {
        const match = res.rooms.find((r) => r._id === initialRoomId);
        if (match) {
          setSelectedRoom(match);
          setActivePhotoIndex(0);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRooms(false);
    }
  }, [roomFilters, initialRoomId]);

  const fetchSentRequests = useCallback(async () => {
    setLoadingSent(true);
    try {
      const res = await apiFetch<{ sent: RoomInquiry[] }>('/api/rooms/sent');
      setSentRequests(res.sent);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSent(false);
    }
  }, []);

  useEffect(() => {
    fetchFlatmates();
  }, [fetchFlatmates]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    fetchSentRequests();
  }, [fetchSentRequests]);

  const handleExpressInterest = async (flatmateId: string) => {
    try {
      const res = await apiFetch<{ status: 'sent' | 'mutual'; message: string }>(
        `/api/flatmates/${flatmateId}/interest`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      setFlatmates((prev) =>
        prev.map((f) => (f._id === flatmateId ? { ...f, interestStatus: res.status } : f))
      );
      setSelectedFlatmate((prev) =>
        prev && prev._id === flatmateId ? { ...prev, interestStatus: res.status } : prev
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to express interest.');
    }
  };

  const handleRoomInterest = async (roomId: string) => {
    try {
      await apiFetch(`/api/rooms/${roomId}/interest`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setRooms((prev) =>
        prev.map((r) => (r._id === roomId ? { ...r, inquiryStatus: 'interested' } : r))
      );
      setSelectedRoom((prev) =>
        prev && prev._id === roomId ? { ...prev, inquiryStatus: 'interested' } : prev
      );
      fetchSentRequests();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to send inquiry.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Section Header + Two Options Toggle */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Find Your Ideal Match</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Switch between compatible flatmate profiles and available room listings.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('flatmate')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'flatmate'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" />
            Flatmate
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('room')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'room'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Room
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'requests'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="h-4 w-4" />
            Requests Sent ({sentRequests.length})
          </button>
        </div>
      </div>

      {/* OPTION 1: FLATMATE */}
      {activeTab === 'flatmate' && (
        <div className="space-y-6">
          {/* Flatmate Filters */}
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter Flatmates
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="City or area..."
                  value={flatmateFilters.location}
                  onChange={(e) =>
                    setFlatmateFilters((f) => ({ ...f, location: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <input
                type="number"
                placeholder="Min budget ($)"
                value={flatmateFilters.minBudget}
                onChange={(e) =>
                  setFlatmateFilters((f) => ({ ...f, minBudget: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />

              <input
                type="number"
                placeholder="Max budget ($)"
                value={flatmateFilters.maxBudget}
                onChange={(e) =>
                  setFlatmateFilters((f) => ({ ...f, maxBudget: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />

              <select
                value={flatmateFilters.sleepSchedule}
                onChange={(e) =>
                  setFlatmateFilters((f) => ({ ...f, sleepSchedule: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">Any Sleep Schedule</option>
                <option value="Early Bird">Early Bird</option>
                <option value="Night Owl">Night Owl</option>
                <option value="Flexible">Flexible</option>
              </select>

              <select
                value={flatmateFilters.smoking}
                onChange={(e) =>
                  setFlatmateFilters((f) => ({ ...f, smoking: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">Any Smoking Pref</option>
                <option value="Non-smoker">Non-smoker</option>
                <option value="Occasional">Occasional</option>
                <option value="Smoker">Smoker</option>
              </select>
            </div>
          </div>

          {/* Flatmates Grid */}
          {loadingFlatmates ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : flatmates.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
              <p className="text-base font-semibold text-slate-800">No flatmates match these filters</p>
              <p className="text-sm text-slate-500 mt-1">Try broadening your location or budget range.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {flatmates.map((person) => (
                <div
                  key={person._id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            person.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(person.name)}&background=0f766e&color=fff`
                          }
                          alt={person.name}
                          className="h-14 w-14 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {person.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {person.location?.city || 'Looking for flatmate'}
                          </p>
                          <div className="mt-1">
                            <VerificationBadge status={person.verification?.status} />
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-200 px-2.5 py-1 text-xs font-bold text-brand-700">
                          <Sparkles className="h-3 w-3" />
                          {person.compatibilityScore}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      <span className="inline-flex items-center gap-1 text-slate-600 truncate">
                        <MapPin className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                        {person.location?.area ? `${person.location.area}, ` : ''}
                        {person.location?.city || 'Flexible'}
                      </span>
                      <span className="font-semibold text-slate-900 shrink-0">
                        ${person.budget?.min}–${person.budget?.max}/mo
                      </span>
                    </div>

                    {person.bio && (
                      <p className="mt-3 text-xs text-slate-600 line-clamp-2">{person.bio}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {person.lifestyle &&
                        Object.entries({
                          Sleep: person.lifestyle.sleepSchedule,
                          Clean: person.lifestyle.cleanliness,
                          Smoke: person.lifestyle.smoking,
                          Pets: person.lifestyle.pets,
                        }).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            {v}
                          </span>
                        ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedFlatmate(person)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      disabled={person.interestStatus === 'sent' || person.interestStatus === 'mutual'}
                      onClick={() => handleExpressInterest(person._id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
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
                        ? 'Interest Sent'
                        : 'Express Interest'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* OPTION 3: REQUESTS SENT */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {loadingSent ? (
            <div className="h-40 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          ) : sentRequests.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center space-y-2">
              <Send className="h-9 w-9 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No requests sent yet</p>
              <p className="text-xs text-slate-500">
                Browse rooms and click &ldquo;Request to Contact&rdquo; to track owner approvals here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sentRequests.map((reqItem) => {
                const owner = reqItem.toUser;
                const room = reqItem.targetRoom;
                const approved = reqItem.status === 'mutual';
                return (
                  <div
                    key={reqItem._id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <img
                        src={
                          room?.photos?.[0] ||
                          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={room?.title || 'Room'}
                        className="h-16 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {room?.title || 'Room Listing'}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Host: <span className="font-medium text-slate-700">{owner?.name || 'Owner'}</span>
                          {room?.rent ? ` • $${room.rent}/mo` : ''}
                        </p>

                        {approved && owner ? (
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                            {owner.email && (
                              <a
                                href={`mailto:${owner.email}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                {owner.email}
                              </a>
                            )}
                            {owner.phone && (
                              <a
                                href={`tel:${owner.phone}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {owner.phone}
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500">
                            <Lock className="h-3 w-3 text-slate-400" />
                            Contact details unlock once the owner approves.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {approved ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approved to Talk
                        </span>
                      ) : reqItem.status === 'declined' ? (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                          Declined
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
                          Awaiting Owner Approval
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* OPTION 2: ROOM */}
      {activeTab === 'room' && (
        <div className="space-y-6">
          {/* Room Filters */}
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter Available Rooms
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="City, area, or street..."
                  value={roomFilters.location}
                  onChange={(e) => setRoomFilters((f) => ({ ...f, location: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <input
                type="number"
                placeholder="Min rent ($/mo)"
                value={roomFilters.minRent}
                onChange={(e) => setRoomFilters((f) => ({ ...f, minRent: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />

              <input
                type="number"
                placeholder="Max rent ($/mo)"
                value={roomFilters.maxRent}
                onChange={(e) => setRoomFilters((f) => ({ ...f, maxRent: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />

              <select
                value={roomFilters.roomType}
                onChange={(e) => setRoomFilters((f) => ({ ...f, roomType: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">All Room Types</option>
                <option value="Private Room">Private Room</option>
                <option value="Shared Room">Shared Room</option>
                <option value="Studio">Studio</option>
                <option value="Entire Flat">Entire Flat</option>
              </select>
            </div>
          </div>

          {/* Rooms Grid */}
          {loadingRooms ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 rounded-2xl bg-white border border-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
              <p className="text-base font-semibold text-slate-800">No rooms match these filters</p>
              <p className="text-sm text-slate-500 mt-1">Try adjusting the rent range or location.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {rooms.map((room) => (
                <div
                  key={room._id}
                  className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 bg-slate-100">
                      <img
                        src={
                          room.photos?.[0] ||
                          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80'
                        }
                        alt={room.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-lg bg-slate-900/75 backdrop-blur px-2.5 py-1 text-xs font-semibold text-white">
                        {room.roomType}
                      </span>
                      {room.photos && room.photos.length > 1 && (
                        <span className="absolute top-3 right-3 rounded-lg bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
                          {room.photos.length} photos
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900 line-clamp-1">
                          {room.title}
                        </h3>
                        <span className="text-base font-bold text-brand-700 shrink-0">
                          ${room.rent}
                          <span className="text-xs font-normal text-slate-500">/mo</span>
                        </span>
                      </div>

                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {room.location.area}, {room.location.city}
                      </p>

                      <div className="mt-3 flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                        <span className="text-slate-500">Security Deposit</span>
                        <span className="font-semibold text-slate-800">${room.deposit}</span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {room.facilities.slice(0, 4).map((fac) => (
                          <span
                            key={fac}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                          >
                            {fac}
                          </span>
                        ))}
                        {room.facilities.length > 4 && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                            +{room.facilities.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={
                          room.owner?.avatar ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(room.owner?.name || 'Owner')}&background=0f766e&color=fff`
                        }
                        alt={room.owner?.name || 'Owner'}
                        className="h-7 w-7 rounded-full object-cover border border-slate-200"
                      />
                      <span className="text-xs font-medium text-slate-700 truncate">
                        {room.owner?.name || 'Host'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRoom(room);
                        setActivePhotoIndex(0);
                      }}
                      className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition shrink-0"
                    >
                      View Room Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* OPTION 3: REQUESTS SENT */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {loadingSent ? (
            <div className="h-40 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          ) : sentRequests.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center space-y-2">
              <Send className="h-9 w-9 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No requests sent yet</p>
              <p className="text-xs text-slate-500">
                Browse rooms and click &ldquo;Request to Contact&rdquo; to track owner approvals here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sentRequests.map((reqItem) => {
                const owner = reqItem.toUser;
                const room = reqItem.targetRoom;
                const approved = reqItem.status === 'mutual';
                return (
                  <div
                    key={reqItem._id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <img
                        src={
                          room?.photos?.[0] ||
                          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={room?.title || 'Room'}
                        className="h-16 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {room?.title || 'Room Listing'}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Host: <span className="font-medium text-slate-700">{owner?.name || 'Owner'}</span>
                          {room?.rent ? ` • $${room.rent}/mo` : ''}
                        </p>

                        {approved && owner ? (
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                            {owner.email && (
                              <a
                                href={`mailto:${owner.email}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                {owner.email}
                              </a>
                            )}
                            {owner.phone && (
                              <a
                                href={`tel:${owner.phone}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {owner.phone}
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500">
                            <Lock className="h-3 w-3 text-slate-400" />
                            Contact details unlock once the owner approves.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {approved ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approved to Talk
                        </span>
                      ) : reqItem.status === 'declined' ? (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                          Declined
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
                          Awaiting Owner Approval
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Flatmate Profile Modal */}
      {selectedFlatmate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={
                    selectedFlatmate.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedFlatmate.name)}&background=0f766e&color=fff`
                  }
                  alt={selectedFlatmate.name}
                  className="h-16 w-16 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{selectedFlatmate.name}</h3>
                  <p className="text-sm text-slate-500">
                    {selectedFlatmate.location?.area ? `${selectedFlatmate.location.area}, ` : ''}
                    {selectedFlatmate.location?.city || 'Flexible location'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <VerificationBadge status={selectedFlatmate.verification?.status} />
                    <span className="rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                      {selectedFlatmate.compatibilityScore}% Compatibility
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFlatmate(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedFlatmate.bio && (
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">{selectedFlatmate.bio}</p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-400">Preferred Location</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {selectedFlatmate.location?.area}, {selectedFlatmate.location?.city}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-400">Monthly Budget</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  ${selectedFlatmate.budget?.min} – ${selectedFlatmate.budget?.max}/mo
                </p>
              </div>
            </div>

            {selectedFlatmate.matchedTraits?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Why you match
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFlatmate.matchedTraits.map((trait) => (
                    <span
                      key={trait}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {trait}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Lifestyle Preferences
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {selectedFlatmate.lifestyle &&
                  Object.entries({
                    Sleep: selectedFlatmate.lifestyle.sleepSchedule,
                    Cleanliness: selectedFlatmate.lifestyle.cleanliness,
                    Smoking: selectedFlatmate.lifestyle.smoking,
                    Pets: selectedFlatmate.lifestyle.pets,
                  }).map(([label, val]) => (
                    <div key={label} className="rounded-xl border border-slate-200 p-2.5">
                      <span className="block text-[11px] text-slate-400">{label}</span>
                      <span className="font-semibold text-slate-800">{val}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedFlatmate(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={
                  selectedFlatmate.interestStatus === 'sent' ||
                  selectedFlatmate.interestStatus === 'mutual'
                }
                onClick={() => handleExpressInterest(selectedFlatmate._id)}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition ${
                  selectedFlatmate.interestStatus === 'mutual'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : selectedFlatmate.interestStatus === 'sent'
                    ? 'bg-slate-100 text-slate-500'
                    : 'bg-brand-600 text-white hover:bg-brand-700'
                }`}
              >
                <Heart className="h-4 w-4" />
                {selectedFlatmate.interestStatus === 'mutual'
                  ? "It's a Mutual Match!"
                  : selectedFlatmate.interestStatus === 'sent'
                  ? 'Interest Sent'
                  : 'Express Interest'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room Detail Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-xl border border-slate-200">
            {/* Photo Gallery */}
            <div className="relative h-64 sm:h-72 bg-slate-900">
              <img
                src={
                  selectedRoom.photos?.[activePhotoIndex] ||
                  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80'
                }
                alt={selectedRoom.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="absolute top-3 right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
              {selectedRoom.photos && selectedRoom.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((i) =>
                        i === 0 ? selectedRoom.photos.length - 1 : i - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((i) =>
                        i === selectedRoom.photos.length - 1 ? 0 : i + 1
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
              <span className="absolute bottom-3 left-3 rounded-lg bg-black/65 px-3 py-1 text-xs font-semibold text-white">
                {selectedRoom.roomType}
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{selectedRoom.title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin className="h-4 w-4 text-brand-500" />
                    {selectedRoom.location.address ||
                      `${selectedRoom.location.area}, ${selectedRoom.location.city}`}
                  </p>
                </div>
                <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-2 text-right shrink-0">
                  <p className="text-lg font-bold text-brand-700">${selectedRoom.rent}/mo</p>
                  <p className="text-xs text-slate-600">Deposit: ${selectedRoom.deposit}</p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{selectedRoom.description}</p>

              {selectedRoom.availableFrom && (
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  Available from {selectedRoom.availableFrom}
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Facilities & Amenities
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedRoom.facilities.map((fac) => (
                    <span
                      key={fac}
                      className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>

              <LocationMapPreview location={selectedRoom.location} />

              {/* Owner Information */}
              {selectedRoom.owner && (() => {
                const status = selectedRoom.inquiryStatus || 'none';
                const canSeeContact = Boolean(selectedRoom.contactApproved || status === 'mutual');
                return (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          selectedRoom.owner.avatar ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedRoom.owner.name)}&background=0f766e&color=fff`
                        }
                        alt={selectedRoom.owner.name}
                        className="h-12 w-12 rounded-full object-cover border border-slate-200"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {selectedRoom.owner.name}
                          </p>
                          <VerificationBadge status={selectedRoom.owner.verification?.status} />
                        </div>
                        <p className="text-xs text-slate-500">Property Host</p>
                        {canSeeContact ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-700">
                            {selectedRoom.owner.email && (
                              <a
                                href={`mailto:${selectedRoom.owner.email}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                {selectedRoom.owner.email}
                              </a>
                            )}
                            {selectedRoom.owner.phone && (
                              <a
                                href={`tel:${selectedRoom.owner.phone}`}
                                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {selectedRoom.owner.phone}
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                            <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            Email &amp; phone stay hidden until the owner approves your request.
                          </p>
                        )}
                      </div>
                    </div>

                    {status === 'mutual' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        Approved to Talk
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={status === 'interested' || status === 'declined'}
                        onClick={() => handleRoomInterest(selectedRoom._id)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition shrink-0 ${
                          status === 'interested'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : status === 'declined'
                            ? 'bg-slate-100 text-slate-500 border border-slate-200'
                            : 'bg-brand-600 text-white hover:bg-brand-700'
                        }`}
                      >
                        {status === 'interested'
                          ? 'Awaiting Owner Approval'
                          : status === 'declined'
                          ? 'Request Declined'
                          : 'Request to Contact'}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FindPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
        }
      >
        <FindContent />
      </Suspense>
    </AppShell>
  );
}
