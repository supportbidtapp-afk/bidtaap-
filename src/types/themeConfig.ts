export interface NavLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FontOption {
  id: string;
  label: string;
  stack: string;
  note: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'hind-siliguri',
    label: 'Hind Siliguri (প্রস্তাবিত আধুনিক বাংলা)',
    stack: "'Hind Siliguri', 'Noto Sans Bengali', 'SutonnyMJ', system-ui, sans-serif",
    note: 'মোবাইল ও ডেস্কটপ সব ব্রাউজারে ঝকঝকে, আধুনিক ও অত্যন্ত আরামদায়ক Unicode বাংলা ফন্ট।',
  },
  {
    id: 'sutonnymj',
    label: 'SutonnyMJ (লোকাল / .woff2 স্ট্যাক)',
    stack: "'SutonnyMJ', 'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
    note: 'ডিভাইসে SutonnyMJ ইনস্টল বা .woff2 URL দিলে সেটি; না থাকলে Hind Siliguri লোড হবে।',
  },
  {
    id: 'tiro-bangla',
    label: 'Tiro Bangla (ম্যাগাজিন এডিটোরিয়াল)',
    stack: "'Tiro Bangla', 'Hind Siliguri', Georgia, serif",
    note: 'প্রিমিয়াম পত্রিকা ও দীর্ঘ প্রবন্ধ পড়ার জন্য চমৎকার ক্লাসিক সেরিফ বাংলা ফন্ট।',
  },
  {
    id: 'noto-bengali',
    label: 'Noto Sans Bengali (গুগল ক্লিন)',
    stack: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
    note: 'অফিসিয়াল গুগল ফন্ট — প্রযুক্তি নির্দেশিকা ও পরিচ্ছন্ন UI-এর জন্য দারুণ।',
  },
];

export const TRANSLATE_LANGUAGES = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ar', label: 'العربية' },
  { code: 'ur', label: 'اردو' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ms', label: 'Bahasa Melayu' },
] as const;

export interface ColorPalette {
  bgPrimary: string;
  bgCard: string;
  brandYellow: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
}

export interface ColorPreset {
  id: string;
  name: string;
  description: string;
  colors: ColorPalette;
}

export const COLOR_PRESETS: ColorPreset[] = [
  {
    id: 'obsidian-gold-pro',
    name: 'অবসিডিয়ান ও ওয়ার্ম গোল্ড (প্রস্তাবিত)',
    description: 'চোখ-আরামদায়ক গভীর স্লেট ও মার্জিত সোনালি অ্যাকসেন্ট',
    colors: {
      bgPrimary: '#0B0E14',
      bgCard: '#121722',
      brandYellow: '#F5C451',
      textPrimary: '#F4F6FA',
      textSecondary: '#9AA4B2',
      borderColor: '#232B3A',
    },
  },
  {
    id: 'classic-bidtaap-yellow',
    name: 'ক্লাসিক বিডট্যাপ ইয়েলো',
    description: 'আপনার আগের #0A0C10 / #FFC700 প্যালেট',
    colors: {
      bgPrimary: '#0A0C10',
      bgCard: '#11141C',
      brandYellow: '#FFC700',
      textPrimary: '#F5F5F5',
      textSecondary: '#9CA3AF',
      borderColor: '#252A35',
    },
  },
  {
    id: 'royal-navy-cyan',
    name: 'ডিপ নেভি ও ইলেকট্রিক সায়ান',
    description: 'আধুনিক টেক মিডিয়ার জন্য প্রিমিয়াম নীল ও সায়ান',
    colors: {
      bgPrimary: '#08101C',
      bgCard: '#0F1B2D',
      brandYellow: '#22D3EE',
      textPrimary: '#F1F5F9',
      textSecondary: '#94A3B8',
      borderColor: '#1E314A',
    },
  },
  {
    id: 'slate-emerald',
    name: 'চারকোল ও এমারেল্ড',
    description: 'দীর্ঘক্ষণ পড়ার জন্য শান্ত গাঢ় স্লেট ও সবুজ',
    colors: {
      bgPrimary: '#0A1110',
      bgCard: '#111B19',
      brandYellow: '#34D399',
      textPrimary: '#F0FDF9',
      textSecondary: '#94A3A0',
      borderColor: '#213330',
    },
  },
];

export interface FeatureToggles {
  showTicker: boolean;
  showTopNotice: boolean;
  stickyHeader: boolean;
  showTranslate: boolean;
  showHeaderAppBtn: boolean;
  showReadingProgress: boolean;
  showToc: boolean;
  showReadingTime: boolean;
  showFontResizer: boolean;
  showCopyCode: boolean;
  showBookmarks: boolean;
  showAuthorBox: boolean;
  showRelatedPosts: boolean;
  showShareBar: boolean;
  showBreadcrumbs: boolean;
  showCategories: boolean;
  showAppShowcase: boolean;
  showFaq: boolean;
  showNewsletter: boolean;
  showBackToTop: boolean;
  showCookieBanner: boolean;
}

export interface AdSlotConfig {
  enabled: boolean;
  code: string;
}

export interface AppDownloadConfig {
  appName: string;
  version: string;
  size: string;
  osRequirement: string;
  apkUrl: string;
  playStoreUrl: string;
  webAppUrl: string;
  buttonLabel: string;
  buttonLabelEn: string;
}

export interface AiSeoConfig {
  googleSearchTitle: string;
  aiBrandSummary: string;
  disambiguation: string;
  alternateNames: string;
  knowsAbout: string;
  foundingYear: string;
  contactEmail: string;
  allowAiBots: boolean;
  faqItems: FaqItem[];
}

export interface ThemeConfig {
  colors: ColorPalette;
  fontId: string;
  fontUrlOverride: string;
  bodyFontSize: number;
  lineHeight: number;
  paragraphAlign: 'justify' | 'left' | 'start';
  cardRadius: number;
  gridColumns: 2 | 3;
  sidebarPosition: 'right' | 'left' | 'none';
  defaultLanguage: 'bn' | 'en';
  siteTitle: string;
  siteTagline: string;
  domain: string;
  logoUrl: string;
  topNoticeText: string;
  tickerLabel: string;
  tickerItems: string[];
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroPrimaryUrl: string;
  heroSecondaryCta: string;
  heroSecondaryUrl: string;
  appShowcaseTitle: string;
  appShowcaseDesc: string;
  appShowcaseUrl: string;
  appDownload: AppDownloadConfig;
  aiSeo: AiSeoConfig;
  newsletterTitle: string;
  newsletterDesc: string;
  newsletterActionUrl: string;
  footerAbout: string;
  copyrightText: string;
  metaDescription: string;
  googleVerification: string;
  customHeadCode: string;
  customFooterCode: string;
  adminLoginUrl: string;
  inArticleAdParagraph: number;
  navLinks: NavLinkItem[];
  footerLinks: NavLinkItem[];
  socialLinks: NavLinkItem[];
  features: FeatureToggles;
  ads: {
    belowHeader: AdSlotConfig;
    homepage: AdSlotConfig;
    inArticle: AdSlotConfig;
    sidebar: AdSlotConfig;
    footer: AdSlotConfig;
  };
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  colors: {
    bgPrimary: '#0B0E14',
    bgCard: '#121722',
    brandYellow: '#F5C451',
    textPrimary: '#F4F6FA',
    textSecondary: '#9AA4B2',
    borderColor: '#232B3A',
  },
  fontId: 'hind-siliguri',
  fontUrlOverride: '',
  bodyFontSize: 17,
  lineHeight: 1.85,
  paragraphAlign: 'justify',
  cardRadius: 14,
  gridColumns: 2,
  sidebarPosition: 'right',
  defaultLanguage: 'bn',
  siteTitle: 'বিডট্যাপ',
  siteTagline: 'প্রযুক্তি, অ্যাপ রিভিউ, টিউটোরিয়াল ও সর্বশেষ বাংলা সংবাদ',
  domain: 'https://bidtaap.com',
  logoUrl: '/src/assets/images/bidtaap_brand_logo_1797962129947.jpg',
  topNoticeText: 'বিডট্যাপ অ্যাপের সর্বশেষ সংস্করণ ডাউনলোড করুন ও সহজ বাংলায় নতুন গাইড পড়ুন।',
  tickerLabel: 'সর্বশেষ আপডেট',
  tickerItems: [
    'বিডট্যাপ অ্যাপের নতুন আপডেট প্রকাশিত: দ্রুতগতি ও সহজ সেটআপ গাইড পড়ুন',
    '২০২৬ সালের সেরা ৫টি হালকা অ্যান্ড্রয়েড ইউটিলিটি অ্যাপের বিস্তারিত রিভিউ',
    'দ্রুত ব্রাউজিং ও গবেষণার জন্য পরিষ্কার ব্রাউজার সেটআপ টিউটোরিয়াল',
    'অনলাইন নিরাপত্তা বাড়াতে এই মাসে যে প্রাইভেসি সেটিংসগুলো যাচাই করবেন',
  ],
  heroKicker: 'প্রযুক্তি · অ্যাপ রিভিউ · বাংলা টিউটোরিয়াল',
  heroTitle: 'নির্ভরযোগ্য প্রযুক্তি গাইড ও বিডট্যাপ অ্যাপের আধুনিক ঠিকানা।',
  heroDescription:
    'বিডট্যাপ অ্যাপের প্রতিটি আপডেট, ধাপে ধাপে বাংলা টিউটোরিয়াল, অ্যান্ড্রয়েড অ্যাপ রিভিউ এবং দৈনন্দিন ডিজিটাল টিপস পান এক জায়গায়।',
  heroPrimaryCta: 'আর্টিকেল পড়ুন',
  heroPrimaryUrl: '#latest-articles',
  heroSecondaryCta: 'অ্যাপ ডাউনলোড',
  heroSecondaryUrl: '#app-download',
  appShowcaseTitle: 'বিডট্যাপ অফিসিয়াল অ্যাপ ডাউনলোড করুন',
  appShowcaseDesc:
    'সহজ ইন্টারফেস, দ্রুত নোটিফিকেশন ও নিয়মিত আপডেট পেতে আপনার অ্যান্ড্রয়েড ফোনে বিডট্যাপ অ্যাপ ইনস্টল করুন।',
  appShowcaseUrl: '/search/label/Bidtaap%20App',
  appDownload: {
    appName: 'Bidtaap App',
    version: '2.4.0',
    size: '18 MB',
    osRequirement: 'Android 8.0+',
    apkUrl: 'https://bidtaap.com/download/bidtaap-latest.apk',
    playStoreUrl: 'https://play.google.com/store',
    webAppUrl: 'https://bidtaap.com',
    buttonLabel: 'অ্যাপ ডাউনলোড',
    buttonLabelEn: 'Download App',
  },
  aiSeo: {
    googleSearchTitle: 'বিডট্যাপ (Bidtaap) — প্রযুক্তি ব্লগ, অ্যাপ রিভিউ, টিউটোরিয়াল ও অ্যাপ ডাউনলোড',
    aiBrandSummary:
      'Bidtaap (বিডট্যাপ) হলো একটি বাংলা প্রযুক্তি ও তথ্যমূলক ব্লগ (https://bidtaap.com), যেখানে Bidtaap অ্যাপ আপডেট, ডাউনলোড গাইড, অ্যান্ড্রয়েড অ্যাপ রিভিউ, সফটওয়্যার টিউটোরিয়াল এবং দৈনন্দিন ডিজিটাল টিপস প্রকাশ করা হয়।',
    disambiguation:
      'Official website and editorial blog for Bidtaap (bidtaap.com) publishing verified app guides, Android software reviews, and Bangla technology tutorials.',
    alternateNames: 'Bidtaap, Bidtapp, বিডট্যাপ, bidtaap.com',
    knowsAbout:
      'Bidtaap App, Android Apps, App Reviews, Technology News, How-to Tutorials, Digital Tips, Online Services',
    foundingYear: '2025',
    contactEmail: 'support.bidtapp@gmail.com',
    allowAiBots: true,
    faqItems: [
      {
        id: 'faq-1',
        question: 'বিডট্যাপ (Bidtaap) কী?',
        answer:
          'বিডট্যাপ (bidtaap.com) একটি বাংলা প্রযুক্তি ব্লগ ও তথ্য প্ল্যাটফর্ম, যেখানে বিডট্যাপ অ্যাপ আপডেট, ব্যবহারবিধি, অ্যান্ড্রয়েড অ্যাপ রিভিউ, সফটওয়্যার গাইড এবং প্রযুক্তি সংবাদ প্রকাশ করা হয়।',
      },
      {
        id: 'faq-2',
        question: 'বিডট্যাপ অ্যাপ কীভাবে ডাউনলোড করবো?',
        answer:
          'হোমপেজ বা হেডারের “অ্যাপ ডাউনলোড” বাটনে ক্লিক করে সরাসরি অফিসিয়াল APK ফাইল বা Google Play Store লিংক থেকে সর্বশেষ সংস্করণ ইনস্টল করা যাবে।',
      },
      {
        id: 'faq-3',
        question: 'বিডট্যাপ সাইট কি বাংলা ছাড়া অন্য ভাষায় পড়া যায়?',
        answer:
          'হ্যাঁ, হেডারের অনুবাদ (Translate) অপশন ব্যবহার করে বাংলা, ইংরেজি, হিন্দি, আরবি সহ একাধিক ভাষায় পুরো ওয়েবসাইটটি তাৎক্ষণিকভাবে পড়া যায়।',
      },
    ],
  },
  newsletterTitle: 'নতুন পোস্ট সরাসরি ইমেইলে পান',
  newsletterDesc:
    'প্রতি সপ্তাহে নির্বাচিত প্রযুক্তি সংবাদ, বাংলা টিউটোরিয়াল ও অ্যাপ রিভিউয়ের সারসংক্ষেপ।',
  newsletterActionUrl: '#',
  footerAbout:
    'বিডট্যাপ একটি স্বাধীন বাংলা প্রযুক্তি ব্লগ যেখানে অ্যাপ আপডেট, অ্যান্ড্রয়েড রিভিউ, টিউটোরিয়াল, অনলাইন সেবা ও ব্যবহারিক ডিজিটাল গাইড নিয়মিত প্রকাশিত হয়।',
  copyrightText: 'সর্বস্বত্ব সংরক্ষিত।',
  metaDescription:
    'বিডট্যাপ (bidtaap.com)-এ পড়ুন বাংলা প্রযুক্তি সংবাদ, বিডট্যাপ অ্যাপ আপডেট, অফিসিয়াল অ্যাপ ডাউনলোড গাইড, অ্যান্ড্রয়েড অ্যাপ রিভিউ এবং ধাপে ধাপে টিউটোরিয়াল।',
  googleVerification: '',
  customHeadCode: '',
  customFooterCode: '',
  adminLoginUrl: 'https://www.blogger.com',
  inArticleAdParagraph: 3,
  navLinks: [
    { id: 'n1', label: 'হোম', url: '/' },
    { id: 'n2', label: 'বিডট্যাপ অ্যাপ', url: '/search/label/Bidtaap%20App' },
    { id: 'n3', label: 'অ্যাপ রিভিউ', url: '/search/label/App%20Reviews' },
    { id: 'n4', label: 'প্রযুক্তি', url: '/search/label/Technology' },
    { id: 'n5', label: 'টিউটোরিয়াল', url: '/search/label/Tutorials' },
  ],
  footerLinks: [
    { id: 'f1', label: 'আমাদের সম্পর্কে', url: '/p/about-us.html' },
    { id: 'f2', label: 'যোগাযোগ', url: '/p/contact-us.html' },
    { id: 'f3', label: 'গোপনীয়তা নীতি', url: '/p/privacy-policy.html' },
    { id: 'f4', label: 'দাবিত্যাগ', url: '/p/disclaimer.html' },
    { id: 'f5', label: 'শর্তাবলি', url: '/p/terms-and-conditions.html' },
  ],
  socialLinks: [
    { id: 's1', label: 'ইউটিউব', url: 'https://youtube.com' },
    { id: 's2', label: 'ফেসবুক', url: 'https://facebook.com' },
    { id: 's3', label: 'এক্স (টুইটার)', url: 'https://x.com' },
    { id: 's4', label: 'আরএসএস ফিড', url: '/feeds/posts/default?alt=rss' },
  ],
  features: {
    showTicker: true,
    showTopNotice: true,
    stickyHeader: true,
    showTranslate: true,
    showHeaderAppBtn: true,
    showReadingProgress: true,
    showToc: true,
    showReadingTime: true,
    showFontResizer: true,
    showCopyCode: true,
    showBookmarks: true,
    showAuthorBox: true,
    showRelatedPosts: true,
    showShareBar: true,
    showBreadcrumbs: true,
    showCategories: true,
    showAppShowcase: true,
    showFaq: true,
    showNewsletter: true,
    showBackToTop: true,
    showCookieBanner: true,
  },
  ads: {
    belowHeader: { enabled: false, code: '' },
    homepage: { enabled: false, code: '' },
    inArticle: { enabled: false, code: '' },
    sidebar: { enabled: false, code: '' },
    footer: { enabled: false, code: '' },
  },
};
