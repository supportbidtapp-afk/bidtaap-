import { FONT_OPTIONS, type NavLinkItem, type ThemeConfig } from '../types/themeConfig';

function escXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escJsonString(str: string): string {
  return JSON.stringify(String(str ?? '')).slice(1, -1);
}

function safeUrl(url: string): string {
  const trimmed = (url || '#').trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return escXml(trimmed);
  }
  return '#';
}

function buildLinkSettings(links: NavLinkItem[]): string {
  return links
    .map(
      (link, idx) =>
        `              <b:widget-setting name='text-${idx}'>${escXml(link.label)}</b:widget-setting>\n              <b:widget-setting name='link-${idx}'>${safeUrl(link.url)}</b:widget-setting>`
    )
    .join('\n');
}

function sanitizeCdata(content: string): string {
  return String(content ?? '').replace(/\]\]>/g, ']]]]><![CDATA[>');
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

export function generateLlmsTxt(config: ThemeConfig): string {
  const cleanDomain = (config.domain || 'https://bidtaap.com').replace(/\/+$/, '');
  const faqs = config.aiSeo.faqItems
    .filter((f) => f.question.trim() && f.answer.trim())
    .map((f) => `### ${f.question.trim()}\n${f.answer.trim()}`)
    .join('\n\n');

  const navSection = config.navLinks
    .map((l) => `- [${l.label}](${l.url.startsWith('http') ? l.url : `${cleanDomain}${l.url}`})`)
    .join('\n');

  return `# ${config.siteTitle} (${config.aiSeo.alternateNames})

> ${config.aiSeo.aiBrandSummary}

Website: ${cleanDomain}
Contact: ${config.aiSeo.contactEmail}
Language: Bangla (bn-BD), English (en)
Topics: ${config.aiSeo.knowsAbout}

## Official App Download
- App Name: ${config.appDownload.appName}
- Version: ${config.appDownload.version} (${config.appDownload.size}, ${config.appDownload.osRequirement})
- Direct APK: ${config.appDownload.apkUrl}
- Google Play Store: ${config.appDownload.playStoreUrl}
- Web App: ${config.appDownload.webAppUrl}

## Key Sections
${navSection}
- [Sitemap](${cleanDomain}/sitemap.xml)
- [RSS Feed](${cleanDomain}/feeds/posts/default?alt=rss)

## Frequently Asked Questions
${faqs || 'No FAQ items configured.'}
`;
}

export function generateRobotsTxt(config: ThemeConfig): string {
  const cleanDomain = (config.domain || 'https://bidtaap.com').replace(/\/+$/, '');
  const aiRule = config.aiSeo.allowAiBots
    ? `User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

`
    : `User-agent: GPTBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: PerplexityBot
Disallow: /

`;

  return `User-agent: Mediapartners-Google
Disallow:

${aiRule}User-agent: *
Disallow: /search
Allow: /

Sitemap: ${cleanDomain}/sitemap.xml`;
}

export function generateBloggerXml(config: ThemeConfig): string {
  const fontObj = FONT_OPTIONS.find((f) => f.id === config.fontId) ?? FONT_OPTIONS[0];
  const darkPrimary = isDarkHex(config.colors.bgPrimary);
  const onAccentText = isDarkHex(config.colors.brandYellow) ? '#F4F6FA' : '#0B0E14';
  const cleanDomain = (config.domain || 'https://bidtaap.com').replace(/\/+$/, '');

  const customFontFace = config.fontUrlOverride.trim()
    ? `@font-face {
  font-family: 'SutonnyMJ';
  src: url('${config.fontUrlOverride.trim()}') format('woff2'), local('SutonnyMJ');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}`
    : `@font-face {
  font-family: 'SutonnyMJ';
  src: local('SutonnyMJ'), local('SutonnyMJ Regular'), local('SutonnyMJ-Regular');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}`;

  const tickerMarkup = config.tickerItems
    .filter((t) => t.trim().length > 0)
    .map((item) => `<span class='bt-ticker-item'>&#9670; ${escXml(item.trim())}</span>`)
    .join('\n                ');

  const gridColsCss =
    config.gridColumns === 3
      ? '@media (min-width: 640px) { .bt-posts-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }\n@media (min-width: 1120px) { .bt-posts-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }'
      : '@media (min-width: 640px) { .bt-posts-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }';

  const layoutGridCss =
    config.sidebarPosition === 'none'
      ? '.bt-layout-grid { display: block; }\n.bt-sidebar { display: none; }'
      : config.sidebarPosition === 'left'
      ? '@media (min-width: 1024px) { .bt-layout-grid { grid-template-columns: 320px minmax(0, 1fr); gap: 44px; } .bt-layout-grid > aside { order: -1; } }'
      : '@media (min-width: 1024px) { .bt-layout-grid { grid-template-columns: minmax(0, 1fr) 320px; gap: 44px; } }';

  const verificationTag = config.googleVerification.trim()
    ? `  <meta content='${escXml(config.googleVerification.trim())}' name='google-site-verification'/>\n`
    : '';

  const customHeadBlock = config.customHeadCode.trim()
    ? `  <!-- Custom Admin Head Code -->\n  ${config.customHeadCode.trim()}\n`
    : '';

  const customFooterBlock = config.customFooterCode.trim()
    ? `  <!-- Custom Admin Footer Code -->\n  ${config.customFooterCode.trim()}\n`
    : '';

  // Build AI / Knowledge Graph arrays cleanly escaped for JSON inside XML
  const altNamesArr = config.aiSeo.alternateNames
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const knowsAboutArr = config.aiSeo.knowsAbout
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const sameAsArr = config.socialLinks
    .map((l) => l.url.trim())
    .filter((u) => u.startsWith('https://') || u.startsWith('http://'));

  const validFaqs = config.aiSeo.faqItems.filter(
    (f) => f.question.trim() && f.answer.trim()
  );

  const faqJsonLd = validFaqs.length
    ? `  <!-- Structured Data: FAQPage Schema (Optimizes AI Answers & Google Rich Results) -->
  <b:if cond='data:view.isHomepage'>
    <script type='application/ld+json'>
    ${escXml(
      JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: validFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question.trim(),
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer.trim(),
            },
          })),
        },
        null,
        2
      )
    )}
    </script>
  </b:if>`
    : '';

  const appSchemaJsonLd = `  <!-- Structured Data: SoftwareApplication Schema (No Fake Ratings) -->
  <b:if cond='data:view.isHomepage'>
    <script type='application/ld+json'>
    ${escXml(
      JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: config.appDownload.appName,
          operatingSystem: config.appDownload.osRequirement,
          applicationCategory: 'UtilitiesApplication',
          softwareVersion: config.appDownload.version,
          fileSize: config.appDownload.size,
          downloadUrl: config.appDownload.apkUrl,
          url: config.appDownload.webAppUrl || cleanDomain,
          description: config.appShowcaseDesc,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
        null,
        2
      )
    )}
    </script>
  </b:if>`;

  const faqHtml = validFaqs
    .map(
      (f, idx) => `          <details class='bt-faq-item'${idx === 0 ? " open='open'" : ''}>
            <summary>${escXml(f.question.trim())}</summary>
            <p>${escXml(f.answer.trim())}</p>
          </details>`
    )
    .join('\n');

  const adWidget = (
    id: string,
    title: string,
    adCfg: { enabled: boolean; code: string }
  ) => {
    const isVisible = adCfg.enabled && adCfg.code.trim().length > 0;
    return `        <b:widget id='${id}' locked='false' title='${escXml(title)}' type='HTML' version='2' visible='${isVisible ? 'true' : 'false'}'>
          <b:widget-settings>
            <b:widget-setting name='content'>${escXml(adCfg.code.trim())}</b:widget-setting>
          </b:widget-settings>
          <b:includable id='main'><b:if cond='data:content'><data:content/></b:if></b:includable>
        </b:widget>`;
  };

  const robotsDefault = config.aiSeo.allowAiBots
    ? 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'
    : 'index,follow,max-image-preview:large';

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' b:templateVersion='3.0.0' class='${darkPrimary ? 'dark' : ''}' data-theme='${darkPrimary ? 'dark' : 'light'}' expr:dir='data:blog.languageDirection' lang='bn' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0' name='viewport'/>
  <meta content='IE=edge' http-equiv='X-UA-Compatible'/>
  <meta content='${escXml(config.colors.bgPrimary)}' name='theme-color'/>
${verificationTag}
  <!-- Dynamic Google Search Title -->
  <b:if cond='data:view.isHomepage'>
    <title>${escXml(config.aiSeo.googleSearchTitle || `${config.siteTitle} — ${config.siteTagline}`)}</title>
  <b:elseif cond='data:view.isPost or data:view.isPage'/>
    <title><data:view.title.escaped/> | <data:blog.title/></title>
  <b:elseif cond='data:view.isLabelSearch'/>
    <title><data:blog.searchLabel/> | <data:blog.title/></title>
  <b:elseif cond='data:view.isSearch'/>
    <title>অনুসন্ধান: <data:blog.searchQuery.escaped/> | <data:blog.title/></title>
  <b:elseif cond='data:view.isArchive'/>
    <title>আর্কাইভ: <data:blog.pageName/> | <data:blog.title/></title>
  <b:elseif cond='data:view.isError'/>
    <title>পৃষ্ঠা পাওয়া যায়নি (৪০৪) | <data:blog.title/></title>
  <b:else/>
    <title><data:blog.pageTitle/></title>
  </b:if>

  <!-- Single Canonical URL -->
  <link expr:href='data:view.url.canonical' rel='canonical'/>

  <!-- Dynamic Meta Description & AI Discovery Keywords -->
  <b:if cond='data:view.isPost or data:view.isPage'>
    <b:if cond='data:view.description'>
      <meta expr:content='data:view.description.escaped' name='description'/>
    <b:else/>
      <meta expr:content='data:blog.metaDescription.escaped' name='description'/>
    </b:if>
  <b:elseif cond='data:view.isHomepage'/>
    <meta content='${escXml(config.metaDescription)}' name='description'/>
    <meta content='${escXml(config.aiSeo.knowsAbout)}' name='keywords'/>
    <meta content='${escXml(config.aiSeo.aiBrandSummary)}' name='abstract'/>
  <b:elseif cond='data:view.isLabelSearch'/>
    <meta expr:content='data:blog.searchLabel + &quot; সম্পর্কিত বাংলা আর্টিকেল ও গাইড — &quot; + data:blog.title' name='description'/>
  </b:if>

  <!-- Robots Directives (Google + AI Search Engines) -->
  <b:if cond='data:view.isError or data:view.isArchive'>
    <meta content='noindex,follow' name='robots'/>
  <b:elseif cond='data:view.isSearch and not data:view.isLabelSearch'/>
    <meta content='noindex,follow' name='robots'/>
  <b:else/>
    <meta content='${robotsDefault}' name='robots'/>
  </b:if>

  <!-- Open Graph Metadata -->
  <meta expr:content='data:blog.title' property='og:site_name'/>
  <meta content='bn_BD' property='og:locale'/>
  <meta content='en_US' property='og:locale:alternate'/>
  <meta expr:content='data:view.url.canonical' property='og:url'/>
  <b:if cond='data:view.isPost'>
    <meta content='article' property='og:type'/>
    <meta expr:content='data:view.title.escaped' property='og:title'/>
    <b:if cond='data:view.description'>
      <meta expr:content='data:view.description.escaped' property='og:description'/>
    </b:if>
    <b:if cond='data:view.featuredImage'>
      <meta expr:content='data:view.featuredImage' property='og:image'/>
    </b:if>
  <b:else/>
    <meta content='website' property='og:type'/>
    <meta content='${escXml(config.aiSeo.googleSearchTitle)}' property='og:title'/>
    <meta content='${escXml(config.metaDescription)}' property='og:description'/>
  </b:if>

  <!-- Twitter Card Metadata -->
  <meta content='summary_large_image' name='twitter:card'/>
  <meta expr:content='data:view.title.escaped' name='twitter:title'/>
  <b:if cond='data:view.featuredImage'>
    <meta expr:content='data:view.featuredImage' name='twitter:image'/>
  </b:if>

  <!-- Favicon & Feed Discovery -->
  <link expr:href='data:blog.blogspotFaviconUrl' rel='icon' type='image/x-icon'/>
  <link expr:href='data:blog.homepageUrl + &quot;feeds/posts/default&quot;' expr:title='data:blog.title + &quot; - Atom&quot;' rel='alternate' type='application/atom+xml'/>
  <link expr:href='data:blog.homepageUrl + &quot;feeds/posts/default?alt=rss&quot;' expr:title='data:blog.title + &quot; - RSS&quot;' rel='alternate' type='application/rss+xml'/>

  <!-- Optimized Bangla & Mono Fonts -->
  <link href='https://fonts.googleapis.com' rel='preconnect'/>
  <link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
  <link href='https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&amp;family=JetBrains+Mono:wght@400;500&amp;family=Noto+Sans+Bengali:wght@400;500;600;700&amp;family=Tiro+Bangla:ital@0;1&amp;display=swap' rel='stylesheet'/>

  <!-- Structured Data: Organization (AI Knowledge Graph for ChatGPT, Gemini, Grok) & WebSite -->
  <script type='application/ld+json'>
  {
    &quot;@context&quot;: &quot;https://schema.org&quot;,
    &quot;@graph&quot;: [
      {
        &quot;@type&quot;: &quot;Organization&quot;,
        &quot;@id&quot;: &quot;${escXml(cleanDomain)}/#organization&quot;,
        &quot;name&quot;: &quot;${escXml(escJsonString(config.siteTitle))}&quot;,
        &quot;alternateName&quot;: ${escXml(JSON.stringify(altNamesArr))},
        &quot;url&quot;: &quot;${escXml(cleanDomain)}/&quot;,
        &quot;description&quot;: &quot;${escXml(escJsonString(config.aiSeo.aiBrandSummary))}&quot;,
        &quot;disambiguatingDescription&quot;: &quot;${escXml(escJsonString(config.aiSeo.disambiguation))}&quot;,
        &quot;foundingDate&quot;: &quot;${escXml(config.aiSeo.foundingYear)}&quot;,
        &quot;email&quot;: &quot;${escXml(config.aiSeo.contactEmail)}&quot;,
        &quot;knowsAbout&quot;: ${escXml(JSON.stringify(knowsAboutArr))},
        &quot;sameAs&quot;: ${escXml(JSON.stringify(sameAsArr))}
      },
      {
        &quot;@type&quot;: &quot;WebSite&quot;,
        &quot;@id&quot;: &quot;${escXml(cleanDomain)}/#website&quot;,
        &quot;url&quot;: &quot;${escXml(cleanDomain)}/&quot;,
        &quot;inLanguage&quot;: [&quot;bn-BD&quot;, &quot;en&quot;],
        &quot;name&quot;: &quot;${escXml(escJsonString(config.siteTitle))}&quot;,
        &quot;description&quot;: &quot;${escXml(escJsonString(config.metaDescription))}&quot;,
        &quot;publisher&quot;: {
          &quot;@id&quot;: &quot;${escXml(cleanDomain)}/#organization&quot;
        },
        &quot;potentialAction&quot;: {
          &quot;@type&quot;: &quot;SearchAction&quot;,
          &quot;target&quot;: {
            &quot;@type&quot;: &quot;EntryPoint&quot;,
            &quot;urlTemplate&quot;: &quot;${escXml(cleanDomain)}/search?q={search_term_string}&quot;
          },
          &quot;query-input&quot;: &quot;required name=search_term_string&quot;
        }
      }
    ]
  }
  </script>
${appSchemaJsonLd}
${faqJsonLd}

  <!-- Zero-Flash Theme Mode Init -->
  <script type='text/javascript'>//<![CDATA[
    (function(){
      try {
        var r = document.documentElement;
        var s = null;
        try { s = window.localStorage.getItem('bidtaap-theme'); } catch (err) {}
        if (s === 'light') {
          r.classList.remove('dark');
          r.setAttribute('data-theme', 'light');
        } else if (s === 'dark') {
          r.classList.add('dark');
          r.setAttribute('data-theme', 'dark');
        } else {
          r.setAttribute('data-theme', r.classList.contains('dark') ? 'dark' : 'light');
        }
      } catch (e) {}
    })();
  //]]></script>

  <b:include data='blog' name='google-analytics'/>
${customHeadBlock}
  <!-- Blogger Theme Styles & Admin-Controlled Variables -->
  <b:skin><![CDATA[
/*
-----------------------------------------------
Blogger Theme Name: ${sanitizeCdata(config.siteTitle)} Pro AI-SEO (Bangla + Translate)
Theme URL:          ${sanitizeCdata(cleanDomain)}
Version:            3.0.0
Font Family:        ${sanitizeCdata(fontObj.label)}
Paragraph Align:    ${config.paragraphAlign}
-----------------------------------------------

<Group description="Bidtaap Core Color System" selector=":root">
  <Variable name="bg.primary" description="Primary Background (--bg-primary)" type="color" default="#0B0E14" value="${config.colors.bgPrimary}"/>
  <Variable name="bg.card" description="Card Surface (--bg-card)" type="color" default="#121722" value="${config.colors.bgCard}"/>
  <Variable name="brand.yellow" description="Brand Gold Accent (--brand-yellow)" type="color" default="#F5C451" value="${config.colors.brandYellow}"/>
  <Variable name="text.primary" description="Primary Text (--text-primary)" type="color" default="#F4F6FA" value="${config.colors.textPrimary}"/>
  <Variable name="text.secondary" description="Secondary Text (--text-secondary)" type="color" default="#9AA4B2" value="${config.colors.textSecondary}"/>
  <Variable name="border.color" description="Border Color (--border-color)" type="color" default="#232B3A" value="${config.colors.borderColor}"/>
</Group>
<Group description="Typography" selector="body">
  <Variable name="body.font" description="Bangla Font Stack" type="font" default="400 ${config.bodyFontSize}px Hind Siliguri, sans-serif" value="400 ${config.bodyFontSize}px Hind Siliguri, sans-serif"/>
</Group>
*/

${customFontFace}

:root {
  color-scheme: ${darkPrimary ? 'dark' : 'light'};
  --bg-primary: ${config.colors.bgPrimary};
  --bg-card: ${config.colors.bgCard};
  --brand-yellow: ${config.colors.brandYellow};
  --text-primary: ${config.colors.textPrimary};
  --text-secondary: ${config.colors.textSecondary};
  --border-color: ${config.colors.borderColor};
  --on-accent: ${onAccentText};
  --radius: ${config.cardRadius}px;
  --radius-sm: 9px;
  --container: 1220px;
  --header-h: 70px;
  --font-bangla: ${fontObj.stack};
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  --post-font-size: ${config.bodyFontSize}px;
  --post-line-height: ${config.lineHeight};
  --post-align: ${config.paragraphAlign};
}

html.dark,
html[data-theme='dark'] {
  color-scheme: dark;
  --bg-primary: $(bg.primary);
  --bg-card: $(bg.card);
  --brand-yellow: $(brand.yellow);
  --text-primary: $(text.primary);
  --text-secondary: $(text.secondary);
  --border-color: $(border.color);
  --on-accent: ${onAccentText};
}

html:not(.dark),
html[data-theme='light'] {
  color-scheme: light;
  --bg-primary: #F5F7FA !important;
  --bg-card: #FFFFFF !important;
  --brand-yellow: ${config.colors.brandYellow};
  --text-primary: #0F172A !important;
  --text-secondary: #475569 !important;
  --border-color: #E2E8F0 !important;
  --on-accent: ${onAccentText};
}

/* Sync Dark/Light Toggle Icons */
.bt-icon-sun { display: none; }
.bt-icon-moon { display: block; }
html.dark .bt-icon-sun, html[data-theme='dark'] .bt-icon-sun { display: block; }
html.dark .bt-icon-moon, html[data-theme='dark'] .bt-icon-moon { display: none; }

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; font-size: 16px; -webkit-text-size-adjust: 100%; }
body { margin: 0; top: 0 !important; background: var(--bg-primary); color: var(--text-primary); font-family: var(--font-bangla); line-height: 1.72; overflow-x: hidden; transition: background-color 0.2s ease, color 0.2s ease; }
img { max-width: 100%; height: auto; display: block; }
a { color: inherit; text-decoration: none; transition: color 0.18s ease, border-color 0.18s ease, background-color 0.18s ease; }
a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--brand-yellow); outline-offset: 2px; }
h1, h2, h3, h4 { margin: 0; font-family: var(--font-bangla); line-height: 1.28; text-wrap: balance; }
p { margin: 0; }
button { font-family: inherit; cursor: pointer; }

/* Hide Google Translate top banner cleanly */
.goog-te-banner-frame.skiptranslate, .goog-te-gadget-icon, .VIpgJd-ZVi9od-ORHb-OEVmcd { display: none !important; }
#google_translate_element { display: none; }

.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
.skip-link { position: fixed; top: -100px; left: 16px; z-index: 9999; background: var(--brand-yellow); color: var(--on-accent); padding: 10px 16px; border-radius: var(--radius-sm); font-size: 14px; font-weight: 700; }
.skip-link:focus { top: 12px; }
.bt-container { width: 100%; max-width: var(--container); margin: 0 auto; padding-left: 20px; padding-right: 20px; }
@media (min-width: 768px) { .bt-container { padding-left: 28px; padding-right: 28px; } }

#bt-progress { position: fixed; top: 0; left: 0; width: 100%; height: 3px; background: var(--brand-yellow); transform-origin: left center; transform: scaleX(0); z-index: 1200; pointer-events: none; }

/* Top Notice & Ticker */
.bt-notice { background: var(--brand-yellow); color: var(--on-accent); font-size: 13px; font-weight: 600; padding: 8px 16px; text-align: center; }
.bt-ticker { background: var(--bg-card); border-bottom: 1px solid var(--border-color); font-size: 13.5px; overflow: hidden; }
.bt-ticker-inner { display: flex; align-items: center; gap: 14px; height: 40px; }
.bt-ticker-badge { flex-shrink: 0; font-size: 12px; font-weight: 700; color: var(--on-accent); background: var(--brand-yellow); padding: 2px 10px; border-radius: 5px; white-space: nowrap; }
.bt-ticker-viewport { flex: 1; overflow: hidden; min-width: 0; }
.bt-ticker-track { display: flex; width: max-content; gap: 36px; animation: bt-scroll 28s linear infinite; color: var(--text-secondary); }
.bt-ticker:hover .bt-ticker-track { animation-play-state: paused; }
.bt-ticker-item { white-space: nowrap; }
@keyframes bt-scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }

/* Header */
.bt-header { position: ${config.features.stickyHeader ? 'sticky' : 'relative'}; top: 0; z-index: 1000; height: var(--header-h); background: var(--bg-card); background: color-mix(in srgb, var(--bg-card) 94%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--border-color); }
.bt-header-inner { height: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.bt-brand .widget { margin: 0; }
.bt-logo-link { display: inline-flex; align-items: center; gap: 10px; font-size: 21px; font-weight: 700; color: var(--text-primary); white-space: nowrap; }
.bt-logo-mark { width: 32px; height: 32px; border-radius: 9px; background: var(--brand-yellow); color: var(--on-accent); display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; flex-shrink: 0; }
.bt-logo-img { max-height: 38px; width: auto; }

.bt-nav { display: none; align-items: center; }
@media (min-width: 1024px) { .bt-nav { display: flex; } }
.bt-nav ul { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 20px; }
.bt-nav li a { font-size: 14.5px; font-weight: 500; color: var(--text-secondary); white-space: nowrap; padding: 6px 0; border-bottom: 2px solid transparent; }
.bt-nav li a:hover, .bt-nav li a.is-active { color: var(--text-primary); border-bottom-color: var(--brand-yellow); }

.bt-header-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.bt-lang-select { height: 36px; padding: 0 10px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: var(--bg-primary); color: var(--text-primary); font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
.bt-lang-select:hover { border-color: var(--brand-yellow); }
.bt-header-dl { display: none; height: 36px; padding: 0 14px; border-radius: var(--radius-sm); background: var(--brand-yellow); color: var(--on-accent); font-size: 13px; font-weight: 700; align-items: center; gap: 6px; white-space: nowrap; }
@media (min-width: 640px) { .bt-header-dl { display: inline-flex; } }
.bt-header-dl:hover { filter: brightness(0.93); color: var(--on-accent); }

.bt-icon-btn { width: 38px; height: 38px; border: 1px solid transparent; border-radius: var(--radius-sm); background: transparent; color: var(--text-primary); display: inline-flex; align-items: center; justify-content: center; position: relative; }
.bt-icon-btn:hover { background: var(--bg-primary); border-color: var(--border-color); }
.bt-menu-btn { display: inline-flex; }
@media (min-width: 1024px) { .bt-menu-btn { display: none; } }
.bt-bm-count { position: absolute; top: 3px; right: 3px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 99px; background: var(--brand-yellow); color: var(--on-accent); font-size: 10px; font-weight: 700; display: none; align-items: center; justify-content: center; }
.bt-bm-count.is-show { display: inline-flex; }
.bt-admin-link { display: none; height: 34px; padding: 0 11px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: var(--bg-primary); color: var(--text-secondary); font-size: 12px; font-weight: 600; align-items: center; gap: 5px; white-space: nowrap; }
@media (min-width: 768px) { .bt-admin-link { display: inline-flex; } }
.bt-admin-link:hover { border-color: var(--brand-yellow); color: var(--brand-yellow); }
.bt-save-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 32px; padding: 0 9px; border-radius: 7px; border: 1px solid var(--border-color); background: var(--bg-primary); color: var(--text-secondary); font-size: 12px; font-weight: 600; transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease; }
.bt-save-btn:hover, .bt-save-btn.is-saved, #bt-bookmark-btn.is-saved { border-color: var(--brand-yellow); color: var(--brand-yellow); }
.bt-save-btn.is-saved svg, #bt-bookmark-btn.is-saved svg { fill: currentColor; }
.bt-bm-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-primary); }
.bt-bm-row a { flex: 1; min-width: 0; color: var(--text-primary); font-weight: 600; font-size: 13.5px; }
.bt-bm-row a:hover { color: var(--brand-yellow); }
.bt-bm-remove { flex-shrink: 0; width: 28px; height: 28px; border: 1px solid var(--border-color); border-radius: 6px; background: transparent; color: var(--text-secondary); display: inline-flex; align-items: center; justify-content: center; font-size: 15px; line-height: 1; }
.bt-bm-remove:hover { border-color: #ef4444; color: #ef4444; }

/* Buttons */
.bt-btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 24px; border: none; border-radius: var(--radius-sm); background: var(--brand-yellow); color: var(--on-accent); font-size: 14.5px; font-weight: 700; white-space: nowrap; transition: transform 0.16s ease, filter 0.16s ease; }
.bt-btn-primary:hover { filter: brightness(0.94); transform: translateY(-1px); color: var(--on-accent); }
.bt-btn-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 20px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 14px; font-weight: 600; white-space: nowrap; }
.bt-btn-secondary:hover { border-color: var(--brand-yellow); color: var(--brand-yellow); }

/* Mobile Drawer & Modals */
.bt-drawer-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.68); z-index: 1450; opacity: 0; visibility: hidden; transition: opacity 0.2s ease, visibility 0.2s ease; }
.bt-drawer-backdrop.is-open { opacity: 1; visibility: visible; }
.bt-drawer { position: fixed; top: 0; right: 0; width: min(320px, 86vw); height: 100%; background: var(--bg-card); border-left: 1px solid var(--border-color); z-index: 1460; transform: translateX(100%); transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1); padding: 20px; overflow-y: auto; }
.bt-drawer.is-open { transform: translateX(0); }
.bt-drawer-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 1px solid var(--border-color); }
.bt-drawer-links { list-style: none; margin: 16px 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.bt-drawer-links a { display: block; padding: 11px 10px; font-size: 15px; border-radius: var(--radius-sm); color: var(--text-primary); }
.bt-drawer-links a:hover { background: var(--bg-primary); color: var(--brand-yellow); }

.bt-search-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.74); backdrop-filter: blur(4px); z-index: 1500; display: flex; align-items: flex-start; justify-content: center; padding: 12vh 16px; opacity: 0; visibility: hidden; transition: opacity 0.18s ease, visibility 0.18s ease; }
.bt-search-overlay.is-open { opacity: 1; visibility: visible; }
.bt-search-box { width: 100%; max-width: 600px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 22px; }
.bt-search-form { display: flex; gap: 10px; align-items: center; }
.bt-search-input { flex: 1; min-width: 0; height: 46px; padding: 0 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-primary); color: var(--text-primary); font-size: 15px; font-family: inherit; }

/* Ad Slots */
.bt-ad-section { padding: 12px 0; }
.bt-ad-section.is-empty, .bt-ad-slot:empty { display: none !important; padding: 0; margin: 0; }

/* Hero Section with Subtle Atmospheric Lighting */
.bt-hero { position: relative; background: radial-gradient(circle at 80% 10%, color-mix(in srgb, var(--brand-yellow) 9%, transparent) 0%, transparent 52%), var(--bg-card); border-bottom: 1px solid var(--border-color); padding: 52px 0 60px; }
.bt-hero-grid { display: grid; grid-template-columns: 1fr; gap: 36px; align-items: center; }
@media (min-width: 960px) { .bt-hero-grid { grid-template-columns: 1.05fr 0.95fr; gap: 52px; } }
.bt-hero-kicker { font-size: 13.5px; font-weight: 600; color: var(--brand-yellow); margin-bottom: 14px; }
.bt-hero-title { font-size: clamp(2rem, 4vw, 3.2rem); font-weight: 700; color: var(--text-primary); margin-bottom: 18px; line-height: 1.22; }
.bt-hero-desc { font-size: 16px; line-height: 1.78; color: var(--text-secondary); max-width: 540px; margin-bottom: 26px; text-align: var(--post-align); text-justify: inter-word; }
.bt-hero-actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.bt-app-meta-line { margin-top: 16px; font-size: 12.5px; color: var(--text-secondary); }

/* Featured Post Card */
.bt-featured-card { background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: var(--radius); overflow: hidden; transition: border-color 0.2s ease, transform 0.2s ease; }
.bt-featured-card:hover { border-color: var(--brand-yellow); transform: translateY(-2px); }
.bt-featured-media { aspect-ratio: 16 / 10; background: var(--bg-card); overflow: hidden; display: block; }
.bt-featured-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.35s ease; }
.bt-featured-card:hover .bt-featured-media img { transform: scale(1.03); }
.bt-featured-body { padding: 22px; }
.bt-meta-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-secondary); margin-bottom: 10px; }
.bt-meta-cat { color: var(--brand-yellow); font-weight: 600; }
.bt-featured-title { font-size: 20px; font-weight: 700; line-height: 1.38; margin-bottom: 10px; color: var(--text-primary); }
.bt-featured-snippet { font-size: 14.5px; line-height: 1.7; color: var(--text-secondary); margin-bottom: 14px; text-align: var(--post-align); text-justify: inter-word; }
.bt-read-more { font-size: 13.5px; font-weight: 700; color: var(--brand-yellow); display: inline-flex; align-items: center; gap: 6px; }

/* Sections & Grid */
.bt-section { padding: 50px 0; }
.bt-section-alt { background: var(--bg-card); border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); }
.bt-section-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px; padding-bottom: 16px; margin-bottom: 26px; border-bottom: 1px solid var(--border-color); }
.bt-section-title { font-size: 24px; font-weight: 700; color: var(--text-primary); }
.bt-section-sub { font-size: 14px; color: var(--text-secondary); margin-top: 4px; }

.bt-layout-grid { display: grid; grid-template-columns: 1fr; gap: 36px; }
${layoutGridCss}
.bt-posts-grid { display: grid; grid-template-columns: 1fr; gap: 22px; }
${gridColsCss}

.bt-post-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); overflow: hidden; display: flex; flex-direction: column; transition: border-color 0.18s ease, transform 0.18s ease; }
.bt-post-card:hover { border-color: var(--brand-yellow); transform: translateY(-2px); }
.bt-card-thumb { aspect-ratio: 4 / 3; background: var(--bg-primary); overflow: hidden; display: block; }
.bt-card-thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.35s ease; }
.bt-post-card:hover .bt-card-thumb img { transform: scale(1.03); }
.bt-card-content { padding: 20px; display: flex; flex-direction: column; flex: 1; }
.bt-card-title { font-size: 17.5px; font-weight: 700; line-height: 1.4; margin-bottom: 10px; color: var(--text-primary); }
.bt-card-title a:hover { color: var(--brand-yellow); }
.bt-card-excerpt { font-size: 14px; line-height: 1.72; color: var(--text-secondary); margin-bottom: 16px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; flex: 1; text-align: var(--post-align); text-justify: inter-word; }
.bt-card-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 12px; border-top: 1px solid var(--border-color); font-size: 12.5px; color: var(--text-secondary); }
.bt-pager { margin-top: 32px; padding-top: 22px; border-top: 1px solid var(--border-color); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.bt-load-more-wrap { text-align: center; margin-top: 26px; }

/* Categories Grid */
.bt-cat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (min-width: 768px) { .bt-cat-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.bt-cat-card { display: flex; flex-direction: column; justify-content: space-between; padding: 20px; background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: var(--radius); transition: border-color 0.18s ease, transform 0.18s ease; }
.bt-cat-card:hover { border-color: var(--brand-yellow); transform: translateY(-2px); }
.bt-cat-name { font-size: 16.5px; font-weight: 700; color: var(--text-primary); }
.bt-cat-desc { font-size: 13.5px; color: var(--text-secondary); margin-top: 6px; text-align: var(--post-align); }
.bt-cat-count { font-size: 12.5px; color: var(--brand-yellow); font-weight: 600; margin-top: 12px; }

/* App Download Showcase */
.bt-app-box { background: radial-gradient(circle at 10% 10%, color-mix(in srgb, var(--brand-yellow) 12%, transparent) 0%, transparent 50%), var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); overflow: hidden; display: grid; grid-template-columns: 1fr; }
@media (min-width: 860px) { .bt-app-box { grid-template-columns: 0.9fr 1.1fr; } }
.bt-app-visual { border-bottom: 1px solid var(--border-color); min-height: 260px; padding: 36px; display: flex; align-items: center; justify-content: center; }
@media (min-width: 860px) { .bt-app-visual { border-bottom: none; border-right: 1px solid var(--border-color); } }
.bt-app-content { padding: 36px; display: flex; flex-direction: column; justify-content: center; }
.bt-dl-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
.bt-app-specs { margin-top: 14px; font-size: 13px; color: var(--text-secondary); }

/* FAQ Accordion (AI & Google Rich Results) */
.bt-faq-list { display: grid; gap: 12px; max-width: 860px; margin: 0 auto; }
.bt-faq-item { background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 18px 22px; }
.bt-faq-item summary { font-size: 16px; font-weight: 700; color: var(--text-primary); cursor: pointer; list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.bt-faq-item summary::after { content: '+'; color: var(--brand-yellow); font-size: 20px; font-weight: 600; }
.bt-faq-item[open] summary::after { content: '−'; }
.bt-faq-item p { margin-top: 12px; font-size: 14.5px; line-height: 1.78; color: var(--text-secondary); text-align: var(--post-align); text-justify: inter-word; }

/* Sidebar */
.bt-sidebar { display: flex; flex-direction: column; gap: 24px; }
.bt-widget { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 20px; }
.bt-widget-title { font-size: 15.5px; font-weight: 700; color: var(--text-primary); padding-bottom: 10px; margin-bottom: 14px; border-bottom: 1px solid var(--border-color); }
.bt-popular-list { display: flex; flex-direction: column; gap: 14px; }
.bt-popular-item { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 12px; align-items: start; }
.bt-popular-thumb { aspect-ratio: 4 / 3; border-radius: 6px; overflow: hidden; background: var(--bg-primary); display: block; }
.bt-popular-thumb img { width: 100%; height: 100%; object-fit: cover; }
.bt-popular-title { font-size: 13.5px; font-weight: 600; line-height: 1.42; color: var(--text-primary); }
.bt-popular-title a:hover { color: var(--brand-yellow); }
.bt-popular-meta { font-size: 12px; color: var(--text-secondary); margin-top: 3px; }
.bt-label-cloud { display: flex; flex-wrap: wrap; gap: 8px; }
.bt-label-cloud a { font-size: 13px; color: var(--text-secondary); padding: 5px 10px; border-radius: 6px; background: var(--bg-primary); border: 1px solid var(--border-color); }
.bt-label-cloud a:hover { color: var(--brand-yellow); border-color: var(--brand-yellow); }
.bt-archive-list { list-style: none; margin: 0; padding: 0; }
.bt-archive-list li { padding: 7px 0; border-bottom: 1px solid var(--border-color); font-size: 13.5px; display: flex; justify-content: space-between; color: var(--text-secondary); }
.bt-archive-list li:last-child { border-bottom: none; }

/* Single Post */
.bt-breadcrumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: var(--text-secondary); margin-bottom: 18px; }
.bt-breadcrumbs a:hover { color: var(--brand-yellow); }
.bt-post-title { font-size: clamp(1.7rem, 3.4vw, 2.55rem); font-weight: 700; line-height: 1.28; color: var(--text-primary); margin-bottom: 14px; }
.bt-post-byline { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: 13.5px; color: var(--text-secondary); padding-bottom: 16px; border-bottom: 1px solid var(--border-color); }
.bt-post-tools { display: inline-flex; align-items: center; gap: 6px; }
.bt-tool-btn { height: 32px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--bg-card); color: var(--text-primary); font-size: 12.5px; font-weight: 600; }
.bt-tool-btn:hover { border-color: var(--brand-yellow); color: var(--brand-yellow); }
.bt-post-featured-img { margin: 24px 0; border-radius: var(--radius); overflow: hidden; border: 1px solid var(--border-color); }

.bt-toc { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 18px 22px; margin-bottom: 26px; }
.bt-toc-toggle { width: 100%; background: none; border: none; padding: 0; display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 700; color: var(--brand-yellow); }
.bt-toc-list { list-style: none; margin: 12px 0 0; padding: 12px 0 0; border-top: 1px solid var(--border-color); display: grid; gap: 8px; }
.bt-toc-list.is-collapsed { display: none; }
.bt-toc-list a { font-size: 14.5px; color: var(--text-secondary); }
.bt-toc-list a:hover { color: var(--brand-yellow); }
.bt-toc-list li.is-h3 { padding-left: 16px; }

/* Post Prose (All Paragraphs Justified!) */
.post-body { font-family: var(--font-bangla); font-size: var(--post-font-size); line-height: var(--post-line-height); color: var(--text-primary); max-width: 72ch; }
.post-body p, .post-body div { margin: 0 0 1.3em; text-align: var(--post-align); text-justify: inter-word; }
.post-body h2 { font-size: 1.48rem; font-weight: 700; color: var(--text-primary); margin: 1.8em 0 0.65em; scroll-margin-top: 88px; text-align: left; }
.post-body h3 { font-size: 1.2rem; font-weight: 600; color: var(--brand-yellow); margin: 1.5em 0 0.55em; scroll-margin-top: 88px; text-align: left; }
.post-body a { color: var(--brand-yellow); text-decoration: underline; text-underline-offset: 3px; }
.post-body ul, .post-body ol { margin: 0 0 1.3em; padding-left: 1.5em; }
.post-body li { margin-bottom: 0.45em; text-align: var(--post-align); text-justify: inter-word; }
.post-body img { border-radius: var(--radius-sm); margin: 1.4em auto; }
.post-body blockquote { margin: 1.6em 0; padding: 16px 0; border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); font-style: italic; text-align: var(--post-align); }
.bt-code-wrap { position: relative; margin: 1.4em 0; }
.post-body pre { background: #070A0F; color: #F4F6FA; border: 1px solid var(--border-color); padding: 16px 18px; border-radius: var(--radius-sm); overflow-x: auto; font-family: var(--font-mono); font-size: 13px; line-height: 1.6; text-align: left; }
.bt-copy-code-btn { position: absolute; top: 8px; right: 8px; padding: 4px 10px; font-size: 11.5px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); }
/* Custom Editor Buttons & Callouts */
.bt-cta-wrap { margin: 1.5em 0; display: flex; }
.bt-cta-wrap.is-left { justify-content: flex-start; }
.bt-cta-wrap.is-center { justify-content: center; }
.bt-cta-wrap.is-right { justify-content: flex-end; }
.bt-cta-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 24px; border-radius: 10px; font-size: 15px; font-weight: 700; text-decoration: none !important; transition: transform .15s ease, opacity .15s ease, border-color .15s ease; }
.bt-cta-btn:hover { transform: translateY(-1px); opacity: .94; }
.bt-cta-primary, .bt-cta-download { background: var(--brand-yellow); color: var(--on-accent) !important; border: 1px solid var(--brand-yellow); }
.bt-cta-outline { background: transparent; color: var(--brand-yellow) !important; border: 1.5px solid var(--brand-yellow); }
.bt-cta-dark { background: var(--bg-card); color: var(--text-primary) !important; border: 1px solid var(--border-color); }
.bt-cta-dark:hover { border-color: var(--brand-yellow); color: var(--brand-yellow) !important; }
.bt-callout { margin: 1.5em 0; padding: 16px 20px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: var(--bg-card); }
.bt-callout.is-tip { border-color: rgba(245,196,81,.45); }
.bt-callout.is-warning { border-color: rgba(248,113,113,.45); }
.bt-callout.is-info { border-color: rgba(56,189,248,.45); }
.bt-callout strong { display: block; font-size: 14.5px; color: var(--brand-yellow); margin-bottom: 6px; }
.bt-callout p { margin: 0 !important; font-size: 14.5px; color: var(--text-secondary); }

.bt-post-tags { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 28px 0 20px; padding-top: 18px; border-top: 1px solid var(--border-color); font-size: 13.5px; color: var(--text-secondary); }
.bt-post-tags a { color: var(--brand-yellow); font-weight: 600; }
.bt-share-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 16px 0; border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); }
.bt-share-btn { display: inline-flex; align-items: center; height: 36px; padding: 0 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 13px; font-weight: 500; }
.bt-share-btn:hover { border-color: var(--brand-yellow); color: var(--brand-yellow); }
.bt-author-box { margin-top: 28px; padding: 22px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); display: flex; gap: 16px; align-items: flex-start; }
.bt-author-avatar { width: 52px; height: 52px; border-radius: 50%; background: var(--brand-yellow); color: var(--on-accent); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px; flex-shrink: 0; overflow: hidden; }
.bt-author-name { font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
.bt-author-bio { font-size: 14px; color: var(--text-secondary); text-align: var(--post-align); }
.bt-related { margin-top: 36px; }
.bt-related-grid { display: grid; grid-template-columns: 1fr; gap: 16px; margin-top: 16px; }
@media (min-width: 640px) { .bt-related-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.bt-related-card { display: block; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); overflow: hidden; }
.bt-related-card:hover { border-color: var(--brand-yellow); }
.bt-related-card img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.bt-related-card h4 { padding: 12px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.bt-prevnext { margin-top: 28px; padding-top: 22px; border-top: 1px solid var(--border-color); display: grid; grid-template-columns: 1fr; gap: 12px; }
@media (min-width: 640px) { .bt-prevnext { grid-template-columns: 1fr 1fr; } }
.bt-prevnext a { display: block; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: var(--radius); background: var(--bg-card); }
.bt-prevnext a:hover { border-color: var(--brand-yellow); }
.bt-prevnext-label { display: block; font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
.bt-prevnext .is-next { text-align: right; }
.bt-comments { margin-top: 36px; padding-top: 24px; border-top: 1px solid var(--border-color); }
.bt-comments h3 { font-size: 20px; margin-bottom: 16px; }
.comment-thread ol { list-style: none; padding: 0; margin: 0; }
.comment-block { padding: 14px 0; border-bottom: 1px solid var(--border-color); }
.comment-header .user { font-weight: 700; color: var(--brand-yellow); margin-right: 8px; }
.comment-content { font-size: 14.5px; text-align: var(--post-align); }
#comment-editor { width: 100%; border: none; min-height: 220px; }

/* Newsletter */
.bt-newsletter { background: var(--bg-card); border: 1px solid color-mix(in srgb, var(--brand-yellow) 60%, var(--border-color)); border-radius: var(--radius); padding: 36px 28px; display: grid; grid-template-columns: 1fr; gap: 22px; align-items: center; }
@media (min-width: 820px) { .bt-newsletter { padding: 44px 48px; grid-template-columns: 1.15fr 0.85fr; } }
.bt-newsletter h2 { font-size: 25px; color: var(--text-primary); margin-bottom: 8px; }
.bt-newsletter p { font-size: 15px; color: var(--text-secondary); text-align: var(--post-align); }
.bt-newsletter-form { display: flex; flex-direction: column; gap: 10px; }
@media (min-width: 520px) { .bt-newsletter-form { flex-direction: row; } }
.bt-newsletter-input { flex: 1; min-width: 0; height: 46px; padding: 0 14px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: var(--bg-primary); color: var(--text-primary); font-size: 14.5px; font-family: inherit; }
.bt-newsletter-msg { font-size: 13px; color: var(--brand-yellow); margin-top: 6px; min-height: 18px; }

.bt-error-box { max-width: 600px; margin: 52px auto; text-align: center; padding: 44px 26px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); }
.bt-error-code { font-family: var(--font-mono); font-size: 14px; color: var(--brand-yellow); margin-bottom: 10px; }
.bt-status-bar { margin-bottom: 22px; padding: 14px 18px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 14px; color: var(--text-secondary); }

/* Footer */
.bt-footer { background: var(--bg-card); border-top: 1px solid var(--border-color); padding: 48px 0 26px; margin-top: 20px; }
.bt-footer-grid { display: grid; grid-template-columns: 1fr; gap: 30px; padding-bottom: 32px; border-bottom: 1px solid var(--border-color); }
@media (min-width: 768px) { .bt-footer-grid { grid-template-columns: 1.4fr 1fr 1fr; gap: 44px; } }
.bt-footer h3 { font-size: 15.5px; font-weight: 700; color: var(--brand-yellow); margin-bottom: 12px; }
.bt-footer p { font-size: 14px; color: var(--text-secondary); max-width: 380px; text-align: var(--post-align); }
.bt-footer-links { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; }
.bt-footer-links a { font-size: 14px; color: var(--text-secondary); }
.bt-footer-links a:hover { color: var(--brand-yellow); }
.bt-footer-bottom { padding-top: 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; color: var(--text-secondary); }

#bt-top-btn { position: fixed; right: 20px; bottom: 20px; width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); display: inline-flex; align-items: center; justify-content: center; opacity: 0; visibility: hidden; transform: translateY(8px); transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease; z-index: 950; }
#bt-top-btn.is-visible { opacity: 1; visibility: visible; transform: translateY(0); }
#bt-top-btn:hover { background: var(--brand-yellow); color: var(--on-accent); border-color: var(--brand-yellow); }

.bt-cookie { position: fixed; left: 16px; right: 16px; bottom: 16px; max-width: 560px; margin: 0 auto; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius); padding: 14px 18px; display: none; align-items: center; justify-content: space-between; gap: 14px; z-index: 1100; font-size: 13.5px; color: var(--text-secondary); }
.bt-cookie.is-show { display: flex; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  .bt-ticker-track { animation: none; }
}
@media print {
  .bt-header, .bt-ticker, .bt-notice, .bt-sidebar, .bt-ad-section, .bt-newsletter-section, .bt-share-row, .bt-post-tools, #bt-top-btn, #bt-progress, .bt-cookie { display: none !important; }
  .bt-layout-grid { display: block; }
  body { background: #FFFFFF; color: #000000; }
}
  ]]></b:skin>

  <b:template-skin><![CDATA[
body#layout { background: #0B0E14; font-family: Arial, sans-serif; color: #F4F6FA; }
body#layout .section { background: #121722; border: 1px dashed #F5C451; border-radius: 8px; padding: 12px; margin: 10px 0; }
body#layout .bt-header-inner { display: grid; grid-template-columns: 1fr 2fr; gap: 12px; }
body#layout .bt-layout-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; }
body#layout .bt-footer-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
  ]]></b:template-skin>
</head>

<body>
  <a class='skip-link' href='#main-content'>মূল লেখায় যান</a>
  <div id='google_translate_element'/>
  ${config.features.showReadingProgress ? `<div aria-hidden='true' id='bt-progress'/>` : ''}

  ${
    config.features.showTopNotice
      ? `<div class='bt-notice'>
    <b:section id='top-notice' maxwidgets='1' name='Top Announcement Notice' showaddelement='no'>
      <b:widget id='HTML6' locked='false' title='Top Notice Bar' type='HTML' version='2' visible='true'>
        <b:includable id='main'>
          <b:if cond='data:content'><data:content/><b:else/><span>${escXml(config.topNoticeText)}</span></b:if>
        </b:includable>
      </b:widget>
    </b:section>
  </div>`
      : ''
  }

  ${
    config.features.showTicker
      ? `<div class='bt-ticker'>
    <div class='bt-container bt-ticker-inner'>
      <span class='bt-ticker-badge'>${escXml(config.tickerLabel)}</span>
      <div class='bt-ticker-viewport'>
        <div class='bt-ticker-track'>
          ${tickerMarkup}
          ${tickerMarkup}
        </div>
      </div>
    </div>
  </div>`
      : ''
  }

  <!-- HEADER SECTION -->
  <header class='bt-header' role='banner'>
    <div class='bt-container bt-header-inner'>
      <div class='bt-brand'>
        <b:section id='header-logo' maxwidgets='1' name='Header Logo' showaddelement='no'>
          <b:widget id='Header1' locked='true' title='Header Logo' type='Header' version='2' visible='true'>
            <b:includable id='main' var='this'>
              <a class='bt-logo-link' expr:href='data:blog.homepageUrl'>
                <b:if cond='data:this.image'>
                  <img class='bt-logo-img' expr:alt='data:blog.title' expr:src='data:this.image'/>
                <b:else/>
                  ${
                    /^https?:\/\//i.test(config.logoUrl.trim())
                      ? `<img class='bt-logo-img' expr:alt='data:blog.title' src='${safeUrl(config.logoUrl)}'/><span style='margin-left:8px;'>${escXml(config.siteTitle)}</span>`
                      : `<span aria-hidden='true' class='bt-logo-mark'>B</span><span>${escXml(config.siteTitle)}</span>`
                  }
                </b:if>
              </a>
            </b:includable>
            <b:includable id='behindImageStyle'/>
            <b:includable id='description'/>
            <b:includable id='image'/>
            <b:includable id='title'/>
          </b:widget>
        </b:section>
      </div>

      <nav aria-label='প্রধান মেনু' class='bt-nav'>
        <b:section id='header-nav' maxwidgets='1' name='Header Navigation Menu' showaddelement='no'>
          <b:widget id='LinkList1' locked='false' title='Main Menu' type='LinkList' version='2' visible='true'>
            <b:widget-settings>
              <b:widget-setting name='sorting'>NONE</b:widget-setting>
${buildLinkSettings(config.navLinks)}
            </b:widget-settings>
            <b:includable id='main'>
              <ul id='bt-nav-source'>
                <b:loop values='data:links' var='link'>
                  <li><a expr:href='data:link.target'><data:link.name/></a></li>
                </b:loop>
              </ul>
            </b:includable>
            <b:includable id='content'/>
          </b:widget>
        </b:section>
      </nav>

      <div class='bt-header-actions'>
        ${
          config.features.showTranslate
            ? `<label class='sr-only' for='bt-translate-select'>ভাষা পরিবর্তন</label>
        <select aria-label='Translate Language' class='bt-lang-select notranslate' id='bt-translate-select' translate='no'>
          <option value='bn'>বাংলা</option>
          <option value='en'>English</option>
          <option value='hi'>हिन्दी</option>
          <option value='ar'>العربية</option>
          <option value='ur'>اردو</option>
          <option value='es'>Español</option>
          <option value='fr'>Français</option>
          <option value='ms'>Melayu</option>
        </select>`
            : ''
        }
        ${
          config.features.showHeaderAppBtn
            ? `<a class='bt-header-dl' href='${safeUrl(config.appDownload.apkUrl)}' rel='noopener noreferrer'>
          <svg fill='none' height='15' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.3' viewBox='0 0 24 24' width='15'><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' x2='12' y1='15' y2='3'/></svg>
          <span>${escXml(config.appDownload.buttonLabel)}</span>
        </a>`
            : ''
        }
        <button aria-label='অনুসন্ধান করুন' class='bt-icon-btn' id='bt-search-open' type='button'>
          <svg fill='none' height='18' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='18'><circle cx='11' cy='11' r='8'/><path d='m21 21-4.3-4.3'/></svg>
        </button>
        ${
          config.features.showBookmarks
            ? `<button aria-label='সংরক্ষিত পোস্ট' class='bt-icon-btn' id='bt-bm-open' type='button'>
          <svg fill='none' height='18' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='18'><path d='m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z'/></svg>
          <span class='bt-bm-count' id='bt-bm-count'>0</span>
        </button>`
            : ''
        }
        <a class='bt-admin-link' href='${safeUrl(config.adminLoginUrl || 'https://www.blogger.com')}' rel='noopener noreferrer' target='_blank' title='অ্যাডমিন লগইন (Blogger Dashboard)'>
          <svg fill='none' height='14' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='14'><rect height='11' rx='2' ry='2' width='18' x='3' y='11'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/></svg>
          <span>অ্যাডমিন</span>
        </a>
        <button aria-label='থিম পরিবর্তন' aria-pressed='true' class='bt-icon-btn' id='bt-theme-toggle' title='লাইট / ডার্ক মোড' type='button'>
          <svg class='bt-icon-sun' fill='none' height='18' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='18'><circle cx='12' cy='12' r='4'/><path d='M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'/></svg>
          <svg class='bt-icon-moon' fill='none' height='18' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='18'><path d='M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z'/></svg>
        </button>
        <button aria-controls='bt-mobile-drawer' aria-expanded='false' aria-label='মেনু খুলুন' class='bt-icon-btn bt-menu-btn' id='bt-menu-open' type='button'>
          <svg fill='none' height='20' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='20'><path d='M4 6h16M4 12h16M4 18h16'/></svg>
        </button>
      </div>
    </div>
  </header>

  <!-- Mobile Drawer -->
  <div class='bt-drawer-backdrop' id='bt-drawer-backdrop'/>
  <aside aria-hidden='true' aria-label='মোবাইল মেনু' class='bt-drawer' id='bt-mobile-drawer'>
    <div class='bt-drawer-head'>
      <span class='bt-logo-link'>${escXml(config.siteTitle)}</span>
      <button aria-label='মেনু বন্ধ করুন' class='bt-icon-btn' id='bt-menu-close' type='button'>
        <svg fill='none' height='20' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='20'><path d='M18 6 6 18M6 6l12 12'/></svg>
      </button>
    </div>
    <ul class='bt-drawer-links' id='bt-mobile-nav-list'/>
    <div style='margin-top:16px;display:grid;gap:10px;'>
      <a class='bt-btn-primary' href='${safeUrl(config.appDownload.apkUrl)}' rel='noopener noreferrer' style='width:100%;'>${escXml(config.appDownload.buttonLabel)}</a>
      <a class='bt-btn-secondary' href='${safeUrl(config.adminLoginUrl || 'https://www.blogger.com')}' rel='noopener noreferrer' style='width:100%;' target='_blank'>অ্যাডমিন লগইন</a>
    </div>
  </aside>

  <!-- Search Modal -->
  <div aria-hidden='true' aria-label='অনুসন্ধান' aria-modal='true' class='bt-search-overlay' id='bt-search-overlay' role='dialog'>
    <div class='bt-search-box'>
      <div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;'>
        <h2 style='font-size:18px;font-weight:700;'>আর্টিকেল অনুসন্ধান করুন</h2>
        <button aria-label='বন্ধ করুন' class='bt-icon-btn' id='bt-search-close' type='button'>
          <svg fill='none' height='19' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='19'><path d='M18 6 6 18M6 6l12 12'/></svg>
        </button>
      </div>
      <form action='/search' class='bt-search-form' method='get' role='search'>
        <label class='sr-only' for='bt-search-input'>অনুসন্ধান</label>
        <input class='bt-search-input' id='bt-search-input' name='q' placeholder='বিডট্যাপ অ্যাপ, রিভিউ বা টিউটোরিয়াল লিখুন...' required='required' type='search'/>
        <button class='bt-btn-primary' type='submit'>খুঁজুন</button>
      </form>
    </div>
  </div>

  <!-- Ad Slot: Below Header -->
  <div class='bt-ad-section' data-ad-wrap='true'>
    <div class='bt-container'>
      <b:section class='bt-ad-slot' id='ad-below-header' maxwidgets='1' name='Ad Slot: Below Header' showaddelement='yes'>
${adWidget('HTML10', 'Below Header AdSense Code', config.ads.belowHeader)}
      </b:section>
    </div>
  </div>

  <!-- HOMEPAGE HERO & FEATURED POST -->
  <b:if cond='data:view.isHomepage'>
    <section class='bt-hero'>
      <div class='bt-container bt-hero-grid'>
        <div>
          <b:section id='hero-spotlight' maxwidgets='1' name='Homepage Hero Content' showaddelement='no'>
            <b:widget id='HTML1' locked='false' title='Hero Introduction' type='HTML' version='2' visible='true'>
              <b:includable id='main'>
                <b:if cond='data:content'>
                  <data:content/>
                <b:else/>
                  <p class='bt-hero-kicker'>${escXml(config.heroKicker)}</p>
                  <h1 class='bt-hero-title'>${escXml(config.heroTitle)}</h1>
                  <p class='bt-hero-desc'>${escXml(config.heroDescription)}</p>
                  <div class='bt-hero-actions'>
                    <a class='bt-btn-primary' href='${safeUrl(config.appDownload.apkUrl)}' rel='noopener noreferrer'>
                      <svg fill='none' height='17' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.3' viewBox='0 0 24 24' width='17'><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' x2='12' y1='15' y2='3'/></svg>
                      <span>${escXml(config.appDownload.buttonLabel)}</span>
                    </a>
                    <a class='bt-btn-secondary' href='${safeUrl(config.heroPrimaryUrl)}'>${escXml(config.heroPrimaryCta)}</a>
                  </div>
                  <p class='bt-app-meta-line'>${escXml(config.appDownload.appName)} v${escXml(config.appDownload.version)} &#183; ${escXml(config.appDownload.size)} &#183; ${escXml(config.appDownload.osRequirement)}</p>
                </b:if>
              </b:includable>
            </b:widget>
          </b:section>
        </div>

        <div>
          <b:section id='featured-post-section' maxwidgets='1' name='Featured Post' showaddelement='no'>
            <b:widget id='FeaturedPost1' locked='false' title='নির্বাচিত পোস্ট' type='FeaturedPost' version='2' visible='true'>
              <b:widget-settings>
                <b:widget-setting name='showSnippet'>true</b:widget-setting>
                <b:widget-setting name='showPostTitle'>true</b:widget-setting>
                <b:widget-setting name='showFirstImage'>true</b:widget-setting>
                <b:widget-setting name='useMostRecentPost'>true</b:widget-setting>
              </b:widget-settings>
              <b:includable id='main' var='this'>
                <b:loop values='data:posts' var='post'>
                  <article class='bt-featured-card'>
                    <a class='bt-featured-media' expr:href='data:post.url'>
                      <b:if cond='data:post.featuredImage'>
                        <img decoding='async' expr:alt='data:post.title' expr:src='resizeImage(data:post.featuredImage, 800, &quot;16:10&quot;)' height='500' width='800'/>
                      <b:else/>
                        <img alt='নির্বাচিত পোস্ট' src='data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 800 500%22%3E%3Crect width=%22800%22 height=%22500%22 fill=%22%23121722%22/%3E%3Ccircle cx=%22400%22 cy=%22250%22 r=%2276%22 fill=%22%23F5C451%22 opacity=%220.22%22/%3E%3C/svg%3E'/>
                      </b:if>
                    </a>
                    <div class='bt-featured-body'>
                      <div class='bt-meta-line'>
                        <span class='bt-meta-cat'>নির্বাচিত</span>
                        <span aria-hidden='true'>&#183;</span>
                        <b:if cond='data:post.date'><time expr:datetime='data:post.date.iso8601'><data:post.date/></time></b:if>
                      </div>
                      <h2 class='bt-featured-title'><a expr:href='data:post.url'><data:post.title/></a></h2>
                      <p class='bt-featured-snippet'><data:post.snippets.short/></p>
                      <div style='display:flex;align-items:center;justify-content:space-between;gap:10px;'>
                        <a class='bt-read-more' expr:href='data:post.url'>বিস্তারিত পড়ুন &#8594;</a>
                        ${config.features.showBookmarks ? `<button aria-label='সংরক্ষণ করুন' class='bt-save-btn' data-bt-save='true' expr:data-title='data:post.title' expr:data-url='data:post.url' type='button'><svg fill='none' height='14' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='14'><path d='m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z'/></svg><span>সংরক্ষণ</span></button>` : ''}
                      </div>
                    </div>
                  </article>
                </b:loop>
              </b:includable>
            </b:widget>
          </b:section>
        </div>
      </div>
    </section>

    <div class='bt-ad-section' data-ad-wrap='true'>
      <div class='bt-container'>
        <b:section class='bt-ad-slot' id='ad-homepage' maxwidgets='1' name='Ad Slot: Homepage' showaddelement='yes'>
${adWidget('HTML11', 'Homepage AdSense Code', config.ads.homepage)}
        </b:section>
      </div>
    </div>
  </b:if>

  <!-- MAIN CONTENT -->
  <main class='bt-section' id='main-content' role='main'>
    <div class='bt-container'>
      <b:if cond='data:view.isError'>
        <div class='bt-error-box'>
          <p class='bt-error-code'>ত্রুটি ৪০৪</p>
          <h1 style='font-size:30px;margin-bottom:12px;'>পৃষ্ঠাটি পাওয়া যায়নি</h1>
          <p style='color:var(--text-secondary);margin-bottom:24px;'>আপনি যে লিংকটি খুঁজছেন সেটি সরানো হয়েছে বা আর নেই।</p>
          <a class='bt-btn-primary' expr:href='data:blog.homepageUrl'>হোমপেজে ফিরুন</a>
        </div>
      <b:else/>
        <div class='bt-layout-grid'>
          <div id='latest-articles'>
            <b:section id='main' maxwidgets='1' name='Blog Posts' showaddelement='no'>
              <b:widget id='Blog1' locked='true' title='Blog Posts' type='Blog' version='2' visible='true'>
                <b:includable id='main' var='this'>
                  <b:if cond='data:view.isLabelSearch'>
                    <div class='bt-status-bar'>
                      <h1 style='font-size:22px;margin-bottom:4px;color:var(--text-primary);'><data:blog.searchLabel/></h1>
                      <span><strong><data:blog.searchLabel/></strong> বিভাগের সকল পোস্ট</span>
                    </div>
                  <b:elseif cond='data:view.isSearch'/>
                    <div class='bt-status-bar'>
                      <h1 style='font-size:22px;margin-bottom:4px;color:var(--text-primary);'>অনুসন্ধানের ফলাফল</h1>
                      <span><strong><data:blog.searchQuery.escaped/></strong> দিয়ে খোঁজা হয়েছে</span>
                    </div>
                  <b:elseif cond='data:view.isArchive'/>
                    <div class='bt-status-bar'><h1 style='font-size:22px;color:var(--text-primary);'>আর্কাইভ: <data:blog.pageName/></h1></div>
                  <b:elseif cond='data:view.isHomepage'/>
                    <div class='bt-section-head'>
                      <div>
                        <h2 class='bt-section-title'>সর্বশেষ আর্টিকেল</h2>
                        <p class='bt-section-sub'>নতুন টিউটোরিয়াল, অ্যাপ রিভিউ ও প্রযুক্তি সংবাদ</p>
                      </div>
                      <a class='bt-read-more' href='/search'>সব দেখুন &#8594;</a>
                    </div>
                  </b:if>

                  <b:if cond='data:view.isMultipleItems'>
                    <b:if cond='data:posts.empty'>
                      <div class='bt-error-box' style='margin:16px 0;'>
                        <h2 style='font-size:22px;margin-bottom:10px;'>কোনো পোস্ট পাওয়া যায়নি</h2>
                        <a class='bt-btn-secondary' expr:href='data:blog.homepageUrl'>হোমপেজে ফিরুন</a>
                      </div>
                    <b:else/>
                      <div class='bt-posts-grid' id='bt-posts-grid'>
                        <b:loop values='data:posts' var='post'>
                          <article class='bt-post-card'>
                            <a class='bt-card-thumb' expr:href='data:post.url'>
                              <b:if cond='data:post.featuredImage'>
                                <img decoding='async' expr:alt='data:post.title' expr:src='resizeImage(data:post.featuredImage, 640, &quot;4:3&quot;)' height='480' loading='lazy' width='640'/>
                              <b:else/>
                                <img expr:alt='data:post.title' loading='lazy' src='data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 640 480%22%3E%3Crect width=%22640%22 height=%22480%22 fill=%22%23121722%22/%3E%3Ccircle cx=%22320%22 cy=%22240%22 r=%2254%22 fill=%22%23F5C451%22 opacity=%220.22%22/%3E%3C/svg%3E'/>
                              </b:if>
                            </a>
                            <div class='bt-card-content'>
                              <div class='bt-meta-line'>
                                <b:if cond='data:post.labels and data:post.labels.first'>
                                  <a class='bt-meta-cat' expr:href='data:post.labels.first.url'><data:post.labels.first.name/></a>
                                  <span aria-hidden='true'>&#183;</span>
                                </b:if>
                                <time expr:datetime='data:post.date.iso8601'><data:post.date/></time>
                              </div>
                              <h3 class='bt-card-title'><a expr:href='data:post.url'><data:post.title/></a></h3>
                              <p class='bt-card-excerpt'><data:post.snippets.short/></p>
                              <div class='bt-card-footer'>
                                <span><data:post.author.name/></span>
                                <div style='display:inline-flex;align-items:center;gap:10px;'>
                                  ${config.features.showBookmarks ? `<button aria-label='সংরক্ষণ করুন' class='bt-save-btn' data-bt-save='true' expr:data-title='data:post.title' expr:data-url='data:post.url' title='আর্টিকেল সংরক্ষণ করুন' type='button'><svg fill='none' height='14' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='14'><path d='m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z'/></svg></button>` : ''}
                                  <a class='bt-read-more' expr:href='data:post.url'>পড়ুন &#8594;</a>
                                </div>
                              </div>
                            </div>
                          </article>
                        </b:loop>
                      </div>

                      <b:if cond='data:olderPageUrl'>
                        <div class='bt-load-more-wrap'>
                          <button class='bt-btn-secondary' expr:data-next-url='data:olderPageUrl' id='bt-load-more' type='button'>আরও পোস্ট লোড করুন</button>
                        </div>
                      </b:if>
                      <nav aria-label='পেজিনেশন' class='bt-pager' id='blog-pager'>
                        <b:if cond='data:newerPageUrl'><a class='bt-btn-secondary' expr:href='data:newerPageUrl' rel='prev'>&#8592; নতুন পোস্ট</a><b:else/><span/></b:if>
                        <b:if cond='data:olderPageUrl'><a class='bt-btn-secondary' expr:href='data:olderPageUrl' rel='next'>পুরোনো পোস্ট &#8594;</a></b:if>
                      </nav>
                    </b:if>
                  </b:if>

                  <b:if cond='data:view.isSingleItem'>
                    <b:loop values='data:posts' var='post'>
                      <b:if cond='data:view.isPost'>
                        <script type='application/ld+json'>
                        {
                          &quot;@context&quot;: &quot;https://schema.org&quot;,
                          &quot;@type&quot;: &quot;BlogPosting&quot;,
                          &quot;inLanguage&quot;: &quot;bn-BD&quot;,
                          &quot;mainEntityOfPage&quot;: { &quot;@type&quot;: &quot;WebPage&quot;, &quot;@id&quot;: &quot;<data:post.url.canonical/>&quot; },
                          &quot;headline&quot;: &quot;<data:post.title.jsonEscaped/>&quot;,
                          &quot;description&quot;: &quot;<data:post.snippets.short.jsonEscaped/>&quot;,
                          <b:if cond='data:post.featuredImage'>&quot;image&quot;: [&quot;<data:post.featuredImage/>&quot;],</b:if>
                          &quot;datePublished&quot;: &quot;<data:post.date.iso8601/>&quot;,
                          &quot;dateModified&quot;: &quot;<data:post.lastUpdated.iso8601/>&quot;,
                          &quot;author&quot;: { &quot;@type&quot;: &quot;Person&quot;, &quot;name&quot;: &quot;<data:post.author.name.jsonEscaped/>&quot; },
                          &quot;publisher&quot;: { &quot;@type&quot;: &quot;Organization&quot;, &quot;name&quot;: &quot;<data:blog.title.jsonEscaped/>&quot; }
                        }
                        </script>
                        <script type='application/ld+json'>
                        {
                          &quot;@context&quot;: &quot;https://schema.org&quot;,
                          &quot;@type&quot;: &quot;BreadcrumbList&quot;,
                          &quot;itemListElement&quot;: [
                            { &quot;@type&quot;: &quot;ListItem&quot;, &quot;position&quot;: 1, &quot;name&quot;: &quot;হোম&quot;, &quot;item&quot;: &quot;<data:blog.homepageUrl.canonical/>&quot; }<b:if cond='data:post.labels and data:post.labels.first'>,
                            { &quot;@type&quot;: &quot;ListItem&quot;, &quot;position&quot;: 2, &quot;name&quot;: &quot;<data:post.labels.first.name.jsonEscaped/>&quot;, &quot;item&quot;: &quot;<data:post.labels.first.url.canonical/>&quot; },
                            { &quot;@type&quot;: &quot;ListItem&quot;, &quot;position&quot;: 3, &quot;name&quot;: &quot;<data:post.title.jsonEscaped/>&quot;, &quot;item&quot;: &quot;<data:post.url.canonical/>&quot; }<b:else/>,
                            { &quot;@type&quot;: &quot;ListItem&quot;, &quot;position&quot;: 2, &quot;name&quot;: &quot;<data:post.title.jsonEscaped/>&quot;, &quot;item&quot;: &quot;<data:post.url.canonical/>&quot; }</b:if>
                          ]
                        }
                        </script>
                      </b:if>

                      <article class='bt-article'>
                        ${
                          config.features.showBreadcrumbs
                            ? `<nav aria-label='ব্রেডক্রাম্ব' class='bt-breadcrumbs'>
                          <a expr:href='data:blog.homepageUrl'>হোম</a><span aria-hidden='true'>/</span>
                          <b:if cond='data:post.labels and data:post.labels.first'><a expr:href='data:post.labels.first.url'><data:post.labels.first.name/></a><span aria-hidden='true'>/</span></b:if>
                          <span><data:post.title/></span>
                        </nav>`
                            : ''
                        }
                        <header class='bt-post-header'>
                          <h1 class='bt-post-title'><data:post.title/></h1>
                          <b:if cond='data:view.isPost'>
                            <div class='bt-post-byline'>
                              <div>
                                <span>লেখক: <strong><data:post.author.name/></strong></span>
                                <span aria-hidden='true'> &#183; </span>
                                <time expr:datetime='data:post.date.iso8601'><data:post.date/></time>
                                ${config.features.showReadingTime ? `<span aria-hidden='true'> &#183; </span><span id='bt-reading-time'>পড়ার সময়</span>` : ''}
                              </div>
                              <div class='bt-post-tools'>
                                ${config.features.showFontResizer ? `<button class='bt-tool-btn' id='bt-font-dec' type='button'>A-</button><button class='bt-tool-btn' id='bt-font-inc' type='button'>A+</button>` : ''}
                                ${config.features.showBookmarks ? `<button class='bt-tool-btn' data-bt-save='true' expr:data-title='data:post.title' expr:data-url='data:post.url.canonical' id='bt-bookmark-btn' style='display:inline-flex;align-items:center;gap:5px;' type='button'><svg fill='none' height='14' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='14'><path d='m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z'/></svg><span>সংরক্ষণ</span></button>` : ''}
                              </div>
                            </div>
                          </b:if>
                        </header>

                        <b:if cond='data:view.isPost and data:post.featuredImage'>
                          <figure class='bt-post-featured-img'><img decoding='async' expr:alt='data:post.title' expr:src='resizeImage(data:post.featuredImage, 1200)' height='675' width='1200'/></figure>
                        </b:if>

                        ${
                          config.features.showToc
                            ? `<b:if cond='data:view.isPost'><div class='bt-toc' id='bt-toc' style='display:none;'><button aria-expanded='true' class='bt-toc-toggle' id='bt-toc-toggle' type='button'><span>সূচিপত্র</span><span id='bt-toc-state'>লুকান</span></button><ol class='bt-toc-list' id='bt-toc-list'/></div></b:if>`
                            : ''
                        }

                        <div class='post-body' id='post-body'><data:post.body/></div>

                        <b:if cond='data:view.isPost'>
                          <b:if cond='data:post.labels'>
                            <div class='bt-post-tags'><span>বিষয়সমূহ:</span><b:loop values='data:post.labels' var='label'><a expr:href='data:label.url' rel='tag'><data:label.name/></a></b:loop></div>
                          </b:if>
                          ${
                            config.features.showShareBar
                              ? `<div class='bt-share-row' expr:data-title='data:post.title' expr:data-url='data:post.url.canonical' id='bt-share-bar'>
                            <span style='font-size:13px;font-weight:700;color:var(--text-secondary);margin-right:4px;'>শেয়ার</span>
                            <a class='bt-share-btn' expr:href='&quot;https://www.facebook.com/sharer/sharer.php?u=&quot; + data:post.url.canonical' rel='noopener noreferrer nofollow' target='_blank'>ফেসবুক</a>
                            <a class='bt-share-btn' expr:href='&quot;https://twitter.com/intent/tweet?url=&quot; + data:post.url.canonical + &quot;&amp;text=&quot; + data:post.title.escaped' rel='noopener noreferrer nofollow' target='_blank'>এক্স</a>
                            <a class='bt-share-btn' expr:href='&quot;https://api.whatsapp.com/send?text=&quot; + data:post.title.escaped + &quot;%20&quot; + data:post.url.canonical' rel='noopener noreferrer nofollow' target='_blank'>হোয়াটসঅ্যাপ</a>
                            <button class='bt-share-btn' id='bt-copy-link' type='button'>লিংক কপি</button>
                          </div>`
                              : ''
                          }
                          ${
                            config.features.showAuthorBox
                              ? `<section class='bt-author-box'>
                            <div class='bt-author-avatar'><b:if cond='data:post.author.authorPhoto.url'><img expr:alt='data:post.author.name' expr:src='data:post.author.authorPhoto.url'/><b:else/><span>বি</span></b:if></div>
                            <div>
                              <h3 class='bt-author-name'><data:post.author.name/></h3>
                              <p class='bt-author-bio'><b:if cond='data:post.author.aboutMe'><data:post.author.aboutMe/><b:else/>${escXml(config.siteTitle)} সম্পাদকীয় দলের সদস্য।</b:if></p>
                            </div>
                          </section>`
                              : ''
                          }
                          ${
                            config.features.showRelatedPosts
                              ? `<b:if cond='data:post.labels and data:post.labels.first'><section class='bt-related' expr:data-current-url='data:post.url.canonical' expr:data-label='data:post.labels.first.name' id='bt-related-posts' style='display:none;'><h3 style='font-size:20px;font-weight:700;'>সম্পর্কিত আর্টিকেল</h3><div class='bt-related-grid' id='bt-related-grid'/></section></b:if>`
                              : ''
                          }
                          <nav aria-label='পোস্ট নেভিগেশন' class='bt-prevnext'>
                            <b:if cond='data:olderPageUrl'><a expr:href='data:olderPageUrl' rel='prev'><span class='bt-prevnext-label'>&#8592; পূর্ববর্তী পোস্ট</span><span class='bt-prevnext-title'>আগের লেখা পড়ুন</span></a><b:else/><span/></b:if>
                            <b:if cond='data:newerPageUrl'><a class='is-next' expr:href='data:newerPageUrl' rel='next'><span class='bt-prevnext-label'>পরবর্তী পোস্ট &#8594;</span><span class='bt-prevnext-title'>পরের লেখা পড়ুন</span></a></b:if>
                          </nav>
                          <section class='bt-comments' id='comments'>
                            <h3>মন্তব্য (<data:post.numberOfComments/>)</h3>
                            <b:if cond='data:post.comments'><div class='comment-thread'><ol><b:loop values='data:post.comments' var='comment'><li class='comment-block' expr:id='&quot;c&quot; + data:comment.id'><div class='comment-header'><span class='user'><data:comment.author/></span><span class='datetime'><data:comment.timestamp/></span></div><div class='comment-content'><data:comment.body/></div></li></b:loop></ol></div></b:if>
                            <b:if cond='data:post.allowNewComments'>
                              <a expr:href='data:post.commentFormIframeSrc' id='comment-editor-src' style='display:none;'/>
                              <iframe allowtransparency='true' class='blogger-iframe-colorize blogger-comment-from-post' frameborder='0' height='260' id='comment-editor' name='comment-editor' src='' width='100%'/>
                              <data:post.cmtfpIframe/>
                              <script type='text/javascript'>if (typeof BLOG_CMT_createIframe === &#39;function&#39;) { BLOG_CMT_createIframe(&#39;<data:post.appRpcRelayPath/>&#39;); }</script>
                            </b:if>
                          </section>
                        </b:if>
                      </article>
                    </b:loop>
                  </b:if>
                </b:includable>
              </b:widget>
            </b:section>

            <div aria-hidden='true' id='bt-in-article-ad-source' style='display:none;'>
              <b:section id='ad-in-article' maxwidgets='1' name='Ad Slot: In-Article' showaddelement='yes'>
${adWidget('HTML12', 'In-Article AdSense Code', config.ads.inArticle)}
              </b:section>
            </div>
          </div>

          <aside aria-label='সাইডবার' class='bt-sidebar'>
            <b:section id='sidebar' name='Sidebar Widgets' showaddelement='yes'>
              <b:widget id='BlogSearch1' locked='false' title='অনুসন্ধান' type='BlogSearch' version='2' visible='true'>
                <b:includable id='main'>
                  <div class='bt-widget'>
                    <h3 class='bt-widget-title'><data:title/></h3>
                    <form expr:action='data:blog.searchUrl' class='bt-search-form' method='get' role='search'>
                      <label class='sr-only' for='bt-sidebar-q'>অনুসন্ধান</label>
                      <input class='bt-search-input' id='bt-sidebar-q' name='q' placeholder='খুঁজুন...' type='search'/>
                      <button class='bt-btn-primary' style='padding:0 16px;height:46px;' type='submit'>যান</button>
                    </form>
                  </div>
                </b:includable>
              </b:widget>
              <b:widget id='PopularPosts1' locked='false' title='জনপ্রিয় পোস্ট' type='PopularPosts' version='2' visible='true'>
                <b:includable id='main'>
                  <div class='bt-widget'>
                    <h3 class='bt-widget-title'><data:title/></h3>
                    <div class='bt-popular-list'>
                      <b:loop values='data:posts' var='post'>
                        <article class='bt-popular-item'>
                          <a class='bt-popular-thumb' expr:href='data:post.url'>
                            <b:if cond='data:post.featuredImage'><img decoding='async' expr:alt='data:post.title' expr:src='resizeImage(data:post.featuredImage, 160, &quot;4:3&quot;)' height='60' loading='lazy' width='80'/>
                            <b:else/><img expr:alt='data:post.title' loading='lazy' src='data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 160 120%22%3E%3Crect width=%22160%22 height=%22120%22 fill=%22%23121722%22/%3E%3C/svg%3E'/></b:if>
                          </a>
                          <div><h4 class='bt-popular-title'><a expr:href='data:post.url'><data:post.title/></a></h4><p class='bt-popular-meta'><data:post.date/></p></div>
                        </article>
                      </b:loop>
                    </div>
                  </div>
                </b:includable>
              </b:widget>
${adWidget('HTML13', 'Sidebar AdSense Code', config.ads.sidebar)}
              <b:widget id='Label1' locked='false' title='বিভাগসমূহ' type='Label' version='2' visible='true'>
                <b:includable id='main'>
                  <div class='bt-widget'><h3 class='bt-widget-title'><data:title/></h3><div class='bt-label-cloud'><b:loop values='data:labels' var='label'><a expr:href='data:label.url'><data:label.name/></a></b:loop></div></div>
                </b:includable>
              </b:widget>
              <b:widget id='BlogArchive1' locked='false' title='আর্কাইভ' type='BlogArchive' version='2' visible='true'>
                <b:includable id='main'>
                  <div class='bt-widget'><h3 class='bt-widget-title'><data:title/></h3><ul class='bt-archive-list'><b:loop values='data:data' var='i'><li><a expr:href='data:i.url'><data:i.name/></a><span><data:i.post-count/></span></li></b:loop></ul></div>
                </b:includable>
              </b:widget>
            </b:section>
          </aside>
        </div>
      </b:if>
    </div>
  </main>

  <b:if cond='data:view.isHomepage'>
    ${
      config.features.showCategories
        ? `<section class='bt-section bt-section-alt'>
      <div class='bt-container'>
        <div class='bt-section-head'><div><h2 class='bt-section-title'>বিভাগ অনুযায়ী পড়ুন</h2><p class='bt-section-sub'>আপনার পছন্দের বিষয় বেছে নিয়ে সকল আর্টিকেল দেখুন</p></div></div>
        <div class='bt-cat-grid'>
          <a class='bt-cat-card' href='/search/label/Bidtaap%20App'><div><h3 class='bt-cat-name'>বিডট্যাপ অ্যাপ</h3><p class='bt-cat-desc'>রিলিজ নোট, আপডেট ও অফিসিয়াল ব্যবহারবিধি</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
          <a class='bt-cat-card' href='/search/label/App%20Reviews'><div><h3 class='bt-cat-name'>অ্যাপ রিভিউ</h3><p class='bt-cat-desc'>দৈনন্দিন মোবাইল অ্যাপের নিরপেক্ষ পর্যালোচনা</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
          <a class='bt-cat-card' href='/search/label/Technology'><div><h3 class='bt-cat-name'>প্রযুক্তি</h3><p class='bt-cat-desc'>হার্ডওয়্যার, সফটওয়্যার ও আধুনিক প্রযুক্তির বিশ্লেষণ</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
          <a class='bt-cat-card' href='/search/label/Tutorials'><div><h3 class='bt-cat-name'>টিউটোরিয়াল</h3><p class='bt-cat-desc'>সহজ বাংলায় ধাপে ধাপে হাউ-টু গাইড</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
          <a class='bt-cat-card' href='/search/label/Android%20Apps'><div><h3 class='bt-cat-name'>অ্যান্ড্রয়েড অ্যাপ</h3><p class='bt-cat-desc'>সেরা ইউটিলিটি অ্যাপ ও ফোন টিপস</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
          <a class='bt-cat-card' href='/search/label/News%20%26%20Updates'><div><h3 class='bt-cat-name'>সংবাদ ও আপডেট</h3><p class='bt-cat-desc'>গুরুত্বপূর্ণ সফটওয়্যার আপডেট ও সংবাদ</p></div><span class='bt-cat-count'>পোস্ট দেখুন &#8594;</span></a>
        </div>
      </div>
    </section>`
        : ''
    }

    ${
      config.features.showAppShowcase
        ? `<section class='bt-section' id='app-download'>
      <div class='bt-container'>
        <b:section id='bidtaap-app-showcase' maxwidgets='1' name='Featured Bidtaap App Download' showaddelement='no'>
          <b:widget id='HTML2' locked='false' title='App Download Showcase' type='HTML' version='2' visible='true'>
            <b:includable id='main'>
              <b:if cond='data:content'>
                <data:content/>
              <b:else/>
                <div class='bt-app-box'>
                  <div class='bt-app-visual'>
                    <svg aria-label='বিডট্যাপ অ্যাপ' fill='none' height='210' viewBox='0 0 220 220' width='210' xmlns='http://www.w3.org/2000/svg'>
                      <rect fill='#0B0E14' height='196' rx='24' stroke='#F5C451' stroke-width='2' width='112' x='54' y='12'/>
                      <rect fill='#1A2232' height='28' rx='6' width='84' x='68' y='34'/>
                      <rect fill='#F5C451' height='8' rx='4' width='50' x='76' y='44'/>
                      <rect fill='#1A2232' height='44' rx='8' width='84' x='68' y='74'/>
                      <rect fill='#9AA4B2' height='6' rx='3' width='56' x='78' y='90'/>
                      <rect fill='#1A2232' height='44' rx='8' width='84' x='68' y='128'/>
                      <rect fill='#F5C451' height='6' rx='3' width='48' x='78' y='144'/>
                    </svg>
                  </div>
                  <div class='bt-app-content'>
                    <p class='bt-hero-kicker'>অফিসিয়াল মোবাইল অ্যাপ</p>
                    <h2 style='font-size:28px;font-weight:700;margin-bottom:12px;'>${escXml(config.appShowcaseTitle)}</h2>
                    <p style='font-size:15px;color:var(--text-secondary);text-align:var(--post-align);'>${escXml(config.appShowcaseDesc)}</p>
                    <div class='bt-dl-row'>
                      <a class='bt-btn-primary' href='${safeUrl(config.appDownload.apkUrl)}' rel='noopener noreferrer'>
                        <svg fill='none' height='17' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.3' viewBox='0 0 24 24' width='17'><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='7 10 12 15 17 10'/><line x1='12' x2='12' y1='15' y2='3'/></svg>
                        <span>ডাউনলোড APK (v${escXml(config.appDownload.version)})</span>
                      </a>
                      <a class='bt-btn-secondary' href='${safeUrl(config.appDownload.playStoreUrl)}' rel='noopener noreferrer' target='_blank'>Google Play Store</a>
                    </div>
                    <p class='bt-app-specs'>সাইজ: ${escXml(config.appDownload.size)} &#183; প্রয়োজন: ${escXml(config.appDownload.osRequirement)}</p>
                  </div>
                </div>
              </b:if>
            </b:includable>
          </b:widget>
        </b:section>
      </div>
    </section>`
        : ''
    }

    ${
      config.features.showFaq && validFaqs.length
        ? `<section class='bt-section bt-section-alt' id='faq'>
      <div class='bt-container'>
        <div style='text-align:center;margin-bottom:28px;'>
          <h2 class='bt-section-title'>সাধারণ জিজ্ঞাসা (FAQ)</h2>
          <p class='bt-section-sub'>বিডট্যাপ ও অ্যাপ সম্পর্কিত প্রয়োজনীয় তথ্য</p>
        </div>
        <div class='bt-faq-list'>
${faqHtml}
        </div>
      </div>
    </section>`
        : ''
    }

    ${
      config.features.showNewsletter
        ? `<section class='bt-section bt-newsletter-section'>
      <div class='bt-container'>
        <b:section id='newsletter-section' maxwidgets='1' name='Newsletter Subscription' showaddelement='no'>
          <b:widget id='HTML3' locked='false' title='Newsletter Box' type='HTML' version='2' visible='true'>
            <b:includable id='main'>
              <b:if cond='data:content'>
                <data:content/>
              <b:else/>
                <div class='bt-newsletter'>
                  <div><h2>${escXml(config.newsletterTitle)}</h2><p>${escXml(config.newsletterDesc)}</p></div>
                  <div>
                    <form action='${safeUrl(config.newsletterActionUrl)}' class='bt-newsletter-form' id='bt-newsletter-form' method='post'>
                      <label class='sr-only' for='bt-newsletter-email'>ইমেইল</label>
                      <input class='bt-newsletter-input' id='bt-newsletter-email' name='email' placeholder='yourname@example.com' required='required' type='email'/>
                      <button class='bt-btn-primary' type='submit'>সাবস্ক্রাইব</button>
                    </form>
                    <p class='bt-newsletter-msg' id='bt-newsletter-msg'/>
                  </div>
                </div>
              </b:if>
            </b:includable>
          </b:widget>
        </b:section>
      </div>
    </section>`
        : ''
    }
  </b:if>

  <div class='bt-ad-section' data-ad-wrap='true'>
    <div class='bt-container'>
      <b:section class='bt-ad-slot' id='ad-footer' maxwidgets='1' name='Ad Slot: Footer' showaddelement='yes'>
${adWidget('HTML14', 'Footer AdSense Code', config.ads.footer)}
      </b:section>
    </div>
  </div>

  <!-- FOOTER -->
  <footer class='bt-footer' role='contentinfo'>
    <div class='bt-container'>
      <div class='bt-footer-grid'>
        <div>
          <b:section id='footer-about' maxwidgets='1' name='Footer About' showaddelement='no'>
            <b:widget id='HTML4' locked='false' title='About Bidtaap' type='HTML' version='2' visible='true'>
              <b:includable id='main'>
                <b:if cond='data:content'><data:content/><b:else/><h3 style='font-size:18px;'>${escXml(config.siteTitle)}</h3><p>${escXml(config.footerAbout)}</p></b:if>
              </b:includable>
            </b:widget>
          </b:section>
        </div>
        <div>
          <b:section id='footer-links' maxwidgets='1' name='Footer Legal Links' showaddelement='no'>
            <b:widget id='LinkList2' locked='false' title='গুরুত্বপূর্ণ লিংক' type='LinkList' version='2' visible='true'>
              <b:widget-settings>
                <b:widget-setting name='sorting'>NONE</b:widget-setting>
${buildLinkSettings(config.footerLinks)}
              </b:widget-settings>
              <b:includable id='main'><h3><data:title/></h3><ul class='bt-footer-links'><b:loop values='data:links' var='link'><li><a expr:href='data:link.target'><data:link.name/></a></li></b:loop></ul></b:includable>
            </b:widget>
          </b:section>
        </div>
        <div>
          <b:section id='footer-social' maxwidgets='1' name='Footer Social Links' showaddelement='no'>
            <b:widget id='LinkList3' locked='false' title='যুক্ত থাকুন' type='LinkList' version='2' visible='true'>
              <b:widget-settings>
                <b:widget-setting name='sorting'>NONE</b:widget-setting>
${buildLinkSettings(config.socialLinks)}
              </b:widget-settings>
              <b:includable id='main'><h3><data:title/></h3><ul class='bt-footer-links'><b:loop values='data:links' var='link'><li><a expr:href='data:link.target' rel='noopener noreferrer' target='_blank'><data:link.name/></a></li></b:loop></ul></b:includable>
            </b:widget>
          </b:section>
        </div>
      </div>
      <div class='bt-footer-bottom'>
        <b:section id='footer-copyright' maxwidgets='1' name='Footer Copyright' showaddelement='no'>
          <b:widget id='HTML5' locked='false' title='Copyright' type='HTML' version='2' visible='true'>
            <b:includable id='main'><b:if cond='data:content'><data:content/><b:else/><span>&#169; <span id='bt-year'>2026</span> ${escXml(config.siteTitle)}. ${escXml(config.copyrightText)}</span></b:if></b:includable>
          </b:widget>
        </b:section>
        <span><a href='${safeUrl(config.adminLoginUrl || 'https://www.blogger.com')}' rel='noopener noreferrer' target='_blank'>অ্যাডমিন লগইন</a> &#183; <a href='/sitemap.xml'>সাইটম্যাপ</a> &#183; <a href='${safeUrl(cleanDomain)}'>${escXml(cleanDomain.replace(/^https?:\/\//, ''))}</a></span>
      </div>
    </div>
  </footer>

  ${config.features.showBackToTop ? `<button aria-label='উপরে যান' id='bt-top-btn' type='button'><svg fill='none' height='19' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.2' viewBox='0 0 24 24' width='19'><path d='m18 15-6-6-6 6'/></svg></button>` : ''}
  ${config.features.showCookieBanner ? `<div class='bt-cookie' id='bt-cookie'><span>সেরা পড়ার অভিজ্ঞতার জন্য এই সাইটে কুকি ব্যবহার করা হয়।</span><button class='bt-btn-primary' id='bt-cookie-ok' style='height:34px;padding:0 14px;font-size:12.5px;' type='button'>ঠিক আছে</button></div>` : ''}

  <div aria-hidden='true' class='bt-search-overlay' id='bt-bm-overlay' role='dialog'>
    <div class='bt-search-box'>
      <div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;'><h2 style='font-size:18px;font-weight:700;'>সংরক্ষিত পোস্টসমূহ</h2><button aria-label='বন্ধ করুন' class='bt-icon-btn' id='bt-bm-close' type='button'><svg fill='none' height='19' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 24 24' width='19'><path d='M18 6 6 18M6 6l12 12'/></svg></button></div>
      <div id='bt-bm-list' style='display:grid;gap:10px;font-size:14px;color:var(--text-secondary);'/>
    </div>
  </div>

  <!-- VANILLA JS + GOOGLE TRANSLATE BRIDGE (XML-Safe CDATA, Error-Isolated & Delegated) -->
  <script type='text/javascript'>//<![CDATA[
  function googleTranslateElementInit() {
    if (window.google && window.google.translate) {
      new google.translate.TranslateElement({
        pageLanguage: 'bn',
        includedLanguages: 'bn,en,hi,ar,ur,es,fr,ms',
        autoDisplay: false
      }, 'google_translate_element');
    }
  }
  (function () {
    'use strict';
    var IN_ARTICLE_P = ${Math.max(1, Math.min(8, config.inArticleAdParagraph))};
    var COPY_CODE_ON = ${config.features.showCopyCode ? 'true' : 'false'};
    var TRANSLATE_ON = ${config.features.showTranslate ? 'true' : 'false'};
    var memStore = {};

    function safeRun(fn) { try { fn(); } catch (e) {} }
    function readStore(key, fallback) {
      try {
        var v = window.localStorage.getItem(key);
        if (v !== null && v !== undefined) return v;
      } catch (e) {}
      return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : fallback;
    }
    function writeStore(key, val) {
      memStore[key] = val;
      try { window.localStorage.setItem(key, val); } catch (e) {}
    }
    function closestEl(node, sel) {
      var cur = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
      while (cur && cur.nodeType === 1) {
        if (cur.matches && cur.matches(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    function sanitizeHref(raw) {
      var u = String(raw || '').trim();
      if (/^https?:\\/\\//i.test(u) || (u.charAt(0) === '/' && u.charAt(1) !== '/')) return u;
      return '';
    }

    safeRun(function () {
      var yearEl = document.getElementById('bt-year');
      if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }
    });

    /* Theme Mode Helpers (Zero-Fail Dark/Light Toggle) */
    function applyThemeState(isDark) {
      var root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.setAttribute('data-theme', isDark ? 'dark' : 'light');
      writeStore('bidtaap-theme', isDark ? 'dark' : 'light');
      var tBtn = document.getElementById('bt-theme-toggle');
      if (tBtn) {
        tBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        tBtn.setAttribute('title', isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন');
      }
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', isDark ? '${escXml(config.colors.bgPrimary)}' : '#F5F7FA');
      }
    }
    safeRun(function () {
      var savedTheme = readStore('bidtaap-theme', '');
      if (savedTheme === 'light') applyThemeState(false);
      else if (savedTheme === 'dark') applyThemeState(true);
      else applyThemeState(document.documentElement.classList.contains('dark'));
    });

    /* Bookmark / Save Article Helpers (Works on Homepage Cards, Single Post & AJAX Load More) */
    var BM_KEY = 'bidtaap-bookmarks';
    function normalizeBmUrl(raw) {
      var s = sanitizeHref(raw || window.location.href);
      return s || window.location.href.split('#')[0];
    }
    function getBookmarks() {
      try {
        var parsed = JSON.parse(readStore(BM_KEY, '[]'));
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(function (x) { return x && typeof x.url === 'string' && sanitizeHref(x.url); });
      } catch (e) { return []; }
    }
    function saveBookmarks(list) {
      writeStore(BM_KEY, JSON.stringify(list));
    }
    function syncSaveButtons() {
      var list = getBookmarks();
      var map = {};
      for (var i = 0; i < list.length; i++) { map[list[i].url] = true; }
      var btns = document.querySelectorAll('[data-bt-save="true"], #bt-bookmark-btn');
      for (var b = 0; b < btns.length; b++) {
        var btn = btns[b];
        var u = normalizeBmUrl(btn.getAttribute('data-url'));
        var saved = !!map[u];
        btn.classList.toggle('is-saved', saved);
        btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
        var lbl = btn.querySelector('span');
        if (lbl) lbl.textContent = saved ? 'সংরক্ষিত' : 'সংরক্ষণ';
        else if (btn.id === 'bt-bookmark-btn') btn.textContent = saved ? 'সংরক্ষিত' : 'সংরক্ষণ';
      }
    }
    function updateBmUI() {
      var list = getBookmarks();
      var cnt = document.getElementById('bt-bm-count');
      if (cnt) {
        cnt.textContent = String(list.length);
        cnt.classList.toggle('is-show', list.length > 0);
      }
      var el = document.getElementById('bt-bm-list');
      if (el) {
        el.innerHTML = '';
        if (!list.length) {
          var empty = document.createElement('p');
          empty.style.margin = '0';
          empty.textContent = 'এখনো কোনো পোস্ট সংরক্ষণ করা হয়নি। পোস্ট কার্ড বা আর্টিকেলের সংরক্ষণ বাটনে ক্লিক করুন।';
          el.appendChild(empty);
        } else {
          for (var i = 0; i < list.length; i++) {
            var item = list[i];
            var href = sanitizeHref(item.url);
            if (!href) continue;
            var row = document.createElement('div');
            row.className = 'bt-bm-row';
            var a = document.createElement('a');
            a.href = href;
            a.textContent = String(item.title || href);
            var rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'bt-bm-remove';
            rm.setAttribute('aria-label', 'মুছে ফেলুন');
            rm.setAttribute('data-bt-bm-remove', href);
            rm.textContent = '\u00d7';
            row.appendChild(a);
            row.appendChild(rm);
            el.appendChild(row);
          }
        }
      }
      syncSaveButtons();
    }
    safeRun(updateBmUI);

    /* Drawer & Search Helpers */
    function setDrawer(open) {
      var drawer = document.getElementById('bt-mobile-drawer');
      var backdrop = document.getElementById('bt-drawer-backdrop');
      var openMenu = document.getElementById('bt-menu-open');
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (openMenu) openMenu.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function setSearch(open) {
      var sOverlay = document.getElementById('bt-search-overlay');
      var sInput = document.getElementById('bt-search-input');
      if (!sOverlay) return;
      sOverlay.classList.toggle('is-open', open);
      sOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open && sInput) setTimeout(function () { sInput.focus(); }, 60);
    }
    function setBmModal(open) {
      var bmOverlay = document.getElementById('bt-bm-overlay');
      if (!bmOverlay) return;
      bmOverlay.classList.toggle('is-open', open);
      bmOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) updateBmUI();
    }

    /* Delegated Global Click Handler (Never breaks on AJAX or dynamic Blogger DOM) */
    document.addEventListener('click', function (e) {
      safeRun(function () {
        var target = e.target;
        if (closestEl(target, '#bt-theme-toggle')) {
          e.preventDefault();
          applyThemeState(!document.documentElement.classList.contains('dark'));
          return;
        }
        var saveBtn = closestEl(target, '[data-bt-save="true"], #bt-bookmark-btn');
        if (saveBtn) {
          e.preventDefault();
          e.stopPropagation();
          var u = normalizeBmUrl(saveBtn.getAttribute('data-url'));
          var card = closestEl(saveBtn, 'article');
          var cardTitleEl = card ? card.querySelector('h1, h2, h3') : null;
          var t = saveBtn.getAttribute('data-title') || (cardTitleEl ? cardTitleEl.textContent.trim() : document.title);
          var list = getBookmarks();
          var has = list.some(function (x) { return x.url === u; });
          list = has ? list.filter(function (x) { return x.url !== u; }) : [{ url: u, title: t }].concat(list);
          saveBookmarks(list);
          updateBmUI();
          return;
        }
        var rmBtn = closestEl(target, '[data-bt-bm-remove]');
        if (rmBtn) {
          e.preventDefault();
          var ru = rmBtn.getAttribute('data-bt-bm-remove');
          saveBookmarks(getBookmarks().filter(function (x) { return x.url !== ru; }));
          updateBmUI();
          return;
        }
        if (closestEl(target, '#bt-bm-open')) { e.preventDefault(); setBmModal(true); return; }
        if (closestEl(target, '#bt-bm-close')) { e.preventDefault(); setBmModal(false); return; }
        if (target && target.id === 'bt-bm-overlay') { setBmModal(false); return; }
        if (closestEl(target, '#bt-search-open')) { e.preventDefault(); setSearch(true); return; }
        if (closestEl(target, '#bt-search-close')) { e.preventDefault(); setSearch(false); return; }
        if (target && target.id === 'bt-search-overlay') { setSearch(false); return; }
        if (closestEl(target, '#bt-menu-open')) { e.preventDefault(); setDrawer(true); return; }
        if (closestEl(target, '#bt-menu-close')) { e.preventDefault(); setDrawer(false); return; }
        if (target && target.id === 'bt-drawer-backdrop') { setDrawer(false); return; }
        if (closestEl(target, '#bt-top-btn')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        if (closestEl(target, '#bt-cookie-ok')) {
          writeStore('bidtaap-cookie-ok', '1');
          var cb = document.getElementById('bt-cookie');
          if (cb) cb.classList.remove('is-show');
          return;
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setDrawer(false);
        setSearch(false);
        setBmModal(false);
      }
    });

    safeRun(function () {
      var navSource = document.getElementById('bt-nav-source');
      var mobileList = document.getElementById('bt-mobile-nav-list');
      if (navSource && mobileList) {
        var links = navSource.querySelectorAll('a');
        for (var i = 0; i < links.length; i++) {
          var li = document.createElement('li');
          li.appendChild(links[i].cloneNode(true));
          mobileList.appendChild(li);
        }
      }
    });

    /* Full-Site & All-Articles Google Translate Bridge (Cookie + Polling + RTL) */
    function setGoogTransCookie(lang) {
      var val = lang && lang !== 'bn' ? '/bn/' + lang : '';
      var exp = lang && lang !== 'bn' ? '' : '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      var host = window.location.hostname || '';
      var root = host.split('.').slice(-2).join('.');
      document.cookie = 'googtrans=' + val + '; path=/' + exp;
      if (host && host.indexOf('.') > -1) {
        document.cookie = 'googtrans=' + val + '; path=/; domain=.' + host + exp;
        document.cookie = 'googtrans=' + val + '; path=/; domain=.' + root + exp;
      }
    }
    function setDirForLang(lang) {
      var rtl = (lang === 'ar' || lang === 'ur');
      document.documentElement.setAttribute('lang', lang || 'bn');
      document.documentElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    }
    var gtLoaded = false;
    var gtAppliedOnce = false;
    function loadGT(cb) {
      if (gtLoaded) { if (cb) cb(); return; }
      gtLoaded = true;
      var s = document.createElement('script');
      s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      s.async = true;
      s.onload = function () { if (cb) cb(); };
      document.body.appendChild(s);
    }
    function applyLang(lang, tries) {
      var attempt = tries || 0;
      setDirForLang(lang);
      var combo = document.querySelector('.goog-te-combo');
      if (combo) {
        if (combo.value !== lang) {
          combo.value = lang;
          combo.dispatchEvent(new Event('change'));
        } else if (gtAppliedOnce && lang !== 'bn') {
          combo.value = 'bn';
          combo.dispatchEvent(new Event('change'));
          setTimeout(function () {
            combo.value = lang;
            combo.dispatchEvent(new Event('change'));
          }, 80);
        }
        gtAppliedOnce = (lang !== 'bn');
        writeStore('bidtaap-lang', lang);
        return;
      }
      if (attempt < 30) {
        setTimeout(function () { applyLang(lang, attempt + 1); }, 200);
      }
    }
    window.btRetranslate = function () {
      if (!TRANSLATE_ON) return;
      var cur = readStore('bidtaap-lang', 'bn');
      if (cur && cur !== 'bn') { loadGT(function () { applyLang(cur, 0); }); }
    };
    safeRun(function () {
      if (!TRANSLATE_ON) return;
      var langSelect = document.getElementById('bt-translate-select');
      var savedLang = readStore('bidtaap-lang', 'bn');
      if (langSelect) {
        if (savedLang && savedLang !== 'bn') {
          langSelect.value = savedLang;
          setGoogTransCookie(savedLang);
          setDirForLang(savedLang);
          loadGT(function () { applyLang(savedLang, 0); });
        }
        langSelect.addEventListener('change', function () {
          var chosen = langSelect.value;
          writeStore('bidtaap-lang', chosen);
          if (chosen === 'bn') {
            setGoogTransCookie('bn');
            setDirForLang('bn');
            if (gtAppliedOnce || document.documentElement.classList.contains('translated-ltr') || document.documentElement.classList.contains('translated-rtl')) {
              window.location.reload();
            }
            return;
          }
          setGoogTransCookie(chosen);
          loadGT(function () { applyLang(chosen, 0); });
        });
      }
    });

    safeRun(function () {
      var progressBar = document.getElementById('bt-progress');
      var topBtn = document.getElementById('bt-top-btn');
      window.addEventListener('scroll', function () {
        var d = document.documentElement, top = window.scrollY || d.scrollTop, max = d.scrollHeight - d.clientHeight;
        if (progressBar && max > 0) progressBar.style.transform = 'scaleX(' + Math.min(1, top / max).toFixed(4) + ')';
        if (topBtn) topBtn.classList.toggle('is-visible', top > 400);
      }, { passive: true });
    });

    safeRun(function () {
      var cookieBox = document.getElementById('bt-cookie');
      if (cookieBox && readStore('bidtaap-cookie-ok', '0') !== '1') {
        cookieBox.classList.add('is-show');
      }
    });

    safeRun(function () {
      var adWraps = document.querySelectorAll('[data-ad-wrap="true"]');
      for (var a = 0; a < adWraps.length; a++) {
        if ((adWraps[a].textContent || '').trim() === '' && !adWraps[a].querySelector('ins, iframe, img')) {
          adWraps[a].classList.add('is-empty');
        }
      }
    });

    safeRun(function () {
      var postBody = document.getElementById('post-body');
      if (!postBody) return;
      var rtEl = document.getElementById('bt-reading-time');
      if (rtEl) {
        var words = (postBody.textContent || '').trim().split(/\\s+/).filter(Boolean).length;
        rtEl.textContent = Math.max(1, Math.ceil(words / 180)) + ' মিনিট পাঠ';
      }
      var curSize = ${config.bodyFontSize};
      var fDec = document.getElementById('bt-font-dec'), fInc = document.getElementById('bt-font-inc');
      if (fDec) fDec.addEventListener('click', function () { curSize = Math.max(14, curSize - 1); postBody.style.fontSize = curSize + 'px'; });
      if (fInc) fInc.addEventListener('click', function () { curSize = Math.min(24, curSize + 1); postBody.style.fontSize = curSize + 'px'; });

      var headings = postBody.querySelectorAll('h2, h3'), tocBox = document.getElementById('bt-toc'), tocList = document.getElementById('bt-toc-list');
      if (headings.length >= 2 && tocBox && tocList) {
        for (var h = 0; h < headings.length; h++) {
          var el = headings[h], txt = (el.textContent || '').trim();
          if (!txt) continue;
          if (!el.id) el.id = 'sec-' + (h + 1);
          var item = document.createElement('li');
          if (el.tagName.toLowerCase() === 'h3') item.className = 'is-h3';
          var anchor = document.createElement('a'); anchor.href = '#' + el.id; anchor.textContent = txt;
          item.appendChild(anchor); tocList.appendChild(item);
        }
        tocBox.style.display = 'block';
        var tocTgl = document.getElementById('bt-toc-toggle'), tocSt = document.getElementById('bt-toc-state');
        if (tocTgl) tocTgl.addEventListener('click', function () { var c = tocList.classList.toggle('is-collapsed'); if (tocSt) tocSt.textContent = c ? 'দেখুন' : 'লুকান'; });
      }

      if (COPY_CODE_ON) {
        var pres = postBody.querySelectorAll('pre');
        for (var p = 0; p < pres.length; p++) {
          (function (pre) {
            var wrap = document.createElement('div'); wrap.className = 'bt-code-wrap notranslate'; wrap.setAttribute('translate', 'no');
            pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
            var btn = document.createElement('button'); btn.className = 'bt-copy-code-btn'; btn.type = 'button'; btn.textContent = 'কপি';
            btn.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent || '').then(function () { btn.textContent = 'কপি হয়েছে'; setTimeout(function () { btn.textContent = 'কপি'; }, 1800); }); });
            wrap.appendChild(btn);
          })(pres[p]);
        }
      }

      var adSrc = document.getElementById('bt-in-article-ad-source');
      if (adSrc && ((adSrc.textContent || '').trim() !== '' || adSrc.querySelector('ins, iframe'))) {
        var paras = [];
        for (var k = 0; k < postBody.children.length; k++) {
          if (postBody.children[k].tagName === 'P') paras.push(postBody.children[k]);
        }
        var idxTarget = Math.min(paras.length - 1, IN_ARTICLE_P - 1);
        if (idxTarget >= 0 && paras[idxTarget]) {
          var adWrap = document.createElement('div'); adWrap.style.margin = '24px 0'; adWrap.innerHTML = adSrc.innerHTML;
          paras[idxTarget].parentNode.insertBefore(adWrap, paras[idxTarget].nextSibling);
        }
      }
    });

    safeRun(function () {
      var copyBtn = document.getElementById('bt-copy-link'), shareBar = document.getElementById('bt-share-bar');
      if (copyBtn && shareBar) copyBtn.addEventListener('click', function () {
        var u = shareBar.getAttribute('data-url') || window.location.href;
        if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { copyBtn.textContent = 'কপি হয়েছে'; setTimeout(function () { copyBtn.textContent = 'লিংক কপি'; }, 2000); });
      });
      var nlForm = document.getElementById('bt-newsletter-form'), nlMsg = document.getElementById('bt-newsletter-msg');
      if (nlForm && nlMsg) nlForm.addEventListener('submit', function (e) {
        var act = nlForm.getAttribute('action') || '#';
        if (act === '#' || act === '') { e.preventDefault(); nlMsg.textContent = 'অ্যাডমিন প্যানেল থেকে নিউজলেটার অ্যাকশন URL যুক্ত করুন।'; }
      });
    });

    /* AJAX Load More Pagination */
    safeRun(function () {
      var loadBtn = document.getElementById('bt-load-more');
      var postsGrid = document.getElementById('bt-posts-grid');
      if (loadBtn && postsGrid) {
        loadBtn.addEventListener('click', function () {
          var nextUrl = loadBtn.getAttribute('data-next-url');
          if (!nextUrl) { loadBtn.style.display = 'none'; return; }
          loadBtn.disabled = true;
          loadBtn.textContent = 'লোড হচ্ছে...';
          fetch(nextUrl, { credentials: 'same-origin' })
            .then(function (r) { return r.text(); })
            .then(function (html) {
              var doc = new DOMParser().parseFromString(html, 'text/html');
              var newCards = doc.querySelectorAll('#bt-posts-grid .bt-post-card');
              for (var c = 0; c < newCards.length; c++) { postsGrid.appendChild(newCards[c]); }
              syncSaveButtons();
              if (typeof window.btRetranslate === 'function') { setTimeout(window.btRetranslate, 120); }
              var nextBtn = doc.getElementById('bt-load-more');
              var newNext = nextBtn ? nextBtn.getAttribute('data-next-url') : '';
              if (newNext) {
                loadBtn.setAttribute('data-next-url', newNext);
                loadBtn.disabled = false;
                loadBtn.textContent = 'আরও পোস্ট লোড করুন';
              } else {
                loadBtn.style.display = 'none';
              }
            })
            .catch(function () { window.location.href = nextUrl; });
        });
      }
    });

    /* Related Posts via Blogger JSON Feed */
    safeRun(function () {
      var relWrap = document.getElementById('bt-related-posts');
      var relGrid = document.getElementById('bt-related-grid');
      if (!relWrap || !relGrid) return;
      var label = relWrap.getAttribute('data-label') || '';
      var currentUrl = relWrap.getAttribute('data-current-url') || window.location.href;
      if (!label) return;
      var feedUrl = '/feeds/posts/default/-/' + encodeURIComponent(label) + '?alt=json&max-results=4';
      fetch(feedUrl, { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var entries = (data.feed && data.feed.entry) ? data.feed.entry : [];
          var shown = 0;
          for (var eIdx = 0; eIdx < entries.length && shown < 3; eIdx++) {
            var entry = entries[eIdx];
            var href = '';
            var eLinks = entry.link || [];
            for (var lIdx = 0; lIdx < eLinks.length; lIdx++) {
              if (eLinks[lIdx].rel === 'alternate') { href = sanitizeHref(eLinks[lIdx].href); break; }
            }
            if (!href || href === currentUrl) continue;
            var title = (entry.title && entry.title.$t) ? entry.title.$t : '';
            var thumb = entry.media$thumbnail ? sanitizeHref(entry.media$thumbnail.url.replace(/\\/s\\d+(-c)?\\//, '/w480-h300-p/')) : '';
            var card = document.createElement('a');
            card.className = 'bt-related-card';
            card.href = href;
            if (thumb) {
              var img = document.createElement('img');
              img.src = thumb; img.alt = title; img.loading = 'lazy';
              card.appendChild(img);
            }
            var h4 = document.createElement('h4');
            h4.textContent = title;
            card.appendChild(h4);
            relGrid.appendChild(card);
            shown++;
          }
          if (shown > 0) {
            relWrap.style.display = 'block';
            if (typeof window.btRetranslate === 'function') { setTimeout(window.btRetranslate, 120); }
          }
        })
        .catch(function () {});
    });
  })();
  //]]></script>
${customFooterBlock}</body>
</html>
`;
}
