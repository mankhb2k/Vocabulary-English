import styles from './PracticeView.module.css';
import { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { BackButton, Button, Card, Checkbox, EmptyState, Select } from '../ui/index.js';
import { Page, PageHeader, Toolbar, ToolbarGroup } from '../layout/index.js';
import { buildDeck, canPractise, filterCards, PRACTICE_MODES } from '../../lib/practice.js';
import { PARTS_OF_SPEECH, topicLabel } from '../../lib/vocabulary.js';
import { useLibrary } from '../../lib/useLibrary.js';
import { FAVORITES_KEY, LEARNED_KEY, useStoredWords } from '../../lib/useStoredWords.js';
import { PracticeQuestion } from './PracticeQuiz.jsx';

const RECENT_LIMIT = 50;
const recentKey = (mode) => `englishCardsPracticeRecent:${mode}`;
const startFilters = { group: 'all', type: 'all', topic: 'all', status: 'unlearned', starredOnly: false };

function readRecent(mode) {
  try {
    const saved = JSON.parse(localStorage.getItem(recentKey(mode)) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

export function PracticeView({ active, onOpenCard }) {
  // Cards are only requested once the page has been opened.
  const [opened, setOpened] = useState(active);
  if (active && !opened) setOpened(true);
  const { cards, loading, error } = useLibrary(opened);
  const learned = useStoredWords(LEARNED_KEY);
  const starred = useStoredWords(FAVORITES_KEY);
  const [filters, setFilters] = useState(startFilters);
  const [quiz, setQuiz] = useState(null);

  const groups = useMemo(() => [...new Set(cards.map((card) => card.group).filter(Boolean))].sort(), [cards]);
  const types = useMemo(() => PARTS_OF_SPEECH.filter((name) => cards.some((card) => card.partsOfSpeech.includes(name))), [cards]);
  const topics = useMemo(() => [...new Set(cards.map((card) => card.topic))].sort(), [cards]);
  const selection = useMemo(() => filterCards(cards, filters, learned.set, starred.set), [cards, filters, learned.set, starred.set]);
  const available = useMemo(() => new Set(PRACTICE_MODES.filter((mode) => selection.some((card) => canPractise(mode.id, card))).map((mode) => mode.id)), [selection]);
  const learnedCount = useMemo(() => cards.filter((card) => learned.has(card.english)).length, [cards, learned]);

  const setFilter = (name) => (event) => setFilters((current) => ({ ...current, [name]: event.target.value }));

  const start = (mode) => {
    const recent = readRecent(mode);
    const deck = buildDeck(mode, selection, cards, { recent });
    if (!deck.length) return;
    try { localStorage.setItem(recentKey(mode), JSON.stringify([...recent, ...deck.map((question) => question.card.english)].slice(-RECENT_LIMIT))); }
    catch { /* Without storage, questions can simply repeat sooner. */ }
    setQuiz((current) => ({ mode, deck, index: 0, score: 0, run: (current?.run || 0) + 1 }));
    window.scrollTo({ top: 0 });
  };

  const question = quiz?.deck[quiz.index];

  return <Page active={active} id="view-practice">
    {!quiz ? <>
      <PageHeader
        eyebrow="PRACTICE"
        title="Practise your words"
        description="Questions come from your library. Choose the cards, then a practice style."
        actions={<div className={styles.stats}>
          <span><strong>{cards.length.toLocaleString('en-US')}</strong> cards</span>
          <span><strong>{learnedCount.toLocaleString('en-US')}</strong> learned</span>
        </div>}
      />
      <Toolbar className={styles.toolbar}>
        <ToolbarGroup className={styles.filters}>
          <Select aria-label="Filter by word group" value={filters.group} onChange={setFilter('group')}>
            <option value="all">All groups</option>
            {groups.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select aria-label="Filter by part of speech" value={filters.type} onChange={setFilter('type')}>
            <option value="all">All types</option>
            {types.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select aria-label="Filter by topic" value={filters.topic} onChange={setFilter('topic')}>
            <option value="all">All topics</option>
            {topics.map((item) => <option key={item} value={item}>{topicLabel(item)}</option>)}
          </Select>
          <Select aria-label="Filter by learning status" value={filters.status} onChange={setFilter('status')}>
            <option value="unlearned">To learn</option>
            <option value="learned">Learned</option>
            <option value="all">All statuses</option>
          </Select>
          <Checkbox className={styles.starred} label="Starred only" checked={filters.starredOnly} onChange={(event) => setFilters((current) => ({ ...current, starredOnly: event.target.checked }))} />
        </ToolbarGroup>
      </Toolbar>

      {error ? <div role="alert"><EmptyState>{error}</EmptyState></div> : <>
        <p className={styles.count} role="status">{loading ? 'Loading cards…' : selection.length
          ? `${selection.length.toLocaleString('en-US')} ${selection.length === 1 ? 'card' : 'cards'} to practise. Each round asks up to 10.`
          : 'No cards match these filters. Choose other filters.'}</p>
        <div className={styles.modeGrid}>
          {PRACTICE_MODES.map((mode) => <Button key={mode.id} variant="tile" data-mode={mode.id} onClick={() => start(mode.id)} disabled={!available.has(mode.id)}>
            <strong>{mode.title}</strong><span>{mode.text}</span>
          </Button>)}
        </div>
      </>}
    </> : <section className={styles.practice} aria-live="polite">
      <BackButton onClick={() => setQuiz(null)}>Back to practice</BackButton>
      {question ? <PracticeQuestion
        key={`${quiz.run}-${quiz.index}`}
        active={active}
        mode={quiz.mode}
        question={question}
        number={quiz.index + 1}
        total={quiz.deck.length}
        score={quiz.score}
        learned={learned.has(question.card.english)}
        onToggleLearned={() => learned.toggle(question.card.english)}
        onOpenCard={() => onOpenCard(question.card.english)}
        onScore={() => setQuiz((current) => ({ ...current, score: current.score + 1 }))}
        onNext={() => setQuiz((current) => ({ ...current, index: current.index + 1 }))}
      /> : <Card padded className={styles.practiceCard}>
        <div className={styles.completeIcon}><Check size={27} aria-hidden="true" /></div>
        <p className="eyebrow">PRACTICE COMPLETE</p>
        <h2>You got {quiz.score} out of {quiz.deck.length}</h2>
        <p className={styles.intro}>Keep reviewing these words to make them easier to recall.</p>
        <div className={styles.completeActions}>
          <Button variant="primary" onClick={() => start(quiz.mode)} disabled={!available.has(quiz.mode)} icon={<RotateCcw size={16} aria-hidden="true" />}>Try again</Button>
          <Button variant="secondary" onClick={() => setQuiz(null)}>Choose another</Button>
        </div>
      </Card>}
    </section>}
  </Page>;
}
