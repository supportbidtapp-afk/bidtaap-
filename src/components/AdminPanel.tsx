import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Files,
  Globe,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  LogOut,
  Megaphone,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import {
  COLOR_PRESETS,
  DEFAULT_THEME_CONFIG,
  FONT_OPTIONS,
  type ColorPalette,
  type FeatureToggles,
  type NavLinkItem,
  type ThemeConfig,
} from '../types/themeConfig';
import {
  BRAND_LOGO_URL,
  type CmsOverview,
  type CmsPage,
  type CmsPost,
} from '../types/cms';
import { generateLlmsTxt, generateRobotsTxt } from '../utils/generateBloggerXml';
import { PostManager } from './PostManager';
import { PageManager } from './PageManager';
import { RichContentEditor } from './RichContentEditor';
import { VisitorDashboard } from './VisitorDashboard';
import { PendingUsersManager } from './PendingUsersManager';

type AdminWorkspace = 'overview' | 'posts' | 'pages' | 'analytics' | 'users' | 'theme';

type AdminSection =
  | 'colors'
  | 'typography'
  | 'branding'
  | 'app'
  | 'ai-seo'
  | 'features'
  | 'navigation'
  | 'ads'
  | 'seo';

interface AdminPanelProps {
  config: ThemeConfig;
  authToken: string;
  adminEmail: string;
  onChange: (next: ThemeConfig) => void;
  onReset: () => void;
  onDownloadXml: () => void;
  onGoPreview: () => void;
  onPostsChanged: () => void;
  onViewPostLive: (postId: string) => void;
  onLogout: () => void;
}

const WORKSPACE_ITEMS: {
  id: AdminWorkspace;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'analytics', label: 'ভিজিটর ড্যাশবোর্ড', icon: BarChart3 },
  { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'posts', label: 'পোস্টসমূহ', icon: FileText },
  { id: 'pages', label: 'পেজসমূহ', icon: Files },
  { id: 'users', label: 'পেন্ডিং ইউজার', icon: Users },
  { id: 'theme', label: 'থিম ডিজাইনার', icon: Palette },
];

const SECTION_TABS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'colors', label: 'কালার সিস্টেম', icon: Palette },
  { id: 'typography', label: 'ফন্ট ও ভাষা', icon: Type },
  { id: 'app', label: 'অ্যাপ ডাউনলোড', icon: Smartphone },
  { id: 'ai-seo', label: 'AI ও Google SEO', icon: Sparkles },
  { id: 'branding', label: 'ব্র্যান্ডিং ও হিরো', icon: Sliders },
  { id: 'features', label: 'লেআউট ও ফিচার', icon: LayoutGrid },
  { id: 'navigation', label: 'মেনু ও লিংক', icon: Link2 },
  { id: 'ads', label: 'বিজ্ঞাপন ও নিউজলেটার', icon: Megaphone },
  { id: 'seo', label: 'কাস্টম কোড ও মেটা', icon: Code2 },
];

const FEATURE_LABELS: { key: keyof FeatureToggles; label: string; desc: string }[] = [
  { key: 'showTopNotice', label: 'টপ অ্যানাউন্সমেন্ট বার', desc: 'হেডারের একদম উপরে সোনালি নোটিশ স্ট্রিপ' },
  { key: 'showTicker', label: 'ব্রেকিং নিউজ টিকার', desc: 'সর্বশেষ শিরোনামের স্ক্রলিং আপডেট বার' },
  { key: 'stickyHeader', label: 'স্টিকি হেডার', desc: 'স্ক্রল করার সময় মেনু বার উপরে স্থির থাকবে' },
  { key: 'showTranslate', label: 'ভাষা অনুবাদ (Translate)', desc: 'হেডারে বাংলা/ইংরেজি সহ ৮টি ভাষার ড্রপডাউন' },
  { key: 'showHeaderAppBtn', label: 'হেডার অ্যাপ ডাউনলোড বাটন', desc: 'মেনুর পাশে সরাসরি অ্যাপ ডাউনলোড বোতাম' },
  { key: 'showReadingProgress', label: 'রিডিং প্রগ্রেস বার', desc: 'পোস্ট পড়ার অগ্রগতি দেখানোর উপরের রেখা' },
  { key: 'showBreadcrumbs', label: 'ব্রেডক্রাম্ব নেভিগেশন', desc: 'হোম / বিভাগ / পোস্ট শিরোনাম পথ' },
  { key: 'showReadingTime', label: 'পড়ার আনুমানিক সময়', desc: 'প্রতি পোস্টে স্বয়ংক্রিয় মিনিট হিসাব' },
  { key: 'showFontResizer', label: 'ফন্ট সাইজ রিসাইজার (A- / A+)', desc: 'পাঠকের জন্য বড় বা ছোট করার বাটন' },
  { key: 'showToc', label: 'স্বয়ংক্রিয় সূচিপত্র (TOC)', desc: 'শিরোনাম থেকে ক্লিকেবল সূচিপত্র তৈরি' },
  { key: 'showCopyCode', label: 'কোড কপি বাটন', desc: 'পোস্টের কোড ব্লকে এক-ক্লিক কপি সুবিধা' },
  { key: 'showBookmarks', label: 'বুকমার্ক / সংরক্ষণ', desc: 'পাঠকের ব্রাউজারে পোস্ট সেভ করার তালিকা' },
  { key: 'showShareBar', label: 'সোশ্যাল শেয়ার বার', desc: 'ফেসবুক, এক্স, হোয়াটসঅ্যাপ ও লিংক কপি' },
  { key: 'showAuthorBox', label: 'লেখক পরিচিতি বক্স', desc: 'পোস্টের নিচে লেখকের সংক্ষিপ্ত বিবরণ' },
  { key: 'showRelatedPosts', label: 'সম্পর্কিত আর্টিকেল', desc: 'একই বিভাগের আরও ৩টি পোস্ট প্রদর্শন' },
  { key: 'showCategories', label: 'বিভাগসমূহ গ্রিড', desc: 'হোমপেজে ৬টি প্রধান বিভাগের কার্ড' },
  { key: 'showAppShowcase', label: 'অ্যাপ ডাউনলোড শোকেস', desc: 'হোমপেজে APK/Play Store ডাউনলোড অংশ' },
  { key: 'showFaq', label: 'FAQ সেকশন (AI ও Google)', desc: 'হোমপেজে প্রশ্নোত্তর ও FAQPage স্কিমা' },
  { key: 'showNewsletter', label: 'নিউজলেটার বক্স', desc: 'হোমপেজে ইমেইল সাবস্ক্রিপশন ফর্ম' },
  { key: 'showBackToTop', label: 'উপরে যান বাটন', desc: 'স্ক্রল করলে নিচে ফ্লোটিং অ্যারো বাটন' },
  { key: 'showCookieBanner', label: 'কুকি নোটিশ ব্যানার', desc: 'নতুন দর্শকদের জন্য গ্রহণযোগ্যতা বার্তা' },
];

const COLOR_FIELDS: { key: keyof ColorPalette; label: string; cssVar: string }[] = [
  { key: 'bgPrimary', label: 'প্রধান ব্যাকগ্রাউন্ড', cssVar: '--bg-primary' },
  { key: 'bgCard', label: 'কার্ড ও সারফেস', cssVar: '--bg-card' },
  { key: 'brandYellow', label: 'ব্র্যান্ড অ্যাকসেন্ট (গোল্ড)', cssVar: '--brand-yellow' },
  { key: 'textPrimary', label: 'প্রধান টেক্সট', cssVar: '--text-primary' },
  { key: 'textSecondary', label: 'সেকেন্ডারি টেক্সট', cssVar: '--text-secondary' },
  { key: 'borderColor', label: 'বর্ডার রঙ', cssVar: '--border-color' },
];

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function LinkEditor({
  title,
  items,
  onChange,
}: {
  title: string;
  items: NavLinkItem[];
  onChange: (next: NavLinkItem[]) => void;
}) {
  const addItem = () => {
    onChange([...items, { id: `l-${Date.now()}`, label: 'নতুন লিংক', url: '/' }]);
  };

  const updateItem = (id: string, field: 'label' | 'url', value: string) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#F4F6FA]">{title}</h3>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-[#F5C451] hover:border-[#F5C451]"
        >
          <Plus className="h-3.5 w-3.5" />
          যোগ করুন
        </button>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => (
          <div key={item.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
            <input
              type="text"
              value={item.label}
              onChange={(e) => updateItem(item.id, 'label', e.target.value)}
              placeholder="লেবেল"
              className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
            />
            <input
              type="text"
              value={item.url}
              onChange={(e) => updateItem(item.id, 'url', e.target.value)}
              placeholder="/search/label/..."
              className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#9AA4B2] focus:border-[#F5C451] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              aria-label="লিংক মুছুন"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2] hover:border-rose-500/60 hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPanel({
  config,
  authToken,
  adminEmail,
  onChange,
  onReset,
  onDownloadXml,
  onGoPreview,
  onPostsChanged,
  onViewPostLive,
  onLogout,
}: AdminPanelProps) {
  const [workspace, setWorkspace] = useState<AdminWorkspace>('analytics');
  const [section, setSection] = useState<AdminSection>('colors');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<'llms' | 'robots' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // CMS data state
  const [overview, setOverview] = useState<CmsOverview | null>(null);
  const [posts, setPosts] = useState<CmsPost[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [cmsLoading, setCmsLoading] = useState<boolean>(false);
  const [savingCms, setSavingCms] = useState<boolean>(false);
  const [editingPost, setEditingPost] = useState<CmsPost | 'new' | null>(null);
  const [editingPage, setEditingPage] = useState<CmsPage | 'new' | null>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const llmsTxt = useMemo(() => generateLlmsTxt(config), [config]);
  const robotsTxt = useMemo(() => generateRobotsTxt(config), [config]);

  const flash = useCallback((msg: string) => {
    setSavedNotice(msg);
    setErrorBanner(null);
    setTimeout(() => setSavedNotice(null), 2600);
  }, []);

  const loadCmsData = useCallback(async () => {
    setCmsLoading(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [ovRes, postsRes, pagesRes] = await Promise.all([
        fetch('/api/cms/overview', { headers }),
        fetch('/api/cms/posts', { headers }),
        fetch('/api/cms/pages', { headers }),
      ]);
      if (ovRes.ok) {
        const ovData = (await ovRes.json()) as CmsOverview;
        setOverview(ovData);
        if (typeof ovData.pendingAdminRequests === 'number') {
          setPendingCount(ovData.pendingAdminRequests);
        }
      }
      if (postsRes.ok) {
        const pd = await postsRes.json();
        setPosts(Array.isArray(pd.posts) ? pd.posts : []);
      }
      if (pagesRes.ok) {
        const pgd = await pagesRes.json();
        setPages(Array.isArray(pgd.pages) ? pgd.pages : []);
      }
    } catch {
      setErrorBanner('CMS ডাটা লোড করা যায়নি।');
    } finally {
      setCmsLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadCmsData();
  }, [loadCmsData]);

  const handleSavePost = async (payload: Partial<CmsPost>, publishNow: boolean) => {
    setSavingCms(true);
    setErrorBanner(null);
    try {
      const isNew = editingPost === 'new' || !editingPost;
      const url = isNew ? '/api/cms/posts' : `/api/cms/posts/${encodeURIComponent(editingPost.id)}`;
      const method = isNew ? 'POST' : 'PUT';
      const body = {
        ...payload,
        status: publishNow ? 'published' : payload.status || 'draft',
      };
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorBanner(data.error || 'পোস্ট সংরক্ষণ করা যায়নি।');
        return;
      }
      setEditingPost(null);
      await loadCmsData();
      onPostsChanged();
      flash(publishNow ? 'পোস্ট প্রকাশিত হয়েছে!' : 'ড্রাফট সংরক্ষিত হয়েছে');
    } catch {
      setErrorBanner('সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setSavingCms(false);
    }
  };

  const handleDuplicatePost = async (post: CmsPost) => {
    setSavingCms(true);
    try {
      const { id: _id, views: _v, ...rest } = post;
      const res = await fetch('/api/cms/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ...rest,
          title: `${post.title} (কপি)`,
          slug: `${post.slug}-copy-${Date.now().toString().slice(-4)}`,
          status: 'draft',
          featured: false,
        }),
      });
      if (res.ok) {
        await loadCmsData();
        onPostsChanged();
        flash('পোস্টের কপি তৈরি হয়েছে');
      }
    } finally {
      setSavingCms(false);
    }
  };

  const handleTogglePostStatus = async (post: CmsPost) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/cms/posts/${encodeURIComponent(post.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadCmsData();
      onPostsChanged();
      flash(nextStatus === 'published' ? 'পোস্ট প্রকাশ করা হয়েছে' : 'পোস্ট ড্রাফটে সরানো হয়েছে');
    }
  };

  const handleDeletePost = async (postId: string) => {
    const res = await fetch(`/api/cms/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await loadCmsData();
      onPostsChanged();
      flash('পোস্ট মুছে ফেলা হয়েছে');
    }
  };

  const handleSavePage = async (payload: Partial<CmsPage>, publishNow: boolean) => {
    setSavingCms(true);
    setErrorBanner(null);
    try {
      const isNew = editingPage === 'new' || !editingPage;
      const url = isNew ? '/api/cms/pages' : `/api/cms/pages/${encodeURIComponent(editingPage.id)}`;
      const method = isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ...payload,
          status: publishNow ? 'published' : payload.status || 'draft',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorBanner(data.error || 'পেজ সংরক্ষণ করা যায়নি।');
        return;
      }
      setEditingPage(null);
      await loadCmsData();
      onPostsChanged();
      flash(publishNow ? 'পেজ প্রকাশিত হয়েছে!' : 'পেজ ড্রাফট সংরক্ষিত হয়েছে');
    } catch {
      setErrorBanner('সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setSavingCms(false);
    }
  };

  const handleTogglePageStatus = async (page: CmsPage) => {
    const nextStatus = page.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/cms/pages/${encodeURIComponent(page.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadCmsData();
      onPostsChanged();
      flash(nextStatus === 'published' ? 'পেজ প্রকাশ করা হয়েছে' : 'পেজ ড্রাফটে সরানো হয়েছে');
    }
  };

  const handleDeletePage = async (pageId: string) => {
    const res = await fetch(`/api/cms/pages/${encodeURIComponent(pageId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await loadCmsData();
      onPostsChanged();
      flash('পেজ মুছে ফেলা হয়েছে');
    }
  };

  const copySnippet = (kind: 'llms' | 'robots', text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedFile(kind);
        setTimeout(() => setCopiedFile(null), 2000);
      });
    }
  };

  const updateColor = (key: keyof ColorPalette, value: string) => {
    onChange({
      ...config,
      colors: { ...config.colors, [key]: value },
    });
  };

  const applyPreset = (presetColors: ColorPalette) => {
    onChange({ ...config, colors: { ...presetColors } });
    flash('কালার প্রিসেট প্রয়োগ করা হয়েছে');
  };

  const toggleFeature = (key: keyof FeatureToggles) => {
    onChange({
      ...config,
      features: { ...config.features, [key]: !config.features[key] },
    });
  };

  const updateApp = (patch: Partial<ThemeConfig['appDownload']>) => {
    onChange({
      ...config,
      appDownload: { ...config.appDownload, ...patch },
    });
  };

  const updateAiSeo = (patch: Partial<ThemeConfig['aiSeo']>) => {
    onChange({
      ...config,
      aiSeo: { ...config.aiSeo, ...patch },
    });
  };

  const addFaq = () => {
    updateAiSeo({
      faqItems: [
        ...config.aiSeo.faqItems,
        { id: `faq-${Date.now()}`, question: '', answer: '' },
      ],
    });
  };

  const updateFaq = (id: string, field: 'question' | 'answer', value: string) => {
    updateAiSeo({
      faqItems: config.aiSeo.faqItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    });
  };

  const removeFaq = (id: string) => {
    updateAiSeo({
      faqItems: config.aiSeo.faqItems.filter((item) => item.id !== id),
    });
  };

  const exportConfigJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bidtaap-admin-config.json';
    a.click();
    URL.revokeObjectURL(url);
    flash('কনফিগ ব্যাকআপ ডাউনলোড হয়েছে');
  };

  const importConfigJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object' && parsed.colors && parsed.features) {
          onChange({
            ...DEFAULT_THEME_CONFIG,
            ...parsed,
            colors: { ...DEFAULT_THEME_CONFIG.colors, ...parsed.colors },
            features: { ...DEFAULT_THEME_CONFIG.features, ...parsed.features },
            ads: { ...DEFAULT_THEME_CONFIG.ads, ...(parsed.ads || {}) },
            appDownload: {
              ...DEFAULT_THEME_CONFIG.appDownload,
              ...(parsed.appDownload || {}),
            },
            aiSeo: {
              ...DEFAULT_THEME_CONFIG.aiSeo,
              ...(parsed.aiSeo || {}),
              faqItems: Array.isArray(parsed.aiSeo?.faqItems)
                ? parsed.aiSeo.faqItems
                : DEFAULT_THEME_CONFIG.aiSeo.faqItems,
            },
          });
          flash('কনফিগ সফলভাবে রিস্টোর হয়েছে');
        } else {
          flash('অবৈধ JSON ফাইল');
        }
      } catch {
        flash('ফাইল পড়া যায়নি');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const adSlots: {
    key: keyof ThemeConfig['ads'];
    label: string;
    desc: string;
  }[] = [
    { key: 'belowHeader', label: 'হেডারের নিচে (HTML10)', desc: 'সকল পেজের উপরে ব্যানার বিজ্ঞাপন' },
    { key: 'homepage', label: 'হোমপেজ ব্যানার (HTML11)', desc: 'হিরো সেকশনের নিচে বিজ্ঞাপন স্থান' },
    {
      key: 'inArticle',
      label: 'আর্টিকেলের ভেতরে (HTML12)',
      desc: `পোস্টের ${config.inArticleAdParagraph} নম্বর প্যারাগ্রাফের পরে স্বয়ংক্রিয়ভাবে যুক্ত হবে`,
    },
    { key: 'sidebar', label: 'সাইডবার (HTML13)', desc: 'ডান বা বাম সাইডবারে রেসপন্সিভ বিজ্ঞাপন' },
    { key: 'footer', label: 'ফুটারের উপরে (HTML14)', desc: 'ফুটার সেকশনের আগে ব্যানার স্থান' },
  ];

  const cleanDomain = (config.domain || 'https://bidtaap.com').replace(/\/+$/, '');
  const titleLen = config.aiSeo.googleSearchTitle.length;
  const metaLen = config.metaDescription.length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B0E14] text-[#F4F6FA]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        {/* Primary Blogger Admin Workspace Sidebar */}
        <aside className="flex shrink-0 flex-col justify-between rounded-2xl border border-[#232B3A] bg-[#0F141E] p-4 lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)] lg:w-[252px]">
          <div>
            {/* Brand Header Card */}
            <div
              className="flex items-center gap-3 rounded-xl border border-[#232B3A] p-3"
              style={{
                background:
                  'linear-gradient(135deg, rgba(245,196,81,0.10) 0%, rgba(11,14,20,0.9) 100%)',
              }}
            >
              <img
                src={BRAND_LOGO_URL}
                alt="Bidtaap"
                className="h-10 w-10 shrink-0 rounded-xl border border-[#2F3A4E] object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#F4F6FA]">
                  {config.siteTitle || 'বিডট্যাপ'} স্টুডিও
                </p>
                <p className="truncate font-mono text-[11px] text-[#9AA4B2]">
                  {config.domain.replace(/^https?:\/\//, '')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setWorkspace('posts');
                setEditingPost('new');
                setEditingPage(null);
              }}
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#F5C451] text-sm font-bold text-[#0B0E14] transition-opacity hover:opacity-90"
            >
              <FilePlus2 className="h-4 w-4" />
              নতুন পোস্ট লিখুন
            </button>

            {/* Primary Nav (1st Menu: Visitor Dashboard!) */}
            <nav
              aria-label="অ্যাডমিন ওয়ার্কস্পেস"
              className="mt-4 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {WORKSPACE_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = workspace === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setWorkspace(id);
                      if (id !== 'posts') setEditingPost(null);
                      if (id !== 'pages') setEditingPage(null);
                    }}
                    className={`relative flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors lg:w-full ${
                      active
                        ? 'bg-[#171E2C] text-[#F5C451]'
                        : 'text-[#9AA4B2] hover:bg-[#141A26] hover:text-[#F4F6FA]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-0 hidden w-[3px] rounded-full bg-[#F5C451] lg:block"
                      />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                    {id === 'posts' && (
                      <span className="ml-auto font-mono text-[11px] tabular-nums opacity-75">
                        {posts.length}
                      </span>
                    )}
                    {id === 'pages' && (
                      <span className="ml-auto font-mono text-[11px] tabular-nums opacity-75">
                        {pages.length}
                      </span>
                    )}
                    {id === 'analytics' && overview && (
                      <span className="ml-auto font-mono text-[11px] tabular-nums opacity-75">
                        {new Intl.NumberFormat('en-US').format(overview.todayViews)}
                      </span>
                    )}
                    {id === 'users' && pendingCount > 0 && (
                      <span className="ml-auto rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-amber-300">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="mt-4 hidden border-t border-[#232B3A] pt-4 lg:block">
            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onGoPreview}
                className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                সাইট দেখুন
              </button>
              <button
                type="button"
                onClick={onDownloadXml}
                className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#F5C451] hover:border-[#F5C451]"
              >
                <Download className="h-3.5 w-3.5" />
                XML
              </button>
            </div>
            <p className="truncate font-mono text-[11px] text-[#9AA4B2]">{adminEmail}</p>
            <button
              type="button"
              onClick={onLogout}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9AA4B2] hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              লগআউট
            </button>
          </div>
        </aside>

        {/* Main Admin Workspace Content */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Unique Command Strip Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#232B3A] bg-[#0F141E] px-5 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F4F6FA]">
                {WORKSPACE_ITEMS.find((i) => i.id === workspace)?.label}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#9AA4B2]">
                আজ {new Intl.NumberFormat('en-US').format(overview?.todayViews ?? 0)} · ৭ দিন{' '}
                {new Intl.NumberFormat('en-US').format(overview?.weekViews ?? 0)} · ৩০ দিন{' '}
                {new Intl.NumberFormat('en-US').format(overview?.monthViews ?? 0)} · পোস্ট{' '}
                {posts.length}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoPreview}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">লাইভ সাইট</span>
              </button>
              <button
                type="button"
                onClick={onDownloadXml}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F5C451] px-3 text-xs font-bold text-[#0B0E14] hover:brightness-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">XML ডাউনলোড</span>
                <span className="sm:hidden">XML</span>
              </button>
            </div>
          </div>

          {(savedNotice || errorBanner) && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                errorBanner
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  : 'border-[#F5C451]/40 bg-[#F5C451]/10 text-[#F5C451]'
              }`}
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>{errorBanner || savedNotice}</span>
            </div>
          )}

          {/* WORKSPACE 1: OVERVIEW */}
          {workspace === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
                <div>
                  <h1 className="text-2xl font-bold text-[#F4F6FA]">ব্লগার অ্যাডমিন ড্যাশবোর্ড</h1>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    নতুন আর্টিকেল ও পেজ লিখুন, পোস্টে কাস্টম বাটন যুক্ত করুন এবং দৈনিক/মাসিক ভিজিটর পরিসংখ্যান দেখুন।
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspace('pages');
                      setEditingPage('new');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#121722] px-3.5 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    নতুন পেজ
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspace('analytics')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F5C451]/60 bg-[#121722] px-3.5 text-xs font-semibold text-[#F5C451] hover:bg-[#F5C451]/10"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    সম্পূর্ণ ভিজিটর রিপোর্ট
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  {
                    label: 'আজকের ভিউ',
                    value: overview?.todayViews ?? 0,
                    sub: `গতকাল: ${overview?.yesterdayViews ?? 0}`,
                  },
                  {
                    label: 'গত ৭ দিন (Weekly)',
                    value: overview?.weekViews ?? 0,
                    sub: `৩০ দিন: ${overview?.monthViews ?? 0}`,
                  },
                  {
                    label: 'প্রকাশিত পোস্ট',
                    value: overview?.publishedPosts ?? posts.filter((p) => p.status === 'published').length,
                    sub: `ড্রাফট: ${overview?.draftPosts ?? posts.filter((p) => p.status === 'draft').length}`,
                  },
                  {
                    label: 'মোট পেজসমূহ',
                    value: overview?.totalPages ?? pages.length,
                    sub: `প্রকাশিত: ${overview?.publishedPages ?? pages.filter((p) => p.status === 'published').length}`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-[#232B3A] bg-[#121722] p-4"
                  >
                    <p className="text-xs text-[#9AA4B2]">{kpi.label}</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F4F6FA]">
                      {new Intl.NumberFormat('en-US').format(kpi.value)}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-[#9AA4B2]">
                      {kpi.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Recent Posts + Quick Actions */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#F4F6FA]">সাম্প্রতিক পোস্টসমূহ</h2>
                    <button
                      type="button"
                      onClick={() => setWorkspace('posts')}
                      className="text-xs font-semibold text-[#F5C451] hover:underline"
                    >
                      সবগুলো দেখুন
                    </button>
                  </div>
                  <div className="divide-y divide-[#232B3A]/70">
                    {posts.slice(0, 6).map((post) => (
                      <div
                        key={post.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setWorkspace('posts');
                              setEditingPost(post);
                            }}
                            className="block truncate text-left text-sm font-semibold text-[#F4F6FA] hover:text-[#F5C451]"
                          >
                            {post.title}
                          </button>
                          <p className="mt-0.5 text-xs text-[#9AA4B2]">
                            {post.category} ·{' '}
                            {post.status === 'published'
                              ? 'প্রকাশিত'
                              : post.status === 'scheduled'
                              ? 'শিডিউলড'
                              : 'ড্রাফট'}{' '}
                            · <span className="font-mono tabular-nums">{post.publishedAt}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 text-xs text-[#9AA4B2]">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Eye className="h-3.5 w-3.5" />
                            {post.views}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setWorkspace('posts');
                              setEditingPost(post);
                            }}
                            className="rounded-md border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                          >
                            এডিট
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
                    <h2 className="text-sm font-bold text-[#F4F6FA]">দ্রুত কাজ</h2>
                    <div className="mt-3 grid gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspace('posts');
                          setEditingPost('new');
                        }}
                        className="flex items-center justify-between rounded-lg border border-[#232B3A] bg-[#0B0E14] px-4 py-3 text-sm font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                      >
                        <span>নতুন আর্টিকেল + বাটন তৈরি</span>
                        <FilePlus2 className="h-4 w-4 text-[#F5C451]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspace('pages');
                          setEditingPage('new');
                        }}
                        className="flex items-center justify-between rounded-lg border border-[#232B3A] bg-[#0B0E14] px-4 py-3 text-sm font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                      >
                        <span>নতুন স্ট্যাটিক পেজ যোগ</span>
                        <Files className="h-4 w-4 text-[#F5C451]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setWorkspace('analytics')}
                        className="flex items-center justify-between rounded-lg border border-[#232B3A] bg-[#0B0E14] px-4 py-3 text-sm font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                      >
                        <span>দৈনিক / মাসিক ভিজিটর দেখুন</span>
                        <BarChart3 className="h-4 w-4 text-[#F5C451]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setWorkspace('theme')}
                        className="flex items-center justify-between rounded-lg border border-[#232B3A] bg-[#0B0E14] px-4 py-3 text-sm font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                      >
                        <span>থিম কালার, ফন্ট ও SEO</span>
                        <Palette className="h-4 w-4 text-[#F5C451]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WORKSPACE 2: POSTS MANAGER / EDITOR */}
          {workspace === 'posts' &&
            (editingPost ? (
              <RichContentEditor
                kind="post"
                initial={editingPost === 'new' ? null : editingPost}
                saving={savingCms}
                onSave={handleSavePost}
                onCancel={() => setEditingPost(null)}
              />
            ) : (
              <PostManager
                posts={posts}
                loading={cmsLoading}
                onNew={() => setEditingPost('new')}
                onEdit={(post) => setEditingPost(post)}
                onDuplicate={handleDuplicatePost}
                onToggleStatus={handleTogglePostStatus}
                onDelete={handleDeletePost}
                onViewLive={onViewPostLive}
              />
            ))}

          {/* WORKSPACE 3: PAGES MANAGER / EDITOR */}
          {workspace === 'pages' &&
            (editingPage ? (
              <RichContentEditor
                kind="page"
                initial={editingPage === 'new' ? null : editingPage}
                saving={savingCms}
                onSave={handleSavePage}
                onCancel={() => setEditingPage(null)}
              />
            ) : (
              <PageManager
                pages={pages}
                loading={cmsLoading}
                onNew={() => setEditingPage('new')}
                onEdit={(page) => setEditingPage(page)}
                onToggleStatus={handleTogglePageStatus}
                onDelete={handleDeletePage}
              />
            ))}

          {/* WORKSPACE 4: VISITOR ANALYTICS DASHBOARD */}
          {workspace === 'analytics' && (
            <VisitorDashboard authToken={authToken} onNotice={flash} />
          )}

          {/* WORKSPACE 4B: PENDING USERS & ROLE MANAGEMENT */}
          {workspace === 'users' && (
            <PendingUsersManager
              authToken={authToken}
              currentEmail={adminEmail}
              onNotice={flash}
              onPendingCountChange={setPendingCount}
            />
          )}

          {/* WORKSPACE 5: THEME DESIGNER (ALL 9 EXISTING TABS) */}
          {workspace === 'theme' && (
            <div>
              {/* Theme Header */}
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
                <div>
                  <h2 className="text-xl font-bold text-[#F4F6FA] sm:text-2xl">
                    থিম ডিজাইনার ও টেমপ্লেট কন্ট্রোল
                  </h2>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    রঙ, বাংলা ফন্ট, অনুবাদ, অ্যাপ ডাউনলোড লিংক এবং Google / ChatGPT / Gemini / Grok SEO নিয়ন্ত্রণ করুন।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={exportConfigJson}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#232B3A] bg-[#121722] px-3 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    ব্যাকআপ JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#232B3A] bg-[#121722] px-3 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    রিস্টোর
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    onChange={importConfigJson}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      flash('ডিফল্ট সেটিংসে রিসেট হয়েছে');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#232B3A] bg-[#121722] px-3 text-xs font-semibold text-[#9AA4B2] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    রিসেট
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadXml}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14] hover:brightness-95"
                  >
                    <Download className="h-3.5 w-3.5" />
                    XML ডাউনলোড
                  </button>
                </div>
              </div>

              {/* Theme Sub-tabs */}
              <div className="mt-5 flex flex-wrap gap-1.5 rounded-xl border border-[#232B3A] bg-[#121722] p-1.5">
                {SECTION_TABS.map(({ id, label, icon: Icon }) => {
                  const active = section === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSection(id)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#F5C451] text-[#0B0E14]'
                          : 'text-[#9AA4B2] hover:bg-[#0B0E14] hover:text-[#F4F6FA]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Theme Controls Body */}
              <div className="mt-6 space-y-6">
            {/* 1. COLOR SYSTEM */}
            {section === 'colors' && (
              <>
                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <h2 className="text-lg font-bold text-[#F4F6FA]">প্রিমিয়াম কালার প্রিসেট</h2>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    নতুন অবসিডিয়ান ও ওয়ার্ম গোল্ড প্যালেট চোখ-আরামদায়ক ও আধুনিক। চাইলে এক ক্লিকে অন্য প্রিসেট বা নিচে কাস্টম রঙ বেছে নিন।
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {COLOR_PRESETS.map((preset) => {
                      const isCurrent =
                        preset.colors.bgPrimary === config.colors.bgPrimary &&
                        preset.colors.brandYellow === config.colors.brandYellow;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset.colors)}
                          className={`flex items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                            isCurrent
                              ? 'border-[#F5C451] bg-[#0B0E14]'
                              : 'border-[#232B3A] bg-[#0B0E14] hover:border-[#9AA4B2]/50'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#F4F6FA]">{preset.name}</p>
                            <p className="mt-0.5 text-xs text-[#9AA4B2]">{preset.description}</p>
                          </div>
                          <div className="flex shrink-0 -space-x-1.5">
                            <span
                              className="h-6 w-6 rounded-full border border-[#232B3A]"
                              style={{ backgroundColor: preset.colors.bgPrimary }}
                            />
                            <span
                              className="h-6 w-6 rounded-full border border-[#232B3A]"
                              style={{ backgroundColor: preset.colors.brandYellow }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <h2 className="text-lg font-bold text-[#F4F6FA]">কাস্টম :root কালার কন্ট্রোল</h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {COLOR_FIELDS.map((field) => (
                      <label
                        key={field.key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#232B3A] bg-[#0B0E14] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F4F6FA]">{field.label}</p>
                          <code className="font-mono text-xs text-[#9AA4B2]">{field.cssVar}</code>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <input
                            type="text"
                            value={config.colors[field.key]}
                            onChange={(e) => updateColor(field.key, e.target.value)}
                            className="h-9 w-24 rounded-md border border-[#232B3A] bg-[#121722] px-2 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                          />
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(config.colors[field.key])
                                ? config.colors[field.key]
                                : '#0B0E14'
                            }
                            onChange={(e) => updateColor(field.key, e.target.value.toUpperCase())}
                            className="h-9 w-9 cursor-pointer rounded border border-[#232B3A] bg-transparent p-0.5"
                          />
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 2. TYPOGRAPHY & LANGUAGE */}
            {section === 'typography' && (
              <div className="space-y-6 rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                <div>
                  <h2 className="text-lg font-bold text-[#F4F6FA]">বাংলা ফন্ট সিস্টেম</h2>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    মোবাইল ও ডেস্কটপে ঝকঝকে বাংলা দেখানোর জন্য ডিফল্ট হিসেবে <strong>Hind Siliguri</strong> নির্বাচন করা হয়েছে। আপনি চাইলে <strong>SutonnyMJ</strong> বেছে নিতে বা নিচে নিজস্ব <code className="font-mono">.woff2</code> ফন্ট লিংক যুক্ত করতে পারেন।
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {FONT_OPTIONS.map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onChange({ ...config, fontId: font.id })}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          config.fontId === font.id
                            ? 'border-[#F5C451] bg-[#0B0E14]'
                            : 'border-[#232B3A] bg-[#0B0E14] hover:border-[#9AA4B2]/50'
                        }`}
                      >
                        <p
                          className="text-sm font-bold text-[#F4F6FA]"
                          style={{ fontFamily: font.stack }}
                        >
                          {font.label}
                        </p>
                        <p className="mt-1 text-xs text-[#9AA4B2]">{font.note}</p>
                        <p
                          className="mt-2.5 border-t border-[#232B3A] pt-2 text-xs text-[#F5C451]"
                          style={{ fontFamily: font.stack }}
                        >
                          বিডট্যাপ — সহজ বাংলায় প্রযুক্তি ও অ্যাপ রিভিউ
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#F4F6FA]">
                    কাস্টম SutonnyMJ .woff2 ফন্ট URL (ঐচ্ছিক)
                  </label>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    আপনার হোস্টিংয়ে আসল SutonnyMJ.woff2 ফাইল থাকলে সরাসরি লিংকটি এখানে দিন — থিমের <code className="font-mono">@font-face</code> স্বয়ংক্রিয়ভাবে লোড হবে।
                  </p>
                  <input
                    type="url"
                    value={config.fontUrlOverride}
                    onChange={(e) => onChange({ ...config, fontUrlOverride: e.target.value })}
                    placeholder="https://bidtaap.com/fonts/SutonnyMJ.woff2"
                    className="mt-2 h-11 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3.5 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>

                <div className="border-t border-[#232B3A] pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FA]">
                        <Globe className="h-4 w-4 text-[#F5C451]" />
                        ডিফল্ট সাইট ভাষা ও অনুবাদ
                      </p>
                      <p className="mt-1 text-xs text-[#9AA4B2]">
                        লাইভ প্রিভিউতে তাৎক্ষণিক বাংলা ↔ ইংরেজি পরিবর্তন এবং Blogger থিমে Google Translate ড্রপডাউন (বাংলা, English, हिन्दी, العربية, اردو, Español, Français, Melayu) যুক্ত থাকে।
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {(
                        [
                          { id: 'bn', label: 'বাংলা (ডিফল্ট)' },
                          { id: 'en', label: 'English' },
                        ] as const
                      ).map((lng) => (
                        <button
                          key={lng.id}
                          type="button"
                          onClick={() => onChange({ ...config, defaultLanguage: lng.id })}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                            config.defaultLanguage === lng.id
                              ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                              : 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6FA] hover:border-[#F5C451]'
                          }`}
                        >
                          {lng.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 border-t border-[#232B3A] pt-6 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#F4F6FA]">পোস্ট ফন্ট সাইজ</span>
                      <span className="font-mono tabular-nums text-[#F5C451]">
                        {config.bodyFontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={22}
                      value={config.bodyFontSize}
                      onChange={(e) =>
                        onChange({ ...config, bodyFontSize: Number(e.target.value) })
                      }
                      className="mt-3 w-full accent-[#F5C451]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#F4F6FA]">লাইন হাইট</span>
                      <span className="font-mono tabular-nums text-[#F5C451]">
                        {config.lineHeight.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.55}
                      max={2.1}
                      step={0.05}
                      value={config.lineHeight}
                      onChange={(e) =>
                        onChange({ ...config, lineHeight: Number(e.target.value) })
                      }
                      className="mt-3 w-full accent-[#F5C451]"
                    />
                  </div>
                </div>

                <div className="border-t border-[#232B3A] pt-6">
                  <p className="text-sm font-semibold text-[#F4F6FA]">
                    সকল পোস্ট প্যারাগ্রাফ অ্যালাইনমেন্ট
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'justify', label: 'Justify (উভয় পাশে সমান — ডিফল্ট)' },
                        { id: 'left', label: 'Left (বাম)' },
                        { id: 'start', label: 'Start' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...config, paragraphAlign: opt.id })}
                        className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                          config.paragraphAlign === opt.id
                            ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                            : 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6FA] hover:border-[#F5C451]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. APP DOWNLOAD CONTROLS */}
            {section === 'app' && (
              <div className="space-y-6 rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#F4F6FA]">
                      অ্যাপ ডাউনলোড বাটন ও লিংক কন্ট্রোল
                    </h2>
                    <p className="mt-1 text-xs text-[#9AA4B2]">
                      হেডার, হিরো সেকশন, মোবাইল ড্রয়ার এবং হোমপেজ অ্যাপ শোকেসে দেখানো ডাউনলোড বাটন ও Google <code className="font-mono">SoftwareApplication</code> স্কিমা এখান থেকে আপডেট হয়।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFeature('showHeaderAppBtn')}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-bold ${
                      config.features.showHeaderAppBtn
                        ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                        : 'border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2]'
                    }`}
                  >
                    হেডার বাটন: {config.features.showHeaderAppBtn ? 'চালু' : 'বন্ধ'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">অ্যাপের নাম</label>
                    <input
                      type="text"
                      value={config.appDownload.appName}
                      onChange={(e) => updateApp({ appName: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-[#9AA4B2]">ভার্সন</label>
                      <input
                        type="text"
                        value={config.appDownload.version}
                        onChange={(e) => updateApp({ version: e.target.value })}
                        placeholder="2.4.0"
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#9AA4B2]">সাইজ</label>
                      <input
                        type="text"
                        value={config.appDownload.size}
                        onChange={(e) => updateApp({ size: e.target.value })}
                        placeholder="18 MB"
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#9AA4B2]">OS</label>
                      <input
                        type="text"
                        value={config.appDownload.osRequirement}
                        onChange={(e) => updateApp({ osRequirement: e.target.value })}
                        placeholder="Android 8.0+"
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-2.5 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      বাটন টেক্সট (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={config.appDownload.buttonLabel}
                      onChange={(e) => updateApp({ buttonLabel: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      বাটন টেক্সট (English)
                    </label>
                    <input
                      type="text"
                      value={config.appDownload.buttonLabelEn}
                      onChange={(e) => updateApp({ buttonLabelEn: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      ডাইরেক্ট APK ডাউনলোড লিংক
                    </label>
                    <input
                      type="url"
                      value={config.appDownload.apkUrl}
                      onChange={(e) => updateApp({ apkUrl: e.target.value })}
                      placeholder="https://bidtaap.com/download/bidtaap-latest.apk"
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      Google Play Store লিংক
                    </label>
                    <input
                      type="url"
                      value={config.appDownload.playStoreUrl}
                      onChange={(e) => updateApp({ playStoreUrl: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">ওয়েব অ্যাপ URL</label>
                    <input
                      type="url"
                      value={config.appDownload.webAppUrl}
                      onChange={(e) => updateApp({ webAppUrl: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      হোমপেজ অ্যাপ শোকেস শিরোনাম
                    </label>
                    <input
                      type="text"
                      value={config.appShowcaseTitle}
                      onChange={(e) =>
                        onChange({ ...config, appShowcaseTitle: e.target.value })
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      হোমপেজ অ্যাপ বিবরণ (SoftwareApplication স্কিমাতেও ব্যবহৃত হয়)
                    </label>
                    <textarea
                      rows={3}
                      value={config.appShowcaseDesc}
                      onChange={(e) =>
                        onChange({ ...config, appShowcaseDesc: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. AI & GOOGLE SEO CONTROL */}
            {section === 'ai-seo' && (
              <div className="space-y-6">
                {/* Live Google & AI Answer Preview */}
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#F5C451]">
                        Google সার্চ রেজাল্ট প্রিভিউ
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#9AA4B2]">
                        {titleLen} / {metaLen} অক্ষর
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#232B3A] bg-[#0B0E14] p-4">
                      <p className="text-xs text-[#9AA4B2]">{cleanDomain}</p>
                      <p className="mt-1 text-base font-semibold leading-snug text-[#8AB4F8]">
                        {config.aiSeo.googleSearchTitle || config.siteTitle}
                      </p>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#BDC1C6]">
                        {config.metaDescription}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#F5C451]">
                        ChatGPT / Gemini / Grok সারসংক্ষেপ প্রিভিউ
                      </span>
                      <span className="text-[11px] text-[#9AA4B2]">
                        {config.aiSeo.allowAiBots ? 'AI বট অনুমোদিত' : 'AI বট বন্ধ'}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#232B3A] bg-[#0B0E14] p-4">
                      <p className="text-xs leading-relaxed text-[#F4F6FA]">
                        {config.aiSeo.aiBrandSummary}
                      </p>
                      <p className="mt-2.5 border-t border-[#232B3A] pt-2 text-[11px] text-[#9AA4B2]">
                        নামসমূহ: {config.aiSeo.alternateNames} · যোগাযোগ: {config.aiSeo.contactEmail}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Core AI & Google Fields */}
                <div className="space-y-4 rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#F4F6FA]">
                        Google ও AI সার্চ পরিচিতি কন্ট্রোল
                      </h2>
                      <p className="mt-1 text-xs text-[#9AA4B2]">
                        এই তথ্যগুলো সরাসরি থিমের <code className="font-mono">Organization</code>,{' '}
                        <code className="font-mono">WebSite</code> JSON-LD স্কিমা এবং{' '}
                        <code className="font-mono">llms.txt</code> ফাইলে যুক্ত হয়।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateAiSeo({ allowAiBots: !config.aiSeo.allowAiBots })}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-bold ${
                        config.aiSeo.allowAiBots
                          ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                          : 'border-[#232B3A] bg-[#0B0E14] text-[#9AA4B2]'
                      }`}
                    >
                      AI ক্রলার ({config.aiSeo.allowAiBots ? 'অনুমোদিত' : 'বন্ধ'})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        Google সার্চ শিরোনাম (হোমপেজ &lt;title&gt;)
                      </label>
                      <input
                        type="text"
                        value={config.aiSeo.googleSearchTitle}
                        onChange={(e) => updateAiSeo({ googleSearchTitle: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        Google মেটা ডেসক্রিপশন
                      </label>
                      <textarea
                        rows={2}
                        value={config.metaDescription}
                        onChange={(e) =>
                          onChange({ ...config, metaDescription: e.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        AI ব্র্যান্ড সারসংক্ষেপ (ChatGPT / Gemini / Grok যা দেখাবে)
                      </label>
                      <textarea
                        rows={3}
                        value={config.aiSeo.aiBrandSummary}
                        onChange={(e) => updateAiSeo({ aiBrandSummary: e.target.value })}
                        className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        ইংরেজি Disambiguation বিবরণ (গ্লোবাল AI সার্চের জন্য)
                      </label>
                      <textarea
                        rows={2}
                        value={config.aiSeo.disambiguation}
                        onChange={(e) => updateAiSeo({ disambiguation: e.target.value })}
                        className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        বিকল্প নামসমূহ (কমা দিয়ে)
                      </label>
                      <input
                        type="text"
                        value={config.aiSeo.alternateNames}
                        onChange={(e) => updateAiSeo({ alternateNames: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        প্রতিষ্ঠার বছর ও অফিসিয়াল ইমেইল
                      </label>
                      <div className="mt-1.5 grid grid-cols-[90px_1fr] gap-2">
                        <input
                          type="text"
                          value={config.aiSeo.foundingYear}
                          onChange={(e) => updateAiSeo({ foundingYear: e.target.value })}
                          placeholder="2025"
                          className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                        />
                        <input
                          type="email"
                          value={config.aiSeo.contactEmail}
                          onChange={(e) => updateAiSeo({ contactEmail: e.target.value })}
                          placeholder="support.bidtapp@gmail.com"
                          className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#9AA4B2]">
                        বিষয়বস্তু / knowsAbout টপিকসমূহ (কমা দিয়ে)
                      </label>
                      <input
                        type="text"
                        value={config.aiSeo.knowsAbout}
                        onChange={(e) => updateAiSeo({ knowsAbout: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* FAQ Editor */}
                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#F4F6FA]">
                        FAQ প্রশ্নোত্তর (হোমপেজ ও FAQPage স্কিমা)
                      </h3>
                      <p className="mt-0.5 text-xs text-[#9AA4B2]">
                        AI অ্যাসিস্ট্যান্ট ও Google রিচ রেজাল্ট সাধারণত স্পষ্ট প্রশ্নোত্তর থেকে সরাসরি উত্তর তুলে নেয়।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addFaq}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-[#F5C451] hover:border-[#F5C451]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      প্রশ্ন যোগ করুন
                    </button>
                  </div>
                  <div className="space-y-3">
                    {config.aiSeo.faqItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="space-y-2 rounded-xl border border-[#232B3A] bg-[#0B0E14] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-[#F5C451]">Q{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeFaq(item.id)}
                            aria-label="প্রশ্ন মুছুন"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232B3A] text-[#9AA4B2] hover:border-rose-500/60 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.question}
                          onChange={(e) => updateFaq(item.id, 'question', e.target.value)}
                          placeholder="প্রশ্ন লিখুন..."
                          className="h-10 w-full rounded-lg border border-[#232B3A] bg-[#121722] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={item.answer}
                          onChange={(e) => updateFaq(item.id, 'answer', e.target.value)}
                          placeholder="স্পষ্ট ও সংক্ষিপ্ত উত্তর লিখুন..."
                          className="w-full rounded-lg border border-[#232B3A] bg-[#121722] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live llms.txt & robots.txt Generators */}
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className="overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
                    <div className="flex items-center justify-between border-b border-[#232B3A] bg-[#121722] px-4 py-2.5">
                      <span className="font-mono text-xs font-semibold text-[#F5C451]">
                        llms.txt
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copySnippet('llms', llmsTxt)}
                          className="inline-flex items-center gap-1 rounded border border-[#232B3A] px-2.5 py-1 text-xs text-[#F4F6FA] hover:border-[#F5C451]"
                        >
                          {copiedFile === 'llms' ? (
                            <>
                              <Check className="h-3 w-3 text-[#F5C451]" /> কপি
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> কপি
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadTextFile('llms.txt', llmsTxt)}
                          className="inline-flex items-center gap-1 rounded bg-[#F5C451] px-2.5 py-1 text-xs font-bold text-[#0B0E14]"
                        >
                          <Download className="h-3 w-3" /> ডাউনলোড
                        </button>
                      </div>
                    </div>
                    <pre className="code-scroll max-h-[260px] overflow-auto p-4 font-mono text-[11px] leading-5 text-[#F4F6FA]">
                      {llmsTxt}
                    </pre>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
                    <div className="flex items-center justify-between border-b border-[#232B3A] bg-[#121722] px-4 py-2.5">
                      <span className="font-mono text-xs font-semibold text-[#F5C451]">
                        robots.txt
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copySnippet('robots', robotsTxt)}
                          className="inline-flex items-center gap-1 rounded border border-[#232B3A] px-2.5 py-1 text-xs text-[#F4F6FA] hover:border-[#F5C451]"
                        >
                          {copiedFile === 'robots' ? (
                            <>
                              <Check className="h-3 w-3 text-[#F5C451]" /> কপি
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> কপি
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadTextFile('robots.txt', robotsTxt)}
                          className="inline-flex items-center gap-1 rounded bg-[#F5C451] px-2.5 py-1 text-xs font-bold text-[#0B0E14]"
                        >
                          <Download className="h-3 w-3" /> ডাউনলোড
                        </button>
                      </div>
                    </div>
                    <pre className="code-scroll max-h-[260px] overflow-auto p-4 font-mono text-[11px] leading-5 text-[#F4F6FA]">
                      {robotsTxt}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {/* 5. BRANDING & HERO */}
            {section === 'branding' && (
              <div className="space-y-6 rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                <h2 className="text-lg font-bold text-[#F4F6FA]">সাইট পরিচিতি ও হিরো সেকশন</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">সাইটের নাম</label>
                    <input
                      type="text"
                      value={config.siteTitle}
                      onChange={(e) => onChange({ ...config, siteTitle: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">ডোমেইন URL</label>
                    <input
                      type="url"
                      value={config.domain}
                      onChange={(e) => onChange({ ...config, domain: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">ট্যাগলাইন</label>
                    <input
                      type="text"
                      value={config.siteTagline}
                      onChange={(e) => onChange({ ...config, siteTagline: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">টপ নোটিশ বার লেখা</label>
                    <input
                      type="text"
                      value={config.topNoticeText}
                      onChange={(e) => onChange({ ...config, topNoticeText: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      ব্রেকিং নিউজ টিকার শিরোনামসমূহ (প্রতি লাইনে একটি)
                    </label>
                    <textarea
                      rows={4}
                      value={config.tickerItems.join('\n')}
                      onChange={(e) =>
                        onChange({ ...config, tickerItems: e.target.value.split('\n') })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">হিরো শিরোনাম (H1)</label>
                    <input
                      type="text"
                      value={config.heroTitle}
                      onChange={(e) => onChange({ ...config, heroTitle: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">হিরো বিবরণ</label>
                    <textarea
                      rows={3}
                      value={config.heroDescription}
                      onChange={(e) =>
                        onChange({ ...config, heroDescription: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">প্রধান বাটন টেক্সট</label>
                    <input
                      type="text"
                      value={config.heroPrimaryCta}
                      onChange={(e) => onChange({ ...config, heroPrimaryCta: e.target.value })}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">
                      সেকেন্ডারি বাটন টেক্সট
                    </label>
                    <input
                      type="text"
                      value={config.heroSecondaryCta}
                      onChange={(e) =>
                        onChange({ ...config, heroSecondaryCta: e.target.value })
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-[#9AA4B2]">ফুটার পরিচিতি</label>
                    <textarea
                      rows={2}
                      value={config.footerAbout}
                      onChange={(e) => onChange({ ...config, footerAbout: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 text-sm text-[#F4F6FA]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 6. LAYOUT & FEATURES */}
            {section === 'features' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#232B3A] bg-[#121722] p-6 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">সাইডবার অবস্থান</label>
                    <div className="mt-2 flex gap-1.5">
                      {(
                        [
                          { id: 'right', label: 'ডানে' },
                          { id: 'left', label: 'বামে' },
                          { id: 'none', label: 'বন্ধ' },
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => onChange({ ...config, sidebarPosition: pos.id })}
                          className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                            config.sidebarPosition === pos.id
                              ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                              : 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6FA]'
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#9AA4B2]">পোস্ট গ্রিড কলাম</label>
                    <div className="mt-2 flex gap-1.5">
                      {([2, 3] as const).map((cols) => (
                        <button
                          key={cols}
                          type="button"
                          onClick={() => onChange({ ...config, gridColumns: cols })}
                          className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                            config.gridColumns === cols
                              ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                              : 'border-[#232B3A] bg-[#0B0E14] text-[#F4F6FA]'
                          }`}
                        >
                          {cols} কলাম
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#9AA4B2]">
                      <span>কার্ড রাউন্ডনেস</span>
                      <span className="font-mono tabular-nums text-[#F5C451]">
                        {config.cardRadius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={20}
                      value={config.cardRadius}
                      onChange={(e) =>
                        onChange({ ...config, cardRadius: Number(e.target.value) })
                      }
                      className="mt-4 w-full accent-[#F5C451]"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <h2 className="text-lg font-bold text-[#F4F6FA]">অ্যাডভান্সড ফিচার সুইচ</h2>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {FEATURE_LABELS.map((item) => {
                      const on = config.features[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => toggleFeature(item.key)}
                          className={`flex items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                            on
                              ? 'border-[#F5C451]/50 bg-[#0B0E14]'
                              : 'border-[#232B3A] bg-[#0B0E14]/60'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#F4F6FA]">{item.label}</p>
                            <p className="mt-0.5 text-xs text-[#9AA4B2]">{item.desc}</p>
                          </div>
                          <span
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                              on ? 'bg-[#F5C451]' : 'bg-[#232B3A]'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 rounded-full transition-transform ${
                                on ? 'translate-x-6 bg-[#0B0E14]' : 'translate-x-1 bg-[#9AA4B2]'
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 7. NAVIGATION & LINKS */}
            {section === 'navigation' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-5">
                  <label className="text-sm font-bold text-[#F4F6FA]">
                    Blogger অ্যাডমিন লগইন / ড্যাশবোর্ড লিংক
                  </label>
                  <p className="mt-1 text-xs text-[#9AA4B2]">
                    নিরাপত্তার জন্য পাবলিক Blogger XML থিমে কোনো পাসওয়ার্ড রাখা হয় না। হেডার ও ফুটারের “অ্যাডমিন লগইন” বাটন এই লিংকে যাবে।
                  </p>
                  <input
                    type="url"
                    value={config.adminLoginUrl}
                    onChange={(e) => onChange({ ...config, adminLoginUrl: e.target.value })}
                    placeholder="https://www.blogger.com"
                    className="mt-3 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <LinkEditor
                  title="প্রধান হেডার মেনু (LinkList1)"
                  items={config.navLinks}
                  onChange={(navLinks) => onChange({ ...config, navLinks })}
                />
                <LinkEditor
                  title="ফুটার প্রয়োজনীয় পেজ লিংক (LinkList2)"
                  items={config.footerLinks}
                  onChange={(footerLinks) => onChange({ ...config, footerLinks })}
                />
                <LinkEditor
                  title="সোশ্যাল মিডিয়া লিংক (LinkList3)"
                  items={config.socialLinks}
                  onChange={(socialLinks) => onChange({ ...config, socialLinks })}
                />
              </div>
            )}

            {/* 8. ADSENSE & NEWSLETTER */}
            {section === 'ads' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#F4F6FA]">
                        AdSense ও বিজ্ঞাপন স্লট কন্ট্রোল
                      </h2>
                      <p className="mt-1 text-xs text-[#9AA4B2]">
                        কোড ফাঁকা থাকলে সাইটে কোনো খালি বক্স বা ভুয়া বিজ্ঞাপন দেখাবে না।
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#9AA4B2]">আর্টিকেলের ভেতরে প্যারাগ্রাফ:</span>
                      <select
                        value={config.inArticleAdParagraph}
                        onChange={(e) =>
                          onChange({
                            ...config,
                            inArticleAdParagraph: Number(e.target.value),
                          })
                        }
                        className="rounded-md border border-[#232B3A] bg-[#0B0E14] px-2 py-1 text-[#F5C451]"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            #{n}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-5 space-y-4">
                    {adSlots.map((slot) => {
                      const st = config.ads[slot.key];
                      return (
                        <div
                          key={slot.key}
                          className="rounded-xl border border-[#232B3A] bg-[#0B0E14] p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#F4F6FA]">{slot.label}</p>
                              <p className="text-xs text-[#9AA4B2]">{slot.desc}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onChange({
                                  ...config,
                                  ads: {
                                    ...config.ads,
                                    [slot.key]: { ...st, enabled: !st.enabled },
                                  },
                                })
                              }
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                st.enabled
                                  ? 'border-[#F5C451] bg-[#F5C451] text-[#0B0E14]'
                                  : 'border-[#232B3A] text-[#9AA4B2]'
                              }`}
                            >
                              {st.enabled ? 'সক্রিয়' : 'বন্ধ'}
                            </button>
                          </div>
                          {st.enabled && (
                            <textarea
                              rows={3}
                              value={st.code}
                              onChange={(e) =>
                                onChange({
                                  ...config,
                                  ads: {
                                    ...config.ads,
                                    [slot.key]: { ...st, code: e.target.value },
                                  },
                                })
                              }
                              placeholder="এখানে আপনার Google AdSense <ins> বা HTML বিজ্ঞাপন কোড পেস্ট করুন..."
                              className="mt-3 w-full rounded-lg border border-[#232B3A] bg-[#121722] p-3 font-mono text-xs text-[#F4F6FA]"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                  <h3 className="text-base font-bold text-[#F4F6FA]">নিউজলেটার সেটিংস</h3>
                  <div className="mt-4 grid grid-cols-1 gap-4">
                    <input
                      type="text"
                      value={config.newsletterTitle}
                      onChange={(e) =>
                        onChange({ ...config, newsletterTitle: e.target.value })
                      }
                      placeholder="নিউজলেটার শিরোনাম"
                      className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 text-sm text-[#F4F6FA]"
                    />
                    <input
                      type="text"
                      value={config.newsletterActionUrl}
                      onChange={(e) =>
                        onChange({ ...config, newsletterActionUrl: e.target.value })
                      }
                      placeholder="Follow.it বা Mailchimp Form Action URL"
                      className="h-10 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 9. CUSTOM CODE & VERIFICATION */}
            {section === 'seo' && (
              <div className="space-y-4 rounded-xl border border-[#232B3A] bg-[#121722] p-6">
                <h2 className="text-lg font-bold text-[#F4F6FA]">ভেরিফিকেশন ও কাস্টম কোড</h2>
                <div>
                  <label className="text-xs font-semibold text-[#9AA4B2]">
                    Google Search Console Verification Code
                  </label>
                  <input
                    type="text"
                    value={config.googleVerification}
                    onChange={(e) =>
                      onChange({ ...config, googleVerification: e.target.value })
                    }
                    placeholder="যেমন: abc123xyz..."
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#9AA4B2]">
                    কাস্টম &lt;head&gt; কোড (XML-সুরক্ষিত)
                  </label>
                  <textarea
                    rows={3}
                    value={config.customHeadCode}
                    onChange={(e) =>
                      onChange({ ...config, customHeadCode: e.target.value })
                    }
                    placeholder="<!-- ভেরিফিকেশন বা অ্যানালিটিক্স ট্যাগ -->"
                    className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 font-mono text-xs text-[#F4F6FA]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#9AA4B2]">
                    কাস্টম ফুটার কোড (&lt;/body&gt;-এর আগে)
                  </label>
                  <textarea
                    rows={3}
                    value={config.customFooterCode}
                    onChange={(e) =>
                      onChange({ ...config, customFooterCode: e.target.value })
                    }
                    placeholder="<!-- কাস্টম স্ক্রিপ্ট -->"
                    className="mt-1.5 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] p-3 font-mono text-xs text-[#F4F6FA]"
                  />
                </div>
              </div>
            )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
