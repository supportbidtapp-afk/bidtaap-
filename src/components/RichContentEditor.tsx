import { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Heading2,
  Image as ImageIcon,
  List,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Plus,
  Quote,
  Save,
  Send,
  Trash2,
  Type,
  Lightbulb,
} from 'lucide-react';
import {
  COVER_IMAGE_GALLERY,
  type BlockAlign,
  type ButtonStyle,
  type CalloutTone,
  type CmsPage,
  type CmsPost,
  type ContentBlock,
  type ContentStatus,
} from '../types/cms';
import {
  blocksToBloggerHtml,
  createBlock,
  estimateReadingMinutes,
  sanitizeHref,
  slugifyTitle,
} from '../utils/contentBlocks';
import { ContentBlocksView } from './ContentBlocksView';

type EditorMode = 'write' | 'preview' | 'html';

const CATEGORIES = [
  'Bidtaap App',
  'App Reviews',
  'Technology',
  'Tutorials',
  'Android Apps',
  'News & Updates',
];

const BLOCK_BUTTONS: {
  type: ContentBlock['type'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { type: 'paragraph', label: 'প্যারাগ্রাফ', icon: Type },
  { type: 'heading', label: 'শিরোনাম', icon: Heading2 },
  { type: 'button', label: 'বাটন (CTA)', icon: MousePointerClick },
  { type: 'image', label: 'ছবি', icon: ImageIcon },
  { type: 'list', label: 'তালিকা', icon: List },
  { type: 'quote', label: 'উদ্ধৃতি', icon: Quote },
  { type: 'callout', label: 'টিপস বক্স', icon: Lightbulb },
  { type: 'code', label: 'কোড', icon: Code2 },
  { type: 'divider', label: 'ডিভাইডার', icon: Minus },
];

interface PostEditorProps {
  kind: 'post';
  initial?: CmsPost | null;
  saving: boolean;
  onSave: (payload: Partial<CmsPost>, publishNow: boolean) => Promise<void>;
  onCancel: () => void;
}

interface PageEditorProps {
  kind: 'page';
  initial?: CmsPage | null;
  saving: boolean;
  onSave: (payload: Partial<CmsPage>, publishNow: boolean) => Promise<void>;
  onCancel: () => void;
}

type RichContentEditorProps = PostEditorProps | PageEditorProps;

export function RichContentEditor(props: RichContentEditorProps) {
  const isPost = props.kind === 'post';
  const postInit = props.kind === 'post' ? props.initial : null;
  const pageInit = props.kind === 'page' ? props.initial : null;

  const [mode, setMode] = useState<EditorMode>('write');
  const [title, setTitle] = useState(postInit?.title ?? pageInit?.title ?? '');
  const [slug, setSlug] = useState(postInit?.slug ?? pageInit?.slug ?? '');
  const [excerpt, setExcerpt] = useState(postInit?.excerpt ?? '');
  const [category, setCategory] = useState(postInit?.category ?? 'Bidtaap App');
  const [labelsText, setLabelsText] = useState(postInit?.labels?.join(', ') ?? 'Bidtaap App, বাংলা');
  const [status, setStatus] = useState<ContentStatus>(
    postInit?.status ?? pageInit?.status ?? 'draft'
  );
  const [featured, setFeatured] = useState(postInit?.featured ?? false);
  const [popular, setPopular] = useState(postInit?.popular ?? false);
  const [allowComments, setAllowComments] = useState(postInit?.allowComments ?? true);
  const [showInMenu, setShowInMenu] = useState(pageInit?.showInMenu ?? false);
  const [showInFooter, setShowInFooter] = useState(pageInit?.showInFooter ?? true);
  const [coverImage, setCoverImage] = useState(
    postInit?.coverImage ?? COVER_IMAGE_GALLERY[0].url
  );
  const [coverAlt, setCoverAlt] = useState(postInit?.coverAlt ?? '');
  const [authorName, setAuthorName] = useState(postInit?.authorName ?? 'আরিফুল ইসলাম');
  const [authorRole, setAuthorRole] = useState(postInit?.authorRole ?? 'প্রধান সম্পাদক');
  const [metaTitle, setMetaTitle] = useState(postInit?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(
    postInit?.metaDescription ?? pageInit?.metaDescription ?? ''
  );
  const [publishedAt, setPublishedAt] = useState(
    postInit?.publishedAt ?? new Date().toISOString().slice(0, 10)
  );
  const [scheduledFor, setScheduledFor] = useState(postInit?.scheduledFor ?? '');
  const [blocks, setBlocks] = useState<ContentBlock[]>(
    () =>
      postInit?.blocks?.length
        ? postInit.blocks
        : pageInit?.blocks?.length
        ? pageInit.blocks
        : [createBlock('paragraph')]
  );
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const bloggerHtml = useMemo(() => blocksToBloggerHtml(blocks), [blocks]);
  const readTime = useMemo(() => estimateReadingMinutes(blocks), [blocks]);
  const wordCount = useMemo(() => {
    let count = 0;
    for (const b of blocks) {
      if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'quote') {
        count += b.text.trim().split(/\s+/).filter(Boolean).length;
      } else if (b.type === 'callout') {
        count += `${b.title} ${b.text}`.trim().split(/\s+/).filter(Boolean).length;
      } else if (b.type === 'list') {
        b.items.forEach((it) => {
          count += it.trim().split(/\s+/).filter(Boolean).length;
        });
      }
    }
    return count;
  }, [blocks]);

  const addBlock = (type: ContentBlock['type']) => {
    setBlocks((prev) => [...prev, createBlock(type)]);
    setMode('write');
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? ({ ...b, ...patch } as ContentBlock) : b))
    );
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    setBlocks((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const duplicateBlock = (idx: number) => {
    setBlocks((prev) => {
      const orig = prev[idx];
      const cloned = {
        ...orig,
        id: `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      } as ContentBlock;
      const copy = [...prev];
      copy.splice(idx + 1, 0, cloned);
      return copy;
    });
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => (prev.length > 1 ? prev.filter((b) => b.id !== id) : prev));
  };

  const handleCopyHtml = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(bloggerHtml).then(() => {
        setCopiedHtml(true);
        setTimeout(() => setCopiedHtml(false), 2000);
      });
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([bloggerHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyTitle(slug || title)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (publishNow: boolean) => {
    setLocalError(null);
    if (!title.trim()) {
      setLocalError(isPost ? 'পোস্টের শিরোনাম লিখুন।' : 'পেজের শিরোনাম লিখুন।');
      return;
    }
    const finalSlug = slug.trim() || slugifyTitle(title);
    if (props.kind === 'post') {
      const labels = labelsText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      await props.onSave(
        {
          title: title.trim(),
          slug: finalSlug,
          excerpt: excerpt.trim(),
          category,
          labels,
          status: publishNow ? 'published' : status,
          featured,
          popular,
          coverImage: coverImage.trim(),
          coverAlt: coverAlt.trim() || title.trim(),
          authorName: authorName.trim() || 'বিডট্যাপ সম্পাদক',
          authorRole: authorRole.trim() || 'সম্পাদকীয় দল',
          metaTitle: metaTitle.trim() || title.trim(),
          metaDescription: metaDescription.trim() || excerpt.trim().slice(0, 160),
          publishedAt,
          scheduledFor: scheduledFor || undefined,
          allowComments,
          blocks,
        },
        publishNow
      );
    } else {
      await props.onSave(
        {
          title: title.trim(),
          slug: finalSlug,
          status: publishNow ? 'published' : status === 'published' ? 'published' : 'draft',
          showInMenu,
          showInFooter,
          metaDescription: metaDescription.trim(),
          blocks,
        },
        publishNow
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232B3A] bg-[#121722] px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={props.onCancel}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            তালিকায় ফিরুন
          </button>
          <span className="text-sm font-bold text-[#F4F6FA]">
            {isPost
              ? postInit
                ? 'পোস্ট সম্পাদনা'
                : 'নতুন পোস্ট লিখুন'
              : pageInit
              ? 'পেজ সম্পাদনা'
              : 'নতুন পেজ তৈরি করুন'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#0B0E14] p-1">
            {(
              [
                { id: 'write', label: 'এডিটর', icon: Type },
                { id: 'preview', label: 'প্রিভিউ', icon: Eye },
                { id: 'html', label: 'Blogger HTML', icon: Code2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                  mode === id
                    ? 'bg-[#F5C451] text-[#0B0E14]'
                    : 'text-[#9AA4B2] hover:text-[#F4F6FA]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={props.saving}
            onClick={() => handleSubmit(false)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            সেভ করুন
          </button>

          <button
            type="button"
            disabled={props.saving}
            onClick={() => handleSubmit(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14] hover:opacity-90 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            প্রকাশ করুন
          </button>
        </div>
      </div>

      {localError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
          {localError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Main Composer Column */}
        <div className="space-y-4">
          {/* Title Input */}
          <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!postInit && !pageInit && !slug) {
                  // let user keep custom slug or auto-generate via button
                }
              }}
              placeholder={
                isPost
                  ? 'আকর্ষণীয় আর্টিকেলের শিরোনাম লিখুন...'
                  : 'পেজের শিরোনাম লিখুন (যেমন: About Us, Privacy Policy)...'
              }
              className="w-full border-0 bg-transparent text-xl font-bold text-[#F4F6FA] placeholder:text-[#64748B] focus:outline-none sm:text-2xl"
            />
            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#232B3A] pt-3 text-xs text-[#9AA4B2] tabular-nums">
              <span>শব্দ: {wordCount}</span>
              <span>·</span>
              <span>পড়ার সময়: ~{readTime} মিনিট</span>
              <span>·</span>
              <span>ব্লক: {blocks.length}টি</span>
            </div>
          </div>

          {/* Block Insertion Toolbar */}
          <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[#9AA4B2]">যোগ করুন:</span>
              {BLOCK_BUTTONS.map(({ type, label, icon: Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => addBlock(type)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    type === 'button'
                      ? 'border-[#F5C451]/60 bg-[#F5C451]/10 text-[#F5C451] hover:bg-[#F5C451] hover:text-[#0B0E14]'
                      : 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6FA] hover:border-[#F5C451]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* MODE: VISUAL BLOCK EDITOR */}
          {mode === 'write' && (
            <div className="space-y-3">
              {blocks.map((block, idx) => (
                <div
                  key={block.id}
                  className="rounded-xl border border-[#232B3A] bg-[#121722] p-4"
                >
                  {/* Block Header */}
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#232B3A] pb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C451]">
                      <span className="font-mono text-[11px] text-[#9AA4B2]">#{idx + 1}</span>
                      {block.type === 'paragraph' && 'প্যারাগ্রাফ'}
                      {block.type === 'heading' && `শিরোনাম (H${block.level})`}
                      {block.type === 'button' && 'কাস্টম বাটন (CTA / Download)'}
                      {block.type === 'image' && 'ছবি (Image)'}
                      {block.type === 'list' && (block.ordered ? 'সংখ্যাযুক্ত তালিকা' : 'বুলেট তালিকা')}
                      {block.type === 'quote' && 'উদ্ধৃতি (Quote)'}
                      {block.type === 'callout' && 'হাইলাইট টিপস বক্স'}
                      {block.type === 'code' && 'কোড ব্লক'}
                      {block.type === 'divider' && 'ডিভাইডার লাইন'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, -1)}
                        disabled={idx === 0}
                        title="উপরে নিন"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, 1)}
                        disabled={idx === blocks.length - 1}
                        title="নিচে নিন"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateBlock(idx)}
                        title="ডুপ্লিকেট করুন"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#232B3A] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F4F6FA]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        disabled={blocks.length === 1}
                        title="মুছে ফেলুন"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#232B3A] text-[#9AA4B2] hover:border-rose-500/60 hover:text-rose-400 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Block Body Inputs */}
                  {block.type === 'paragraph' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1">
                        {(
                          [
                            { id: 'justify', icon: AlignJustify, title: 'Justify' },
                            { id: 'left', icon: AlignLeft, title: 'Left' },
                            { id: 'center', icon: AlignCenter, title: 'Center' },
                            { id: 'right', icon: AlignRight, title: 'Right' },
                          ] as { id: BlockAlign; icon: React.ComponentType<{ className?: string }>; title: string }[]
                        ).map(({ id, icon: Icon, title: t }) => (
                          <button
                            key={id}
                            type="button"
                            title={t}
                            onClick={() => updateBlock(block.id, { align: id })}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded border text-xs ${
                              (block.align || 'justify') === id
                                ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                                : 'border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={4}
                        value={block.text}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        style={{ textAlign: block.align || 'justify' }}
                        placeholder="অনুচ্ছেদ লিখুন..."
                        className="w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm leading-relaxed text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                  )}

                  {block.type === 'heading' && (
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={block.level}
                        onChange={(e) =>
                          updateBlock(block.id, { level: Number(e.target.value) === 3 ? 3 : 2 })
                        }
                        className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs font-bold text-[#F5C451]"
                      >
                        <option value={2}>H2 (প্রধান)</option>
                        <option value={3}>H3 (উপ-শিরোনাম)</option>
                      </select>
                      <input
                        type="text"
                        value={block.text}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        placeholder="শিরোনাম লিখুন..."
                        className="h-10 min-w-0 flex-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm font-bold text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                  )}

                  {block.type === 'button' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="text-[11px] font-semibold text-[#9AA4B2]">
                            বাটনের লেখা (Label)
                          </label>
                          <input
                            type="text"
                            value={block.label}
                            onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                            placeholder="যেমন: অ্যাপ ডাউনলোড করুন"
                            className="mt-1 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#9AA4B2]">
                            বাটনের লিংক (URL)
                          </label>
                          <input
                            type="url"
                            value={block.url}
                            onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                            placeholder="https://bidtaap.com/..."
                            className="mt-1 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={block.style}
                          onChange={(e) =>
                            updateBlock(block.id, { style: e.target.value as ButtonStyle })
                          }
                          className="h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                        >
                          <option value="primary">সোনালি প্রাইমারি</option>
                          <option value="download">ডাউনলোড বাটন (আইকনসহ)</option>
                          <option value="outline">আউটলাইন বাটন</option>
                          <option value="dark">ডার্ক বাটন</option>
                        </select>
                        <select
                          value={block.align}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              align: e.target.value as 'left' | 'center' | 'right',
                            })
                          }
                          className="h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                        >
                          <option value="left">বামে</option>
                          <option value="center">মাঝে</option>
                          <option value="right">ডানে</option>
                        </select>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9AA4B2]">
                          <input
                            type="checkbox"
                            checked={block.newTab}
                            onChange={(e) => updateBlock(block.id, { newTab: e.target.checked })}
                            className="accent-[#F5C451]"
                          />
                          নতুন ট্যাবে খুলবে
                        </label>
                      </div>
                      {/* Live Button Preview */}
                      <div
                        className="rounded-lg border border-dashed border-[#232B3A] bg-[#0B0E14] p-4"
                        style={{
                          ['--brand-yellow' as string]: '#F5C451',
                          ['--text-primary' as string]: '#F4F6FA',
                          ['--bg-card' as string]: '#121722',
                          ['--border-color' as string]: '#232B3A',
                        }}
                      >
                        <ContentBlocksView blocks={[block]} />
                      </div>
                    </div>
                  )}

                  {block.type === 'image' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={block.url}
                          onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                          placeholder="ছবির URL লিখুন..."
                          className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA]"
                        />
                        <input
                          type="text"
                          value={block.alt}
                          onChange={(e) => updateBlock(block.id, { alt: e.target.value })}
                          placeholder="SEO Alt টেক্সট"
                          className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                        />
                      </div>
                      <input
                        type="text"
                        value={block.caption || ''}
                        onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                        placeholder="ক্যাপশন (ঐচ্ছিক)"
                        className="h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {COVER_IMAGE_GALLERY.map((g) => (
                          <button
                            key={g.url}
                            type="button"
                            onClick={() => updateBlock(block.id, { url: g.url, alt: g.label })}
                            className="rounded border border-[#232B3A] bg-[#0B0E14] px-2 py-1 text-[11px] text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F5C451]"
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <div className="overflow-hidden rounded-lg border border-[#232B3A] bg-[#0B0E14]">
                        <img
                          src={sanitizeHref(block.url)}
                          alt={block.alt}
                          className="max-h-48 w-full object-cover"
                        />
                      </div>
                    </div>
                  )}

                  {block.type === 'list' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, { ordered: !block.ordered })}
                          className="rounded border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs font-semibold text-[#F5C451]"
                        >
                          {block.ordered ? '১, ২, ৩ তালিকা (বদলান)' : '• বুলেট তালিকা (বদলান)'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, { items: [...block.items, ''] })
                          }
                          className="inline-flex items-center gap-1 rounded border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs text-[#F4F6FA] hover:border-[#F5C451]"
                        >
                          <Plus className="h-3 w-3" /> পয়েন্ট
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        value={block.items.join('\n')}
                        onChange={(e) =>
                          updateBlock(block.id, { items: e.target.value.split('\n') })
                        }
                        placeholder="প্রতি লাইনে একটি করে পয়েন্ট লিখুন..."
                        className="w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA]"
                      />
                    </div>
                  )}

                  {block.type === 'quote' && (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={block.text}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        placeholder="উদ্ধৃতি লিখুন..."
                        className="w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm italic text-[#F4F6FA]"
                      />
                      <div className="flex items-center gap-2">
                        <MessageSquareQuote className="h-4 w-4 text-[#9AA4B2]" />
                        <input
                          type="text"
                          value={block.author || ''}
                          onChange={(e) => updateBlock(block.id, { author: e.target.value })}
                          placeholder="উদ্ধৃত ব্যক্তির নাম (ঐচ্ছিক)"
                          className="h-9 flex-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                        />
                      </div>
                    </div>
                  )}

                  {block.type === 'callout' && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <select
                          value={block.tone}
                          onChange={(e) =>
                            updateBlock(block.id, { tone: e.target.value as CalloutTone })
                          }
                          className="h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                        >
                          <option value="tip">টিপস (সোনালি)</option>
                          <option value="info">তথ্য (নীল)</option>
                          <option value="warning">সতর্কতা (অ্যাম্বার)</option>
                        </select>
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          placeholder="বক্সের শিরোনাম"
                          className="h-9 flex-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs font-bold text-[#F4F6FA]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={block.text}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        placeholder="মূল বার্তা লিখুন..."
                        className="w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA]"
                      />
                    </div>
                  )}

                  {block.type === 'code' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={block.language}
                        onChange={(e) => updateBlock(block.id, { language: e.target.value })}
                        placeholder="ভাষা (css, html, js, bash)"
                        className="h-8 w-40 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F5C451]"
                      />
                      <textarea
                        rows={5}
                        dir="ltr"
                        value={block.code}
                        onChange={(e) => updateBlock(block.id, { code: e.target.value })}
                        className="w-full rounded-lg border border-[#232B3A] bg-[#070A0F] p-3 font-mono text-xs text-[#F4F6FA]"
                      />
                    </div>
                  )}

                  {block.type === 'divider' && (
                    <hr className="my-2 border-0 border-t border-[#232B3A]" />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* MODE: LIVE PREVIEW */}
          {mode === 'preview' && (
            <div
              className="rounded-xl border border-[#232B3A] bg-[#0B0E14] p-6 sm:p-8"
              style={{
                ['--bg-primary' as string]: '#0B0E14',
                ['--bg-card' as string]: '#121722',
                ['--brand-yellow' as string]: '#F5C451',
                ['--text-primary' as string]: '#F4F6FA',
                ['--text-secondary' as string]: '#9AA4B2',
                ['--border-color' as string]: '#232B3A',
              }}
            >
              <h1 className="text-2xl font-bold leading-snug text-[#F4F6FA] sm:text-3xl">
                {title || 'শিরোনামহীন লেখা'}
              </h1>
              {isPost && (
                <p className="mt-2 text-xs text-[#9AA4B2]">
                  {category} · {authorName} · {publishedAt} · {readTime} মিনিট পাঠ
                </p>
              )}
              {isPost && coverImage && (
                <div className="my-5 overflow-hidden rounded-xl border border-[#232B3A]">
                  <img
                    src={sanitizeHref(coverImage)}
                    alt={coverAlt || title}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
              )}
              <div className="mt-5">
                <ContentBlocksView blocks={blocks} />
              </div>
            </div>
          )}

          {/* MODE: BLOGGER HTML EXPORT */}
          {mode === 'html' && (
            <div className="overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232B3A] bg-[#121722] px-4 py-3">
                <span className="text-xs font-semibold text-[#F5C451]">
                  Google Blogger Post/Page HTML (সরাসরি পেস্ট করার উপযোগী)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyHtml}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    {copiedHtml ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#F5C451]" /> কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> HTML কপি
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadHtml}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-3 py-1.5 text-xs font-bold text-[#0B0E14]"
                  >
                    <Download className="h-3.5 w-3.5" /> .html ডাউনলোড
                  </button>
                </div>
              </div>
              <pre className="code-scroll max-h-[520px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[#F4F6FA]">
                <code>{bloggerHtml}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Right Blogger-Style Settings Inspector */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-4 space-y-4">
            <h3 className="border-b border-[#232B3A] pb-2.5 text-xs font-bold text-[#F5C451]">
              {isPost ? 'পোস্ট সেটিংস' : 'পেজ সেটিংস'}
            </h3>

            <div>
              <label className="text-[11px] font-semibold text-[#9AA4B2]">স্ট্যাটাস</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs font-semibold text-[#F4F6FA]"
              >
                <option value="draft">ড্রাফট (Draft)</option>
                <option value="published">প্রকাশিত (Published)</option>
                {isPost && <option value="scheduled">শিডিউল্ড (Scheduled)</option>}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#9AA4B2]">পার্মালিংক (Slug)</label>
                <button
                  type="button"
                  onClick={() => setSlug(slugifyTitle(title))}
                  className="text-[11px] font-semibold text-[#F5C451] hover:underline"
                >
                  অটো-তৈরি
                </button>
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="english-seo-slug"
                className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA]"
              />
            </div>

            {isPost ? (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[#9AA4B2]">বিভাগ (Category)</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#9AA4B2]">
                    লেবেল / ট্যাগ (কমা দিয়ে আলাদা)
                  </label>
                  <input
                    type="text"
                    value={labelsText}
                    onChange={(e) => setLabelsText(e.target.value)}
                    placeholder="Bidtaap App, Android, বাংলা"
                    className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs text-[#F4F6FA]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#9AA4B2]">সংক্ষিপ্ত সারসংক্ষেপ</label>
                  <textarea
                    rows={3}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="হোমপেজ কার্ডে যা দেখাবে..."
                    className="mt-1 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-2.5 text-xs text-[#F4F6FA]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-[#9AA4B2]">প্রকাশের তারিখ</label>
                    <input
                      type="date"
                      value={publishedAt}
                      onChange={(e) => setPublishedAt(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2 text-xs text-[#F4F6FA]"
                    />
                  </div>
                  {status === 'scheduled' && (
                    <div>
                      <label className="text-[11px] font-semibold text-[#9AA4B2]">শিডিউল সময়</label>
                      <input
                        type="date"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2 text-xs text-[#F4F6FA]"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="লেখকের নাম"
                    className="h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 text-xs text-[#F4F6FA]"
                  />
                  <input
                    type="text"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="পদবি"
                    className="h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 text-xs text-[#F4F6FA]"
                  />
                </div>

                <div className="space-y-2 border-t border-[#232B3A] pt-3 text-xs text-[#F4F6FA]">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>নির্বাচিত (Featured Post)</span>
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="accent-[#F5C451]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>জনপ্রিয় (Popular List)</span>
                    <input
                      type="checkbox"
                      checked={popular}
                      onChange={(e) => setPopular(e.target.checked)}
                      className="accent-[#F5C451]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>মন্তব্য চালু রাখুন</span>
                    <input
                      type="checkbox"
                      checked={allowComments}
                      onChange={(e) => setAllowComments(e.target.checked)}
                      className="accent-[#F5C451]"
                    />
                  </label>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-xs text-[#F4F6FA]">
                <label className="flex cursor-pointer items-center justify-between">
                  <span>হেডার মেনুতে দেখান</span>
                  <input
                    type="checkbox"
                    checked={showInMenu}
                    onChange={(e) => setShowInMenu(e.target.checked)}
                    className="accent-[#F5C451]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>ফুটারে দেখান</span>
                  <input
                    type="checkbox"
                    checked={showInFooter}
                    onChange={(e) => setShowInFooter(e.target.checked)}
                    className="accent-[#F5C451]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Cover Image Picker (Posts) */}
          {isPost && (
            <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-4 space-y-3">
              <h3 className="text-xs font-bold text-[#F5C451]">কভার ছবি (Thumbnail)</h3>
              <div className="overflow-hidden rounded-lg border border-[#232B3A] bg-[#0B0E14]">
                <img
                  src={sanitizeHref(coverImage)}
                  alt={coverAlt || 'Cover'}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="ছবির URL"
                className="h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 font-mono text-[11px] text-[#F4F6FA]"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {COVER_IMAGE_GALLERY.map((g) => (
                  <button
                    key={g.url}
                    type="button"
                    onClick={() => {
                      setCoverImage(g.url);
                      setCoverAlt(g.label);
                    }}
                    className={`overflow-hidden rounded border ${
                      coverImage === g.url ? 'border-[#F5C451]' : 'border-[#232B3A]'
                    }`}
                  >
                    <img src={g.url} alt={g.label} className="aspect-[4/3] w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SEO Search Description */}
          <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[#F5C451]">সার্চ ও SEO মেটা</h3>
            {isPost && (
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="SEO শিরোনাম (ঐচ্ছিক)"
                className="h-9 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 text-xs text-[#F4F6FA]"
              />
            )}
            <textarea
              rows={3}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Google ও AI সার্চে যে সংক্ষিপ্ত বিবরণ দেখাবে..."
              className="w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-2.5 text-xs text-[#F4F6FA]"
            />
            <p className="text-right font-mono text-[11px] tabular-nums text-[#9AA4B2]">
              {metaDescription.length} / 160
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
