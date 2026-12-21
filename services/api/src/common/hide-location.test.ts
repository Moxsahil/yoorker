import { describe, expect, it } from "vitest";
import { hideLocation } from "./hide-location";

describe("hideLocation", () => {
  it("redacts coordinates in the logged URL and query, as pino redacts headers", () => {
    const logged = hideLocation({
      method: "GET",
      url: "/discover/venues?lat=28.4595123&lng=77.0266&sport=FOOTBALL",
      query: { lat: "28.4595123", lng: "77.0266", sport: "FOOTBALL" },
    });
    expect(logged).toEqual({
      method: "GET",
      url: "/discover/venues?lat=[Redacted]&lng=[Redacted]&sport=FOOTBALL",
      query: { lat: "[Redacted]", lng: "[Redacted]", sport: "FOOTBALL" },
    });
  });

  it("leaves requests without coordinates alone", () => {
    const logged = hideLocation({ url: "/public/venues/flat-lane?date=2026-12-21", query: {} });
    expect(logged).toEqual({ url: "/public/venues/flat-lane?date=2026-12-21", query: {} });
  });
});
