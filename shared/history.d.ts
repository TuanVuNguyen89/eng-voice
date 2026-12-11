import type { SessionListItem } from './apiClient';

export type Group = 'Today' | 'Yesterday' | 'Earlier this week' | 'Older';
export type GroupKey = 'today' | 'yesterday' | 'week' | 'older';

export function formatDate(iso: string): string;
export function formatTime(iso: string): string;
export function groupKey(iso: string, now?: Date): GroupKey;
export function groupOf(iso: string, now?: Date): Group;
export function whenLabel(iso: string, group: Group): string;
type Keyed = Pick<SessionListItem, 'topic_id'> & { scenario?: { id: string } | null };

export function filterKey(s: Keyed): string;
export function groupSessions<T extends Keyed & Pick<SessionListItem, 'topic_name' | 'title' | 'created_at'>>(
  sessions: T[],
  options?: { query?: string; topicId?: string; now?: Date },
): { key: GroupKey; name: Group; items: T[] }[];
export function topicsUsed(sessions: (Keyed & Pick<SessionListItem, 'topic_name'>)[]): [string, string][];
