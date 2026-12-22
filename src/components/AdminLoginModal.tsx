import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../types/cms';

interface AdminLoginModalProps {
  open: boolean;
  needsSetup: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, email: string) => void;
  onNeedSetup?: () => void;
}

export function AdminLoginModal({
  open,
  needsSetup,
  onClose,
  onAuthenticated,
  onNeedSetup,
}: AdminLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setPassword('');
      setConfirmPassword('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const atCount = (cleanEmail.match(/@/g) || []).length;
    if (atCount > 1) {
      setError('ইমেইল ঠিকানায় একাধিক @ চিহ্ন থাকতে পারবে না। সঠিক Gmail লিখুন।');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (needsSetup) {
      if (password.length < 8) {
        setError('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
        return;
      }
      if (password !== confirmPassword) {
        setError('পাসওয়ার্ড দুটি মেলেনি। আবার যাচাই করুন।');
        return;
      }
    } else if (!password) {
      setError('পাসওয়ার্ড লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const rawText = await res.text();
      let data: { error?: string; token?: string; email?: string; needsSetup?: boolean } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (data.needsSetup && onNeedSetup) {
          onNeedSetup();
          setError('এই সার্ভারে এখনো অ্যাডমিন অ্যাকাউন্ট সেট করা নেই — নিচে একবার সেট করে প্রবেশ করুন।');
          return;
        }
        if (data.error) {
          setError(data.error);
          return;
        }
        setError(
          res.status === 404 || res.status === 405
            ? 'সার্ভার API পাওয়া যায়নি। Vercel-এ ডিপ্লয় করলে Environment Variables সেট করে পুনরায় ডিপ্লয় করুন।'
            : `লগইন ব্যর্থ হয়েছে (HTTP ${res.status})। আবার চেষ্টা করুন।`
        );
        return;
      }
      if (typeof data.token === 'string' && typeof data.email === 'string') {
        onAuthenticated(data.token, data.email);
      } else {
        setError('সার্ভার থেকে বৈধ সেশন পাওয়া যায়নি।');
      }
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-login-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#232B3A] bg-[#121722] p-6 text-[#F4F6FA] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt="Bidtaap"
              className="h-10 w-10 shrink-0 rounded-xl border border-[#232B3A] object-cover"
            />
            <div>
              <h2 id="bt-login-modal-title" className="text-lg font-bold text-[#F4F6FA]">
                {needsSetup ? 'অ্যাডমিন অ্যাকাউন্ট সেট করুন' : 'অ্যাডমিন প্যানেল লগইন'}
              </h2>
              <p className="mt-0.5 text-xs text-[#9AA4B2]">
                {needsSetup
                  ? 'প্রথমবার ব্যবহারের জন্য আপনার ইমেইল ও নিরাপদ পাসওয়ার্ড দিন'
                  : 'অ্যাডমিন প্যানেল খুলতে ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-email-input" className="block text-xs font-semibold text-[#9AA4B2]">
              অ্যাডমিন জিমেইল / ইমেইল
            </label>
            <input
              id="admin-email-input"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              className="mt-1.5 h-11 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password-input" className="block text-xs font-semibold text-[#9AA4B2]">
              পাসওয়ার্ড
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'কমপক্ষে ৮ অক্ষর' : 'আপনার পাসওয়ার্ড'}
                className="h-11 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] pr-11 pl-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#9AA4B2] hover:text-[#F4F6FA]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div>
              <label
                htmlFor="admin-confirm-input"
                className="block text-xs font-semibold text-[#9AA4B2]"
              >
                পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="admin-confirm-input"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="একই পাসওয়ার্ড পুনরায় লিখুন"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#F5C451] text-sm font-bold text-[#0B0E14] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{needsSetup ? 'অ্যাকাউন্ট তৈরি ও প্রবেশ করুন' : 'লগইন করুন'}</span>
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[#9AA4B2]">
          নিরাপত্তার জন্য পাসওয়ার্ড ব্রাউজার বা XML ফাইলে সংরক্ষণ করা হয় না; সরাসরি সার্ভারে এনক্রিপ্টেডভাবে যাচাই করা হয়।
        </p>
      </div>
    </div>
  );
}
