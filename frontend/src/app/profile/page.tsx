'use client';

import React, { useEffect, useState } from 'react';
import {
  Camera,
  Edit3,
  Save,
  ShieldCheck,
  UploadCloud,
  MapPin,
  Briefcase,
  DollarSign,
  CheckCircle2,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import VerificationBadge from '@/components/VerificationBadge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, uploadImages } from '@/lib/api';
import { LifestylePreferences, ProfileCompletion, User } from '@/lib/types';

export default function ProfilePage() {
  const { user, profileCompletion, setAuthState } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState({
    name: '',
    avatar: '',
    phone: '',
    age: '',
    gender: '',
    occupation: '',
    bio: '',
    city: '',
    area: '',
    address: '',
    minBudget: '600',
    maxBudget: '1600',
    lookingForFlatmate: true,
    lifestyle: {
      sleepSchedule: 'Flexible',
      cleanliness: 'Tidy',
      smoking: 'Non-smoker',
      drinking: 'Social',
      pets: 'Pet Friendly',
      foodPreference: 'Flexible',
      workSchedule: 'Hybrid',
      guests: 'Occasionally',
    } as LifestylePreferences,
  });

  const [verifyForm, setVerifyForm] = useState({
    documentType: 'Passport',
    documentNumber: '',
    documentUrl: '',
  });

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      avatar: user.avatar || '',
      phone: user.phone || '',
      age: user.age ? String(user.age) : '',
      gender: user.gender || '',
      occupation: user.occupation || '',
      bio: user.bio || '',
      city: user.location?.city || '',
      area: user.location?.area || '',
      address: user.location?.address || '',
      minBudget: String(user.budget?.min ?? 600),
      maxBudget: String(user.budget?.max ?? 1600),
      lookingForFlatmate: user.lookingForFlatmate ?? true,
      lifestyle: {
        sleepSchedule: user.lifestyle?.sleepSchedule || 'Flexible',
        cleanliness: user.lifestyle?.cleanliness || 'Tidy',
        smoking: user.lifestyle?.smoking || 'Non-smoker',
        drinking: user.lifestyle?.drinking || 'Social',
        pets: user.lifestyle?.pets || 'Pet Friendly',
        foodPreference: user.lifestyle?.foodPreference || 'Flexible',
        workSchedule: user.lifestyle?.workSchedule || 'Hybrid',
        guests: user.lifestyle?.guests || 'Occasionally',
      },
    });
    setVerifyForm({
      documentType: user.verification?.documentType || 'Passport',
      documentNumber: user.verification?.documentNumber || '',
      documentUrl: user.verification?.documentUrl || '',
    });
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setUploadingAvatar(true);
    try {
      const [url] = await uploadImages([e.target.files[0]]);
      const res = await apiFetch<{ user: User; profileCompletion: ProfileCompletion }>(
        '/api/profile',
        { method: 'PUT', body: JSON.stringify({ avatar: url }) }
      );
      setAuthState(res.user, res.profileCompletion);
      setForm((prev) => ({ ...prev, avatar: url }));
      setNotice({ type: 'success', text: 'Profile picture updated.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload avatar.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setUploadingDoc(true);
    try {
      const [url] = await uploadImages([e.target.files[0]]);
      setVerifyForm((prev) => ({ ...prev, documentUrl: url }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload document image.',
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiFetch<{
        user: User;
        profileCompletion: ProfileCompletion;
        message: string;
      }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          avatar: form.avatar,
          phone: form.phone,
          age: form.age ? Number(form.age) : undefined,
          gender: form.gender,
          occupation: form.occupation,
          bio: form.bio,
          lookingForFlatmate: form.lookingForFlatmate,
          location: {
            city: form.city,
            area: form.area,
            address: form.address,
          },
          budget: {
            min: Number(form.minBudget),
            max: Number(form.maxBudget),
          },
          lifestyle: form.lifestyle,
        }),
      });
      setAuthState(res.user, res.profileCompletion);
      setEditing(false);
      setNotice({ type: 'success', text: res.message || 'Profile saved.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingVerify(true);
    setNotice(null);
    try {
      const res = await apiFetch<{
        user: User;
        profileCompletion: ProfileCompletion;
        message: string;
      }>('/api/profile/verify', {
        method: 'POST',
        body: JSON.stringify(verifyForm),
      });
      setAuthState(res.user, res.profileCompletion);
      setNotice({ type: 'success', text: res.message });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Verification submission failed.',
      });
    } finally {
      setSubmittingVerify(false);
    }
  };

  if (!user) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Top Profile Header Card */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <img
                src={
                  form.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2d7ff9&color=fff`
                }
                alt={user.name}
                className="h-20 w-20 rounded-full object-cover border-2 border-slate-200"
              />
              <label
                className="absolute -bottom-1 -right-1 cursor-pointer rounded-full bg-brand-600 p-2 text-white shadow-sm hover:bg-brand-700 transition"
                title="Change profile photo"
              >
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                <VerificationBadge status={user.verification?.status} />
              </div>
              <p className="text-sm text-slate-500 mt-0.5">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                {user.occupation && (
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    {user.occupation}
                  </span>
                )}
                {user.location?.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {user.location.area ? `${user.location.area}, ` : ''}
                    {user.location.city}
                  </span>
                )}
                {user.budget?.max && (
                  <span className="inline-flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                    ${user.budget.min}–${user.budget.max}/mo
                  </span>
                )}
              </div>
              {uploadingAvatar && (
                <p className="text-xs text-brand-600 mt-1">Uploading new profile picture...</p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-3">
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500">Profile Completion</span>
              <p className="text-lg font-bold text-brand-700">
                {profileCompletion?.percentage ?? 0}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              {editing ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Cancel Editing
                </>
              ) : (
                <>
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal, Occupation, Location, Budget & Lifestyle */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 shadow-xs p-6 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Personal Details & Lifestyle Preferences
              </h3>
              {editing && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  disabled={!editing}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Phone</label>
                <input
                  type="text"
                  disabled={!editing}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (415) 555-0199"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Age</label>
                <input
                  type="number"
                  min={18}
                  max={99}
                  disabled={!editing}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Gender</label>
                <select
                  disabled={!editing}
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white disabled:bg-slate-50"
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Occupation</label>
                <input
                  type="text"
                  disabled={!editing}
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">City</label>
                <input
                  type="text"
                  disabled={!editing}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Preferred Neighborhood
                </label>
                <input
                  type="text"
                  disabled={!editing}
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Min Budget ($)
                  </label>
                  <input
                    type="number"
                    disabled={!editing}
                    value={form.minBudget}
                    onChange={(e) => setForm({ ...form, minBudget: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Max Budget ($)
                  </label>
                  <input
                    type="number"
                    disabled={!editing}
                    value={form.maxBudget}
                    onChange={(e) => setForm({ ...form, maxBudget: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-500 mb-1">Bio</label>
                <textarea
                  rows={3}
                  disabled={!editing}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Tell potential flatmates about your routine and what you are looking for..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
            </div>

            {/* Lifestyle Preferences */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">Lifestyle Preferences</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  {
                    key: 'sleepSchedule',
                    label: 'Sleep Schedule',
                    options: ['Early Bird', 'Night Owl', 'Flexible'],
                  },
                  {
                    key: 'cleanliness',
                    label: 'Cleanliness',
                    options: ['Neat Freak', 'Tidy', 'Relaxed'],
                  },
                  {
                    key: 'smoking',
                    label: 'Smoking',
                    options: ['Non-smoker', 'Occasional', 'Smoker'],
                  },
                  {
                    key: 'drinking',
                    label: 'Drinking',
                    options: ['Never', 'Social', 'Regular'],
                  },
                  {
                    key: 'pets',
                    label: 'Pets',
                    options: ['No Pets', 'Pet Friendly', 'Has Pets'],
                  },
                  {
                    key: 'foodPreference',
                    label: 'Food',
                    options: ['Vegetarian', 'Vegan', 'Non-Veg', 'Flexible'],
                  },
                  {
                    key: 'workSchedule',
                    label: 'Work Style',
                    options: ['WFH', 'Hybrid', 'Office', 'Student'],
                  },
                  {
                    key: 'guests',
                    label: 'Guests',
                    options: ['Rarely', 'Occasionally', 'Often'],
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      {field.label}
                    </label>
                    <select
                      disabled={!editing}
                      value={form.lifestyle[field.key as keyof LifestylePreferences]}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          lifestyle: {
                            ...prev.lifestyle,
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white disabled:bg-slate-50"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </form>

          {/* Identity Verification Card */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-6 space-y-5 self-start">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand-600" />
                <h3 className="text-base font-bold text-slate-900">Identity Verification</h3>
              </div>
              <VerificationBadge status={user.verification?.status} />
            </div>

            {user.verification?.status === 'verified' ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Your identity is verified!
                </p>
                <p>
                  Document: {user.verification.documentType} ({user.verification.documentNumber})
                </p>
                {user.verification.reviewNote && <p>Note: {user.verification.reviewNote}</p>}
              </div>
            ) : (
              <>
                {user.verification?.status === 'pending' && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
                    Your verification request is currently under review by an admin.
                  </div>
                )}

                {user.verification?.status === 'rejected' && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800">
                    <p className="font-semibold">Previous submission rejected</p>
                    {user.verification.reviewNote && (
                      <p className="mt-0.5">{user.verification.reviewNote}</p>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmitVerification} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Government ID Type
                    </label>
                    <select
                      value={verifyForm.documentType}
                      onChange={(e) =>
                        setVerifyForm({ ...verifyForm, documentType: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                    >
                      <option value="Passport">Passport</option>
                      <option value="Driver License">Driver License</option>
                      <option value="National ID">National ID</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Document Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyForm.documentNumber}
                      onChange={(e) =>
                        setVerifyForm({ ...verifyForm, documentNumber: e.target.value })
                      }
                      placeholder="e.g. P-894210"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Upload ID Photo
                    </label>
                    <label className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition p-3 flex items-center justify-center gap-2 text-xs font-medium text-slate-600">
                      <UploadCloud className="h-4 w-4 text-brand-600" />
                      {uploadingDoc ? 'Uploading...' : 'Upload ID Document'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleDocUpload}
                        className="hidden"
                      />
                    </label>
                    {verifyForm.documentUrl && (
                      <img
                        src={verifyForm.documentUrl}
                        alt="ID Preview"
                        className="mt-2 h-28 w-full object-cover rounded-xl border border-slate-200"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingVerify || uploadingDoc}
                    className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60 transition"
                  >
                    {submittingVerify ? 'Submitting...' : 'Submit for Verification'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
