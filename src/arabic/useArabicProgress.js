import { useCallback, useEffect, useState } from 'react';
import { readProgress, saveProgress, sanitizeProgress } from './engine.js';
export const ARABIC_STORAGE_KEY = 'lugaish_arabic_year_v1';
const storage = () => { try { return window.localStorage; } catch { return null; } };
export function useArabicProgress() {
  const [progress, setProgress] = useState(() => readProgress(storage(), ARABIC_STORAGE_KEY));
  const [saved, setSaved] = useState(true);
  useEffect(() => { setSaved(saveProgress(storage(), ARABIC_STORAGE_KEY, progress)); }, [progress]);
  const updateEntry = useCallback((id, patch) => setProgress(current => ({ ...current, entries: { ...current.entries, [id]: { ...current.entries[id], ...(typeof patch === 'function' ? patch(current.entries[id] || {}) : patch), updatedAt: new Date().toISOString() } } })), []);
  const updateSettings = useCallback(patch => setProgress(current => ({ ...current, ...patch })), []);
  const updateWord = useCallback((key, value) => setProgress(current => ({ ...current, words: { ...current.words, [key]: value } })), []);
  const restore = useCallback(value => setProgress(sanitizeProgress(value)), []);
  return { progress, saved, updateEntry, updateSettings, updateWord, restore };
}
export function exportArabicProgress(progress) {
  const blob = new Blob([JSON.stringify({ ...progress, course: 'lugaish-arabic-year', exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'lugaish-arabic-progress.json'; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
