CREATE TYPE payment_mode AS ENUM ('CASH', 'UPI', 'CARD');
ALTER TABLE booking
ADD COLUMN payment_mode payment_mode,
    ADD COLUMN discount_paise integer NOT NULL DEFAULT 0;
-- Desk bookings already marked paid before modes existed were taken in cash.
UPDATE booking
SET payment_mode = 'CASH'
WHERE payment_status = 'PAID'
    AND source <> 'ONLINE'
    AND payment_mode IS NULL;
ALTER TABLE booking
ADD CONSTRAINT booking_discount_whole_rupees CHECK (
        discount_paise >= 0
        AND discount_paise % 100 = 0
    ),
    ADD CONSTRAINT booking_desk_paid_has_mode CHECK (
        source = 'ONLINE'
        OR payment_status <> 'PAID'
        OR payment_mode IS NOT NULL
    );
