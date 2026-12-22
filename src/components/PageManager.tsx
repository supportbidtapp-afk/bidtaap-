import { useState } from 'react';
import { Check, Code2, Edit3, Plus, Trash2 } from 'lucide-react';
import type { CmsPage } from '../types/cms';
import { blocksToBloggerHtml } from '../utils/contentBlocks';

interface PageManagerProps {
  pages: CmsPage[];
  loading: boolean;
  onNew: () => void;
  onEdit: (page: CmsPage) => void;
  onToggleStatus: (page: CmsPage) => void;
  onDelete: (pageId: string) => void;
}

export function PageManager({
  pages,
  loading,
  onNew,
  onEdit,
  onToggleStatus,
  onDelete,
}: PageManagerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyHtml = (page: CmsPage) => {
    const html = blocksToBloggerHtml(page.blocks);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(html).then(() => {
        setCopiedId(page.id);
        setTimeout(() => setCopiedId(null), 1800);
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#F4F6FA]">পেজসমূহ (Pages)</h2>
          <p className="mt-1 text-xs text-[#9AA4B2]">
            About Us, Contact Us, Privacy Policy বা যেকোনো নতুন স্ট্যাটিক পেজ তৈরি ও পরিচালনা করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F5C451] px-4 text-sm font-bold text-[#0B0E14] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          নতুন পেজ
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#232B3A] bg-[#121722]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#9AA4B2]">পেজ লোড হচ্ছে...</div>
        ) : pages.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#F4F6FA]">কোনো পেজ পাওয়া যায়নি</p>
            <button
              type="button"
              onClick={onNew}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14]"
            >
              <Plus className="h-3.5 w-3.5" />
              প্রথম পেজ তৈরি করুন
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="border-b border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#9AA4B2]">
                <tr>
                  <th className="px-4 py-3">পেজ শিরোনাম</th>
                  <th className="px-4 py-3">অবস্থা</th>
                  <th className="px-4 py-3">অবস্থান</th>
                  <th className="px-4 py-3 text-right">ভিউ</th>
                  <th className="px-4 py-3">হালনাগাদ</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3A]">
                {pages.map((pg) => (
                  <tr key={pg.id} className="transition-colors hover:bg-[#0B0E14]/60">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onEdit(pg)}
                        className="text-left text-sm font-semibold text-[#F4F6FA] hover:text-[#F5C451]"
                      >
                        {pg.title}
                      </button>
                      <p className="mt-0.5 font-mono text-xs text-[#9AA4B2]">
                        /p/{pg.slug}.html
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(pg)}
                        className={`text-xs font-semibold hover:underline ${
                          pg.status === 'published' ? 'text-emerald-400' : 'text-[#F5C451]'
                        }`}
                      >
                        {pg.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#9AA4B2]">
                      {[pg.showInMenu && 'মেনু', pg.showInFooter && 'ফুটার']
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#F4F6FA]">
                      {(pg.views || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#9AA4B2]">
                      {pg.updatedAt}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(pg)}
                          title="সম্পাদনা"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#F4F6FA] hover:border-[#F5C451] hover:text-[#F5C451]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyHtml(pg)}
                          title="Blogger HTML কপি"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F5C451]"
                        >
                          {copiedId === pg.id ? (
                            <Check className="h-3.5 w-3.5 text-[#F5C451]" />
                          ) : (
                            <Code2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(pg.id)}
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
