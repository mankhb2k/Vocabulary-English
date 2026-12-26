import styles from './display.module.css';

export function Badge({ className = '', tone, ...props }) {
  return <span {...props} className={[styles.badge, tone === 'warning' && styles.badgeWarning, className].filter(Boolean).join(' ')} />;
}
