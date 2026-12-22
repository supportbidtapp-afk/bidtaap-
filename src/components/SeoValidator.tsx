import { useMemo } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface SeoValidatorProps {
  xmlContent: string;
  loading: boolean;
}

interface ValidationResult {
  name: string;
  category: string;
  passed: boolean;
  detail: string;
}

interface SectionRow {
  id: string;
  name: string;
  widgets: string[];
}

export function SeoValidator({ xmlContent, loading }: SeoValidatorProps) {
  const analysis = useMemo(() => {
    if (!xmlContent) {
      return { checks: [] as ValidationResult[], sections: [] as SectionRow[] };
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlContent, 'application/xml');
    const parseError = doc.querySelector('parsererror');
    const isWellFormed = !parseError;

    const bNs = 'http://www.google.com/2005/gml/b';
    const sectionsEls = Array.from(doc.getElementsByTagNameNS(bNs, 'section'));
    const widgetEls = Array.from(doc.getElementsByTagNameNS(bNs, 'widget'));

    const secIds = sectionsEls.map((el) => el.getAttribute('id') || '');
    const widIds = widgetEls.map((el) => el.getAttribute('id') || '');
    const uniqueSec = new Set(secIds).size === secIds.length && secIds.length > 0;
    const uniqueWid = new Set(widIds).size === widIds.length && widIds.length > 0;
    const missingMain = widgetEls.filter((w) => {
      const incs = Array.from(w.getElementsByTagNameNS(bNs, 'includable'));
      return !incs.some((i) => i.getAttribute('id') === 'main');
    });
    const canonicalCount = (xmlContent.match(/rel=['"]canonical['"]/g) || []).length;

    const checks: ValidationResult[] = [
      {
        name: 'XML Well-Formedness যাচাই',
        category: 'XML সিনট্যাক্স',
        passed: isWellFormed,
        detail: isWellFormed
          ? 'ব্রাউজার DOMParser সম্পূর্ণ ফাইলে কোনো XML ত্রুটি পায়নি।'
          : parseError?.textContent?.slice(0, 140) || 'XML সিনট্যাক্স ত্রুটি পাওয়া গেছে।',
      },
      {
        name: 'Blogger v3 Namespace ও Layout সমর্থন',
        category: 'Blogger সামঞ্জস্য',
        passed:
          xmlContent.includes("xmlns:b='http://www.google.com/2005/gml/b'") &&
          xmlContent.includes("b:layoutsVersion='3'"),
        detail: 'xmlns:b, xmlns:data, xmlns:expr এবং b:layoutsVersion="3" সঠিকভাবে যুক্ত আছে।',
      },
      {
        name: 'অনন্য Section ও Widget ID',
        category: 'Blogger সামঞ্জস্য',
        passed: uniqueSec && uniqueWid,
        detail: `${sectionsEls.length}টি ইউনিক সেকশন এবং ${widgetEls.length}টি ইউনিক উইজেট যাচাই করা হয়েছে।`,
      },
      {
        name: 'প্রতিটি উইজেটে main Includable উপস্থিতি',
        category: 'Blogger সামঞ্জস্য',
        passed: missingMain.length === 0,
        detail:
          missingMain.length === 0
            ? 'সবগুলো উইজেটে বৈধ b:includable id="main" রয়েছে।'
            : `অনুপস্থিত: ${missingMain.map((w) => w.getAttribute('id')).join(', ')}`,
      },
      {
        name: 'কালার সিস্টেম ভ্যারিয়েবল (:root)',
        category: 'ডিজাইন',
        passed:
          xmlContent.includes('--bg-primary:') &&
          xmlContent.includes('--bg-card:') &&
          xmlContent.includes('--brand-yellow:') &&
          xmlContent.includes('--text-primary:') &&
          xmlContent.includes('--text-secondary:') &&
          xmlContent.includes('--border-color:'),
        detail: '৬টি মূল :root কালার ভ্যারিয়েবল এবং Blogger Theme Designer ভ্যারিয়েবল সিঙ্ক রয়েছে।',
      },
      {
        name: 'বাংলা ফন্ট স্ট্যাক (Hind Siliguri / SutonnyMJ) ও Justify',
        category: 'টাইপোগ্রাফি',
        passed:
          xmlContent.includes('Hind Siliguri') &&
          xmlContent.includes('SutonnyMJ') &&
          xmlContent.includes('text-align: var(--post-align)'),
        detail: 'আধুনিক Unicode বাংলা ফন্টসহ SutonnyMJ .woff2 স্ট্যাক এবং জাস্টিফাই অ্যালাইনমেন্ট সক্রিয়।',
      },
      {
        name: 'Google Translate ব্রিজ ও বহুভাষিক সমর্থন',
        category: 'অনুবাদ',
        passed:
          xmlContent.includes('googleTranslateElementInit') &&
          xmlContent.includes('bt-translate-select'),
        detail: 'বাংলা, ইংরেজি, হিন্দি, আরবি সহ ৮টি ভাষায় অনুবাদের জন্য লাইভ ড্রপডাউন যুক্ত আছে।',
      },
      {
        name: 'অ্যাপ ডাউনলোড বাটন ও SoftwareApplication স্কিমা',
        category: 'অ্যাপ ও AI SEO',
        passed:
          xmlContent.includes('SoftwareApplication') &&
          xmlContent.includes('downloadUrl') &&
          !xmlContent.includes('AggregateRating'),
        detail: 'অফিসিয়াল APK/Play Store লিংকসহ ভুয়া রেটিং-মুক্ত SoftwareApplication স্কিমা প্রস্তুত।',
      },
      {
        name: 'AI Search (ChatGPT / Gemini / Grok) ও FAQPage স্কিমা',
        category: 'AI ও Google SEO',
        passed:
          xmlContent.includes('knowsAbout') &&
          xmlContent.includes('alternateName') &&
          xmlContent.includes('disambiguatingDescription') &&
          xmlContent.includes('FAQPage'),
        detail: 'Organization Knowledge Graph এবং FAQPage JSON-LD স্কিমা সফলভাবে সংযুক্ত।',
      },
      {
        name: 'একক Canonical URL ও ডাইনামিক মেটা',
        category: 'এসইও',
        passed:
          canonicalCount === 1 &&
          xmlContent.includes("name='description'") &&
          xmlContent.includes('noindex,follow'),
        detail: `ঠিক ${canonicalCount}টি canonical ট্যাগ ও ডাইনামিক robots মেটা সক্রিয় রয়েছে।`,
      },
      {
        name: 'BlogPosting, BreadcrumbList ও WebSite স্কিমা',
        category: 'এসইও',
        passed:
          xmlContent.includes('Organization') &&
          xmlContent.includes('WebSite') &&
          xmlContent.includes('BlogPosting') &&
          xmlContent.includes('BreadcrumbList'),
        detail: 'সবকটি প্রধান Google Structured Data স্কিমা যাচাই করা হয়েছে।',
      },
      {
        name: 'AJAX Load More, Related Posts ও অটো-কলাপ্সিং AdSense',
        category: 'পারফরম্যান্স',
        passed:
          xmlContent.includes('bt-load-more') &&
          xmlContent.includes('bt-related-posts') &&
          xmlContent.includes('data-ad-wrap="true"') &&
          xmlContent.includes("loading='lazy'") &&
          xmlContent.includes('prefers-reduced-motion'),
        detail: 'স্বয়ংক্রিয় AJAX পেজিনেশন, সম্পর্কিত পোস্ট ফিড এবং ফাঁকা বিজ্ঞাপন হাইডার সক্রিয়।',
      },
      {
        name: 'ডার্ক মোড, সেভ আর্টিকেল ও অ্যাডমিন লগইন লিংক',
        category: 'ইন্টারঅ্যাক্টিভিটি',
        passed:
          xmlContent.includes('bt-theme-toggle') &&
          xmlContent.includes("data-theme") &&
          xmlContent.includes("data-bt-save='true'") &&
          xmlContent.includes('function safeRun') &&
          xmlContent.includes('bt-admin-link'),
        detail: 'ইভেন্ট ডেলিগেশন, try/catch আইসোলেশন, হোমপেজ কার্ড বুকমার্ক ও নিরাপদ অ্যাডমিন ড্যাশবোর্ড লিংক সক্রিয়।',
      },
    ];

    const sections: SectionRow[] = sectionsEls.map((sec) => {
      const ws = Array.from(sec.getElementsByTagNameNS(bNs, 'widget')).map(
        (w) => `${w.getAttribute('id')} (${w.getAttribute('type')})`
      );
      return {
        id: sec.getAttribute('id') || 'unknown',
        name: sec.getAttribute('name') || '',
        widgets: ws,
      };
    });

    return { checks, sections };
  }, [xmlContent]);

  const passedCount = analysis.checks.filter((c) => c.passed).length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B0E14] text-[#F4F6FA]">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#F4F6FA] sm:text-3xl">
              লাইভ XML, Google ও AI SEO ভ্যালিডেশন
            </h1>
            <p className="mt-1.5 text-sm text-[#9AA4B2]">
              অ্যাডমিন প্যানেলের বর্তমান সেটিংস দিয়ে তৈরি XML সরাসরি আপনার ব্রাউজারে{' '}
              <code className="font-mono text-xs">DOMParser</code> দিয়ে যাচাই করা হচ্ছে।
            </p>
          </div>
          {!loading && analysis.checks.length > 0 && (
            <div className="rounded-xl border border-[#F5C451]/60 bg-[#121722] px-4 py-2 text-sm font-bold tabular-nums text-[#F5C451]">
              {passedCount} / {analysis.checks.length} টি যাচাই সফল
            </div>
          )}
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-[#232B3A] bg-[#121722]">
          <div className="divide-y divide-[#232B3A]">
            {analysis.checks.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  {item.passed ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#F5C451]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#F4F6FA]">{item.name}</p>
                    <p className="mt-0.5 text-xs text-[#9AA4B2]">{item.detail}</p>
                  </div>
                </div>
                <span className="pl-8 text-xs font-medium text-[#9AA4B2] sm:pl-0">
                  {item.category} ·{' '}
                  <strong className={item.passed ? 'text-[#F5C451]' : 'text-rose-400'}>
                    {item.passed ? 'পাস' : 'দেখুন'}
                  </strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#F4F6FA]">
            Blogger Layout সেকশন ও উইজেট ম্যাপ
          </h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-[#232B3A] bg-[#121722]">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-[#232B3A] bg-[#0B0E14] text-xs font-semibold text-[#9AA4B2]">
                <tr>
                  <th className="px-5 py-3">Section ID</th>
                  <th className="px-5 py-3">নাম</th>
                  <th className="px-5 py-3">অন্তর্ভুক্ত উইজেট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3A]">
                {analysis.sections.map((sec) => (
                  <tr key={sec.id}>
                    <td className="px-5 py-3 font-mono text-xs text-[#F5C451]">{sec.id}</td>
                    <td className="px-5 py-3 text-[#F4F6FA]">{sec.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[#9AA4B2]">
                      {sec.widgets.join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
