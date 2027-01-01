/** Toldo de barraca: listras com a barra recortada em meia-lua. */
export function Toldo({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg className={`block h-14 w-full sm:h-20 ${className}`} aria-hidden="true">
      <defs>
        <pattern id={id} width="112" height="80" patternUnits="userSpaceOnUse">
          <path d="M0 0h56v48a28 28 0 0 1-56 0z" fill="var(--color-papel)" />
          <path d="M56 0h56v48a28 28 0 0 1-56 0z" fill="var(--color-manteiga)" />
          <path d="M0 0h112v9H0z" fill="var(--color-tinta)" opacity=".16" />
          <path d="M0 48a28 28 0 0 0 56 0a28 28 0 0 0 56 0" fill="none" stroke="var(--color-tinta)" strokeWidth="2.5" />
          <path d="M0 0v48M56 0v48" stroke="var(--color-tinta)" strokeWidth="2.5" />
        </pattern>
      </defs>
      <g className="max-sm:[transform:scale(.7)]">
        <rect width="145%" height="80" fill={`url(#${id})`} />
      </g>
    </svg>
  );
}
