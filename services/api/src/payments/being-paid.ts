import { sql } from "kysely";

/**
 * A hold with a Razorpay order can still be paid after its 5 minutes, so it keeps its time until
 * the checkout sweep has asked Razorpay about it. For queries over the booking table.
 */
export const hasPaymentOrder = sql<boolean>`exists (select 1 from payment_order where payment_order.booking_id = booking.id)`;
