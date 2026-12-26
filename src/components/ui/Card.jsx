import styles from './display.module.css';

export function Card({ as: Element = 'div', onClick, padded = false, className = '', onKeyDown, ...props }) {
  const interactive = Boolean(onClick);
  const handleKeyDown = (event) => {
    onKeyDown?.(event);
    if (interactive && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onClick(event);
    }
  };
  return <Element
    {...props}
    className={[styles.card, padded && styles.cardPadded, interactive && styles.cardInteractive, className].filter(Boolean).join(' ')}
    onClick={onClick}
    onKeyDown={handleKeyDown}
    role={interactive ? 'button' : props.role}
    tabIndex={interactive ? 0 : props.tabIndex}
  />;
}
