import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Delete,
  History,
  Trash2,
  X,
} from 'lucide-react';
import {
  evaluateExpression,
  formatNumber,
  formatRawValue,
} from '../utils/mathEngine';
import type { CalcSettings, HistoryItem } from '../types';

interface CalculatorViewProps {
  settings: CalcSettings;
  onUpdateSettings: (patch: Partial<CalcSettings>) => void;
  history: HistoryItem[];
  onAddHistory: (item: HistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  memory: number | null;
  onMemoryChange: (value: number | null) => void;
}

const TRIG_FUNCTIONS = [
  { label: 'sin', insert: 'sin(' },
  { label: 'cos', insert: 'cos(' },
  { label: 'tan', insert: 'tan(' },
  { label: 'asin', insert: 'asin(' },
  { label: 'acos', insert: 'acos(' },
  { label: 'atan', insert: 'atan(' },
  { label: 'sinh', insert: 'sinh(' },
  { label: 'cosh', insert: 'cosh(' },
  { label: 'tanh', insert: 'tanh(' },
];

export function CalculatorView({
  settings,
  onUpdateSettings,
  history,
  onAddHistory,
  onDeleteHistory,
  onClearHistory,
  memory,
  onMemoryChange,
}: CalculatorViewProps) {
  const [expression, setExpression] = useState('');
  const [lastError, setLastError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [trigMode, setTrigMode] = useState<'std' | 'inv' | 'hyp'>('std');
  const displayRef = useRef<HTMLDivElement>(null);

  const triggerHaptic = useCallback(() => {
    if (settings.haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported vibration environments
      }
    }
  }, [settings.haptics]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 1800);
  }, []);

  const formatOpts = useMemo(
    () => ({
      precision: settings.precision,
      thousandsSeparator: settings.thousandsSeparator,
      scientificNotation: settings.scientificNotation,
    }),
    [settings.precision, settings.thousandsSeparator, settings.scientificNotation],
  );

  const livePreview = useMemo(() => {
    if (!expression.trim() || justEvaluated) return null;
    const res = evaluateExpression(
      expression,
      { angleMode: settings.angleMode },
      true,
    );
    if (!res.ok) return null;
    return formatNumber(res.value, formatOpts);
  }, [expression, justEvaluated, settings.angleMode, formatOpts]);

  const displayValue = useMemo(() => {
    if (!expression) return '0';
    return expression;
  }, [expression]);

  useEffect(() => {
    if (displayRef.current) {
      displayRef.current.scrollLeft = displayRef.current.scrollWidth;
    }
  }, [expression]);

  const appendToken = useCallback(
    (token: string, isOperator = false) => {
      triggerHaptic();
      setLastError(null);
      setExpression((prev) => {
        if (justEvaluated && !isOperator && !token.startsWith('^') && token !== '!' && token !== '%') {
          setJustEvaluated(false);
          return token;
        }
        setJustEvaluated(false);
        return prev + token;
      });
    },
    [justEvaluated, triggerHaptic],
  );

  const handleClear = useCallback(() => {
    triggerHaptic();
    setExpression('');
    setLastError(null);
    setJustEvaluated(false);
  }, [triggerHaptic]);

  const handleDelete = useCallback(() => {
    triggerHaptic();
    setLastError(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      const fnMatch = prev.match(/(asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|log|ln|sqrt|cbrt|abs)\($/);
      if (fnMatch) {
        return prev.slice(0, -fnMatch[0].length);
      }
      return prev.slice(0, -1);
    });
  }, [triggerHaptic]);

  const handleNegate = useCallback(() => {
    triggerHaptic();
    setLastError(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '-';
      if (prev.startsWith('(-') && prev.endsWith(')')) {
        return prev.slice(2, -1);
      }
      return `(-(${prev}))`;
    });
  }, [triggerHaptic]);

  const handleReciprocal = useCallback(() => {
    triggerHaptic();
    setLastError(null);
    if (!expression) {
      setExpression('1÷(');
      setJustEvaluated(false);
      return;
    }
    const res = evaluateExpression(expression, { angleMode: settings.angleMode }, true);
    if (!res.ok) {
      setLastError(res.error);
      return;
    }
    if (res.value === 0) {
      setLastError('Cannot divide by zero');
      return;
    }
    const nextVal = 1 / res.value;
    const formatted = formatNumber(nextVal, formatOpts);
    const raw = formatRawValue(nextVal);
    onAddHistory({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: `1÷(${expression})`,
      resultRaw: raw,
      resultFormatted: formatted,
      angleMode: settings.angleMode,
      timestamp: Date.now(),
    });
    setExpression(raw);
    setJustEvaluated(true);
  }, [expression, formatOpts, onAddHistory, settings.angleMode, triggerHaptic]);

  const handleEvaluate = useCallback(() => {
    triggerHaptic();
    if (!expression.trim()) return;
    const res = evaluateExpression(expression, { angleMode: settings.angleMode }, true);
    if (!res.ok) {
      setLastError(res.error);
      return;
    }
    const formatted = formatNumber(res.value, formatOpts);
    const raw = formatRawValue(res.value);
    onAddHistory({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression,
      resultRaw: raw,
      resultFormatted: formatted,
      angleMode: settings.angleMode,
      timestamp: Date.now(),
    });
    setExpression(raw);
    setLastError(null);
    setJustEvaluated(true);
  }, [expression, formatOpts, onAddHistory, settings.angleMode, triggerHaptic]);

  const getCurrentNumericValue = useCallback((): number | null => {
    if (!expression.trim()) return 0;
    const res = evaluateExpression(expression, { angleMode: settings.angleMode }, true);
    return res.ok ? res.value : null;
  }, [expression, settings.angleMode]);

  const handleMemoryClear = () => {
    triggerHaptic();
    onMemoryChange(null);
    showToast('Memory cleared');
  };

  const handleMemoryRecall = () => {
    triggerHaptic();
    if (memory === null) {
      showToast('Memory is empty');
      return;
    }
    appendToken(formatRawValue(memory));
  };

  const handleMemoryAdd = () => {
    triggerHaptic();
    const val = getCurrentNumericValue();
    if (val === null) {
      setLastError('Evaluate a valid value first');
      return;
    }
    const next = (memory ?? 0) + val;
    onMemoryChange(Number(next.toPrecision(12)));
    showToast(`Added to memory (${formatNumber(next, formatOpts)})`);
  };

  const handleMemorySub = () => {
    triggerHaptic();
    const val = getCurrentNumericValue();
    if (val === null) {
      setLastError('Evaluate a valid value first');
      return;
    }
    const next = (memory ?? 0) - val;
    onMemoryChange(Number(next.toPrecision(12)));
    showToast(`Subtracted from memory (${formatNumber(next, formatOpts)})`);
  };

  const handleCopy = async () => {
    const textToCopy = livePreview ?? (expression ? expression : '0');
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      showToast('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Clipboard unavailable');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const cleaned = text.replace(/,/g, '').trim();
      if (!cleaned) return;
      appendToken(cleaned);
      showToast('Pasted expression');
    } catch {
      showToast('Paste permission denied');
    }
  };

  // Physical keyboard input support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if ((key >= '0' && key <= '9') || key === '.') {
        e.preventDefault();
        appendToken(key);
      } else if (key === '+') {
        e.preventDefault();
        appendToken('+', true);
      } else if (key === '-') {
        e.preventDefault();
        appendToken('-', true);
      } else if (key === '*') {
        e.preventDefault();
        appendToken('×', true);
      } else if (key === '/') {
        e.preventDefault();
        appendToken('÷', true);
      } else if (key === '^' || key === '%' || key === '!') {
        e.preventDefault();
        appendToken(key, true);
      } else if (key === '(' || key === ')') {
        e.preventDefault();
        appendToken(key);
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (key.toLowerCase() === 'p') {
        e.preventDefault();
        appendToken('π');
      } else if (key.toLowerCase() === 'e') {
        e.preventDefault();
        appendToken('e');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendToken, handleClear, handleDelete, handleEvaluate]);

  const activeTrigSet =
    trigMode === 'std'
      ? TRIG_FUNCTIONS.slice(0, 3)
      : trigMode === 'inv'
        ? TRIG_FUNCTIONS.slice(3, 6)
        : TRIG_FUNCTIONS.slice(6, 9);

  const keyBase =
    'calc-key flex items-center justify-center rounded-xl sm:rounded-2xl select-none font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E9BFF] cursor-pointer';
  const numKey = `${keyBase} min-h-[44px] md:min-h-[56px] bg-white dark:bg-[#14171E] hover:bg-slate-100 dark:hover:bg-[#1D222D] border border-slate-200/80 dark:border-white/[0.06] text-[#0B1220] dark:text-[#F4F7FB] text-base sm:text-xl font-mono tabular-nums`;
  const opKey = `${keyBase} min-h-[44px] md:min-h-[56px] bg-[#E8F1FC] dark:bg-[#0D1E33] hover:bg-[#D5E6FA] dark:hover:bg-[#132B49] border border-[#0066CC]/15 dark:border-[#2E9BFF]/20 text-[#0066CC] dark:text-[#5EB2FF] text-lg sm:text-xl font-mono`;
  const sciKey = `${keyBase} min-h-[38px] md:min-h-[56px] bg-slate-100 dark:bg-[#0E1117] hover:bg-slate-200 dark:hover:bg-[#181C26] border border-slate-200/70 dark:border-white/[0.05] text-slate-700 dark:text-[#CBD5E1] text-xs sm:text-sm font-mono`;
  const memKey = `${keyBase} min-h-[34px] md:min-h-[38px] bg-transparent hover:bg-slate-200/60 dark:hover:bg-white/[0.06] text-xs font-mono tracking-wide text-slate-600 dark:text-[#94A3B8] hover:text-[#0B1220] dark:hover:text-[#F4F7FB] rounded-xl`;

  const renderHistoryList = (closeOnPick = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07]">
        <div>
          <h2 className="text-sm font-semibold text-[#0B1220] dark:text-[#F4F7FB]">
            History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#64748B]">
            {history.length} saved · Offline
          </p>
        </div>
        <div className="flex items-center gap-1">
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
              aria-label="Clear calculation history"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
          {closeOnPick && (
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 dark:text-[#94A3B8] dark:hover:bg-white/[0.06] cursor-pointer"
              aria-label="Close history panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {history.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 text-center">
            <History className="mb-3 h-8 w-8 text-slate-300 dark:text-[#2A3242]" />
            <p className="text-sm font-medium text-slate-600 dark:text-[#94A3B8]">
              No calculations yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#64748B]">
              Results you evaluate are stored locally on this device.
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {history.map((item) => (
              <li
                key={item.id}
                className="group flex items-start justify-between gap-2 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-slate-200 hover:bg-white dark:hover:border-white/[0.06] dark:hover:bg-[#14171E]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setExpression(item.resultRaw);
                    setJustEvaluated(false);
                    setLastError(null);
                    if (closeOnPick) setMobileHistoryOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                  aria-label={`Reuse result ${item.resultFormatted} from ${item.expression}`}
                >
                  <div className="truncate font-mono text-xs text-slate-500 dark:text-[#64748B]">
                    {item.expression} · {item.angleMode}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-base font-medium text-[#0B1220] tabular-nums dark:text-[#F4F7FB]">
                    = {item.resultFormatted}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteHistory(item.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-70 transition-colors hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 cursor-pointer"
                  aria-label={`Delete calculation ${item.expression}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-5 px-3 pb-20 pt-2.5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-8 lg:pt-5">
      {/* Main Calculator Panel */}
      <section
        className="flex flex-col rounded-3xl border border-slate-200/80 bg-[#F1F4F9] p-3 dark:border-white/[0.07] dark:bg-[#080A0E] sm:p-5"
        aria-label="Scientific Calculator"
      >
        {/* Display Surface */}
        <div className="relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 dark:border-white/[0.06] dark:bg-[#000000] sm:px-6 sm:py-5">
          {/* Top metadata & utility row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex shrink-0 items-center rounded-lg bg-slate-100 p-0.5 dark:bg-[#12161E]"
                role="group"
                aria-label="Angle mode"
              >
                {(['DEG', 'RAD'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ angleMode: mode })}
                    className={`min-h-[28px] rounded-md px-2.5 text-[11px] font-semibold tracking-wide transition-colors sm:min-h-[30px] sm:px-3 sm:text-xs cursor-pointer ${
                      settings.angleMode === mode
                        ? 'bg-[#0066CC] text-white dark:bg-[#2E9BFF] dark:text-black'
                        : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                    aria-pressed={settings.angleMode === mode}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              {memory !== null && (
                <span className="truncate font-mono text-[11px] font-medium text-[#0066CC] tabular-nums dark:text-[#5EB2FF] sm:text-xs">
                  M · {formatNumber(memory, formatOpts)}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ scientificExpanded: !settings.scientificExpanded })
                }
                className={`min-h-[30px] rounded-lg px-2 text-[11px] font-medium transition-colors sm:min-h-[32px] sm:px-2.5 sm:text-xs cursor-pointer ${
                  settings.scientificExpanded
                    ? 'bg-[#0066CC]/10 text-[#0066CC] dark:bg-[#2E9BFF]/15 dark:text-[#5EB2FF]'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-white/[0.06]'
                }`}
                aria-pressed={settings.scientificExpanded}
              >
                Sci
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1220] dark:text-[#94A3B8] dark:hover:bg-white/[0.06] dark:hover:text-white cursor-pointer"
                aria-label="Copy current value"
                title="Copy"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
              </button>
              <button
                type="button"
                onClick={handlePaste}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1220] dark:text-[#94A3B8] dark:hover:bg-white/[0.06] dark:hover:text-white cursor-pointer"
                aria-label="Paste expression from clipboard"
                title="Paste"
              >
                <ClipboardPaste className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1220] dark:text-[#94A3B8] dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden cursor-pointer"
                aria-label="Open calculation history"
              >
                <History className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Primary numeric display */}
          <div className="mt-3 flex min-h-[68px] flex-col items-end justify-end sm:mt-6 sm:min-h-[112px]">
            <div
              ref={displayRef}
              data-testid="calc-display"
              className={`w-full overflow-x-auto whitespace-nowrap text-right font-mono font-medium tracking-tight tabular-nums ${
                displayValue.length > 18
                  ? 'text-xl sm:text-3xl'
                  : displayValue.length > 12
                    ? 'text-2xl sm:text-4xl'
                    : 'text-3xl sm:text-5xl'
              } text-[#0B1220] dark:text-[#F4F7FB]`}
              aria-live="polite"
            >
              {displayValue}
            </div>
            <div
              data-testid="calc-preview"
              className="mt-1 min-h-[20px] text-right font-mono text-xs tabular-nums sm:mt-2 sm:min-h-[24px] sm:text-base"
            >
              {lastError ? (
                <span className="font-sans text-xs font-medium text-rose-600 dark:text-rose-400 sm:text-sm">
                  {lastError}
                </span>
              ) : livePreview !== null ? (
                <span className="text-slate-500 dark:text-[#64748B]">= {livePreview}</span>
              ) : toast ? (
                <span className="font-sans text-xs text-[#0066CC] dark:text-[#5EB2FF]">
                  {toast}
                </span>
              ) : (
                <span className="text-transparent select-none">0</span>
              )}
            </div>
          </div>
        </div>

        {/* Memory controls */}
        <div className="mt-2 grid grid-cols-4 gap-1.5 sm:mt-3 sm:gap-2.5">
          <button type="button" onClick={handleMemoryClear} className={memKey} aria-label="Memory Clear">
            MC
          </button>
          <button type="button" onClick={handleMemoryRecall} className={memKey} aria-label="Memory Recall">
            MR
          </button>
          <button type="button" onClick={handleMemoryAdd} className={memKey} aria-label="Memory Add">
            M+
          </button>
          <button type="button" onClick={handleMemorySub} className={memKey} aria-label="Memory Subtract">
            M−
          </button>
        </div>

        {/* Keypads: stacked compactly on mobile, side-by-side landscape console on md+ */}
        <div
          className={`mt-2 grid gap-2 sm:mt-3 sm:gap-3 ${
            settings.scientificExpanded
              ? 'grid-cols-1 md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]'
              : 'grid-cols-1'
          }`}
        >
          {/* Scientific Keypad */}
          {settings.scientificExpanded && (
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 md:h-full md:grid-rows-4">
              {/* Row 1: Trig family selector + active trig functions */}
              <div className="col-span-2 flex items-center gap-0.5 rounded-xl bg-slate-200/70 p-0.5 dark:bg-[#12161E] sm:rounded-2xl sm:p-1">
                {(
                  [
                    { id: 'std', label: 'Trig' },
                    { id: 'inv', label: 'Inv' },
                    { id: 'hyp', label: 'Hyp' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrigMode(item.id)}
                    className={`h-full min-h-[30px] flex-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer sm:rounded-xl sm:text-xs ${
                      trigMode === item.id
                        ? 'bg-white text-[#0B1220] shadow-xs dark:bg-[#232A36] dark:text-[#F4F7FB]'
                        : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                    aria-pressed={trigMode === item.id}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {activeTrigSet.map((fn) => (
                <button
                  key={fn.label}
                  type="button"
                  onClick={() => appendToken(fn.insert)}
                  className={sciKey}
                  aria-label={`${fn.label} function`}
                >
                  {fn.label}
                </button>
              ))}

              {/* Row 2 */}
              <button type="button" onClick={() => appendToken('log(')} className={sciKey} aria-label="Base 10 logarithm">
                log
              </button>
              <button type="button" onClick={() => appendToken('ln(')} className={sciKey} aria-label="Natural logarithm">
                ln
              </button>
              <button type="button" onClick={() => appendToken('√(')} className={sciKey} aria-label="Square root">
                √
              </button>
              <button type="button" onClick={() => appendToken('∛(')} className={sciKey} aria-label="Cube root">
                ∛
              </button>
              <button type="button" onClick={() => appendToken('abs(')} className={sciKey} aria-label="Absolute value">
                |x|
              </button>

              {/* Row 3 */}
              <button type="button" onClick={() => appendToken('^2', true)} className={sciKey} aria-label="Square">
                x²
              </button>
              <button type="button" onClick={() => appendToken('^3', true)} className={sciKey} aria-label="Cube">
                x³
              </button>
              <button type="button" onClick={() => appendToken('^', true)} className={sciKey} aria-label="Power x to the y">
                xʸ
              </button>
              <button type="button" onClick={handleReciprocal} className={sciKey} aria-label="Reciprocal 1 divided by x">
                1/x
              </button>
              <button type="button" onClick={() => appendToken('!', true)} className={sciKey} aria-label="Factorial">
                n!
              </button>

              {/* Row 4 */}
              <button type="button" onClick={() => appendToken('(')} className={sciKey} aria-label="Open parenthesis">
                (
              </button>
              <button type="button" onClick={() => appendToken(')')} className={sciKey} aria-label="Close parenthesis">
                )
              </button>
              <button type="button" onClick={() => appendToken('π')} className={sciKey} aria-label="Pi constant">
                π
              </button>
              <button type="button" onClick={() => appendToken('e')} className={sciKey} aria-label="Euler constant e">
                e
              </button>
              <button type="button" onClick={handleNegate} className={sciKey} aria-label="Toggle positive or negative sign">
                ±
              </button>
            </div>
          )}

          {/* Basic Arithmetic Keypad */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              className={`${keyBase} min-h-[44px] md:min-h-[56px] bg-rose-50 dark:bg-[#221216] hover:bg-rose-100 dark:hover:bg-[#31181F] border border-rose-200/80 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm sm:text-base font-semibold tracking-wide`}
              aria-label="All Clear"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className={`${keyBase} min-h-[44px] md:min-h-[56px] bg-slate-200/80 dark:bg-[#171B24] hover:bg-slate-300/80 dark:hover:bg-[#222836] border border-slate-200 dark:border-white/[0.06] text-slate-800 dark:text-[#E2E8F0]`}
              aria-label="Delete last character"
            >
              <Delete className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button type="button" onClick={() => appendToken('%', true)} className={opKey} aria-label="Percent">
              %
            </button>
            <button type="button" onClick={() => appendToken('÷', true)} className={opKey} aria-label="Divide">
              ÷
            </button>

            <button type="button" onClick={() => appendToken('7')} className={numKey}>7</button>
            <button type="button" onClick={() => appendToken('8')} className={numKey}>8</button>
            <button type="button" onClick={() => appendToken('9')} className={numKey}>9</button>
            <button type="button" onClick={() => appendToken('×', true)} className={opKey} aria-label="Multiply">
              ×
            </button>

            <button type="button" onClick={() => appendToken('4')} className={numKey}>4</button>
            <button type="button" onClick={() => appendToken('5')} className={numKey}>5</button>
            <button type="button" onClick={() => appendToken('6')} className={numKey}>6</button>
            <button type="button" onClick={() => appendToken('-', true)} className={opKey} aria-label="Subtract">
              −
            </button>

            <button type="button" onClick={() => appendToken('1')} className={numKey}>1</button>
            <button type="button" onClick={() => appendToken('2')} className={numKey}>2</button>
            <button type="button" onClick={() => appendToken('3')} className={numKey}>3</button>
            <button type="button" onClick={() => appendToken('+', true)} className={opKey} aria-label="Add">
              +
            </button>

            <button
              type="button"
              onClick={() => appendToken('0')}
              className={`${numKey} col-span-2`}
            >
              0
            </button>
            <button type="button" onClick={() => appendToken('.')} className={numKey} aria-label="Decimal point">
              .
            </button>
            <button
              type="button"
              onClick={handleEvaluate}
              className={`${keyBase} min-h-[44px] md:min-h-[56px] bg-[#0066CC] hover:bg-[#0055AA] dark:bg-[#2E9BFF] dark:hover:bg-[#49A9FF] text-white dark:text-black text-xl sm:text-2xl font-semibold shadow-sm`}
              aria-label="Equals"
            >
              =
            </button>
          </div>
        </div>

        {/* Keyboard hint line */}
        <p className="mt-4 hidden text-center text-xs text-slate-500 dark:text-[#64748B] sm:block">
          Keyboard supported · Numbers, + − × ÷ ^ ( ) % ! · Enter to evaluate · Esc to clear · p for π
        </p>
      </section>

      {/* Desktop History Rail */}
      <aside
        className="hidden h-full min-h-[540px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F1F4F9] dark:border-white/[0.07] dark:bg-[#080A0E] lg:flex"
        aria-label="Calculation History"
      >
        {renderHistoryList(false)}
      </aside>

      {/* Mobile History Bottom Sheet */}
      {mobileHistoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Calculation History"
          onClick={() => setMobileHistoryOpen(false)}
        >
          <div
            className="flex h-[70vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-[#F6F8FB] dark:border-white/10 dark:bg-[#080A0E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto my-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            <div className="flex-1 overflow-hidden">{renderHistoryList(true)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
