import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types/cms';

interface PendingUsersManagerProps {
  authToken: string;
  currentEmail: string;
  onNotice: (msg: string) => void;
  onPendingCountChange: (count: number) => void;
}

export function PendingUsersManager({
  authToken,
  currentEmail,
  onNotice,
  onPendingCountChange,
}: PendingUsersManagerProps) {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'ব্যবহারকারী তালিকা লোড করা যায়নি।');
        return;
      }
      const list = Array.isArray(data.users) ? (data.users as AuthUser[]) : [];
      setUsers(list);
      onPendingCountChange(
        list.filter((u) => u.role === 'user' && u.adminStatus === 'pending').length
      );
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [authToken, onPendingCountChange]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const runAction = async (
    userId: string,
    action: 'approve' | 'reject' | 'revoke' | 'delete',
    successMsg: string
  ) => {
    setBusyId(userId);
    setError(null);
    try {
      const url =
        action === 'delete'
          ? `/api/admin/users/${encodeURIComponent(userId)}`
          : `/api/admin/users/${encodeURIComponent(userId)}/${action}`;
      const res = await fetch(url, {
        method: action === 'delete' ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'কাজটি সম্পন্ন করা যায়নি।');
        return;
      }
      onNotice(successMsg);
      await loadUsers();
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const pendingUsers = users.filter((u) => u.role === 'user' && u.adminStatus === 'pending');
  const activeAdmins = users.filter((u) => u.role === 'admin');
  const regularUsers = users.filter((u) => u.role === 'user' && u.adminStatus !== 'pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#F4F6FA] sm:text-2xl">
            পেন্ডিং ইউজার ও অ্যাক্সেস কন্ট্রোল
          </h1>
          <p className="mt-1 text-xs text-[#9AA4B2]">
            প্রাইমারি অ্যাডমিন শুধুমাত্র ১টি জিমেইল। অন্য কেউ অ্যাডমিন হিসেবে সাইনআপ করলে সেটি এখানে পেন্ডিং থাকবে—আপনি অনুমোদন বা প্রত্যাখ্যান করতে পারবেন।
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#121722] px-3.5 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-500/30 bg-[#121722] p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA4B2]">
            <span>পেন্ডিং অ্যাডমিন অনুরোধ</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-300">
            {pendingUsers.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA4B2]">
            <span>অনুমোদিত অ্যাডমিন</span>
            <ShieldCheck className="h-4 w-4 text-[#F5C451]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F4F6FA]">
            {activeAdmins.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA4B2]">
            <span>সাধারণ ইউজার</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F4F6FA]">
            {regularUsers.length}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Pending Admin Requests Queue */}
      <div className="rounded-2xl border border-[#232B3A] bg-[#0F141E] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-[#F4F6FA]">
            পেন্ডিং অ্যাডমিন অনুরোধ ({pendingUsers.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8 text-xs text-[#9AA4B2]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            তালিকা লোড হচ্ছে...
          </div>
        ) : pendingUsers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#232B3A] bg-[#0B0E14] px-4 py-8 text-center text-xs text-[#9AA4B2]">
            বর্তমানে কোনো পেন্ডিং অ্যাডমিন অনুরোধ নেই। নতুন কেউ অ্যাডমিন অ্যাকাউন্টের জন্য আবেদন করলে এখানে দেখা যাবে।
          </div>
        ) : (
          <div className="space-y-3">
            {pendingUsers.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-[#121722] p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#F4F6FA]">{u.name}</p>
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      Pending
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-[#9AA4B2]">{u.email}</p>
                  <p className="mt-1 text-[11px] text-[#9AA4B2]">
                    আবেদনের তারিখ:{' '}
                    <span className="font-mono text-[#F4F6FA]">
                      {(u.requestedAdminAt || u.createdAt).slice(0, 10)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() =>
                      runAction(u.id, 'approve', `${u.name}-কে অ্যাডমিন অনুমোদন দেওয়া হয়েছে!`)
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C451] px-3.5 text-xs font-bold text-[#0B0E14] hover:brightness-95 disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    অনুমোদন দিন
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() =>
                      runAction(u.id, 'reject', `${u.name}-এর অ্যাডমিন অনুরোধ প্রত্যাখ্যান করা হয়েছে।`)
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                    প্রত্যাখ্যান
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Registered Users & Admins */}
      <div className="rounded-2xl border border-[#232B3A] bg-[#0F141E] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-4 w-4 text-[#F5C451]" />
          <h2 className="text-sm font-bold text-[#F4F6FA]">
            সকল নিবন্ধিত অ্যাকাউন্ট ({users.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#232B3A] text-[11px] uppercase text-[#9AA4B2]">
                <th className="py-2.5 pr-4 font-semibold">নাম ও ইমেইল</th>
                <th className="py-2.5 pr-4 font-semibold">রোল / স্ট্যাটাস</th>
                <th className="py-2.5 pr-4 font-semibold">যোগদান</th>
                <th className="py-2.5 text-right font-semibold">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232B3A]/70">
              {users.map((u) => {
                const isSelf = u.email.toLowerCase() === currentEmail.toLowerCase();
                return (
                  <tr key={u.id} className="hover:bg-[#141A26]/60">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#F4F6FA]">{u.name}</p>
                      <p className="font-mono text-[11px] text-[#9AA4B2]">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      {u.isPrimaryAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#F5C451]/40 bg-[#F5C451]/15 px-2 py-0.5 text-[11px] font-bold text-[#F5C451]">
                          <Crown className="h-3 w-3" />
                          প্রাইমারি অ্যাডমিন
                        </span>
                      ) : u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          অনুমোদিত অ্যাডমিন
                        </span>
                      ) : u.adminStatus === 'pending' ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                          <Clock className="h-3 w-3" />
                          পেন্ডিং অ্যাডমিন
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#232B3A] bg-[#121722] px-2 py-0.5 text-[11px] font-semibold text-[#9AA4B2]">
                          <User className="h-3 w-3" />
                          {u.adminStatus === 'rejected' ? 'ইউজার (প্রত্যাখ্যাত)' : 'সাধারণ ইউজার'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-[#9AA4B2]">
                      {u.createdAt}
                    </td>
                    <td className="py-3 text-right">
                      {u.isPrimaryAdmin ? (
                        <span className="text-[11px] text-[#9AA4B2]">সুরক্ষিত (১ম জিমেইল)</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {u.role === 'user' && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                runAction(u.id, 'approve', `${u.name}-কে অ্যাডমিন করা হয়েছে।`)
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/10 px-2.5 text-[11px] font-semibold text-[#F5C451] hover:bg-[#F5C451]/20 disabled:opacity-60"
                            >
                              <ShieldCheck className="h-3 w-3" />
                              অ্যাডমিন করুন
                            </button>
                          )}
                          {u.role === 'admin' && !isSelf && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                runAction(
                                  u.id,
                                  'revoke',
                                  `${u.name}-এর অ্যাডমিন অ্যাক্সেস বাতিল করে ইউজার করা হয়েছে।`
                                )
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-60"
                            >
                              <ShieldOff className="h-3 w-3" />
                              ইউজার করুন
                            </button>
                          )}
                          {!isSelf && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                runAction(u.id, 'delete', `${u.name}-এর অ্যাকাউন্ট মুছে ফেলা হয়েছে।`)
                              }
                              aria-label="মুছে ফেলুন"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2] hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
