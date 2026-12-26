import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { normalizeWord, toggleWord, wordSet } from './practice.js';

export const FAVORITES_KEY = 'englishCardsFavorites';
// The key keeps its old name so words marked on the former Hard words page stay learned.
export const LEARNED_KEY = 'englishCardsHardWordsLearned';

const CHANGED = 'english-cards-storage';

function subscribe(onChange) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(key) {
  try { return localStorage.getItem(key) || '[]'; }
  catch { return '[]'; }
}

function parse(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  } catch { return []; }
}

// A list of words kept in this browser. Every page that reads the same key updates together.
export function useStoredWords(key) {
  const raw = useSyncExternalStore(subscribe, () => read(key));
  const set = useMemo(() => wordSet(parse(raw)), [raw]);
  const has = useCallback((word) => set.has(normalizeWord(word)), [set]);
  const toggle = useCallback((word) => {
    try { localStorage.setItem(key, JSON.stringify(toggleWord(parse(read(key)), word))); }
    catch { return; }
    window.dispatchEvent(new Event(CHANGED));
  }, [key]);
  return { set, has, toggle };
}
