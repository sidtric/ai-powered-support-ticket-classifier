export function Badge({ kind, children }) {
  return <span className={`badge badge-${kind.toLowerCase().replaceAll(' ', '-')}`}>{children}</span>;
}
