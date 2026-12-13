/** Realistic water rising inside the Dilo white card. */
export function WaterFill() {
  return (
    <span className="water-fill" aria-hidden>
      <span className="water-fill__liquid">
        <svg
          className="water-fill__surface"
          viewBox="0 0 120 20"
          preserveAspectRatio="none"
        >
          <path
            className="water-fill__wave water-fill__wave--back"
            d="M0 12 Q15 4 30 12 T60 12 T90 12 T120 12 V20 H0 Z"
            fill="rgba(126, 184, 201, 0.55)"
          />
          <path
            className="water-fill__wave water-fill__wave--front"
            d="M0 10 Q20 2 40 10 T80 10 T120 10 V20 H0 Z"
            fill="#2a8fa3"
          />
        </svg>
        <span className="water-fill__depth" />
        <span className="water-fill__caustic" />
        <span className="water-fill__bubble water-fill__bubble--1" />
        <span className="water-fill__bubble water-fill__bubble--2" />
        <span className="water-fill__bubble water-fill__bubble--3" />
        <span className="water-fill__bubble water-fill__bubble--4" />
        <span className="water-fill__meniscus" />
      </span>
      <span className="water-fill__splash water-fill__splash--1" />
      <span className="water-fill__splash water-fill__splash--2" />
      <span className="water-fill__splash water-fill__splash--3" />
    </span>
  );
}
