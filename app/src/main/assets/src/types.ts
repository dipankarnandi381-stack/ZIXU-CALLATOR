import type { AngleMode } from './utils/mathEngine';

export type AppView = 'calculator' | 'tools' | 'android' | 'settings';

export type ToolId = 'unit' | 'currency' | 'percentage' | 'date' | 'bmi' | 'base';

export interface HistoryItem {
  id: string;
  expression: string;
  resultRaw: string;
  resultFormatted: string;
  angleMode: AngleMode;
  timestamp: number;
}

export interface CalcSettings {
  theme: 'dark' | 'light';
  angleMode: AngleMode;
  precision: number;
  thousandsSeparator: boolean;
  scientificNotation: boolean;
  haptics: boolean;
  scientificExpanded: boolean;
}

export const DEFAULT_SETTINGS: CalcSettings = {
  theme: 'dark',
  angleMode: 'DEG',
  precision: 10,
  thousandsSeparator: true,
  scientificNotation: true,
  haptics: true,
  scientificExpanded: true,
};
