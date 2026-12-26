import { LoaderCircle } from 'lucide-react';
import styles from './controls.module.css';

const variantClasses = {
  primary: styles.primary,
  secondary: styles.secondary,
  outline: styles.outline,
  ghost: styles.ghost,
  danger: styles.danger,
  icon: styles.icon,
  iconOutline: `${styles.icon} ${styles.iconOutline}`,
  iconPrimary: `${styles.icon} ${styles.iconPrimary}`,
  subtle: styles.subtle,
  tile: styles.tile,
  option: styles.option,
};

const sizeClasses = {
  small: styles.small,
  medium: styles.medium,
  large: styles.large,
};

export function Button({ variant, size, className = '', type = 'button', icon, iconEnd, loading = false, fullWidth = false, disabled, children, ...props }) {
  const classes = [styles.button, variantClasses[variant], sizeClasses[size], fullWidth && styles.fullWidth, className].filter(Boolean).join(' ');
  return <button {...props} className={classes} type={type} disabled={disabled || loading} aria-busy={loading || undefined}>
    {loading ? <LoaderCircle className={styles.spinner} size={16} aria-hidden="true" /> : icon}
    {children}
    {iconEnd}
  </button>;
}

export function IconButton({ label, title = label, variant = 'icon', ...props }) {
  const accessibleLabel = label || props['aria-label'];
  return <Button {...props} variant={variant} aria-label={accessibleLabel} title={title} />;
}
