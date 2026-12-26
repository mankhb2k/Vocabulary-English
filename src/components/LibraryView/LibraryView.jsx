import styles from './LibraryView.module.css';
import { Badge, Button, Card, ChipGroup, EmptyState, IconButton, SearchInput, Select } from '../ui/index.js';
import { CardGrid, Page, PageHeader, Toolbar, ToolbarGroup } from '../layout/index.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Shuffle, Star, Volume2 } from 'lucide-react';
import { apiJson, cardFromDatabase, definitionLines, exampleText, PARTS_OF_SPEECH, PLACEHOLDER_IMAGE, topicLabel, uniqueCards } from '../../lib/vocabulary.js';

const topics = [['all', 'All'], ['greetings', 'Conversation'], ['work', 'Work'], ['travel', 'Travel']];

function CardTile({ card, favorite, onOpen }) {
  const [image, setImage] = useState(card.imageUrl || PLACEHOLDER_IMAGE);
  return <Card as="article" className={styles.tile} onClick={onOpen} aria-label={`View details for ${card.english}`}>
    <img className={styles.tileImage} src={image} onError={() => setImage('/placeholder-1.png')} alt={`Illustration for ${card.english}`} loading="lazy"/>
    <div className={styles.tileBody}>
      <div>
        <div className={styles.tileTop}><Badge>{card.category}</Badge><Star className={styles.favoriteIcon} size={16} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" /></div>
        <h3>{card.english}</h3>
        <p>{card.definition}</p>
      </div>
      <div className={styles.tileFooter}><span>{topicLabel(card.topic)}</span><span className={styles.tileLink}>View details <ArrowRight size={14} aria-hidden="true" /></span></div>
    </div>
  </Card>;
}

function Definition({ value }) {
  return <>{definitionLines(value).map((line, index) => <span className="definition-line" key={`${line.label}-${index}`}>{line.label && <strong>{line.label} </strong>}{line.text}</span>)}</>;
}

export function LibraryView({ active, cardWord, refreshKey, onNavigate, onEdit, onToast }) {
  const [cards, setCards] = useState([]);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [wordType, setWordType] = useState('all');
  const [sort, setSort] = useState('az');
  const [randomOrder, setRandomOrder] = useState([]);
  const [selected, setSelected] = useState(null);
  const [related, setRelated] = useState([]);
  const [favorites, setFavorites] = useState(() => JSON.parse(localStorage.getItem('englishCardsFavorites') || '[]'));
  const [detailImage, setDetailImage] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiJson('/api/vocabulary?scope=all').then((payload) => {
      if (!cancelled) setCards(uniqueCards((payload.items || []).map(cardFromDatabase)));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [refreshKey]);

  const filtered = useMemo(() => {
    let result = cards.filter((card) => (topic === 'all' || card.topic === topic) && (wordType === 'all' || card.partsOfSpeech.includes(wordType)) && (!query || `${card.english} ${card.definition}`.toLowerCase().includes(query.trim().toLowerCase())));
    if (sort === 'random') {
      const lookup = new Map(result.map((card) => [card.id || card.english.toLowerCase(), card]));
      result = randomOrder.map((id) => lookup.get(id)).filter(Boolean).concat(result.filter((card) => !randomOrder.includes(card.id || card.english.toLowerCase())));
    } else result.sort((a, b) => a.english.localeCompare(b.english, undefined, { sensitivity: 'base' }));
    return result;
  }, [cards, topic, wordType, query, sort, randomOrder]);

  const wordTypes = useMemo(() => PARTS_OF_SPEECH.filter((name) => cards.some((card) => card.partsOfSpeech.includes(name))), [cards]);

  useEffect(() => {
    if (!cardWord) { setSelected(null); return; }
    const found = cards.find((item) => item.english.toLowerCase() === cardWord.toLowerCase());
    setSelected(found || null);
  }, [cardWord, cards]);

  useEffect(() => {
    if (!selected) { setRelated([]); return; }
    setDetailImage(selected.imageUrl || PLACEHOLDER_IMAGE);
    let cancelled = false;
    apiJson(`/api/word-relations?word=${encodeURIComponent(selected.english)}`).then((payload) => {
      if (!cancelled) setRelated((payload.items || []).filter((item) => item.word !== selected.english));
    }).catch(() => { if (!cancelled) setRelated([]); });
    return () => { cancelled = true; };
  }, [selected]);

  const openCard = (card) => { setSelected(card); onNavigate('library', card.english); };
  const toggleFavorite = () => {
    const next = favorites.includes(selected.english) ? favorites.filter((word) => word !== selected.english) : [...favorites, selected.english];
    setFavorites(next);
    localStorage.setItem('englishCardsFavorites', JSON.stringify(next));
  };
  const shuffle = () => {
    const ids = cards.map((card) => card.id || card.english.toLowerCase());
    for (let i = ids.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    setSort('random'); setRandomOrder(ids);
  };
  const speak = () => {
    if (!('speechSynthesis' in window)) return onToast('Your browser does not support pronunciation playback.');
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selected.english); utterance.lang = 'en-US'; utterance.rate = 0.86; window.speechSynthesis.speak(utterance);
  };

  const isFavorite = selected ? favorites.includes(selected.english) : false;
  const examples = selected ? exampleText(selected) : [];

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
        {filtered.length ? <CardGrid>{filtered.slice(0, 60).map((card) => <CardTile key={card.id || card.english} card={card} favorite={favorites.includes(card.english)} onOpen={() => openCard(card)}/>)}</CardGrid> : <EmptyState>No matching cards found.</EmptyState>}
      </div>
    </> : <section className={styles.detail} aria-live="polite">
      <Button variant="ghost" size="small" icon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => onNavigate('library')}>Back</Button>
      <Card as="article" className={styles.detailCard}>
        <div className={styles.hero}>
          <img className={styles.heroImage} src={detailImage || selected.imageUrl || PLACEHOLDER_IMAGE} onError={() => setDetailImage('/placeholder-1.png')} alt={`Illustration for ${selected.english}`}/>
          <div className={styles.heading}>
            <div className={styles.headingTop}>
              <Badge>{selected.category || 'WORD'}</Badge>
              <div className={styles.actions}>
                <Button variant="secondary" size="small" onClick={() => onEdit(selected)}>Edit</Button>
                <IconButton label="Save this card" onClick={toggleFavorite} aria-pressed={isFavorite}><Star className={isFavorite ? styles.favoriteIcon : undefined} size={20} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" /></IconButton>
              </div>
            </div>
            <h2>{selected.english}</h2>
            <div className={styles.pronunciation}><span>{selected.pronunciation || 'Press the speaker to listen'}</span><IconButton variant="iconOutline" label="Play pronunciation" onClick={speak}><Volume2 size={16} aria-hidden="true" /></IconButton></div>
          </div>
        </div>
        <div className={styles.content}>
          <section className={styles.section}><span className="section-label">ENGLISH DEFINITION</span><p className={styles.definition}><Definition value={selected.definition}/></p></section>
          <section className={styles.section}><span className="section-label">EXAMPLES</span><ol className={styles.examples}>{(examples.length ? examples : ['Practise this word in a natural sentence.']).map((example, index) => <li key={index}>{example}</li>)}</ol></section>
          {selected.notes && <section className={styles.section}><span className="section-label">USAGE NOTE</span><p className={styles.notes}>{selected.notes}</p></section>}
          {(related.length > 0 || selected.isFamilyRoot || selected.familyId) && <section className={`${styles.section} ${styles.family}`}>
            <div className={styles.familyHeading}><span className="section-label">WORD FAMILY</span><span className={styles.familyRoot}>{selected.isFamilyRoot ? 'This card is a family root' : selected.familyId ? `Root: ${selected.familyId}` : ''}</span></div>
            <div className={styles.familyList}>{related.map((item) => <Button key={item.id || item.word} variant="secondary" size="small" onClick={() => { const card = cards.find((value) => value.english === item.word) || cardFromDatabase({ ...item, source: 'system' }); openCard(card); }}>{item.word}</Button>)}</div>
          </section>}
        </div>
      </Card>
    </section>}
  </Page>;
}
