import { ServiceUnavailableException } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const RAZORPAY = Symbol("RAZORPAY");

export const PAYMENTS_OFF = "Online payment isn't switched on";

export const razorpayPaymentSchema = z.object({
  id: z.string(),
  order_id: z.string().nullable(),
  amount: z.int(),
  currency: z.string(),
  status: z.enum(["created", "authorized", "captured", "refunded", "failed"]),
  captured: z.boolean(),
  method: z.string().nullish(),
  /** Razorpay's fee in paise, GST included; set once the payment is captured. */
  fee: z.int().nullish(),
  tax: z.int().nullish(),
  created_at: z.int(),
});
export type RazorpayPayment = z.infer<typeof razorpayPaymentSchema>;

const orderSchema = z.object({ id: z.string(), amount: z.int(), currency: z.literal("INR") });

const collectionOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item) });

const errorSchema = z.object({ error: z.object({ description: z.string().nullish() }) });

export interface NewOrder {
  amountPaise: number;
  /** Shown in Razorpay's Dashboard; the booking reference, like BK-00042. */
  receipt: string;
  notes: Record<string, string>;
}

export interface RazorpayOrder {
  id: string;
  amountPaise: number;
}

export interface RazorpayGateway {
  readonly enabled: boolean;
  /** The Razorpay account this gateway takes money into, recorded on every order. */
  readonly account: string;
  readonly keyId: string;
  readonly testMode: boolean;
  createOrder(order: NewOrder): Promise<RazorpayOrder>;
  fetchPayment(paymentId: string): Promise<RazorpayPayment>;
  orderPayments(orderId: string): Promise<RazorpayPayment[]>;
  /** Checks the signature Razorpay's checkout returns, against our own order id. */
  checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean;
}

/**
 * unavailable: Razorpay didn't answer or is struggling, so try again later.
 * rejected: Razorpay refused the call, which means a bug or wrong keys on our side.
 * unexpected: Razorpay answered in a shape we don't understand.
 */
export type RazorpayFailure = "unavailable" | "rejected" | "unexpected";

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly failure: RazorpayFailure,
    readonly status: number | null = null,
  ) {
    super(message);
    this.name = "RazorpayError";
  }
}

export function checkoutSignature(orderId: string, paymentId: string, keySecret: string): string {
  return createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
}

export function signatureMatches(expectedHex: string, givenHex: string): boolean {
  if (!/^[0-9a-f]{64}$/.test(givenHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const given = Buffer.from(givenHex, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export interface RazorpayConfig {
  account: string;
  keyId: string;
  keySecret: string;
  testMode: boolean;
}

export class HttpRazorpay implements RazorpayGateway {
  readonly enabled = true;
  readonly account: string;
  readonly keyId: string;
  readonly testMode: boolean;
  private readonly keySecret: string;
  private readonly authorization: string;

  constructor(
    config: RazorpayConfig,
    private readonly options: { baseUrl?: string; timeoutMs?: number; fetch?: typeof fetch } = {},
  ) {
    this.account = config.account;
    this.keyId = config.keyId;
    this.testMode = config.testMode;
    this.keySecret = config.keySecret;
    this.authorization = `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`;
  }

  async createOrder(order: NewOrder): Promise<RazorpayOrder> {
    const created = await this.call("POST", "/orders", orderSchema, {
      amount: order.amountPaise,
      currency: "INR",
      receipt: order.receipt,
      notes: order.notes,
    });
    if (created.amount !== order.amountPaise) {
      throw new RazorpayError(
        `Razorpay made order ${created.id} for ${created.amount} paise, not ${order.amountPaise}`,
        "unexpected",
      );
    }
    return { id: created.id, amountPaise: created.amount };
  }

  fetchPayment(paymentId: string): Promise<RazorpayPayment> {
    return this.call("GET", `/payments/${encodeURIComponent(paymentId)}`, razorpayPaymentSchema);
  }

  async orderPayments(orderId: string): Promise<RazorpayPayment[]> {
    const list = await this.call(
      "GET",
      `/orders/${encodeURIComponent(orderId)}/payments`,
      collectionOf(razorpayPaymentSchema),
    );
    return list.items;
  }

  checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean {
    return signatureMatches(checkoutSignature(orderId, paymentId, this.keySecret), signature);
  }

  private async call<T extends z.ZodType>(
    method: "GET" | "POST",
    path: string,
    schema: T,
    body?: object,
  ): Promise<z.output<T>> {
    const call = `${method} ${path}`;
    let status: number;
    let text: string;
    try {
      const res = await (this.options.fetch ?? fetch)(
        `${this.options.baseUrl ?? "https://api.razorpay.com/v1"}${path}`,
        {
          method,
          headers: {
            Authorization: this.authorization,
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(this.options.timeoutMs ?? 10_000),
        },
      );
      status = res.status;
      text = await res.text();
    } catch (error) {
      const reason = error instanceof Error ? error.name : "network error";
      throw new RazorpayError(`${call} got no answer (${reason})`, "unavailable");
    }

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    if (status < 200 || status >= 300) {
      const description = errorSchema.safeParse(json).data?.error.description ?? "no description";
      const failure = status >= 500 || status === 429 ? "unavailable" : "rejected";
      throw new RazorpayError(`${call} answered ${status}: ${description}`, failure, status);
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new RazorpayError(`${call} answered in a shape we don't understand`, "unexpected");
    }
    return parsed.data;
  }
}

export class DisabledRazorpay implements RazorpayGateway {
  readonly enabled = false;
  readonly account = "platform";
  readonly keyId = "";
  readonly testMode = true;

  private fail(): never {
    throw new ServiceUnavailableException(PAYMENTS_OFF);
  }
  async createOrder(): Promise<RazorpayOrder> {
    return this.fail();
  }
  async fetchPayment(): Promise<RazorpayPayment> {
    return this.fail();
  }
  async orderPayments(): Promise<RazorpayPayment[]> {
    return this.fail();
  }
  checkoutSignatureValid(): boolean {
    return false;
  }
}
