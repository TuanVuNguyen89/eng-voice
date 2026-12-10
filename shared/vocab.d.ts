import type { Grade, VocabItem } from './apiClient';

export const GRADES: Grade[];
export const REVIEW_BATCH: number;
export function vocabKey(text: string): string;
type Schedule = Pick<VocabItem, 'due_at' | 'reviewed_at'>;

export function isDue(item: Schedule, now?: number): boolean;
export function dueItems<T extends Schedule>(items: T[], now?: number): T[];
export function nextDue(items: Schedule[], now?: number): number | null;
export function suggestGrade(score: number | null | undefined): Grade | null;
export function intervalLabel(days: number): string;
export function dueLabel(item: Schedule, now?: number): string;
