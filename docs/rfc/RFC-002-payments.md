# RFC-002: Payments, our own checkout page and the double-entry ledger

- **Author:** MOX
- **Status:** In review
- **Created:** 2026-12-18
- **Updated:** 2026-12-19: our own checkout page on Razorpay Custom Checkout; UPI app buttons
  and QR instead of typing a UPI ID; ledger and payments split into two migrations.
  2026-12-20: ledger details settled while building TURF-404 (sealed entries, reversals, one line
  per account). TURF-402 built: `0016` holds orders and payments only, and refunds, the webhook
  inbox and reconciliation runs arrive with the tickets that use them; holds being paid for keep
  their time until a checkout sweep asks Razorpay
- **Related:** TURF-401 to 405, TURF-411, TURF-110 (Sprint 5); TURF-503, 504, 603 (Sprint 6);
  TURF-501, 410 (Sprint 7); TURF-412 (Sprint 8); TURF-407 (Sprint 10); RFC-001, ADR-0002,
  ADR-0006, ADR-0007

## Summary

Players pay for a held booking on Yoorker's own checkout page: Razorpay Custom Checkout
(`razorpay.js`) on the website and Razorpay's Custom UI SDK in the app. Phones pay with a UPI app
button, desktops with a UPI QR, and anyone with a card. A booking is confirmed only by data
Razorpay has signed: the payment webhook, or the checkout result after the API checks its
signature and reads the payment back from Razorpay. Every rupee that moves is written to an
append-only, double-entry ledger in the same Postgres transaction as the booking change, and the
database refuses an entry that doesn't balance. Until MOX has a registered business, everything
runs in Razorpay **test mode** on one platform account; when it goes live, each turf collects
into its own Razorpay account, and only keys and accounts change, not code.

## Problem / motivation

Bookings can be held (TURF-302) but not paid for: `payment_status` is set by hand at the desk and
there is no record of where money went. Sprint 5 needs real payment code (in test mode) that
can't confirm a booking without money, can't take money without either a booking or a refund,
and can prove, to the paisa, what each venue earned, paid in fees and refunded. Refunds (Sprint
6), cash at the desk (Sprint 6), split shares and the Earnings screen (Sprint 7) all build on the
same ledger, so its shape has to be right now.

## Goals and non-goals

**Goals**

1. Pay for a hold on our own checkout page by UPI or card in Razorpay test mode; confirm only on
   Razorpay-signed data.
2. Never lose a payment: a late webhook, a closed browser tab or a hold that runs out while the
   player is paying ends in a confirmed booking or an automatic refund, never in limbo.
3. A double-entry ledger per venue: booking value, gateway fee, refunds, discounts and (later)
   commission as separate lines that always sum to zero.
4. Idempotent everywhere: a repeated webhook, checkout result or job changes nothing.
5. A nightly reconciliation that compares Razorpay with our records and heals what it can.
6. Room for split shares, cancellation refunds, cash and coupons without changing the model.

**Non-goals**

- Live keys and real money (enterprise plan; see Rollout).
- Card data on our servers: card numbers go from the page straight to Razorpay, so Yoorker never
  needs PCI-DSS certification. No server-to-server payments.
- Payouts through Razorpay Route (TURF-801): each turf's money settles to its own account.
- GST invoices (TURF-507), subscriptions, wallets or saved cards.
- Settlement tracking: test mode has no settlements. The ledger reserves an account for them.

## Key decisions

- **Checkout UI:** our own page, not Razorpay's pop-up (MOX, 19 Dec 2026). Razorpay Custom
  Checkout on the web, the Custom UI SDK (`react-native-customui`) in the app. Players stay in
  Yoorker's design and see Yoorker's name.
- **UPI without typing an ID:** UPI Collect (entering a UPI ID) stopped for most businesses on
  28 Feb 2026. Phones get UPI app buttons (intent), desktops a UPI QR. The only typed UPI ID is
  Razorpay's test ID, shown in test mode only.
- **What confirms a booking:** only data Razorpay has signed: the webhook, or the checkout result
  after the server checks it. The browser can be faked or closed; the checkout path makes
  confirmation instant and works in local dev, where webhooks can't reach.
- **Who holds the money:** the account that sold the booking: one test account now, each turf's
  own account when live. A Razorpay account may only collect for its own goods or services, and
  Route needs turnover we don't have.
- **Capture:** automatic (a Razorpay Dashboard setting). One less API call and timer; a payment
  that can't be used is refunded.
- **Ledger:** double entry, append-only, in the same Postgres database and transaction as the
  booking (ADR-0002), so the books balance by construction.
- **Money type:** integer paise (`integer` on rows, `bigint` on ledger lines). No rounding.
- **Razorpay client:** a thin `fetch` client for the calls we use: explicit timeouts,
  zod-checked responses and an easy fake in tests.

This replaces RFC-001's "only the webhook confirms" with "only Razorpay-signed data confirms".

## Proposed design

### Accounts and keys

- Test mode now: one Razorpay account named `platform`, configured by API variables:
  `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (TURF-402), then `RAZORPAY_WEBHOOK_SECRET` with
  the webhook (TURF-403). Set the keys together or not at all, like the R2 variables. With none,
  checkout answers "Online payment isn't switched on".
- The API refuses to start with a live key (`rzp_live_…`) unless `PAYMENTS_LIVE=true`, so the
  personal plan can't take real money by accident.
- Every order row records its `account`, and the webhook URL names it
  (`/webhooks/razorpay/platform`). Live per-turf accounts later add a `payment_account` table
  (venue, key id, encrypted key secret and webhook secret) without touching existing rows.
- The key secret and webhook secret never leave the API. The checkout page gets the key id with
  each order, so the website and the app need no Razorpay variables of their own.

### Data model

Migrations in ticket order, each adding only what its ticket uses: the ledger first
(TURF-404), then orders and payments (TURF-402). The refund, webhook and reconciliation tables
below come with TURF-405, TURF-403 and the nightly reconciliation, in their own migrations.

`0015_ledger.sql`:

```sql
CREATE TYPE ledger_kind AS ENUM ('PAYMENT', 'REFUND', 'DESK_PAYMENT', 'REVERSAL');
CREATE TYPE ledger_account AS ENUM (
    'RAZORPAY_BALANCE', 'GATEWAY_FEES', 'VENUE_SALES', 'VENUE_REFUNDS', 'DISCOUNTS',
    'COLLECTED_AT_VENUE', 'PAYMENTS_TO_RETURN', 'COMMISSION_CHARGED', 'PLATFORM_COMMISSION',
    'SETTLED_TO_BANK'
);

CREATE TABLE ledger_entry (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind ledger_kind NOT NULL,
    source_key text NOT NULL UNIQUE,  -- 'payment:pay_…', 'refund:<id>', 'desk:<booking id>'
    venue_id uuid NOT NULL REFERENCES venue (id),
    booking_id uuid REFERENCES booking (id),
    reverses_entry_id bigint UNIQUE REFERENCES ledger_entry (id),  -- REVERSAL entries only
    occurred_at timestamptz NOT NULL,  -- when the money moved
    created_at timestamptz NOT NULL DEFAULT now(),  -- when we recorded it
    txid xid8 NOT NULL DEFAULT pg_current_xact_id()  -- the transaction that posted it
);

-- Positive = debit, negative = credit. Each entry sums to zero.
CREATE TABLE ledger_line (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entry_id bigint NOT NULL REFERENCES ledger_entry (id),
    account ledger_account NOT NULL,
    amount_paise bigint NOT NULL CHECK (amount_paise <> 0),
    UNIQUE (entry_id, account)
);
```

`0016_payments.sql` (TURF-402), then what later tickets add:

```sql
CREATE TYPE payment_purpose AS ENUM ('BOOKING', 'SHARE');
CREATE TYPE payment_state AS ENUM ('AUTHORIZED', 'CAPTURED', 'FAILED');
CREATE TYPE payment_outcome AS ENUM ('CONFIRMED_BOOKING', 'LATE', 'DUPLICATE', 'SHARE');

-- One Razorpay order per thing being paid for; one BOOKING order per booking.
CREATE TABLE payment_order (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id uuid NOT NULL REFERENCES booking (id),
    purpose payment_purpose NOT NULL,
    account text NOT NULL,
    razorpay_order_id text NOT NULL UNIQUE,
    amount_paise integer NOT NULL CHECK (amount_paise > 0),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX payment_order_one_per_booking ON payment_order (booking_id)
WHERE purpose = 'BOOKING';

-- Every payment Razorpay tells us about, and what we did with it.
CREATE TABLE payment (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_order_id uuid NOT NULL REFERENCES payment_order (id),
    razorpay_payment_id text NOT NULL UNIQUE,
    state payment_state NOT NULL,
    outcome payment_outcome,
    method text,
    amount_paise integer NOT NULL CHECK (amount_paise > 0),
    fee_paise integer CHECK (fee_paise >= 0),
    tax_paise integer CHECK (tax_paise >= 0),
    captured_at timestamptz,  -- when we first saw it captured; the ledger entry's occurred_at
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ledger_entry ADD COLUMN payment_id uuid REFERENCES payment (id);

-- Later migrations, with the tickets that use them (TURF-405, TURF-403, reconciliation):
CREATE TYPE refund_reason AS ENUM
  ('LATE_PAYMENT', 'DUPLICATE', 'CANCELLATION', 'OWNER_CANCELLED', 'SHARE_PAID');
CREATE TYPE refund_state AS ENUM ('PENDING', 'SENT', 'PROCESSED', 'FAILED');

-- A refund is decided in our transaction first, then sent to Razorpay by a job.
CREATE TABLE refund (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id uuid NOT NULL REFERENCES payment (id),
    amount_paise integer NOT NULL CHECK (amount_paise > 0),
    reason refund_reason NOT NULL,
    state refund_state NOT NULL DEFAULT 'PENDING',
    razorpay_refund_id text UNIQUE,
    attempts integer NOT NULL DEFAULT 0,
    last_error text,
    created_by uuid REFERENCES app_user (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz
);

-- Webhook inbox: the event id from x-razorpay-event-id makes repeats harmless.
CREATE TABLE webhook_event (
    id text PRIMARY KEY,
    account text NOT NULL,
    event text NOT NULL,
    payload jsonb NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    error text
);

CREATE TABLE reconciliation_run (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account text NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    checked integer NOT NULL DEFAULT 0,
    healed integer NOT NULL DEFAULT 0,
    problems jsonb NOT NULL DEFAULT '[]'
);

ALTER TABLE ledger_entry ADD COLUMN refund_id uuid REFERENCES refund (id);
```

Rules the database enforces (ledger triggers in `0015`, payment rules in `0016`, the
over-refund rule with the refund table):

- **Balanced:** a deferred constraint trigger checks at commit that every new entry has at least
  two lines and that they sum to zero (`YK010`).
- **Append-only:** `UPDATE`, `DELETE` and `TRUNCATE` on `ledger_entry` and `ledger_line` raise
  an error (`YK012`). A mistake is corrected by a new `REVERSAL` entry, which names the entry it
  reverses; an entry can be reversed once. Adding `payment_id` and `refund_id` is a schema
  change, not a row change.
- **Sealed:** lines can only be added in the transaction that created their entry (`YK012`), so
  a posted entry can't gain a balanced pair of lines later.
- **One line per account per entry**, and a source key shaped like `kind:id`.
- **Once per event:** `source_key` is unique, so posting the same payment or refund twice fails
  instead of doubling the books.
- **No over-refund:** inserting a refund locks its payment row and checks that the payment's
  refunds (except failed ones) don't exceed its amount (`YK011`).
- **Payments only move forward** (`YK003`): `FAILED` may still become `AUTHORIZED` or `CAPTURED`
  (Razorpay's late authorization), `AUTHORIZED` only `CAPTURED`, and `CAPTURED` is final. An
  outcome is set once, only on a captured payment, and a payment's order, id and amount never
  change. Fees can't exceed the amount, nor GST the fee.
- **A hold being paid for keeps its time:** a block can't be added over a `HELD` booking that has
  a Razorpay order, even after its 5 minutes (`YK002`).

### Ledger accounts and postings

Accounts are per venue (every entry carries `venue_id`). Debits are where money is; credits are
whose it is.

| Account               | Kind                        | Meaning                                                       |
| --------------------- | --------------------------- | ------------------------------------------------------------- |
| `RAZORPAY_BALANCE`    | Asset                       | Money at Razorpay, waiting to settle to the turf              |
| `COLLECTED_AT_VENUE`  | Asset                       | Cash, UPI or card the desk took directly                      |
| `GATEWAY_FEES`        | Expense                     | Razorpay's fee including GST, as reported on the payment      |
| `VENUE_SALES`         | Revenue                     | Booking value at list price                                   |
| `VENUE_REFUNDS`       | Contra-revenue              | Refunds after cancellations                                   |
| `DISCOUNTS`           | Contra-revenue              | Desk discounts now, coupons later (TURF-901)                  |
| `PAYMENTS_TO_RETURN`  | Liability                   | Money that isn't the venue's: late, duplicate, share payments |
| `COMMISSION_CHARGED`  | Expense (unused, rate is 0) | Yoorker's fee to the turf, once a rate is set                 |
| `PLATFORM_COMMISSION` | Revenue (unused, rate is 0) | The same fee from Yoorker's side                              |
| `SETTLED_TO_BANK`     | Asset (live only)           | Razorpay settlements to the turf's bank                       |

| Event                                      | Debit                                           | Credit                      |
| ------------------------------------------ | ----------------------------------------------- | --------------------------- |
| Payment confirms a booking (₹1,320, fee F) | `RAZORPAY_BALANCE` 1,320 − F, `GATEWAY_FEES` F  | `VENUE_SALES` 1,320         |
| Late or duplicate payment                  | `RAZORPAY_BALANCE` amount − F, `GATEWAY_FEES` F | `PAYMENTS_TO_RETURN` amount |
| Its refund is processed                    | `PAYMENTS_TO_RETURN` amount                     | `RAZORPAY_BALANCE` amount   |
| Cancellation refund processed (S6)         | `VENUE_REFUNDS` amount                          | `RAZORPAY_BALANCE` amount   |
| Desk payment with discount D (S6)          | `COLLECTED_AT_VENUE` price, `DISCOUNTS` D       | `VENUE_SALES` price + D     |
| A friend pays a share (S7)                 | `RAZORPAY_BALANCE` share − F, `GATEWAY_FEES` F  | `PAYMENTS_TO_RETURN` share  |
| The organiser's share refund processed     | `PAYMENTS_TO_RETURN` share                      | `RAZORPAY_BALANCE` share    |
| Commission, once a rate is set             | `COMMISSION_CHARGED`                            | `PLATFORM_COMMISSION`       |

A split never changes `VENUE_SALES`: the turf sold one booking for ₹1,320, however many people
paid for it. The Earnings screen (TURF-410) reads only the ledger: value = `VENUE_SALES`, then
minus discounts, refunds and fees = net; online vs cash = `RAZORPAY_BALANCE` vs
`COLLECTED_AT_VENUE`. Lines of zero are never written; the commission accounts exist so a rate
can be switched on later without a migration.

### API

- `POST /bookings/:bookingId/checkout` (the booking's player): creates the Razorpay order for a
  hold, or returns the existing one.
- `POST /bookings/:bookingId/checkout/verify` (the booking's player): checks the checkout
  signature, reads the payment back from Razorpay and settles it.
- `POST /webhooks/razorpay/:account` (Razorpay): checks the signature, stores the event once,
  settles payments and refunds.
- `GET /bookings/:bookingId` (unchanged): the page polls it while a payment is being confirmed.

`checkout` answers `keyId`, `testMode`, `orderId`, `amountPaise`, `currency` (`"INR"`),
`reference`, `holdExpiresAt` and `prefill` (`name`, `email`, `contact`). `testMode` is true for an
`rzp_test_` key.
The amount always comes from `booking.price_paise`; the client never sends one. It answers 409
when the booking isn't a live hold and 503 when payments are off or Razorpay can't be reached.
The new request and response shapes go in `packages/contracts/src/payments.ts`.

`verify` takes `{ razorpayOrderId, razorpayPaymentId, razorpaySignature }` and returns the
booking. The server checks the signature against its own `razorpay_order_id` for the booking,
never the one the browser sends. A wrong signature is 400. A payment Razorpay hasn't captured
yet returns the booking still `HELD`, and the page keeps polling.

The webhook route reads the raw body (`NestFactory.create(…, { rawBody: true })`), has no
session or CORS, and accepts `payment.captured`, `payment.failed`, `refund.processed` and
`refund.failed`; other events are stored and ignored.

### The checkout page

One design on both platforms, from the player website and app designs. It shows the booking, the
amount, a countdown to the end of the hold, and the payment methods:

| Where                   | Methods offered                                                      |
| ----------------------- | -------------------------------------------------------------------- |
| Website on a phone      | UPI app buttons (intent), card                                       |
| Website on a desktop    | UPI QR, card                                                         |
| App (Android, iOS)      | UPI apps installed on the phone, card                                |
| Test mode, any platform | Also Razorpay's test UPI ID (`success@razorpay`, `failure@razorpay`) |

- **Web:** the page loads `https://checkout.razorpay.com/v1/razorpay.js` (never a copy), creates
  `new Razorpay({ key: keyId })`, and calls `razorpay.createPayment(…)` with the order id, amount
  and method inside the Pay button's click handler, as Razorpay requires. Card fields are passed
  to `createPayment` from the page; they are never sent to our API.
  `payment.success` posts the result to `verify`; `payment.error` shows the failed state.
- **App (TURF-412):** `react-native-customui` in a development build (not Expo Go).
  `getAppsWhichSupportUPI()` lists the installed UPI apps; a tap opens that app with the intent
  flow. iOS lists the UPI app schemes in `LSApplicationQueriesSchemes`.
- **States (TURF-411):** choose a method; "Approve ₹1,320 in your UPI app" with the countdown;
  "Payment didn't go through. You weren't charged." with Try again; "This slot was just taken"
  for a late payment, with "Your money is on its way back"; then Booked. Typing a UPI ID is
  removed from the website and app designs.
- 20 seconds before the hold ends, the page stops starting new payments and says why.
- Razorpay only accepts payments from websites registered on the account, so the website's
  domain is added in the Dashboard before going live.

### Flows

**1. Pay for a hold**

1. The player holds a slot (`POST /courts/:courtId/bookings`, unchanged).
2. On "Pay", the page calls `checkout`. The first call creates the Razorpay order (receipt
   `BK-00042`, notes `{ bookingId }`) and resets the hold to 5 minutes from now, once, so a hold
   lasts at most 10 minutes in all.
3. The checkout page shows the methods for this device and the countdown.
4. The player pays: approves in their UPI app, scans the QR, or enters a card (test mode: the
   test UPI ID `success@razorpay`).
5. Razorpay calls the webhook and, in parallel, the page posts the checkout result to `verify`.
   Both end in the same `settle(payment)`, and whichever arrives second finds the work done.
6. The page shows "Booked" when `verify` returns `CONFIRMED`; if `verify` fails, it polls the
   booking every 2 seconds for a minute.

**2. `settle(payment)`**, one transaction:

1. Lock the `payment_order` row; upsert the `payment` row by Razorpay payment id with its state,
   method, fee and tax.
2. If the payment isn't captured, stop. If it already has an outcome, the other door settled it:
   return the booking as it is.
3. Lock the booking row and decide the outcome:
   - booking `HELD` → `CONFIRMED` + `PAID`. The slot is still ours even if `hold_expires_at` has
     passed, because a `HELD` row still occupies it under the exclusion constraint.
   - booking `EXPIRED` or `CANCELLED` → outcome `LATE`, refund `LATE_PAYMENT` for the full amount.
   - booking already `PAID` by another payment → outcome `DUPLICATE`, refund `DUPLICATE`.
   - Until TURF-405 the money is recorded as owed back (`PAYMENTS_TO_RETURN`) and logged; 405
     creates the refunds for every `LATE` and `DUPLICATE` payment that has none.
4. Post the ledger entry with `source_key = 'payment:<razorpay id>'`. The unique key is the last
   safety net: if two settles ever got past the lock, the second rolls back.
5. Commit. The booking trigger writes `slot_changed` to the outbox, so open venue pages update.

**3. The hold runs out while the player is paying**

- `hold.sweep` (every minute) expires plain holds as today. A hold with a Razorpay order is
  left to `checkout.sweep` (every minute), which asks Razorpay for that order's payments and
  settles each: captured → the booking is confirmed; authorized → leave it for the next run, for
  up to 10 minutes past the hold, then expire it; none or failed → `EXPIRED`. If Razorpay can't
  answer, it also waits up to those 10 minutes. A payment captured after that is a late payment.
- The in-line expiry in `BookingsService.hold()` and the desk skips holds that have an order, so
  nothing expires a hold that may have been paid. Until the sweep lets it go, the player slot
  list shows it held, the desk lists it and blocks can't cover it; the next player sees "Just
  taken" for up to a minute.

**4. Refunds** (late, duplicate now; cancellation in Sprint 6; share in Sprint 7)

1. The deciding transaction inserts a `refund` row (`PENDING`).
2. After commit, a pg-boss job `refund.send` runs; a minute sweep also picks up `PENDING` rows
   older than a minute, so a crash between commit and job loses nothing.
3. The job first lists the payment's refunds at Razorpay and looks for `notes.refundId`; if none,
   it creates one with `{ amount, speed: "normal", receipt: <refund id>, notes: { refundId } }`
   and stores the Razorpay refund id (`SENT`).
4. `refund.processed` marks it `PROCESSED` and posts its ledger entry; for a cancellation it also
   sets the booking's payment label to Refunded. `refund.failed` and five failed attempts mark it
   `FAILED`, alert Sentry and point to the failed-payments runbook.

**5. Desk payments and cash (TURF-603, Sprint 6)**

When the desk marks a booking paid (at creation or at check-in), `DeskService` posts a
`DESK_PAYMENT` entry in the same transaction. Existing paid desk bookings are backfilled once.

**6. Split shares (TURF-501, Sprint 7)**: outline, detailed in that ticket

- `booking_share(id, booking_id, token, name, amount_paise, state, payment_id, refund_id)`.
  Shares are whole rupees; the organiser's share takes any remainder (₹1,000 / 3 = 334, 333, 333).
- A friend opens the share link, pays on the same checkout page through an order with purpose
  `SHARE`, and `settle` marks the share paid and creates a `SHARE_PAID` refund of that amount on
  the organiser's payment.
- Share links close when the booking is cancelled or starts. The over-refund rule caps the
  organiser's refunds at what they paid.

**7. Nightly reconciliation** (pg-boss `payments.reconcile`, 03:00 IST)

1. Fetch from Razorpay every payment captured in the last 48 hours, per account.
2. Each must exist with a ledger entry; a missing one is settled now and reported.
3. Refunds `SENT` for more than a day are fetched and updated.
4. Every online `PAID` booking has exactly one `PAYMENT` entry; `PAYMENTS_TO_RETURN` per payment
   equals its unprocessed refunds.
5. The result goes to a `reconciliation_run` row; any problem alerts Sentry.

### Failure modes

- **Browser closes after paying:** the webhook settles it; the booking shows Confirmed when the
  player comes back.
- **Player leaves the UPI app without approving:** the page waits until the hold's end, then
  shows "Payment didn't go through. You weren't charged." An approval after that is a late
  payment and is refunded.
- **Webhook late, missing or misconfigured:** `verify` settles it; the sweeper asks Razorpay
  before expiring; reconciliation catches the rest.
- **Same webhook twice, or out of order:** the event id is the primary key, `source_key` is
  unique and states only move forward.
- **Webhook and `verify` at the same moment:** the `payment_order` row lock serialises them; the
  second finds the payment settled.
- **Payment lands after the hold expired:** automatic full refund; the booking stays Expired and
  Not paid.
- **Two payments on one order (two tabs):** the second is refunded as a duplicate.
- **Razorpay down when creating an order:** 503 "Couldn't start the payment"; the hold stays and
  the player can retry.
- **`razorpay.js` fails to load:** the page says online payment is unavailable right now and
  keeps the hold; the player can retry or pay at the venue if the venue allows it.
- **Refund call fails or times out:** retries with backoff; the `notes.refundId` lookup prevents
  a double refund.
- **API asleep or restarting:** UptimeRobot keeps it awake, and Razorpay retries any non-2xx
  answer with backoff for 24 hours.
- **A forged webhook or checkout result:** HMAC-SHA256 compared in constant time; logged and
  answered 400.
- **Live keys deployed by mistake:** the API refuses to start without `PAYMENTS_LIVE=true`.
- **A bug posts an unbalanced or second entry:** the deferred trigger or the unique `source_key`
  rolls the whole transaction back.

### Security and privacy

- Card numbers and UPI details never reach Yoorker's servers: the page hands card fields to
  Razorpay's script, and UPI approval happens in the player's own UPI app. We store Razorpay ids,
  method, amounts and fees.
- Signatures: webhook = HMAC-SHA256 of the raw body with the webhook secret; checkout =
  HMAC-SHA256 of `order_id|payment_id` with the key secret, using our stored order id. Both
  compared in constant time.
- A player can check out and verify only their own hold; staff never call these routes.
- Logs carry the booking reference and Razorpay ids, never secrets; Sentry scrubbing stays on.

### Testing

- **Unit:** signature checks against known vectors; posting builders; the method list per
  platform; a fast-check property that any mix of payments, refunds, shares and discounts
  produces entries that sum to zero, and that money held (`RAZORPAY_BALANCE` +
  `COLLECTED_AT_VENUE`) always equals money owed back (`PAYMENTS_TO_RETURN`) plus the venue's
  Earnings net.
- **Integration** (real Postgres, a fake Razorpay client): webhook path; `verify` path; both at
  once (one ledger entry); the same webhook twice; refund event before our refund id is stored;
  late payment; duplicate payment; the sweeper confirming instead of expiring; the database
  rejecting an unbalanced entry, an edited ledger line and an over-refund.
- **Browser:** the checkout page in a headless browser against the sandbox API with a fake
  `razorpay.js`: success, failure, the countdown running out and a late payment.
- **Staging, test mode:** `success@razorpay` and `failure@razorpay`; resend a webhook from the
  Razorpay Dashboard and check nothing doubles. UPI app buttons and the QR can only be checked
  end to end in live mode, on the first live day.
- **Local dev:** webhooks can't reach localhost; the `verify` door covers normal work, and a
  script replays signed webhook fixtures.

## Alternatives considered

- **Razorpay Standard Checkout (the pop-up):** least work, but the player leaves Yoorker's design
  for Razorpay's and sees the account's registered name. MOX chose our own page on 19 Dec 2026.
- **Server-to-server payments:** full control of the flow, but card data would pass through our
  API, which needs PCI-DSS certification.
- **Typing a UPI ID (UPI Collect):** what the first designs showed; stopped for most businesses
  on 28 Feb 2026.
- **Webhook-only confirmation** (RFC-001): kept as the guarantee, but on free hosting the player
  could wait, and local development would need a tunnel. Razorpay's checkout guide makes server
  signature verification a required step anyway.
- **Trust the browser's success callback alone:** rejected; anyone can call it.
- **Manual capture** (capture only when the slot is still ours): avoids refunding late payments,
  but uncaptured payments take days to be released and need a capture job. Revisit when live.
- **Re-book a late payment's slot if it's still free:** needs a new booking row and a state-trigger
  change for a rare case; a refund is simpler and honest.
- **A payments table with amount columns instead of a ledger:** can't prove the books balance;
  refunds, shares, discounts and commission each become special cases.
- **The official `razorpay` Node SDK:** fine, but we use a handful of endpoints and want explicit
  timeouts, zod-checked responses and a small interface to fake.
- **Razorpay Route:** needs more than ₹40 lakh turnover with GST returns; not available to a
  personal project.

## Rollout

1. Done 19 Dec 2026: MOX's Razorpay account is in test mode and the test key id and secret are in
   the local `.env`. Before TURF-403: check that automatic capture is on, add a test-mode webhook
   to `https://staging-api.yoorker.com/webhooks/razorpay/platform` with the four events above,
   and set the three `RAZORPAY_*` variables on Render.
2. Staging only. With no variables set (local, CI), checkout reports payments off.
3. The first client is the website's checkout page (`/checkout`, already designed with sample
   data), reached from Book on the venue page (`/[slug]`), with Google sign-in, which the API
   already supports (ADR-0007). The rest of the new website moves onto the API in Sprint 7
   (TURF-708), and the app's pay screen in Sprint 8 (TURF-412).
4. Runbooks from TURF-407 (Sprint 10): `failed-payments.md`, `webhook-backlog.md`,
   `database-down.md`.
5. Going live later (enterprise plan): each turf completes Razorpay KYC for its own business and
   connects its account; `payment_account` stores its keys encrypted; the website's domain is
   registered on each account; `PAYMENTS_LIVE=true`; settlements start posting to
   `SETTLED_TO_BANK`. Vercel Hobby is fine while there is no commercial use; the host is reviewed
   before live money.

## Open questions

1. **Fees on split shares:** each friend's payment carries its own gateway fee. Who absorbs it:
   the turf, the friend (a small fee on top) or the organiser (refund = share − fee)? Decide in
   Sprint 7; the ledger records it either way.
2. **Cancellation policy defaults** (for example 100% a day ahead, 50% six hours ahead, none
   after): decide with TURF-503 in Sprint 6.
3. **Partial refunds and the label:** a 50% refund still shows Refunded, with the amount in the
   booking details. Is that clear enough for owners?
4. **Storing turf keys when live:** app-level AES-256-GCM with a key in the environment, or
   Supabase Vault. Decide before the first live turf.
5. **Test payments from staging:** if Razorpay refuses test payments from an unregistered
   domain, add `staging.yoorker.com` to the account's websites. Check on the first staging run.
