import styles from './layout.module.css';

// Columns follow the width of the grid itself, not of the window.
export function CardGrid({ children }) {
  return <div className={styles.cardGridContainer}>
    <div className={styles.cardGrid} data-card-grid="">{children}</div>
  </div>;
}
