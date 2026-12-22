import { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';

interface XmlInspectorProps {
  xmlContent: string;
  loading: boolean;
  error: string | null;
  onDownload: () => void;
}

const JUMP_MARKERS: { label: string; needle: string }[] = [
  { label: 'Google ও AI Head', needle: 'Dynamic Google Search Title' },
  { label: 'AI Knowledge Graph', needle: 'AI Knowledge Graph' },
  { label: 'App স্কিমা', needle: 'SoftwareApplication Schema' },
  { label: 'FAQ স্কিমা', needle: 'FAQPage Schema' },
  { label: 'কালার ও CSS', needle: '<b:skin>' },
  { label: 'Translate', needle: 'google_translate_element' },
  { label: 'ব্লগ ও পোস্ট', needle: 'MAIN CONTENT' },
  { label: 'ফুটার', needle: '<!-- FOOTER -->' },
  { label: 'জাভাস্ক্রিপ্ট', needle: 'GOOGLE TRANSLATE BRIDGE' },
];

export function XmlInspector({ xmlContent, loading, error, onDownload }: XmlInspectorProps) {
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const viewerRef = useRef<HTMLPreElement>(null);

  const lines = useMemo(() => xmlContent.split('\n'), [xmlContent]);

  const matchLines = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: number[] = [];
    lines.forEach((line, idx) => {
      if (line.toLowerCase().includes(q)) hits.push(idx);
    });
    return hits;
  }, [lines, query]);

  const stats = useMemo(() => {
    const bytes = new Blob([xmlContent]).size;
    const sections = (xmlContent.match(/<b:section\b/g) || []).length;
    const widgets = (xmlContent.match(/<b:widget\b/g) || []).length;
    const schemas = (xmlContent.match(/application\/ld\+json/g) || []).length;
    return {
      lines: lines.length,
      kb: (bytes / 1024).toFixed(1),
      sections,
      widgets,
      schemas,
    };
  }, [xmlContent, lines.length]);

  const scrollToLine = (lineIndex: number) => {
    const pre = viewerRef.current;
    if (!pre || lineIndex < 0) return;
    const target = pre.querySelector(`[data-line="${lineIndex}"]`) as HTMLElement | null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleJump = (needle: string) => {
    const idx = lines.findIndex((l) => l.includes(needle));
    if (idx !== -1) scrollToLine(idx);
  };

  const handleCopy = () => {
    if (!xmlContent) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(xmlContent).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      });
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B0E14] text-[#F4F6FA]">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#F4F6FA] sm:text-3xl">
              কাস্টমাইজড ব্লগার XML কোড
            </h1>
            <p className="mt-1.5 text-sm text-[#9AA4B2]">
              অ্যাডমিন প্যানেলের বর্তমান কালার, বাংলা ফন্ট, অনুবাদ, অ্যাপ ডাউনলোড এবং AI SEO স্কিমা দিয়ে তৈরি লাইভ Blogger XML v3 সোর্স।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!xmlContent}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-[#232B3A] bg-[#121722] px-4 text-sm font-semibold text-[#F4F6FA] hover:border-[#F5C451] disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#F5C451]" />
                  কপি হয়েছে
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  সম্পূর্ণ XML কপি
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onDownload}
              disabled={!xmlContent}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-[#F5C451] px-4 text-sm font-bold text-[#0B0E14] hover:brightness-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              .xml ডাউনলোড
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            { label: 'মোট লাইন', value: stats.lines.toLocaleString() },
            { label: 'ফাইল সাইজ', value: `${stats.kb} KB` },
            { label: 'লেআউট সেকশন', value: String(stats.sections) },
            { label: 'ব্লগার উইজেট', value: String(stats.widgets) },
            { label: 'JSON-LD স্কিমা', value: String(stats.schemas) },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#232B3A] bg-[#121722] px-4 py-3.5"
            >
              <p className="text-xs text-[#9AA4B2]">{item.label}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#F5C451]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#232B3A] bg-[#121722] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9AA4B2]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchLines.length > 0) scrollToLine(matchLines[0]);
                }}
                placeholder="XML খুঁজুন (যেমন: FAQPage, SoftwareApplication, googleTranslate, SutonnyMJ)..."
                className="h-10 w-full rounded-lg border border-[#232B3A] bg-[#0B0E14] pr-4 pl-9 text-sm text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
              />
            </div>
            {query.trim() && (
              <div className="flex items-center gap-2 text-xs text-[#9AA4B2]">
                <span className="font-mono tabular-nums">{matchLines.length} ম্যাচ</span>
                {matchLines.length > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToLine(matchLines[0])}
                    className="rounded-md border border-[#232B3A] px-2.5 py-1 text-[#F5C451]"
                  >
                    প্রথমে যান
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {JUMP_MARKERS.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => handleJump(m.needle)}
                className="whitespace-nowrap rounded-md border border-[#232B3A] bg-[#0B0E14] px-2.5 py-1 text-xs text-[#9AA4B2] hover:border-[#F5C451] hover:text-[#F5C451]"
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
          <div className="flex items-center justify-between border-b border-[#232B3A] bg-[#121722] px-4 py-2.5 text-xs text-[#9AA4B2]">
            <span className="font-mono">bidtaap-blogger-theme.xml</span>
            <span className="font-mono">UTF-8 · Blogger XML v3 · Live Compiled</span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#9AA4B2]">XML লোড হচ্ছে...</div>
          ) : error ? (
            <div className="p-10 text-center text-sm text-rose-400">{error}</div>
          ) : (
            <pre
              ref={viewerRef}
              className="code-scroll max-h-[620px] overflow-auto py-3 font-mono text-[12.5px] leading-6 text-[#F4F6FA]"
            >
              {lines.map((line, idx) => {
                const isMatch =
                  query.trim().length > 0 &&
                  line.toLowerCase().includes(query.trim().toLowerCase());
                return (
                  <div
                    key={idx}
                    data-line={idx}
                    className={`flex px-4 ${isMatch ? 'bg-[#F5C451]/20 text-white' : 'hover:bg-white/[0.03]'}`}
                  >
                    <span className="mr-5 w-10 shrink-0 select-none text-right tabular-nums text-[#4B5563]">
                      {idx + 1}
                    </span>
                    <span className="whitespace-pre">{line || ' '}</span>
                  </div>
                );
              })}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
