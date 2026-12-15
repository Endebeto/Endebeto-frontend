/**
 * F-M1: build API paths with every interpolated value encoded as ONE path
 * segment.
 *
 * Route params come back decoded from React Router, so an id like
 * "..%2Fbookings%2Fcheckout-session%2Fx" arrives as "../bookings/checkout-session/x".
 * Dropped into `/experiences/${id}` that walks the API to a different
 * endpoint, with the user's cookies and our CSRF header attached.
 *
 *   api.get(apiPath`/experiences/${id}/reviews`)
 */
export function apiPath(strings: TemplateStringsArray, ...values: Array<string | number>): string {
  return strings.reduce((out, chunk, i) => {
    if (i === 0) return chunk;
    const raw = String(values[i - 1]);
    // "." and ".." survive encodeURIComponent and are still dot-segments.
    const encoded = raw === "." || raw === ".." ? raw.replace(/\./g, "%2E") : encodeURIComponent(raw);
    return out + encoded + chunk;
  }, "");
}

const OBJECT_ID = /^[a-f0-9]{24}$/i;

/** True for a MongoDB ObjectId string (24 hex characters). */
export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID.test(value);
}
