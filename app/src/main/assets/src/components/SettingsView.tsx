import { RotateCcw, Trash2 } from 'lucide-react';
import type { CalcSettings } from '../types';

interface SettingsViewProps {
  settings: CalcSettings;
  onUpdateSettings: (patch: Partial<CalcSettings>) => void;
  onResetSettings: () => void;
  onClearHistory: () => void;
  historyCount: number;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[#0B1220] dark:text-[#F4F7FB]">
          {label}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
          checked
            ? 'bg-[#0066CC] dark:bg-[#2E9BFF]'
            : 'bg-slate-300 dark:bg-[#232A36]'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
  onClearHistory,
  historyCount,
}: SettingsViewProps) {
  return (
    <div className="mx-auto w-full max-w-[780px] px-4 pb-24 pt-4 sm:px-6 lg:pb-12 lg:pt-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B1220] dark:text-[#F4F7FB]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#94A3B8]">
          Display, formatting, and calculation preferences stored locally.
        </p>
      </div>

      <div className="space-y-6">
        <section className="rounded-3xl border border-slate-200/80 bg-[#F1F4F9] px-5 py-2 dark:border-white/[0.07] dark:bg-[#080A0E] sm:px-7">
          <div className="divide-y divide-slate-200 dark:divide-white/[0.07]">
            {/* Theme selection */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <div className="text-sm font-medium text-[#0B1220] dark:text-[#F4F7FB]">
                  Appearance
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                  Pure-black AMOLED dark theme or high-contrast light mode.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#14171E]">
                {(
                  [
                    { id: 'dark', label: 'AMOLED Dark' },
                    { id: 'light', label: 'Light' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: t.id })}
                    className={`min-h-[34px] rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      settings.theme === t.id
                        ? 'bg-white text-[#0B1220] shadow-xs dark:bg-[#232A36] dark:text-[#F4F7FB]'
                        : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8]'
                    }`}
                    aria-pressed={settings.theme === t.id}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Angle mode */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <div className="text-sm font-medium text-[#0B1220] dark:text-[#F4F7FB]">
                  Default angle unit
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                  Used by sin, cos, tan, and inverse trigonometric functions.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#14171E]">
                {(['DEG', 'RAD'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ angleMode: mode })}
                    className={`min-h-[34px] rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
                      settings.angleMode === mode
                        ? 'bg-white text-[#0B1220] shadow-xs dark:bg-[#232A36] dark:text-[#F4F7FB]'
                        : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8]'
                    }`}
                    aria-pressed={settings.angleMode === mode}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Decimal precision */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <div className="text-sm font-medium text-[#0B1220] dark:text-[#F4F7FB]">
                  Significant precision
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                  Maximum significant digits displayed for results.
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={settings.precision}
                  onChange={(e) =>
                    onUpdateSettings({ precision: Number(e.target.value) })
                  }
                  aria-label="Significant precision digits"
                  className="w-32 accent-[#0066CC] dark:accent-[#2E9BFF]"
                />
                <span className="w-7 text-right font-mono text-sm font-semibold text-[#0B1220] tabular-nums dark:text-[#F4F7FB]">
                  {settings.precision}
                </span>
              </div>
            </div>

            <ToggleRow
              label="Thousands separators"
              description="Format large outputs with comma separators (e.g., 1,234,567)."
              checked={settings.thousandsSeparator}
              onChange={(v) => onUpdateSettings({ thousandsSeparator: v })}
            />
            <ToggleRow
              label="Scientific notation"
              description="Switch very large or very small results to exponential form."
              checked={settings.scientificNotation}
              onChange={(v) => onUpdateSettings({ scientificNotation: v })}
            />
            <ToggleRow
              label="Haptic feedback"
              description="Trigger subtle tactile vibration on supported mobile devices."
              checked={settings.haptics}
              onChange={(v) => onUpdateSettings({ haptics: v })}
            />
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-[#F1F4F9] p-5 dark:border-white/[0.07] dark:bg-[#080A0E] sm:px-7">
          <div>
            <div className="text-sm font-medium text-[#0B1220] dark:text-[#F4F7FB]">
              Data management
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
              {historyCount} calculation{historyCount === 1 ? '' : 's'} saved locally.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClearHistory}
              disabled={historyCount === 0}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-45 dark:border-rose-500/25 dark:bg-[#221216] dark:text-rose-400 dark:hover:bg-[#31181F] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear history</span>
            </button>
            <button
              type="button"
              onClick={onResetSettings}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset defaults</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
