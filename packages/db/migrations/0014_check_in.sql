ALTER TABLE booking
ADD COLUMN checked_in_at timestamptz,
    ADD COLUMN checked_in_by uuid REFERENCES app_user (id);
ALTER TABLE booking
ADD CONSTRAINT booking_check_in_live CHECK (
        checked_in_at IS NULL
        OR status IN ('CONFIRMED', 'COMPLETED')
    ),
    ADD CONSTRAINT booking_check_in_by CHECK (
        checked_in_by IS NULL
        OR checked_in_at IS NOT NULL
    );
CREATE INDEX booking_checked_in_idx ON booking (upper(during))
WHERE status = 'CONFIRMED'
    AND checked_in_at IS NOT NULL;
CREATE OR REPLACE FUNCTION booking_slot_changed() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF TG_OP = 'INSERT'
    OR NEW.status IS DISTINCT
FROM OLD.status
    OR NEW.checked_in_at IS DISTINCT
FROM OLD.checked_in_at
    OR NEW.payment_status IS DISTINCT
FROM OLD.payment_status THEN PERFORM outbox_slot_changed(NEW.court_id, NEW.during);
END IF;
RETURN NULL;
END;
$$;
DROP TRIGGER booking_slot_changed ON booking;
CREATE TRIGGER booking_slot_changed
AFTER
INSERT
    OR
UPDATE OF status,
    checked_in_at,
    payment_status ON booking FOR EACH ROW EXECUTE FUNCTION booking_slot_changed();
