import { courtSchema, organisationSchema, venuePageSchema, venueSchema } from "@yoorker/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, type TestApp } from "../testing/test-app";

let t: TestApp;
let owner: { cookie: string };
let venueId: string;
let turfId: string;
let boxId: string;

const page = (slug: string) => t.http().get(`/public/venues/${slug}`);

async function addCourt(name: string) {
  const res = await t
    .http()
    .post(`/venues/${venueId}/courts`)
    .set("Cookie", owner.cookie)
    .send({ name, sports: ["FOOTBALL", "CRICKET"], surface: "ARTIFICIAL_TURF", capacity: 14 })
    .expect(201);
  return courtSchema.parse(res.body).id;
}

beforeAll(async () => {
  t = await createTestApp();
  owner = await t.signIn("9811100091");
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const venue = await t
    .http()
    .post(`/organisations/${organisationSchema.parse(org.body).id}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug: "green-arena-page",
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: { lat: 28.4211, lng: 77.0878 },
      city: { name: "Gurugram", state: "Haryana" },
      locality: "Sector 57",
      amenities: ["Parking", "Floodlights"],
      rules: ["Studs not allowed"],
    })
    .expect(201);
  venueId = venueSchema.parse(venue.body).id;
  turfId = await addCourt("Turf 1");
  boxId = await addCourt("Box cricket");
  await t
    .http()
    .put(`/courts/${turfId}/schedule`)
    .set("Cookie", owner.cookie)
    .send({
      startStepMinutes: 30,
      durations: [{ minutes: 60 }, { minutes: 90, label: "Match", pricePaise: 150_000 }],
      alwaysOpen: true,
    })
    .expect(200);
  await t
    .http()
    .put(`/courts/${turfId}/prices`)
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
  await t.db
    .insertInto("venue_photo")
    .values([
      { venue_id: venueId, object_key: "venues/cover.jpg", position: 0 },
      { venue_id: venueId, object_key: "venues/night.jpg", position: 1 },
    ])
    .execute();
});

afterAll(async () => {
  await t?.close();
});

describe("public venue page (TURF-205)", () => {
  it("shows a venue to anyone, without signing in", async () => {
    const venue = venuePageSchema.parse((await page("green-arena-page").expect(200)).body);
    expect(venue).toMatchObject({
      id: venueId,
      name: "Green Arena",
      locality: "Sector 57",
      city: { slug: "gurugram", name: "Gurugram" },
      location: { lat: 28.4211, lng: 77.0878 },
      timezone: "Asia/Kolkata",
      amenities: ["Parking", "Floodlights"],
      rules: ["Studs not allowed"],
    });
    expect(venue.photos).toEqual([
      "https://photos.example.com/venues/cover.jpg",
      "https://photos.example.com/venues/night.jpg",
    ]);
  });

  it("lists each court with its booking lengths and lowest hourly price", async () => {
    const venue = venuePageSchema.parse((await page("green-arena-page").expect(200)).body);
    expect(venue.courts.map((c) => c.name)).toEqual(["Turf 1", "Box cricket"]);
    expect(venue.courts[0]).toMatchObject({
      id: turfId,
      startStepMinutes: 30,
      durations: [
        { minutes: 60, label: null, pricePaise: null },
        { minutes: 90, label: "Match", pricePaise: 150_000 },
      ],
      fromPricePerHourPaise: 90_000,
    });
    expect(venue.courts[1]).toMatchObject({
      id: boxId,
      durations: [],
      fromPricePerHourPaise: null,
    });
  });

  it("lists each court's opening hours, including nights past midnight", async () => {
    await t
      .http()
      .put(`/courts/${boxId}/schedule`)
      .set("Cookie", owner.cookie)
      .send({
        startStepMinutes: 60,
        durations: [{ minutes: 60 }],
        days: [
          { weekday: 1, windows: [{ opens: "18:00", closes: "02:00" }] },
          {
            weekday: 6,
            windows: [
              { opens: "16:00", closes: "20:00" },
              { opens: "06:00", closes: "10:00" },
            ],
          },
        ],
      })
      .expect(200);
    const venue = venuePageSchema.parse((await page("green-arena-page").expect(200)).body);
    const [turf, box] = venue.courts;
    expect(turf!.days).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        windows: [{ opens: "00:00", closes: "00:00" }],
      })),
    );
    expect(box!.days).toEqual([
      { weekday: 1, windows: [{ opens: "18:00", closes: "02:00" }] },
      { weekday: 2, windows: [] },
      { weekday: 3, windows: [] },
      { weekday: 4, windows: [] },
      { weekday: 5, windows: [] },
      {
        weekday: 6,
        windows: [
          { opens: "06:00", closes: "10:00" },
          { opens: "16:00", closes: "20:00" },
        ],
      },
      { weekday: 7, windows: [] },
    ]);
  });

  it("leaves out courts the owner switched off", async () => {
    await t
      .http()
      .patch(`/courts/${boxId}`)
      .set("Cookie", owner.cookie)
      .send({ isActive: false })
      .expect(200);
    const venue = venuePageSchema.parse((await page("green-arena-page").expect(200)).body);
    expect(venue.courts.map((c) => c.id)).toEqual([turfId]);
  });

  it("finds the venue whatever the letter case of the link", async () => {
    await page("Green-Arena-Page").expect(200);
  });

  it("answers 404 for an unknown, paused or deleted venue", async () => {
    await page("no-such-turf").expect(404);
    await t
      .http()
      .patch(`/venues/${venueId}`)
      .set("Cookie", owner.cookie)
      .send({ isActive: false })
      .expect(200);
    await page("green-arena-page").expect(404);
    await t
      .http()
      .patch(`/venues/${venueId}`)
      .set("Cookie", owner.cookie)
      .send({ isActive: true })
      .expect(200);
    await t.http().delete(`/venues/${venueId}`).set("Cookie", owner.cookie).expect(204);
    await page("green-arena-page").expect(404);
  });
});
