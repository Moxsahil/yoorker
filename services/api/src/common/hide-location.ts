const LOCATION_KEYS = new Set(["lat", "lng"]);
const LOCATION_IN_URL = /([?&](?:lat|lng)=)[^&#]*/g;
const REDACTED = "[Redacted]";

interface LoggedRequest {
  url?: string;
  query?: unknown;
}

/** A player's coordinates are never stored, logs included (RFC-003, DPDP Act). */
export function hideLocation<T extends LoggedRequest>(req: T): T {
  if (typeof req.url === "string") req.url = req.url.replace(LOCATION_IN_URL, `$1${REDACTED}`);
  if (req.query && typeof req.query === "object") {
    req.query = Object.fromEntries(
      Object.entries(req.query).map(([key, value]) => [
        key,
        LOCATION_KEYS.has(key) ? REDACTED : value,
      ]),
    );
  }
  return req;
}
