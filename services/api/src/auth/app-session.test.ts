import { appSessionSchema, meResponseSchema, otpRequestResponseSchema } from "@yoorker/contracts";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, type TestApp } from "../testing/test-app";
import { hashSessionToken } from "./crypto";

let t: TestApp;

beforeAll(async () => {
  t = await createTestApp();
});

afterAll(async () => {
  await t?.close();
});

const bearer = (token: string) => `Bearer ${token}`;

function signInToApp(subject: string) {
  const idToken = t.google.issue({
    subject,
    email: `${subject}@example.com`,
    emailVerified: true,
    name: "App Player",
  });
  return t
    .http()
    .post("/auth/app/google")
    .set("User-Agent", "Yoorker/1.0 (Android 15)")
    .send({ idToken });
}

async function appSession(subject: string) {
  return appSessionSchema.parse((await signInToApp(subject).expect(200)).body);
}

const me = (authorization: string) => t.http().get("/auth/me").set("Authorization", authorization);

describe("app sign-in tokens", () => {
  it("returns a 30-day token in the body, stores only its hash and sets no cookie", async () => {
    const res = await signInToApp("app-asha").expect(200);
    const session = appSessionSchema.parse(res.body);
    expect(session.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(session.me.user.email).toBe("app-asha@example.com");
    expect(res.headers["set-cookie"]).toBeUndefined();
    expect(res.headers["cache-control"]).toBe("no-store");

    const days = (Date.parse(session.expiresAt) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.99);
    expect(days).toBeLessThanOrEqual(30);

    const stored = await t.db
      .selectFrom("user_session")
      .select(["token_hash", "user_agent"])
      .where("user_id", "=", session.me.user.id)
      .executeTakeFirstOrThrow();
    expect(stored).toEqual({
      token_hash: hashSessionToken(session.token),
      user_agent: "Yoorker/1.0 (Android 15)",
    });
  });

  it("signs the app in on any route with the Bearer header", async () => {
    const session = await appSession("app-dev");
    const res = await me(bearer(session.token)).expect(200);
    expect(meResponseSchema.parse(res.body).user.id).toBe(session.me.user.id);
    await t
      .http()
      .patch("/auth/me")
      .set("Authorization", `bearer ${session.token}`)
      .send({ name: "Dev Malhotra" })
      .expect(200);
  });

  it.each([
    ["an unknown token", bearer("A".repeat(43))],
    ["a token too short", bearer("abc")],
    ["no token", "Bearer "],
    ["another scheme", "Basic dXNlcjpwYXNz"],
  ])("refuses %s", async (_case, header) => {
    await me(header).expect(401);
  });

  it("never falls back to the cookie when the header is wrong", async () => {
    const web = await t.signInWithGoogle({ subject: "web-kiran" });
    await me(bearer("A".repeat(43)))
      .set("Cookie", web.cookie)
      .expect(401);
    await t.http().get("/auth/me").set("Cookie", web.cookie).expect(200);
  });

  it("refuses a token once it expires", async () => {
    const session = await appSession("app-neel");
    await t.db
      .updateTable("user_session")
      .set({ expires_at: sql<Date>`now() - interval '1 second'` })
      .where("user_id", "=", session.me.user.id)
      .execute();
    await me(bearer(session.token)).expect(401);
  });

  it("ends the token's session on log out, and only that one", async () => {
    const web = await t.signInWithGoogle({ subject: "both-meera" });
    const session = await appSession("both-meera");
    expect(session.me.user.id).toBe(web.userId);

    await t.http().post("/auth/logout").set("Authorization", bearer(session.token)).expect(204);
    await me(bearer(session.token)).expect(401);
    await t.http().get("/auth/me").set("Cookie", web.cookie).expect(200);
  });

  it("refuses a Google token that doesn't verify, without starting a session", async () => {
    const before = await t.db
      .selectFrom("user_session")
      .select(sql<number>`count(*)::int`.as("n"))
      .executeTakeFirstOrThrow();
    await t.http().post("/auth/app/google").send({ idToken: "not-a-google-token" }).expect(401);
    const after = await t.db
      .selectFrom("user_session")
      .select(sql<number>`count(*)::int`.as("n"))
      .executeTakeFirstOrThrow();
    expect(after.n).toBe(before.n);
  });

  it("keeps the token out of the website's sign-in response", async () => {
    const idToken = t.google.issue({
      subject: "web-zoya",
      email: "web-zoya@example.com",
      emailVerified: true,
      name: "Zoya",
    });
    const res = await t.http().post("/auth/google").send({ idToken }).expect(200);
    const cookie = ([] as string[]).concat(res.headers["set-cookie"] ?? [])[0] ?? "";
    const token = /^yk_session=([^;]+)/.exec(cookie)?.[1];
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookie).toContain("HttpOnly");
    expect(JSON.stringify(res.body)).not.toContain(token);
    expect(meResponseSchema.strict().safeParse(res.body).success).toBe(true);
  });

  it("signs in to the app with a phone code as well", async () => {
    const asked = await t
      .http()
      .post("/auth/otp/request")
      .send({ phone: "9811100301" })
      .expect(202);
    const { challengeId } = otpRequestResponseSchema.parse(asked.body);
    const res = await t
      .http()
      .post("/auth/app/otp/verify")
      .send({ challengeId, code: t.otp.codes.get("+919811100301") })
      .expect(200);
    const session = appSessionSchema.parse(res.body);
    expect(res.headers["set-cookie"]).toBeUndefined();
    expect(session.me.user.phone).toBe("+919811100301");
    await me(bearer(session.token)).expect(200);
  });
});
