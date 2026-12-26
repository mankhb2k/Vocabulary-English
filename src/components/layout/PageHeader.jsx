import styles from './layout.module.css';

export function PageHeader({ eyebrow, title, description, actions }) {
  return <header className={styles.pageHeader}>
    <div className={styles.pageHeaderText}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p className={styles.pageDescription}>{description}</p>}
    </div>
    {actions && <div className={styles.pageActions}>{actions}</div>}
  </header>;
}
