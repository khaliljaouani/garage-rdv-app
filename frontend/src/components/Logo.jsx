import React from "react";

// Logo provisoire CLINICAR (engrenage + clé) — à remplacer par le logo officiel du garage.
export default function Logo({ size = 160, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="CLINICAR"
    >
      <circle cx="60" cy="60" r="58" fill="#1d4ed8" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="#93c5fd" strokeWidth="2" />
      {/* Engrenage */}
      <g fill="#ffffff" transform="translate(60 54)">
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x="-5" y="-32" width="10" height="12" rx="2" transform={`rotate(${i * 45})`} />
        ))}
        <circle r="23" />
        <circle r="11" fill="#1d4ed8" />
      </g>
      {/* Clé plate en travers */}
      <g transform="translate(60 54) rotate(-45)">
        <rect x="-4" y="-30" width="8" height="48" rx="3" fill="#fbbf24" />
        <path d="M -9 -34 a 9 9 0 1 0 18 0 l -4 0 l 0 5 l -10 0 l 0 -5 z" fill="#fbbf24" />
      </g>
      <text
        x="60"
        y="100"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
        fontSize="14"
        fontWeight="800"
        letterSpacing="1.5"
        fill="#ffffff"
      >
        CLINICAR
      </text>
    </svg>
  );
}
