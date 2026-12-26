import styles from './controls.module.css';

// `bare` drops the border and background for fields that sit inside their own frame.
export function Input({ className = '', bare = false, ...props }) {
  return <input {...props} className={[styles.input, bare && styles.bare, className].filter(Boolean).join(' ')} />;
}

export function TextArea({ className = '', bare = false, ...props }) {
  return <textarea {...props} className={[styles.input, styles.textarea, bare && styles.bare, className].filter(Boolean).join(' ')} />;
}
