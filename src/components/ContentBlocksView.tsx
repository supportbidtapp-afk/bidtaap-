import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Info, Lightbulb, AlertTriangle } from 'lucide-react';
import type { ContentBlock } from '../types/cms';
import { sanitizeHref } from '../utils/contentBlocks';

interface ContentBlocksViewProps {
  blocks: ContentBlock[];
  paragraphAlign?: 'justify' | 'left' | 'start';
  fontSize?: number;
  lineHeight?: number;
  onAccent?: string;
}

export function ContentBlocksView({
  blocks,
  paragraphAlign = 'justify',
  fontSize = 17,
  lineHeight = 1.85,
  onAccent = '#0B0E14',
}: ContentBlocksViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, code: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5" style={{ fontSize: `${fontSize}px`, lineHeight }}>
      {blocks.map((block) => {
        switch (block.type) {
          case 'paragraph':
            return (
              <p
                key={block.id}
                style={{
                  color: 'var(--text-primary)',
                  textAlign: block.align || paragraphAlign,
                }}
              >
                {block.text}
              </p>
            );

          case 'heading':
            if (block.level === 3) {
              return (
                <h3
                  key={block.id}
                  id={block.id}
                  className="pt-3 text-xl font-bold"
                  style={{ color: 'var(--brand-yellow)' }}
                >
                  {block.text}
                </h3>
              );
            }
            return (
              <h2
                key={block.id}
                id={block.id}
                className="pt-4 text-2xl font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                {block.text}
              </h2>
            );

          case 'button': {
            const justify =
              block.align === 'center'
                ? 'justify-center'
                : block.align === 'right'
                ? 'justify-end'
                : 'justify-start';
            const href = sanitizeHref(block.url);
            const btnStyle =
              block.style === 'outline'
                ? {
                    border: '1.5px solid var(--brand-yellow)',
                    color: 'var(--brand-yellow)',
                    backgroundColor: 'transparent',
                  }
                : block.style === 'dark'
                ? {
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--bg-card)',
                  }
                : {
                    border: 'none',
                    color: onAccent,
                    backgroundColor: 'var(--brand-yellow)',
                  };

            return (
              <div key={block.id} className={`flex py-2 ${justify}`}>
                <a
                  href={href}
                  target={block.newTab ? '_blank' : undefined}
                  rel={block.newTab ? 'noopener noreferrer' : undefined}
                  style={btnStyle}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-bold transition-transform hover:-translate-y-0.5 hover:opacity-95"
                >
                  {block.style === 'download' && <Download className="h-4 w-4 shrink-0" />}
                  <span>{block.label}</span>
                  {block.newTab && block.style !== 'download' && (
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  )}
                </a>
              </div>
            );
          }

          case 'image':
            return (
              <figure key={block.id} className="my-4">
                <div
                  className="overflow-hidden rounded-xl border"
                  style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                >
                  <img
                    src={sanitizeHref(block.url)}
                    alt={block.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-auto w-full object-cover"
                  />
                </div>
                {block.caption && (
                  <figcaption
                    className="mt-2 text-center text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

          case 'list': {
            const Tag = block.ordered ? 'ol' : 'ul';
            return (
              <Tag
                key={block.id}
                className={`space-y-2 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {block.items
                  .filter((i) => i.trim())
                  .map((item, idx) => (
                    <li key={idx} style={{ textAlign: paragraphAlign }}>
                      {item}
                    </li>
                  ))}
              </Tag>
            );
          }

          case 'quote':
            return (
              <blockquote
                key={block.id}
                className="my-5 border-y py-4 italic"
                style={{
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                  textAlign: paragraphAlign,
                }}
              >
                <p>{block.text}</p>
                {block.author && (
                  <footer
                    className="mt-2 text-xs not-italic"
                    style={{ color: 'var(--brand-yellow)' }}
                  >
                    — {block.author}
                  </footer>
                )}
              </blockquote>
            );

          case 'callout': {
            const toneColor =
              block.tone === 'warning'
                ? '#F59E0B'
                : block.tone === 'tip'
                ? '#F5C451'
                : '#38BDF8';
            const ToneIcon =
              block.tone === 'warning'
                ? AlertTriangle
                : block.tone === 'tip'
                ? Lightbulb
                : Info;
            return (
              <div
                key={block.id}
                className="my-5 rounded-xl border p-4"
                style={{
                  borderColor: toneColor,
                  backgroundColor: 'var(--bg-card)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-bold" style={{ color: toneColor }}>
                  <ToneIcon className="h-4 w-4 shrink-0" />
                  <span>{block.title}</span>
                </div>
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--text-primary)', textAlign: paragraphAlign }}
                >
                  {block.text}
                </p>
              </div>
            );
          }

          case 'code':
            return (
              <div
                key={block.id}
                dir="ltr"
                className="relative overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]"
              >
                <div className="flex items-center justify-between border-b border-[#232B3A] px-3.5 py-2 font-mono text-[11px] text-[#9AA4B2]">
                  <span>{block.language || 'code'}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(block.id, block.code)}
                    className="inline-flex items-center gap-1 rounded border border-[#232B3A] px-2 py-0.5 text-[11px] text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    {copiedId === block.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#F5C451]" /> কপি
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> কপি
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#F4F6FA]">
                  <code>{block.code}</code>
                </pre>
              </div>
            );

          case 'divider':
            return (
              <hr
                key={block.id}
                className="my-6 border-0 border-t"
                style={{ borderColor: 'var(--border-color)' }}
              />
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
