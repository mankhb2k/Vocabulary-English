import { useId } from 'react';
import { Search } from 'lucide-react';
import { Input } from './Input.jsx';
import styles from './controls.module.css';

export function SearchInput({ label, id, className = '', ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return <div className={[styles.searchWrap, className].filter(Boolean).join(' ')}>
    <label className="sr-only" htmlFor={inputId}>{label}</label>
    <Search size={17} aria-hidden="true" />
    <Input autoComplete="off" {...props} id={inputId} type="search" />
  </div>;
}
