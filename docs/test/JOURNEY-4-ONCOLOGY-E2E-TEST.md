# Journey 4 — Cancer → Chemotherapy → ICU Complication → Multiple Billing

**End-to-end rehearsal with real URLs.** Written 2026-07-30.
Tests the OPD → DCARE day-care → PAMS admission → ICU → repeat-chemo loop.

> **Headline finding up front:** the clinical path works end to end. The **billing does not stay
> as one bill** — day-care chemo keeps its own invoice, exactly as dialysis did before it was
> mirrored. See §C.

---

## 0. Setup

| # | URL | Action | Record |
|---|---|---|---|
| 0.1 | `/DCARE/DcareSeed` | Seed day-care demo data | — |
| 0.2 | `/PAMS/SeedPams` | Seed Everything | — |
| 0.3 | `/SVC/MedicalService` | Fees for: oncologist consult, biopsy, PET scan, chemo day-care session, ICU bed/day, ward bed/day | `O, Bx, PET, CH, I, G` |
| 0.4 | `/SVC/MedicineCorner` | Two priced chemo/support drug brands | `M1, M2` |
| 0.5 | `/DCARE/DcareStore` | Confirm day-care consumables have stock + price | `S1` |

---

## Phase 1 — Diagnosis

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | `/ACARE/DoctorAppointment/Add` | Book an oncology appointment. **Record MR#** | Appointment created | ☐ |
| 1.2 | `/ACARE/Invoice` | Collect the consultation fee `O` | Invoice `Paid`; appointment flips to `Confirmed` | ☐ |
| 1.3 | `/PCARE/Consultation/DoctorConsultation` | Oncologist consultation | Saved | ☐ |
| 1.4 | `/LIS/LabOrder/Add` | Order a **biopsy** | Order created | ☐ |
| 1.5 | `/LIS/LabOrder/DynamicResultEntry?orderId=…` → `/LIS/LabOrder/Certify` | Enter + certify a malignant result | Certified | ☐ |
| 1.6 | `/RIS/OrderSchedule` → `/RIS/Reporting` | Order and report a **PET scan** | Report saved | ☐ |
| 1.7 | `/PCARE/PatientChart?patientId=…` | Doctor reviews everything | Biopsy + PET visible on the chart | ☐ |

## Phase 2 — Treatment plan → first chemo cycle (day care)

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | `/DCARE/DcareRegistration/Add` | Register a chemo day-care booking. **Record `registrationId`** | Booking created, status Booked | ☐ |
| 2.2 | `/DCARE/DcareBilling` | Read the booking's bill | A **DCARE-owned draft invoice** (`DC-…`) is created for this registration | ☐ |
| 2.3 | `/DCARE/DcareBilling` | **Add Advance Payment** for the cycle | Advance recorded against `DayCareRegistrationId` | ☐ |
| 2.4 | `/DCARE/DayCareStation` | **Seat** the patient in a chair | Chair occupied | ☐ |
| 2.5 | `/DCARE/DcareOrders` | Pre-treatment checks → **Advance** status → administer | Treatment record progresses through its gates | ☐ |
| 2.6 | `/DCARE/DcareOrders` | **Use Item** — consume `S1` from the day-care store | Stock drops; charge line added | ☐ |
| 2.7 | `/DCARE/DcareBilling` | Check lines | Session fee `CH` + consumables on the **DCARE** invoice | ☐ |

## Phase 3 — Reaction → emergency admission → ICU

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 3.1 | `/EMERG/PatientArrival` | Patient reacts; brought to ER | Arrival created | ☐ |
| 3.2 | `/EMERG/TriageAssessment` | Triage | Saved | ☐ |
| 3.3 | `/EMERG/EdDisposition` → `/PAMS/EmergencyAdmissions` | **Accept** admission. **Record `admissionId`** | Admission created | ☐ |
| 3.4 | `/PAMS/BedAssignment?admissionId=…` | Assign an **ICU** bed | Bed at rate `I` | ☐ |
| 3.5 | `/PAMS/AdvancePayment?admissionId=…` | Capture an admission advance | Receipt printed | ☐ |
| 3.6 | `/PAMS/DoctorRound?admissionId=…` | Rounds; prescribe `M1`, `M2` | Saved | ☐ |
| 3.7 | `/PAMS/MedicineAdministration` | Record doses (some given, one skipped) | Only given doses bill | ☐ |
| 3.8 | `/PAMS/AdmissionInvoice?admissionId=…` | Open the bill | `Emergency` + `Bed` + `Drug` + `Service` lines | ☐ |

> **Check here:** does the bill show the **chemo session** from Phase 2? **It does not** — see §C.

## Phase 4 — Recovery → ward → repeat chemo

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.1 | `/PAMS/CurrentInpatients` | Transfer ICU → general ward | Two bed stretches | ☐ |
| 4.2 | `/PAMS/AdmissionInvoice?admissionId=…` | Check bed lines | ICU at `I`, ward at `G` — separate lines | ☐ |
| 4.3 | `/PAMS/CurrentInpatients` | Mark Fit For Discharge → Finalize → settle → **Discharge** | Discharged | ☐ |
| 4.4 | `/DCARE/DcareRegistration/Add` | Book **cycle 2** for the same patient | New registration, new DCARE invoice | ☐ |
| 4.5 | `/DCARE/DcareOrders` → `/DCARE/DcareBilling` | Run cycle 2, **Finalize**, **Receive Payment** | Cycle 2 collected separately | ☐ |
| 4.6 | `/DCARE/DcareReports` | Review | Both cycles listed | ☐ |

---

## §C — Finding: chemo money does not join the admission bill

**Not a regression — never built.** Same shape dialysis had before 2026-07-30.

`DayCareRegistration` **already has a `PatientAdmissionId` column**, but
`DcareBillingStoreServices.GetOrCreateDraftAsync` ignores it and always creates a standalone
`Invoice` per registration. So an admitted patient's chemo is billed on a DCARE invoice the
admission never sees.

### What that costs you

| # | Check | Expected today | ☐ |
|---|---|---|---|
| C.1 | After 3.8, look for a `Dcare`/chemo line on `/PAMS/AdmissionInvoice` | **Absent** | ☐ |
| C.2 | Discharge at 4.3 with the DCARE invoice still unpaid | **Discharge succeeds** — the gate only checks the admission invoice. Patient leaves owing the chemo bill | ☐ |
| C.3 | Admission advances vs the chemo bill | Advances captured at 3.5 do **not** cover the DCARE invoice — they are scoped to `PatientAdmissionId` | ☐ |
| C.4 | Count open invoices for this patient at the end | **Two or more** (admission + one per cycle), not one | ☐ |

### If it should be one bill

The fix is the same PAMS-side mirror shape already used for dialysis
(`SyncDialysisChargesAsync`, marker `[ADM-DLY]`): a `SyncDayCareChargesAsync` writing
`[ADM-DCARE]{registrationId}` lines and cancelling the DCARE invoice, guarded so an
already-paid DCARE invoice is never re-billed. **No DCARE file needs editing, no migration.**

**`DayCareRegistration.PatientAdmissionId` is a dead column** — verified 2026-07-30: nothing in
`HMS.Web/Areas/DCARE` or `HMS.Services/Areas/DCARE` ever writes it. So the mirror must match on the
admission date window, exactly like dialysis does. Do not assume the column is populated.

Two guards DCARE needs that dialysis did not:

| # | Guard | Why | ☐ |
|---|---|---|---|
| C.5 | Skip any registration whose DCARE invoice already has **advances applied** (`/DCARE/DcareBilling` → Add Advance Payment writes `PatientAdvancePayment` scoped to `DayCareRegistrationId`) | Cancelling that invoice would strand an advance receipt against a dead bill | ☐ |
| C.6 | Skip if the DCARE invoice is Paid / PartiallyPaid — same rule as dialysis | Collected money is never re-billed | ☐ |

---

## Known gaps this journey exposes

- **§C — chemo billed separately** (above): the main one.
- **No pending-test gate at discharge** — 4.3 succeeds with unresulted labs.
- **No No-Due certificate.**
- **Cycle scheduling is manual** — no "6 cycles, every 21 days" plan generator; each cycle is
  booked by hand at 4.4.
- **No cumulative-dose tracking** across cycles.
