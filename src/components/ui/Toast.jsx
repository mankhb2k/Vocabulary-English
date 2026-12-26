import styles from './display.module.css';

export function Toast({ message }) {
  return <div className={[styles.toast, message && styles.toastVisible].filter(Boolean).join(' ')} role="status" aria-live="polite">{message}</div>;
}
