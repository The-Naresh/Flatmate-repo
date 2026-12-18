'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, Lock, Mail, ArrowRight, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const { user, login, verifyEmailOtp, resendEmailOtp } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace('/dashboard');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      const authErr = err as Error & { requiresVerification?: boolean; email?: string };
      if (authErr.requiresVerification) {
        const targetEmail = authErr.email || email;
        setPendingEmail(targetEmail);
        setNotice(authErr.message || 'Please verify your email to continue.');
      } else {
        setError(authErr instanceof Error ? authErr.message : 'Login failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await verifyEmailOtp(pendingEmail, otp.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setNotice('');
    setResending(true);
    try {
      const res = await resendEmailOtp(pendingEmail);
      setNotice(res.message);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code.');
    } finally {
      setResending(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-600/25">
          <Home className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
          Welcome to NestMate
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Sign in to access your dashboard, flatmate matches, and room listings.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur-sm py-8 px-6 shadow-xl shadow-slate-200/60 rounded-2xl border border-slate-200/80 sm:px-8">
          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded-xl bg-brand-50 border border-brand-200 px-4 py-3 text-sm text-brand-800">
              {notice}
            </div>
          )}

          {devOtp && pendingEmail && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
              Dev preview OTP: <span className="font-bold tracking-widest">{devOtp}</span>
            </div>
          )}

          {pendingEmail ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600">
                Verify <span className="font-semibold text-slate-900">{pendingEmail}</span> with your 6-digit code.
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">6-Digit OTP</label>
                <div className="relative">
                  <ShieldCheck className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-center text-lg font-bold tracking-[0.4em] focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-brand-700 hover:to-brand-800 disabled:opacity-60 transition shadow-sm shadow-brand-600/20"
              >
                {submitting ? 'Verifying...' : 'Verify & Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPendingEmail('');
                    setOtp('');
                    setError('');
                    setNotice('');
                  }}
                  className="text-slate-500 hover:text-slate-800"
                >
                  Back to sign in
                </button>
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-brand-700 hover:to-brand-800 disabled:opacity-60 transition shadow-sm shadow-brand-600/20"
            >
              {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          )}

          {process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true' && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2.5">
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                Quick Demo Access
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin('alex@nestmate.dev', 'password123')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:bg-slate-100 transition"
                >
                  <span className="block text-xs font-semibold text-slate-800">Demo User</span>
                  <span className="block text-[11px] text-slate-500 truncate">alex@nestmate.dev</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin('admin@nestmate.dev', 'admin123')}
                  className="rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-left hover:bg-purple-100/70 transition"
                >
                  <span className="block text-xs font-semibold text-purple-900">Admin Panel</span>
                  <span className="block text-[11px] text-purple-600 truncate">admin@nestmate.dev</span>
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New to NestMate?{' '}
            <Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
