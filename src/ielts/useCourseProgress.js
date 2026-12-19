import { useCallback, useEffect, useState } from 'react';
import { emptyProgress, readProgress, saveProgress } from './engine.js';

const STORAGE_KEY = 'lugaish_ielts_mastery_v1';
function storage() { try { return window.localStorage; } catch { return null; } }

export function useCourseProgress() {
  const [progress, setProgress] = useState(() => readProgress(storage(), STORAGE_KEY));
  const [saved, setSaved] = useState(true);
  useEffect(() => { setSaved(saveProgress(storage(), STORAGE_KEY, progress)); }, [progress]);
  const updateEntry = useCallback((key, patch) => {
    setProgress(current => ({ ...current, entries: { ...current.entries, [key]: { ...current.entries[key], ...(typeof patch === 'function' ? patch(current.entries[key] || {}) : patch) } } }));
  }, []);
  const updateSettings = useCallback(patch => setProgress(current => ({ ...current, ...patch })), []);
  const reset = useCallback(() => setProgress(emptyProgress()), []);
  return { progress, saved, updateEntry, updateSettings, reset };
}

export function downloadProgress(progress) {
  const blob = new Blob([JSON.stringify({ ...progress, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lugaish-ielts-progress.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
