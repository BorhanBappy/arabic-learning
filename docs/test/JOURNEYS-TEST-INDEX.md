# 5 Journeys — Case-wise Test Index

Written 2026-07-30. One file per journey, each with real verified URLs.

| # | Journey | Script | Can it complete today? |
|---|---|---|---|
| 1 | Emergency accident → OT → ICU → Ward → Discharge | [JOURNEY-1-TRAUMA-E2E-TEST.md](JOURNEY-1-TRAUMA-E2E-TEST.md) | **Yes** — the ER double-charge was fixed 2026-07-30; §D is now its regression test |
| 2 | OPD → Admission → CABG → ICU → Insurance settlement | [JOURNEY-2-CARDIAC-INSURANCE-E2E-TEST.md](JOURNEY-2-CARDIAC-INSURANCE-E2E-TEST.md) | **No** — clinical half works, insurance half does not exist (§B) |
| 3 | Pregnancy → Delivery → NICU baby → Mother discharge | [JOURNEY-3-MATERNITY-NICU-E2E-TEST.md](JOURNEY-3-MATERNITY-NICU-E2E-TEST.md) | **No** — mother's path works, the baby has no path (§N) |
| 4 | Cancer → Chemo → ICU complication → Multiple billing | [JOURNEY-4-ONCOLOGY-E2E-TEST.md](JOURNEY-4-ONCOLOGY-E2E-TEST.md) | **Clinically yes**, but chemo keeps its own bill (§C) |
| 5 | Kidney failure → Dialysis → ICU → Surgery → Discharge | [JOURNEY-5-KIDNEY-E2E-TEST.md](JOURNEY-5-KIDNEY-E2E-TEST.md) | **Yes** — fully covered after the 2026-07-30 work |

Feature-level script for the three billing fixes tested in isolation:
[SLICE-A-BILLING-USER-TEST.md](SLICE-A-BILLING-USER-TEST.md)

---

## Suggested test order

1. **Journey 5** — everything in it was just built and verified; it is the clean baseline.
2. **Journey 1** — largest surface (EMERG + OTM + PAMS). Read §D before starting.
3. **Journey 4** — mostly confirms §C, the DCARE split.
4. **Journey 2 / 3** — run the testable phases to confirm the clinical side, then stop at the
   documented walls. Their value is proving the gap is real, not passing.

---

## What each journey needs before it can pass

| Journey | Blocker | Size |
|---|---|---|
| 1 | ~~Credit `invoice.PaidAmount` at discharge settle~~ — **done 2026-07-30** | — |
| 4 | `SyncDayCareChargesAsync` mirror, marker `[ADM-DCARE]` | Small — same shape as the dialysis mirror, no migration |
| 2 | Hospital-side claim desk + approve/reject + payer split on `Invoice` | Large — UI + 2 nullable Invoice columns (migration) |
| 3 | `Patient.MotherPatientId` + real Birth Notification + admit-newborn action | Medium — 1 nullable self-FK (migration) + new page |

---

## Gaps every journey hits (fix once, all five improve)

- **No pending-test gate at discharge** — PAMS discharge checks only that the invoice is Paid.
  EMERG has this gate; PAMS does not.
- **`FitForDischargeAt` recorded but not enforced.**
- **No No-Due certificate** to print after settle.
- **Consent is paper-only** — `/OTM/OTRequest/ConsentPrint` renders a form, but no consent record
  is stored and nothing is gated on it.
