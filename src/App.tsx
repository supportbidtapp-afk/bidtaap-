import { useCallback, useEffect, useMemo, useState } from 'react';
import { LivePreview } from './components/LivePreview';
import { AdminPanel } from './components/AdminPanel';
import { AdminLoginModal } from './components/AdminLoginModal';
import { UserProfileModal } from './components/UserProfileModal';
import { DEFAULT_THEME_CONFIG, type ThemeConfig } from './types/themeConfig';
import type { AuthUser } from './types/cms';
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
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [hasPrimaryAdmin, setHasPrimaryAdmin] = useState<boolean>(true);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [cmsRefreshKey, setCmsRefreshKey] = useState<number>(0);
  const [jumpPostId, setJumpPostId] = useState<string | null>(null);

  const isAuthenticated = Boolean(authToken && currentUser);
  const isAdmin = Boolean(isAuthenticated && currentUser?.role === 'admin');

  const refreshAuthStatus = useCallback(async (token?: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/status', { headers });
      if (!res.ok) return;
      const data = await res.json();
      const primaryExists = Boolean(data.hasPrimaryAdmin ?? (data.configured || data.claimed));
      setHasPrimaryAdmin(primaryExists);
      setNeedsSetup(!primaryExists);
      if (token && !data.authenticated) {
        setAuthToken(null);
        setCurrentUser(null);
        setActiveView('site');
      } else if (token && data.user) {
        setCurrentUser(data.user as AuthUser);
        if (data.user.role !== 'admin') {
          setActiveView('site');
        }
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

  const openAccountAccess = () => {
    if (isAdmin) {
      setActiveView('admin');
      return;
    }
    if (isAuthenticated) {
      // Regular or pending users ONLY ever see their Profile!
      setProfileModalOpen(true);
      return;
    }
    refreshAuthStatus(authToken);
    setLoginModalOpen(true);
  };

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setCurrentUser(user);
    setNeedsSetup(false);
    setHasPrimaryAdmin(true);
    setLoginModalOpen(false);
    if (user.role === 'admin') {
      setProfileModalOpen(false);
      setActiveView('admin');
    } else {
      // Regular or pending users NEVER enter the Admin Panel
      setActiveView('site');
      setProfileModalOpen(true);
    }
  };

  const handleUserUpdated = (updated: AuthUser) => {
    setCurrentUser(updated);
    if (updated.role !== 'admin' && activeView === 'admin') {
      setActiveView('site');
    }
  };

  const handleLogout = async () => {
    const token = authToken;
    setAuthToken(null);
    setCurrentUser(null);
    setProfileModalOpen(false);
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
            isAuthenticated={isAdmin}
            currentUser={currentUser}
            cmsRefreshKey={cmsRefreshKey}
            jumpPostId={jumpPostId}
            onClearJumpPost={() => setJumpPostId(null)}
            onToggleDark={handleToggleDark}
            onOpenAdmin={openAccountAccess}
          />
        )}
        {activeView === 'admin' && isAdmin && authToken && currentUser && (
          <AdminPanel
            config={config}
            authToken={authToken}
            adminEmail={currentUser.email}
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
        hasPrimaryAdmin={hasPrimaryAdmin}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onNeedSetup={() => {
          setHasPrimaryAdmin(false);
          setNeedsSetup(true);
        }}
      />

      <UserProfileModal
        open={profileModalOpen}
        user={currentUser}
        authToken={authToken}
        onClose={() => setProfileModalOpen(false)}
        onUserUpdated={handleUserUpdated}
        onLogout={handleLogout}
      />
    </div>
  );
}
