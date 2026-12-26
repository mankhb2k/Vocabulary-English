export function Page({ active, id, className = '', children }) {
  return <div className={['view', active && 'is-visible', className].filter(Boolean).join(' ')} id={id}>{children}</div>;
}
