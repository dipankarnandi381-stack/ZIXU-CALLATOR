import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Code2,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { SplashScreen } from './components/SplashScreen';
import { CalculatorView } from './components/CalculatorView';
import { ToolsView } from './components/ToolsView';
import { SettingsView } from './components/SettingsView';
import { AndroidProjectView } from './components/AndroidProjectView';
import {
  DEFAULT_SETTINGS,
  type AppView,
  type CalcSettings,
  type HistoryItem,
} from './types';

const SETTINGS_KEY = 'zixu_callator_settings_v1';
const HISTORY_KEY = 'zixu_callator_history_v1';
const MEMORY_KEY = 'zixu_callator_memory_v1';

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Calculator }[] = [
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'tools', label: 'Tools', icon: SlidersHorizontal },
  { id: 'android', label: 'Android Project', icon: Code2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const skipSplash = useMemo(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [view, setView] = useState<AppView>('calculator');

  const [settings, setSettings] = useState<CalcSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<CalcSettings>) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  const [memory, setMemory] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(MEMORY_KEY);
      if (raw === null) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      if (memory === null) localStorage.removeItem(MEMORY_KEY);
      else localStorage.setItem(MEMORY_KEY, String(memory));
    } catch {
      // Ignore storage errors
    }
  }, [memory]);

  const updateSettings = (patch: Partial<CalcSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const addHistory = (item: HistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, 100));
  };

  const deleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0B1220] transition-colors duration-200 dark:bg-black dark:text-[#F4F7FB]">
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {/* Top Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F6F8FB]/90 backdrop-blur-md dark:border-white/[0.07] dark:bg-black/90">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          <a
            href="#calculator"
            onClick={(e) => {
              e.preventDefault();
              setView('calculator');
            }}
            className="whitespace-nowrap shrink-0 text-base font-bold tracking-[0.12em] text-[#0B1220] dark:text-[#F4F7FB]"
          >
            ZIXU CALLATOR
          </a>

          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors cursor-pointer ${
                  view === item.id
                    ? 'border-[#0066CC] text-[#0B1220] dark:border-[#2E9BFF] dark:text-[#F4F7FB]'
                    : 'border-transparent text-slate-600 hover:text-[#0B1220] dark:text-[#94A3B8] dark:hover:text-[#F4F7FB]'
                }`}
                aria-current={view === item.id ? 'page' : undefined}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#0B1220] whitespace-nowrap shrink-0 transition-colors hover:border-[#0066CC] dark:border-white/[0.1] dark:bg-[#12161E] dark:text-[#F4F7FB] dark:hover:border-[#2E9BFF] cursor-pointer"
            aria-label={
              settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to AMOLED dark theme'
            }
          >
            {settings.theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#5EB2FF]" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#0066CC]" />
                <span>AMOLED</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main>
        {view === 'calculator' && (
          <CalculatorView
            settings={settings}
            onUpdateSettings={updateSettings}
            history={history}
            onAddHistory={addHistory}
            onDeleteHistory={deleteHistory}
            onClearHistory={clearHistory}
            memory={memory}
            onMemoryChange={setMemory}
          />
        )}
        {view === 'tools' && <ToolsView />}
        {view === 'android' && <AndroidProjectView />}
        {view === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={updateSettings}
            onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
            onClearHistory={clearHistory}
            historyCount={history.length}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (h-16, combined sticky height ~120px < 15% of 844px) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-4 items-center border-t border-slate-200/80 bg-[#F6F8FB]/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-black/95 md:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'text-[#0066CC] dark:text-[#2E9BFF]'
                  : 'text-slate-500 dark:text-[#94A3B8]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate text-[10px] font-medium">
                {item.id === 'android' ? 'Android' : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
