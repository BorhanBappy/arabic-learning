# Journey 2 — OPD Appointment → Admission → Cardiac Surgery → ICU → Insurance Settlement

**End-to-end rehearsal with real URLs.** Written 2026-07-30.

> ⚠️ **This journey cannot complete today.** The clinical half (appointment → CABG → ICU → cabin →
> discharge) works. The **insurance half does not exist on the hospital side** — see §B.
> Phases 1–4 and 6–7 are testable now. Phase 5 is a documented stop.

---

## 0. Setup

| # | URL | Action | Record |
|---|---|---|---|
| 0.1 | `/PAMS/SeedPams` | Seed Everything | — |
| 0.2 | `/SVC/MedicalService` | Fees for: cardiology consult, ECG, Echo, Angiography, CABG procedure, ICU bed/day, cabin/day | `O, E1, E2, A, P, I, Cb` |
| 0.3 | `/PCARE/HealthInsurance` | Create an insurer (e.g. "MetLife BD") | — |

---

## Phase 1 — OPD consultation and workup

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | `/ACARE/Registration` | Register the patient. **Record MR#** | Patient created | ☐ |
| 1.2 | `/PCARE/PatientHealthInsurance/Add` | Link the patient to the insurer | Policy link saved | ☐ |
| 1.3 | `/ACARE/DoctorAppointment/Add` | Book a cardiology appointment | Appointment created | ☐ |
| 1.4 | `/ACARE/Invoice` | Collect the appointment fee `O` | `Paid`; appointment flips to `Confirmed` | ☐ |
| 1.5 | `/PCARE/Consultation/DoctorConsultation` | Cardiologist consultation | Saved | ☐ |
| 1.6 | `/LIS/LabOrder/Add` | Order **ECG** and **Echo** | Orders created | ☐ |
| 1.7 | `/RIS/OrderSchedule` → `/RIS/Reporting` | Order and report **Angiography** | Report saved | ☐ |
| 1.8 | `/PCARE/PatientChart?patientId=…` | Doctor reviews and recommends **CABG** | All three results visible on the chart | ☐ |

> **1.2 limitation:** `PatientHealthInsurance` stores only *patient + insurer + note*. There is no
> policy number, coverage limit, validity dates, or co-pay percentage. Record those on paper.

## Phase 2 — Estimate

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | `/PAMS/PatientAdmissionRequest/Add?patientId=…` | Raise a planned admission request for CABG | Request saved | ☐ |
| 2.2 | `/PAMS/PlannedAdmissions` | **Accept** it. **Record `admissionId`** | Admission created; admission invoice created | ☐ |
| 2.3 | `/PAMS/PatientCostEstimation` | Build and save the CABG estimate | Estimate saved; its lines land on the admission bill | ☐ |
| 2.4 | `/PAMS/AdmissionInvoice?admissionId=…` | Check | Estimate lines present | ☐ |

## Phase 3 — Insurance pre-authorization  ⛔ **STOP**

**This is where the journey breaks.** See §B for exactly what is missing and what to do instead.

| # | What Journey 2 asks for | Available today | ☐ |
|---|---|---|---|
| 3.1 | Billing desk raises a pre-auth against the estimate | **No hospital-side screen.** Only the *patient* can submit one, from `/PP/MyInsurance` | ☐ |
| 3.2 | Insurer approves an amount | **No approve/reject action anywhere** — `IInsuranceClaimService` exposes only `Submit` and `Cancel` | ☐ |
| 3.3 | Approved amount reduces what the patient owes | **No payer split on `Invoice`** — no insurer-payable vs patient-payable columns | ☐ |

**Workaround to keep testing:** treat the whole bill as self-pay and continue at Phase 4.
Record the "insurance approved" figure on paper.

## Phase 4 — Deposit and admission

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.1 | `/PAMS/AdvancePayment?admissionId=…` | Read tiles, click **Fill this amount**, capture the deposit | Receipt printed; Shortfall ৳0.00 | ☐ |
| 4.2 | `/PAMS/BedAssignment?admissionId=…` | Reserve ward, assign the bed | Bed assigned | ☐ |
| 4.3 | `/PAMS/PreAdmissionWorkup?admissionId=…` | Pre-op investigations | Workup items tracked | ☐ |
| 4.4 | `/PAMS/AdmissionChecklist?admissionId=…` | Clear checklist items | Progress bar advances | ☐ |

## Phase 5 — Surgery and ICU

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.1 | `/OTM/OTRequest/Add` | Raise the CABG request, link the admission. **Record `otRequestId`** | Saved | ☐ |
| 5.2 | `/OTM/AnesthesiaClearance?otRequestId=…` | Anaesthesia clearance | Cleared | ☐ |
| 5.3 | `/OTM/OtAcceptance` | Accept — room, slot, surgeon | Accepted | ☐ |
| 5.4 | `/OTM/OTRequest/ConsentPrint/<otRequestId>` | Print consent | Renders (paper only — no stored consent, no gate) | ☐ |
| 5.5 | `/OTM/PreOpChecklist?otRequestId=…` → `/OTM/WhoChecklist?otRequestId=…` | Pre-op → Sign In → Time Out → **Start Surgery** | `InProgress` | ☐ |
| 5.6 | `/OTM/WhoChecklist?otRequestId=…` | Sign Out → **Complete Surgery** | `Completed`; `Procedure` line posts to the admission bill | ☐ |
| 5.7 | `/OTM/Pacu?otRequestId=…` | Recovery | Saved | ☐ |
| 5.8 | `/PAMS/CurrentInpatients` | Transfer to **ICU** | ICU stretch at `I` | ☐ |
| 5.9 | `/PAMS/DoctorRound?admissionId=…` + `/PAMS/MedicineAdministration` | Rounds and doses | Given doses bill, skipped do not | ☐ |

## Phase 6 — Cabin → discharge

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.1 | `/PAMS/CurrentInpatients` | Transfer ICU → **cabin** | Third bed stretch at `Cb` | ☐ |
| 6.2 | `/PAMS/AdmissionInvoice?admissionId=…` | Check bed lines | Ward, ICU and cabin days each at their own rate | ☐ |
| 6.3 | `/PAMS/CurrentInpatients` | Mark Fit For Discharge | Recorded | ☐ |
| 6.4 | `/PAMS/AdmissionInvoice?admissionId=…` | **Finalize** | Frozen | ☐ |
| 6.5 | `/ACARE/Invoice` | Settle | Advances knock off; counter collects the rest | ☐ |
| 6.6 | `/PAMS/CurrentInpatients` | **Discharge** | Allowed | ☐ |

## Phase 7 — Insurance settlement  ⛔ **STOP**

| # | What Journey 2 asks for | Available today | ☐ |
|---|---|---|---|
| 7.1 | Hospital submits a claim against the final invoice | Only the patient can, from `/PP/MyInsurance` — and the claim it creates has **no `InvoiceId` set** | ☐ |
| 7.2 | Hospital receives the insurer payment | **Nowhere to record it.** No insurer receivable, no payer ledger | ☐ |
| 7.3 | Patient pays only the remaining balance | Not possible — 6.5 already collected the **full** amount from the patient | ☐ |

---

## §B — What is missing for insurance, precisely

Not vague: here is exactly what exists and what does not.

### Exists

| Thing | Where | What it does |
|---|---|---|
| `HealthInsurance` | `/PCARE/HealthInsurance` | Insurer master (name only) |
| `PatientHealthInsurance` | `/PCARE/PatientHealthInsurance` | Links patient → insurer + a free-text note |
| `InsuranceClaim` entity | `HMS.Entities/Areas/PP/InsuranceClaim.cs` | **Well-shaped**: `ClaimNo`, `InvoiceId`, `ClaimType` (Claim / PreAuthorization), `Status` (Draft→Submitted→UnderReview→Approved/Rejected→Paid), `ClaimAmount`, `ApprovedAmount`, `DecisionDate`, `DecisionNote` |
| Claim submit / cancel | `/PP/MyInsurance` | **Patient-facing only** |
| `FinancialClearance.InsuranceCoverage` | `/PAMS/FinancialClearance` | A single nullable decimal. The page is **off-menu** (superseded by AdvancePayment) |

### Missing

| Gap | Consequence |
|---|---|
| **No hospital-side claim desk** | Billing cannot raise a pre-auth or a claim at all |
| **No approve / reject / mark-paid action** | `IInsuranceClaimService` has only `SubmitAsync` and `CancelAsync`. A claim can never leave `Submitted` except by cancelling |
| **Claim is never linked to an invoice** | `MyInsuranceController.SubmitClaim` does not set `InvoiceId`, even though the column exists |
| **No payer split on `Invoice`** | No insurer-payable / patient-payable / co-pay columns. Settle collects 100% from the patient |
| **No policy details** | `PatientHealthInsurance` has no policy number, coverage ceiling, validity dates, or co-pay % |
| **No insurer receivable** | Insurer money owed to the hospital is not tracked anywhere in ACC |

### Smallest useful first slice

The entity is already the right shape, so the first slice is mostly UI + a payer split:

1. A hospital-side claim page (submit pre-auth against an estimate, submit claim against an invoice) that **sets `InvoiceId`**.
2. Approve / reject / mark-paid actions on `IInsuranceClaimService`.
3. Two nullable columns on `Invoice` — insurer-payable and patient-payable — so settle collects only the patient's share. *(New columns → migration → run it yourself.)*

Steps 1–2 need **no migration**. Step 3 does.

---

## Known gaps this journey exposes

- **§B — the entire insurance half.** Everything else here is a footnote by comparison.
- **No stored consent record / gate** (5.4).
- **No pending-test gate at discharge** (6.6).
- **No No-Due certificate.**
- **Cabin is just another bed class** — no cabin-specific tariff rules (attendant bed, food).
