import { describe, expect, it } from "vitest";
import { apiPath, isObjectId } from "./apiPath";

describe("apiPath", () => {
  it("keeps each value inside one path segment", () => {
    expect(apiPath`/experiences/${"../bookings/checkout-session/x?qty=1"}`).toBe(
      "/experiences/..%2Fbookings%2Fcheckout-session%2Fx%3Fqty%3D1",
    );
  });

  it("neutralises bare dot segments", () => {
    expect(apiPath`/experiences/${".."}/reviews`).toBe("/experiences/%2E%2E/reviews");
  });

  it("leaves ordinary ids unchanged", () => {
    expect(apiPath`/experiences/${"64b7f0c2a1b2c3d4e5f60718"}/slots`).toBe(
      "/experiences/64b7f0c2a1b2c3d4e5f60718/slots",
    );
  });
});

describe("isObjectId", () => {
  it("accepts 24-hex ids only", () => {
    expect(isObjectId("64b7f0c2a1b2c3d4e5f60718")).toBe(true);
    expect(isObjectId("../bookings")).toBe(false);
    expect(isObjectId(undefined)).toBe(false);
  });
});
