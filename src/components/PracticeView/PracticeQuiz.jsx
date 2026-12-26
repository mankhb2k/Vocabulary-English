import styles from './PracticeView.module.css';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, Mic, Square, Volume2 } from 'lucide-react';
import { Button, Card, Input } from '../ui/index.js';
import { LearnedButton } from '../LearnedButton/LearnedButton.jsx';
import { cardExamples, isCorrect } from '../../lib/practice.js';
import { speak } from '../../lib/speak.js';
import { usePronunciation } from './usePronunciation.js';

const eyebrows = {
  meaning: 'CHOOSE THE WORD',
  fill: 'COMPLETE THE SENTENCE',
  spelling: 'LISTEN AND SPELL',
  pronunciation: 'SAY THE WORD',
  relations: 'WORD RELATIONSHIPS',
};

// One question. The parent gives it a new `key` for every question, so its state starts empty.
export function PracticeQuestion({ active, mode, question, number, total, score, learned, onToggleLearned, onOpenCard, onScore, onNext }) {
  const { card } = question;
  const [answer, setAnswer] = useState(null);
  const [selected, setSelected] = useState([]);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState(false);
  const pronunciation = usePronunciation((result) => {
    setAnswer(result.transcript || 'checked');
    if (result.passed) onScore();
  });
  const { reset } = pronunciation;

  // Leaving the page must release the microphone.
  useEffect(() => { if (!active) reset(); }, [active, reset]);

  const answered = answer !== null;
  const correct = answered && (mode === 'pronunciation' ? Boolean(pronunciation.result?.passed) : isCorrect(mode, question, answer));
  const multiple = mode === 'relations';
  const example = mode === 'fill' ? question.example : cardExamples(card)[0];

  const submit = (value) => {
    if (answered) return;
    setAnswer(value);
    if (isCorrect(mode, question, value)) onScore();
  };

  const toggleOption = (option) => setSelected((current) => current.includes(option) ? current.filter((item) => item !== option) : [...current, option]);

  const heading = {
    meaning: card.meaning,
    fill: question.sentence,
    spelling: card.meaning,
    pronunciation: card.english,
    relations: `${card.english}: select all ${question.relationType === 'synonyms' ? 'synonyms' : 'antonyms'}`,
  }[mode];

  return <Card padded className={styles.practiceCard}>
    <div className={styles.topline}><span>Question {number} of {total}</span><span>Score {score}</span></div>
    <div className={styles.progress}><span style={{ width: `${((number - 1 + (answered ? 1 : 0)) / total) * 100}%` }} /></div>
    <p className="eyebrow">{eyebrows[mode]}</p>
    <h2 lang={mode === 'meaning' || mode === 'spelling' ? 'vi' : 'en'}>{heading}</h2>

    {mode === 'meaning' && <p className={styles.hint}>{card.group}</p>}
    {mode === 'fill' && <div className={styles.fillHint}>
      <p className={styles.hint}>Pick the base word, even if the sentence needs another form.</p>
      {hint ? <p className={styles.hint} lang="vi">{card.meaning}</p> : !answered && <Button variant="ghost" size="small" onClick={() => setHint(true)}>Show hint</Button>}
    </div>}
    {mode === 'relations' && <p className={styles.hint}>Select every correct answer.</p>}

    {mode === 'pronunciation' && <div className={styles.controlStack}>
      {card.pronunciation && <p className={styles.pronunciation}>{card.pronunciation}</p>}
      <p className={styles.hint}>Listen once, then say the word clearly. Keep your recording short.</p>
      <Button variant="secondary" onClick={() => speak(card.english)} disabled={pronunciation.recording || pronunciation.checking} icon={<Volume2 size={17} aria-hidden="true" />}>Listen to the word</Button>
      {pronunciation.recording
        ? <Button variant="primary" onClick={pronunciation.stop} icon={<Square size={16} aria-hidden="true" />}>Stop and check</Button>
        : <Button variant="primary" onClick={() => pronunciation.start(card.english)} disabled={answered || pronunciation.checking} icon={<Mic size={17} aria-hidden="true" />}>{pronunciation.checking ? 'Checking pronunciation…' : 'Record my pronunciation'}</Button>}
      {pronunciation.error && <p className={styles.error} role="alert">{pronunciation.error}</p>}
      {pronunciation.result && <div className={styles.feedback} data-tone={pronunciation.result.passed ? 'correct' : 'wrong'} role="status">
        <strong>{pronunciation.result.score}/100 · {pronunciation.result.passed ? 'Recognized' : 'Not recognized'}</strong>
        <span>Heard: “{pronunciation.result.transcript}”</span>
        <span>{pronunciation.result.feedback}</span>
        <span>{pronunciation.result.tip}</span>
        <small>Score is based on speech recognition of the word, not a detailed analysis of accent or individual sounds.</small>
      </div>}
    </div>}

    {mode === 'spelling' && <div className={styles.controlStack}>
      <Button variant="secondary" onClick={() => speak(card.english)} icon={<Volume2 size={17} aria-hidden="true" />}>Play the word</Button>
      <form className={styles.spellingForm} onSubmit={(event) => { event.preventDefault(); if (typed.trim()) submit(typed); }}>
        <label className="sr-only" htmlFor="spelling-answer">Type the word you hear</label>
        <Input id="spelling-answer" autoComplete="off" autoCapitalize="none" spellCheck="false" value={typed} onChange={(event) => setTyped(event.target.value)} disabled={answered} placeholder="Type the word you hear" />
        <Button variant="primary" type="submit" disabled={answered || !typed.trim()}>Check</Button>
      </form>
    </div>}

    {question.options && <div className={styles.options}>
      {question.options.map((option) => {
        const chosen = multiple ? selected.includes(option) : answer === option;
        const right = answered && (multiple ? question.answer.includes(option) : option === question.answer);
        const wrong = answered && chosen && !right;
        return <Button key={option} variant="option" data-state={right ? 'correct' : wrong ? 'wrong' : !answered && chosen ? 'selected' : undefined} onClick={() => multiple ? toggleOption(option) : submit(option)} disabled={answered} aria-pressed={multiple ? chosen : undefined}>
          <span>{option}</span>{right && <Check size={17} aria-hidden="true" />}
        </Button>;
      })}
    </div>}
    {multiple && !answered && <Button variant="primary" className={styles.continue} onClick={() => submit(selected)} disabled={!selected.length}>Check selected words</Button>}

    {answered && <div className={styles.feedback} data-tone={correct ? 'correct' : 'wrong'} role="status">
      <strong>{correct ? 'Correct!' : multiple ? `Correct answers: ${question.answer.join(', ')}.` : `The answer is “${card.english}”.`}</strong>
      <div className={styles.answer}>
        <span><b lang="en">{card.english}</b>{card.pronunciation && <span className={styles.pronunciation}> {card.pronunciation}</span>}</span>
        {card.meaning && <span lang="vi">{card.meaning}</span>}
        {example && <span className={styles.example} lang="en">{example}</span>}
      </div>
      <div className={styles.answerActions}>
        <LearnedButton learned={learned} onToggle={onToggleLearned} />
        <Button variant="ghost" size="small" onClick={onOpenCard}>View card</Button>
      </div>
    </div>}
    {/* A failed recording must not trap the learner on the question. */}
    {(answered || mode === 'pronunciation') && <Button variant={answered ? 'primary' : 'ghost'} className={styles.continue} onClick={onNext} disabled={pronunciation.checking} iconEnd={<ArrowRight size={16} aria-hidden="true" />}>{!answered ? 'Skip' : number === total ? 'See your score' : 'Next question'}</Button>}
  </Card>;
}
