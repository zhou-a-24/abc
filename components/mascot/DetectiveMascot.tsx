export function DetectiveMascot({
  size = 120,
  halo = true,
  className = "",
}: {
  size?: number;
  halo?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      role="img"
      aria-label="小熊侦探"
      className={className}
    >
      {halo && <circle cx="110" cy="110" r="104" fill="#D8EDE0" />}
      <circle cx="58" cy="80" r="24" fill="#D9A574" />
      <circle cx="58" cy="80" r="12" fill="#EDC79B" />
      <circle cx="162" cy="80" r="24" fill="#D9A574" />
      <circle cx="162" cy="80" r="12" fill="#EDC79B" />
      <circle cx="110" cy="112" r="62" fill="#DCA97A" />
      <ellipse cx="110" cy="136" rx="33" ry="25" fill="#F8E7CC" />
      <circle cx="88" cy="104" r="6.5" fill="#3B2B20" />
      <circle cx="132" cy="104" r="6.5" fill="#3B2B20" />
      <circle cx="90" cy="102" r="2" fill="#FFFDF6" />
      <circle cx="134" cy="102" r="2" fill="#FFFDF6" />
      <ellipse cx="110" cy="124" rx="9" ry="7" fill="#3B2B20" />
      <path
        d="M104 137c2 5 8 7 12 2"
        stroke="#3B2B20"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M74 82c-2-18 14-34 36-34s38 16 36 34c0 0-18 6-36 6s-36-6-36-6z"
        fill="#7FBC9D"
      />
      <rect x="62" y="79" width="96" height="13" rx="6.5" fill="#6FAF90" />
      <rect x="101" y="46" width="18" height="8" rx="4" fill="#5E9C7E" />
      <circle
        cx="163"
        cy="150"
        r="22"
        fill="rgba(255,255,255,0.55)"
        stroke="#4F8F74"
        strokeWidth="7"
      />
      <line
        x1="179"
        y1="166"
        x2="196"
        y2="184"
        stroke="#4F8F74"
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
  );
}
