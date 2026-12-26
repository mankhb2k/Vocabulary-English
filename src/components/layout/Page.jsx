export function Page({ active, id, children }) {
  return <div className={`view${active ? ' is-visible' : ''}`} id={id}>{children}</div>;
}
