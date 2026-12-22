import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { type ThemeConfig } from '../types/themeConfig';
import { generateLlmsTxt, generateRobotsTxt } from '../utils/generateBloggerXml';

interface SetupGuideProps {
  config: ThemeConfig;
  onDownload: () => void;
}

const DNS_RECORDS = [
  { type: 'CNAME', host: 'www', target: 'ghs.google.com' },
  { type: 'CNAME', host: '(Blogger প্রদত্ত টোকেন)', target: '(gv-*.dv.googlehosted.com)' },
  { type: 'A', host: '@', target: '216.239.32.21' },
  { type: 'A', host: '@', target: '216.239.34.21' },
  { type: 'A', host: '@', target: '216.239.36.21' },
  { type: 'A', host: '@', target: '216.239.38.21' },
];

function downloadTxt(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function SetupGuide({ config, onDownload }: SetupGuideProps) {
  const [copied, setCopied] = useState<'robots' | 'llms' | null>(null);

  const robotsTxt = useMemo(() => generateRobotsTxt(config), [config]);
  const llmsTxt = useMemo(() => generateLlmsTxt(config), [config]);

  const handleCopy = (kind: 'robots' | 'llms', text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(kind);
        setTimeout(() => setCopied(null), 2000);
      });
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B0E14] text-[#F4F6FA]">
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3A] pb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#F4F6FA] sm:text-3xl">
              ইনস্টলেশন, ডোমেইন ও AI SEO সেটআপ গাইড
            </h1>
            <p className="mt-1.5 text-sm text-[#9AA4B2]">
              অ্যাডমিন প্যানেলে কাস্টমাইজ শেষে XML থিমটি Blogger-এ আপলোড ও Google / ChatGPT / Gemini / Grok সার্চের জন্য প্রস্তুত করার ধাপসমূহ।
            </p>
          </div>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-[#F5C451] px-4 text-sm font-bold text-[#0B0E14] hover:brightness-95"
          >
            <Download className="h-4 w-4" />
            XML ডাউনলোড
          </button>
        </div>

        <div className="mt-8 space-y-10 text-sm leading-relaxed text-[#9AA4B2]">
          <section>
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০১. Blogger-এ XML থিম আপলোড করুন
            </h2>
            <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-justify">
              <li>
                প্রথমে <strong className="text-[#F4F6FA]">অ্যাডমিন প্যানেল</strong> থেকে কালার, বাংলা ফন্ট, অ্যাপ ডাউনলোড লিংক, Google/AI SEO তথ্য এবং FAQ আপডেট করুন।
              </li>
              <li>
                উপরের <strong className="text-[#F4F6FA]">XML ডাউনলোড</strong> বাটনে ক্লিক করে{' '}
                <code className="font-mono text-xs text-[#F4F6FA]">bidtaap-blogger-theme.xml</code>{' '}
                সংরক্ষণ করুন।
              </li>
              <li>
                Blogger ড্যাশবোর্ডে গিয়ে <strong className="text-[#F4F6FA]">Theme → Backup</strong>{' '}
                দিয়ে পুরোনো থিমটি ব্যাকআপ রাখুন।
              </li>
              <li>
                এরপর <strong className="text-[#F4F6FA]">Restore → Upload</strong> থেকে নতুন XML ফাইলটি আপলোড করুন।
              </li>
            </ol>
          </section>

          <section className="border-t border-[#232B3A] pt-8">
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০২. bidtaap.com কাস্টম ডোমেইন যুক্ত করুন
            </h2>
            <p className="mt-2 text-justify">
              <strong className="text-[#F4F6FA]">Settings → Publishing → Custom domain</strong>{' '}
              অপশনে <code className="font-mono text-xs text-[#F4F6FA]">www.bidtaap.com</code> লিখে আপনার ডোমেইন DNS প্যানেলে নিচের রেকর্ডগুলো বসান:
            </p>
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#232B3A] bg-[#121722]">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead className="border-b border-[#232B3A] bg-[#0B0E14] font-semibold text-[#F4F6FA]">
                  <tr>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Name / Host</th>
                    <th className="px-4 py-2.5">Value / Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232B3A] font-mono">
                  {DNS_RECORDS.map((r, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2.5 font-semibold text-[#F5C451]">{r.type}</td>
                      <td className="px-4 py-2.5 text-[#F4F6FA]">{r.host}</td>
                      <td className="px-4 py-2.5 text-[#9AA4B2]">{r.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="border-t border-[#232B3A] pt-8">
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০৩. Custom robots.txt (Google ও AI সার্চ বট অনুমোদন)
            </h2>
            <p className="mt-2 text-justify">
              Blogger-এর <strong className="text-[#F4F6FA]">Settings → Crawlers and indexing → Enable custom robots.txt</strong> চালু করে নিচের ডাইনামিক কনটেন্ট পেস্ট করুন। এতে অ্যাডমিন প্যানেলের AI Bot সেটিং অনুযায়ী{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">OAI-SearchBot</code>,{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">GPTBot</code>,{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">Google-Extended</code>,{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">PerplexityBot</code> ও{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">ClaudeBot</code> নির্দেশনা যুক্ত থাকে।
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
              <div className="flex items-center justify-between border-b border-[#232B3A] bg-[#121722] px-4 py-2 text-xs">
                <span className="font-mono text-[#F5C451]">robots.txt</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('robots', robotsTxt)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#232B3A] px-2.5 py-1 text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    {copied === 'robots' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#F5C451]" /> কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> কপি
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTxt('robots.txt', robotsTxt)}
                    className="inline-flex items-center gap-1 rounded bg-[#F5C451] px-2.5 py-1 font-bold text-[#0B0E14]"
                  >
                    <Download className="h-3 w-3" /> ডাউনলোড
                  </button>
                </div>
              </div>
              <pre className="p-4 font-mono text-xs leading-6 text-[#F4F6FA]">{robotsTxt}</pre>
            </div>
          </section>

          <section className="border-t border-[#232B3A] pt-8">
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০৪. ChatGPT, Gemini ও Grok-এর জন্য llms.txt ফাইল
            </h2>
            <p className="mt-2 text-justify">
              আপনার অ্যাডমিন প্যানেলের তথ্য দিয়ে স্বয়ংক্রিয়ভাবে তৈরি <code className="font-mono text-xs text-[#F4F6FA]">llms.txt</code> ফাইলটি নিচ থেকে ডাউনলোড করে আপনার ডোমেইনের রুট (যেমন Cloudflare Worker / static page / subdomain) অথবা GitHub-এ রেখে Blogger-এর About পেজে লিংক করতে পারেন। থিমের ভেতরেই একই তথ্য{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">Organization</code>,{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">SoftwareApplication</code> ও{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">FAQPage</code> JSON-LD হিসেবে সরাসরি যুক্ত আছে।
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#232B3A] bg-[#070A0F]">
              <div className="flex items-center justify-between border-b border-[#232B3A] bg-[#121722] px-4 py-2 text-xs">
                <span className="font-mono text-[#F5C451]">llms.txt</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('llms', llmsTxt)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#232B3A] px-2.5 py-1 text-[#F4F6FA] hover:border-[#F5C451]"
                  >
                    {copied === 'llms' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#F5C451]" /> কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> কপি
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTxt('llms.txt', llmsTxt)}
                    className="inline-flex items-center gap-1 rounded bg-[#F5C451] px-2.5 py-1 font-bold text-[#0B0E14]"
                  >
                    <Download className="h-3 w-3" /> ডাউনলোড
                  </button>
                </div>
              </div>
              <pre className="code-scroll max-h-[320px] overflow-auto p-4 font-mono text-xs leading-6 text-[#F4F6FA]">
                {llmsTxt}
              </pre>
            </div>
          </section>

          <section className="border-t border-[#232B3A] pt-8">
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০৫. বাংলা ফন্ট (Hind Siliguri ও SutonnyMJ) নোট
            </h2>
            <p className="mt-2 text-justify">
              সব মোবাইল ও ব্রাউজারে স্পষ্ট বাংলা দেখানোর জন্য ডিফল্টভাবে{' '}
              <strong className="text-[#F4F6FA]">Hind Siliguri</strong> ব্যবহার করা হয়েছে। আপনি চাইলে অ্যাডমিন প্যানেলের <em>ফন্ট ও ভাষা</em> ট্যাব থেকে{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">SutonnyMJ</code> নির্বাচন করতে পারেন এবং আপনার নিজস্ব হোস্টিংয়ে আসল{' '}
              <code className="font-mono text-xs text-[#F4F6FA]">SutonnyMJ.woff2</code> ফন্ট ফাইল আপলোড করে তার লিংক বসিয়ে দিতে পারেন।
            </p>
          </section>

          <section className="border-t border-[#232B3A] pt-8">
            <h2 className="text-xl font-bold text-[#F5C451]">
              ০৬. Vercel-এ ডিপ্লয় করার নির্দেশিকা
            </h2>
            <p className="mt-2 text-justify">
              এই প্রজেক্টটি Vercel-এর জন্য প্রস্তুত করা আছে (<code className="font-mono text-xs text-[#F4F6FA]">vercel.json</code> ও serverless API হ্যান্ডলার <code className="font-mono text-xs text-[#F4F6FA]">api/index.ts</code>)। ডিপ্লয় করতে:
            </p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-justify">
              <li>
                GitHub রেপোজিটরি Vercel-এ Import করুন — Build Command (<code className="font-mono text-xs text-[#F4F6FA]">npm run build</code>) ও Output Directory (<code className="font-mono text-xs text-[#F4F6FA]">dist</code>) স্বয়ংক্রিয়ভাবে সেট হবে।
              </li>
              <li>
                Vercel Project Settings → <strong className="text-[#F4F6FA]">Environment Variables</strong>-এ নিচের ৩টি ভ্যারিয়েবল যোগ করুন যাতে প্রতিটি cold start-এ অ্যাডমিন লগইন স্থায়ী থাকে:
                <div className="mt-2 rounded-lg border border-[#232B3A] bg-[#070A0F] p-3 font-mono text-xs text-[#F4F6FA]">
                  <div>ADMIN_EMAIL=your-admin@gmail.com</div>
                  <div>ADMIN_PASSWORD=your-strong-password</div>
                  <div>SESSION_SECRET=minimum-32-character-random-secret</div>
                </div>
              </li>
              <li>
                মনে রাখুন: Vercel-এর সার্ভারলেস <code className="font-mono text-xs text-[#F4F6FA]">/tmp</code> ফাইলস্টোরেজ অস্থায়ী। স্থায়ীভাবে পোস্ট, পেজ ও ভিজিটর ডাটা সংরক্ষণের জন্য চাইলে ভবিষ্যতে Postgres/Supabase বা Firebase Firestore যুক্ত করতে পারেন।
              </li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
