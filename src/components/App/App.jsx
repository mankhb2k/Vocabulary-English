import { AppShell } from '../layout/index.js';
import { Toast } from '../ui/index.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from '../Sidebar/Sidebar.jsx';
import { LibraryView } from '../LibraryView/LibraryView.jsx';
import { TranslationView } from '../TranslationView/TranslationView.jsx';
import { NotesView } from '../NotesView/NotesView.jsx';
import { PracticeView } from '../PracticeView/PracticeView.jsx';

function readRoute() {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash.startsWith('library/')) return { view: 'library', card: hash.slice('library/'.length) };
  // Old links keep working: Hard words (#ask, #hardwords) became Practice, and #add became #notes.
  const view = { ask: 'practice', hardwords: 'practice', add: 'notes' }[hash] || hash;
  return { view: ['library', 'translate', 'notes', 'practice'].includes(view) ? view : 'library', card: '' };
}

export function App() {
  const [route, setRoute] = useState(readRoute);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const onPopState = (event) => {
      const next = readRoute();
      setRoute(next);
      // A card reopens at its top; lists and practice questions return to where they were left.
      // Wait for the earlier page to be drawn before scrolling.
      const top = next.card ? 0 : event.state?.scrollY || 0;
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.scrollTo(0, top)));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((view, card = '') => {
    const hash = card ? `#library/${encodeURIComponent(card)}` : view === 'library' ? '' : `#${view}`;
    // depth counts the steps taken inside the app, so Back knows it has somewhere to return to.
    const depth = (window.history.state?.depth || 0) + 1;
    const routeState = { app: 'english-cards', view, depth, ...(card ? { card } : {}) };
    window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
    window.history.pushState(routeState, '', `${window.location.pathname}${window.location.search}${hash}`);
    setRoute({ view, card });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // A card opened straight from a link has no earlier step, so Back goes to the library.
  const goBack = useCallback(() => {
    if (window.history.state?.depth) window.history.back();
    else navigate('library');
  }, [navigate]);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  return <>
    <AppShell navigation={<Sidebar view={route.view} onNavigate={navigate}/>}>
      <LibraryView active={route.view === 'library'} cardWord={route.card} onNavigate={navigate} onBack={goBack} onToast={notify}/>
      <TranslationView active={route.view === 'translate'} onToast={notify}/>
      <NotesView active={route.view === 'notes'} onOpenCard={(card) => navigate('library', card)} onToast={notify}/>
      <PracticeView active={route.view === 'practice'} onOpenCard={(card) => navigate('library', card)}/>
    </AppShell>
    <Toast message={toast}/>
  </>;
}
