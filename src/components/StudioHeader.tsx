import { useState } from 'react';
import { Download, Lock, LogOut } from 'lucide-react';
import { BRAND_LOGO_URL } from '../types/cms';

export type StudioTab = 'preview' | 'admin' | 'xml' | 'validation' | 'setup';

interface StudioHeaderProps {
  activeTab: StudioTab;
  siteTitle: string;
  isAuthenticated: boolean;
  onSelectTab: (tab: StudioTab) => void;
  onDownload: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: StudioTab; label: string }[] = [
  { id: 'preview', label: 'লাইভ প্রিভিউ' },
  { id: 'admin', label: 'অ্যাডমিন প্যানেল' },
  { id: 'xml', label: 'XML কোড' },
  { id: 'validation', label: 'ভ্যালিডেশন' },
  { id: 'setup', label: 'সেটআপ গাইড' },
];

export function StudioHeader({
  activeTab,
  siteTitle,
  isAuthenticated,
  onSelectTab,
  onDownload,
  onOpenLogin,
  onLogout,
}: StudioHeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E5EC] bg-white/95 backdrop-blur-md dark:border-[#252A35] dark:bg-[#0A0C10]/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('preview')}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold text-[#11141C] dark:text-[#F4F6FA]"
        >
          {!logoFailed ? (
            <img
              src={BRAND_LOGO_URL}
              alt={siteTitle || 'Bidtaap'}
              onError={() => setLogoFailed(true)}
              className="h-9 w-9 rounded-lg border border-[#E2E5EC] object-cover dark:border-[#232B3A]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C451] text-sm font-bold text-[#0B0E14]"
            >
              B
            </span>
          )}
          <span>{siteTitle || 'বিডট্যাপ'}</span>
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav
          aria-label="স্টুডিও মেনু"
          className="flex items-center gap-4 overflow-x-auto sm:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#11141C] dark:text-[#F5C451]'
                    : 'text-[#4B5563] hover:text-[#11141C] dark:text-[#9AA4B2] dark:hover:text-[#F4F6FA]'
                }`}
              >
                {item.id === 'admin' && !isAuthenticated && (
                  <Lock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#F5C451]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth & Primary action */}
        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              title="লগআউট"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E5EC] px-3 text-xs font-semibold text-[#4B5563] transition-colors hover:border-rose-500/50 hover:text-rose-500 dark:border-[#232B3A] dark:text-[#9AA4B2] dark:hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">লগআউট</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E5EC] px-3 text-xs font-semibold text-[#11141C] transition-colors hover:border-[#F5C451] hover:text-[#F5C451] dark:border-[#232B3A] dark:text-[#F4F6FA]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">লগইন</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#F5C451] px-4 text-sm font-bold text-[#0B0E14] transition-opacity hover:opacity-90"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">XML ডাউনলোড</span>
            <span className="sm:hidden">XML</span>
          </button>
        </div>
      </div>
    </header>
  );
}

