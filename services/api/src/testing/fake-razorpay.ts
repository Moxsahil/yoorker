import {
  checkoutSignature,
  RazorpayError,
  signatureMatches,
  type NewOrder,
  type RazorpayFailure,
  type RazorpayGateway,
  type RazorpayOrder,
  type RazorpayPayment,
} from "../payments/razorpay";

type Call = "createOrder" | "fetchPayment" | "orderPayments";

/** Razorpay's standard 2% fee plus 18% GST on it, as test mode charges. */
export const feeFor = (amountPaise: number) => ({
  fee: Math.round(amountPaise * 0.02 * 1.18),
  tax: Math.round(amountPaise * 0.02 * 0.18),
});

/** Razorpay in memory: orders, payments and checkout signatures, with failures on demand. */
export class FakeRazorpay implements RazorpayGateway {
  static readonly SECRET = "fake-razorpay-key-secret-0123456789";

  enabled = true;
  readonly account = "platform";
  readonly keyId = "rzp_test_FakeKey0000001";
  readonly testMode = true;
  readonly orders = new Map<string, NewOrder>();
  readonly payments = new Map<string, RazorpayPayment>();
  readonly calls: Call[] = [];
  /** While set, every call fails this way, as when Razorpay is down or our keys are wrong. */
  down: RazorpayFailure | null = null;
  private readonly failures = new Map<Call, RazorpayFailure>();
  private ids = 0;

  failNext(call: Call, failure: RazorpayFailure = "unavailable"): void {
    this.failures.set(call, failure);
  }

  async createOrder(order: NewOrder): Promise<RazorpayOrder> {
    this.called("createOrder");
    const id = `order_Fake${String(++this.ids).padStart(10, "0")}`;
    this.orders.set(id, order);
    return { id, amountPaise: order.amountPaise };
  }

  async fetchPayment(paymentId: string): Promise<RazorpayPayment> {
    this.called("fetchPayment");
    const payment = this.payments.get(paymentId);
    if (!payment) {
      throw new RazorpayError(`GET /payments/${paymentId} answered 400`, "rejected", 400);
    }
    return { ...payment };
  }

  async orderPayments(orderId: string): Promise<RazorpayPayment[]> {
    this.called("orderPayments");
    return [...this.payments.values()].filter((p) => p.order_id === orderId).map((p) => ({ ...p }));
  }

  checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean {
    return signatureMatches(checkoutSignature(orderId, paymentId, FakeRazorpay.SECRET), signature);
  }

  /** A player paying an order. Returns what Razorpay's script hands the checkout page. */
  pay(
    orderId: string,
    status: "captured" | "authorized" | "failed" = "captured",
  ): { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string } {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`No fake order ${orderId}`);
    const id = `pay_Fake${String(++this.ids).padStart(10, "0")}`;
    this.payments.set(id, {
      id,
      order_id: orderId,
      amount: order.amountPaise,
      currency: "INR",
      status: "created",
      captured: false,
      method: "upi",
      fee: null,
      tax: null,
      created_at: Math.floor(Date.now() / 1000),
    });
    this.setStatus(id, status);
    return {
      razorpayOrderId: orderId,
      razorpayPaymentId: id,
      razorpaySignature: checkoutSignature(orderId, id, FakeRazorpay.SECRET),
    };
  }

  setStatus(paymentId: string, status: "captured" | "authorized" | "failed"): RazorpayPayment {
    const payment = this.payments.get(paymentId);
    if (!payment) throw new Error(`No fake payment ${paymentId}`);
    const captured = status === "captured";
    const updated = {
      ...payment,
      status,
      captured,
      ...(captured ? feeFor(payment.amount) : { fee: null, tax: null }),
    };
    this.payments.set(paymentId, updated);
    return { ...updated };
  }

  private called(call: Call): void {
    this.calls.push(call);
    const failure = this.failures.get(call) ?? this.down;
    if (failure) {
      this.failures.delete(call);
      throw new RazorpayError(
        `${call} failed on purpose`,
        failure,
        failure === "rejected" ? 401 : 503,
      );
    }
  }
}
