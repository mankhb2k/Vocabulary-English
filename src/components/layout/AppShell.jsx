import styles from './layout.module.css';

export function AppShell({ navigation, children }) {
  return <div className={styles.appShell}>
    {navigation}
    <main className={styles.main}>{children}</main>
  </div>;
}
