import { inSeychelles } from "./security";

export type GpsFix = {
  lat: number;
  lng: number;
  accuracyM: number | null;
};

export type GpsErrorCode =
  | "unsupported"
  | "denied"
  | "unavailable"
  | "timeout"
  | "outside";

export class GpsError extends Error {
  code: GpsErrorCode;

  constructor(code: GpsErrorCode, message: string) {
    super(message);
    this.name = "GpsError";
    this.code = code;
  }
}

function mapPositionError(err: GeolocationPositionError): GpsError {
  if (err.code === err.PERMISSION_DENIED) {
    return new GpsError(
      "denied",
      "Location permission blocked — tap the map instead",
    );
  }
  if (err.code === err.TIMEOUT) {
    return new GpsError(
      "timeout",
      "GPS timed out — tap the map or try again",
    );
  }
  return new GpsError(
    "unavailable",
    "Could not read GPS — tap the map instead",
  );
}

/** One-shot high-accuracy fix for traffic pins. */
export function readDeviceGps(timeoutMs = 12_000): Promise<GpsFix> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.reject(
      new GpsError("unsupported", "This device has no GPS — tap the map"),
    );
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (!inSeychelles(lat, lng)) {
          reject(
            new GpsError(
              "outside",
              "GPS is outside Seychelles — tap the map for the spot",
            ),
          );
          return;
        }
        resolve({
          lat,
          lng,
          accuracyM: Number.isFinite(pos.coords.accuracy)
            ? pos.coords.accuracy
            : null,
        });
      },
      (err) => reject(mapPositionError(err)),
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15_000,
      },
    );
  });
}
