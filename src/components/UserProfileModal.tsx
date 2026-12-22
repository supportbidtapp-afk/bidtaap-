import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Clock,
  Loader2,
  LogOut,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL, type AuthUser } from '../types/cms';

interface UserProfileModalProps {
  open: boolean;
  user: AuthUser | null;
  authToken: string | null;
  onClose: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onLogout: () => void;
}

export function UserProfileModal({
  open,
  user,
  authToken,
  onClose,
  onUserUpdated,
  onLogout,
}: UserProfileModalProps) {
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number>(0);

  useEffect(() => {
    if (open && user) {
      setName(user.name);
      setNotice(null);
      setError(null);
      try {
        const raw = JSON.parse(localStorage.getItem('bidtaap-preview-bookmarks') || '[]');
        setSavedCount(Array.isArray(raw) ? raw.length : 0);
      } catch {
        setSavedCount(0);
      }
    }
  }, [open, user]);

  if (!open || !user) return null;

  const initials = (user.name || user.email).trim().slice(0, 1).toUpperCase();

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setError(null);
    setNotice(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('সঠিক নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'নাম আপডেট করা যায়নি।');
        return;
      }
      if (data.user) {
        onUserUpdated(data.user as AuthUser);
        setNotice('প্রোফাইল নাম সফলভাবে আপডেট হয়েছে।');
      }
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestAdmin = async () => {
    if (!authToken) return;
    setError(null);
    setNotice(null);
    setRequesting(true);
    try {
      const res = await fetch('/api/auth/request-admin', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'অনুরোধ পাঠানো যায়নি।');
        return;
      }
      if (data.user) {
        onUserUpdated(data.user as AuthUser);
      }
      setNotice(data.message || 'আপনার অ্যাডমিন অ্যাক্সেস অনুরোধ পেন্ডিং তালিকায় পাঠানো হয়েছে।');
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-profile-modal-title"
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
              className="h-9 w-9 shrink-0 rounded-xl border border-[#232B3A] object-cover"
            />
            <div>
              <h2 id="bt-profile-modal-title" className="text-lg font-bold text-[#F4F6FA]">
                আমার প্রোফাইল
              </h2>
              <p className="mt-0.5 text-xs text-[#9AA4B2]">সাধারণ ব্যবহারকারী অ্যাকাউন্ট</p>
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

        {/* Profile Identity Card */}
        <div className="mt-5 flex items-center gap-3.5 rounded-xl border border-[#232B3A] bg-[#0B0E14] p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#F5C451]/40 bg-[#F5C451]/15 text-lg font-bold text-[#F5C451]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#F4F6FA]">{user.name}</p>
            <p className="truncate font-mono text-xs text-[#9AA4B2]">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#232B3A] bg-[#121722] px-2 py-0.5 text-[#9AA4B2]">
                <User className="h-3 w-3" />
                ইউজার অ্যাকাউন্ট
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#232B3A] bg-[#121722] px-2 py-0.5 text-[#9AA4B2]">
                <Bookmark className="h-3 w-3 text-[#F5C451]" />
                সংরক্ষিত পোস্ট: {savedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Admin Request Status Notice (Never grants Admin UI!) */}
        {user.adminStatus === 'pending' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold text-amber-300">অ্যাডমিন অনুরোধ পেন্ডিং আছে</p>
              <p className="mt-0.5 leading-relaxed text-amber-100/90">
                আপনার অ্যাডমিন অ্যাক্সেসের অনুরোধ প্রাইমারি অ্যাডমিন প্যানেলে পাঠানো হয়েছে। অনুমোদন না দেওয়া পর্যন্ত আপনি শুধুমাত্র আপনার ইউজার প্রোফাইল দেখতে পারবেন।
              </p>
            </div>
          </div>
        )}

        {user.adminStatus === 'rejected' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-bold text-rose-300">অ্যাডমিন অনুরোধ অনুমোদিত হয়নি</p>
              <p className="mt-0.5 leading-relaxed text-rose-100/90">
                আপনার অ্যাকাউন্টটি সাধারণ ইউজার হিসেবে সক্রিয় আছে। প্রয়োজনে আবার অনুরোধ পাঠাতে পারেন।
              </p>
            </div>
          </div>
        )}

        {/* Editable Name Form */}
        <form onSubmit={handleSaveName} className="mt-4 space-y-3">
          <div>
            <label htmlFor="profile-name-input" className="block text-xs font-semibold text-[#9AA4B2]">
              প্রোফাইলের নাম
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="profile-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14] hover:opacity-90 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                সংরক্ষণ
              </button>
            </div>
          </div>
          <p className="text-[11px] text-[#9AA4B2]">
            যোগদানের তারিখ: <span className="font-mono text-[#F4F6FA]">{user.createdAt}</span>
          </p>
        </form>

        {(notice || error) && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              error
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {error ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{error || notice}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 border-t border-[#232B3A] pt-4">
          {user.adminStatus !== 'pending' && user.role !== 'admin' && (
            <button
              type="button"
              disabled={requesting}
              onClick={handleRequestAdmin}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#F5C451] hover:border-[#F5C451] disabled:opacity-60"
            >
              {requesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              {user.adminStatus === 'rejected'
                ? 'পুনরায় অ্যাডমিন অ্যাক্সেসের অনুরোধ পাঠান'
                : 'অ্যাডমিন অ্যাক্সেসের অনুরোধ পাঠান'}
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            লগআউট করুন
          </button>
        </div>
      </div>
    </div>
  );
}
