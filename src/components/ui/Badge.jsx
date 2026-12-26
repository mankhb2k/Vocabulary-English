import styles from './display.module.css';

export function Badge({ className = '', ...props }) {
  return <span {...props} className={[styles.badge, className].filter(Boolean).join(' ')} />;
}
