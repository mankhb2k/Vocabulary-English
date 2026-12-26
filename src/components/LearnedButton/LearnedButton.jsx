import { BookOpenCheck, Check } from 'lucide-react';
import { Button } from '../ui/index.js';

// Marks a card as learned. Used on the card page and after a practice question.
export function LearnedButton({ learned, onToggle, ...props }) {
  const Icon = learned ? Check : BookOpenCheck;
  return <Button variant="secondary" size="small" {...props} aria-pressed={learned} onClick={onToggle} icon={<Icon size={16} aria-hidden="true" />}>{learned ? 'Learned' : 'Mark as learned'}</Button>;
}
