import { z } from "zod";

/** What the checkout page needs to take a payment with Razorpay's script for one held booking. */
export const checkoutSchema = z.object({
  /** Razorpay's public key id. The secret never leaves the API. */
  keyId: z.string(),
  /** True for an rzp_test_ key: no real money moves, and the test UPI ID is offered. */
  testMode: z.boolean(),
  orderId: z.string(),
  amountPaise: z.int().positive(),
  currency: z.literal("INR"),
  reference: z.string(),
  holdExpiresAt: z.iso.datetime(),
  prefill: z.object({
    name: z.string().nullable(),
    email: z.string().nullable(),
    contact: z.string().nullable(),
  }),
});
export type Checkout = z.infer<typeof checkoutSchema>;

/** The three values Razorpay's script hands the page after a successful payment. */
export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().regex(/^order_[A-Za-z0-9]{6,40}$/, "Send Razorpay's order id"),
  razorpayPaymentId: z.string().regex(/^pay_[A-Za-z0-9]{6,40}$/, "Send Razorpay's payment id"),
  razorpaySignature: z.string().regex(/^[0-9a-f]{64}$/, "Send Razorpay's signature"),
});
export type VerifyPayment = z.infer<typeof verifyPaymentSchema>;
