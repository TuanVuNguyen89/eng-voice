import type { ProgressDay } from './apiClient';

export function dayName(iso: string, opts: Intl.DateTimeFormatOptions): string;
export function axisLabel(days: Pick<ProgressDay, 'date'>[], i: number): string;
export function tipSide(i: number, count: number): 'start' | 'end' | '';
export function sentencesLabel(n: number): string;
