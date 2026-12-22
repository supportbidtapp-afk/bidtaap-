import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL, type AuthUser } from '../types/cms';

interface AdminLoginModalProps {
  open: boolean;
  needsSetup: boolean;
  hasPrimaryAdmin: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser, pendingAdminApproval?: boolean) => void;
  onNeedSetup?: () => void;
}

type ModalMode = 'login' | 'register' | 'setup';

export function AdminLoginModal({
  open,
  needsSetup,
  hasPrimaryAdmin,
  onClose,
  onAuthenticated,
  onNeedSetup,
}: AdminLoginModalProps) {
  const [mode, setMode] = useState<ModalMode>(needsSetup ? 'setup' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState<'user' | 'admin'>('user');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setPassword('');
      setConfirmPassword('');
      setMode(needsSetup ? 'setup' : 'login');
      setAccountType(needsSetup ? 'admin' : 'user');
    }
  }, [open, needsSetup]);

  if (!open) return null;

  const isSignup = mode === 'register' || mode === 'setup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const atCount = (cleanEmail.match(/@/g) || []).length;
    if (isSignup && cleanName.length < 2) {
      setError('আপনার পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    if (atCount > 1) {
      setError('ইমেইল ঠিকানায় একাধিক @ চিহ্ন থাকতে পারবে না। সঠিক Gmail লিখুন।');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (isSignup) {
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
      const endpoint =
        mode === 'setup'
          ? '/api/auth/setup'
          : mode === 'register'
          ? '/api/auth/register'
          : '/api/auth/login';

      const payload =
        mode === 'login'
          ? { email: cleanEmail, password }
          : mode === 'setup'
          ? { name: cleanName, email: cleanEmail, password }
          : { name: cleanName, email: cleanEmail, password, accountType };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      let data: {
        error?: string;
        token?: string;
        email?: string;
        user?: AuthUser;
        needsSetup?: boolean;
        pendingAdminApproval?: boolean;
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (data.needsSetup) {
          setMode('setup');
          setAccountType('admin');
          if (onNeedSetup) onNeedSetup();
          setError('এই সার্ভারে এখনো প্রাইমারি অ্যাডমিন সেট করা নেই — নিচে একবার তৈরি করুন।');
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
      if (typeof data.token === 'string' && data.user) {
        onAuthenticated(data.token, data.user, Boolean(data.pendingAdminApproval));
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
                {mode === 'setup'
                  ? 'প্রাইমারি অ্যাডমিন সেটআপ'
                  : mode === 'register'
                  ? 'নতুন অ্যাকাউন্ট তৈরি করুন'
                  : 'অ্যাকাউন্ট লগইন'}
              </h2>
              <p className="mt-0.5 text-xs text-[#9AA4B2]">
                {mode === 'setup'
                  ? 'শুধুমাত্র ১ম জিমেইলটি প্রাইমারি অ্যাডমিন হিসেবে নিবন্ধিত হবে'
                  : mode === 'register'
                  ? 'সাধারণ ইউজার অ্যাকাউন্ট অথবা অ্যাডমিন অ্যাক্সেসের অনুরোধ পাঠান'
                  : 'প্রোফাইল অথবা অনুমোদিত অ্যাডমিন প্যানেলে প্রবেশ করুন'}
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

        {/* Mode Switcher Tabs (hidden during first-run setup) */}
        {mode !== 'setup' && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[#232B3A] bg-[#0B0E14] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                mode === 'login'
                  ? 'bg-[#F5C451] text-[#0B0E14]'
                  : 'text-[#9AA4B2] hover:text-[#F4F6FA]'
              }`}
            >
              লগইন করুন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                mode === 'register'
                  ? 'bg-[#F5C451] text-[#0B0E14]'
                  : 'text-[#9AA4B2] hover:text-[#F4F6FA]'
              }`}
            >
              নতুন অ্যাকাউন্ট
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {isSignup && (
            <div>
              <label htmlFor="auth-name-input" className="block text-xs font-semibold text-[#9AA4B2]">
                আপনার নাম
              </label>
              <input
                id="auth-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: রাফি আহমেদ"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="admin-email-input" className="block text-xs font-semibold text-[#9AA4B2]">
              জিমেইল / ইমেইল ঠিকানা
            </label>
            <input
              id="admin-email-input"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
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
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? 'কমপক্ষে ৮ অক্ষর' : 'আপনার পাসওয়ার্ড'}
                className="h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] pr-11 pl-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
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

          {isSignup && (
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
                className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#64748B] focus:border-[#F5C451] focus:outline-none"
              />
            </div>
          )}

          {/* Account Type Picker on Signup */}
          {mode === 'register' && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#9AA4B2]">অ্যাকাউন্টের ধরন</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountType('user')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                    accountType === 'user'
                      ? 'border-[#F5C451] bg-[#F5C451]/10 text-[#F4F6FA]'
                      : 'border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2] hover:border-[#39455B]'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0 text-[#F5C451]" />
                  <div>
                    <p className="text-xs font-bold">ইউজার</p>
                    <p className="text-[10px] opacity-80">নিজস্ব প্রোফাইল</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('admin')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                    accountType === 'admin'
                      ? 'border-[#F5C451] bg-[#F5C451]/10 text-[#F4F6FA]'
                      : 'border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2] hover:border-[#39455B]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#F5C451]" />
                  <div>
                    <p className="text-xs font-bold">অ্যাডমিন</p>
                    <p className="text-[10px] opacity-80">
                      {hasPrimaryAdmin ? 'পেন্ডিং অনুমোদন' : 'প্রাইমারি অ্যাডমিন'}
                    </p>
                  </div>
                </button>
              </div>
              {accountType === 'admin' && hasPrimaryAdmin && (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-200">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    এই সাইটে ইতিমধ্যে ১টি প্রাইমারি অ্যাডমিন জিমেইল সক্রিয় আছে। নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি করলে সেটি{' '}
                    <strong>Pending</strong> অবস্থায় প্রাইমারি অ্যাডমিনের প্যানেলে চলে যাবে। অনুমোদন না হওয়া পর্যন্ত আপনি শুধুমাত্র আপনার প্রোফাইল দেখতে পারবেন।
                  </span>
                </div>
              )}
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
            <span>
              {mode === 'setup'
                ? 'প্রাইমারি অ্যাডমিন তৈরি করুন'
                : mode === 'register'
                ? accountType === 'admin' && hasPrimaryAdmin
                  ? 'অ্যাডমিন অনুরোধ পাঠান (Pending)'
                  : 'অ্যাকাউন্ট তৈরি করুন'
                : 'লগইন করুন'}
            </span>
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[#9AA4B2]">
          নিরাপত্তার জন্য পাসওয়ার্ড ব্রাউজারে নয়; সরাসরি সার্ভারে এনক্রিপ্টেডভাবে যাচাই করা হয়।
        </p>
      </div>
    </div>
  );
}
