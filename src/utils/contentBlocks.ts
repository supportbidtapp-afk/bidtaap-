import type { ContentBlock, ButtonStyle } from '../types/cms';

export function sanitizeHref(raw: string): string {
  const s = String(raw || '').trim();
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

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugifyTitle(title: string): string {
  const cleaned = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `post-${Date.now().toString(36)}`;
}

export function createBlock(type: ContentBlock['type']): ContentBlock {
  const id = `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'heading':
      return { id, type: 'heading', level: 2, text: 'নতুন শিরোনাম' };
    case 'button':
      return {
        id,
        type: 'button',
        label: 'অ্যাপ ডাউনলোড করুন',
        url: 'https://bidtaap.com',
        style: 'primary',
        align: 'left',
        newTab: true,
      };
    case 'image':
      return {
        id,
        type: 'image',
        url: '/src/assets/images/hero_featured_tech_1797958596597.jpg',
        alt: 'আর্টিকেলের ছবি',
        caption: '',
      };
    case 'list':
      return {
        id,
        type: 'list',
        ordered: false,
        items: ['প্রথম পয়েন্ট লিখুন', 'দ্বিতীয় পয়েন্ট লিখুন'],
      };
    case 'quote':
      return {
        id,
        type: 'quote',
        text: 'গুরুত্বপূর্ণ উদ্ধৃতি বা মূল বার্তা এখানে লিখুন।',
        author: '',
      };
    case 'callout':
      return {
        id,
        type: 'callout',
        tone: 'tip',
        title: 'গুরুত্বপূর্ণ টিপস',
        text: 'পাঠকদের জন্য বিশেষ পরামর্শ বা আপডেট নোট এখানে যুক্ত করুন।',
      };
    case 'code':
      return {
        id,
        type: 'code',
        language: 'css',
        code: '/* এখানে কোড লিখুন */',
      };
    case 'divider':
      return { id, type: 'divider' };
    case 'paragraph':
    default:
      return {
        id,
        type: 'paragraph',
        text: 'এখানে আপনার আর্টিকেলের অনুচ্ছেদ লিখুন...',
        align: 'justify',
      };
  }
}

export function estimateReadingMinutes(blocks: ContentBlock[]): number {
  let words = 0;
  for (const b of blocks) {
    if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'quote') {
      words += b.text.trim().split(/\s+/).filter(Boolean).length;
    } else if (b.type === 'callout') {
      words += `${b.title} ${b.text}`.trim().split(/\s+/).filter(Boolean).length;
    } else if (b.type === 'list') {
      for (const item of b.items) {
        words += item.trim().split(/\s+/).filter(Boolean).length;
      }
    }
  }
  return Math.max(1, Math.ceil(words / 180));
}

function inlineButtonStyle(style: ButtonStyle): string {
  switch (style) {
    case 'outline':
      return 'display:inline-flex;align-items:center;gap:8px;padding:11px 22px;border-radius:9px;border:1.5px solid #F5C451;color:#F5C451;background:transparent;font-weight:700;text-decoration:none;font-size:15px;';
    case 'dark':
      return 'display:inline-flex;align-items:center;gap:8px;padding:11px 22px;border-radius:9px;border:1px solid #232B3A;color:#F4F6FA;background:#121722;font-weight:700;text-decoration:none;font-size:15px;';
    case 'download':
    case 'primary':
    default:
      return 'display:inline-flex;align-items:center;gap:8px;padding:12px 24px;border-radius:9px;border:none;color:#0B0E14;background:#F5C451;font-weight:700;text-decoration:none;font-size:15px;';
  }
}

export function blocksToBloggerHtml(blocks: ContentBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'paragraph': {
        const align = b.align || 'justify';
        parts.push(`<p style="text-align:${align};">${escapeHtml(b.text)}</p>`);
        break;
      }
      case 'heading': {
        const tag = b.level === 3 ? 'h3' : 'h2';
        parts.push(`<${tag}>${escapeHtml(b.text)}</${tag}>`);
        break;
      }
      case 'button': {
        const href = escapeHtml(sanitizeHref(b.url));
        const target = b.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
        const align = b.align || 'left';
        const icon = b.style === 'download' ? '&#8595; ' : '';
        parts.push(
          `<div class="bt-cta-wrap" style="text-align:${align};margin:20px 0;"><a class="bt-cta-btn bt-cta-${b.style}" href="${href}"${target} style="${inlineButtonStyle(b.style)}">${icon}${escapeHtml(b.label)}</a></div>`
        );
        break;
      }
      case 'image': {
        const src = escapeHtml(sanitizeHref(b.url));
        const alt = escapeHtml(b.alt || '');
        const cap = b.caption
          ? `<figcaption style="font-size:13px;color:#9AA4B2;text-align:center;margin-top:8px;">${escapeHtml(b.caption)}</figcaption>`
          : '';
        parts.push(`<figure style="margin:22px 0;"><img src="${src}" alt="${alt}" loading="lazy" style="max-width:100%;height:auto;border-radius:12px;" />${cap}</figure>`);
        break;
      }
      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        const items = b.items
          .filter((i) => i.trim().length > 0)
          .map((i) => `  <li>${escapeHtml(i)}</li>`)
          .join('\n');
        parts.push(`<${tag}>\n${items}\n</${tag}>`);
        break;
      }
      case 'quote': {
        const cite = b.author ? `<footer style="margin-top:8px;font-style:normal;font-size:13px;opacity:0.8;">— ${escapeHtml(b.author)}</footer>` : '';
        parts.push(`<blockquote>${escapeHtml(b.text)}${cite}</blockquote>`);
        break;
      }
      case 'callout': {
        const bg =
          b.tone === 'warning'
            ? 'rgba(245,158,11,0.1)'
            : b.tone === 'tip'
            ? 'rgba(245,196,81,0.1)'
            : 'rgba(56,189,248,0.1)';
        const border =
          b.tone === 'warning' ? '#F59E0B' : b.tone === 'tip' ? '#F5C451' : '#38BDF8';
        parts.push(
          `<div class="bt-callout" style="margin:20px 0;padding:16px 20px;border-radius:12px;border:1px solid ${border};background:${bg};"><strong style="display:block;margin-bottom:6px;">${escapeHtml(b.title)}</strong><p style="margin:0;text-align:justify;">${escapeHtml(b.text)}</p></div>`
        );
        break;
      }
      case 'code': {
        parts.push(`<pre><code class="language-${escapeHtml(b.language || 'text')}">${escapeHtml(b.code)}</code></pre>`);
        break;
      }
      case 'divider': {
        parts.push('<hr style="border:none;border-top:1px solid #232B3A;margin:28px 0;" />');
        break;
      }
    }
  }
  return parts.join('\n\n');
}
