/** Offline-safe Auto-Save for review and upload drafts (always local, works with no network). */
import { useEffect, useRef, useState } from 'react';

const PREFIX = 'krulongmue:draft:';
export interface Draft<T> { data: T; savedAt: string }

export function loadDraft<T>(key: string): Draft<T> | null {
  try { const raw = localStorage.getItem(PREFIX + key); return raw ? (JSON.parse(raw) as Draft<T>) : null; } catch { return null; }
}
export function clearDraft(key: string) { localStorage.removeItem(PREFIX + key); }
export function saveDraft<T>(key: string, data: T): string {
  const savedAt = new Date().toISOString();
  try { localStorage.setItem(PREFIX + key, JSON.stringify({ data, savedAt })); } catch {
    // quota exceeded (e.g. large photos) → save without images
    localStorage.setItem(PREFIX + key, JSON.stringify({ data: { ...(data as object), images: [] }, savedAt }));
  }
  return savedAt;
}

/** Debounced auto-save. Returns the last saved timestamp (or null) for the "Auto-saved" status chip. */
export function useAutoSave<T>(key: string, data: T, enabled = true, delayMs = 700) {
  const [savedAt, setSavedAt] = useState<string | null>(() => loadDraft<T>(key)?.savedAt ?? null);
  const first = useRef(true);
  useEffect(() => {
    if (!enabled) return;
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => setSavedAt(saveDraft(key, data)), delayMs);
    return () => clearTimeout(t);
  }, [key, JSON.stringify(data), enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return savedAt;
}
