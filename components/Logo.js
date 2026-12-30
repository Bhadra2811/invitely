// Invitely mark: envelope with a heart seal (same drawing as app/icon.svg)
export default function Logo({ size = 32, title = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} className="logo-mark">
      {title && <title>{title}</title>}
      <rect width="64" height="64" rx="14" fill="#fbf3e4" />
      <rect x="10" y="17" width="44" height="31" rx="4" fill="#fff" stroke="#b08d57" strokeWidth="3" />
      <path d="M10 19 L32 35 L54 19" fill="none" stroke="#b08d57" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="36" r="9" fill="#b08d57" />
      <path transform="translate(32 32.6) scale(0.95)" d="M0 3 C0 -1 -5 -1 -5 2 C-5 5 0 8 0 9 C0 8 5 5 5 2 C5 -1 0 -1 0 3Z" fill="#fff" />
    </svg>
  );
}
