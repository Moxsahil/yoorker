CREATE TYPE payment_purpose AS ENUM ('BOOKING', 'SHARE');
CREATE TYPE payment_state AS ENUM ('AUTHORIZED', 'CAPTURED', 'FAILED');
CREATE TYPE payment_outcome AS ENUM ('CONFIRMED_BOOKING', 'LATE', 'DUPLICATE', 'SHARE');
CREATE TABLE payment_order (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id uuid NOT NULL REFERENCES booking (id),
    purpose payment_purpose NOT NULL,
    account text NOT NULL,
    razorpay_order_id text NOT NULL,
    amount_paise integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT payment_order_razorpay_unique UNIQUE (razorpay_order_id),
    CONSTRAINT payment_order_amount_positive CHECK (amount_paise > 0),
    CONSTRAINT payment_order_account_format CHECK (account ~ '^[a-z][a-z0-9-]{1,40}$')
);
CREATE UNIQUE INDEX payment_order_one_per_booking ON payment_order (booking_id)
WHERE purpose = 'BOOKING';
CREATE TABLE payment (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_order_id uuid NOT NULL REFERENCES payment_order (id),
    razorpay_payment_id text NOT NULL,
    state payment_state NOT NULL,
    outcome payment_outcome,
    method text,
    amount_paise integer NOT NULL,
    fee_paise integer,
    tax_paise integer,
    captured_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT payment_razorpay_unique UNIQUE (razorpay_payment_id),
    CONSTRAINT payment_amount_positive CHECK (amount_paise > 0),
    CONSTRAINT payment_fee_within_amount CHECK (
        coalesce(fee_paise, 0) BETWEEN 0 AND amount_paise
        AND coalesce(tax_paise, 0) BETWEEN 0 AND coalesce(fee_paise, 0)
    ),
    CONSTRAINT payment_outcome_needs_capture CHECK (
        outcome IS NULL
        OR state = 'CAPTURED'
    ),
    CONSTRAINT payment_captured_at CHECK ((state = 'CAPTURED') = (captured_at IS NOT NULL))
);
CREATE INDEX payment_order_idx ON payment (payment_order_id);
-- Razorpay can authorize a payment it first reported as failed, so FAILED may move on; nothing
-- moves back from AUTHORIZED or CAPTURED, and an outcome, once decided, never changes.
CREATE FUNCTION payment_before_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.payment_order_id <> OLD.payment_order_id
    OR NEW.razorpay_payment_id <> OLD.razorpay_payment_id
    OR NEW.amount_paise <> OLD.amount_paise THEN RAISE EXCEPTION 'A payment''s order, id and amount can''t change' USING ERRCODE = 'YK003';
END IF;
IF NEW.state <> OLD.state
AND NOT (
    OLD.state = 'FAILED'
    OR OLD.state = 'AUTHORIZED'
    AND NEW.state = 'CAPTURED'
) THEN RAISE EXCEPTION 'A payment can''t go from % to %',
OLD.state,
NEW.state USING ERRCODE = 'YK003';
END IF;
IF OLD.outcome IS NOT NULL
AND NEW.outcome IS DISTINCT
FROM OLD.outcome THEN RAISE EXCEPTION 'A payment''s outcome can''t change from %',
    OLD.outcome USING ERRCODE = 'YK003';
END IF;
NEW.updated_at := now();
RETURN NEW;
END;
$$;
CREATE TRIGGER payment_before_update BEFORE
UPDATE ON payment FOR EACH ROW EXECUTE FUNCTION payment_before_update();
-- A hold with a Razorpay order may be paid after its 5 minutes, so it keeps its time until the
-- checkout sweep has asked Razorpay and released it.
CREATE OR REPLACE FUNCTION blackout_before_insert() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM lock_court(NEW.court_id);
IF EXISTS (
    SELECT 1
    FROM booking
    WHERE court_id = NEW.court_id
        AND during && NEW.during
        AND (
            status = 'CONFIRMED'
            OR status = 'HELD'
            AND (
                hold_expires_at > now()
                OR EXISTS (
                    SELECT 1
                    FROM payment_order
                    WHERE payment_order.booking_id = booking.id
                )
            )
        )
) THEN RAISE EXCEPTION 'A booking holds this time on this court' USING ERRCODE = 'YK002';
END IF;
RETURN NEW;
END;
$$;
ALTER TABLE ledger_entry
ADD COLUMN payment_id uuid REFERENCES payment (id);
CREATE INDEX ledger_entry_payment_idx ON ledger_entry (payment_id)
WHERE payment_id IS NOT NULL;
