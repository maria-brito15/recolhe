export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display font-semibold tracking-tight ${className}`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M12 21C7 21 3.5 17.5 3.5 12.5C3.5 9 5.5 6 8 4.2C7.6 6.4 8.4 8 10 8.8C10 6.2 11.2 3.8 13.5 2C13 5 14.5 6.6 16.5 8.5C18.6 10.5 20.5 12.8 20.5 15.8C20.5 18.8 17.5 21 12 21Z"
          fill="var(--color-lima)"
        />
        <path
          d="M12 21C10.5 19 10.2 16.5 11.2 13.8"
          stroke="var(--color-creme)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
      <span>ReColhe</span>
    </span>
  );
}
