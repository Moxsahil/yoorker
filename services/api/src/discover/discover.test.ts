import {
  courtSchema,
  discoverVenuesSchema,
  organisationSchema,
  venueSchema,
  type DiscoverVenues,
} from "@yoorker/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, type TestApp } from "../testing/test-app";

let t: TestApp;
let owner: { cookie: string };
let organisationId: string;

const ORIGIN = { lat: 28.4595, lng: 77.0266 };
const KM_PER_DEGREE_OF_LATITUDE = 110.83;

const north = (km: number) => ({
  lat: Number((ORIGIN.lat + km / KM_PER_DEGREE_OF_LATITUDE).toFixed(6)),
  lng: ORIGIN.lng,
});

async function addVenue(slug: string, km: number): Promise<string> {
  const res = await t
    .http()
    .post(`/organisations/${organisationId}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug,
      name: slug,
      address: "Gurugram, Haryana",
      location: north(km),
      city: { name: "Gurugram", state: "Haryana" },
      locality: `${km} km north`,
    })
    .expect(201);
  return venueSchema.parse(res.body).id;
}

async function addCourt(
  venueId: string,
  sports: string[],
  { hours = true, pricePaise }: { hours?: boolean; pricePaise?: number } = {},
): Promise<string> {
  const res = await t
    .http()
    .post(`/venues/${venueId}/courts`)
    .set("Cookie", owner.cookie)
    .send({ name: `${sports[0]} court`, sports, surface: "ARTIFICIAL_TURF", capacity: 10 })
    .expect(201);
  const courtId = courtSchema.parse(res.body).id;
  if (hours) {
    await t
      .http()
      .put(`/courts/${courtId}/schedule`)
      .set("Cookie", owner.cookie)
      .send({ startStepMinutes: 60, durations: [{ minutes: 60 }], alwaysOpen: true })
      .expect(200);
  }
  if (pricePaise !== undefined) {
    await t
      .http()
      .put(`/courts/${courtId}/prices`)
      .set("Cookie", owner.cookie)
      .send({ basePricePerHourPaise: pricePaise, rules: [] })
      .expect(200);
  }
  return courtId;
}

async function discover(query: Record<string, string | number>): Promise<DiscoverVenues> {
  const res = await t.http().get("/discover/venues").query(query).expect(200);
  return discoverVenuesSchema.parse(res.body);
}

const slugs = (found: DiscoverVenues) => found.venues.map((v) => v.slug);

beforeAll(async () => {
  t = await createTestApp();
  owner = await t.signIn("9811100091");
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Near Me Sports" })
    .expect(201);
  organisationId = organisationSchema.parse(org.body).id;

  const near = await addVenue("near-one", 1);
  const turf = await addCourt(near, ["FOOTBALL"]);
  await t
    .http()
    .put(`/courts/${turf}/prices`)
    .set("Cookie", owner.cookie)
    .send({
      basePricePerHourPaise: 120_000,
      rules: [
        {
          name: "Morning",
          weekdays: [1, 2, 3, 4, 5],
          from: "06:00",
          to: "10:00",
          unit: "PER_HOUR",
          pricePaise: 90_000,
        },
      ],
    })
    .expect(200);
  await addCourt(near, ["CRICKET"], { pricePaise: 150_000 });
  await t.db
    .insertInto("venue_photo")
    .values([
      { venue_id: near, object_key: "venues/near-night.jpg", position: 1 },
      { venue_id: near, object_key: "venues/near-cover.jpg", position: 0 },
    ])
    .execute();

  await addCourt(await addVenue("three-out", 3), ["BADMINTON", "PICKLEBALL"]);
  await addCourt(await addVenue("eight-out", 8), ["FOOTBALL"], { pricePaise: 100_000 });
  await addCourt(await addVenue("twenty-one-out", 21), ["FOOTBALL"], { pricePaise: 100_000 });
  await addCourt(await addVenue("forty-out", 40), ["FOOTBALL"], { pricePaise: 100_000 });

  const closed = await addVenue("closed-venue", 2);
  await addCourt(closed, ["FOOTBALL"], { pricePaise: 100_000 });
  await t.db.updateTable("venue").set({ is_active: false }).where("id", "=", closed).execute();

  const deleted = await addVenue("deleted-venue", 2.5);
  await addCourt(deleted, ["FOOTBALL"], { pricePaise: 100_000 });
  await t.db
    .updateTable("venue")
    .set({ is_active: false, deleted_at: new Date() })
    .where("id", "=", deleted)
    .execute();

  await addCourt(await addVenue("no-hours-yet", 1.5), ["FOOTBALL"], { hours: false });

  const off = await addVenue("court-off", 1.2);
  const offCourt = await addCourt(off, ["FOOTBALL"], { pricePaise: 100_000 });
  await t.db.updateTable("court").set({ is_active: false }).where("id", "=", offCourt).execute();
});

afterAll(async () => {
  await t?.close();
});

describe("venues near me (GET /discover/venues)", () => {
  it("lists bookable venues within 5 km, nearest first, to anyone", async () => {
    const found = await discover(ORIGIN);
    expect(found.area).toEqual({ radiusKm: 5, expanded: false });
    expect(slugs(found)).toEqual(["near-one", "three-out"]);
    expect(found.nextCursor).toBeNull();

    const [near, three] = found.venues;
    expect(near).toMatchObject({
      name: "near-one",
      locality: "1 km north",
      city: { slug: "gurugram", name: "Gurugram", state: "Haryana" },
      location: north(1),
      sports: ["FOOTBALL", "CRICKET"],
      courts: 2,
      fromPricePerHourPaise: 90_000,
      photo: "https://photos.example.com/venues/near-cover.jpg",
    });
    expect(Math.abs(near!.distanceMeters - 1000)).toBeLessThan(10);
    expect(Math.abs(three!.distanceMeters - 3000)).toBeLessThan(30);
    expect(three).toMatchObject({
      sports: ["BADMINTON", "PICKLEBALL"],
      courts: 1,
      fromPricePerHourPaise: null,
      photo: null,
    });
  });

  it("counts only the courts, sports and prices for the sport asked for", async () => {
    const found = await discover({ ...ORIGIN, sport: "CRICKET" });
    expect(slugs(found)).toEqual(["near-one"]);
    expect(found.venues[0]).toMatchObject({
      sports: ["CRICKET"],
      courts: 1,
      fromPricePerHourPaise: 150_000,
    });
  });

  it("widens to 10 km, then 25 km, when nothing is closer", async () => {
    const ten = await discover(north(-5));
    expect(ten.area).toEqual({ radiusKm: 10, expanded: true });
    expect(slugs(ten)).toEqual(["near-one", "three-out"]);

    const twentyFive = await discover(north(-15));
    expect(twentyFive.area).toEqual({ radiusKm: 25, expanded: true });
    expect(slugs(twentyFive)).toEqual(["near-one", "three-out", "eight-out"]);
  });

  it("returns an empty list where there's nothing within 25 km, for the not-here-yet screen", async () => {
    expect(await discover(north(-30))).toEqual({
      area: { radiusKm: 25, expanded: true },
      venues: [],
      nextCursor: null,
    });
    expect(slugs(await discover({ ...ORIGIN, sport: "TENNIS" }))).toEqual([]);
  });

  it("searches exactly the radius asked for, up to 50 km", async () => {
    const found = await discover({ ...north(-30), radiusKm: 50 });
    expect(found.area).toEqual({ radiusKm: 50, expanded: false });
    expect(slugs(found)).toEqual(["near-one", "three-out", "eight-out"]);
  });

  it("pages with a cursor that keeps the widened radius", async () => {
    const first = await discover({ ...north(-15), limit: 2 });
    expect(slugs(first)).toEqual(["near-one", "three-out"]);
    expect(first.nextCursor).not.toBeNull();
    const second = await discover({ ...north(-15), limit: 2, cursor: first.nextCursor! });
    expect(second.area).toEqual({ radiusKm: 25, expanded: true });
    expect(slugs(second)).toEqual(["eight-out"]);
    expect(second.nextCursor).toBeNull();
  });

  it("pages one venue at a time without skipping or repeating", async () => {
    const first = await discover({ ...ORIGIN, radiusKm: 25, limit: 1 });
    const seen = [...slugs(first)];
    let cursor = first.nextCursor;
    while (cursor) {
      const next = await discover({ ...ORIGIN, radiusKm: 25, limit: 1, cursor });
      seen.push(...slugs(next));
      cursor = next.nextCursor;
    }
    expect(seen).toEqual(["near-one", "three-out", "eight-out", "twenty-one-out"]);
  });

  it.each([
    ["no latitude", { lng: ORIGIN.lng }],
    ["a latitude past the pole", { lat: 91, lng: ORIGIN.lng }],
    ["a longitude that isn't a number", { lat: ORIGIN.lat, lng: "77.0266abc" }],
    ["an empty latitude", { lat: "", lng: ORIGIN.lng }],
    ["a radius over 50 km", { ...ORIGIN, radiusKm: 51 }],
    ["an unknown sport", { ...ORIGIN, sport: "CHESS" }],
    ["a page of 0", { ...ORIGIN, limit: 0 }],
    ["a broken cursor", { ...ORIGIN, cursor: "bm90LWEtY3Vyc29y" }],
  ])("refuses %s", async (_case, query) => {
    await t.http().get("/discover/venues").query(query).expect(400);
  });
});
