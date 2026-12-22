import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ARTICLES } from '../src/data/articles.ts';
import type { CmsPage, CmsPost, ContentBlock } from '../src/types/cms.ts';

// Use writable /tmp storage on Vercel serverless functions; local ./data otherwise.
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'bidtaap-data')
  : path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'cms-store.json');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface StoredCredential {
  email: string;
  salt: string;
  hash: string;
}

interface TokenPayload {
  sub: string;
  jti: string;
  exp: number;
}

interface DailyAnalyticsBucket {
  views: number;
  uniqueVisitorHashes: string[];
  uniqueCountBaseline: number;
  postViews: number;
  pageViews: number;
  devices: { mobile: number; desktop: number; tablet: number };
  sources: { search: number; direct: number; social: number; referral: number };
}

interface CmsStore {
  posts: CmsPost[];
  pages: CmsPage[];
  dailyAnalytics: Record<string, DailyAnalyticsBucket>;
  isDemoSeeded: boolean;
  adminCredential?: StoredCredential | null;
}

// Use SESSION_SECRET from env (required on Vercel so sessions survive cold starts).
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : (() => {
        if (IS_VERCEL) {
          console.warn(
            'Warning: SESSION_SECRET is not set. Set ADMIN_EMAIL, ADMIN_PASSWORD, and SESSION_SECRET in Vercel Environment Variables.'
          );
        }
        return crypto.randomBytes(32).toString('hex');
      })();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;

function formatDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function dateLabelShort(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(d)} ${months[Number(m) - 1] || m}`;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, credential: StoredCredential): boolean {
  const derived = crypto.scryptSync(password, credential.salt, 64);
  const stored = Buffer.from(credential.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function buildEnvCredential(): StoredCredential | null {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return null;
  const { salt, hash } = hashPassword(password);
  return { email, salt, hash };
}

const envCredential = buildEnvCredential();
const revokedTokenIds = new Set<string>();
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function validateEmail(email: string): string | null {
  if (!email) return 'ইমেইল ঠিকানা লিখুন।';
  const atCount = (email.match(/@/g) || []).length;
  if (atCount > 1) return 'ইমেইল ঠিকানায় একাধিক @ চিহ্ন থাকতে পারবে না। সঠিক Gmail লিখুন।';
  if (!EMAIL_REGEX.test(email)) return 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।';
  return null;
}

function sanitizeUrlServer(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (
    s.startsWith('https://') ||
    s.startsWith('http://') ||
    s.startsWith('mailto:') ||
    (s.startsWith('/') && !s.startsWith('//')) ||
    s.startsWith('#')
  ) {
    return s;
  }
  return '#';
}

function sanitizeBlocks(raw: unknown): ContentBlock[] {
  if (!Array.isArray(raw)) return [];
  const clean: ContentBlock[] = [];
  for (const item of raw.slice(0, 120)) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    const id =
      typeof b.id === 'string' && b.id.trim()
        ? b.id.trim().slice(0, 64)
        : `blk-${crypto.randomBytes(4).toString('hex')}`;
    switch (b.type) {
      case 'paragraph': {
        const align =
          b.align === 'left' || b.align === 'center' || b.align === 'right' || b.align === 'justify'
            ? b.align
            : 'justify';
        clean.push({ id, type: 'paragraph', text: String(b.text ?? '').slice(0, 10000), align });
        break;
      }
      case 'heading': {
        clean.push({
          id,
          type: 'heading',
          level: b.level === 3 ? 3 : 2,
          text: String(b.text ?? '').slice(0, 300),
        });
        break;
      }
      case 'button': {
        const style =
          b.style === 'outline' || b.style === 'download' || b.style === 'dark' || b.style === 'primary'
            ? b.style
            : 'primary';
        const align = b.align === 'center' || b.align === 'right' ? b.align : 'left';
        clean.push({
          id,
          type: 'button',
          label: String(b.label ?? 'বাটন').slice(0, 120),
          url: sanitizeUrlServer(b.url),
          style,
          align,
          newTab: Boolean(b.newTab),
        });
        break;
      }
      case 'image': {
        clean.push({
          id,
          type: 'image',
          url: sanitizeUrlServer(b.url),
          alt: String(b.alt ?? '').slice(0, 240),
          caption: typeof b.caption === 'string' ? b.caption.slice(0, 300) : '',
        });
        break;
      }
      case 'list': {
        const items = Array.isArray(b.items)
          ? b.items.map((x) => String(x ?? '').slice(0, 1000)).slice(0, 50)
          : [];
        clean.push({ id, type: 'list', ordered: Boolean(b.ordered), items });
        break;
      }
      case 'quote': {
        clean.push({
          id,
          type: 'quote',
          text: String(b.text ?? '').slice(0, 2000),
          author: typeof b.author === 'string' ? b.author.slice(0, 160) : '',
        });
        break;
      }
      case 'callout': {
        const tone = b.tone === 'warning' || b.tone === 'info' ? b.tone : 'tip';
        clean.push({
          id,
          type: 'callout',
          tone,
          title: String(b.title ?? '').slice(0, 180),
          text: String(b.text ?? '').slice(0, 3000),
        });
        break;
      }
      case 'code': {
        clean.push({
          id,
          type: 'code',
          language: String(b.language ?? 'text').slice(0, 40),
          code: String(b.code ?? '').slice(0, 15000),
        });
        break;
      }
      case 'divider':
        clean.push({ id, type: 'divider' });
        break;
    }
  }
  return clean;
}

function buildSeededPosts(): CmsPost[] {
  const today = formatDateKey(new Date());
  const seededViews = [1842, 1296, 984, 742, 615, 528, 449, 392];
  return ARTICLES.map((a, idx) => {
    const blocks: ContentBlock[] = [];
    for (const sec of a.sections) {
      blocks.push({ id: `${sec.id}-h`, type: 'heading', level: sec.level, text: sec.heading });
      sec.paragraphs.forEach((p, pIdx) => {
        blocks.push({ id: `${sec.id}-p-${pIdx}`, type: 'paragraph', text: p, align: 'justify' });
      });
      if (sec.bullets && sec.bullets.length > 0) {
        blocks.push({ id: `${sec.id}-l`, type: 'list', ordered: false, items: sec.bullets });
      }
      if (sec.quote) {
        blocks.push({ id: `${sec.id}-q`, type: 'quote', text: sec.quote });
      }
      if (sec.codeBlock) {
        blocks.push({ id: `${sec.id}-c`, type: 'code', language: 'css', code: sec.codeBlock });
      }
    }
    if (idx === 0) {
      blocks.push({
        id: 'seed-cta-dl',
        type: 'button',
        label: 'বিডট্যাপ অফিসিয়াল অ্যাপ ডাউনলোড করুন',
        url: 'https://bidtaap.com/download/bidtaap-latest.apk',
        style: 'download',
        align: 'left',
        newTab: true,
      });
    }
    const publishedDate = addDays(today, -idx * 3);
    return {
      id: a.id,
      title: a.title,
      slug: a.slug,
      excerpt: a.excerpt,
      category: a.category,
      labels: [a.category, a.categoryBn],
      status: 'published' as const,
      featured: Boolean(a.featured),
      popular: Boolean(a.popular),
      coverImage: a.image,
      coverAlt: a.imageAlt,
      authorName: a.author.name,
      authorRole: a.author.role,
      metaTitle: a.title,
      metaDescription: a.excerpt.slice(0, 160),
      readTimeMinutes: Math.max(3, 7 - (idx % 4)),
      publishedAt: publishedDate,
      updatedAt: publishedDate,
      views: seededViews[idx] ?? 220,
      commentsCount: idx === 0 ? 4 : idx % 3,
      allowComments: true,
      blocks,
    };
  });
}

function buildSeededPages(): CmsPage[] {
  const today = formatDateKey(new Date());
  return [
    {
      id: 'about-us',
      title: 'আমাদের সম্পর্কে (About Us)',
      slug: 'about-us',
      status: 'published',
      showInMenu: false,
      showInFooter: true,
      metaDescription: 'বিডট্যাপ (bidtaap.com) বাংলা প্রযুক্তি ব্লগের লক্ষ্য ও সম্পাদকীয় পরিচিতি।',
      updatedAt: today,
      views: 412,
      blocks: [
        {
          id: 'ab-1',
          type: 'paragraph',
          text: 'বিডট্যাপ (bidtaap.com) একটি স্বাধীন বাংলা প্রযুক্তি ও তথ্যমূলক ব্লগ। এখানে বিডট্যাপ অ্যাপের সর্বশেষ আপডেট, ধাপে ধাপে বাংলা টিউটোরিয়াল, অ্যান্ড্রয়েড অ্যাপ রিভিউ এবং দৈনন্দিন ডিজিটাল টিপস নিয়মিত প্রকাশ করা হয়।',
          align: 'justify',
        },
        {
          id: 'ab-2',
          type: 'heading',
          level: 2,
          text: 'আমাদের লক্ষ্য',
        },
        {
          id: 'ab-3',
          type: 'paragraph',
          text: 'জটিল প্রযুক্তিগত বিষয়গুলো সহজ ও নির্ভুল বাংলায় পাঠকদের সামনে তুলে ধরা যাতে যে কেউ মোবাইল ও কম্পিউটারের প্রয়োজনীয় কাজ স্বাচ্ছন্দ্যে করতে পারেন।',
          align: 'justify',
        },
        {
          id: 'ab-4',
          type: 'button',
          label: 'অফিসিয়াল ওয়েবসাইট ভিজিট করুন',
          url: 'https://bidtaap.com',
          style: 'primary',
          align: 'left',
          newTab: true,
        },
      ],
    },
    {
      id: 'contact-us',
      title: 'যোগাযোগ (Contact Us)',
      slug: 'contact-us',
      status: 'published',
      showInMenu: false,
      showInFooter: true,
      metaDescription: 'বিডট্যাপ সম্পাদকীয় দলের সাথে যোগাযোগের ইমেইল ও তথ্য।',
      updatedAt: today,
      views: 289,
      blocks: [
        {
          id: 'ct-1',
          type: 'paragraph',
          text: 'যেকোনো প্রশ্ন, অ্যাপ সাপোর্ট, পরামর্শ অথবা আর্টিকেল সংক্রান্ত মতামতের জন্য আমাদের সাথে সরাসরি ইমেইলে যোগাযোগ করুন।',
          align: 'justify',
        },
        {
          id: 'ct-2',
          type: 'callout',
          tone: 'info',
          title: 'অফিসিয়াল সাপোর্ট ইমেইল',
          text: 'support.bidtapp@gmail.com — সাধারণত ২৪ ঘণ্টার মধ্যে উত্তর দেওয়া হয়।',
        },
        {
          id: 'ct-3',
          type: 'button',
          label: 'ইমেইল পাঠান',
          url: 'mailto:support.bidtapp@gmail.com',
          style: 'outline',
          align: 'left',
          newTab: false,
        },
      ],
    },
    {
      id: 'privacy-policy',
      title: 'গোপনীয়তা নীতি (Privacy Policy)',
      slug: 'privacy-policy',
      status: 'published',
      showInMenu: false,
      showInFooter: true,
      metaDescription: 'বিডট্যাপ ওয়েবসাইটের গোপনীয়তা নীতি ও কুকি ব্যবহারের তথ্য।',
      updatedAt: today,
      views: 196,
      blocks: [
        {
          id: 'pp-1',
          type: 'paragraph',
          text: 'বিডট্যাপ (bidtaap.com) পাঠকদের গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। সাইটের পড়ার অভিজ্ঞতা উন্নত করতে ও ভাষা/থিম পছন্দ সংরক্ষণের জন্য ব্রাউজারে সীমিত লোকাল স্টোরেজ ও কুকি ব্যবহৃত হয়।',
          align: 'justify',
        },
        {
          id: 'pp-2',
          type: 'list',
          ordered: false,
          items: [
            'পাঠকের ব্যক্তিগত পাসওয়ার্ড বা সংবেদনশীল তথ্য কখনোই সংগ্রহ করা হয় না।',
            'থার্ড-পার্টি বিজ্ঞাপন সেবা (যেমন Google AdSense) প্রাসঙ্গিক বিজ্ঞাপন দেখাতে কুকি ব্যবহার করতে পারে।',
            'যেকোনো গোপনীয়তা প্রশ্নে support.bidtapp@gmail.com ঠিকানায় যোগাযোগ করুন।',
          ],
        },
      ],
    },
    {
      id: 'disclaimer',
      title: 'দাবিত্যাগ (Disclaimer)',
      slug: 'disclaimer',
      status: 'published',
      showInMenu: false,
      showInFooter: true,
      metaDescription: 'বিডট্যাপ ওয়েবসাইটের তথ্যমূলক দাবিত্যাগ।',
      updatedAt: today,
      views: 134,
      blocks: [
        {
          id: 'dc-1',
          type: 'paragraph',
          text: 'এই ওয়েবসাইটে প্রকাশিত সকল প্রযুক্তি গাইড, অ্যাপ রিভিউ এবং টিউটোরিয়াল কেবল সাধারণ তথ্য ও শিক্ষামূলক উদ্দেশ্যে প্রকাশ করা হয়। কোনো সফটওয়্যার বা সেবা ব্যবহারের আগে নিজ দায়িত্বে অফিসিয়াল শর্তাবলি যাচাই করে নিন।',
          align: 'justify',
        },
      ],
    },
    {
      id: 'terms-and-conditions',
      title: 'শর্তাবলি (Terms & Conditions)',
      slug: 'terms-and-conditions',
      status: 'published',
      showInMenu: false,
      showInFooter: true,
      metaDescription: 'বিডট্যাপ ওয়েবসাইট ব্যবহারের সাধারণ শর্তাবলি।',
      updatedAt: today,
      views: 118,
      blocks: [
        {
          id: 'tc-1',
          type: 'paragraph',
          text: 'বিডট্যাপ (bidtaap.com) ব্যবহার করার মাধ্যমে আপনি আমাদের সম্পাদকীয় ও কপিরাইট নীতিমালায় সম্মত হচ্ছেন। অনুমতি ব্যতীত সম্পূর্ণ আর্টিকেল কপি করে অন্যত্র প্রকাশ করা যাবে না।',
          align: 'justify',
        },
      ],
    },
  ];
}

function buildSeededAnalytics(): Record<string, DailyAnalyticsBucket> {
  const buckets: Record<string, DailyAnalyticsBucket> = {};
  const today = formatDateKey(new Date());
  for (let i = 44; i >= 0; i--) {
    const key = addDays(today, -i);
    const wave = Math.sin(i * 0.42) * 38 + Math.cos(i * 0.19) * 24;
    const trend = (44 - i) * 1.9;
    const total = Math.max(85, Math.round(180 + wave + trend));
    const uniqueBase = Math.max(55, Math.round(total * 0.68));
    const postViews = Math.round(total * 0.74);
    const pageViews = total - postViews;
    const mobile = Math.round(total * 0.64);
    const desktop = Math.round(total * 0.29);
    const tablet = Math.max(0, total - mobile - desktop);
    const search = Math.round(total * 0.52);
    const direct = Math.round(total * 0.24);
    const social = Math.round(total * 0.16);
    const referral = Math.max(0, total - search - direct - social);

    buckets[key] = {
      views: total,
      uniqueVisitorHashes: [],
      uniqueCountBaseline: uniqueBase,
      postViews,
      pageViews,
      devices: { mobile, desktop, tablet },
      sources: { search, direct, social, referral },
    };
  }
  return buckets;
}

function createInitialStore(): CmsStore {
  return {
    posts: buildSeededPosts(),
    pages: buildSeededPages(),
    dailyAnalytics: buildSeededAnalytics(),
    isDemoSeeded: true,
    adminCredential: null,
  };
}

function loadStore(): CmsStore {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<CmsStore>;
      if (Array.isArray(parsed.posts) && Array.isArray(parsed.pages) && parsed.dailyAnalytics) {
        return {
          posts: parsed.posts,
          pages: parsed.pages,
          dailyAnalytics: parsed.dailyAnalytics,
          isDemoSeeded: Boolean(parsed.isDemoSeeded),
          adminCredential: parsed.adminCredential ?? null,
        };
      }
    }
  } catch {
    // fallback to fresh store
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: CmsStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
  } catch {
    // read-only environments fall back to in-memory store safely
  }
}

function estimateMinutesFromBlocks(blocks: ContentBlock[]): number {
  let words = 0;
  for (const b of blocks) {
    if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'quote') {
      words += b.text.trim().split(/\s+/).filter(Boolean).length;
    } else if (b.type === 'callout') {
      words += `${b.title} ${b.text}`.trim().split(/\s+/).filter(Boolean).length;
    } else if (b.type === 'list') {
      for (const it of b.items) words += it.trim().split(/\s+/).filter(Boolean).length;
    }
  }
  return Math.max(1, Math.ceil(words / 180));
}

function sanitizeSlug(raw: unknown, fallback: string): string {
  const s = typeof raw === 'string' ? raw : '';
  const cleaned = s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  return cleaned || fallback;
}

let singletonApp: express.Express | null = null;

export function createApiApp(): express.Express {
  if (singletonApp) return singletonApp;

  const cmsStore: CmsStore = loadStore();
  let claimedCredential: StoredCredential | null = cmsStore.adminCredential ?? null;

  const getActiveCredential = (): StoredCredential | null => {
    return envCredential || claimedCredential;
  };

  const signToken = (email: string): string => {
    const payload: TokenPayload = {
      sub: email,
      jti: crypto.randomBytes(12).toString('hex'),
      exp: Date.now() + SESSION_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  };

  const verifyToken = (token: string | undefined): TokenPayload | null => {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    if (!safeEqualStrings(sig, expected)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
      if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null;
      if (Date.now() > parsed.exp) return null;
      if (revokedTokenIds.has(parsed.jti)) return null;
      const active = getActiveCredential();
      if (!active || !safeEqualStrings(parsed.sub.toLowerCase(), active.email)) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  const extractBearer = (req: Request): string | undefined => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return undefined;
    return header.slice(7).trim();
  };

  const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
    const verified = verifyToken(extractBearer(req));
    if (!verified) {
      res.status(401).json({ error: 'অনুগ্রহ করে অ্যাডমিন প্যানেলে লগইন করুন।' });
      return;
    }
    next();
  };

  const getClientKey = (req: Request): string => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket.remoteAddress || 'unknown';
  };

  const isRateLimited = (req: Request): boolean => {
    const key = getClientKey(req);
    const entry = failedAttempts.get(key);
    if (!entry) return false;
    if (Date.now() > entry.resetAt) {
      failedAttempts.delete(key);
      return false;
    }
    return entry.count >= MAX_LOGIN_ATTEMPTS;
  };

  const recordFailure = (req: Request): void => {
    const key = getClientKey(req);
    const now = Date.now();
    const entry = failedAttempts.get(key);
    if (!entry || now > entry.resetAt) {
      failedAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    } else {
      entry.count += 1;
    }
  };

  const clearFailures = (req: Request): void => {
    failedAttempts.delete(getClientKey(req));
  };

  const ensureBucket = (dateKey: string): DailyAnalyticsBucket => {
    if (!cmsStore.dailyAnalytics[dateKey]) {
      cmsStore.dailyAnalytics[dateKey] = {
        views: 0,
        uniqueVisitorHashes: [],
        uniqueCountBaseline: 0,
        postViews: 0,
        pageViews: 0,
        devices: { mobile: 0, desktop: 0, tablet: 0 },
        sources: { search: 0, direct: 0, social: 0, referral: 0 },
      };
    }
    return cmsStore.dailyAnalytics[dateKey];
  };

  const aggregateRange = (startDate: string, endDate: string) => {
    let totalViews = 0;
    let uniqueVisitors = 0;
    let postViews = 0;
    let pageViews = 0;
    const devices = { mobile: 0, desktop: 0, tablet: 0 };
    const sources = { search: 0, direct: 0, social: 0, referral: 0 };
    const series = [];

    let cursor = startDate;
    let guard = 0;
    while (cursor <= endDate && guard < 400) {
      const b = cmsStore.dailyAnalytics[cursor];
      const views = b ? b.views : 0;
      const uniques = b ? b.uniqueCountBaseline + b.uniqueVisitorHashes.length : 0;
      const pViews = b ? b.postViews : 0;
      const pgViews = b ? b.pageViews : 0;
      totalViews += views;
      uniqueVisitors += uniques;
      postViews += pViews;
      pageViews += pgViews;
      if (b) {
        devices.mobile += b.devices.mobile;
        devices.desktop += b.devices.desktop;
        devices.tablet += b.devices.tablet;
        sources.search += b.sources.search;
        sources.direct += b.sources.direct;
        sources.social += b.sources.social;
        sources.referral += b.sources.referral;
      }
      series.push({
        date: cursor,
        label: dateLabelShort(cursor),
        views,
        uniqueVisitors: uniques,
        postViews: pViews,
        pageViews: pgViews,
      });
      cursor = addDays(cursor, 1);
      guard += 1;
    }
    return { totalViews, uniqueVisitors, postViews, pageViews, devices, sources, series };
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // ---- AUTH ----
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const verified = verifyToken(extractBearer(req));
    res.json({
      configured: Boolean(envCredential),
      claimed: Boolean(claimedCredential),
      authenticated: Boolean(verified),
      email: verified ? verified.sub : undefined,
      runtime: IS_VERCEL ? 'vercel' : 'node',
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (getActiveCredential()) {
      res.status(409).json({
        error: 'অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে তৈরি করা আছে। অনুগ্রহ করে লগইন করুন।',
      });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    claimedCredential = { email, salt, hash };
    cmsStore.adminCredential = claimedCredential;
    saveStore(cmsStore);
    const token = signToken(email);
    res.status(201).json({ token, email });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    if (isRateLimited(req)) {
      res.status(429).json({
        error: 'অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে বন্ধ রাখা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
      return;
    }
    const active = getActiveCredential();
    if (!active) {
      res.status(400).json({
        error: 'প্রথমে অ্যাডমিন অ্যাকাউন্ট সেট করুন।',
        needsSetup: true,
      });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'পাসওয়ার্ড লিখুন।' });
      return;
    }
    if (!safeEqualStrings(email, active.email) || !verifyPassword(password, active)) {
      recordFailure(req);
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    clearFailures(req);
    res.json({ token: signToken(active.email), email: active.email });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const verified = verifyToken(extractBearer(req));
    if (verified) revokedTokenIds.add(verified.jti);
    res.json({ ok: true });
  });

  // ---- PUBLIC READ & REAL VISITOR TRACKING ----
  app.get('/api/public/posts', (_req: Request, res: Response) => {
    const published = cmsStore.posts
      .filter((p) => p.status === 'published')
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    res.json({ posts: published });
  });

  app.get('/api/public/pages', (_req: Request, res: Response) => {
    const published = cmsStore.pages.filter((p) => p.status === 'published');
    res.json({ pages: published });
  });

  app.post('/api/analytics/visit', (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const type = body.type === 'post' || body.type === 'page' ? body.type : 'home';
    const contentId = typeof body.contentId === 'string' ? body.contentId : '';
    const device: 'mobile' | 'tablet' | 'desktop' =
      body.device === 'mobile' || body.device === 'tablet' ? body.device : 'desktop';
    const source: 'search' | 'social' | 'referral' | 'direct' =
      body.source === 'search' || body.source === 'social' || body.source === 'referral'
        ? body.source
        : 'direct';

    const today = formatDateKey(new Date());
    const bucket = ensureBucket(today);
    bucket.views += 1;
    if (type === 'post') bucket.postViews += 1;
    if (type === 'page') bucket.pageViews += 1;
    bucket.devices[device] += 1;
    bucket.sources[source] += 1;

    // Privacy-safe hashed visitor identifier (never stores raw IP)
    const rawIp = getClientKey(req);
    const ua = String(req.headers['user-agent'] || '');
    const visitorHash = crypto
      .createHash('sha256')
      .update(`${today}:${rawIp}:${ua}`)
      .digest('hex')
      .slice(0, 16);
    if (
      !bucket.uniqueVisitorHashes.includes(visitorHash) &&
      bucket.uniqueVisitorHashes.length < 5000
    ) {
      bucket.uniqueVisitorHashes.push(visitorHash);
    }

    if (type === 'post' && contentId) {
      const post = cmsStore.posts.find((p) => p.id === contentId);
      if (post) post.views += 1;
    } else if (type === 'page' && contentId) {
      const page = cmsStore.pages.find((p) => p.id === contentId);
      if (page) page.views += 1;
    }
    saveStore(cmsStore);
    res.json({ ok: true });
  });

  // ---- PROTECTED ADMIN CMS ----
  app.get('/api/cms/overview', requireAuth, (_req: Request, res: Response) => {
    const today = formatDateKey(new Date());
    const yesterday = addDays(today, -1);
    const weekAgg = aggregateRange(addDays(today, -6), today);
    const monthAgg = aggregateRange(addDays(today, -29), today);
    res.json({
      totalPosts: cmsStore.posts.length,
      publishedPosts: cmsStore.posts.filter((p) => p.status === 'published').length,
      draftPosts: cmsStore.posts.filter((p) => p.status === 'draft').length,
      scheduledPosts: cmsStore.posts.filter((p) => p.status === 'scheduled').length,
      totalPages: cmsStore.pages.length,
      publishedPages: cmsStore.pages.filter((p) => p.status === 'published').length,
      totalPostViews: cmsStore.posts.reduce((sum, p) => sum + (p.views || 0), 0),
      todayViews: cmsStore.dailyAnalytics[today]?.views || 0,
      yesterdayViews: cmsStore.dailyAnalytics[yesterday]?.views || 0,
      weekViews: weekAgg.totalViews,
      monthViews: monthAgg.totalViews,
      isDemoSeeded: cmsStore.isDemoSeeded,
    });
  });

  // Posts CRUD
  app.get('/api/cms/posts', requireAuth, (_req: Request, res: Response) => {
    const sorted = [...cmsStore.posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ posts: sorted });
  });

  app.post('/api/cms/posts', requireAuth, (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 220) : '';
    if (!title) {
      res.status(400).json({ error: 'পোস্টের শিরোনাম লিখুন।' });
      return;
    }
    const now = formatDateKey(new Date());
    const blocks = sanitizeBlocks(body.blocks);
    const id = `post-${crypto.randomBytes(5).toString('hex')}`;
    const status =
      body.status === 'published' || body.status === 'scheduled' ? body.status : 'draft';
    const post: CmsPost = {
      id,
      title,
      slug: sanitizeSlug(body.slug, id),
      excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 500) : '',
      category:
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 80)
          : 'Technology',
      labels: Array.isArray(body.labels)
        ? body.labels
            .map((x: unknown) => String(x || '').trim().slice(0, 50))
            .filter(Boolean)
            .slice(0, 10)
        : [],
      status,
      featured: Boolean(body.featured),
      popular: Boolean(body.popular),
      coverImage:
        typeof body.coverImage === 'string' && body.coverImage.trim()
          ? sanitizeUrlServer(body.coverImage)
          : '/src/assets/images/hero_featured_tech_1797958596597.jpg',
      coverAlt: typeof body.coverAlt === 'string' ? body.coverAlt.trim().slice(0, 240) : title,
      authorName:
        typeof body.authorName === 'string' && body.authorName.trim()
          ? body.authorName.trim().slice(0, 100)
          : 'বিডট্যাপ সম্পাদক',
      authorRole:
        typeof body.authorRole === 'string' && body.authorRole.trim()
          ? body.authorRole.trim().slice(0, 100)
          : 'সম্পাদকীয় দল',
      metaTitle:
        typeof body.metaTitle === 'string' && body.metaTitle.trim()
          ? body.metaTitle.trim().slice(0, 220)
          : title,
      metaDescription:
        typeof body.metaDescription === 'string' ? body.metaDescription.trim().slice(0, 320) : '',
      readTimeMinutes: estimateMinutesFromBlocks(blocks),
      publishedAt:
        typeof body.publishedAt === 'string' && DATE_REGEX.test(body.publishedAt)
          ? body.publishedAt
          : now,
      updatedAt: now,
      scheduledFor:
        typeof body.scheduledFor === 'string' ? body.scheduledFor.slice(0, 30) : undefined,
      views: 0,
      commentsCount: 0,
      allowComments: body.allowComments !== false,
      blocks,
    };
    if (post.featured) {
      cmsStore.posts.forEach((p) => {
        p.featured = false;
      });
    }
    cmsStore.posts.unshift(post);
    saveStore(cmsStore);
    res.status(201).json({ post });
  });

  app.put('/api/cms/posts/:id', requireAuth, (req: Request, res: Response) => {
    const idx = cmsStore.posts.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'পোস্টটি পাওয়া যায়নি।' });
      return;
    }
    const existing = cmsStore.posts[idx];
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 220) : existing.title;
    if (!title) {
      res.status(400).json({ error: 'পোস্টের শিরোনাম লিখুন।' });
      return;
    }
    const blocks = body.blocks !== undefined ? sanitizeBlocks(body.blocks) : existing.blocks;
    const now = formatDateKey(new Date());
    const status =
      body.status === 'published' || body.status === 'scheduled' || body.status === 'draft'
        ? body.status
        : existing.status;

    const updated: CmsPost = {
      ...existing,
      title,
      slug: body.slug !== undefined ? sanitizeSlug(body.slug, existing.slug) : existing.slug,
      excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 500) : existing.excerpt,
      category:
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 80)
          : existing.category,
      labels: Array.isArray(body.labels)
        ? body.labels
            .map((x: unknown) => String(x || '').trim().slice(0, 50))
            .filter(Boolean)
            .slice(0, 10)
        : existing.labels,
      status,
      featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      popular: body.popular !== undefined ? Boolean(body.popular) : existing.popular,
      coverImage:
        typeof body.coverImage === 'string' && body.coverImage.trim()
          ? sanitizeUrlServer(body.coverImage)
          : existing.coverImage,
      coverAlt: typeof body.coverAlt === 'string' ? body.coverAlt.trim().slice(0, 240) : existing.coverAlt,
      authorName:
        typeof body.authorName === 'string' && body.authorName.trim()
          ? body.authorName.trim().slice(0, 100)
          : existing.authorName,
      authorRole:
        typeof body.authorRole === 'string' && body.authorRole.trim()
          ? body.authorRole.trim().slice(0, 100)
          : existing.authorRole,
      metaTitle: typeof body.metaTitle === 'string' ? body.metaTitle.trim().slice(0, 220) : existing.metaTitle,
      metaDescription:
        typeof body.metaDescription === 'string'
          ? body.metaDescription.trim().slice(0, 320)
          : existing.metaDescription,
      readTimeMinutes: estimateMinutesFromBlocks(blocks),
      publishedAt:
        typeof body.publishedAt === 'string' && DATE_REGEX.test(body.publishedAt)
          ? body.publishedAt
          : existing.publishedAt,
      updatedAt: now,
      scheduledFor:
        typeof body.scheduledFor === 'string' ? body.scheduledFor.slice(0, 30) : existing.scheduledFor,
      allowComments:
        body.allowComments !== undefined ? Boolean(body.allowComments) : existing.allowComments,
      blocks,
    };
    if (updated.featured) {
      cmsStore.posts.forEach((p, i) => {
        if (i !== idx) p.featured = false;
      });
    }
    cmsStore.posts[idx] = updated;
    saveStore(cmsStore);
    res.json({ post: updated });
  });

  app.delete('/api/cms/posts/:id', requireAuth, (req: Request, res: Response) => {
    const before = cmsStore.posts.length;
    cmsStore.posts = cmsStore.posts.filter((p) => p.id !== req.params.id);
    if (cmsStore.posts.length === before) {
      res.status(404).json({ error: 'পোস্টটি পাওয়া যায়নি।' });
      return;
    }
    saveStore(cmsStore);
    res.json({ ok: true });
  });

  // Pages CRUD
  app.get('/api/cms/pages', requireAuth, (_req: Request, res: Response) => {
    res.json({ pages: cmsStore.pages });
  });

  app.post('/api/cms/pages', requireAuth, (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
    if (!title) {
      res.status(400).json({ error: 'পেজের শিরোনাম লিখুন।' });
      return;
    }
    const id = `page-${crypto.randomBytes(5).toString('hex')}`;
    const page: CmsPage = {
      id,
      title,
      slug: sanitizeSlug(body.slug, id),
      status: body.status === 'published' ? 'published' : 'draft',
      showInMenu: Boolean(body.showInMenu),
      showInFooter: body.showInFooter !== false,
      metaDescription:
        typeof body.metaDescription === 'string' ? body.metaDescription.trim().slice(0, 320) : '',
      updatedAt: formatDateKey(new Date()),
      views: 0,
      blocks: sanitizeBlocks(body.blocks),
    };
    cmsStore.pages.unshift(page);
    saveStore(cmsStore);
    res.status(201).json({ page });
  });

  app.put('/api/cms/pages/:id', requireAuth, (req: Request, res: Response) => {
    const idx = cmsStore.pages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'পেজটি পাওয়া যায়নি।' });
      return;
    }
    const existing = cmsStore.pages[idx];
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : existing.title;
    if (!title) {
      res.status(400).json({ error: 'পেজের শিরোনাম লিখুন।' });
      return;
    }
    const updated: CmsPage = {
      ...existing,
      title,
      slug: body.slug !== undefined ? sanitizeSlug(body.slug, existing.slug) : existing.slug,
      status: body.status === 'published' || body.status === 'draft' ? body.status : existing.status,
      showInMenu: body.showInMenu !== undefined ? Boolean(body.showInMenu) : existing.showInMenu,
      showInFooter:
        body.showInFooter !== undefined ? Boolean(body.showInFooter) : existing.showInFooter,
      metaDescription:
        typeof body.metaDescription === 'string'
          ? body.metaDescription.trim().slice(0, 320)
          : existing.metaDescription,
      updatedAt: formatDateKey(new Date()),
      blocks: body.blocks !== undefined ? sanitizeBlocks(body.blocks) : existing.blocks,
    };
    cmsStore.pages[idx] = updated;
    saveStore(cmsStore);
    res.json({ page: updated });
  });

  app.delete('/api/cms/pages/:id', requireAuth, (req: Request, res: Response) => {
    const before = cmsStore.pages.length;
    cmsStore.pages = cmsStore.pages.filter((p) => p.id !== req.params.id);
    if (cmsStore.pages.length === before) {
      res.status(404).json({ error: 'পেজটি পাওয়া যায়নি।' });
      return;
    }
    saveStore(cmsStore);
    res.json({ ok: true });
  });

  // Visitor Analytics Endpoint (Daily / Yesterday / Week / Month / Custom)
  app.get('/api/cms/analytics', requireAuth, (req: Request, res: Response) => {
    const today = formatDateKey(new Date());
    const yesterday = addDays(today, -1);
    const rangeParam = String(req.query.range || 'week');
    const range: 'today' | 'yesterday' | 'week' | 'month' | 'custom' =
      rangeParam === 'today' ||
      rangeParam === 'yesterday' ||
      rangeParam === 'week' ||
      rangeParam === 'month' ||
      rangeParam === 'custom'
        ? rangeParam
        : 'week';

    let startDate = addDays(today, -6);
    let endDate = today;
    if (range === 'today') {
      startDate = today;
      endDate = today;
    } else if (range === 'yesterday') {
      startDate = yesterday;
      endDate = yesterday;
    } else if (range === 'month') {
      startDate = addDays(today, -29);
      endDate = today;
    } else if (range === 'custom') {
      const qs = String(req.query.start || '');
      const qe = String(req.query.end || '');
      if (DATE_REGEX.test(qs) && DATE_REGEX.test(qe) && qs <= qe) {
        startDate = qs;
        endDate = qe;
      }
    }

    const current = aggregateRange(startDate, endDate);
    const daysSpan = Math.max(1, current.series.length);
    const prevEnd = addDays(startDate, -1);
    const prevStart = addDays(prevEnd, -(daysSpan - 1));
    const prev = aggregateRange(prevStart, prevEnd);
    const growthPercent =
      prev.totalViews > 0
        ? Math.round(((current.totalViews - prev.totalViews) / prev.totalViews) * 1000) / 10
        : null;

    const weekAgg = aggregateRange(addDays(today, -6), today);
    const monthAgg = aggregateRange(addDays(today, -29), today);

    const topPosts = [...cmsStore.posts]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        views: p.views || 0,
        category: p.category,
      }));

    const topPages = [...cmsStore.pages]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 5)
      .map((p) => ({ id: p.id, title: p.title, slug: p.slug, views: p.views || 0 }));

    res.json({
      range,
      startDate,
      endDate,
      totalViews: current.totalViews,
      uniqueVisitors: current.uniqueVisitors,
      postViews: current.postViews,
      pageViews: current.pageViews,
      previousPeriodViews: prev.totalViews,
      growthPercent,
      todayViews: cmsStore.dailyAnalytics[today]?.views || 0,
      yesterdayViews: cmsStore.dailyAnalytics[yesterday]?.views || 0,
      weekViews: weekAgg.totalViews,
      monthViews: monthAgg.totalViews,
      avgViewsPerDay: Math.round(current.totalViews / daysSpan),
      isDemoSeeded: cmsStore.isDemoSeeded,
      series: current.series,
      devices: current.devices,
      sources: current.sources,
      topPosts,
      topPages,
    });
  });

  app.post('/api/cms/analytics/reset', requireAuth, (_req: Request, res: Response) => {
    cmsStore.dailyAnalytics = {};
    cmsStore.isDemoSeeded = false;
    cmsStore.posts.forEach((p) => {
      p.views = 0;
    });
    cmsStore.pages.forEach((p) => {
      p.views = 0;
    });
    saveStore(cmsStore);
    res.json({ ok: true });
  });

  singletonApp = app;
  return app;
}
