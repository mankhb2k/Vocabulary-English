import { useState } from 'react';
import { Star, Volume2 } from 'lucide-react';
import styles from './LibraryView.module.css';
import { CaptionedImage } from './CaptionedImage.jsx';
import { BackButton, Badge, Button, Card, IconButton } from '../ui/index.js';
import { LearnedButton } from '../LearnedButton/LearnedButton.jsx';
import { definitionLines, PLACEHOLDER_IMAGE, verbRows } from '../../lib/vocabulary.js';

const formLabels = { noun: 'Plural', adjective: 'Comparative and superlative', adverb: 'Comparative and superlative (adverb)' };

function Section({ title, children }) {
  return <section className={styles.section}><span className="section-label">{title}</span>{children}</section>;
}

function Examples({ items }) {
  return <ul className={styles.examples}>{items.map((example, index) => <li key={index}>{example}</li>)}</ul>;
}

// One phrase per line, written as "phrase — meaning". Other lines are plain remarks.
function Note({ text }) {
  return <ul className={styles.notes}>{text.split('\n').filter(Boolean).map((line, index) => {
    const [phrase, ...meaning] = line.split(' — ');
    return <li key={index}>{meaning.length ? <><strong>{phrase}</strong> — {meaning.join(' — ')}</> : line}</li>;
  })}</ul>;
}

// Cards saved from Add word have no senses, only a plain definition and a list of examples.
function PlainContent({ card }) {
  return <>
    <Section title="ENGLISH DEFINITION">
      <p className={styles.definition}>{definitionLines(card.definition).map((line, index) => <span className="definition-line" key={`${line.label}-${index}`}>{line.label && <strong>{line.label} </strong>}{line.text}</span>)}</p>
    </Section>
    {card.examples.length > 0 && <Section title="EXAMPLES"><Examples items={card.examples}/></Section>}
  </>;
}

// The first image is the cover; the thumbnails switch between up to five illustrations.
function Gallery({ images, captions, word }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState([]);
  const source = (position) => failed.includes(position) ? '/placeholder-1.png' : images[position];
  const fail = (position) => setFailed((current) => current.includes(position) ? current : [...current, position]);
  return <div className={styles.gallery}>
    <CaptionedImage className={styles.heroImage} src={source(index)} onError={() => fail(index)} caption={captions[index]} alt={`Illustration ${index + 1} of ${images.length} for ${word}`}/>
    {images.length > 1 && <div className={styles.thumbs}>
      {images.map((url, position) => <Button key={url} className={styles.thumb} aria-pressed={position === index} aria-label={`Show illustration ${position + 1}`} onClick={() => setIndex(position)}>
        <img src={source(position)} onError={() => fail(position)} alt="" loading="lazy"/>
      </Button>)}
    </div>}
  </div>;
}

export function CardDetail({ card, cards, favorite, learned, onBack, onOpen, onSpeak, onToggleFavorite, onToggleLearned }) {
  const forms = [
    ...(card.forms.verb ? verbRows(card.forms.verb, card.verbParts) : []),
    ...Object.entries(formLabels).filter(([pos]) => card.forms[pos]).map(([pos, label]) => [label, card.forms[pos]]),
  ];
  const seeAlso = card.seeAlso.map((word) => cards.find((item) => item.english.toLowerCase() === word.toLowerCase())).filter(Boolean);

  return <section className={styles.detail} aria-live="polite">
    <BackButton onClick={onBack} />
    <Card as="article" className={styles.detailCard}>
      <div className={styles.hero}>
        <Gallery images={card.imageUrls.length ? card.imageUrls : [PLACEHOLDER_IMAGE]} captions={card.captions} word={card.english}/>
        <div className={styles.heading}>
          <div className={styles.headingTop}>
            <span className={styles.badges}>{card.partsOfSpeech.map((name) => <Badge key={name}>{name}</Badge>)}</span>
            <IconButton label="Save this card" onClick={onToggleFavorite} aria-pressed={favorite}><Star className={favorite ? styles.favoriteIcon : undefined} size={20} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" /></IconButton>
          </div>
          <h2>{card.english}</h2>
          {card.meaning && <p className={styles.meaning} lang="vi">{card.meaning}</p>}
          <div className={styles.pronunciation}><span>{card.pronunciation || 'Press the speaker to listen'}</span><IconButton variant="iconOutline" label="Play pronunciation" onClick={onSpeak}><Volume2 size={16} aria-hidden="true" /></IconButton></div>
          <LearnedButton className={styles.learned} learned={learned} onToggle={onToggleLearned} />
        </div>
      </div>
      <div className={styles.content}>
        {card.senses.length ? <Section title="MEANINGS">
          <ol className={styles.senses}>{card.senses.map((sense) => <li key={`${sense.pos}-${sense.definition}`}>
            <span className={styles.pos}>{sense.pos}</span>
            <span className={styles.definition}>{sense.definition}</span>
            <Examples items={sense.examples}/>
          </li>)}</ol>
        </Section> : <PlainContent card={card}/>}
        {forms.length > 0 && <Section title="WORD FORMS">
          <dl className={styles.forms}>{forms.map(([label, words]) => <div key={label}><dt>{label}</dt><dd>{words.join(', ')}</dd></div>)}</dl>
        </Section>}
        {card.related.length > 0 && <Section title="DERIVED WORDS">
          <ul className={styles.derived}>{card.related.map((item) => <li key={item.word}>
            <strong>{item.word}</strong><span className={styles.pos}>{item.pos}</span>
            <p>{item.definition}</p>
            <p className={styles.derivedExample}>{item.example}</p>
          </li>)}</ul>
        </Section>}
        {(card.synonyms.length > 0 || card.antonyms.length > 0) && <Section title="SIMILAR AND OPPOSITE">
          <dl className={styles.forms}>{[['Similar', card.synonyms], ['Opposite', card.antonyms]].filter(([, words]) => words.length).map(([label, words]) => <div key={label}><dt>{label}</dt><dd>{words.join(', ')}</dd></div>)}</dl>
        </Section>}
        {card.notes && <Section title="NOTE"><Note text={card.notes}/></Section>}
        {seeAlso.length > 0 && <Section title="SEE ALSO">
          <div className={styles.links}>{seeAlso.map((item) => <Button key={item.id} variant="secondary" size="small" onClick={() => onOpen(item)}>{item.english}</Button>)}</div>
        </Section>}
      </div>
    </Card>
  </section>;
}
