/** Realistic electric energy inside the Kouran white card. */
export function ElectricFill() {
  return (
    <span className="electric-fill" aria-hidden>
      <span className="electric-fill__glow" />
      <svg className="electric-fill__bolts" viewBox="0 0 190 120" preserveAspectRatio="none">
        <path
          className="electric-fill__arc electric-fill__arc--1"
          d="M8 70 C40 20, 70 100, 95 45 S150 15, 182 55"
          fill="none"
          stroke="#f5e6a3"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="electric-fill__arc electric-fill__arc--2"
          d="M12 95 C50 60, 80 110, 110 70 S160 40, 185 85"
          fill="none"
          stroke="#c9a227"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          className="electric-fill__arc electric-fill__arc--3"
          d="M20 40 L48 55 L62 28 L88 62 L105 35 L130 58 L155 22 L178 48"
          fill="none"
          stroke="#fff6c8"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="electric-fill__arc electric-fill__arc--4"
          d="M30 80 L55 68 L72 92 L98 50 L125 88 L148 60 L170 95"
          fill="none"
          stroke="#e8d48b"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
      <span className="electric-fill__flash" />
      <span className="electric-fill__spark electric-fill__spark--1" />
      <span className="electric-fill__spark electric-fill__spark--2" />
      <span className="electric-fill__spark electric-fill__spark--3" />
      <span className="electric-fill__spark electric-fill__spark--4" />
      <span className="electric-fill__spark electric-fill__spark--5" />
      <span className="electric-fill__vein electric-fill__vein--a" />
      <span className="electric-fill__vein electric-fill__vein--b" />
    </span>
  );
}
