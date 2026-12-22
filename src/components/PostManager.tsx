import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { CmsPost } from '../types/cms';
import { blocksToBloggerHtml } from '../utils/contentBlocks';

interface PostManagerProps {
  posts: CmsPost[];
  loading: boolean;
  onNew: () => void;
  onEdit: (post: CmsPost) => void;
  onDuplicate: (post: CmsPost) => void;
  onToggleStatus: (post: CmsPost) => void;
  onDelete: (postId: string) => void;
  onViewLive: (postId: string) => void;
}

type FilterStatus = 'all' | 'published' | 'draft' | 'scheduled';

export function PostManager({
  posts,
  loading,
  onNew,
  onEdit,
  onDuplicate,
  onToggleStatus,
  onDelete,
  onViewLive,
}: PostManagerProps) {
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q)
      );
    });
  }, [posts, filter, query]);

  const counts = useMemo(
    () => ({
      all: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      draft: posts.filter((p) => p.status === 'draft').length,
      scheduled: posts.filter((p) => p.status === 'scheduled').length,
    }),
    [posts]
  );

  const copyPostHtml = (post: CmsPost) => {
    const html = blocksToBloggerHtml(post.blocks);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(html).then(() => {
        setCopiedId(post.id);
        setTimeout(() => setCopiedId(null), 1800);
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#F4F6FA]">পোস্টসমূহ (Posts)</h2>
          <p className="mt-1 text-xs text-[#9AA4B2]">
            নতুন আর্টিকেল লিখুন, বাটন যুক্ত করুন, ড্রাফট সংরক্ষণ করুন এবং Blogger HTML এক্সপোর্ট করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F5C451] px-4 text-sm font-bold text-[#0B0E14] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          নতুন পোস্ট
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#121722] p-1">
          {(
            [
              { id: 'all', label: `সব (${counts.all})` },
              { id: 'published', label: `প্রকাশিত (${counts.published})` },
              { id: 'draft', label: `ড্রাফট (${counts.draft})` },
              { id: 'scheduled', label: `শিডিউল্ড (${counts.scheduled})` },
            ] as { id: FilterStatus; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                filter === tab.id
                  ? 'bg-[#F5C451] text-[#0B0E14]'
                  : 'text-[#9AA4B2] hover:text-[#F4F6FA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="relative flex w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#9AA4B2]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="পোস্ট খুঁজুন..."
            className="h-9 w-full rounded-lg border border-[#232B3A] bg-[#121722] pr-3 pl-9 text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
          />
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#232B3A] bg-[#121722]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#9AA4B2]">পোস্ট লোড হচ্ছে...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#F4F6FA]">কোনো পোস্ট পাওয়া যায়নি</p>
            <p className="mt-1 text-xs text-[#9AA4B2]">
              নতুন একটি আর্টিকেল লিখে শুরু করুন।
            </p>
            <button
              type="button"
              onClick={onNew}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14]"
            >
              <Plus className="h-3.5 w-3.5" />
              প্রথম পোস্ট লিখুন
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="border-b border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#9AA4B2]">
                <tr>
                  <th className="px-4 py-3">শিরোনাম</th>
                  <th className="px-4 py-3">অবস্থা</th>
                  <th className="px-4 py-3">বিভাগ</th>
                  <th className="px-4 py-3 text-right">ভিউ</th>
                  <th className="px-4 py-3">তারিখ</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3A]">
                {filtered.map((post) => (
                  <tr key={post.id} className="transition-colors hover:bg-[#0B0E14]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={post.coverImage}
                          alt={post.coverAlt || post.title}
                          className="h-11 w-16 shrink-0 rounded-md border border-[#232B3A] object-cover"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onEdit(post)}
                            className="line-clamp-1 text-left text-sm font-semibold text-[#F4F6FA] hover:text-[#F5C451]"
                          >
                            {post.featured && (
                              <Star className="mr-1 inline h-3.5 w-3.5 fill-[#F5C451] text-[#F5C451]" />
                            )}
                            {post.title}
                          </button>
                          <p className="mt-0.5 text-xs text-[#9AA4B2]">
                            {post.authorName} · {post.readTimeMinutes} মিনিট · {post.blocks.length} ব্লক
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(post)}
                        title="অবস্থা পরিবর্তন করুন"
                        className={`whitespace-nowrap text-xs font-semibold hover:underline ${
                          post.status === 'published'
                            ? 'text-emerald-400'
                            : post.status === 'scheduled'
                            ? 'text-sky-400'
                            : 'text-[#F5C451]'
                        }`}
                      >
                        {post.status === 'published'
                          ? 'প্রকাশিত'
                          : post.status === 'scheduled'
                          ? 'শিডিউল্ড'
                          : 'ড্রাফট'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#9AA4B2]">{post.category}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#F4F6FA]">
                      {(post.views || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#9AA4B2]">
                      {post.publishedAt}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(post)}
                          title="সম্পাদনা"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#F4F6FA] hover:border-[#F5C451] hover:text-[#F5C451]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewLive(post.id)}
                          title="লাইভ প্রিভিউতে দেখুন"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyPostHtml(post)}
                          title="Blogger HTML কপি"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F5C451]"
                        >
                          {copiedId === post.id ? (
                            <Check className="h-3.5 w-3.5 text-[#F5C451]" />
                          ) : (
                            <Code2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(post)}
                          title="ডুপ্লিকেট"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(post.id)}
                          title="মুছে ফেলুন"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-rose-500/60 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
