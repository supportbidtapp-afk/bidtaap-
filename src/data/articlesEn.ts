import { type ArticleCategory } from './articles';

export interface TranslatedArticleText {
  title: string;
  excerpt: string;
  categoryLabel: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  imageAlt: string;
  sections: Record<
    string,
    {
      heading: string;
      paragraphs: string[];
      bullets?: string[];
      quote?: string;
    }
  >;
}

export const CATEGORIES_EN: Record<ArticleCategory, { name: string; description: string }> = {
  'Bidtaap App': {
    name: 'Bidtaap App',
    description: 'New releases, updates, and official usage guides',
  },
  'App Reviews': {
    name: 'App Reviews',
    description: 'Unbiased reviews of essential daily mobile apps',
  },
  Technology: {
    name: 'Technology',
    description: 'Analysis of hardware, software, and modern tech',
  },
  Tutorials: {
    name: 'Tutorials',
    description: 'Clear step-by-step how-to guides and checklists',
  },
  'Android Apps': {
    name: 'Android Apps',
    description: 'Top utility apps, settings, and phone tips',
  },
  'News & Updates': {
    name: 'News & Updates',
    description: 'Important software updates and technology news',
  },
};

export const ARTICLES_EN: Record<string, TranslatedArticleText> = {
  'bidtaap-workspace-update': {
    title: 'Bidtaap App Latest Update: Setup Process & Key Changes',
    excerpt:
      'A complete guide covering what changed in the new version, how to organize notification settings, and how to set up your workspace faster. Every step is explained simply for both new and returning users.',
    categoryLabel: 'Bidtaap App',
    authorName: 'Ariful Islam',
    authorRole: 'Chief Editor',
    authorBio:
      'Writes regularly about Android software, mobile workflows, and practical technology guides.',
    publishedAt: 'Dec 20, 2026',
    updatedAt: 'Dec 21, 2026',
    readTime: '6 min read',
    imageAlt: 'Clean laptop and smartphone tech setup on a stone desk',
    sections: {
      'release-overview': {
        heading: 'Quick Overview of the New Update',
        paragraphs: [
          'Instead of introducing a complicated redesign, the latest Bidtaap App update focuses on everyday speed and stability. Even on mid-range Android devices, the app now launches faster and keeps frequently opened sections cached safely for offline reading.',
          'Before changing any preferences, confirm your version number inside the Settings menu and adjust automatic sync according to your mobile data needs.',
        ],
      },
      'interface-refinements': {
        heading: 'Key Interface Improvements',
        paragraphs: [
          'Navigation labels have been shortened and clarified so text stays crisp on compact screens. Primary buttons now sit comfortably within thumb reach, reducing accidental taps during one-handed reading.',
        ],
        bullets: [
          'Text contrast has been sharpened across both dark and light reading modes.',
          'Notification controls are now grouped by priority instead of scattered toggles.',
          'Upgraded search filters make recent lookups much easier to reopen.',
        ],
      },
      'step-by-step-setup': {
        heading: 'Step-by-Step Setup Checklist',
        paragraphs: [
          'Start by opening Profile Settings and enabling security protections. Then choose which updates should arrive immediately and which belong in the daily digest. Keeping backups active ensures your saved lists stay safe when switching devices.',
        ],
        quote:
          'Turning off unnecessary alerts on day one makes the entire app feel calmer, faster, and far more useful.',
      },
      'battery-storage': {
        heading: 'Battery & Storage Maintenance Tips',
        paragraphs: [
          'If you regularly cache articles and thumbnail images, clear the temporary image cache from the Storage tab at least once a month. Your bookmarks and personal preferences remain untouched while freeing up space and preserving speed.',
        ],
      },
    },
  },
  'android-battery-utilities': {
    title: '5 Lightweight Android Utility Apps Worth Using in 2026',
    excerpt:
      'Skip bloated tools with these five fast, verified Android utilities for document scanning, clipboard history, battery tracking, and quick backups.',
    categoryLabel: 'Android Apps',
    authorName: 'Nadia Sultana',
    authorRole: 'Mobile Review Editor',
    authorBio:
      'Tests app speed, battery drain, and security across budget and flagship Android smartphones.',
    publishedAt: 'Dec 17, 2026',
    updatedAt: 'Dec 18, 2026',
    readTime: '5 min read',
    imageAlt: 'Two Android smartphones, earbuds, and a notebook on a marble table',
    sections: {
      'why-lightweight': {
        heading: 'Why Lightweight Apps Still Matter',
        paragraphs: [
          'Even though modern smartphones ship with generous RAM and storage, inefficient background apps quietly drain standby battery and slow down camera startup. Choosing lightweight tools with minimal permissions keeps your phone responsive.',
        ],
      },
      'testing-criteria': {
        heading: 'How We Tested Every App',
        paragraphs: [
          'Every app on this list was tested for 14 consecutive days across two daily Android phones. We tracked battery usage, cold launch times, offline reliability, and ad intrusiveness.',
        ],
        bullets: [
          'Download size stays under 30 MB.',
          'Zero disruptive full-screen ads during core tasks.',
          'Simple export options for notes and scanned documents.',
        ],
      },
    },
  },
  'browser-workflow-guide': {
    title: 'How to Build a Clean Browser Setup for Faster Reading & Research',
    excerpt:
      'Cut down tab clutter using simple shortcuts, reading mode, and organized bookmark folders across both mobile and desktop browsers.',
    categoryLabel: 'Tutorials',
    authorName: 'Tanvir Ahmed',
    authorRole: 'Tutorial Writer',
    authorBio:
      'Writes clear, practical tutorials covering web tools, browser workflows, and digital productivity.',
    publishedAt: 'Dec 13, 2026',
    updatedAt: 'Dec 13, 2026',
    readTime: '7 min read',
    imageAlt: 'Laptop, desk lamp, and notebook on a minimal wooden desk',
    sections: {
      'fewer-extensions': {
        heading: 'Trim Unnecessary Extensions',
        paragraphs: [
          'Every installed browser extension consumes extra memory across every open tab. Audit your extensions once every quarter and remove anything you have not used in the past 30 days.',
        ],
      },
      'group-tabs': {
        heading: 'Group Tabs by Purpose',
        paragraphs: [
          'Instead of leaving 40 tabs open together, create three simple groups: Reading, Reference, and Active Work. Closing finished groups at the end of the day lets you start fresh tomorrow.',
        ],
      },
    },
  },
  'display-glass-hardware': {
    title: 'Why Anti-Reflective Displays Are Rising in Mid-Range Phones',
    excerpt:
      'Looking past peak brightness numbers to see how anti-reflective screen coatings transform outdoor readability.',
    categoryLabel: 'Technology',
    authorName: 'Sabrina Chowdhury',
    authorRole: 'Technology Reporter',
    authorBio:
      'Covers mobile hardware, display engineering, and modern connectivity standards.',
    publishedAt: 'Dec 9, 2026',
    updatedAt: 'Dec 10, 2026',
    readTime: '4 min read',
    imageAlt: 'Macro photograph of deep blue aluminum fins and optical glass blocks',
    sections: {
      'beyond-nits': {
        heading: 'Real-World Clarity Beyond Peak Nits',
        paragraphs: [
          'High peak brightness figures look impressive on spec sheets, yet they usually apply to only a tiny portion of the screen. Cutting glare and reflections lets you read clearly outdoors while consuming noticeably less battery.',
        ],
      },
    },
  },
  'digital-privacy-checklist': {
    title: 'Essential Digital Privacy Settings to Check Before the New Year',
    excerpt:
      'A focused 15-minute checklist for auditing app permissions, saved passwords, passkey backups, and old third-party logins.',
    categoryLabel: 'Tutorials',
    authorName: 'Ariful Islam',
    authorRole: 'Chief Editor',
    authorBio:
      'Writes regularly about Android software, mobile workflows, and practical technology guides.',
    publishedAt: 'Dec 5, 2026',
    updatedAt: 'Dec 5, 2026',
    readTime: '5 min read',
    imageAlt: 'Digital tablet, stylus, and grid paper on a concrete surface',
    sections: {
      'revoke-access': {
        heading: 'Revoke Old Third-Party Connections',
        paragraphs: [
          'Visit your primary account security dashboard and review apps granted sign-in access more than a year ago. Removing unused connections immediately strengthens account safety without disrupting your daily routine.',
        ],
      },
    },
  },
  'offline-reading-review': {
    title: 'App Review: Comparing the Best Offline Reading & Note-Taking Apps',
    excerpt:
      'A hands-on comparison of four popular reading and note apps evaluated on sync speed, typography clarity, search, and export freedom.',
    categoryLabel: 'App Reviews',
    authorName: 'Nadia Sultana',
    authorRole: 'Mobile Review Editor',
    authorBio:
      'Tests app speed, battery drain, and security across budget and flagship Android smartphones.',
    publishedAt: 'Dec 2, 2026',
    updatedAt: 'Dec 3, 2026',
    readTime: '6 min read',
    imageAlt: 'Laptop displaying a blue geometric screen on a minimal desk',
    sections: {
      'export-freedom': {
        heading: 'Why Export Freedom Matters',
        paragraphs: [
          'Being able to export long-term notes and saved articles as standard Markdown or HTML at any time is essential. It makes switching phones or moving to another platform effortless in the future.',
        ],
      },
    },
  },
  'mobile-updates-digest': {
    title: 'Monthly Tech Digest: Key Android, Browser & Cloud Updates',
    excerpt:
      'A quick summary of the most important security patches, storage policies, and accessibility improvements released over the past 30 days.',
    categoryLabel: 'News & Updates',
    authorName: 'Sabrina Chowdhury',
    authorRole: 'Technology Reporter',
    authorBio:
      'Covers mobile hardware, display engineering, and modern connectivity standards.',
    publishedAt: 'Nov 28, 2026',
    updatedAt: 'Nov 28, 2026',
    readTime: '4 min read',
    imageAlt: 'Blue aluminum cooling fins and optical glass block',
    sections: {
      'digest-highlights': {
        heading: 'Updates You Should Install Right Away',
        paragraphs: [
          'This month’s security patches focus primarily on browser PDF viewers and Bluetooth connection stability. If automatic updates are disabled, install them manually while connected to Wi-Fi.',
        ],
      },
    },
  },
  'bidtaap-mobile-tips': {
    title: '7 Time-Saving Tips for Everyday Bidtaap Users',
    excerpt:
      'Save several minutes every day using fast search, bookmark lists, and custom categories.',
    categoryLabel: 'Bidtaap App',
    authorName: 'Tanvir Ahmed',
    authorRole: 'Tutorial Writer',
    authorBio:
      'Writes clear, practical tutorials covering web tools, browser workflows, and digital productivity.',
    publishedAt: 'Nov 24, 2026',
    updatedAt: 'Nov 25, 2026',
    readTime: '5 min read',
    imageAlt: 'Modern smartphone beside frosted glass forms',
    sections: {
      'shortcuts-overview': {
        heading: 'Build Faster Lookup Habits',
        paragraphs: [
          'Instead of browsing through menus every day, bookmark your favorite categories directly on your home screen. Separating tutorials from release notes lets you locate the right guide in seconds.',
        ],
      },
    },
  },
};

export const UI_STRINGS_BN: Record<string, string> = {
  home: 'হোম',
  searchPh: 'বিডট্যাপ অ্যাপ, রিভিউ বা টিউটোরিয়াল লিখুন...',
  searchBtn: 'খুঁজুন',
  latestTitle: 'সর্বশেষ আর্টিকেল',
  latestSub: 'নতুন টিউটোরিয়াল, অ্যাপ রিভিউ ও বাংলা প্রযুক্তি সংবাদ',
  allPosts: 'সকল পোস্ট দেখুন',
  featuredLabel: 'নির্বাচিত',
  readMore: 'বিস্তারিত পড়ুন',
  readShort: 'পড়ুন →',
  loadMore: 'আরও পোস্ট লোড করুন',
  sidebarSearch: 'অনুসন্ধান',
  sidebarSearchPh: 'খুঁজুন...',
  go: 'যান',
  popular: 'জনপ্রিয় পোস্ট',
  categories: 'বিভাগসমূহ',
  browseCat: 'বিভাগ অনুযায়ী পড়ুন',
  viewPosts: 'পোস্ট দেখুন →',
  appKicker: 'অফিসিয়াল প্ল্যাটফর্ম',
  appGuides: 'ব্যবহার নির্দেশিকা',
  faqTitle: 'সাধারণ জিজ্ঞাসা (FAQ)',
  faqSub: 'বিডট্যাপ ও অফিসিয়াল অ্যাপ সম্পর্কে সংক্ষিপ্ত ও নির্ভরযোগ্য উত্তর',
  subscribe: 'সাবস্ক্রাইব',
  cookieText: 'সেরা পড়ার অভিজ্ঞতার জন্য এই সাইটে কুকি ব্যবহার করা হয়।',
  cookieOk: 'ঠিক আছে',
  importantLinks: 'গুরুত্বপূর্ণ লিংক',
  connect: 'যুক্ত থাকুন',
  comments: 'মন্তব্য',
  postComment: 'মন্তব্য প্রকাশ করুন',
  namePh: 'আপনার নাম',
  commentPh: 'আপনার মতামত লিখুন...',
  notFoundCode: 'ত্রুটি ৪০৪',
  notFoundTitle: 'পৃষ্ঠাটি পাওয়া যায়নি',
  notFoundDesc: 'আপনি যে লিংকটি খুঁজছেন সেটি সরানো হয়েছে অথবা মুছে ফেলা হয়েছে।',
  backHome: 'হোমপেজে ফিরে যান',
  savedPosts: 'সংরক্ষিত পোস্ট',
  close: 'বন্ধ করুন',
  emptyBm: 'এখনো কোনো পোস্ট সংরক্ষণ করা হয়নি। যেকোনো পোস্টে গিয়ে “সংরক্ষণ” বাটনে ক্লিক করুন।',
  tocTitle: 'সূচিপত্র',
  hide: 'লুকান',
  show: 'দেখুন',
  authorLabel: 'লেখক',
  saveBtn: 'সংরক্ষণ',
  savedBtn: 'সংরক্ষিত',
  shareLabel: 'শেয়ার করুন',
  copyLink: 'লিংক কপি',
  copied: 'কপি হয়েছে',
  copyCode: 'কপি',
  relatedTitle: 'সম্পর্কিত আর্টিকেল',
  prevPost: 'পূর্ববর্তী পোস্ট',
  nextPost: 'পরবর্তী পোস্ট',
  sitemap: 'সাইটম্যাপ',
  directApk: 'সরাসরি APK ডাউনলোড',
  openWebApp: 'ওয়েব অ্যাপ খুলুন',
  translating: 'সম্পূর্ণ সাইট ও আর্টিকেল অনুবাদ হচ্ছে...',
  emailPlaceholder: 'yourname@example.com',
  fb: 'ফেসবুক',
  xLabel: 'এক্স',
  wa: 'হোয়াটসঅ্যাপ',
};

export const UI_STRINGS_EN: Record<string, string> = {
  home: 'Home',
  searchPh: 'Search Bidtaap apps, reviews, tutorials...',
  searchBtn: 'Search',
  latestTitle: 'Latest Articles',
  latestSub: 'Fresh tutorials, app reviews, and technology guides',
  allPosts: 'View all posts',
  featuredLabel: 'Featured',
  readMore: 'Read more',
  readShort: 'Read →',
  loadMore: 'Load more posts',
  sidebarSearch: 'Search',
  sidebarSearchPh: 'Search...',
  go: 'Go',
  popular: 'Popular Posts',
  categories: 'Categories',
  browseCat: 'Browse by Category',
  viewPosts: 'Explore posts →',
  appKicker: 'Official Platform',
  appGuides: 'App Guides',
  faqTitle: 'Frequently Asked Questions',
  faqSub: 'Quick answers about Bidtaap and our official app',
  subscribe: 'Subscribe',
  cookieText: 'We use cookies to improve your reading experience.',
  cookieOk: 'Got it',
  importantLinks: 'Important Links',
  connect: 'Connect',
  comments: 'Comments',
  postComment: 'Post Comment',
  namePh: 'Your name',
  commentPh: 'Share your thoughts...',
  notFoundCode: 'ERROR 404',
  notFoundTitle: 'Page not found',
  notFoundDesc: 'The link you followed may have been moved or removed.',
  backHome: 'Back to Home',
  savedPosts: 'Saved Posts',
  close: 'Close',
  emptyBm: 'No saved articles yet. Click Save on any post to read later.',
  tocTitle: 'Table of Contents',
  hide: 'Hide',
  show: 'Show',
  authorLabel: 'Author',
  saveBtn: 'Save',
  savedBtn: 'Saved',
  shareLabel: 'Share',
  copyLink: 'Copy Link',
  copied: 'Copied',
  copyCode: 'Copy',
  relatedTitle: 'Related Articles',
  prevPost: 'Previous Post',
  nextPost: 'Next Post',
  sitemap: 'Sitemap',
  directApk: 'Direct APK Download',
  openWebApp: 'Open Web App',
  translating: 'Translating full site & articles...',
  emailPlaceholder: 'yourname@example.com',
  fb: 'Facebook',
  xLabel: 'X',
  wa: 'WhatsApp',
};

export const CONFIG_EN_DEFAULTS: Record<string, string> = {
  'বিডট্যাপ': 'Bidtaap',
  'সর্বশেষ আপডেট': 'Latest Updates',
  'হোম': 'Home',
  'বিডট্যাপ অ্যাপ': 'Bidtaap App',
  'অ্যাপ রিভিউ': 'App Reviews',
  'প্রযুক্তি': 'Technology',
  'টিউটোরিয়াল': 'Tutorials',
  'আমাদের সম্পর্কে': 'About Us',
  'যোগাযোগ': 'Contact Us',
  'গোপনীয়তা নীতি': 'Privacy Policy',
  'দাবিত্যাগ': 'Disclaimer',
  'শর্তাবলি': 'Terms & Conditions',
  'ইউটিউব': 'YouTube',
  'ফেসবুক': 'Facebook',
  'এক্স (টুইটার)': 'X (Twitter)',
  'আরএসএস ফিড': 'RSS Feed',
  'আর্টিকেল পড়ুন': 'Explore Articles',
  'অ্যাপ ডাউনলোড': 'Download App',
  'সর্বস্বত্ব সংরক্ষিত।': 'All rights reserved.',
  'প্রযুক্তি · অ্যাপ রিভিউ · বাংলা টিউটোরিয়াল': 'Technology · App Reviews · Guides',
  'নির্ভরযোগ্য প্রযুক্তি গাইড ও বিডট্যাপ অ্যাপের আধুনিক ঠিকানা।':
    'Your modern home for trusted tech guides and the Bidtaap App.',
  'বিডট্যাপ অ্যাপের প্রতিটি আপডেট, ধাপে ধাপে বাংলা টিউটোরিয়াল, অ্যান্ড্রয়েড অ্যাপ রিভিউ এবং দৈনন্দিন ডিজিটাল টিপস পান এক জায়গায়।':
    'Get every Bidtaap App update, step-by-step tutorials, Android app reviews, and practical digital tips in one place.',
  'বিডট্যাপ অ্যাপের সর্বশেষ সংস্করণ ডাউনলোড করুন ও সহজ বাংলায় নতুন গাইড পড়ুন।':
    'Download the latest version of the Bidtaap App and explore fresh technology guides.',
  'বিডট্যাপ অফিসিয়াল অ্যাপ ডাউনলোড করুন': 'Download the Official Bidtaap App',
  'সহজ ইন্টারফেস, দ্রুত নোটিফিকেশন ও নিয়মিত আপডেট পেতে আপনার অ্যান্ড্রয়েড ফোনে বিডট্যাপ অ্যাপ ইনস্টল করুন।':
    'Install the Bidtaap App on your Android device for a clean interface, fast alerts, and regular updates.',
  'নতুন পোস্ট সরাসরি ইমেইলে পান': 'Get New Posts Directly in Your Inbox',
  'প্রতি সপ্তাহে নির্বাচিত প্রযুক্তি সংবাদ, বাংলা টিউটোরিয়াল ও অ্যাপ রিভিউয়ের সারসংক্ষেপ।':
    'Weekly curated technology news, tutorials, and app review highlights.',
  'বিডট্যাপ একটি স্বাধীন বাংলা প্রযুক্তি ব্লগ যেখানে অ্যাপ আপডেট, অ্যান্ড্রয়েড রিভিউ, টিউটোরিয়াল, অনলাইন সেবা ও ব্যবহারিক ডিজিটাল গাইড নিয়মিত প্রকাশিত হয়।':
    'Bidtaap is an independent technology blog publishing app updates, Android reviews, tutorials, online services, and practical digital guides.',
  'বিডট্যাপ (Bidtaap) কী?': 'What is Bidtaap?',
  'বিডট্যাপ (bidtaap.com) একটি বাংলা প্রযুক্তি ব্লগ ও তথ্য প্ল্যাটফর্ম, যেখানে বিডট্যাপ অ্যাপ আপডেট, ব্যবহারবিধি, অ্যান্ড্রয়েড অ্যাপ রিভিউ, সফটওয়্যার গাইড এবং প্রযুক্তি সংবাদ প্রকাশ করা হয়।':
    'Bidtaap (bidtaap.com) is a technology blog and information platform publishing Bidtaap App updates, usage guides, Android app reviews, software tutorials, and tech news.',
  'বিডট্যাপ অ্যাপ কীভাবে ডাউনলোড করবো?': 'How do I download the Bidtaap App?',
  'হোমপেজ বা হেডারের “অ্যাপ ডাউনলোড” বাটনে ক্লিক করে সরাসরি অফিসিয়াল APK ফাইল বা Google Play Store লিংক থেকে সর্বশেষ সংস্করণ ইনস্টল করা যাবে।':
    'Click the "Download App" button in the header or homepage to install the latest version via the official APK or Google Play Store link.',
  'বিডট্যাপ সাইট কি বাংলা ছাড়া অন্য ভাষায় পড়া যায়?':
    'Can I read Bidtaap in languages other than Bangla?',
  'হ্যাঁ, হেডারের অনুবাদ (Translate) অপশন ব্যবহার করে বাংলা, ইংরেজি, হিন্দি, আরবি সহ একাধিক ভাষায় পুরো ওয়েবসাইটটি তাৎক্ষণিকভাবে পড়া যায়।':
    'Yes. Use the Translate selector in the header to read the entire website and every article in English, Hindi, Arabic, Urdu, Spanish, French, Malay, and more.',
  'বিডট্যাপ অ্যাপের নতুন আপডেট প্রকাশিত: দ্রুতগতি ও সহজ সেটআপ গাইড পড়ুন':
    'New Bidtaap App update released: read the fast setup guide',
  '২০২৬ সালের সেরা ৫টি হালকা অ্যান্ড্রয়েড ইউটিলিটি অ্যাপের বিস্তারিত রিভিউ':
    'Detailed review of the 5 best lightweight Android utility apps for 2026',
  'দ্রুত ব্রাউজিং ও গবেষণার জন্য পরিষ্কার ব্রাউজার সেটআপ টিউটোরিয়াল':
    'Clean browser setup tutorial for faster reading and research',
  'অনলাইন নিরাপত্তা বাড়াতে এই মাসে যে প্রাইভেসি সেটিংসগুলো যাচাই করবেন':
    'Privacy settings to review this month to boost online security',
  'রাশেদুল করিম': 'Rashedul Karim',
  '২১ ডিসেম্বর ২০২৬': 'Dec 21, 2026',
  'নতুন অবসিডিয়ান-গোল্ড ডিজাইন এবং জাস্টিফাইড বাংলা প্যারাগ্রাফ পড়তে খুব আরামদায়ক লেগেছে।':
    'The new obsidian-gold design and justified paragraphs feel wonderfully comfortable to read.',
};
