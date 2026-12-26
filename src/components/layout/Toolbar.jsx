import styles from './layout.module.css';

export function Toolbar({ className = '', ...props }) {
  return <div {...props} className={[styles.toolbar, className].filter(Boolean).join(' ')} />;
}

export function ToolbarGroup({ className = '', ...props }) {
  return <div {...props} className={[styles.toolbarGroup, className].filter(Boolean).join(' ')} />;
}
