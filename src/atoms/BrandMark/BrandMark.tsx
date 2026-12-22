import { useId } from "react";

/**
 * The Vedy logo mark ("Ріст", chosen Dec 22 2026): a white V whose right arm
 * is a mint arrow pointing up, on a deep-green rounded tile. Drawn inline so
 * it stays sharp at any size and needs no extra request. The same artwork is
 * in public/favicon.svg and the PNG icons there; keep them in step.
 */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId();
  const bg = `${id}-bg`;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      aria-hidden="true"
      focusable="false"
      data-testid="brand-mark"
    >
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0E3B27" />
          <stop offset="1" stopColor="#1F7A4D" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#${bg})`} />
      <path
        d="M148 168 L248 352"
        stroke="#FFFFFF"
        strokeWidth="58"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M248 352 L372 150 M298.9 177.3 L372 150 L380.8 227.5"
        stroke="#8BF0AF"
        strokeWidth="58"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
