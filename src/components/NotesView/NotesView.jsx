import { useEffect, useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import styles from './NotesView.module.css';
import { Badge, Button, Card, EmptyState, Field, IconButton, Input, TextArea } from '../ui/index.js';
import { Page, PageHeader } from '../layout/index.js';
import { apiJson, cardFromDatabase, findCard } from '../../lib/vocabulary.js';

const emptyForm = { word: '', sentence: '' };
const jsonRequest = (method, body) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
// D1 stores UTC as "YYYY-MM-DD HH:MM:SS".
const shortDate = (value) => new Date(`${value.replace(' ', 'T')}Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function NotesView({ active, onOpenCard, onToast }) {
  const [form, setForm] = useState(emptyForm);
  const [notes, setNotes] = useState(null);
  const [cards, setCards] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    apiJson('/api/word-notes').then((payload) => {
      if (!cancelled) { setNotes(payload.items || []); setLoadError(''); }
    }).catch((failure) => { if (!cancelled) setLoadError(failure.message); });
    apiJson('/api/vocabulary?scope=all').then((payload) => {
      if (!cancelled) setCards((payload.items || []).map(cardFromDatabase));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [active]);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const existing = findCard(cards, form.word);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.word.trim()) return;
    setSaving(true); setError('');
    try {
      const payload = await apiJson('/api/word-notes', jsonRequest('POST', form));
      setNotes((current) => [payload.item, ...(current || [])]);
      setForm(emptyForm);
      onToast('Note saved.');
    } catch (failure) { setError(failure.message); }
    finally { setSaving(false); }
  };

  const remove = async (note) => {
    if (!window.confirm(`Delete the note for “${note.word}”?`)) return;
    try {
      await apiJson('/api/word-notes', jsonRequest('DELETE', { id: note.id }));
      setNotes((current) => current.filter((item) => item.id !== note.id));
    } catch (failure) { onToast(failure.message); }
  };

  return <Page active={active} id="view-notes">
    <PageHeader eyebrow="YOUR NOTES" title="Word notes" description="Write down words you meet. They are reviewed and added to the Library later." />

    <Card as="form" padded className={styles.form} onSubmit={submit}>
      <Field label="Word or phrase" required><Input name="word" value={form.word} onChange={update('word')} type="text" placeholder="For example: resilient" required maxLength="120"/></Field>
      {existing && <p className={styles.existing}>Already in the Library as “{existing.english}”. <Button variant="secondary" size="small" onClick={() => onOpenCard(existing.english)}>Open card</Button></p>}
      <Field label="Sentence you saw it in" hint="Optional. It helps to pick the right meaning."><TextArea name="sentence" value={form.sentence} onChange={update('sentence')} rows="3" placeholder="She is remarkably resilient after a setback." maxLength="500"/></Field>
      <div className={styles.actions}>
        <span className={styles.error} role="alert">{error}</span>
        <Button variant="primary" type="submit" loading={saving} iconEnd={<ArrowRight size={16} aria-hidden="true" />}>Save note</Button>
      </div>
    </Card>

    <section className={styles.list} aria-live="polite">
      <span className="section-label">SAVED NOTES{notes ? ` · ${notes.length}` : ''}</span>
      {loadError ? <EmptyState>{loadError}</EmptyState>
        : !notes ? <EmptyState>Loading notes…</EmptyState>
        : !notes.length ? <EmptyState>No notes yet.</EmptyState>
        : <ul>{notes.map((note) => {
          const card = findCard(cards, note.word);
          return <Card as="li" padded key={note.id} className={styles.note}>
            <div className={styles.noteTop}>
              <h3>{note.word}</h3>
              <IconButton label={`Delete the note for ${note.word}`} onClick={() => remove(note)}><Trash2 size={16} aria-hidden="true" /></IconButton>
            </div>
            {note.sentence && <p>“{note.sentence}”</p>}
            <div className={styles.noteFooter}>
              <span>{shortDate(note.createdAt)}</span>
              {card && <><Badge>In Library</Badge><Button variant="secondary" size="small" onClick={() => onOpenCard(card.english)}>Open card</Button></>}
            </div>
          </Card>;
        })}</ul>}
    </section>
  </Page>;
}
