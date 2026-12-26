import styles from './display.module.css';

export function EmptyState({ children, action }) {
  return <div className={styles.emptyState}>
    <p>{children}</p>
    {action}
  </div>;
}
