'use client';

import { ShieldCheck, Clock, ShieldAlert, Shield } from 'lucide-react';
import { VerificationStatus } from '@/lib/types';

export default function VerificationBadge({ status }: { status?: VerificationStatus }) {
  const s = status || 'unverified';
  if (s === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
        <ShieldCheck className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  if (s === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">
        <Clock className="h-3.5 w-3.5" />
        Pending Review
      </span>
    );
  }
  if (s === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 border border-rose-200">
        <ShieldAlert className="h-3.5 w-3.5" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
      <Shield className="h-3.5 w-3.5" />
      Unverified
    </span>
  );
}
