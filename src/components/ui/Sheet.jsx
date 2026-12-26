import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button.jsx';
import styles from './display.module.css';

// Bottom sheet on phones, centred dialog elsewhere. <dialog> handles focus and Escape.
export function Sheet({ open, title, onClose, children, ...props }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog {...props} ref={ref} className={styles.sheet} aria-labelledby={titleId} onClose={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }}>
    <div className={styles.sheetPanel}>
      <div className={styles.sheetHeader}>
        <h2 id={titleId}>{title}</h2>
        <IconButton label="Close" onClick={onClose}><X size={18} aria-hidden="true" /></IconButton>
      </div>
      {children}
    </div>
  </dialog>;
}
