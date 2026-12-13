/** Rear taillights in a traffic queue — quiet enough to keep text readable. */
export function TrafficFill() {
  return (
    <span className="traffic-fill" aria-hidden>
      <span className="traffic-fill__scrim" />
      <span className="traffic-fill__night">
        <span className="traffic-fill__road-glow" />

        <span className="traffic-fill__car traffic-fill__car--1">
          <span className="traffic-fill__tail" />
          <span className="traffic-fill__tail" />
        </span>
        <span className="traffic-fill__car traffic-fill__car--2">
          <span className="traffic-fill__tail" />
          <span className="traffic-fill__tail" />
        </span>
        <span className="traffic-fill__car traffic-fill__car--3">
          <span className="traffic-fill__tail" />
          <span className="traffic-fill__tail" />
        </span>
        <span className="traffic-fill__car traffic-fill__car--4">
          <span className="traffic-fill__tail" />
          <span className="traffic-fill__tail" />
        </span>
        <span className="traffic-fill__car traffic-fill__car--5">
          <span className="traffic-fill__tail" />
          <span className="traffic-fill__tail" />
        </span>

        <span className="traffic-fill__bokeh traffic-fill__bokeh--a" />
        <span className="traffic-fill__bokeh traffic-fill__bokeh--b" />
        <span className="traffic-fill__bokeh traffic-fill__bokeh--c" />
      </span>
    </span>
  );
}
