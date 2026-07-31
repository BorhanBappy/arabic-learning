# Patient Advance Payment — User Test Guide (UAT)

**Feature:** Repeatable patient advance/deposit (Money Receipt, NOT an Invoice) across PAMS / OTM / DCARE, with GL posting and automatic knock-off against the final bill.
**Purpose:** Real-scenario manual test script for the feature added 2026-07-29.
**Audience:** Testers/QA doing acceptance testing before this branch merges.

> Tick each ☐ as you go. Report failures with the route, step number, and a screenshot.
> **Restart the app first** — this feature needs the rebuilt DLLs loaded (new DI registration, new tables).

---

## 0. Before You Start

| # | Action | Expected |
|---|--------|----------|
| 0.1 | Confirm the migration applied: `dotnet ef database update -p HMS.Repository -s HMS.Web`. | `acare_patient_advance_payments` + `acare_patient_advance_payment_invoices` tables exist in `HMSDb3`. |
| 0.2 | Run the ACC accounting seed (wherever your ACC seed button/page lives) if not already seeded. | GL accounts exist, including GlCode `2050503001` ("Advance from Customers") and `3060602008` ("Patient Servicing Revenue"). |
| 0.3 | Run PAMS seed (`/PAMS/SeedPams` → Seed Everything) so you have an admitted patient to test with. | At least one `Admitted`-status admission exists. |
| 0.4 | Restart HMS.Web (rebuild + relaunch). | App starts with no unhandled exception in the console/log. |

**Setup pass?** ☐ Pass ☐ Fail — Notes: ___________________________

---

## 1. PAMS — Repeatable advance + discharge knock-off (core scenario)

`/PAMS/ActiveAdmission/Index?admissionId=...` — pick an admitted patient from the list.

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 1.1 | Open the admission's detail page. | **Advance Payments** card renders below Invoice Summary; Outstanding shows ৳0.00. | ☐ |
| 1.2 | Click **Add Advance**, enter ৳2000, mode=Cash → Save. | Success toast; row appears in the table with a `ReceiptNo` (e.g. `26100001`); Outstanding = ৳2000.00. | ☐ |
| 1.3 | Add a **second** advance: ৳1500, mode=Card. | Repeatable — no limit hit. Outstanding now ৳3500.00 (both summed). | ☐ |
| 1.4 | Add a lab test / bed charge on this admission so Subtotal > deposit+advances (use the existing order/lab flow on this page). | Invoice Summary subtotal increases. | ☐ |
| 1.5 | Go to **Current Inpatients** → **Discharge** this admission (or wherever `RecordAdmissionPaymentAsync` is triggered). | Discharge settle collects `subtotal − deposit − 3500` (i.e. the two advances net off automatically) — final "collect at counter" amount is reduced by ৳3500. | ☐ |
| 1.6 | Re-open Active Admission → Advance Payments card. | Both advance rows now show `Status = FullyApplied` (or `PartiallyApplied` if the bill was smaller than ৳3500); Outstanding = ৳0.00 (or the leftover). | ☐ |
| 1.7 | Try Discharge again on an admission whose due is still > 0. | Still blocked — the pre-existing due-gate is unaffected by this feature. | ☐ |

**PAMS pass?** ☐ Pass ☐ Fail

---

## 2. PAMS — Advance bigger than the bill (overpayment edge case)

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 2.1 | On a fresh admission with a small bill (e.g. subtotal ৳500), add one advance of ৳2000. | Advance saves fine — no cap on the receipt itself. | ☐ |
| 2.2 | Run the discharge settle. | Only ৳500 is knocked off (capped at the actual due); the advance row's Status = `PartiallyApplied`; Outstanding still shows ৳1500 (leftover, usable on a future episode or refundable). | ☐ |

**Overpayment pass?** ☐ Pass ☐ Fail

---

## 3. OTM — Advance on an admission-linked OT case

Use a case whose `PatientAdmissionId` is already set (e.g. an emergency "OR" disposition that got admitted, or any OT request tied to a current admission).

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 3.1 | `/OTM/CaseBooking` → open **Details** for that case. | Advance Payments card renders. | ☐ |
| 3.2 | Add advance ৳1000. | Saves fine. | ☐ |
| 3.3 | Go to that patient's PAMS **Active Admission** page. | The SAME ৳1000 advance shows up there too (it was filed under `PatientAdmissionId`, not `OTRequestId`) — confirms the "admission wins" targeting rule. | ☐ |
| 3.4 | Discharge that admission. | The OT-side advance nets off the discharge bill exactly like a PAMS-native advance. | ☐ |

**OTM (admission-linked) pass?** ☐ Pass ☐ Fail

---

## 4. OTM — Advance on a pure day-case (no admission, no ER)

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 4.1 | Open Case Booking Details for a day-case request (`PatientAdmissionId` and `EmergencyArrivalId` both null). | Card renders. | ☐ |
| 4.2 | Add advance ৳800. | Saves; Outstanding shows ৳800 on this page. | ☐ |
| 4.3 | ⚠️ **Known gap** — post a procedure charge for this case (so a stand-alone day-case Invoice gets created via `OtmBillingService`), then try to settle that invoice. | Auto knock-off is **not yet wired** for this specific path — due will NOT reflect the ৳800 automatically. Confirm this is indeed still the case (expected for now) — do not treat as a new bug. | ☐ |

**Day-case pass?** ☐ Pass ☐ Fail (expected: outstanding tracked, auto-apply not yet wired — see report)

---

## 5. DCARE — Advance + two settle surfaces

`/DCARE/DcareBilling` — pick/create a registration.

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 5.1 | Open a registration's billing page. | Advance Payment card renders (only if the registration has a linked `PatientId`). | ☐ |
| 5.2 | Add a service line so the session has a bill, then add an advance for less than the total. | Advance saves; **immediately** reduces the invoice's Due (DcareBillingService auto-applies on save) — check the Due figure updates without a separate "Receive" step. | ☐ |
| 5.3 | Add a second advance later, then settle the remaining due via the **normal DCARE "Receive"** button. | Total due clears correctly (advance + manual receive together = total). | ☐ |
| 5.4 | Idempotency check: on a different registration, add an advance, then settle via `/ACARE/Invoice/Add?dcareRegistrationId=...` (the generic cashier settle page) INSTEAD of the DCARE Receive button. | The advance is applied exactly once (not double-counted) — confirm by checking `PatientAdvancePaymentInvoice` rows for that advance sum to ≤ the advance amount. | ☐ |

**DCARE pass?** ☐ Pass ☐ Fail

---

## 6. Validation / negative cases

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6.1 | Try submitting the Add Advance form with amount = 0 or blank. | Fail toast ("Enter an advance amount greater than zero"); nothing saved. | ☐ |
| 6.2 | Temporarily rename/disable a GL account (e.g. GlCode 2050503001) and try adding an advance. | Fail toast with the GL-not-found message; no half-written row (transaction rolls back — verify no orphan `PatientAdvancePayment` row without a `JournalEntryId`). Restore the GL account after this test. | ☐ |

**Validation pass?** ☐ Pass ☐ Fail

---

## 7. Accounting correctness (GL trail)

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 7.1 | Open the Journal Entry list (ACC module) and filter/search for a recent advance's `ReceiptNo` in the Reference field. | One JE: Debit = Cash/Card/Bank/Mobile GL, Credit = "Advance from Customers", amounts equal, `FormCode = ADV`. | ☐ |
| 7.2 | Find the knock-off JE (Reference contains "ADV knock-off"). | Debit = "Advance from Customers", Credit = "Patient Servicing Revenue", amount = the applied total. | ☐ |
| 7.3 | Open the Patient Ledger Report (FIN module) for a patient who has an advance. | Both the deposit and knock-off entries appear (confirms `JournalEntryItem.PatientId` is stamped correctly). | ☐ |
| 7.4 | Sum all "Advance from Customers" JE lines for a fully-settled test patient. | Nets to ~0 (every Credit deposit eventually has a matching Debit knock-off) once all their episodes are discharged/settled. | ☐ |

**Accounting pass?** ☐ Pass ☐ Fail

---

## Summary

| Section | Result |
|---|---|
| 0. Setup | ☐ |
| 1. PAMS core | ☐ |
| 2. Overpayment | ☐ |
| 3. OTM admission-linked | ☐ |
| 4. OTM day-case (gap expected) | ☐ |
| 5. DCARE | ☐ |
| 6. Validation | ☐ |
| 7. Accounting | ☐ |

**Overall:** ☐ Ready to merge ☐ Needs fixes — Notes: ___________________________
