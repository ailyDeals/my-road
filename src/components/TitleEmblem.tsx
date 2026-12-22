interface TitleEmblemProps {
  lang: 'bn' | 'en';
}

export function TitleEmblem({ lang }: TitleEmblemProps) {
  return (
    <div className="flex flex-col items-start select-none pointer-events-none">
      <svg
        viewBox="0 0 420 148"
        className="w-[290px] sm:w-[370px] md:w-[420px] h-auto drop-shadow-[0_8px_18px_rgba(10,16,30,0.45)]"
        role="img"
        aria-label={lang === 'bn' ? 'রাস্তা আমার' : 'Rasta Amar'}
      >
        {/* Rickshaw-art angled yellow street badge */}
        <path
          d="M18 32 L396 14 L406 108 L10 124 Z"
          fill="#0f172a"
          stroke="#facc15"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M28 40 L386 24 L394 98 L20 112 Z"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Decorative emerald strip */}
        <path d="M24 94 L394 80 L395 98 L20 112 Z" fill="#0ea65c" />
        {/* Corner lightning bolt */}
        <polygon
          points="366,30 344,62 362,62 350,92 384,54 365,54"
          fill="#dc2626"
          stroke="#0f172a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Main title lettering */}
        <text
          x="190"
          y="80"
          textAnchor="middle"
          fill="#0f172a"
          fontSize={lang === 'bn' ? '56' : '46'}
          fontWeight="800"
          fontFamily="'Hind Siliguri', system-ui, sans-serif"
        >
          {lang === 'bn' ? 'রাস্তা আমার' : 'RASTA AMAR'}
        </text>
        {/* Small wheel accents along bottom border */}
        <circle cx="88" cy="122" r="14" fill="#1e293b" stroke="#facc15" strokeWidth="4" />
        <circle cx="88" cy="122" r="5" fill="#e2e8f0" />
        <circle cx="316" cy="112" r="14" fill="#1e293b" stroke="#facc15" strokeWidth="4" />
        <circle cx="316" cy="112" r="5" fill="#e2e8f0" />
      </svg>
    </div>
  );
}
