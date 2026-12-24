import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  addDateOffset,
  calculateBmiMetric,
  calculateDateDifference,
  convertAllBases,
  convertUnit,
  percentChange,
  percentOf,
  whatPercentOf,
  type NumberBase,
  type UnitCategory,
} from '../utils/converters';
import { formatNumber } from '../utils/mathEngine';
import type { ToolId } from '../types';

const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'unit', label: 'Units' },
  { id: 'currency', label: 'Currency' },
  { id: 'percentage', label: 'Percentage' },
  { id: 'date', label: 'Date' },
  { id: 'bmi', label: 'BMI' },
  { id: 'base', label: 'Base' },
];

const CURRENCIES: { code: string; name: string }[] = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'SAR', name: 'Saudi Riyal' },
  { code: 'KRW', name: 'South Korean Won' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'BDT', name: 'Bangladeshi Taka' },
  { code: 'BRL', name: 'Brazilian Real' },
];

const RATES_CACHE_KEY = 'zixu_fx_rates_cache_v1';

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  updatedUtc: string;
  fetchedAt: number;
}

const inputCls =
  'w-full min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-base text-[#0B1220] tabular-nums transition-colors focus:border-[#0066CC] focus:outline-none dark:border-white/[0.08] dark:bg-black dark:text-[#F4F7FB] dark:focus:border-[#2E9BFF]';

const selectCls =
  'w-full min-h-[48px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0B1220] transition-colors focus:border-[#0066CC] focus:outline-none dark:border-white/[0.08] dark:bg-black dark:text-[#F4F7FB] dark:focus:border-[#2E9BFF]';

const labelCls = 'mb-1.5 block text-xs font-medium text-slate-600 dark:text-[#94A3B8]';

function UnitConverterTool() {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [fromId, setFromId] = useState('km');
  const [toId, setToId] = useState('m');
  const [inputValue, setInputValue] = useState('1');

  const units = UNIT_CATEGORIES[category].units;

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const nextUnits = UNIT_CATEGORIES[next].units;
    setFromId(nextUnits[0].id);
    setToId(nextUnits[1]?.id ?? nextUnits[0].id);
  };

  const result = useMemo(() => {
    const num = Number(inputValue);
    if (inputValue.trim() === '' || Number.isNaN(num)) return null;
    return convertUnit(num, category, fromId, toId);
  }, [inputValue, category, fromId, toId]);

  const toSymbol = units.find((u) => u.id === toId)?.symbol ?? '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Unit category">
        {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat
                ? 'bg-[#0066CC] text-white dark:bg-[#2E9BFF] dark:text-black'
                : 'bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-[#14171E] dark:text-[#CBD5E1] dark:hover:bg-[#1D222D]'
            }`}
            aria-pressed={category === cat}
          >
            {UNIT_CATEGORIES[cat].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-3">
          <div>
            <label htmlFor="unit-from-val" className={labelCls}>
              Value
            </label>
            <input
              id="unit-from-val"
              type="number"
              step="any"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className={inputCls}
              placeholder="Enter value"
            />
          </div>
          <div>
            <label htmlFor="unit-from" className={labelCls}>
              From unit
            </label>
            <select
              id="unit-from"
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className={selectCls}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFromId(toId);
            setToId(fromId);
          }}
          className="flex h-12 w-12 items-center justify-center self-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#0066CC] hover:text-[#0066CC] dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] dark:hover:border-[#2E9BFF] dark:hover:text-[#5EB2FF] cursor-pointer md:mb-0"
          aria-label="Swap units"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        <div className="space-y-3">
          <div>
            <span className={labelCls}>Converted result</span>
            <div
              data-testid="unit-result"
              className="flex min-h-[48px] items-center rounded-xl border border-[#0066CC]/20 bg-[#E8F1FC]/70 px-4 py-2.5 font-mono text-lg font-semibold text-[#0055AA] tabular-nums dark:border-[#2E9BFF]/25 dark:bg-[#0D1E33] dark:text-[#7CC2FF]"
            >
              {result === null
                ? '—'
                : `${formatNumber(result, { precision: 10, thousandsSeparator: true })} ${toSymbol}`}
            </div>
          </div>
          <div>
            <label htmlFor="unit-to" className={labelCls}>
              To unit
            </label>
            <select
              id="unit-to"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className={selectCls}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

function CurrencyConverterTool() {
  const [amount, setAmount] = useState('100');
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('EUR');
  const [cache, setCache] = useState<CachedRates | null>(() => {
    try {
      const raw = localStorage.getItem(RATES_CACHE_KEY);
      return raw ? (JSON.parse(raw) as CachedRates) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!res.ok) {
        throw new Error(`Exchange API returned ${res.status}`);
      }
      const data = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };
      if (data.result !== 'success' || !data.rates) {
        throw new Error('Unexpected response from exchange-rate API');
      }
      const next: CachedRates = {
        base: 'USD',
        rates: data.rates,
        updatedUtc: data.time_last_update_utc ?? new Date().toUTCString(),
        fetchedAt: Date.now(),
      };
      setCache(next);
      try {
        localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
    } catch {
      setError('Unable to reach live exchange-rate API. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stale = !cache || Date.now() - cache.fetchedAt > 3_600_000;
    if (stale) {
      void fetchRates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const converted = useMemo(() => {
    if (!cache) return null;
    const num = Number(amount);
    if (amount.trim() === '' || Number.isNaN(num)) return null;
    const fromRate = cache.rates[fromCode];
    const toRate = cache.rates[toCode];
    if (!fromRate || !toRate) return null;
    return {
      value: (num / fromRate) * toRate,
      unitRate: toRate / fromRate,
    };
  }, [cache, amount, fromCode, toCode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600 dark:text-[#94A3B8]">
          {cache ? (
            <span>Last updated · {cache.updatedUtc}</span>
          ) : loading ? (
            <span>Fetching live exchange rates...</span>
          ) : (
            <span>Live exchange rates via open.er-api.com</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void fetchRates()}
          disabled={loading}
          className="flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0066CC] hover:text-[#0066CC] disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] dark:hover:border-[#2E9BFF] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Updating' : 'Refresh rates'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          {error}
          {cache ? ' Showing your last cached rates below.' : ''}
        </div>
      )}

      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-3">
          <div>
            <label htmlFor="fx-amount" className={labelCls}>
              Amount
            </label>
            <input
              id="fx-amount"
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="fx-from" className={labelCls}>
              From currency
            </label>
            <select
              id="fx-from"
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              className={selectCls}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFromCode(toCode);
            setToCode(fromCode);
          }}
          className="flex h-12 w-12 items-center justify-center self-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#0066CC] hover:text-[#0066CC] dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] dark:hover:border-[#2E9BFF] cursor-pointer"
          aria-label="Swap currencies"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        <div className="space-y-3">
          <div>
            <span className={labelCls}>Converted amount</span>
            <div className="flex min-h-[48px] items-center rounded-xl border border-[#0066CC]/20 bg-[#E8F1FC]/70 px-4 py-2.5 font-mono text-lg font-semibold text-[#0055AA] tabular-nums dark:border-[#2E9BFF]/25 dark:bg-[#0D1E33] dark:text-[#7CC2FF]">
              {converted
                ? `${formatNumber(converted.value, { precision: 8, thousandsSeparator: true })} ${toCode}`
                : '—'}
            </div>
          </div>
          <div>
            <label htmlFor="fx-to" className={labelCls}>
              To currency
            </label>
            <select
              id="fx-to"
              value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              className={selectCls}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {converted && (
        <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
          1 {fromCode} = {formatNumber(converted.unitRate, { precision: 6 })} {toCode}
        </p>
      )}
    </div>
  );
}

function PercentageTool() {
  const [p1, setP1] = useState('15');
  const [v1, setV1] = useState('200');
  const [p2, setP2] = useState('25');
  const [v2, setV2] = useState('200');
  const [fromVal, setFromVal] = useState('100');
  const [toVal, setToVal] = useState('125');

  const r1 = p1 !== '' && v1 !== '' ? percentOf(Number(p1), Number(v1)) : null;
  const r2 = p2 !== '' && v2 !== '' ? whatPercentOf(Number(p2), Number(v2)) : null;
  const r3 = fromVal !== '' && toVal !== '' ? percentChange(Number(fromVal), Number(toVal)) : null;

  return (
    <div className="divide-y divide-slate-200 dark:divide-white/[0.07]">
      {/* Mode 1 */}
      <div className="grid grid-cols-1 items-end gap-4 pb-6 md:grid-cols-[1fr_1fr_1fr]">
        <div>
          <label htmlFor="pct-x" className={labelCls}>
            What is X%
          </label>
          <input id="pct-x" type="number" value={p1} onChange={(e) => setP1(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="pct-y" className={labelCls}>
            Of value Y
          </label>
          <input id="pct-y" type="number" value={v1} onChange={(e) => setV1(e.target.value)} className={inputCls} />
        </div>
        <div>
          <span className={labelCls}>Result</span>
          <div data-testid="pct-result-1" className="flex min-h-[48px] items-center rounded-xl border border-[#0066CC]/20 bg-[#E8F1FC]/70 px-4 font-mono text-lg font-semibold text-[#0055AA] tabular-nums dark:border-[#2E9BFF]/25 dark:bg-[#0D1E33] dark:text-[#7CC2FF]">
            {r1 !== null && Number.isFinite(r1) ? formatNumber(r1) : '—'}
          </div>
        </div>
      </div>

      {/* Mode 2 */}
      <div className="grid grid-cols-1 items-end gap-4 py-6 md:grid-cols-[1fr_1fr_1fr]">
        <div>
          <label htmlFor="pct-part" className={labelCls}>
            Value X is what %
          </label>
          <input id="pct-part" type="number" value={p2} onChange={(e) => setP2(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="pct-total" className={labelCls}>
            Of total Y
          </label>
          <input id="pct-total" type="number" value={v2} onChange={(e) => setV2(e.target.value)} className={inputCls} />
        </div>
        <div>
          <span className={labelCls}>Percentage</span>
          <div className="flex min-h-[48px] items-center rounded-xl border border-slate-200 bg-white px-4 font-mono text-lg font-semibold text-[#0B1220] tabular-nums dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#F4F7FB]">
            {r2 === null ? 'Cannot divide by 0' : `${formatNumber(r2)}%`}
          </div>
        </div>
      </div>

      {/* Mode 3 */}
      <div className="grid grid-cols-1 items-end gap-4 pt-6 md:grid-cols-[1fr_1fr_1fr]">
        <div>
          <label htmlFor="pct-from" className={labelCls}>
            From value
          </label>
          <input id="pct-from" type="number" value={fromVal} onChange={(e) => setFromVal(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="pct-to" className={labelCls}>
            To value
          </label>
          <input id="pct-to" type="number" value={toVal} onChange={(e) => setToVal(e.target.value)} className={inputCls} />
        </div>
        <div>
          <span className={labelCls}>Percentage change</span>
          <div className="flex min-h-[48px] items-center rounded-xl border border-slate-200 bg-white px-4 font-mono text-lg font-semibold text-[#0B1220] tabular-nums dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#F4F7FB]">
            {r3 === null
              ? 'Invalid base (0)'
              : `${r3 > 0 ? '+' : ''}${formatNumber(r3)}%`}
          </div>
        </div>
      </div>
    </div>
  );
}

function DateTool() {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const [baseDate, setBaseDate] = useState(today);
  const [offsetVal, setOffsetVal] = useState('14');
  const [offsetUnit, setOffsetUnit] = useState<'days' | 'weeks' | 'months' | 'years'>('days');
  const [offsetOp, setOffsetOp] = useState<'add' | 'subtract'>('add');

  const diff = useMemo(() => calculateDateDifference(startDate, endDate), [startDate, endDate]);
  const shifted = useMemo(
    () => addDateOffset(baseDate, Number(offsetVal), offsetUnit, offsetOp),
    [baseDate, offsetVal, offsetUnit, offsetOp],
  );

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 text-sm font-semibold text-[#0B1220] dark:text-[#F4F7FB]">
          Difference between dates
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="date-start" className={labelCls}>
              Start date
            </label>
            <input
              id="date-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="date-end" className={labelCls}>
              End date
            </label>
            <input
              id="date-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        {diff && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#0066CC]/20 bg-[#E8F1FC]/70 p-4 dark:border-[#2E9BFF]/25 dark:bg-[#0D1E33]">
              <div className="text-xs text-slate-600 dark:text-[#94A3B8]">Total days</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#0055AA] tabular-nums dark:text-[#7CC2FF]">
                {diff.isNegative ? '−' : ''}
                {diff.totalDays.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#14171E]">
              <div className="text-xs text-slate-600 dark:text-[#94A3B8]">Breakdown</div>
              <div className="mt-1 font-mono text-base font-semibold text-[#0B1220] tabular-nums dark:text-[#F4F7FB]">
                {diff.years}y · {diff.months}m · {diff.days}d
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#14171E]">
              <div className="text-xs text-slate-600 dark:text-[#94A3B8]">Weeks</div>
              <div className="mt-1 font-mono text-base font-semibold text-[#0B1220] tabular-nums dark:text-[#F4F7FB]">
                {diff.weeks} wk · {diff.remainingDays} d
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-6 dark:border-white/[0.07]">
        <h3 className="mb-4 text-sm font-semibold text-[#0B1220] dark:text-[#F4F7FB]">
          Add or subtract time
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="date-base" className={labelCls}>
              Base date
            </label>
            <input id="date-base" type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="date-op" className={labelCls}>
              Operation
            </label>
            <select
              id="date-op"
              value={offsetOp}
              onChange={(e) => setOffsetOp(e.target.value as 'add' | 'subtract')}
              className={selectCls}
            >
              <option value="add">Add (+)</option>
              <option value="subtract">Subtract (−)</option>
            </select>
          </div>
          <div>
            <label htmlFor="date-amount" className={labelCls}>
              Amount
            </label>
            <input id="date-amount" type="number" min="0" value={offsetVal} onChange={(e) => setOffsetVal(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="date-unit" className={labelCls}>
              Unit
            </label>
            <select
              id="date-unit"
              value={offsetUnit}
              onChange={(e) => setOffsetUnit(e.target.value as 'days' | 'weeks' | 'months' | 'years')}
              className={selectCls}
            >
              <option value="days">Days</option>
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
              <option value="years">Years</option>
            </select>
          </div>
        </div>
        {shifted && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-base font-semibold text-[#0B1220] tabular-nums dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#F4F7FB]">
            Resulting date · {shifted}
          </div>
        )}
      </div>
    </div>
  );
}

function BmiTool() {
  const [system, setSystem] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [weightLb, setWeightLb] = useState('154');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('9');

  const result = useMemo(() => {
    if (system === 'metric') {
      return calculateBmiMetric(Number(weightKg), Number(heightCm));
    }
    const kg = Number(weightLb) * 0.45359237;
    const cm = (Number(heightFt) * 12 + Number(heightIn)) * 2.54;
    return calculateBmiMetric(kg, cm);
  }, [system, weightKg, heightCm, weightLb, heightFt, heightIn]);

  const indicatorPercent = result
    ? Math.max(2, Math.min(98, ((result.bmi - 12) / (40 - 12)) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#14171E]" role="group" aria-label="Measurement system">
        {(['metric', 'imperial'] as const).map((sys) => (
          <button
            key={sys}
            type="button"
            onClick={() => setSystem(sys)}
            className={`min-h-[36px] rounded-lg px-4 text-xs font-medium capitalize transition-colors cursor-pointer ${
              system === sys
                ? 'bg-white text-[#0B1220] shadow-xs dark:bg-[#232A36] dark:text-[#F4F7FB]'
                : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8]'
            }`}
            aria-pressed={system === sys}
          >
            {sys}
          </button>
        ))}
      </div>

      {system === 'metric' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bmi-weight-kg" className={labelCls}>
              Weight (kg)
            </label>
            <input id="bmi-weight-kg" type="number" step="any" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-height-cm" className={labelCls}>
              Height (cm)
            </label>
            <input id="bmi-height-cm" type="number" step="any" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputCls} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="bmi-weight-lb" className={labelCls}>
              Weight (lb)
            </label>
            <input id="bmi-weight-lb" type="number" step="any" value={weightLb} onChange={(e) => setWeightLb(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-height-ft" className={labelCls}>
              Height (ft)
            </label>
            <input id="bmi-height-ft" type="number" value={heightFt} onChange={(e) => setHeightFt(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-height-in" className={labelCls}>
              Height (in)
            </label>
            <input id="bmi-height-in" type="number" value={heightIn} onChange={(e) => setHeightIn(e.target.value)} className={inputCls} />
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-black">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Body Mass Index</div>
              <div data-testid="bmi-value" className="mt-1 font-mono text-4xl font-semibold text-[#0B1220] tabular-nums dark:text-[#F4F7FB]">
                {result.bmi.toFixed(1)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-[#0066CC] dark:text-[#5EB2FF]">
                {result.category}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
                Healthy range: {result.healthyMinKg.toFixed(1)}–{result.healthyMaxKg.toFixed(1)} kg
              </div>
            </div>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1C212B]">
            <div className="grid h-full w-full grid-cols-4">
              <div className="bg-sky-400" />
              <div className="bg-emerald-500" />
              <div className="bg-amber-400" />
              <div className="bg-rose-500" />
            </div>
            <div
              className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded-full bg-[#0B1220] ring-2 ring-white dark:bg-white dark:ring-black"
              style={{ left: `${indicatorPercent}%` }}
            />
          </div>
          <div className="grid grid-cols-4 text-[11px] text-slate-500 dark:text-[#64748B]">
            <span>Under &lt;18.5</span>
            <span>Normal 18.5–24.9</span>
            <span>Over 25–29.9</span>
            <span className="text-right">Obese 30+</span>
          </div>
        </div>
      )}
    </div>
  );
}

function BaseConverterTool() {
  const [sourceBase, setSourceBase] = useState<NumberBase>(10);
  const [values, setValues] = useState({ bin: '11111111', oct: '377', dec: '255', hex: 'FF' });
  const [error, setError] = useState<string | null>(null);

  const handleEdit = (base: NumberBase, raw: string) => {
    setSourceBase(base);
    const key = base === 2 ? 'bin' : base === 8 ? 'oct' : base === 10 ? 'dec' : 'hex';
    const res = convertAllBases(raw, base);
    if (!res.ok) {
      setError(res.error);
      setValues((prev) => ({ ...prev, [key]: raw }));
      return;
    }
    setError(null);
    setValues({ bin: res.bin, oct: res.oct, dec: res.dec, hex: res.hex });
  };

  const fields: { base: NumberBase; key: keyof typeof values; label: string; placeholder: string }[] = [
    { base: 10, key: 'dec', label: 'Decimal (Base 10)', placeholder: '0–9' },
    { base: 16, key: 'hex', label: 'Hexadecimal (Base 16)', placeholder: '0–9, A–F' },
    { base: 2, key: 'bin', label: 'Binary (Base 2)', placeholder: '0–1' },
    { base: 8, key: 'oct', label: 'Octal (Base 8)', placeholder: '0–7' },
  ];

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
        Edit any field below to convert instantly using exact integer precision.
      </p>
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <div key={f.key}>
            <label htmlFor={`base-${f.key}`} className={labelCls}>
              {f.label} {sourceBase === f.base ? '· Active' : ''}
            </label>
            <input
              id={`base-${f.key}`}
              type="text"
              value={values[f.key]}
              onChange={(e) => handleEdit(f.base, e.target.value)}
              placeholder={f.placeholder}
              className={`${inputCls} ${
                sourceBase === f.base
                  ? 'border-[#0066CC] dark:border-[#2E9BFF]'
                  : ''
              }`}
              spellCheck={false}
              autoComplete="off"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ToolsView() {
  const [activeTool, setActiveTool] = useState<ToolId>('unit');

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 pb-24 pt-4 sm:px-6 lg:pb-12 lg:pt-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1220] dark:text-[#F4F7FB]">
            Utility Suite
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#94A3B8]">
            Six dedicated converters and calculators, built offline-first.
          </p>
        </div>
      </div>

      {/* Tool segmented bar */}
      <div
        className="mb-6 flex gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Calculator tools"
      >
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            role="tab"
            aria-selected={activeTool === tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`min-h-[42px] rounded-xl px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTool === tool.id
                ? 'bg-[#0066CC] text-white dark:bg-[#2E9BFF] dark:text-black'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/[0.07] dark:bg-[#0D1016] dark:text-[#CBD5E1] dark:hover:bg-[#151A24]'
            }`}
          >
            {tool.label}
          </button>
        ))}
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-[#F1F4F9] p-5 dark:border-white/[0.07] dark:bg-[#080A0E] sm:p-7">
        {activeTool === 'unit' && <UnitConverterTool />}
        {activeTool === 'currency' && <CurrencyConverterTool />}
        {activeTool === 'percentage' && <PercentageTool />}
        {activeTool === 'date' && <DateTool />}
        {activeTool === 'bmi' && <BmiTool />}
        {activeTool === 'base' && <BaseConverterTool />}
      </div>
    </div>
  );
}
