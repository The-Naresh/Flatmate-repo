'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  Check,
  Edit3,
  ImagePlus,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PlusSquare,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import VerificationBadge from '@/components/VerificationBadge';
import { apiFetch, uploadImages } from '@/lib/api';
import { RoomInquiry, RoomListing } from '@/lib/types';

const FACILITY_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Furnished',
  'Washing Machine',
  'Kitchen',
  'Attached Bath',
  'Parking',
  'Balcony',
  'Security',
  'Power Backup',
];

const ROOM_TYPES: RoomListing['roomType'][] = [
  'Private Room',
  'Shared Room',
  'Studio',
  'Entire Flat',
];

const emptyForm = {
  title: '',
  description: '',
  city: '',
  area: '',
  address: '',
  rent: '',
  deposit: '',
  roomType: 'Private Room' as RoomListing['roomType'],
  facilities: ['Wi-Fi', 'Kitchen'] as string[],
  photos: [] as string[],
  availableFrom: '',
  isAvailable: true,
};

type TabKey = 'inquiries' | 'listings' | 'add';

function MyListingsContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: TabKey =
    tabParam === 'add' ? 'add' : tabParam === 'listings' ? 'listings' : 'inquiries';

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [form, setForm] = useState(emptyForm);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [myRooms, setMyRooms] = useState<RoomListing[]>([]);
  const [inquiries, setInquiries] = useState<RoomInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingInquiryId, setUpdatingInquiryId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (tabParam === 'add' || tabParam === 'listings' || tabParam === 'inquiries') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, inqRes] = await Promise.all([
        apiFetch<{ rooms: RoomListing[] }>('/api/rooms/mine'),
        apiFetch<{ inquiries: RoomInquiry[] }>('/api/rooms/inquiries'),
      ]);
      setMyRooms(roomsRes.rooms);
      setInquiries(inqRes.inquiries);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingCount = inquiries.filter((i) => i.status === 'interested').length;

  const inquiryCountByRoom = inquiries.reduce<Record<string, number>>((acc, inq) => {
    const rid = inq.targetRoom?._id;
    if (rid) acc[rid] = (acc[rid] || 0) + 1;
    return acc;
  }, {});

  const handleInquiryAction = async (matchId: string, action: 'approve' | 'decline') => {
    setUpdatingInquiryId(matchId);
    setMessage(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/rooms/inquiries/${matchId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      setMessage({ type: 'success', text: res.message });
      await loadData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update inquiry.',
      });
    } finally {
      setUpdatingInquiryId(null);
    }
  };

  const toggleFacility = (facility: string) => {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(facility)
        ? prev.facilities.filter((f) => f !== facility)
        : [...prev.facilities, facility],
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const urls = await uploadImages([file]);
      setForm((prev) => ({ ...prev, photos: urls.slice(0, 1) }));
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload photo.',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, photos: [trimmed] }));
    setPhotoUrlInput('');
  };

  const removePhoto = (index: number) => {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const payload = {
      title: form.title,
      description: form.description,
      location: {
        city: form.city,
        area: form.area,
        address: form.address,
      },
      rent: Number(form.rent),
      deposit: Number(form.deposit),
      roomType: form.roomType,
      facilities: form.facilities,
      photos:
        form.photos.length > 0
          ? form.photos.slice(0, 1)
          : ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80'],
      availableFrom: form.availableFrom,
      isAvailable: form.isAvailable,
    };

    try {
      if (editingId) {
        await apiFetch(`/api/rooms/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage({ type: 'success', text: 'Room listing updated successfully.' });
      } else {
        await apiFetch('/api/rooms', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage({ type: 'success', text: 'Room listing published successfully!' });
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
      setActiveTab('listings');
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save room listing.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (room: RoomListing) => {
    setEditingId(room._id);
    setForm({
      title: room.title,
      description: room.description,
      city: room.location.city,
      area: room.location.area,
      address: room.location.address || '',
      rent: String(room.rent),
      deposit: String(room.deposit),
      roomType: room.roomType,
      facilities: room.facilities || [],
      photos: room.photos ? room.photos.slice(0, 1) : [],
      availableFrom: room.availableFrom || '',
      isAvailable: room.isAvailable,
    });
    setMessage(null);
    setActiveTab('add');
  };

  const handleDelete = async (roomId: string) => {
    if (!confirm('Delete this room listing?')) return;
    try {
      await apiFetch(`/api/rooms/${roomId}`, { method: 'DELETE' });
      setMessage({ type: 'success', text: 'Room listing deleted.' });
      await loadData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete room.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + 3 Tabs (mirrors Find section style) */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manage Your Listings</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review interested people, manage your rooms, and publish new listings in one place.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 border border-slate-200/60">
          <button
            type="button"
            onClick={() => setActiveTab('inquiries')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
              activeTab === 'inquiries'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" />
            Interested People
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
              activeTab === 'listings'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            My Listings ({myRooms.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('add')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
              activeTab === 'add'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PlusSquare className="h-4 w-4" />
            {editingId ? 'Edit Listing' : 'Add Listing'}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* TAB 1: INTERESTED PEOPLE / INQUIRIES */}
      {activeTab === 'inquiries' && (
        <section className="space-y-4">
          {loading ? (
            <div className="h-40 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          ) : inquiries.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center space-y-3">
              <MessageSquare className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No inquiries yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                When someone requests to contact you about one of your rooms, they will appear here. Your email and phone stay hidden until you approve them.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div
                  key={inq._id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={
                        inq.fromUser?.avatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(inq.fromUser?.name || 'User')}&background=0f766e&color=fff`
                      }
                      alt={inq.fromUser?.name || 'Requester'}
                      className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {inq.fromUser?.name || 'Interested User'}
                        </p>
                        <VerificationBadge status={inq.fromUser?.verification?.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Interested in:{' '}
                        <span className="font-semibold text-slate-700">
                          {inq.targetRoom?.title || 'Your listing'}
                        </span>
                        {inq.fromUser?.location?.city ? ` • From ${inq.fromUser.location.city}` : ''}
                      </p>
                      {inq.message && (
                        <p className="mt-1.5 text-xs text-slate-600 italic">&ldquo;{inq.message}&rdquo;</p>
                      )}
                      {inq.status === 'mutual' && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                          {inq.fromUser?.email && (
                            <a
                              href={`mailto:${inq.fromUser.email}`}
                              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              {inq.fromUser.email}
                            </a>
                          )}
                          {inq.fromUser?.phone && (
                            <a
                              href={`tel:${inq.fromUser.phone}`}
                              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {inq.fromUser.phone}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {inq.status === 'interested' ? (
                      <>
                        <button
                          type="button"
                          disabled={updatingInquiryId === inq._id}
                          onClick={() => handleInquiryAction(inq._id, 'approve')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50 transition"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Approve to Talk
                        </button>
                        <button
                          type="button"
                          disabled={updatingInquiryId === inq._id}
                          onClick={() => handleInquiryAction(inq._id, 'decline')}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 disabled:opacity-50 transition"
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </>
                    ) : inq.status === 'mutual' ? (
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                        Approved
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                        Declined
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MY PUBLISHED LISTINGS */}
      {activeTab === 'listings' && (
        <section className="space-y-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              <div className="h-36 rounded-2xl bg-white border border-slate-200/80" />
              <div className="h-36 rounded-2xl bg-white border border-slate-200/80" />
            </div>
          ) : myRooms.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center space-y-3">
              <Building2 className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No room listings yet</p>
              <p className="text-xs text-slate-500">
                Publish your first room to start receiving verified inquiries.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('add')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition"
              >
                <PlusSquare className="h-4 w-4" />
                Add Your First Listing
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myRooms.map((room) => (
                <div
                  key={room._id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex gap-4"
                >
                  <img
                    src={
                      room.photos?.[0] ||
                      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={room.title}
                    className="h-28 w-28 rounded-xl object-cover shrink-0 border border-slate-200"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-900 truncate">
                          {room.title}
                        </h4>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                            room.isAvailable
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {room.isAvailable ? 'Available' : 'Occupied'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="h-3 w-3" />
                        {room.location.area}, {room.location.city}
                      </p>
                      <p className="text-xs font-semibold text-brand-700 mt-1">
                        ${room.rent}/mo • Deposit ${room.deposit}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {inquiryCountByRoom[room._id] || 0} inquiry(s)
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => startEdit(room)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(room._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ADD / EDIT LISTING FORM */}
      {activeTab === 'add' && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Room Listing' : 'Add a New Room Listing'}
              </h3>
              <p className="text-xs text-slate-500">
                Provide clear rent, location, and facility details to attract compatible flatmates.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Listing Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Sunlit Private Room in Mission Loft"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Property Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the room, flatmates, vibe, and nearby transit..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="San Francisco"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Neighborhood / Area *
                </label>
                <input
                  type="text"
                  required
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Mission District"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Street Address (for Map Preview)
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="742 Valencia St, San Francisco, CA"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Monthly Rent ($/mo) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={form.rent}
                  onChange={(e) => setForm({ ...form, rent: e.target.value })}
                  placeholder="1400"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Security Deposit ($) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={form.deposit}
                  onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                  placeholder="1400"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Room Type *
                </label>
                <select
                  value={form.roomType}
                  onChange={(e) =>
                    setForm({ ...form, roomType: e.target.value as RoomListing['roomType'] })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                >
                  {ROOM_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Available From
                </label>
                <input
                  type="date"
                  value={form.availableFrom}
                  onChange={(e) => setForm({ ...form, availableFrom: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Facilities */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Facilities &amp; Amenities
              </label>
              <div className="flex flex-wrap gap-2">
                {FACILITY_OPTIONS.map((fac) => {
                  const active = form.facilities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => toggleFacility(fac)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                        active
                          ? 'bg-brand-50 border-brand-300 text-brand-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {fac}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Photo Upload (1 photo max) */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">
                Property Photo <span className="text-xs font-normal text-slate-400">(1 photo max)</span>
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <label className="flex-1 cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 transition p-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-600">
                  <UploadCloud className="h-5 w-5 text-brand-600" />
                  {uploading ? 'Uploading...' : form.photos.length > 0 ? 'Replace House Photo' : 'Upload House Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex-1 flex gap-2">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="Or paste an image URL..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addPhotoUrl}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Add
                  </button>
                </div>
              </div>

              {form.photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {form.photos.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative h-28 rounded-xl overflow-hidden border border-slate-200 group"
                    >
                      <img src={url} alt={`Room ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white opacity-90 hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Mark room as currently available
              </label>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 transition shadow-sm"
              >
                <PlusSquare className="h-4 w-4" />
                {submitting
                  ? 'Saving...'
                  : editingId
                  ? 'Save Changes'
                  : 'Publish Room Listing'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function MyListingsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="h-64 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
        }
      >
        <MyListingsContent />
      </Suspense>
    </AppShell>
  );
}
