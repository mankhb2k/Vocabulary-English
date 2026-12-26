import { AppShell } from '../layout/index.js';
import { Toast } from '../ui/index.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from '../Sidebar/Sidebar.jsx';
import { LibraryView } from '../LibraryView/LibraryView.jsx';
import { TranslationView } from '../TranslationView/TranslationView.jsx';
import { NotesView } from '../NotesView/NotesView.jsx';
import { HardWordsView } from '../HardWordsView/HardWordsView.jsx';

function readRoute() {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash.startsWith('library/')) return { view: 'library', card: hash.slice('library/'.length) };
  // Old links keep working: #ask was renamed to #hardwords and #add to #notes.
  const view = { ask: 'hardwords', add: 'notes' }[hash] || hash;
  return { view: ['library', 'translate', 'notes', 'hardwords'].includes(view) ? view : 'library', card: '' };
}

export function App() {
  const [route, setRoute] = useState(readRoute);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((view, card = '') => {
    const hash = card ? `#library/${encodeURIComponent(card)}` : view === 'library' ? '' : `#${view}`;
    const routeState = { app: 'english-cards', view, ...(card ? { card } : {}) };
    window.history.pushState(routeState, '', `${window.location.pathname}${window.location.search}${hash}`);
    setRoute({ view, card });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  return <>
    <AppShell navigation={<Sidebar view={route.view} onNavigate={navigate}/>}>
      <LibraryView active={route.view === 'library'} cardWord={route.card} onNavigate={navigate} onToast={notify}/>
      <TranslationView active={route.view === 'translate'} onToast={notify}/>
      <NotesView active={route.view === 'notes'} onOpenCard={(card) => navigate('library', card)} onToast={notify}/>
      <HardWordsView active={route.view === 'hardwords'}/>
    </AppShell>
    <Toast message={toast}/>
  </>;
}
