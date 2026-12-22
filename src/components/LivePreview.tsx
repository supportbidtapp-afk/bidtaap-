import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Laptop,
  Loader2,
  Lock,
  Menu,
  Moon,
  Search,
  Smartphone,
  Sun,
  Tablet,
  X,
} from 'lucide-react';
import {
  APP_SHOWCASE_MEDIA,
  ARTICLES,
  CATEGORIES,
  type Article,
  type ArticleCategory,
} from '../data/articles';
import {
  ARTICLES_EN,
  CATEGORIES_EN,
  CONFIG_EN_DEFAULTS,
  UI_STRINGS_BN,
  UI_STRINGS_EN,
} from '../data/articlesEn';
import { FONT_OPTIONS, TRANSLATE_LANGUAGES, type ThemeConfig } from '../types/themeConfig';
import { getCachedTranslations, isRtlLang, translateBatch } from '../utils/translator';
import { BRAND_LOGO_URL, type CmsPage, type CmsPost } from '../types/cms';
import { ContentBlocksView } from './ContentBlocksView';

type PreviewPage = 'home' | 'post' | 'cms-post' | 'cms-page' | 'category' | 'search' | '404';
type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface LivePreviewProps {
  config: ThemeConfig;
  isDark: boolean;
  isAuthenticated?: boolean;
  cmsRefreshKey?: number;
  jumpPostId?: string | null;
  onClearJumpPost?: () => void;
  onToggleDark: () => void;
  onOpenAdmin: () => void;
}

interface CommentItem {
  id: string;
  author: string;
  date: string;
  body: string;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

function ArticleMedia({
  src,
  alt,
  aspect = 'aspect-[4/3]',
}: {
  src: string;
  alt: string;
  aspect?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex w-full items-center justify-center ${aspect}`}
        style={{ background: 'linear-gradient(135deg, var(--bg-card), #1E2433)' }}
      >
        <span className="text-sm font-bold" style={{ color: 'var(--brand-yellow)' }}>
          বিডট্যাপ
        </span>
      </div>
    );
  }

  return (
    <div className={`w-full overflow-hidden ${aspect}`} style={{ background: 'var(--bg-primary)' }}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

function AdPlaceholder({ label, visible }: { label: string; visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      className="my-5 rounded-xl border border-dashed px-4 py-4 text-center"
      style={{
        borderColor: 'var(--brand-yellow)',
        background: 'var(--bg-card)',
      }}
    >
      <p className="text-xs font-bold" style={{ color: 'var(--brand-yellow)' }}>
        বিজ্ঞাপন স্লট — {label}
      </p>
      <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
        অ্যাডমিন প্যানেল বা Blogger Layout থেকে AdSense কোড না দেওয়া পর্যন্ত এই জায়গাটি ফাঁকা বা লুকানো থাকবে।
      </p>
    </div>
  );
}

export function LivePreview({
  config,
  isDark,
  isAuthenticated = false,
  cmsRefreshKey = 0,
  jumpPostId = null,
  onClearJumpPost,
  onToggleDark,
  onOpenAdmin,
}: LivePreviewProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [page, setPage] = useState<PreviewPage>('home');
  const [selectedArticleId, setSelectedArticleId] = useState<string>(ARTICLES[0].id);
  const [cmsPosts, setCmsPosts] = useState<CmsPost[]>([]);
  const [cmsPages, setCmsPages] = useState<CmsPage[]>([]);
  const [selectedCmsPostId, setSelectedCmsPostId] = useState<string | null>(null);
  const [selectedCmsPageId, setSelectedCmsPageId] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const lastTrackedRef = useRef<string>('');
  const [activeCategory, setActiveCategory] = useState<ArticleCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAdSlots, setShowAdSlots] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4);
  const [tocOpen, setTocOpen] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [postFontOffset, setPostFontOffset] = useState(0);
  const [readingProgress, setReadingProgress] = useState(0);
  const [cookieDismissed, setCookieDismissed] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('bidtaap-preview-bookmarks') || '[]');
      return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [bmOpen, setBmOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [commentName, setCommentName] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [comments, setComments] = useState<CommentItem[]>([
    {
      id: 'c1',
      author: 'রাশেদুল করিম',
      date: '২১ ডিসেম্বর ২০২৬',
      body: 'নতুন অবসিডিয়ান-গোল্ড ডিজাইন এবং জাস্টিফাইড বাংলা প্যারাগ্রাফ পড়তে খুব আরামদায়ক লেগেছে।',
    },
  ]);
  const [previewLang, setPreviewLang] = useState<string>(config.defaultLanguage);
  const [txMap, setTxMap] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);

  const previewScrollRef = useRef<HTMLDivElement>(null);

  const isEn = previewLang === 'en';
  const isBn = previewLang === 'bn';
  const isRtl = isRtlLang(previewLang);

  // Sync default language when changed from Admin Panel
  useEffect(() => {
    setPreviewLang(config.defaultLanguage);
  }, [config.defaultLanguage]);

  // Collect every translatable string across the entire website AND all 8 articles
  const allSiteStrings = useMemo(() => {
    const bag = new Set<string>();
    const add = (val?: string) => {
      const s = (val ?? '').trim();
      if (s.length > 0) bag.add(s);
    };

    // UI strings
    Object.values(UI_STRINGS_BN).forEach(add);

    // Config & Admin Panel strings
    add(config.siteTitle);
    add(config.topNoticeText);
    add(config.tickerLabel);
    config.tickerItems.forEach(add);
    add(config.heroKicker);
    add(config.heroTitle);
    add(config.heroDescription);
    add(config.heroPrimaryCta);
    add(config.heroSecondaryCta);
    add(config.appShowcaseTitle);
    add(config.appShowcaseDesc);
    add(config.appDownload.buttonLabel);
    add(config.newsletterTitle);
    add(config.newsletterDesc);
    add(config.footerAbout);
    add(config.copyrightText);
    config.navLinks.forEach((l) => add(l.label));
    config.footerLinks.forEach((l) => add(l.label));
    config.socialLinks.forEach((l) => add(l.label));
    config.aiSeo.faqItems.forEach((f) => {
      add(f.question);
      add(f.answer);
    });

    // Categories
    CATEGORIES.forEach((c) => {
      add(c.nameBn);
      add(c.description);
    });

    // Every single article (title, excerpt, author, dates, readTime, alt, all sections)
    ARTICLES.forEach((a) => {
      add(a.title);
      add(a.excerpt);
      add(a.categoryBn);
      add(a.author.name);
      add(a.author.role);
      add(a.author.bio);
      add(a.publishedAt);
      add(a.updatedAt);
      add(a.readTime);
      add(a.imageAlt);
      a.sections.forEach((sec) => {
        add(sec.heading);
        sec.paragraphs.forEach(add);
        sec.bullets?.forEach(add);
        add(sec.quote);
      });
    });

    // Comments
    comments.forEach((c) => {
      add(c.author);
      add(c.date);
      add(c.body);
    });

    return Array.from(bag);
  }, [config, comments]);

  // Translate entire website & all articles whenever language or content changes
  useEffect(() => {
    let cancelled = false;
    if (previewLang === 'bn') {
      setTxMap({});
      setIsTranslating(false);
      return;
    }

    // Load cached translations immediately for instant visual switch
    const cached = getCachedTranslations(previewLang);
    if (Object.keys(cached).length > 0) {
      setTxMap(cached);
    }

    // For English, we already have full curated translations for all articles & UI;
    // only fetch custom strings that aren't in the curated English bundle.
    const toFetch =
      previewLang === 'en'
        ? allSiteStrings.filter(
            (s) =>
              !CONFIG_EN_DEFAULTS[s] &&
              !Object.values(UI_STRINGS_BN).includes(s) &&
              !ARTICLES.some(
                (a) =>
                  a.title === s ||
                  a.excerpt === s ||
                  a.categoryBn === s ||
                  a.author.name === s ||
                  a.author.role === s ||
                  a.author.bio === s ||
                  a.publishedAt === s ||
                  a.updatedAt === s ||
                  a.readTime === s ||
                  a.imageAlt === s ||
                  a.sections.some(
                    (sec) =>
                      sec.heading === s ||
                      sec.paragraphs.includes(s) ||
                      sec.bullets?.includes(s) ||
                      sec.quote === s
                  )
              ) &&
              !CATEGORIES.some((c) => c.nameBn === s || c.description === s)
          )
        : allSiteStrings;

    const missing = toFetch.filter((s) => !cached[s]);
    if (missing.length === 0) {
      setIsTranslating(false);
      return;
    }

    setIsTranslating(true);
    translateBatch(missing, previewLang, 'bn')
      .then((nextMap) => {
        if (!cancelled) {
          setTxMap(nextMap);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsTranslating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [previewLang, allSiteStrings]);

  // Unified translator helper for any string
  const t = (text: string): string => {
    const key = (text ?? '').trim();
    if (!key || isBn) return text;
    if (txMap[key]) return txMap[key];
    if (isEn && CONFIG_EN_DEFAULTS[key]) return CONFIG_EN_DEFAULTS[key];
    return text;
  };

  // Unified UI label dictionary
  const ui = useMemo(() => {
    if (isBn) return UI_STRINGS_BN;
    if (isEn) return UI_STRINGS_EN;
    const out: Record<string, string> = {};
    for (const [k, bnVal] of Object.entries(UI_STRINGS_BN)) {
      out[k] = txMap[bnVal] || UI_STRINGS_EN[k] || bnVal;
    }
    return out;
  }, [isBn, isEn, txMap]);

  // Fully localized categories (all 6)
  const localizedCategories = useMemo(
    () =>
      CATEGORIES.map((c) => {
        if (isBn) return c;
        if (isEn) {
          const en = CATEGORIES_EN[c.name];
          return { ...c, nameBn: en.name, description: en.description };
        }
        return {
          ...c,
          nameBn: txMap[c.nameBn] || CATEGORIES_EN[c.name].name || c.nameBn,
          description:
            txMap[c.description] || CATEGORIES_EN[c.name].description || c.description,
        };
      }),
    [isBn, isEn, txMap]
  );

  // Fully localized articles (all 8, including every section, paragraph, bullet, quote, author)
  const localizedArticles: Article[] = useMemo(
    () =>
      ARTICLES.map((a) => {
        if (isBn) return a;
        const en = ARTICLES_EN[a.id];
        if (isEn && en) {
          return {
            ...a,
            title: en.title,
            excerpt: en.excerpt,
            categoryBn: en.categoryLabel,
            author: {
              ...a.author,
              name: en.authorName,
              role: en.authorRole,
              bio: en.authorBio,
              initials: en.authorName.charAt(0).toUpperCase(),
            },
            publishedAt: en.publishedAt,
            updatedAt: en.updatedAt,
            readTime: en.readTime,
            imageAlt: en.imageAlt,
            sections: a.sections.map((sec) => {
              const enSec = en.sections[sec.id];
              if (!enSec) return sec;
              return {
                ...sec,
                heading: enSec.heading,
                paragraphs: enSec.paragraphs,
                bullets: enSec.bullets,
                quote: enSec.quote,
              };
            }),
          };
        }
        const pick = (s: string, enFallback?: string) =>
          txMap[s.trim()] || enFallback || s;
        return {
          ...a,
          title: pick(a.title, en?.title),
          excerpt: pick(a.excerpt, en?.excerpt),
          categoryBn: pick(a.categoryBn, en?.categoryLabel),
          author: {
            ...a.author,
            name: pick(a.author.name, en?.authorName),
            role: pick(a.author.role, en?.authorRole),
            bio: pick(a.author.bio, en?.authorBio),
          },
          publishedAt: pick(a.publishedAt, en?.publishedAt),
          updatedAt: pick(a.updatedAt, en?.updatedAt),
          readTime: pick(a.readTime, en?.readTime),
          imageAlt: pick(a.imageAlt, en?.imageAlt),
          sections: a.sections.map((sec) => {
            const enSec = en?.sections[sec.id];
            return {
              ...sec,
              heading: pick(sec.heading, enSec?.heading),
              paragraphs: sec.paragraphs.map((p, i) => pick(p, enSec?.paragraphs[i])),
              bullets: sec.bullets?.map((b, i) => pick(b, enSec?.bullets?.[i])),
              quote: sec.quote ? pick(sec.quote, enSec?.quote) : undefined,
            };
          }),
        };
      }),
    [isBn, isEn, txMap]
  );

  const fontObj = FONT_OPTIONS.find((f) => f.id === config.fontId) ?? FONT_OPTIONS[0];
  const onAccent = isDarkHex(config.colors.brandYellow) ? '#F4F6FA' : '#0B0E14';

  const previewVars = (isDark
    ? {
        '--bg-primary': config.colors.bgPrimary,
        '--bg-card': config.colors.bgCard,
        '--brand-yellow': config.colors.brandYellow,
        '--text-primary': config.colors.textPrimary,
        '--text-secondary': config.colors.textSecondary,
        '--border-color': config.colors.borderColor,
      }
    : {
        '--bg-primary': '#F6F7F9',
        '--bg-card': '#FFFFFF',
        '--brand-yellow': config.colors.brandYellow,
        '--text-primary': '#11141C',
        '--text-secondary': '#4B5563',
        '--border-color': '#E2E5EC',
      }) as React.CSSProperties;

  const fullPreviewStyle: React.CSSProperties = {
    ...previewVars,
    fontFamily: isBn
      ? fontObj.stack
      : "'Hind Siliguri', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif",
    backgroundColor: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    ['--article-align' as string]: config.paragraphAlign,
    ['--article-line-height' as string]: String(config.lineHeight),
  };

  const featuredArticle = localizedArticles.find((a) => a.featured) ?? localizedArticles[0];
  const popularArticles = localizedArticles.filter((a) => a.popular);
  const currentArticle: Article =
    localizedArticles.find((a) => a.id === selectedArticleId) ?? localizedArticles[0];
  const currentIndex = localizedArticles.findIndex((a) => a.id === currentArticle.id);
  const prevArticle = currentIndex > 0 ? localizedArticles[currentIndex - 1] : null;
  const nextArticle =
    currentIndex < localizedArticles.length - 1 ? localizedArticles[currentIndex + 1] : null;

  const filteredArticles = useMemo(() => {
    if (page === 'search' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return localizedArticles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.categoryBn.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }
    if (activeCategory === 'All') {
      return localizedArticles.filter((a) => a.id !== featuredArticle.id);
    }
    return localizedArticles.filter((a) => a.category === activeCategory);
  }, [page, searchQuery, activeCategory, localizedArticles, featuredArticle.id]);

  const displayedArticles =
    page === 'home' ? filteredArticles.slice(0, visibleCount) : filteredArticles;

  const relatedArticles = localizedArticles
    .filter((a) => a.id !== currentArticle.id)
    .slice(0, 3);

  const scrollTopInsidePreview = () => {
    previewScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch live published CMS posts & pages from backend
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/public/posts').then((r) => (r.ok ? r.json() : { posts: [] })),
      fetch('/api/public/pages').then((r) => (r.ok ? r.json() : { pages: [] })),
    ])
      .then(([pData, pgData]) => {
        if (!active) return;
        setCmsPosts(Array.isArray(pData?.posts) ? pData.posts : []);
        setCmsPages(Array.isArray(pgData?.pages) ? pgData.pages : []);
      })
      .catch(() => {
        // ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [cmsRefreshKey]);

  const activeCmsPost = useMemo(
    () => cmsPosts.find((p) => p.id === selectedCmsPostId) ?? null,
    [cmsPosts, selectedCmsPostId]
  );

  const activeCmsPage = useMemo(
    () => cmsPages.find((p) => p.id === selectedCmsPageId) ?? null,
    [cmsPages, selectedCmsPageId]
  );

  // Separate newly created custom CMS posts (not duplicates of the 8 default static seeds)
  const customCmsPosts = useMemo(() => {
    const defaultSlugs = new Set(ARTICLES.map((a) => a.slug));
    return cmsPosts.filter((p) => !defaultSlugs.has(p.slug));
  }, [cmsPosts]);

  // Privacy-safe analytics visit beacon (throttled per key to prevent StrictMode double counting)
  const trackVisit = (type: 'home' | 'post' | 'page', contentId?: string) => {
    const key = `${type}:${contentId || 'root'}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    const device =
      viewport === 'mobile' ? 'mobile' : viewport === 'tablet' ? 'tablet' : 'desktop';
    fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, contentId, device, source: 'direct' }),
    }).catch(() => {});
  };

  useEffect(() => {
    trackVisit('home');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Jump directly to a post when clicked from Admin Panel "লাইভে দেখুন"
  useEffect(() => {
    if (!jumpPostId || cmsPosts.length === 0) return;
    const found = cmsPosts.find((p) => p.id === jumpPostId);
    if (found) {
      setSelectedCmsPostId(found.id);
      setPage('cms-post');
      setTimeout(() => {
        previewScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
      trackVisit('post', found.id);
      onClearJumpPost?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpPostId, cmsPosts]);

  const openCmsPost = (post: CmsPost) => {
    setSelectedCmsPostId(post.id);
    setPage('cms-post');
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setBmOpen(false);
    trackVisit('post', post.id);
    setTimeout(scrollTopInsidePreview, 40);
  };

  const openCmsPage = (pg: CmsPage) => {
    setSelectedCmsPageId(pg.id);
    setPage('cms-page');
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setBmOpen(false);
    trackVisit('page', pg.id);
    setTimeout(scrollTopInsidePreview, 40);
  };

  const openArticle = (article: Article) => {
    setSelectedArticleId(article.id);
    setPage('post');
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setBmOpen(false);
    setReadingProgress(0);
    const matchingCms = cmsPosts.find((p) => p.slug === article.slug);
    trackVisit('post', matchingCms?.id ?? article.id);
    setTimeout(scrollTopInsidePreview, 40);
  };

  const openCategory = (cat: ArticleCategory | 'All') => {
    setActiveCategory(cat);
    setPage(cat === 'All' ? 'home' : 'category');
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setTimeout(scrollTopInsidePreview, 40);
  };

  const runSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchDraft);
    setPage('search');
    setSearchOpen(false);
    setMobileMenuOpen(false);
    setTimeout(scrollTopInsidePreview, 40);
  };

  const toggleBookmark = (articleId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [articleId, ...prev];
      try {
        localStorage.setItem('bidtaap-preview-bookmarks', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCopyUrl = () => {
    const shareUrl = `${config.domain.replace(/\/+$/, '')}/2026/12/${currentArticle.slug}.html`;
    if (navigator.clipboard) navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleCopyCode = (id: string, code: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@')) {
      setNewsletterMsg('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    setNewsletterMsg('ফর্মটি প্রস্তুত। অ্যাডমিন প্যানেল থেকে Follow.it বা Mailchimp অ্যাকশন URL যুক্ত করুন।');
    setNewsletterEmail('');
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setComments((prev) => [
      {
        id: `c-${Date.now()}`,
        author: commentName.trim() || 'পাঠক',
        date: 'এইমাত্র',
        body: commentBody.trim(),
      },
      ...prev,
    ]);
    setCommentName('');
    setCommentBody('');
  };

  const handlePreviewScroll = () => {
    const el = previewScrollRef.current;
    if (!el || page !== 'post') return;
    const max = el.scrollHeight - el.clientHeight;
    setReadingProgress(max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0);
  };

  const frameWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
      ? 'max-w-[768px]'
      : 'max-w-full';

  const isMobileFrame = viewport === 'mobile';
  const isNarrowFrame = viewport !== 'desktop';
  const cardRadiusStyle = { borderRadius: `${config.cardRadius}px` };

  const activeCategoryBn =
    activeCategory === 'All'
      ? ui.allPosts
      : localizedCategories.find((c) => c.name === activeCategory)?.nameBn || activeCategory;

  const tickerItems = config.tickerItems.filter((tItem) => tItem.trim().length > 0);
  const effectivePostSize = Math.max(14, Math.min(24, config.bodyFontSize + postFontOffset));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F2F4F8] pb-14 dark:bg-[#070A0F]">
      {/* Studio Toolbar */}
      <div className="border-b border-[#E2E5EC] bg-white dark:border-[#232B3A] dark:bg-[#0B0E14]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F2F4F8] p-1 dark:bg-[#121722]">
            {(
              [
                { id: 'home', label: 'হোমপেজ' },
                { id: 'post', label: 'সিঙ্গেল পোস্ট' },
                { id: 'category', label: 'বিভাগ' },
                { id: '404', label: '৪০৪ পেজ' },
              ] as { id: PreviewPage; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPage(item.id);
                  if (item.id === 'category' && activeCategory === 'All') {
                    setActiveCategory('Bidtaap App');
                  }
                  setTimeout(scrollTopInsidePreview, 30);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  page === item.id || (item.id === 'category' && page === 'search')
                    ? 'bg-[#F5C451] text-[#0B0E14]'
                    : 'text-[#4B5563] hover:text-[#11141C] dark:text-[#9AA4B2] dark:hover:text-[#F4F6FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-1 rounded-lg bg-[#F2F4F8] p-1 sm:flex dark:bg-[#121722]">
              {(
                [
                  { id: 'desktop', label: 'ডেস্কটপ', icon: Laptop },
                  { id: 'tablet', label: 'ট্যাবলেট', icon: Tablet },
                  { id: 'mobile', label: 'মোবাইল', icon: Smartphone },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewport(id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    viewport === id
                      ? 'bg-white text-[#11141C] shadow-sm dark:bg-[#0B0E14] dark:text-[#F5C451]'
                      : 'text-[#4B5563] dark:text-[#9AA4B2]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAdSlots((v) => !v)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${
                showAdSlots
                  ? 'border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]'
                  : 'border-[#E2E5EC] bg-white text-[#11141C] dark:border-[#232B3A] dark:bg-[#121722] dark:text-[#F4F6FA]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{showAdSlots ? 'বিজ্ঞাপন লুকান' : 'বিজ্ঞাপন স্লট'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E5EC] bg-white px-3 py-1.5 text-xs font-medium text-[#11141C] dark:border-[#232B3A] dark:bg-[#121722] dark:text-[#F4F6FA]"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'লাইট' : 'ডার্ক'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center whitespace-nowrap rounded-lg border border-[#F5C451]/60 bg-[#F5C451]/10 px-3 py-1.5 text-xs font-semibold text-[#946B00] dark:text-[#F5C451]"
            >
              কাস্টমাইজ করুন
            </button>
          </div>
        </div>
      </div>

      {/* Preview Frame */}
      <div className="mx-auto mt-6 px-3 sm:px-6 lg:px-8">
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          lang={previewLang}
          style={fullPreviewStyle}
          className={`relative mx-auto overflow-hidden rounded-2xl border shadow-lg transition-[max-width] duration-300 ${frameWidthClass}`}
        >
          {/* Minimal Browser Address Bar */}
          <div
            dir="ltr"
            className="flex items-center justify-between gap-4 border-b px-4 py-2 text-xs"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
          >
            <span className="truncate font-mono">
              {config.domain.replace(/\/+$/, '')}
              {page === 'home' && '/'}
              {page === 'post' && `/2026/12/${currentArticle.slug}.html`}
              {page === 'cms-post' && activeCmsPost && `/2026/12/${activeCmsPost.slug}.html`}
              {page === 'cms-page' && activeCmsPage && `/p/${activeCmsPage.slug}.html`}
              {page === 'category' && `/search/label/${encodeURIComponent(activeCategory)}`}
              {page === 'search' && `/search?q=${encodeURIComponent(searchQuery)}`}
              {page === '404' && '/page-not-found'}
            </span>
            <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
              {isTranslating && (
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--brand-yellow)' }}>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>{ui.translating}</span>
                </span>
              )}
              <span className="hidden sm:inline">
                {previewLang.toUpperCase()} · {config.paragraphAlign}
              </span>
            </div>
          </div>

          {/* Reading Progress Bar */}
          {page === 'post' && config.features.showReadingProgress && (
            <div className="h-[3px] w-full" style={{ backgroundColor: 'var(--border-color)' }}>
              <div
                className="h-full origin-left transition-transform duration-100"
                style={{
                  backgroundColor: 'var(--brand-yellow)',
                  transform: `scaleX(${readingProgress})`,
                }}
              />
            </div>
          )}

          {/* Scrollable Simulated Website Canvas */}
          <div
            ref={previewScrollRef}
            onScroll={handlePreviewScroll}
            className="relative max-h-[78vh] overflow-y-auto scroll-smooth"
            style={{ backgroundColor: 'var(--bg-primary)' }}
          >
            {/* Top Announcement Notice */}
            {config.features.showTopNotice && config.topNoticeText.trim() && (
              <div
                className="px-4 py-2 text-center text-xs font-bold"
                style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
              >
                {t(config.topNoticeText)}
              </div>
            )}

            {/* Breaking News Ticker */}
            {config.features.showTicker && tickerItems.length > 0 && (
              <div
                dir="ltr"
                className="bt-ticker-wrap border-b text-xs"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="mx-auto flex h-10 max-w-[1200px] items-center gap-3 px-4 sm:px-6">
                  <span
                    className="shrink-0 rounded px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                  >
                    {t(config.tickerLabel)}
                  </span>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div
                      className="bt-ticker-track gap-9 whitespace-nowrap"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {[...tickerItems, ...tickerItems].map((tItem, idx) => (
                        <span key={idx}>◆ {t(tItem)}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Site Header */}
            <div
              className={`${config.features.stickyHeader ? 'sticky top-0 z-20' : ''} border-b`}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-7">
                <button
                  type="button"
                  onClick={() => openCategory('All')}
                  className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {!logoFailed && (config.logoUrl.trim() || BRAND_LOGO_URL) ? (
                    <>
                      <img
                        src={config.logoUrl.trim() || BRAND_LOGO_URL}
                        alt={config.siteTitle}
                        onError={() => setLogoFailed(true)}
                        className="h-9 w-9 rounded-lg border object-cover"
                        style={{ borderColor: 'var(--border-color)' }}
                      />
                      <span>{t(config.siteTitle)}</span>
                    </>
                  ) : (
                    <>
                      <span
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold"
                        style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                      >
                        B
                      </span>
                      <span>{t(config.siteTitle)}</span>
                    </>
                  )}
                </button>

                {!isNarrowFrame && (
                  <nav className="flex items-center gap-5">
                    {config.navLinks.slice(0, 6).map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => {
                          if (link.url === '/') openCategory('All');
                          else {
                            const matched = CATEGORIES.find((c) =>
                              link.url.toLowerCase().includes(encodeURIComponent(c.name).toLowerCase())
                            );
                            if (matched) openCategory(matched.name);
                            else openCategory('All');
                          }
                        }}
                        className="whitespace-nowrap border-b-2 border-transparent py-1.5 text-sm font-medium transition-colors"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {t(link.label)}
                      </button>
                    ))}
                  </nav>
                )}

                <div className="flex shrink-0 items-center gap-1.5">
                  {config.features.showTranslate && (
                    <label
                      aria-label="ভাষা পরিবর্তন"
                      className="inline-flex h-9 items-center gap-1 rounded-lg border px-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-yellow)' }} />
                      <select
                        value={previewLang}
                        onChange={(e) => setPreviewLang(e.target.value)}
                        className="bg-transparent text-xs font-semibold focus:outline-none"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {TRANSLATE_LANGUAGES.map((l) => (
                          <option
                            key={l.code}
                            value={l.code}
                            style={{ backgroundColor: '#121722', color: '#F4F6FA' }}
                          >
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {config.features.showHeaderAppBtn && !isMobileFrame && (
                    <button
                      type="button"
                      onClick={() => setAppModalOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isEn ? config.appDownload.buttonLabelEn : t(config.appDownload.buttonLabel)}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="অনুসন্ধান"
                    onClick={() => setSearchOpen((v) => !v)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Search className="h-[18px] w-[18px]" />
                  </button>
                  {config.features.showBookmarks && (
                    <button
                      type="button"
                      aria-label="সংরক্ষিত পোস্ট"
                      onClick={() => setBmOpen((v) => !v)}
                      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Bookmark className="h-[18px] w-[18px]" />
                      {bookmarks.length > 0 && (
                        <span
                          className="absolute top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                          style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                        >
                          {bookmarks.length}
                        </span>
                      )}
                    </button>
                  )}
                  {!isMobileFrame && (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: isAuthenticated ? 'var(--brand-yellow)' : 'var(--border-color)',
                        color: isAuthenticated ? 'var(--brand-yellow)' : 'var(--text-primary)',
                      }}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>{isAuthenticated ? (isEn ? 'Admin' : 'অ্যাডমিন') : (isEn ? 'Login' : 'লগইন')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="থিম পরিবর্তন"
                    onClick={onToggleDark}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
                  </button>
                  {isNarrowFrame && (
                    <button
                      type="button"
                      aria-label="মেনু"
                      onClick={() => setMobileMenuOpen((v) => !v)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                  )}
                </div>
              </div>

              {isNarrowFrame && mobileMenuOpen && (
                <div
                  className="border-t px-5 py-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  {config.navLinks.map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => openCategory('All')}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {t(link.label)}
                    </button>
                  ))}
                  {config.features.showHeaderAppBtn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setAppModalOpen(true);
                      }}
                      className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold"
                      style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {isEn ? config.appDownload.buttonLabelEn : t(config.appDownload.buttonLabel)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border text-xs font-bold"
                    style={{
                      borderColor: 'var(--border-color)',
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {isAuthenticated ? (isEn ? 'Admin Panel' : 'অ্যাডমিন প্যানেল') : (isEn ? 'Admin Login' : 'অ্যাডমিন লগইন')}
                  </button>
                </div>
              )}
            </div>

            {/* Search Panel */}
            {searchOpen && (
              <div
                className="border-b px-5 py-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <form
                  onSubmit={runSearch}
                  className="mx-auto flex max-w-[640px] items-center gap-2"
                >
                  <input
                    type="search"
                    value={searchDraft}
                    onChange={(e) => setSearchDraft(e.target.value)}
                    placeholder={ui.searchPh}
                    autoFocus
                    className="h-10 min-w-0 flex-1 rounded-lg border px-3.5 text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="h-10 whitespace-nowrap rounded-lg px-5 text-sm font-bold"
                    style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                  >
                    {ui.searchBtn}
                  </button>
                </form>
              </div>
            )}

            {/* Bookmarks Drawer */}
            {bmOpen && (
              <div
                className="border-b px-5 py-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="mx-auto max-w-[640px]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-bold">
                      {ui.savedPosts} ({bookmarks.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setBmOpen(false)}
                      className="text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {ui.close}
                    </button>
                  </div>
                  {bookmarks.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {ui.emptyBm}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {bookmarks.map((bid) => {
                        const item = localizedArticles.find((a) => a.id === bid);
                        if (!item) return null;
                        return (
                          <div
                            key={bid}
                            className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <button
                              type="button"
                              onClick={() => openArticle(item)}
                              className="min-w-0 flex-1 truncate text-left text-xs font-medium"
                              style={{ color: 'var(--brand-yellow)' }}
                            >
                              {item.title}
                            </button>
                            <button
                              type="button"
                              aria-label="মুছে ফেলুন"
                              onClick={() => toggleBookmark(bid)}
                              className="shrink-0 rounded p-1"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mx-auto max-w-[1200px] px-5 sm:px-7">
              <AdPlaceholder label="হেডারের নিচে (HTML10)" visible={showAdSlots} />
            </div>

            {/* HOMEPAGE HERO */}
            {page === 'home' && (
              <section
                className="border-b py-12 sm:py-16"
                style={{
                  background: `radial-gradient(circle at 82% 12%, color-mix(in srgb, ${config.colors.brandYellow} 12%, transparent) 0%, transparent 52%), var(--bg-card)`,
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className={`mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-7 ${
                    isNarrowFrame ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
                  }`}
                >
                  <div className={isNarrowFrame ? '' : 'lg:col-span-6'}>
                    <p className="text-sm font-semibold" style={{ color: 'var(--brand-yellow)' }}>
                      {t(config.heroKicker)}
                    </p>
                    <h1
                      className="mt-3 text-3xl font-bold leading-tight sm:text-[42px]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {t(config.heroTitle)}
                    </h1>
                    <p
                      className="mt-4 max-w-xl text-base leading-relaxed"
                      style={{
                        color: 'var(--text-secondary)',
                        textAlign: config.paragraphAlign,
                      }}
                    >
                      {t(config.heroDescription)}
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          previewScrollRef.current
                            ?.querySelector('#preview-latest')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-bold"
                        style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                      >
                        {t(config.heroPrimaryCta)}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAppModalOpen(true)}
                        className="inline-flex h-11 items-center gap-2 rounded-lg border px-5 text-sm font-semibold transition-colors"
                        style={{
                          borderColor: 'var(--brand-yellow)',
                          backgroundColor: 'var(--bg-primary)',
                          color: 'var(--brand-yellow)',
                        }}
                      >
                        <Download className="h-4 w-4" />
                        {isEn ? config.appDownload.buttonLabelEn : t(config.heroSecondaryCta)}
                      </button>
                    </div>
                    <p
                      className="mt-4 font-mono text-xs tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.appDownload.appName} v{config.appDownload.version} ·{' '}
                      {config.appDownload.size} · {config.appDownload.osRequirement}
                    </p>
                  </div>

                  {/* Featured Card */}
                  <article
                    onClick={() => openArticle(featuredArticle)}
                    style={{
                      ...cardRadiusStyle,
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-color)',
                    }}
                    className={`group cursor-pointer overflow-hidden border transition-transform hover:-translate-y-0.5 ${
                      isNarrowFrame ? '' : 'lg:col-span-6'
                    }`}
                  >
                    <ArticleMedia
                      src={featuredArticle.image}
                      alt={featuredArticle.imageAlt}
                      aspect="aspect-[16/10]"
                    />
                    <div className="p-6">
                      <div
                        className="flex flex-wrap items-center gap-2 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span className="font-bold" style={{ color: 'var(--brand-yellow)' }}>
                          {ui.featuredLabel}
                        </span>
                        <span>·</span>
                        <span>{featuredArticle.publishedAt}</span>
                        <span>·</span>
                        <span>{featuredArticle.readTime}</span>
                      </div>
                      <h2
                        className="mt-2.5 text-xl font-bold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {featuredArticle.title}
                      </h2>
                      <p
                        className="mt-2.5 line-clamp-2 text-sm leading-relaxed"
                        style={{
                          color: 'var(--text-secondary)',
                          textAlign: config.paragraphAlign,
                        }}
                      >
                        {featuredArticle.excerpt}
                      </p>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-sm font-bold"
                          style={{ color: 'var(--brand-yellow)' }}
                        >
                          {ui.readMore} <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                        {config.features.showBookmarks && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(featuredArticle.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                            style={{
                              borderColor: bookmarks.includes(featuredArticle.id)
                                ? 'var(--brand-yellow)'
                                : 'var(--border-color)',
                              color: bookmarks.includes(featuredArticle.id)
                                ? 'var(--brand-yellow)'
                                : 'var(--text-secondary)',
                              backgroundColor: 'var(--bg-card)',
                            }}
                          >
                            <Bookmark
                              className="h-3.5 w-3.5"
                              fill={bookmarks.includes(featuredArticle.id) ? 'currentColor' : 'none'}
                            />
                            <span>
                              {bookmarks.includes(featuredArticle.id) ? ui.savedBtn : ui.saveBtn}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              </section>
            )}

            {/* MAIN CONTENT + SIDEBAR */}
            <div className="mx-auto max-w-[1200px] px-5 py-11 sm:px-7">
              {page === 'home' && (
                <AdPlaceholder label="হোমপেজ ব্যানার (HTML11)" visible={showAdSlots} />
              )}

              {page === '404' ? (
                <div
                  style={{
                    ...cardRadiusStyle,
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                  }}
                  className="mx-auto my-8 max-w-xl border px-8 py-14 text-center"
                >
                  <p className="font-mono text-sm font-bold" style={{ color: 'var(--brand-yellow)' }}>
                    {ui.notFoundCode}
                  </p>
                  <h1 className="mt-3 text-3xl font-bold">{ui.notFoundTitle}</h1>
                  <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {ui.notFoundDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => openCategory('All')}
                    className="mt-6 h-10 rounded-lg px-5 text-sm font-bold"
                    style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                  >
                    {ui.backHome}
                  </button>
                </div>
              ) : (
                <div
                  className={`grid gap-10 ${
                    isNarrowFrame || config.sidebarPosition === 'none'
                      ? 'grid-cols-1'
                      : 'grid-cols-1 lg:grid-cols-12'
                  }`}
                >
                  {/* Primary Column */}
                  <div
                    id="preview-latest"
                    className={
                      isNarrowFrame || config.sidebarPosition === 'none'
                        ? ''
                        : config.sidebarPosition === 'left'
                        ? 'lg:order-2 lg:col-span-8'
                        : 'lg:col-span-8'
                    }
                  >
                    {page === 'cms-post' && activeCmsPost ? (
                      <article>
                        <nav
                          className="mb-4 flex flex-wrap items-center gap-2 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <button type="button" onClick={() => openCategory('All')}>
                            {ui.home}
                          </button>
                          <span>/</span>
                          <span>{activeCmsPost.category}</span>
                          <span>/</span>
                          <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                            {activeCmsPost.title}
                          </span>
                        </nav>
                        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">
                          {activeCmsPost.title}
                        </h1>
                        <div
                          className="mt-4 flex flex-wrap items-center gap-3 border-b pb-4 text-xs"
                          style={{
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <span>{activeCmsPost.authorName}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{activeCmsPost.publishedAt}</span>
                          <span>·</span>
                          <span>{activeCmsPost.readTimeMinutes} মিনিট পাঠ</span>
                        </div>
                        {activeCmsPost.coverImage && (
                          <div
                            className="my-6 overflow-hidden border"
                            style={{ ...cardRadiusStyle, borderColor: 'var(--border-color)' }}
                          >
                            <img
                              src={activeCmsPost.coverImage}
                              alt={activeCmsPost.coverAlt || activeCmsPost.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[16/9] w-full object-cover"
                            />
                          </div>
                        )}
                        <ContentBlocksView
                          blocks={activeCmsPost.blocks}
                          paragraphAlign={config.paragraphAlign}
                          fontSize={config.bodyFontSize}
                          lineHeight={config.lineHeight}
                          onAccent={onAccent}
                        />
                        <div className="mt-8 border-t pt-5" style={{ borderColor: 'var(--border-color)' }}>
                          <button
                            type="button"
                            onClick={() => openCategory('All')}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold"
                            style={{
                              borderColor: 'var(--border-color)',
                              backgroundColor: 'var(--bg-card)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <ArrowLeft className="h-4 w-4" />
                            {ui.backHome}
                          </button>
                        </div>
                      </article>
                    ) : page === 'cms-page' && activeCmsPage ? (
                      <article>
                        <nav
                          className="mb-4 flex flex-wrap items-center gap-2 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <button type="button" onClick={() => openCategory('All')}>
                            {ui.home}
                          </button>
                          <span>/</span>
                          <span style={{ color: 'var(--text-primary)' }}>{activeCmsPage.title}</span>
                        </nav>
                        <h1
                          className="border-b pb-4 text-3xl font-bold sm:text-4xl"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          {activeCmsPage.title}
                        </h1>
                        <div className="mt-6">
                          <ContentBlocksView
                            blocks={activeCmsPage.blocks}
                            paragraphAlign={config.paragraphAlign}
                            fontSize={config.bodyFontSize}
                            lineHeight={config.lineHeight}
                            onAccent={onAccent}
                          />
                        </div>
                        <div className="mt-8 border-t pt-5" style={{ borderColor: 'var(--border-color)' }}>
                          <button
                            type="button"
                            onClick={() => openCategory('All')}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold"
                            style={{
                              borderColor: 'var(--border-color)',
                              backgroundColor: 'var(--bg-card)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <ArrowLeft className="h-4 w-4" />
                            {ui.backHome}
                          </button>
                        </div>
                      </article>
                    ) : page === 'post' ? (
                      <article>
                        {config.features.showBreadcrumbs && (
                          <nav
                            className="mb-4 flex flex-wrap items-center gap-2 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <button type="button" onClick={() => openCategory('All')}>
                              {ui.home}
                            </button>
                            <span>/</span>
                            <button
                              type="button"
                              onClick={() => openCategory(currentArticle.category)}
                            >
                              {currentArticle.categoryBn}
                            </button>
                            <span>/</span>
                            <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                              {currentArticle.title}
                            </span>
                          </nav>
                        )}

                        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">
                          {currentArticle.title}
                        </h1>

                        <div
                          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4 text-xs"
                          style={{
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span>
                              {ui.authorLabel}:{' '}
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {currentArticle.author.name}
                              </strong>
                            </span>
                            <span>·</span>
                            <span>{currentArticle.publishedAt}</span>
                            {config.features.showReadingTime && (
                              <>
                                <span>·</span>
                                <span>{currentArticle.readTime}</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {config.features.showFontResizer && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPostFontOffset((v) => Math.max(-3, v - 1))}
                                  className="rounded border px-2 py-1 text-xs font-bold"
                                  style={{
                                    borderColor: 'var(--border-color)',
                                    backgroundColor: 'var(--bg-card)',
                                  }}
                                >
                                  A-
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPostFontOffset((v) => Math.min(6, v + 1))}
                                  className="rounded border px-2 py-1 text-xs font-bold"
                                  style={{
                                    borderColor: 'var(--border-color)',
                                    backgroundColor: 'var(--bg-card)',
                                  }}
                                >
                                  A+
                                </button>
                              </>
                            )}
                            {config.features.showBookmarks && (
                              <button
                                type="button"
                                onClick={() => toggleBookmark(currentArticle.id)}
                                className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold"
                                style={{
                                  borderColor: bookmarks.includes(currentArticle.id)
                                    ? 'var(--brand-yellow)'
                                    : 'var(--border-color)',
                                  color: bookmarks.includes(currentArticle.id)
                                    ? 'var(--brand-yellow)'
                                    : 'var(--text-primary)',
                                  backgroundColor: 'var(--bg-card)',
                                }}
                              >
                                <Bookmark className="h-3 w-3" />
                                {bookmarks.includes(currentArticle.id) ? ui.savedBtn : ui.saveBtn}
                              </button>
                            )}
                          </div>
                        </div>

                        <figure
                          className="my-6 overflow-hidden border"
                          style={{ ...cardRadiusStyle, borderColor: 'var(--border-color)' }}
                        >
                          <ArticleMedia
                            src={currentArticle.image}
                            alt={currentArticle.imageAlt}
                            aspect="aspect-[16/9]"
                          />
                        </figure>

                        {/* Auto Table of Contents */}
                        {config.features.showToc && (
                          <div
                            className="mb-7 border p-5"
                            style={{
                              ...cardRadiusStyle,
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => setTocOpen((o) => !o)}
                              className="flex w-full items-center justify-between text-sm font-bold"
                              style={{ color: 'var(--brand-yellow)' }}
                            >
                              <span>{ui.tocTitle}</span>
                              <span
                                className="inline-flex items-center gap-1 text-xs"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {tocOpen ? ui.hide : ui.show}
                                {tocOpen ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </span>
                            </button>
                            {tocOpen && (
                              <ol
                                className="mt-3 space-y-2 border-t pt-3 text-sm"
                                style={{ borderColor: 'var(--border-color)' }}
                              >
                                {currentArticle.sections.map((sec, idx) => (
                                  <li key={sec.id} className={sec.level === 3 ? 'pl-4' : ''}>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        previewScrollRef.current
                                          ?.querySelector(`#${sec.id}`)
                                          ?.scrollIntoView({ behavior: 'smooth' })
                                      }
                                      className="text-left hover:underline"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      {idx + 1}. {sec.heading}
                                    </button>
                                  </li>
                                ))}
                              </ol>
                            )}
                          </div>
                        )}

                        {/* JUSTIFIED BANGLA POST BODY */}
                        <div
                          className="article-prose max-w-[70ch]"
                          style={{
                            fontSize: `${effectivePostSize}px`,
                            lineHeight: config.lineHeight,
                            textAlign: config.paragraphAlign,
                          }}
                        >
                          <p>{currentArticle.excerpt}</p>
                          {currentArticle.sections.map((sec, idx) => (
                            <div key={sec.id}>
                              {sec.level === 2 ? (
                                <h2 id={sec.id} style={{ color: 'var(--text-primary)' }}>
                                  {sec.heading}
                                </h2>
                              ) : (
                                <h3 id={sec.id} style={{ color: 'var(--brand-yellow)' }}>
                                  {sec.heading}
                                </h3>
                              )}
                              {sec.paragraphs.map((p, i) => (
                                <p key={i} style={{ textAlign: config.paragraphAlign }}>
                                  {p}
                                </p>
                              ))}
                              {idx === 1 && (
                                <AdPlaceholder
                                  label={`আর্টিকেলের ভেতরে (HTML12 — প্যারাগ্রাফ #${config.inArticleAdParagraph}-এর পরে)`}
                                  visible={showAdSlots}
                                />
                              )}
                              {sec.bullets && (
                                <ul>
                                  {sec.bullets.map((b, i) => (
                                    <li key={i} style={{ textAlign: config.paragraphAlign }}>
                                      {b}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {sec.quote && <blockquote>{sec.quote}</blockquote>}
                              {sec.codeBlock && (
                                <div className="relative my-5">
                                  {config.features.showCopyCode && (
                                    <button
                                      type="button"
                                      onClick={() => handleCopyCode(sec.id, sec.codeBlock!)}
                                      className="absolute top-2.5 right-2.5 rounded border px-2.5 py-1 font-sans text-xs font-semibold"
                                      style={{
                                        borderColor: 'var(--border-color)',
                                        backgroundColor: 'var(--bg-card)',
                                        color: 'var(--text-primary)',
                                      }}
                                    >
                                      {copiedCodeId === sec.id ? ui.copied : ui.copyCode}
                                    </button>
                                  )}
                                  <pre
                                    dir="ltr"
                                    className="overflow-x-auto rounded-lg border p-4 font-mono text-xs leading-6"
                                    style={{
                                      backgroundColor: '#05070A',
                                      borderColor: 'var(--border-color)',
                                      color: '#F5F5F5',
                                      textAlign: 'left',
                                    }}
                                  >
                                    {sec.codeBlock}
                                  </pre>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {config.features.showShareBar && (
                          <div
                            className="mt-9 flex flex-wrap items-center gap-2 border-y py-4"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <span
                              className="mr-2 text-xs font-bold"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {ui.shareLabel}
                            </span>
                            {[ui.fb, ui.xLabel, ui.wa].map((net) => (
                              <button
                                key={net}
                                type="button"
                                onClick={handleCopyUrl}
                                className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                                style={{
                                  borderColor: 'var(--border-color)',
                                  backgroundColor: 'var(--bg-card)',
                                }}
                              >
                                {net}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={handleCopyUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{
                                borderColor: 'var(--brand-yellow)',
                                color: 'var(--brand-yellow)',
                              }}
                            >
                              {copiedUrl ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> {ui.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" /> {ui.copyLink}
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {config.features.showAuthorBox && (
                          <div
                            className="mt-7 flex items-start gap-4 border p-5"
                            style={{
                              ...cardRadiusStyle,
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-color)',
                            }}
                          >
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold"
                              style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                            >
                              {currentArticle.author.initials}
                            </div>
                            <div>
                              <h3 className="text-base font-bold">{currentArticle.author.name}</h3>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {currentArticle.author.role}
                              </p>
                              <p
                                className="mt-2 text-sm"
                                style={{
                                  color: 'var(--text-secondary)',
                                  textAlign: config.paragraphAlign,
                                }}
                              >
                                {currentArticle.author.bio}
                              </p>
                            </div>
                          </div>
                        )}

                        {config.features.showRelatedPosts && (
                          <section className="mt-9">
                            <h2 className="text-xl font-bold">{ui.relatedTitle}</h2>
                            <div
                              className={`mt-4 grid gap-4 ${
                                isMobileFrame ? 'grid-cols-1' : 'grid-cols-3'
                              }`}
                            >
                              {relatedArticles.map((rel) => (
                                <article
                                  key={rel.id}
                                  onClick={() => openArticle(rel)}
                                  className="group cursor-pointer overflow-hidden border"
                                  style={{
                                    ...cardRadiusStyle,
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                  }}
                                >
                                  <ArticleMedia
                                    src={rel.image}
                                    alt={rel.imageAlt}
                                    aspect="aspect-[16/10]"
                                  />
                                  <h3 className="p-3 text-xs font-semibold leading-relaxed">
                                    {rel.title}
                                  </h3>
                                </article>
                              ))}
                            </div>
                          </section>
                        )}

                        <nav
                          className="mt-8 grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-2"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          {prevArticle ? (
                            <button
                              type="button"
                              onClick={() => openArticle(prevArticle)}
                              className="border p-4 text-left"
                              style={{
                                ...cardRadiusStyle,
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                              }}
                            >
                              <span
                                className="inline-flex items-center gap-1 text-xs"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <ArrowLeft className="h-3.5 w-3.5" /> {ui.prevPost}
                              </span>
                              <p className="mt-1 line-clamp-1 text-sm font-semibold">
                                {prevArticle.title}
                              </p>
                            </button>
                          ) : (
                            <div />
                          )}
                          {nextArticle && (
                            <button
                              type="button"
                              onClick={() => openArticle(nextArticle)}
                              className="border p-4 text-right"
                              style={{
                                ...cardRadiusStyle,
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                              }}
                            >
                              <span
                                className="inline-flex items-center gap-1 text-xs"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {ui.nextPost} <ArrowRight className="h-3.5 w-3.5" />
                              </span>
                              <p className="mt-1 line-clamp-1 text-sm font-semibold">
                                {nextArticle.title}
                              </p>
                            </button>
                          )}
                        </nav>

                        {/* Comments */}
                        <section
                          className="mt-9 border-t pt-7"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <h2 className="text-xl font-bold">
                            {ui.comments} ({comments.length})
                          </h2>
                          <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3">
                            <input
                              type="text"
                              value={commentName}
                              onChange={(e) => setCommentName(e.target.value)}
                              placeholder={ui.namePh}
                              className="h-10 w-full rounded-lg border px-3.5 text-sm"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                              }}
                            />
                            <textarea
                              value={commentBody}
                              onChange={(e) => setCommentBody(e.target.value)}
                              rows={3}
                              placeholder={ui.commentPh}
                              className="w-full rounded-lg border p-3.5 text-sm"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                              }}
                            />
                            <button
                              type="submit"
                              className="h-10 rounded-lg px-5 text-sm font-bold"
                              style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                            >
                              {ui.postComment}
                            </button>
                          </form>
                          <div className="mt-5 divide-y" style={{ borderColor: 'var(--border-color)' }}>
                            {comments.map((c) => (
                              <div key={c.id} className="py-3.5" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="text-xs">
                                  <strong style={{ color: 'var(--brand-yellow)' }}>{t(c.author)}</strong>{' '}
                                  <span style={{ color: 'var(--text-secondary)' }}>· {t(c.date)}</span>
                                </div>
                                <p
                                  className="mt-1 text-sm"
                                  style={{ textAlign: config.paragraphAlign }}
                                >
                                  {t(c.body)}
                                </p>
                              </div>
                            ))}
                          </div>
                        </section>
                      </article>
                    ) : (
                      /* MULTIPLE POSTS GRID */
                      <div>
                        <div
                          className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b pb-4"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <div>
                            <h2 className="text-2xl font-bold">
                              {page === 'search'
                                ? `${ui.sidebarSearch}: ${searchQuery || ui.allPosts}`
                                : page === 'category'
                                ? activeCategoryBn
                                : ui.latestTitle}
                            </h2>
                            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {ui.latestSub}
                            </p>
                          </div>
                          {page !== 'home' && (
                            <button
                              type="button"
                              onClick={() => openCategory('All')}
                              className="text-sm font-semibold"
                              style={{ color: 'var(--brand-yellow)' }}
                            >
                              {ui.allPosts}
                            </button>
                          )}
                        </div>

                        <div
                          className={`grid gap-5 ${
                            isMobileFrame
                              ? 'grid-cols-1'
                              : config.gridColumns === 3
                              ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-2'
                          }`}
                        >
                          {displayedArticles.map((post) => (
                            <article
                              key={post.id}
                              onClick={() => openArticle(post)}
                              style={{
                                ...cardRadiusStyle,
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                              }}
                              className="group flex cursor-pointer flex-col overflow-hidden border transition-transform hover:-translate-y-0.5"
                            >
                              <ArticleMedia src={post.image} alt={post.imageAlt} />
                              <div className="flex flex-1 flex-col p-5">
                                <div
                                  className="flex flex-wrap items-center gap-2 text-xs"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <span
                                    className="font-bold"
                                    style={{ color: 'var(--brand-yellow)' }}
                                  >
                                    {post.categoryBn}
                                  </span>
                                  <span>·</span>
                                  <span>{post.publishedAt}</span>
                                </div>
                                <h3 className="mt-2 text-base font-bold leading-snug">
                                  {post.title}
                                </h3>
                                <p
                                  className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed"
                                  style={{
                                    color: 'var(--text-secondary)',
                                    textAlign: config.paragraphAlign,
                                  }}
                                >
                                  {post.excerpt}
                                </p>
                                <div
                                  className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
                                  style={{
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <span>
                                    {post.author.name} · {post.readTime}
                                  </span>
                                  <div className="flex items-center gap-2.5">
                                    {config.features.showBookmarks && (
                                      <button
                                        type="button"
                                        aria-label={bookmarks.includes(post.id) ? ui.savedBtn : ui.saveBtn}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleBookmark(post.id);
                                        }}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors"
                                        style={{
                                          borderColor: bookmarks.includes(post.id)
                                            ? 'var(--brand-yellow)'
                                            : 'var(--border-color)',
                                          color: bookmarks.includes(post.id)
                                            ? 'var(--brand-yellow)'
                                            : 'var(--text-secondary)',
                                          backgroundColor: 'var(--bg-primary)',
                                        }}
                                      >
                                        <Bookmark
                                          className="h-3.5 w-3.5"
                                          fill={bookmarks.includes(post.id) ? 'currentColor' : 'none'}
                                        />
                                      </button>
                                    )}
                                    <span
                                      className="font-bold"
                                      style={{ color: 'var(--brand-yellow)' }}
                                    >
                                      {ui.readShort}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>

                        {page === 'home' && customCmsPosts.length > 0 && (
                          <div className="mt-10 border-t pt-8" style={{ borderColor: 'var(--border-color)' }}>
                            <h3 className="mb-4 text-lg font-bold">
                              অ্যাডমিন প্যানেল থেকে নতুন প্রকাশিত আর্টিকেল
                            </h3>
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                              {customCmsPosts.map((cp) => (
                                <article
                                  key={cp.id}
                                  onClick={() => openCmsPost(cp)}
                                  style={{
                                    ...cardRadiusStyle,
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                  }}
                                  className="group flex cursor-pointer flex-col overflow-hidden border transition-transform hover:-translate-y-0.5"
                                >
                                  {cp.coverImage && (
                                    <ArticleMedia
                                      src={cp.coverImage}
                                      alt={cp.coverAlt || cp.title}
                                    />
                                  )}
                                  <div className="flex flex-1 flex-col p-5">
                                    <div
                                      className="flex flex-wrap items-center gap-2 text-xs"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      <span
                                        className="font-bold"
                                        style={{ color: 'var(--brand-yellow)' }}
                                      >
                                        {cp.category}
                                      </span>
                                      <span>·</span>
                                      <span className="font-mono">{cp.publishedAt}</span>
                                    </div>
                                    <h4 className="mt-2 text-base font-bold leading-snug">
                                      {cp.title}
                                    </h4>
                                    <p
                                      className="mt-2 line-clamp-2 flex-1 text-sm"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      {cp.excerpt}
                                    </p>
                                    <span
                                      className="mt-3 text-xs font-bold"
                                      style={{ color: 'var(--brand-yellow)' }}
                                    >
                                      {ui.readShort}
                                    </span>
                                  </div>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        {page === 'home' && visibleCount < filteredArticles.length && (
                          <div className="mt-8 text-center">
                            <button
                              type="button"
                              onClick={() => setVisibleCount((n) => n + 4)}
                              className="h-11 rounded-lg border px-6 text-sm font-semibold"
                              style={{
                                borderColor: 'var(--border-color)',
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {ui.loadMore}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* SIDEBAR */}
                  {config.sidebarPosition !== 'none' && (
                    <aside
                      className={`space-y-6 ${
                        isNarrowFrame
                          ? ''
                          : config.sidebarPosition === 'left'
                          ? 'lg:order-1 lg:col-span-4'
                          : 'lg:col-span-4'
                      }`}
                    >
                      <div
                        className="border p-5"
                        style={{
                          ...cardRadiusStyle,
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        <h3
                          className="border-b pb-3 text-sm font-bold"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          {ui.sidebarSearch}
                        </h3>
                        <form onSubmit={runSearch} className="mt-3.5 flex gap-2">
                          <input
                            type="search"
                            value={searchDraft}
                            onChange={(e) => setSearchDraft(e.target.value)}
                            placeholder={ui.sidebarSearchPh}
                            className="h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm"
                            style={{
                              backgroundColor: 'var(--bg-primary)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <button
                            type="submit"
                            className="h-10 rounded-lg px-4 text-sm font-bold"
                            style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                          >
                            {ui.go}
                          </button>
                        </form>
                      </div>

                      <div
                        className="border p-5"
                        style={{
                          ...cardRadiusStyle,
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        <h3
                          className="border-b pb-3 text-sm font-bold"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          {ui.popular}
                        </h3>
                        <div className="mt-4 space-y-4">
                          {popularArticles.map((pop) => (
                            <article
                              key={pop.id}
                              onClick={() => openArticle(pop)}
                              className="group grid cursor-pointer grid-cols-[74px_minmax(0,1fr)] gap-3"
                            >
                              <div className="overflow-hidden rounded-lg">
                                <ArticleMedia src={pop.image} alt={pop.imageAlt} />
                              </div>
                              <div>
                                <h4 className="line-clamp-2 text-[13px] font-semibold leading-snug">
                                  {pop.title}
                                </h4>
                                <p
                                  className="mt-1 text-xs"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {pop.publishedAt}
                                </p>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>

                      <AdPlaceholder label="সাইডবার (HTML13)" visible={showAdSlots} />

                      <div
                        className="border p-5"
                        style={{
                          ...cardRadiusStyle,
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        <h3
                          className="border-b pb-3 text-sm font-bold"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          {ui.categories}
                        </h3>
                        <div className="mt-2 divide-y" style={{ borderColor: 'var(--border-color)' }}>
                          {localizedCategories.map((cat) => (
                            <button
                              key={cat.name}
                              type="button"
                              onClick={() => openCategory(cat.name)}
                              className="flex w-full items-center justify-between py-2.5 text-sm"
                              style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <span>{cat.nameBn}</span>
                              <span className="tabular-nums text-xs">
                                {ARTICLES.filter((a) => a.category === cat.name).length}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </aside>
                  )}
                </div>
              )}
            </div>

            {/* HOMEPAGE EXTRA SECTIONS */}
            {page === 'home' && (
              <>
                {config.features.showCategories && (
                  <section
                    className="border-y py-12"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-7">
                      <h2 className="mb-6 text-2xl font-bold">{ui.browseCat}</h2>
                      <div
                        className={`grid gap-4 ${
                          isMobileFrame ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-3'
                        }`}
                      >
                        {localizedCategories.map((cat) => (
                          <button
                            key={cat.name}
                            type="button"
                            onClick={() => openCategory(cat.name)}
                            className="border p-5 text-left transition-colors"
                            style={{
                              ...cardRadiusStyle,
                              backgroundColor: 'var(--bg-primary)',
                              borderColor: 'var(--border-color)',
                            }}
                          >
                            <h3 className="text-base font-bold">{cat.nameBn}</h3>
                            <p
                              className="mt-1.5 text-xs leading-relaxed"
                              style={{
                                color: 'var(--text-secondary)',
                                textAlign: config.paragraphAlign,
                              }}
                            >
                              {cat.description}
                            </p>
                            <span
                              className="mt-3 inline-block text-xs font-bold"
                              style={{ color: 'var(--brand-yellow)' }}
                            >
                              {ui.viewPosts}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {config.features.showAppShowcase && (
                  <section className="mx-auto max-w-[1200px] px-5 py-12 sm:px-7">
                    <div
                      className={`grid overflow-hidden border ${
                        isNarrowFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
                      }`}
                      style={{
                        ...cardRadiusStyle,
                        background: `radial-gradient(circle at 8% 12%, color-mix(in srgb, ${config.colors.brandYellow} 14%, transparent) 0%, transparent 52%), var(--bg-card)`,
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <div className={isNarrowFrame ? '' : 'md:col-span-5'}>
                        <img
                          src={APP_SHOWCASE_MEDIA}
                          alt={t(config.appShowcaseTitle)}
                          className="h-full min-h-[240px] w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div
                        className={`flex flex-col justify-center p-8 ${
                          isNarrowFrame ? '' : 'md:col-span-7'
                        }`}
                      >
                        <p className="text-xs font-bold" style={{ color: 'var(--brand-yellow)' }}>
                          {ui.appKicker}
                        </p>
                        <h2 className="mt-2 text-2xl font-bold">{t(config.appShowcaseTitle)}</h2>
                        <p
                          className="mt-3 text-sm leading-relaxed"
                          style={{
                            color: 'var(--text-secondary)',
                            textAlign: config.paragraphAlign,
                          }}
                        >
                          {t(config.appShowcaseDesc)}
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => setAppModalOpen(true)}
                            className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-bold"
                            style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                          >
                            <Download className="h-4 w-4" />
                            {isEn ? config.appDownload.buttonLabelEn : t(config.appDownload.buttonLabel)}
                          </button>
                          <button
                            type="button"
                            onClick={() => openCategory('Bidtaap App')}
                            className="inline-flex h-11 items-center rounded-lg border px-5 text-sm font-semibold"
                            style={{
                              borderColor: 'var(--border-color)',
                              backgroundColor: 'var(--bg-primary)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {ui.appGuides}
                          </button>
                        </div>
                        <p
                          className="mt-4 font-mono text-xs tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          v{config.appDownload.version} · {config.appDownload.size} ·{' '}
                          {config.appDownload.osRequirement}
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {config.features.showFaq &&
                  config.aiSeo.faqItems.some((f) => f.question.trim() && f.answer.trim()) && (
                    <section
                      className="border-y py-12"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <div className="mx-auto max-w-[880px] px-5 sm:px-7">
                        <div className="mb-7 text-center">
                          <h2 className="text-2xl font-bold">{ui.faqTitle}</h2>
                          <p
                            className="mt-1.5 text-sm"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {ui.faqSub}
                          </p>
                        </div>
                        <div className="space-y-3">
                          {config.aiSeo.faqItems
                            .filter((f) => f.question.trim() && f.answer.trim())
                            .map((faq, idx) => (
                              <details
                                key={faq.id}
                                open={idx === 0}
                                className="group border px-5 py-4"
                                style={{
                                  ...cardRadiusStyle,
                                  backgroundColor: 'var(--bg-primary)',
                                  borderColor: 'var(--border-color)',
                                }}
                              >
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold">
                                  <span>{t(faq.question)}</span>
                                  <span
                                    className="shrink-0 text-lg font-semibold"
                                    style={{ color: 'var(--brand-yellow)' }}
                                  >
                                    +
                                  </span>
                                </summary>
                                <p
                                  className="mt-3 text-sm leading-relaxed"
                                  style={{
                                    color: 'var(--text-secondary)',
                                    textAlign: config.paragraphAlign,
                                  }}
                                >
                                  {t(faq.answer)}
                                </p>
                              </details>
                            ))}
                        </div>
                      </div>
                    </section>
                  )}

                {config.features.showNewsletter && (
                  <section className="mx-auto max-w-[1200px] px-5 pb-12 sm:px-7">
                    <div
                      className={`grid items-center gap-6 border p-8 sm:p-10 ${
                        isNarrowFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
                      }`}
                      style={{
                        ...cardRadiusStyle,
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--brand-yellow)',
                      }}
                    >
                      <div className={isNarrowFrame ? '' : 'md:col-span-7'}>
                        <h2 className="text-2xl font-bold">{t(config.newsletterTitle)}</h2>
                        <p
                          className="mt-2 text-sm"
                          style={{
                            color: 'var(--text-secondary)',
                            textAlign: config.paragraphAlign,
                          }}
                        >
                          {t(config.newsletterDesc)}
                        </p>
                      </div>
                      <div className={isNarrowFrame ? '' : 'md:col-span-5'}>
                        <form
                          onSubmit={handleNewsletter}
                          className="flex flex-col gap-2.5 sm:flex-row"
                        >
                          <input
                            type="email"
                            value={newsletterEmail}
                            onChange={(e) => setNewsletterEmail(e.target.value)}
                            placeholder="yourname@example.com"
                            className="h-11 min-w-0 flex-1 rounded-lg border px-3.5 text-sm"
                            style={{
                              backgroundColor: 'var(--bg-primary)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <button
                            type="submit"
                            className="h-11 whitespace-nowrap rounded-lg px-5 text-sm font-bold"
                            style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                          >
                            {ui.subscribe}
                          </button>
                        </form>
                        {newsletterMsg && (
                          <p className="mt-2 text-xs" style={{ color: 'var(--brand-yellow)' }}>
                            {newsletterMsg}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>
                )}
              </>
            )}

            <div className="mx-auto max-w-[1200px] px-5 sm:px-7">
              <AdPlaceholder label="ফুটার ব্যানার (HTML14)" visible={showAdSlots} />
            </div>

            {/* FOOTER */}
            <footer
              className="border-t px-5 py-11 sm:px-7"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="mx-auto max-w-[1200px]">
                <div
                  className={`grid gap-8 border-b pb-9 ${
                    isMobileFrame ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
                  }`}
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div>
                    <h3 className="text-base font-bold" style={{ color: 'var(--brand-yellow)' }}>
                      {t(config.siteTitle)}
                    </h3>
                    <p
                      className="mt-3 max-w-sm text-sm leading-relaxed"
                      style={{
                        color: 'var(--text-secondary)',
                        textAlign: config.paragraphAlign,
                      }}
                    >
                      {t(config.footerAbout)}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: 'var(--brand-yellow)' }}>
                      {ui.importantLinks}
                    </h3>
                    <ul
                      className="mt-3 space-y-2 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.footerLinks.map((l) => {
                        const slugMatch = cmsPages.find((pg) =>
                          l.url.toLowerCase().includes(pg.slug.toLowerCase())
                        );
                        return (
                          <li key={l.id}>
                            <button
                              type="button"
                              onClick={() =>
                                slugMatch ? openCmsPage(slugMatch) : openArticle(featuredArticle)
                              }
                            >
                              {t(l.label)}
                            </button>
                          </li>
                        );
                      })}
                      {cmsPages
                        .filter(
                          (pg) =>
                            pg.showInFooter &&
                            !config.footerLinks.some((fl) =>
                              fl.url.toLowerCase().includes(pg.slug.toLowerCase())
                            )
                        )
                        .map((pg) => (
                          <li key={pg.id}>
                            <button type="button" onClick={() => openCmsPage(pg)}>
                              {pg.title}
                            </button>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: 'var(--brand-yellow)' }}>
                      {ui.connect}
                    </h3>
                    <ul
                      className="mt-3 space-y-2 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.socialLinks.map((l) => (
                        <li key={l.id}>{t(l.label)}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div
                  className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span>
                    © {isBn ? '২০২৬' : '2026'} {t(config.siteTitle)}. {t(config.copyrightText)}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="font-semibold underline-offset-2 hover:underline"
                      style={{ color: 'var(--brand-yellow)' }}
                    >
                      {isAuthenticated ? (isEn ? 'Admin Panel' : 'অ্যাডমিন প্যানেল') : (isEn ? 'Admin Login' : 'অ্যাডমিন লগইন')}
                    </button>
                    <span>·</span>
                    <span>
                      {ui.sitemap} · {config.domain.replace(/^https?:\/\//, '')}
                    </span>
                    {config.features.showBackToTop && (
                      <button
                        type="button"
                        onClick={scrollTopInsidePreview}
                        aria-label="উপরে যান"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--bg-primary)',
                          color: 'var(--brand-yellow)',
                        }}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </footer>

            {/* Cookie Notice Preview */}
            {config.features.showCookieBanner && !cookieDismissed && (
              <div
                className="sticky bottom-3 mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-lg"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span>{ui.cookieText}</span>
                <button
                  type="button"
                  onClick={() => setCookieDismissed(true)}
                  className="rounded-lg px-3.5 py-1.5 font-bold"
                  style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                >
                  {ui.cookieOk}
                </button>
              </div>
            )}
          </div>

          {/* Interactive App Download Modal */}
          {appModalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
              onClick={() => setAppModalOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <div className="flex items-start justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-color)' }}>
                  <div>
                    <p className="text-xs font-bold" style={{ color: 'var(--brand-yellow)' }}>
                      {ui.appKicker}
                    </p>
                    <h3 className="mt-1 text-xl font-bold">{config.appDownload.appName}</h3>
                    <p className="mt-1 font-mono text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      v{config.appDownload.version} · {config.appDownload.size} ·{' '}
                      {config.appDownload.osRequirement}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppModalOpen(false)}
                    aria-label={ui.close}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-2.5">
                  <a
                    href={config.appDownload.apkUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--brand-yellow)', color: onAccent }}
                  >
                    <Download className="h-4 w-4" />
                    {ui.directApk}
                  </a>
                  <a
                    href={config.appDownload.playStoreUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border text-sm font-semibold"
                    style={{
                      borderColor: 'var(--border-color)',
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ExternalLink className="h-4 w-4" />
                    Google Play Store
                  </a>
                  <a
                    href={config.appDownload.webAppUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border text-sm font-semibold"
                    style={{
                      borderColor: 'var(--border-color)',
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Globe className="h-4 w-4" />
                    {ui.openWebApp}
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
