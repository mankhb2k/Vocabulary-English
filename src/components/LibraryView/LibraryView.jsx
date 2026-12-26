import styles from './LibraryView.module.css';
import { Badge, Button, Card, ChipGroup, EmptyState, IconButton, SearchInput, Select } from '../ui/index.js';
import { CardGrid, Page, PageHeader, Toolbar, ToolbarGroup } from '../layout/index.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Shuffle, Star } from 'lucide-react';
import { CardDetail } from './CardDetail.jsx';
import { CaptionedImage } from './CaptionedImage.jsx';
import { matchedWord, matchesQuery, PARTS_OF_SPEECH, PLACEHOLDER_IMAGE, topicLabel } from '../../lib/vocabulary.js';
import { speak } from '../../lib/speak.js';
import { useLibrary } from '../../lib/useLibrary.js';
import { FAVORITES_KEY, LEARNED_KEY, useStoredWords } from '../../lib/useStoredWords.js';

const topics = [['all', 'All'], ['daily', 'Daily'], ['greetings', 'Conversation'], ['work', 'Work'], ['travel', 'Travel']];
const PAGE_SIZE = 60;

function CardTile({ card, favorite, match, onOpen }) {
  const [image, setImage] = useState(card.imageUrl || PLACEHOLDER_IMAGE);
  return <Card as="article" className={styles.tile} onClick={onOpen} aria-label={`View details for ${card.english}`}>
    <CaptionedImage className={styles.tileImage} src={image} onError={() => setImage('/placeholder-1.png')} caption={card.captions[0]} alt={`Illustration for ${card.english}`} loading="lazy"/>
    <div className={styles.tileBody}>
      <div>
        <div className={styles.tileTop}><span className={styles.badges}>{card.partsOfSpeech.map((name) => <Badge key={name}>{name}</Badge>)}</span><Star className={styles.favoriteIcon} size={16} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" /></div>
        <h3>{card.english}</h3>
        {card.meaning && <p className={styles.tileMeaning} lang="vi">{card.meaning}</p>}
        <p>{card.senses[0]?.definition || card.definition}</p>
        {match && <span className={styles.match}>Includes: {match}</span>}
      </div>
      <div className={styles.tileFooter}><span>{topicLabel(card.topic)}</span><span className={styles.tileLink}>View details <ArrowRight size={14} aria-hidden="true" /></span></div>
    </div>
  </Card>;
}

export function LibraryView({ active, cardWord, onNavigate, onBack, onToast }) {
  const { cards } = useLibrary();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [wordType, setWordType] = useState('all');
  const [sort, setSort] = useState('az');
  const [randomOrder, setRandomOrder] = useState([]);
  const [selected, setSelected] = useState(null);
  const [shown, setShown] = useState(PAGE_SIZE);
  const favorites = useStoredWords(FAVORITES_KEY);
  const learned = useStoredWords(LEARNED_KEY);

  const filtered = useMemo(() => {
    let result = cards.filter((card) => (topic === 'all' || card.topic === topic) && (wordType === 'all' || card.partsOfSpeech.includes(wordType)) && matchesQuery(card, query));
    if (sort === 'random') {
      const lookup = new Map(result.map((card) => [card.id || card.english.toLowerCase(), card]));
      result = randomOrder.map((id) => lookup.get(id)).filter(Boolean).concat(result.filter((card) => !randomOrder.includes(card.id || card.english.toLowerCase())));
    } else result.sort((a, b) => a.english.localeCompare(b.english, undefined, { sensitivity: 'base' }));
    return result;
  }, [cards, topic, wordType, query, sort, randomOrder]);

  // A new search, filter or order starts again from the first page.
  useEffect(() => { setShown(PAGE_SIZE); }, [topic, wordType, query, sort, randomOrder]);

  const wordTypes = useMemo(() => PARTS_OF_SPEECH.filter((name) => cards.some((card) => card.partsOfSpeech.includes(name))), [cards]);

  useEffect(() => {
    if (!cardWord) { setSelected(null); return; }
    const found = cards.find((item) => item.english.toLowerCase() === cardWord.toLowerCase());
    setSelected(found || null);
  }, [cardWord, cards]);

  const openCard = (card) => { setSelected(card); onNavigate('library', card.english); };
  const shuffle = () => {
    const ids = cards.map((card) => card.id || card.english.toLowerCase());
    for (let i = ids.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    setSort('random'); setRandomOrder(ids);
  };
  const playWord = () => {
    if (!speak(selected.english, 0.86)) onToast('Your browser does not support pronunciation playback.');
  };

  return <Page active={active} id="view-library">
    {!selected ? <>
      <PageHeader eyebrow="YOUR LIBRARY" title="Find your next word" description="Choose a topic or search for an English word to practise today." />
      <SearchInput className={styles.search} id="search-input" label="Search your library" value={query} onChange={(event) => { setQuery(event.target.value); if (topic !== 'all') setTopic('all'); }} placeholder="Search words..." />
      <Toolbar className={styles.toolbar}>
        <ChipGroup label="Filter by topic" options={topics} value={topic} onChange={setTopic} />
        <ToolbarGroup className={styles.tools}>
          <Select className={styles.typeSelect} id="library-word-type" value={wordType} onChange={(event) => setWordType(event.target.value)} aria-label="Filter by part of speech"><option value="all">All types</option>{wordTypes.map((name) => <option key={name} value={name}>{name}</option>)}</Select>
          <label className={styles.sortLabel} htmlFor="library-sort">Sort by</label>
          <Select className={styles.sortSelect} id="library-sort" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort library cards"><option value="az">A–Z</option><option value="random">Random</option></Select>
          <IconButton variant="iconOutline" label="Shuffle cards" onClick={shuffle}><Shuffle size={16} aria-hidden="true" /></IconButton>
          <span className={styles.total}>{filtered.length.toLocaleString('en-US')} {query ? 'results' : 'cards'}</span>
        </ToolbarGroup>
      </Toolbar>
      <div className={styles.results}>
        {filtered.length ? <CardGrid>{filtered.slice(0, shown).map((card) => <CardTile key={card.id || card.english} card={card} favorite={favorites.has(card.english)} match={matchedWord(card, query)} onOpen={() => openCard(card)}/>)}</CardGrid> : <EmptyState>No matching cards found.</EmptyState>}
        {filtered.length > shown && <div className={styles.more}><Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>Show more</Button></div>}
      </div>
    </> : <CardDetail key={selected.id} card={selected} cards={cards} favorite={favorites.has(selected.english)} learned={learned.has(selected.english)} onBack={onBack} onOpen={openCard} onSpeak={playWord} onToggleFavorite={() => favorites.toggle(selected.english)} onToggleLearned={() => learned.toggle(selected.english)}/>}
  </Page>;
}
