import { cloneElement, useId } from 'react';
import styles from './controls.module.css';

// Label, hint and error around a single Input, TextArea or Select.
export function Field({ label, hint, error, required = false, children, className = '' }) {
  const generatedId = useId();
  const id = children.props.id || generatedId;
  const messageId = `${id}-message`;
  return <div className={[styles.field, className].filter(Boolean).join(' ')}>
    <label className={styles.fieldLabel} htmlFor={id}>{label}{required && <span className={styles.fieldRequired} aria-hidden="true"> *</span>}</label>
    {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? messageId : undefined })}
    {(error || hint) && <span id={messageId} className={error ? styles.fieldError : styles.fieldHint}>{error || hint}</span>}
  </div>;
}
