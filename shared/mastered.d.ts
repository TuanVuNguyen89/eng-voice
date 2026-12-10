export interface MasteredCache {
  owner: string;
  items: string[];
  pending: string[]; // mastered on this device, not yet on the server
}

export const UPLOAD_LIMIT: number;
export function cacheFor(saved: unknown, username: string): MasteredCache;
export function addLocal(cache: MasteredCache, text: string): MasteredCache;
export function nextUpload(cache: MasteredCache): string[];
export function applyServer(cache: MasteredCache, serverItems: string[], sent?: string[]): MasteredCache;
