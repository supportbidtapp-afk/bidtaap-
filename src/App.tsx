import { useCallback, useEffect, useMemo, useState } from 'react';
import { LivePreview } from './components/LivePreview';
import { AdminPanel } from './components/AdminPanel';
import { AdminLoginModal } from './components/AdminLoginModal';
import { DEFAULT_THEME_CONFIG, type ThemeConfig } from './types/themeConfig';
import { generateBloggerXml } from './utils/generateBloggerXml';

type AppView = 'site' | 'admin';

const STORAGE_KEY = 'bidtaap-admin-config-v3';

function loadSavedConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_THEME_CONFIG,
      ...parsed,
      colors: { ...DEFAULT_THEME_CONFIG.colors, ...(parsed.colors || {}) },
      features: { ...DEFAULT_THEME_CONFIG.features, ...(parsed.features || {}) },
      ads: { ...DEFAULT_THEME_CONFIG.ads, ...(parsed.ads || {}) },
      appDownload: { ...DEFAULT_THEME_CONFIG.appDownload, ...(parsed.appDownload || {}) },
      aiSeo: {
        ...DEFAULT_THEME_CONFIG.aiSeo,
        ...(parsed.aiSeo || {}),
        faqItems: Array.isArray(parsed.aiSeo?.faqItems)
          ? parsed.aiSeo.faqItems
          : DEFAULT_THEME_CONFIG.aiSeo.faqItems,
      },
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('site');
  const [config, setConfig] = useState<ThemeConfig>(loadSavedConfig);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return true;
    }
  });

  // Auth token stays strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [cmsRefreshKey, setCmsRefreshKey] = useState<number>(0);
  const [jumpPostId, setJumpPostId] = useState<string | null>(null);

  const isAuthenticated = Boolean(authToken && adminEmail);

  const refreshAuthStatus = useCallback(async (token?: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/status', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setNeedsSetup(!data.configured && !data.claimed);
      if (token && !data.authenticated) {
        setAuthToken(null);
        setAdminEmail(null);
      }
    } catch {
      // ignore transient network failure
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus(null);
  }, [refreshAuthStatus]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const compiledXml = useMemo(() => generateBloggerXml(config), [config]);

  const openAdminAccess = () => {
    if (isAuthenticated) {
      setActiveView('admin');
      return;
    }
    refreshAuthStatus(authToken);
    setLoginModalOpen(true);
  };

  const handleAuthenticated = (token: string, email: string) => {
    setAuthToken(token);
    setAdminEmail(email);
    setNeedsSetup(false);
    setLoginModalOpen(false);
    setActiveView('admin');
  };

  const handleLogout = async () => {
    const token = authToken;
    setAuthToken(null);
    setAdminEmail(null);
    if (activeView === 'admin') setActiveView('site');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network failure on logout
      }
    }
  };

  const handleToggleDark = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('bidtaap-studio-theme', next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleDownloadXml = () => {
    const blob = new Blob([compiledXml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bidtaap-blogger-theme.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_THEME_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0E14] text-[#F4F6FA]">
      <main>
        {activeView === 'site' && (
          <LivePreview
            config={config}
            isDark={isDark}
            isAuthenticated={isAuthenticated}
            cmsRefreshKey={cmsRefreshKey}
            jumpPostId={jumpPostId}
            onClearJumpPost={() => setJumpPostId(null)}
            onToggleDark={handleToggleDark}
            onOpenAdmin={openAdminAccess}
          />
        )}
        {activeView === 'admin' && isAuthenticated && authToken && adminEmail && (
          <AdminPanel
            config={config}
            authToken={authToken}
            adminEmail={adminEmail}
            onChange={setConfig}
            onReset={handleResetConfig}
            onDownloadXml={handleDownloadXml}
            onGoPreview={() => setActiveView('site')}
            onPostsChanged={() => setCmsRefreshKey((k) => k + 1)}
            onViewPostLive={(postId) => {
              setJumpPostId(postId);
              setActiveView('site');
            }}
            onLogout={handleLogout}
          />
        )}
      </main>

      <AdminLoginModal
        open={loginModalOpen}
        needsSetup={needsSetup}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onNeedSetup={() => setNeedsSetup(true)}
      />
    </div>
  );
}

