/**
 * ZIXU CALLATOR — Pure Conversion & Tool Calculations
 * Covers Unit Converter, Percentage, Date Difference/Offset, BMI, and Number Base (BigInt).
 */

export type UnitCategory =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'time'
  | 'data';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: number; // ignored for temperature
}

export const UNIT_CATEGORIES: Record<
  UnitCategory,
  { label: string; units: UnitDefinition[] }
> = {
  length: {
    label: 'Length',
    units: [
      { id: 'm', label: 'Meter', symbol: 'm', toBase: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', toBase: 1000 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', toBase: 0.01 },
      { id: 'mm', label: 'Millimeter', symbol: 'mm', toBase: 0.001 },
      { id: 'mi', label: 'Mile', symbol: 'mi', toBase: 1609.344 },
      { id: 'yd', label: 'Yard', symbol: 'yd', toBase: 0.9144 },
      { id: 'ft', label: 'Foot', symbol: 'ft', toBase: 0.3048 },
      { id: 'in', label: 'Inch', symbol: 'in', toBase: 0.0254 },
    ],
  },
  mass: {
    label: 'Mass',
    units: [
      { id: 'kg', label: 'Kilogram', symbol: 'kg', toBase: 1 },
      { id: 'g', label: 'Gram', symbol: 'g', toBase: 0.001 },
      { id: 'mg', label: 'Milligram', symbol: 'mg', toBase: 1e-6 },
      { id: 't', label: 'Metric Ton', symbol: 't', toBase: 1000 },
      { id: 'lb', label: 'Pound', symbol: 'lb', toBase: 0.45359237 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', toBase: 0.028349523125 },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'f', label: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'k', label: 'Kelvin', symbol: 'K', toBase: 1 },
    ],
  },
  area: {
    label: 'Area',
    units: [
      { id: 'sqm', label: 'Square Meter', symbol: 'm²', toBase: 1 },
      { id: 'sqkm', label: 'Square Kilometer', symbol: 'km²', toBase: 1e6 },
      { id: 'sqft', label: 'Square Foot', symbol: 'ft²', toBase: 0.09290304 },
      { id: 'acre', label: 'Acre', symbol: 'ac', toBase: 4046.8564224 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', toBase: 10000 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'l', label: 'Liter', symbol: 'L', toBase: 1 },
      { id: 'ml', label: 'Milliliter', symbol: 'mL', toBase: 0.001 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', toBase: 1000 },
      { id: 'gal', label: 'US Gallon', symbol: 'gal', toBase: 3.785411784 },
      { id: 'qt', label: 'US Quart', symbol: 'qt', toBase: 0.946352946 },
      { id: 'floz', label: 'US Fluid Ounce', symbol: 'fl oz', toBase: 0.0295735295625 },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { id: 'mps', label: 'Meters/sec', symbol: 'm/s', toBase: 1 },
      { id: 'kmh', label: 'Kilometers/hr', symbol: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles/hr', symbol: 'mph', toBase: 0.44704 },
      { id: 'knot', label: 'Knot', symbol: 'kn', toBase: 0.5144444444 },
    ],
  },
  time: {
    label: 'Time',
    units: [
      { id: 's', label: 'Second', symbol: 's', toBase: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', toBase: 60 },
      { id: 'h', label: 'Hour', symbol: 'h', toBase: 3600 },
      { id: 'd', label: 'Day', symbol: 'd', toBase: 86400 },
      { id: 'wk', label: 'Week', symbol: 'wk', toBase: 604800 },
    ],
  },
  data: {
    label: 'Data',
    units: [
      { id: 'b', label: 'Byte', symbol: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobyte (KB)', symbol: 'KB', toBase: 1024 },
      { id: 'mb', label: 'Megabyte (MB)', symbol: 'MB', toBase: 1024 ** 2 },
      { id: 'gb', label: 'Gigabyte (GB)', symbol: 'GB', toBase: 1024 ** 3 },
      { id: 'tb', label: 'Terabyte (TB)', symbol: 'TB', toBase: 1024 ** 4 },
    ],
  },
};

export function convertUnit(
  value: number,
  category: UnitCategory,
  fromId: string,
  toId: string,
): number {
  if (!Number.isFinite(value)) return NaN;
  if (fromId === toId) return value;

  if (category === 'temperature') {
    let celsius = value;
    if (fromId === 'f') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'k') celsius = value - 273.15;

    if (toId === 'c') return celsius;
    if (toId === 'f') return (celsius * 9) / 5 + 32;
    if (toId === 'k') return celsius + 273.15;
    return NaN;
  }

  const units = UNIT_CATEGORIES[category].units;
  const fromUnit = units.find((u) => u.id === fromId);
  const toUnit = units.find((u) => u.id === toId);
  if (!fromUnit || !toUnit) return NaN;

  const baseValue = value * fromUnit.toBase;
  return baseValue / toUnit.toBase;
}

// Percentage calculations
export function percentOf(percent: number, total: number): number {
  return (percent / 100) * total;
}

export function whatPercentOf(part: number, total: number): number | null {
  if (total === 0) return null;
  return (part / total) * 100;
}

export function percentChange(from: number, to: number): number | null {
  if (from === 0) return null;
  return ((to - from) / Math.abs(from)) * 100;
}

// Date calculations (UTC-safe to avoid DST off-by-one errors)
export interface DateDifference {
  totalDays: number;
  weeks: number;
  remainingDays: number;
  years: number;
  months: number;
  days: number;
  isNegative: boolean;
}

export function calculateDateDifference(startIso: string, endIso: string): DateDifference | null {
  const sParts = startIso.split('-').map(Number);
  const eParts = endIso.split('-').map(Number);
  if (sParts.length !== 3 || eParts.length !== 3 || sParts.some(Number.isNaN) || eParts.some(Number.isNaN)) {
    return null;
  }

  const sDate = new Date(Date.UTC(sParts[0], sParts[1] - 1, sParts[2]));
  const eDate = new Date(Date.UTC(eParts[0], eParts[1] - 1, eParts[2]));
  const diffMs = eDate.getTime() - sDate.getTime();
  const isNegative = diffMs < 0;

  const [a, b] = isNegative ? [eDate, sDate] : [sDate, eDate];
  const totalDays = Math.round(Math.abs(diffMs) / 86_400_000);
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  let years = b.getUTCFullYear() - a.getUTCFullYear();
  let months = b.getUTCMonth() - a.getUTCMonth();
  let days = b.getUTCDate() - a.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0));
    days += prevMonthEnd.getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { totalDays, weeks, remainingDays, years, months, days, isNegative };
}

export function addDateOffset(
  baseIso: string,
  amount: number,
  unit: 'days' | 'weeks' | 'months' | 'years',
  operation: 'add' | 'subtract',
): string | null {
  const parts = baseIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN) || !Number.isFinite(amount)) {
    return null;
  }
  const signed = operation === 'add' ? Math.trunc(amount) : -Math.trunc(amount);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));

  if (unit === 'days') d.setUTCDate(d.getUTCDate() + signed);
  else if (unit === 'weeks') d.setUTCDate(d.getUTCDate() + signed * 7);
  else if (unit === 'months') d.setUTCMonth(d.getUTCMonth() + signed);
  else if (unit === 'years') d.setUTCFullYear(d.getUTCFullYear() + signed);

  return d.toISOString().slice(0, 10);
}

// BMI calculations
export interface BmiResult {
  bmi: number;
  category: 'Underweight' | 'Normal weight' | 'Overweight' | 'Obese';
  healthyMinKg: number;
  healthyMaxKg: number;
}

export function calculateBmiMetric(weightKg: number, heightCm: number): BmiResult | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  let category: BmiResult['category'] = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal weight';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';

  return {
    bmi,
    category,
    healthyMinKg: 18.5 * heightM * heightM,
    healthyMaxKg: 24.9 * heightM * heightM,
  };
}

// Number base conversion using BigInt for precision on large integers
export type NumberBase = 2 | 8 | 10 | 16;

const BASE_REGEX: Record<NumberBase, RegExp> = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^[0-9]+$/,
  16: /^[0-9a-fA-F]+$/,
};

export interface BaseConversionResult {
  ok: true;
  bin: string;
  oct: string;
  dec: string;
  hex: string;
}

export function parseBigIntInBase(raw: string, base: NumberBase): bigint | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  const negative = cleaned.startsWith('-');
  const body = negative ? cleaned.slice(1) : cleaned;
  if (!body || !BASE_REGEX[base].test(body)) {
    return null;
  }
  let value: bigint;
  if (base === 2) value = BigInt(`0b${body}`);
  else if (base === 8) value = BigInt(`0o${body}`);
  else if (base === 16) value = BigInt(`0x${body}`);
  else value = BigInt(body);
  return negative ? -value : value;
}

export function convertAllBases(
  raw: string,
  fromBase: NumberBase,
): BaseConversionResult | { ok: false; error: string } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return { ok: true, bin: '', oct: '', dec: '', hex: '' };
  }
  const value = parseBigIntInBase(cleaned, fromBase);
  if (value === null) {
    const names: Record<NumberBase, string> = {
      2: 'binary (0-1)',
      8: 'octal (0-7)',
      10: 'decimal (0-9)',
      16: 'hexadecimal (0-9, A-F)',
    };
    return { ok: false, error: `Invalid ${names[fromBase]} value` };
  }
  const sign = value < 0n ? '-' : '';
  const abs = value < 0n ? -value : value;
  return {
    ok: true,
    bin: sign + abs.toString(2),
    oct: sign + abs.toString(8),
    dec: sign + abs.toString(10),
    hex: sign + abs.toString(16).toUpperCase(),
  };
}
