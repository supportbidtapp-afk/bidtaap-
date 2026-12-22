export type ContentStatus = 'published' | 'draft' | 'scheduled';
export type BlockAlign = 'justify' | 'left' | 'center' | 'right';
export type ButtonStyle = 'primary' | 'outline' | 'download' | 'dark';
export type CalloutTone = 'info' | 'tip' | 'warning';

export interface ParagraphBlock {
  id: string;
  type: 'paragraph';
  text: string;
  align?: BlockAlign;
}

export interface HeadingBlock {
  id: string;
  type: 'heading';
  level: 2 | 3;
  text: string;
}

export interface ButtonBlock {
  id: string;
  type: 'button';
  label: string;
  url: string;
  style: ButtonStyle;
  align: 'left' | 'center' | 'right';
  newTab: boolean;
}

export interface ImageBlock {
  id: string;
  type: 'image';
  url: string;
  alt: string;
  caption?: string;
}

export interface ListBlock {
  id: string;
  type: 'list';
  ordered: boolean;
  items: string[];
}

export interface QuoteBlock {
  id: string;
  type: 'quote';
  text: string;
  author?: string;
}

export interface CalloutBlock {
  id: string;
  type: 'callout';
  tone: CalloutTone;
  title: string;
  text: string;
}

export interface CodeBlock {
  id: string;
  type: 'code';
  language: string;
  code: string;
}

export interface DividerBlock {
  id: string;
  type: 'divider';
}

export type ContentBlock =
  | ParagraphBlock
  | HeadingBlock
  | ButtonBlock
  | ImageBlock
  | ListBlock
  | QuoteBlock
  | CalloutBlock
  | CodeBlock
  | DividerBlock;

export interface CmsPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  labels: string[];
  status: ContentStatus;
  featured: boolean;
  popular: boolean;
  coverImage: string;
  coverAlt: string;
  authorName: string;
  authorRole: string;
  metaTitle: string;
  metaDescription: string;
  readTimeMinutes: number;
  publishedAt: string; // YYYY-MM-DD or ISO
  updatedAt: string;
  scheduledFor?: string;
  views: number;
  commentsCount: number;
  allowComments: boolean;
  blocks: ContentBlock[];
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  status: 'published' | 'draft';
  showInMenu: boolean;
  showInFooter: boolean;
  metaDescription: string;
  updatedAt: string;
  views: number;
  blocks: ContentBlock[];
}

export interface AnalyticsSeriesPoint {
  date: string;
  label: string;
  views: number;
  uniqueVisitors: number;
  postViews: number;
  pageViews: number;
}

export interface AnalyticsTopItem {
  id: string;
  title: string;
  slug: string;
  views: number;
  category?: string;
}

export interface AnalyticsSummary {
  range: 'today' | 'yesterday' | 'week' | 'month' | 'custom';
  startDate: string;
  endDate: string;
  totalViews: number;
  uniqueVisitors: number;
  postViews: number;
  pageViews: number;
  previousPeriodViews: number;
  growthPercent: number | null;
  todayViews: number;
  yesterdayViews: number;
  weekViews: number;
  monthViews: number;
  avgViewsPerDay: number;
  isDemoSeeded: boolean;
  series: AnalyticsSeriesPoint[];
  devices: { mobile: number; desktop: number; tablet: number };
  sources: { search: number; direct: number; social: number; referral: number };
  topPosts: AnalyticsTopItem[];
  topPages: AnalyticsTopItem[];
}

export type UserRole = 'admin' | 'user';
export type AdminRequestStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isPrimaryAdmin: boolean;
  adminStatus: AdminRequestStatus;
  createdAt: string;
  requestedAdminAt?: string;
  decidedAt?: string;
}

export interface CmsOverview {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  scheduledPosts: number;
  totalPages: number;
  publishedPages: number;
  totalPostViews: number;
  todayViews: number;
  yesterdayViews: number;
  weekViews: number;
  monthViews: number;
  isDemoSeeded: boolean;
  pendingAdminRequests?: number;
}

export const BRAND_LOGO_URL = '/src/assets/images/bidtaap_brand_logo_1797962129947.jpg';

export const COVER_IMAGE_GALLERY: { label: string; url: string }[] = [
  { label: 'টেক হিরো সেটআপ', url: '/src/assets/images/hero_featured_tech_1797958596597.jpg' },
  { label: 'বিডট্যাপ অ্যাপ শোকেস', url: '/src/assets/images/app_showcase_bidtaap_1797958596607.jpg' },
  { label: 'অ্যান্ড্রয়েড অ্যাপ রিভিউ', url: '/src/assets/images/post_android_review_1797958595455.jpg' },
  { label: 'সফটওয়্যার ও ব্রাউজার গাইড', url: '/src/assets/images/post_software_guide_1797958595174.jpg' },
  { label: 'প্রযুক্তি হার্ডওয়্যার সংবাদ', url: '/src/assets/images/post_tech_news_1797958597542.jpg' },
  { label: 'ডিজিটাল প্রাইভেসি টিপস', url: '/src/assets/images/post_digital_tips_1797958597029.jpg' },
];
