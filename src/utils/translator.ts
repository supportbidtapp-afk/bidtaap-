export const RTL_LANGS = new Set(['ar', 'ur']);

export function isRtlLang(lang: string): boolean {
  return RTL_LANGS.has(lang);
}

const CACHE_PREFIX = 'bidtaap-tx-cache-v1::';
const SEP = '\n⟦BT⟧\n';

const memoryCache = new Map<string, Record<string, string>>();

function loadLangCache(lang: string): Record<string, string> {
  const existing = memoryCache.get(lang);
  if (existing) return existing;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + lang);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    memoryCache.set(lang, parsed);
    return parsed;
  } catch {
    const empty: Record<string, string> = {};
    memoryCache.set(lang, empty);
    return empty;
  }
}

function saveLangCache(lang: string, cache: Record<string, string>) {
  memoryCache.set(lang, cache);
  try {
    localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedTranslations(lang: string): Record<string, string> {
  return { ...loadLangCache(lang) };
}

async function fetchGoogleTranslate(
  text: string,
  targetLang: string,
  sourceLang = 'bn'
): Promise<string> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(sourceLang)}` +
    `&tl=${encodeURIComponent(targetLang)}` +
    `&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return text;
  const parts = data[0] as Array<unknown>;
  return parts
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('');
}

function chunkTexts(items: string[], maxChars = 1600): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const item of items) {
    const added = item.length + SEP.length;
    if (current.length > 0 && currentLen + added > maxChars) {
      chunks.push(current);
      current = [item];
      currentLen = item.length;
    } else {
      current.push(item);
      currentLen += added;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * Translates an array of Bangla strings into any target language using
 * batched Google Translate web endpoint calls with localStorage caching.
 */
export async function translateBatch(
  texts: string[],
  targetLang: string,
  sourceLang = 'bn'
): Promise<Record<string, string>> {
  const unique = Array.from(
    new Set(texts.map((t) => (t ?? '').trim()).filter((t) => t.length > 0))
  );

  if (targetLang === sourceLang || unique.length === 0) {
    return {};
  }

  const cache = loadLangCache(targetLang);
  const missing = unique.filter((t) => !cache[t]);

  if (missing.length === 0) {
    return { ...cache };
  }

  const chunks = chunkTexts(missing, 1500);
  const CONCURRENCY = 3;

  for (let i = 0; i < chunks.length; i += CONCURRENCY) {
    const slice = chunks.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (chunk) => {
        try {
          if (chunk.length === 1) {
            const single = await fetchGoogleTranslate(chunk[0], targetLang, sourceLang);
            cache[chunk[0]] = single.trim() || chunk[0];
            return;
          }
          const joined = chunk.join(SEP);
          const translatedJoined = await fetchGoogleTranslate(joined, targetLang, sourceLang);
          const split = translatedJoined.split(/\s*⟦\s*BT\s*⟧\s*/);
          if (split.length === chunk.length) {
            chunk.forEach((orig, idx) => {
              cache[orig] = (split[idx] || orig).trim();
            });
          } else {
            // Fallback: translate each item individually if delimiter changed
            await Promise.all(
              chunk.map(async (item) => {
                try {
                  const res = await fetchGoogleTranslate(item, targetLang, sourceLang);
                  cache[item] = res.trim() || item;
                } catch {
                  // leave uncached so retry can happen later
                }
              })
            );
          }
        } catch {
          // network unavailable — callers fall back to English bundle or original text
        }
      })
    );
  }

  saveLangCache(targetLang, cache);
  return { ...cache };
}
