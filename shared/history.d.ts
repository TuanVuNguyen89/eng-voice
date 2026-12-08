import type { SessionListItem } from './apiClient';

export type Group = 'Today' | 'Yesterday' | 'Earlier this week' | 'Older';

export function formatDate(iso: string): string;
export function formatTime(iso: string): string;
export function groupOf(iso: string, now?: Date): Group;
export function whenLabel(iso: string, group: Group): string;
export function groupSessions<
  T extends Pick<SessionListItem, 'topic_id' | 'topic_name' | 'title' | 'created_at'>,
>(sessions: T[], options?: { query?: string; topicId?: string; now?: Date }): { name: Group; items: T[] }[];
export function topicsUsed(sessions: Pick<SessionListItem, 'topic_id' | 'topic_name'>[]): [string, string][];
