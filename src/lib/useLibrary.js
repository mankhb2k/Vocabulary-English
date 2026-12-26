import { useEffect, useState } from 'react';
import { apiJson, cardFromDatabase, uniqueCards } from './vocabulary.js';

let request = null;

// Library and Practice read the same cards, so they are fetched once.
function loadLibrary() {
  if (!request) {
    request = apiJson('/api/vocabulary?scope=all')
      .then((payload) => uniqueCards((payload.items || []).map(cardFromDatabase)))
      .catch((error) => { request = null; throw error; });
  }
  return request;
}

export function useLibrary(enabled = true) {
  const [state, setState] = useState({ cards: [], loading: true, error: '' });

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    loadLibrary()
      .then((cards) => { if (!cancelled) setState({ cards, loading: false, error: '' }); })
      .catch((error) => { if (!cancelled) setState({ cards: [], loading: false, error: error.message || 'Could not load the library.' }); });
    return () => { cancelled = true; };
  }, [enabled]);

  return state;
}
