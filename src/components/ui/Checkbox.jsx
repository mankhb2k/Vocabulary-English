import styles from './controls.module.css';

export function Checkbox({ label, className = '', ...props }) {
  return <label className={[styles.checkbox, className].filter(Boolean).join(' ')}>
    <input {...props} type="checkbox" />
    <span>{label}</span>
  </label>;
}
