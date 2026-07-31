# Journey 1 — Emergency Accident → OT → ICU → Ward → Discharge

**End-to-end rehearsal with real URLs.** Written 2026-07-30.
Tests the EMERG → OTM → PAMS single-episode bill.

> **§D is the priority check.** A double-charge defect on this exact path was fixed 2026-07-30;
> §D is now the regression test that proves it stays fixed. Run the journey straight through —
> paying at the ER counter before admission is no longer a trap.

---

## 0. Setup

| # | URL | Action | Record |
|---|---|---|---|
| 0.1 | `/EMERG/SeedEmergency` | Seed ER demo data | — |
| 0.2 | `/PAMS/SeedPams` | Seed Everything | — |
| 0.3 | `/SVC/MedicalService` | Find fees for: registration, CBC, X-Ray, CT, blood test, ICU bed/day, ward bed/day, the surgery procedure | `R, C, X, CT, B, I, G, P` |
| 0.4 | `/SVC/MedicineCorner` | Two priced drug brands | `M1, M2` |
| 0.5 | `/EMERG/EmergencyStore` | Confirm ER consumables (IV set, injection) have stock + price | `S1, S2` |

---

## Phase 1 — Arrival and triage

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | `/EMERG/PatientArrival` | Register the accident arrival. **Record `arrivalId`** | Arrival created, MR# issued | ☐ |
| 1.2 | `/EMERG/PatientArrival/Slip` | Print the arrival slip | Slip with MR# + QR | ☐ |
| 1.3 | `/EMERG/TriageAssessment` | Triage — ESI 2 (trauma) | Triage saved | ☐ |
| 1.4 | `/EMERG/InitialTreatment` | Nurse first contact: vitals, **IV line + injection from the store cart**, assign an ER bed | Store items consume stock and add charges | ☐ |
| 1.5 | `/EMERG/EmergencyCensus` | Check the bay map | Patient shows in the ER bed | ☐ |

## Phase 2 — Doctor orders

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | `/EMERG/DoctorConsultation` | Note + order **CBC, blood test** (lab) and **X-Ray, CT** (imaging), one Save | Lab orders route to LIS; imaging to RIS | ☐ |
| 2.2 | `/LIS/LabOrder/OrderList` | Find the CBC | Order present, status Pending | ☐ |
| 2.3 | `/RIS/OrderSchedule` | Find the CT | Imaging order present | ☐ |
| 2.4 | `/EMERG/EmergencyInvoice?arrivalId=…` | Open the ER draft invoice | Lines for registration, store items, CBC, blood test, X-Ray, CT | ☐ |

## Phase 3 — ER deposit ৳1,000

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 3.1 | `/EMERG/EmergencyInvoice?arrivalId=…` | **Finalize** the ER invoice | Invoice moves to ACARE for payment | ☐ |
| 3.2 | `/ACARE/Invoice?arrivalId=…` | Collect ৳1,000 | Invoice `Paid`, `PaidAmount = 1000`. **Note this figure — §D checks it survives** | ☐ |

## Phase 4 — Reports → surgery decision

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.1 | `/LIS/LabOrder/DynamicResultEntry?orderId=…` → `/LIS/LabOrder/Certify` | Enter + certify CBC | Result certified | ☐ |
| 4.2 | `/RIS/Reporting` | Report the CT as **internal bleeding** | Report saved | ☐ |
| 4.3 | `/EMERG/DoctorConsultation` | Doctor reviews results, decides emergency surgery | Note saved | ☐ |
| 4.4 | `/EMERG/EdDisposition` | Disposition = **Admit to IPD** | Routed to admission | ☐ |

## Phase 5 — Admission + ICU bed

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.1 | `/EMERG/EmergencyAdmit` or `/PAMS/EmergencyAdmissions` | **Accept** the admission | Admission created. **Record `admissionId`** | ☐ |
| 5.2 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the bill | **`Emergency`** charge lines mirrored from the ER invoice — the ER charges now sit on the admission bill | ☐ |
| 5.3 | `/PAMS/BedAssignment?admissionId=…` | Reserve ICU, assign bed **ICU-12** | Bed assigned at rate `I` | ☐ |
| 5.4 | `/ACARE/Invoice?arrivalId=…` | Try to settle the ER invoice again | **Blocked** — mid-episode ER settle is refused once the arrival is linked to an admission | ☐ |

## Phase 6 — Consent

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.1 | `/OTM/OTRequest/Add` | Raise the OT request, link the admission. **Record `otRequestId`** | Request saved | ☐ |
| 6.2 | `/OTM/OTRequest/ConsentPrint/<otRequestId>` | Print the consent form | Printable consent renders | ☐ |

> **Limitation, not a bug:** `ConsentPrint` produces a form to sign **on paper**. There is no
> stored consent record (who signed, when, which consent type) and **nothing gates the surgery on
> it**. Journey 1's "OT Consent + Blood Consent signed" step is therefore only half-covered.

## Phase 7 — OT advance top-up ৳3,300

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 7.1 | `/PAMS/PatientCostEstimation` | Save an OT estimate against the admission — surgeon + anaesthesia + OT + medicines ≈ **৳4,300** | Estimate saved; its lines land on the admission bill | ☐ |
| 7.2 | `/PAMS/AdvancePayment?admissionId=…` | Read the tiles | Shortfall = the gap between bill and money collected | ☐ |
| 7.3 | same | **Fill this amount** → capture | Receipt printed; Shortfall ৳0.00 | ☐ |
| 7.4 | `/OTM/CaseBooking/Details/<otRequestId>` | (Alternative path) capture an OT-scoped advance here instead | Advance recorded against `OTRequestId` | ☐ |

> Two advance entry points exist (PAMS-scoped and OT-scoped). Both write the same ledger. Use
> **one** per test run — mixing them makes the knock-off arithmetic hard to read.

## Phase 8 — Surgery

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.1 | `/OTM/OtAcceptance` | Accept — room, slot, surgeon | Accepted; double-booking blocked | ☐ |
| 8.2 | `/OTM/CaseBooking/Details/<otRequestId>` | Confirm kit / blood / implant | Confirmed | ☐ |
| 8.3 | `/OTM/PreOpChecklist?otRequestId=…` | Complete pre-op | Checked | ☐ |
| 8.4 | `/OTM/WhoChecklist?otRequestId=…` | Sign In → Time Out → **Start Surgery** | `InProgress`; blocked if earlier phases incomplete | ☐ |
| 8.5 | `/OTM/AnesthesiaRecord?otRequestId=…` | Record anaesthesia | Saved | ☐ |
| 8.6 | `/OTM/WhoChecklist?otRequestId=…` | Sign Out → **Complete Surgery** | `Completed`; toast reports charge posting | ☐ |
| 8.7 | `/PAMS/AdmissionInvoice?admissionId=…` | Check the bill | New `Procedure` line at `P` — same bill, no separate OT invoice | ☐ |
| 8.8 | `/OTM/Pacu?otRequestId=…` | Recovery + PACU charge | Lands on the admission bill | ☐ |

## Phase 9 — ICU stay → ward → discharge

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 9.1 | `/PAMS/DoctorRound?admissionId=…` | 2–3 rounds; prescribe `M1`, `M2` | Rounds + medicines saved | ☐ |
| 9.2 | `/PAMS/MedicineAdministration` | Record doses (mix given + skipped) | Only **given** doses bill | ☐ |
| 9.3 | `/PAMS/AdmissionVitals?admissionId=…` | ICU monitoring vitals | Saved | ☐ |
| 9.4 | `/PAMS/AdmissionInvoice?admissionId=…` | Add **Oxygen** and **Nursing care** as catalog/manual lines | Added as `Service` lines | ☐ |
| 9.5 | `/PAMS/CurrentInpatients` | **Transfer** ICU → general ward | Second bed stretch opens | ☐ |
| 9.6 | `/PAMS/AdmissionInvoice?admissionId=…` | Check bed lines | ICU days at `I`, ward days at `G` — two lines | ☐ |
| 9.7 | `/PAMS/CurrentInpatients` | Mark Fit For Discharge | Timestamp recorded | ☐ |
| 9.8 | `/PAMS/AdmissionInvoice?admissionId=…` | **Finalize** | Composition frozen | ☐ |
| 9.9 | `/ACARE/Invoice` (admission settle) | Settle | Advances knock off oldest-first | ☐ |
| 9.10 | `/PAMS/CurrentInpatients` | **Discharge** | Allowed; bed released to WBM | ☐ |
| 9.11 | `/PAMS/CurrentInpatients/DischargeSummary?admissionId=…` | Print | Renders | ☐ |

---

## Final bill check

| ChargeType | Expected | ৳ |
|---|---|---|
| `Emergency` | registration + ER store + CBC + blood + X-Ray + CT, mirrored from the arrival | ____ |
| `Bed` | ICU stretch at `I` + ward stretch at `G` | ____ |
| `Procedure` | surgery `P` + PACU | ____ |
| `Drug` | given doses only | ____ |
| `Service` | doctor rounds, oxygen, nursing | ____ |
| **Subtotal** | | **____** |
| less advances | | ____ |
| **Collected** | | **____** |

**Must be true:** one bill only · no separate open OT invoice · skipped doses free ·
ICU and ward days at their own rates.

---

## §D — Regression test: ER money collected before admission must not be charged twice

**Was a real defect. Fixed 2026-07-30.** This section is now the guard that keeps it fixed.

### What was wrong

`RecordAdmissionPaymentAsync` summed the charge lines, subtracted advances, then **overwrote** the
invoice's paid amount:

```
net = subtotal − advanceApplied
invoice.PaidAmount = net        // ← overwrite, not add
```

`invoice.PaidAmount` can already hold money collected at the ER counter, because
`LinkEmergencyInvoiceToAdmissionAsync` reuses **the same Invoice row** (it sets
`PatientAdmissionId` on the arrival's invoice rather than opening a new one) and mirrors those ER
`BillingItem`s into `Emergency` charge lines that the discharge subtotal counts again. An
**advance receipt** was knocked off correctly; a **payment already taken on the invoice** was not.

The existing ER pay-block did not help: it refuses an ER settle only once the arrival is *already*
linked to an admission. At deposit time it is not linked — which is exactly the normal trauma
sequence.

### What it does now

```
alreadyPaid    = invoice.PaidAmount            // credited, not ignored
payable        = subtotal − alreadyPaid
advanceApplied = knock off advances against payable   // not against gross
net            = payable − advanceApplied      // what the counter collects now
invoice.TotalAmount = subtotal − advanceApplied
invoice.PaidAmount  = alreadyPaid + net        // cumulative
```

A ৳0 collection no longer writes a cash/card transaction row.

### Run it

| # | Action | Expected | ☐ |
|---|---|---|---|
| D.1 | Register an ER arrival; add exactly **৳1,000** of charges | ER invoice ৳1,000 | ☐ |
| D.2 | Finalize → `/ACARE/Invoice?arrivalId=…` → collect ৳1,000 | `PaidAmount = 1000`, Status `Paid` | ☐ |
| D.3 | Admit the arrival | Same invoice gains `PatientAdmissionId`; ৳1,000 mirrored as `Emergency` charge lines | ☐ |
| D.4 | Add **no** other charges. Discharge-settle | **Counter asks for ৳0.00** — not ৳1,000 again | ☐ |
| D.5 | Inspect the invoice | `GrossAmount = 1000`, `PaidAmount = 1000` (the original collection, still there), `DueAmount = 0` | ☐ |
| D.6 | Check cash/card transactions for this invoice | Only the **one** ER collection. No ৳0 row added at settle | ☐ |
| D.7 | Repeat D.1–D.3, then add ৳500 of ward charges before settling | Counter asks for exactly **৳500** | ☐ |
| D.8 | Repeat D.7 but capture a ৳200 advance at `/PAMS/AdvancePayment` first | Counter asks for **৳300**; the advance is not over-consumed — only ৳200 of it is applied | ☐ |
| D.9 | Control case: arrival admitted with **nothing** paid at ER | Behaves exactly as before the fix — full subtotal collected at discharge | ☐ |

> **D.8 is the subtler half.** Advances are now applied against what is still owed, not against the
> gross. Before, a receipt could be burned covering money the patient had already handed over.

---

## Known gaps this journey exposes (not defects of the current slice)

- **No stored consent record / consent gate** — `ConsentPrint` is paper-only (Phase 6).
- **No pending-test gate at discharge** — 9.10 succeeds with unresulted labs.
- **No No-Due certificate.**
- **Nursing and oxygen are manual lines** — no automatic daily nursing charge.
- **No ER-stage advance receipt** — `PatientAdvancePayment` has no `EmergencyArrivalId` scope, so a
  pre-admission deposit can only be an invoice payment. That path is now settled correctly (§D),
  but the deposit is recorded as a payment rather than an advance receipt, so it does not appear
  in the advance ledger or on the AdvancePayment page's Covered tile until discharge.
