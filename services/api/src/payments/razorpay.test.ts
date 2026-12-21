import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import {
  checkoutSignature,
  DisabledRazorpay,
  HttpRazorpay,
  RazorpayError,
  signatureMatches,
} from "./razorpay";

const CONFIG = {
  account: "platform",
  keyId: "rzp_test_Q1w2E3r4T5y6U7",
  keySecret: "not-a-real-razorpay-secret",
  testMode: true,
};

// HMAC-SHA256 of "order_Q1w2E3r4T5y6U7|pay_A1s2D3f4G5h6J7" with CONFIG.keySecret, from openssl.
const VECTOR = "69f7de3c11321a379af55eb03ab3e830b59ee344013f376cdf2f797108539bd8";

interface Sent {
  url: string;
  init: RequestInit;
}

function answering(status: number, body: unknown, sent: Sent[] = []) {
  const fetch = async (url: string | URL | Request, init?: RequestInit) => {
    sent.push({ url: String(url), init: init ?? {} });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  };
  return new HttpRazorpay(CONFIG, { baseUrl: "https://razorpay.test/v1", fetch });
}

const PAYMENT = {
  id: "pay_A1s2D3f4G5h6J7",
  entity: "payment",
  amount: 120_000,
  currency: "INR",
  status: "captured",
  order_id: "order_Q1w2E3r4T5y6U7",
  method: "upi",
  captured: true,
  fee: 2_832,
  tax: 432,
  vpa: "success@razorpay",
  created_at: 1_797_234_600,
};

async function failure(call: Promise<unknown>): Promise<RazorpayError> {
  const error = await call.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(RazorpayError);
  return error as RazorpayError;
}

describe("checkout signatures", () => {
  it("signs order_id|payment_id with the key secret, as Razorpay does", () => {
    expect(checkoutSignature("order_Q1w2E3r4T5y6U7", "pay_A1s2D3f4G5h6J7", CONFIG.keySecret)).toBe(
      VECTOR,
    );
  });

  it("accepts only the exact signature for this order and payment", () => {
    const razorpay = new HttpRazorpay(CONFIG);
    expect(
      razorpay.checkoutSignatureValid("order_Q1w2E3r4T5y6U7", "pay_A1s2D3f4G5h6J7", VECTOR),
    ).toBe(true);
    expect(razorpay.checkoutSignatureValid("order_Q1w2E3r4T5y6U7", "pay_Other", VECTOR)).toBe(
      false,
    );
    expect(razorpay.checkoutSignatureValid("order_Other", "pay_A1s2D3f4G5h6J7", VECTOR)).toBe(
      false,
    );
    const other = new HttpRazorpay({ ...CONFIG, keySecret: "another-not-real-secret" });
    expect(other.checkoutSignatureValid("order_Q1w2E3r4T5y6U7", "pay_A1s2D3f4G5h6J7", VECTOR)).toBe(
      false,
    );
  });

  it("refuses signatures that aren't 64 lowercase hex characters", () => {
    for (const given of [
      "",
      VECTOR.slice(0, 62),
      `${VECTOR}00`,
      VECTOR.toUpperCase(),
      "z".repeat(64),
    ]) {
      expect(signatureMatches(VECTOR, given), given).toBe(false);
    }
  });
});

describe("HttpRazorpay", () => {
  it("creates an order in INR with basic auth, the receipt and notes", async () => {
    const sent: Sent[] = [];
    const razorpay = answering(
      200,
      { id: "order_Q1w2E3r4T5y6U7", entity: "order", amount: 120_000, currency: "INR" },
      sent,
    );
    const order = await razorpay.createOrder({
      amountPaise: 120_000,
      receipt: "BK-00042",
      notes: { bookingId: "6b0f6f5e-6a51-4c55-9a3b-1f1d1b9d0c11" },
    });
    expect(order).toEqual({ id: "order_Q1w2E3r4T5y6U7", amountPaise: 120_000 });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe("https://razorpay.test/v1/orders");
    expect(sent[0]!.init.method).toBe("POST");
    const headers = sent[0]!.init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(
      `Basic ${Buffer.from(`${CONFIG.keyId}:${CONFIG.keySecret}`).toString("base64")}`,
    );
    expect(JSON.parse(sent[0]!.init.body as string)).toEqual({
      amount: 120_000,
      currency: "INR",
      receipt: "BK-00042",
      notes: { bookingId: "6b0f6f5e-6a51-4c55-9a3b-1f1d1b9d0c11" },
    });
    expect(sent[0]!.init.signal).toBeInstanceOf(AbortSignal);
  });

  it("refuses an order Razorpay made for a different amount", async () => {
    const razorpay = answering(200, { id: "order_X", amount: 100, currency: "INR" });
    const error = await failure(
      razorpay.createOrder({ amountPaise: 120_000, receipt: "BK-00042", notes: {} }),
    );
    expect(error.failure).toBe("unexpected");
  });

  it("reads a payment and an order's payments, keeping only the fields we use", async () => {
    const sent: Sent[] = [];
    const one = await answering(200, PAYMENT, sent).fetchPayment("pay_A1s2D3f4G5h6J7");
    expect(one).toEqual({
      id: "pay_A1s2D3f4G5h6J7",
      amount: 120_000,
      currency: "INR",
      status: "captured",
      order_id: "order_Q1w2E3r4T5y6U7",
      method: "upi",
      captured: true,
      fee: 2_832,
      tax: 432,
      created_at: 1_797_234_600,
    });
    const list = await answering(
      200,
      { entity: "collection", count: 1, items: [PAYMENT] },
      sent,
    ).orderPayments("order_Q1w2E3r4T5y6U7");
    expect(list.map((p) => p.id)).toEqual(["pay_A1s2D3f4G5h6J7"]);
    expect(sent.map((s) => `${s.init.method} ${s.url}`)).toEqual([
      "GET https://razorpay.test/v1/payments/pay_A1s2D3f4G5h6J7",
      "GET https://razorpay.test/v1/orders/order_Q1w2E3r4T5y6U7/payments",
    ]);
  });

  it("tells Razorpay being down apart from Razorpay refusing us", async () => {
    for (const status of [500, 502, 503, 429]) {
      const error = await failure(answering(status, "<html>busy</html>").fetchPayment("pay_X"));
      expect(error.failure, String(status)).toBe("unavailable");
      expect(error.status).toBe(status);
    }
    const refused = await failure(
      answering(401, {
        error: { code: "BAD_REQUEST_ERROR", description: "Authentication failed" },
      }).fetchPayment("pay_X"),
    );
    expect(refused.failure).toBe("rejected");
    expect(refused.message).toBe("GET /payments/pay_X answered 401: Authentication failed");

    const garbled = await failure(answering(200, { id: "pay_X" }).fetchPayment("pay_X"));
    expect(garbled.failure).toBe("unexpected");
  });

  it("gives up on a call that takes too long, or a network that fails", async () => {
    const hanging = new HttpRazorpay(CONFIG, {
      timeoutMs: 50,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
        }),
    });
    const timedOut = await failure(hanging.fetchPayment("pay_X"));
    expect(timedOut.failure).toBe("unavailable");
    expect(timedOut.message).toMatch(/got no answer \(TimeoutError\)/);

    const offline = new HttpRazorpay(CONFIG, {
      fetch: () => Promise.reject(new TypeError("fetch failed")),
    });
    expect((await failure(offline.orderPayments("order_X"))).failure).toBe("unavailable");
  });

  it("never puts the key secret or the auth header in an error", async () => {
    const errors = await Promise.all([
      failure(
        answering(401, { error: { description: "Authentication failed" } }).fetchPayment("p"),
      ),
      failure(answering(500, "oops").createOrder({ amountPaise: 100, receipt: "r", notes: {} })),
    ]);
    const basic = Buffer.from(`${CONFIG.keyId}:${CONFIG.keySecret}`).toString("base64");
    for (const error of errors) {
      expect(error.message).not.toContain(CONFIG.keySecret);
      expect(error.message).not.toContain(basic);
    }
  });
});

describe("DisabledRazorpay", () => {
  it("answers every call with payments switched off", async () => {
    const off = new DisabledRazorpay();
    expect(off.enabled).toBe(false);
    await expect(off.createOrder()).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(off.fetchPayment()).rejects.toThrow("Online payment isn't switched on");
    await expect(off.orderPayments()).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(off.checkoutSignatureValid()).toBe(false);
  });
});
