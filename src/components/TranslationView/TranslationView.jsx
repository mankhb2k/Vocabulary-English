import styles from './TranslationView.module.css';
import { Badge, Button, Card, Dropdown, EmptyState, Field, IconButton, SearchInput, Select, Sheet, TextArea } from '../ui/index.js';
import { Page, PageHeader } from '../layout/index.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, PanelRightClose, PanelRightOpen, Volume2, X } from 'lucide-react';
import { apiJson } from '../../lib/vocabulary.js';
import { HistorySidebar } from '../HistorySidebar/HistorySidebar.jsx';
import { useSidebarOpen } from '../../hooks/useSidebarOpen.js';
import { createTranslationSamples } from '../../mock/translation-samples.js';

const MAX_LENGTH = 5000;
const LANGUAGES = {
  vi: { name: 'Tiếng Việt', speech: 'vi-VN', placeholder: 'Nhập câu tiếng Việt...' },
  en: { name: 'English', speech: 'en-US', placeholder: 'Type in English...' },
};
const directionOf = (item) => (item?.direction === 'en-vi' ? 'en-vi' : 'vi-en');
const sidesOf = (direction) => direction.split('-');

const devSamples = import.meta.env.DEV ? createTranslationSamples() : [];
const localDate = (date = new Date()) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const asDate = (value) => { const date = new Date(`${String(value || '').replace(' ', 'T')}Z`); return Number.isNaN(date.getTime()) ? new Date() : date; };
const dateRange = (value) => { const [year, month, day] = value.split('-').map(Number); return { from: new Date(year, month - 1, day).toISOString(), to: new Date(year, month - 1, day + 1).toISOString() }; };

function withDevSamples(items, day = '') {
  const merged = new Map(items.map((item) => [item.id, item]));
  devSamples.filter((item) => !day || localDate(asDate(item.createdAt)) === day).forEach((item) => merged.set(item.id, item));
  return [...merged.values()];
}

function addDemoDays(days) {
  const merged = new Map(days.map((item) => [item.day, { ...item, count: Number(item.count || 0) }]));
  for (const item of devSamples) {
    const day = localDate(asDate(item.createdAt));
    const current = merged.get(day) || { day, count: 0, latest_at: item.createdAt, latest_source: '', latest_translation: '' };
    current.count += 1;
    if (!current.latest_at || asDate(item.createdAt) >= asDate(current.latest_at)) {
      current.latest_at = item.createdAt; current.latest_source = item.sourceText; current.latest_translation = item.translatedText;
    }
    merged.set(day, current);
  }
  return [...merged.values()].sort((a, b) => b.day.localeCompare(a.day));
}

export function TranslationView({ active, onToast }) {
  const [items, setItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [source, setSource] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [direction, setDirection] = useState('vi-en');
  const [result, setResult] = useState('');
  const [translating, setTranslating] = useState(false);
  const [historyOpen, setHistoryOpen, docked] = useSidebarOpen();
  const [historyMode, setHistoryMode] = useState(false);
  const [date, setDate] = useState('all');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [month, setMonth] = useState(localDate().slice(0, 7));
  const [selectedDays, setSelectedDays] = useState([]);
  const [draftDays, setDraftDays] = useState([]);
  const [voices, setVoices] = useState([]);
  const [voiceUri, setVoiceUri] = useState(() => localStorage.getItem('englishCardsUsVoice') || '');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const paginationLock = useRef(false);
  const requestId = useRef(0);
  const [copiedItemId, setCopiedItemId] = useState(null);
  const copiedTimer = useRef(null);
  const translationId = useRef(0);
  const [from, to] = sidesOf(direction);

  const visibleItems = useMemo(() => items.filter((item) => !search || `${item.sourceText} ${item.translatedText}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).sort((a, b) => asDate(b.createdAt) - asDate(a.createdAt)), [items, search]);
  const filteredGroups = useMemo(() => groups.filter((group) => (!selectedDays.length || selectedDays.includes(group.day)) && (!search || `${group.latest_source || ''} ${group.latest_translation || ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))), [groups, selectedDays, search]);

  const loadDays = useCallback(async () => {
    try {
      const params = new URLSearchParams({ group: 'days', offsetMinutes: String(new Date().getTimezoneOffset()) });
      const payload = await apiJson(`/api/translations?${params}`);
      setGroups(addDemoDays(payload.days || []));
    } catch (error) { if (devSamples.length) setGroups(addDemoDays([])); else onToast(error.message); }
  }, [onToast]);

  const loadAll = useCallback(async ({ reset = true } = {}) => {
    if (!reset && (loadingOlder || paginationLock.current || !hasMore || historyMode)) return;
    const id = reset ? ++requestId.current : requestId.current;
    if (reset) { setItems(withDevSamples([])); setCursor(null); setHasMore(false); }
    else {
      paginationLock.current = true;
      setLoadingOlder(true);
    }
    try {
      const params = new URLSearchParams({ limit: '30' });
      if (!reset && cursor) { params.set('before', cursor.createdAt); params.set('beforeId', cursor.id); }
      const payload = await apiJson(`/api/translations?${params}`);
      if (id !== requestId.current) return;
      setItems((current) => {
        const merged = new Map((reset ? [] : current).map((item) => [item.id, item]));
        (payload.items || []).forEach((item) => merged.set(item.id, item));
        return withDevSamples([...merged.values()]);
      });
      setHasMore(Boolean(payload.hasMore)); setCursor(payload.nextCursor || null);
    } catch (error) {
      if (id === requestId.current) {
        if (devSamples.length && reset) { setItems(devSamples); setHasMore(false); setCursor(null); }
        else onToast(error.message);
      }
    }
    finally {
      if (id === requestId.current) setLoadingOlder(false);
      paginationLock.current = false;
    }
  }, [cursor, hasMore, historyMode, loadingOlder, onToast]);

  const loadDate = useCallback(async (day) => {
    const id = ++requestId.current;
    setItems([]); setBusy(true);
    try {
      const range = dateRange(day);
      const params = new URLSearchParams({ ...range, limit: '500' });
      const payload = await apiJson(`/api/translations?${params}`);
      if (id === requestId.current) setItems(withDevSamples(payload.items || [], day));
    } catch (error) { if (id === requestId.current) { if (devSamples.length) setItems(withDevSamples([], day)); else onToast(error.message); } }
    finally { if (id === requestId.current) setBusy(false); }
  }, [onToast]);

  useEffect(() => {
    if (!active) return;
    if (historyMode && date !== 'all') loadDate(date);
    else loadAll({ reset: true });
  // The request helpers intentionally stay out of this dependency list: state
  // updates during pagination must not restart the active history request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, historyMode, date]);

  useEffect(() => {
    if (!active && !historyOpen) return;
    loadDays();
  }, [active, historyOpen, loadDays]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return undefined;
    const refresh = () => setVoices(window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().replace('_', '-') === 'en-us'));
    refresh(); window.speechSynthesis.addEventListener('voiceschanged', refresh);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh);
  }, []);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const submit = async (event) => {
    event?.preventDefault();
    const sourceText = source.trim();
    if (!sourceText || translating) return;
    const id = ++translationId.current;
    setTranslating(true); setResult('');
    try {
      const payload = await apiJson('/api/translations', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sourceText, direction }) });
      const item = payload.item;
      // The text may have been edited while waiting; the history still gets the entry.
      if (id === translationId.current) setResult(item.translatedText);
      setSearch('');
      setItems((current) => [...current.filter((entry) => entry.id !== item.id), item]);
      // A new entry belongs to today, so leave an older day's list.
      if (historyMode) { setHistoryMode(false); setDate('all'); }
      loadDays();
    } catch (error) {
      // `npm run dev` without the API still gets a result to lay the page out with.
      if (import.meta.env.DEV) {
        const item = { id: crypto.randomUUID(), sourceText, direction, translatedText: `Mock translation for preview: ${sourceText}`, createdAt: new Date().toISOString().replace('Z', ''), isMock: true };
        if (id === translationId.current) setResult(item.translatedText);
        setItems((current) => [...current, item]);
      } else onToast(error.message);
    } finally {
      setTranslating(false);
    }
  };

  const editSource = (value) => { translationId.current += 1; setSource(value); setResult(''); };
  const swap = () => {
    translationId.current += 1;
    setDirection(`${to}-${from}`);
    if (result) { setSource(result); setResult(source); }
  };
  const reuse = (item) => {
    translationId.current += 1;
    setDirection(directionOf(item)); setSource(item.sourceText); setResult(item.translatedText);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const speak = (text, language = 'en') => {
    if (!('speechSynthesis' in window)) return onToast('Speech playback is not supported in this browser.');
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = LANGUAGES[language].speech;
    const available = language === 'en' ? voices : window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('vi'));
    const voice = (language === 'en' && available.find((item) => item.voiceURI === voiceUri)) || available.find((item) => item.default) || available[0];
    if (voice) utterance.voice = voice;
    else if (language === 'vi') return onToast('This device has no Vietnamese voice.');
    window.speechSynthesis.speak(utterance);
  };
  const copy = async (text, message, itemId = null) => {
    try {
      await navigator.clipboard.writeText(text);
      if (itemId) {
        setCopiedItemId(itemId);
        window.clearTimeout(copiedTimer.current);
        copiedTimer.current = window.setTimeout(() => setCopiedItemId(null), 2000);
      }
      onToast(message);
    } catch { onToast('Unable to copy this text.'); }
  };
  const openDay = (day) => { setDate(day); setMonth(day.slice(0, 7)); setHistoryMode(true); if (!docked) setHistoryOpen(false); setCalendarOpen(false); };
  const changeMonth = (amount) => { const [year, monthValue] = month.split('-').map(Number); const next = new Date(year, monthValue - 1 + amount, 1); setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`); };
  const yearNum = Number(month.slice(0, 4)); const monthNum = Number(month.slice(5, 7));
  const calendarCells = useMemo(() => { const first = new Date(yearNum, monthNum - 1, 1).getDay(); const count = new Date(yearNum, monthNum, 0).getDate(); return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)]; }, [month, yearNum, monthNum]);
  const activeDateLabel = selectedDays.length ? `${selectedDays.length} ${selectedDays.length === 1 ? 'day' : 'days'} selected` : 'All dates';

  const historyCount = <span className={styles.count}>{filteredGroups.reduce((total, item) => total + Number(item.count || 0), 0)} translations</span>;
  const historyLabel = historyOpen ? 'Close translation history' : 'Open translation history';
  const HistoryIcon = historyOpen ? PanelRightClose : PanelRightOpen;

  const historyContent = <>
    <div className={styles.filters}>
      <div className={styles.dateFilter}>
        <span>Go to day</span>
        <Button variant="secondary" fullWidth className={styles.dateTrigger} aria-expanded={calendarOpen} onClick={() => setCalendarOpen((value) => !value)} iconEnd={<ChevronDown size={16} aria-hidden="true" />}>{activeDateLabel}</Button>
        {calendarOpen && <div className={styles.calendar} role="group" aria-label="Filter history by date">
          <div className={styles.calendarHeader}>
            <IconButton label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={16} aria-hidden="true" /></IconButton>
            <Select aria-label="Month" value={monthNum} onChange={(event) => setMonth(`${yearNum}-${String(event.target.value).padStart(2, '0')}`)}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2020, index, 1).toLocaleDateString('en-US', { month: 'short' })}</option>)}</Select>
            <Select aria-label="Year" value={yearNum} onChange={(event) => setMonth(`${event.target.value}-${String(monthNum).padStart(2, '0')}`)}>{Array.from({ length: Math.max(5, yearNum - 2018 + 1) }, (_, index) => 2018 + index).map((year) => <option key={year}>{year}</option>)}</Select>
            <IconButton label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={16} aria-hidden="true" /></IconButton>
          </div>
          <div className={styles.weekdays} aria-hidden="true">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day}>{day}</span>)}</div>
          <div className={styles.days}>{calendarCells.map((day, index) => day ? <button key={day} type="button" className={styles.day} aria-pressed={draftDays.includes(day)} onClick={() => setDraftDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day])}>{Number(day.slice(-2))}</button> : <span key={`blank-${index}`}/>)}</div>
          <div className={styles.calendarFooter}>
            <span>{draftDays.length ? `${draftDays.length} selected` : 'All dates'}</span>
            <Button variant="subtle" size="small" onClick={() => { setSelectedDays([]); setDraftDays([]); }}>All</Button>
            <Button variant="subtle" size="small" onClick={() => { setDraftDays(selectedDays); setCalendarOpen(false); }}>Cancel</Button>
            <Button variant="primary" size="small" onClick={() => { setSelectedDays(draftDays); setCalendarOpen(false); }}>Apply filter</Button>
          </div>
        </div>}
      </div>
      <SearchInput label="Search translations" placeholder="Search history" value={search} onChange={(event) => setSearch(event.target.value)} />
    </div>
    <div className={styles.dayList} aria-live="polite">
      {filteredGroups.length ? filteredGroups.map((group) => <Card key={group.day} className={styles.dayItem} onClick={() => { setSearch(''); openDay(group.day); }}>
        <span className={styles.dayHeading}><strong>{asDate(`${group.day} 12:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}</strong><small>{group.count} translations</small></span>
        <span className={styles.dayPreview}><span>{group.latest_source}</span><span>{group.latest_translation}</span></span>
      </Card>) : <EmptyState>{groups.length ? 'No translations match your search.' : 'No translations saved yet.'}</EmptyState>}
    </div>
  </>;

  const copyButton = (value, key) => <IconButton onClick={() => copy(value, 'Copied.', key)} label={copiedItemId === key ? 'Copied' : 'Copy'} disabled={!value}>{copiedItemId === key ? <Check className={styles.copied} size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}</IconButton>;
  const speakButton = (value, language) => <IconButton onClick={() => speak(value, language)} label={`Read ${LANGUAGES[language].name} aloud`} disabled={!value}><Volume2 size={18} aria-hidden="true" /></IconButton>;

  return <Page active={active} id="view-translate" className={styles.page}>
    <section className={`${styles.shell}${docked && historyOpen ? ` ${styles.withHistory}` : ''}`}>
      <div className={styles.main}>
        <PageHeader eyebrow="TRANSLATE" title="Vietnamese and English" description="Translated by Google. Every translation is kept in your history." />

        <div className={styles.topActions}>
          <Dropdown
            panelClassName={styles.voicePanel}
            id="translation-voice-panel"
            label="US English voice settings"
            open={voiceOpen}
            onOpenChange={setVoiceOpen}
            trigger={<Button variant="secondary" aria-label="Choose US English voice" icon={<Volume2 size={18} aria-hidden="true" />}>US voice</Button>}
          >
            <Field label="US English voice">
              <Select id="translation-voice-select" value={voiceUri} onChange={(event) => { setVoiceUri(event.target.value); if (event.target.value) localStorage.setItem('englishCardsUsVoice', event.target.value); else localStorage.removeItem('englishCardsUsVoice'); }}>
                <option value="">Auto (US English)</option>
                {voices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang}){voice.default ? ' — default' : ''}</option>)}
              </Select>
            </Field>
            <Button variant="primary" onClick={() => speak('This is a sample of the selected US English voice.')}>Preview voice</Button>
            <p>Voices available on this device</p>
          </Dropdown>
          <IconButton variant="iconOutline" label={historyLabel} title={historyLabel} aria-controls="translation-history-panel" aria-expanded={historyOpen} onClick={() => setHistoryOpen((value) => !value)}><HistoryIcon size={21} aria-hidden="true" /></IconButton>
        </div>

        <Card className={styles.translator}>
          <form id="translation-form" onSubmit={submit}>
            <div className={styles.languages}>
              <span>{LANGUAGES[from].name}</span>
              <IconButton variant="iconOutline" label="Swap languages" onClick={swap}><ArrowLeftRight size={18} aria-hidden="true" /></IconButton>
              <span>{LANGUAGES[to].name}</span>
            </div>
            <div className={styles.panes}>
              <div className={styles.pane}>
                <label className="sr-only" htmlFor="translation-source">Text in {LANGUAGES[from].name}</label>
                <TextArea bare className={styles.sourceInput} id="translation-source" name="sourceText" lang={from} rows="4" maxLength={MAX_LENGTH} placeholder={LANGUAGES[from].placeholder} value={source} onChange={(event) => editSource(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }}/>
                <div className={styles.paneActions}>
                  {speakButton(source.trim(), from)}
                  <IconButton label="Clear text" onClick={() => editSource('')} disabled={!source}><X size={18} aria-hidden="true" /></IconButton>
                  <span className={styles.counter}>{source.length}/{MAX_LENGTH}</span>
                </div>
              </div>
              <div className={`${styles.pane} ${styles.resultPane}`}>
                <div className={styles.result} lang={to} aria-live="polite">{translating ? <span className={styles.typing} role="status" aria-label="Translating"><span /><span /><span /></span> : result || <span className={styles.placeholder}>Translation</span>}</div>
                <div className={styles.paneActions}>
                  {speakButton(result, to)}
                  {copyButton(result, 'result')}
                </div>
              </div>
            </div>
            <div className={styles.submitRow}><Button variant="primary" type="submit" loading={translating} disabled={!source.trim()}>Translate</Button></div>
          </form>
        </Card>

        <div className={styles.listHeading}>
          <h2>{historyMode && date !== 'all' ? asDate(`${date} 12:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Recent'}</h2>
          {historyMode && <Button variant="secondary" size="small" onClick={() => { setHistoryMode(false); setDate('all'); setSearch(''); }}>Back to recent</Button>}
        </div>
        <div className={styles.list} id="translation-list">
          {visibleItems.length ? visibleItems.map((item) => {
            const [itemFrom, itemTo] = sidesOf(directionOf(item));
            return <Card as="article" className={styles.entry} key={item.id}>
              <button type="button" className={styles.entryText} onClick={() => reuse(item)}>
                <span className={styles.entrySource} lang={itemFrom}>{item.sourceText}</span>
                <span className={styles.entryResult} lang={itemTo}>{item.translatedText}</span>
              </button>
              <div className={styles.entryMeta}>
                <span>{LANGUAGES[itemFrom].name} → {LANGUAGES[itemTo].name}</span>
                <time>{asDate(item.createdAt).toLocaleString([], { day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit' })}</time>
                {item.isMock && <Badge tone="warning">DEMO</Badge>}
                <span className={styles.entryActions}>{speakButton(item.translatedText, itemTo)}{copyButton(item.translatedText, item.id)}</span>
              </div>
            </Card>;
          }) : <EmptyState>{busy ? 'Loading translations…' : 'Your translations will appear here.'}</EmptyState>}
          {hasMore && !historyMode && <Button variant="secondary" loading={loadingOlder} onClick={() => loadAll({ reset: false })}>Load older</Button>}
        </div>
      </div>

      {docked
        ? <HistorySidebar className={styles.historySidebar} openClassName={styles.isOpen} id="translation-history-panel" label="Translation history by day" open={historyOpen}>
          <div className={styles.historyHeading}><div><strong>History</strong>{historyCount}</div><IconButton label="Close history" onClick={() => setHistoryOpen(false)}><X size={18} aria-hidden="true" /></IconButton></div>
          {historyContent}
        </HistorySidebar>
        : <Sheet id="translation-history-panel" title="History" open={active && historyOpen} onClose={() => setHistoryOpen(false)}>
          {historyCount}
          {historyContent}
        </Sheet>}
    </section>
  </Page>;
}
