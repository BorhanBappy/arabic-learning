# Journey 5 — Kidney Failure → Dialysis → ICU → Surgery → Discharge

**End-to-end rehearsal with real URLs.**
Purpose: prove one admitted patient's whole episode — bed, dialysis, medicine, OT — collects on
**one** bill, and that advances knock off against it.
Written 2026-07-30, after the drug-charge and dialysis-mirror work.

> Every URL below is a real route in this build (area + controller). Query strings shown are the
> ones the controller actually accepts.
> **Restart the app before starting.** No migration is needed for this test.

---

## 0. Cast and prerequisites

| Role | Where they work |
|---|---|
| Reception | `/ACARE/Registration` |
| Nephrologist | `/PCARE/Consultation/DoctorConsultation`, `/PAMS/DoctorRound` |
| Admission officer | `/PAMS/PatientAdmissionRequest` |
| Bed manager / nurse | `/PAMS/BedAssignment`, `/WBM/BedAllocation` |
| Dialysis nurse | `/DLY/DialysisSchedule`, `/DLY/DialysisSessionRecord` |
| Ward nurse | `/PAMS/MedicineAdministration`, `/PAMS/AdmissionVitals` |
| Urologist | `/PAMS/Consultations` |
| OT team | `/OTM/OTRequest`, `/OTM/OtAcceptance`, `/OTM/WhoChecklist` |
| Billing / Cashier | `/PAMS/AdvancePayment`, `/PAMS/AdmissionInvoice`, `/PAMS/CurrentInpatients` |

### Setup

| # | URL | Action | Expected |
|---|---|---|---|
| 0.1 | `/PAMS/SeedPams` | **Seed Everything** | Wards, beds, admissions, services exist |
| 0.2 | `/DLY/DialysisSettings` | Run the DLY master seed if the page offers it | MedicalService `DLY-HD-SESSION` exists **with a fee**. Record it → **`D`** |
| 0.3 | `/SVC/MedicalService` | Find the general ward bed service and the ICU bed service | Record daily rates → **`G`** and **`I`** |
| 0.4 | `/SVC/MedicalService` | Find a "Surgery / Procedure" service for a stone surgery (e.g. URS/PCNL) | Record fee → **`P`** |
| 0.5 | `/SVC/MedicineCorner` | Pick **two** drug brands that have a linked Medical Service with a fee | Record fees → **`M1`**, **`M2`** |

> If `D`, `G`, `I`, `P`, `M1`, `M2` are not all priced, stop and price them first — an unpriced
> item is a different test (see `SLICE-A-BILLING-USER-TEST.md` §3).

**Setup pass?** ☐

---

## Phase 1 — Arrival and emergency admission

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | `/ACARE/Registration` | Register the patient (or reuse a seeded one). Record **MR#** | Patient created | ☐ |
| 1.2 | `/PCARE/Consultation/DoctorConsultation` | Nephrologist consultation for this patient | Consultation saved | ☐ |
| 1.3 | `/LIS/LabOrder/Add` | Order a **Serum Creatinine** / RFT | Lab order created | ☐ |
| 1.4 | `/LIS/LabOrder/Collection` → `/LIS/LabOrder/Accepted` → `/LIS/LabOrder/DynamicResultEntry?orderId=…` | Collect sample, enter a **high creatinine** result | Result saved | ☐ |
| 1.4b | `/LIS/LabOrder/Review` → `/LIS/LabOrder/Certify` | Review and certify the result | Result certified | ☐ |
| 1.5 | `/LIS/LabResult/Index` | Confirm the result is visible | Result listed for this patient | ☐ |
| 1.6 | `/PAMS/PatientAdmissionRequest/Add?patientId=…` | Raise an **emergency** admission request | Request saved | ☐ |
| 1.7 | `/PAMS/EmergencyAdmissions` | **Accept** the request | Admission created, status `Admitted`. **Record the `admissionId` from the URL** — every step below needs it | ☐ |
| 1.8 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the bill | An admission Invoice already exists (created at Accept), Subtotal ৳0.00 | ☐ |

**Record: `admissionId` = ________________________**

---

## Phase 2 — General bed → deterioration → ICU

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | `/PAMS/BedAssignment?admissionId=…` | Reserve a **general ward**, then assign a bed (auto-match suggestions appear) | Bed assigned; `RoomUnit` status flips to Occupied | ☐ |
| 2.2 | `/WBM/BedMap` | Look at the ward map | The bed shows the patient | ☐ |
| 2.3 | `/PAMS/AdmissionVitals?admissionId=…` | Record vitals showing deterioration | Vitals row added | ☐ |
| 2.4 | `/PAMS/CurrentInpatients` | Use **Transfer** to move the patient to an **ICU** bed | New bed allocation segment opens; old one gets `VacatedAt` | ☐ |
| 2.5 | `/PAMS/AdmissionInvoice?admissionId=…` | Reopen the bill | **Two** `Bed` lines — ward at `G`, ICU at `I`, each with its own day count. Not one merged line | ☐ |

> This is the multi-stretch bed billing. A ward day must not be charged at the ICU rate.

**Phase 2 pass?** ☐

---

## Phase 3 — First advance ৳1,000

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 3.1 | `/PAMS/AdvancePayment?admissionId=…` | Read the four tiles | Charges on Bill = current Subtotal; Covered ৳0; Shortfall = Subtotal | ☐ |
| 3.2 | same | Capture **৳1,000**, mode Cash | Receipt opens in a new tab with a `ReceiptNo` | ☐ |
| 3.3 | same | Re-read the tiles | Covered ৳1,000.00; Shortfall reduced by exactly ৳1,000 | ☐ |
| 3.4 | `/ACC/…` (your GL/voucher browser) | Check the journal | Debit Cash / Credit **Advance from Customers** ৳1,000 | ☐ |

**Phase 3 pass?** ☐

---

## Phase 4 — Dialysis on the ward *(the new behaviour)*

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.1 | `/DLY/DialysisPatients/Add` | Create a dialysis profile for **this admitted patient** | Profile saved | ☐ |
| 4.2 | `/DLY/DialysisPrescription/New?profileId=…` | Add an **HD** prescription | Prescription saved | ☐ |
| 4.3 | `/DLY/DialysisMachines` | Confirm at least one machine is available | Machine listed | ☐ |
| 4.4 | `/DLY/DialysisSchedule?date=<today>` | **Book** a session today, pick shift + chair | Session `Scheduled` | ☐ |
| 4.5 | `/DLY/DialysisSessionRecord` → **Details** | **Check In** (pre-weight, access note, nurse name) | Status `CheckedIn` | ☐ |
| 4.6 | same | **Start** — assign machine + chair | Status `InProgress` | ☐ |
| 4.7 | same | **Complete** (post-weight, UF removed) | Status `Completed`; toast says an invoice was raised — *unchanged DLY behaviour* | ☐ |
| 4.8 | `/DLY/DialysisBilling` | Find the session row | It has its own invoice, status **Draft**. **Do not pay it** | ☐ |
| 4.9 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the admission bill | New line **ChargeType `Dialysis`**, amount `D`, dated the session date | ☐ |
| 4.10 | `/DLY/DialysisBilling` | Look again | That invoice is now **Cancelled**, remark names the admission. Row still visible, not deleted | ☐ |
| 4.11 | `/PAMS/AdmissionInvoice?admissionId=…` | Reload 3× | Subtotal stable — exactly one `Dialysis` line | ☐ |

> **The point of this phase:** before the change, `D` sat on a second invoice that discharge never
> checked and advances never covered. Now it is inside the one bill.

**Phase 4 pass?** ☐

---

## Phase 5 — Ward medicine *(the other new behaviour)*

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.1 | `/PAMS/DoctorRound?admissionId=…` | Record a round, and prescribe brands **M1** and **M2** using the brand picker | Round + medicines saved | ☐ |
| 5.2 | `/PAMS/MedicineAdministration` | Find the patient. Record **3 doses given** (M1 ×2, M2 ×1) and **1 skipped** (M2, reason "Patient refused") | 3 "Dose recorded", 1 "Dose skip noted" | ☐ |
| 5.3 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the bill | **Exactly 3** `Drug` lines — `2×M1 + 1×M2`. The skipped dose is **absent** | ☐ |
| 5.4 | `/PAMS/MedicineAdministration` | Confirm the MAR chart | The skipped dose **is** in the chart with its reason — clinically recorded, not billed | ☐ |
| 5.5 | `/PAMS/AdmissionInvoice?admissionId=…` | Try to delete a `Drug` line | Refused — "computed from the stay itself" | ☐ |

**Phase 5 pass?** ☐

---

## Phase 6 — Stone found → urology consult → OT estimate → top-up advance

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.1 | `/PAMS/AdmissionLabOrder/Add?admissionId=…` | Order an imaging study (USG KUB / CT) | Charge line `Lab` added, order routed | ☐ |
| 6.2 | `/PAMS/Consultations?admissionId=…` | **New Request** — specialty Urology, urgency Urgent | Consultation request created | ☐ |
| 6.3 | same | **Complete** it with findings "Kidney stone — surgery required" | Request closed with findings | ☐ |
| 6.4 | `/PAMS/PatientCostEstimation` | Build and **Save** an OT estimate against this admission (target ≈ **৳5,000**) | Success toast quoting the grand total | ☐ |
| 6.5 | `/PAMS/AdmissionInvoice?admissionId=…` | Look at the bill | Estimate lines are **already on the bill** (Bed / Service / Lab / Other) — an estimate is not a separate document | ☐ |
| 6.6 | `/PAMS/AdvancePayment?admissionId=…` | Read the tiles | **Latest Estimate** = the estimate total. **Charges on Bill** rose by that same amount — **once**, not twice | ☐ |
| 6.7 | same | Note the **Shortfall**, click **Fill this amount** | Amount box pre-filled with exactly the shortfall | ☐ |
| 6.8 | same | Capture it (the journey calls this the ৳4,000 top-up) | Receipt printed; **Shortfall ৳0.00**, tile turns green | ☐ |

> **6.6 is the double-count guard.** If Shortfall jumps by 2× the estimate, that is a failure —
> report it.

**Phase 6 pass?** ☐

---

## Phase 7 — Surgery

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 7.1 | `/OTM/OTRequest/Add` | Raise an OT request for this patient. **Link it to the admission**, procedure = the `P` service | Request saved | ☐ |
| 7.2 | `/OTM/OtAcceptance` | Coordinator **Accept** — pick room, slot, surgeon | Accepted; double-booking is blocked if you try a taken slot | ☐ |
| 7.3 | `/OTM/CaseBooking/Details/<otRequestId>` | **Confirm** kit / blood / implant | Case confirmed | ☐ |
| 7.4 | `/OTM/PreOpChecklist?otRequestId=…` | Complete pre-op items | Items checked | ☐ |
| 7.5 | `/OTM/WhoChecklist?otRequestId=…` | Sign In → Time Out → **Start Surgery** | Status `InProgress`. Start is blocked if PreOp/SignIn/TimeOut are incomplete | ☐ |
| 7.6 | same | Complete Sign Out → **Complete Surgery** | Status `Completed`; toast reports the charge posting | ☐ |
| 7.7 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the bill | New **`Procedure`** line at `P` — on the *same* bill, no separate OT invoice | ☐ |
| 7.8 | `/OTM/Pacu?otRequestId=…` | Record recovery; add a PACU charge if offered | Recovery charge also lands on the admission bill | ☐ |

**Phase 7 pass?** ☐

---

## Phase 8 — ICU → ward → discharge

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.1 | `/PAMS/CurrentInpatients` | **Transfer** back to ICU post-op, then later to a general ward | Two more bed segments | ☐ |
| 8.2 | `/PAMS/AdmissionInvoice?admissionId=…` | Check bed lines | One line **per stretch**, each at its own rate. Ward days never charged at ICU rate | ☐ |
| 8.3 | `/PAMS/CurrentInpatients` | **Mark Fit For Discharge** | Timestamp recorded | ☐ |
| 8.4 | `/PAMS/AdmissionInvoice?admissionId=…` | **Finalize** the bill | Composition frozen | ☐ |
| 8.5 | `/ACARE/Invoice` (admission settle) | Settle the bill | Advances knock off **oldest-first**; cashier collects `Subtotal − advances` | ☐ |
| 8.6 | `/PAMS/AdvancePayment?admissionId=…` | Check receipts | Both advances now `FullyApplied` (or `PartiallyApplied`); Outstanding ৳0.00 | ☐ |
| 8.7 | `/PAMS/CurrentInpatients` | **Discharge** | Allowed — invoice is Paid. Bed is released back to WBM | ☐ |
| 8.8 | `/PAMS/CurrentInpatients/DischargeSummary?admissionId=…` | Print | Summary renders | ☐ |

**Phase 8 pass?** ☐

---

## Final arithmetic check

Fill this in from `/PAMS/AdmissionInvoice?admissionId=…` and verify the sum yourself.

| ChargeType | Expected content | Amount |
|---|---|---|
| `Bed` | 4 stretches: ward → ICU → ICU post-op → ward, each at its own rate | ৳______ |
| `Dialysis` | 1 line × `D` | ৳______ |
| `Drug` | **3** lines (2×`M1` + 1×`M2`) — never 4 | ৳______ |
| `Lab` | imaging + creatinine + any estimate lab lines | ৳______ |
| `Procedure` | surgery `P` (+ PACU) | ৳______ |
| `Service` | doctor rounds × consultation fee, estimate doctor fee | ৳______ |
| **Subtotal** | | **৳______** |
| Advance 1 | | ৳1,000 |
| Advance 2 | top-up quoted by the shortfall tile | ৳______ |
| **Collected at counter** | Subtotal − advances | **৳______** |

### The four things that must be true at the end

| Check | ☐ |
|---|---|
| **One bill.** No open second invoice exists for this patient — the DLY session invoice is Cancelled, and there is no standalone OT invoice | ☐ |
| **Skipped dose is free.** 4 doses recorded, 3 billed | ☐ |
| **Estimate counted once.** Saving the ৳5,000 estimate raised the bill by ৳5,000, not ৳10,000 | ☐ |
| **Advances covered everything.** The counter collected exactly `Subtotal − (1,000 + top-up)` | ☐ |

---

## Negative checks — outpatient dialysis must be untouched

Run these **after** the journey, with a different patient.

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| N.1 | `/DLY/DialysisSchedule` | Complete a session for a patient with **no admission** | DLY raises its own invoice, exactly as before | ☐ |
| N.2 | `/DLY/DialysisBilling` | Check it | Stays **Draft** → payable at the DLY counter. Never cancelled | ☐ |
| N.3 | — | For an *admitted* patient, complete a session and **pay its DLY invoice first**, then open the admission bill | **No** Dialysis line mirrored, invoice **not** cancelled. Collected money is never re-billed | ☐ |
| N.4 | — | Complete a session dated **before** the admission date | Not mirrored — only sessions inside the stay belong to the stay | ☐ |
| N.5 | terminal | `git diff --stat -- HMS.Web/Areas/DLY HMS.Services/Areas/DLY HMS.Entities/Areas/DLY` | **Empty.** The mirror is entirely PAMS-side | ☐ |

**Negative checks pass?** ☐

---

## Known gaps this journey will still expose

Not defects of this slice — do not raise them as bugs here.

- **No pending-test gate at discharge.** 8.7 succeeds even if a lab order is still unresulted;
  discharge only checks the invoice is Paid. (EMERG has this gate; PAMS does not — planned as Slice B.)
- **`FitForDischargeAt` is recorded but not enforced** — 8.7 works even if 8.3 was skipped.
- **No No-Due certificate** to print after settle.
- **Dialysis nurse/machine assignment is not billed separately** — the session fee `D` is the
  whole charge. Consumables would need separate service lines.

---

*Written 2026-07-30 · Companion to `docs/SLICE-A-BILLING-USER-TEST.md`, which tests the same three
features in isolation. This file tests them together, in clinical order.*
