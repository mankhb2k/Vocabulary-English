import { Button } from './Button.jsx';
import styles from './controls.module.css';

export function Chip({ selected = false, className = '', ...props }) {
  return <Button {...props} className={[styles.chip, className].filter(Boolean).join(' ')} aria-pressed={selected} />;
}

export function ChipGroup({ label, options, value, onChange }) {
  return <div className={styles.chipGroup} role="group" aria-label={label}>
    {options.map(([id, text]) => <Chip key={id} selected={value === id} onClick={() => onChange(id)}>{text}</Chip>)}
  </div>;
}
