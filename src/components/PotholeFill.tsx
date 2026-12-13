/** Road crater inside the Troue card — quiet enough to keep text readable. */
export function PotholeFill() {
  return (
    <span className="pothole-fill" aria-hidden>
      <span className="pothole-fill__scrim" />
      <span className="pothole-fill__asphalt">
        <span className="pothole-fill__grain" />
        <span className="pothole-fill__crack pothole-fill__crack--a" />
        <span className="pothole-fill__crack pothole-fill__crack--b" />
        <span className="pothole-fill__crack pothole-fill__crack--c" />
        <span className="pothole-fill__rim" />
        <span className="pothole-fill__crater">
          <span className="pothole-fill__depth" />
          <span className="pothole-fill__shadow" />
        </span>
        <span className="pothole-fill__rubble pothole-fill__rubble--1" />
        <span className="pothole-fill__rubble pothole-fill__rubble--2" />
        <span className="pothole-fill__rubble pothole-fill__rubble--3" />
      </span>
    </span>
  );
}
