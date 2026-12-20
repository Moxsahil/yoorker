CREATE TYPE ledger_kind AS ENUM ('PAYMENT', 'REFUND', 'DESK_PAYMENT', 'REVERSAL');
CREATE TYPE ledger_account AS ENUM (
    'RAZORPAY_BALANCE',
    'GATEWAY_FEES',
    'VENUE_SALES',
    'VENUE_REFUNDS',
    'DISCOUNTS',
    'COLLECTED_AT_VENUE',
    'PAYMENTS_TO_RETURN',
    'COMMISSION_CHARGED',
    'PLATFORM_COMMISSION',
    'SETTLED_TO_BANK'
);
CREATE TABLE ledger_entry (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind ledger_kind NOT NULL,
    source_key text NOT NULL,
    venue_id uuid NOT NULL REFERENCES venue (id),
    booking_id uuid REFERENCES booking (id),
    reverses_entry_id bigint REFERENCES ledger_entry (id),
    occurred_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    txid xid8 NOT NULL DEFAULT pg_current_xact_id(),
    CONSTRAINT ledger_entry_source_key_unique UNIQUE (source_key),
    CONSTRAINT ledger_entry_reverses_once UNIQUE (reverses_entry_id),
    CONSTRAINT ledger_entry_source_key_format CHECK (
        source_key ~ '^[a-z][a-z_]*:[A-Za-z0-9_.:-]{1,100}$'
    ),
    CONSTRAINT ledger_entry_reversal_target CHECK (
        (kind = 'REVERSAL') = (reverses_entry_id IS NOT NULL)
    )
);
CREATE INDEX ledger_entry_venue_time_idx ON ledger_entry (venue_id, occurred_at);
CREATE INDEX ledger_entry_booking_idx ON ledger_entry (booking_id)
WHERE booking_id IS NOT NULL;
-- Positive amounts are debits (where the money is), negative amounts are credits (whose it is).
CREATE TABLE ledger_line (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entry_id bigint NOT NULL REFERENCES ledger_entry (id),
    account ledger_account NOT NULL,
    amount_paise bigint NOT NULL,
    CONSTRAINT ledger_line_one_per_account UNIQUE (entry_id, account),
    CONSTRAINT ledger_line_amount_nonzero CHECK (amount_paise <> 0)
);
CREATE FUNCTION ledger_append_only() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'The ledger is append-only: % on % isn''t allowed. Post a REVERSAL entry instead.',
TG_OP,
TG_TABLE_NAME USING ERRCODE = 'YK012';
END;
$$;
CREATE TRIGGER ledger_entry_append_only BEFORE
UPDATE
    OR DELETE ON ledger_entry FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER ledger_entry_no_truncate BEFORE TRUNCATE ON ledger_entry FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER ledger_line_append_only BEFORE
UPDATE
    OR DELETE ON ledger_line FOR EACH ROW EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER ledger_line_no_truncate BEFORE TRUNCATE ON ledger_line FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
-- An entry is sealed when its transaction commits: lines can only be added in the transaction
-- that created the entry, so a posted entry can't gain a balanced pair of lines later.
CREATE FUNCTION ledger_line_sealed() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT EXISTS (
        SELECT 1
        FROM ledger_entry
        WHERE id = NEW.entry_id
            AND txid = pg_current_xact_id()
    ) THEN RAISE EXCEPTION 'Lines can only be added in the transaction that creates ledger entry %',
    NEW.entry_id USING ERRCODE = 'YK012';
END IF;
RETURN NEW;
END;
$$;
CREATE TRIGGER ledger_line_sealed BEFORE
INSERT ON ledger_line FOR EACH ROW EXECUTE FUNCTION ledger_line_sealed();
-- Checked at commit, after all of the entry's lines are in.
CREATE FUNCTION ledger_entry_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE line_count integer;
total numeric;
BEGIN
SELECT count(*),
    coalesce(sum(amount_paise), 0) INTO line_count,
    total
FROM ledger_line
WHERE entry_id = NEW.id;
IF line_count < 2
OR total <> 0 THEN RAISE EXCEPTION 'Ledger entry % has % lines summing to % paise; an entry needs two or more lines that sum to zero',
NEW.id,
line_count,
total USING ERRCODE = 'YK010';
END IF;
RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER ledger_entry_balanced
AFTER
INSERT ON ledger_entry DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ledger_entry_balanced();
