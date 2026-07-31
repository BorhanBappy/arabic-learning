# Journey 3 — Pregnancy → Delivery → NICU Baby → Mother Discharge

**End-to-end rehearsal with real URLs.** Written 2026-07-30.

> ⚠️ **This journey cannot complete today.** The mother's path works end to end.
> **The baby has no path at all** — see §N. Phases 1–5 and 8 are testable now.
> Phases 6–7 are a documented stop.

---

## 0. Setup

| # | URL | Action | Record |
|---|---|---|---|
| 0.1 | `/PAMS/SeedPams` | Seed Everything | — |
| 0.2 | `/SVC/MedicalService` | Fees for: obstetric consult, USG, LSCS (C-section) procedure, cabin/day, NICU bed/day | `O, U, P, Cb, N` |
| 0.3 | `/WBM/WardManagement` | Confirm an **NICU** ward and beds exist (the WBM seed creates them) | — |
| 0.4 | `/SVC/MedicineCorner` | Two priced drug brands | `M1, M2` |

---

## Phase 1 — Antenatal care

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | `/ACARE/Registration` | Register the mother. **Record MR#** | Patient created | ☐ |
| 1.2 | `/ACARE/DoctorAppointment/Add` | Book an obstetric appointment | Created | ☐ |
| 1.3 | `/ACARE/Invoice` | Collect the consult fee `O` | `Paid`; appointment `Confirmed` | ☐ |
| 1.4 | `/PCARE/Consultation/DoctorConsultation` | ANC visit | Saved | ☐ |
| 1.5 | `/RIS/OrderSchedule` → `/RIS/Reporting` | Order and report an **obstetric USG** | Report saved | ☐ |
| 1.6 | `/PCARE/PatientChart?patientId=…` | Doctor reviews | USG visible | ☐ |

## Phase 2 — Admission to cabin

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | `/PAMS/PatientAdmissionRequest/Add?patientId=…` | Planned obstetric admission | Request saved | ☐ |
| 2.2 | `/PAMS/PlannedAdmissions` | **Accept**. **Record `admissionId`** | Admission created + invoice | ☐ |
| 2.3 | `/PAMS/BedAssignment?admissionId=…` | Assign a **cabin**. Check gender segregation offers only female-appropriate beds | Bed at `Cb` | ☐ |
| 2.4 | `/PAMS/AdvancePayment?admissionId=…` | Capture the admission deposit | Receipt printed | ☐ |
| 2.5 | `/PAMS/AdmissionLabOrder/Add?admissionId=…` | Order pre-delivery labs (CBC, blood group) | `Lab` charge lines added, orders routed | ☐ |

## Phase 3 — Labour → emergency C-section

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 3.1 | `/PAMS/AdmissionVitals?admissionId=…` | Record labour observations | Saved | ☐ |
| 3.2 | `/PAMS/DoctorRound?admissionId=…` | Obstetrician decides emergency LSCS | Round saved | ☐ |
| 3.3 | `/OTM/OTRequest/Add` | Raise the LSCS request as **emergency**, link the admission. **Record `otRequestId`** | Saved; emergency cases are auto-accepted | ☐ |
| 3.4 | `/OTM/OTRequest/ConsentPrint/<otRequestId>` | Print consent | Renders (paper only — no stored consent, no gate) | ☐ |
| 3.5 | `/OTM/WhoChecklist?otRequestId=…` | Sign In → Time Out → **Start Surgery** | `InProgress` | ☐ |
| 3.6 | `/OTM/AnesthesiaRecord?otRequestId=…` | Spinal anaesthesia record | Saved | ☐ |
| 3.7 | `/OTM/WhoChecklist?otRequestId=…` | Sign Out → **Complete Surgery** | `Completed`; `Procedure` line `P` posts to the mother's bill | ☐ |
| 3.8 | `/OTM/Pacu?otRequestId=…` | Recovery | Saved | ☐ |

## Phase 4 — Baby born  ⛔ **STOP**

**This is where the journey breaks.** See §N.

| # | What Journey 3 asks for | Available today | ☐ |
|---|---|---|---|
| 4.1 | Register the newborn as a patient linked to the mother | **No newborn registration path.** `/PCARE/BirthNotification` is a **stub** — views only, no controller logic, no entity, no database | ☐ |
| 4.2 | Admit the baby to NICU as its own admission | Possible only by registering the baby as an ordinary unrelated patient at `/ACARE/Registration` — **no mother link** | ☐ |
| 4.3 | Bill NICU days against the baby | Works *if* you do 4.2 the manual way — but the baby's bill is then unconnected to the mother's episode | ☐ |

**Workaround to keep testing:** register the baby manually at `/ACARE/Registration` (name
"Baby of \<mother\>", DOB today), then run Phase 5 against that patient. Record on paper that the
two are related — the system will not.

## Phase 5 — NICU stay *(via the workaround)*

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.1 | `/PAMS/PatientAdmissionRequest/Add?patientId=<babyId>` | Admit the baby. **Record `babyAdmissionId`** | Admission created | ☐ |
| 5.2 | `/PAMS/BedAssignment?admissionId=<babyAdmissionId>` | Assign an **NICU** bed | Bed at `N` | ☐ |
| 5.3 | `/PAMS/AdmissionVitals?admissionId=<babyAdmissionId>` | Neonatal observations | Saved | ☐ |
| 5.4 | `/PAMS/DoctorRound?admissionId=<babyAdmissionId>` + `/PAMS/MedicineAdministration` | Neonatologist rounds and doses | Given doses bill on the **baby's** bill | ☐ |
| 5.5 | `/PAMS/AdmissionInvoice?admissionId=<babyAdmissionId>` | Open the baby's bill | NICU bed days + drugs — a completely separate bill from the mother's | ☐ |

## Phase 6 — Vaccination  ⛔ **partial**

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.1 | `/HCK/VaccinationDrive` | Find the vaccine master (BCG, Hep-B, OPV-0) | Vaccines listed | ☐ |
| 6.2 | `/PCARE/Immunization` | Record the baby's birth doses | Recorded | ☐ |
| 6.3 | `/PAMS/AdmissionInvoice?admissionId=<babyAdmissionId>` | Look for a vaccination charge | **Absent** — immunisation records do not raise a charge. Add it manually as a catalog line | ☐ |

## Phase 7 — One family bill  ⛔ **STOP**

| # | What Journey 3 asks for | Available today | ☐ |
|---|---|---|---|
| 7.1 | Mother's and baby's charges settle together | **Not possible.** Two unrelated admissions, two invoices, two advance ledgers | ☐ |
| 7.2 | Mother's advance covers the baby's NICU charges | **No** — advances are scoped by `PatientAdmissionId` | ☐ |

## Phase 8 — Mother discharge

| # | URL | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.1 | `/PAMS/AdmissionInvoice?admissionId=…` (mother) | Review | Cabin days, LSCS, labs, drugs, doctor rounds | ☐ |
| 8.2 | same | **Finalize** | Frozen | ☐ |
| 8.3 | `/ACARE/Invoice` | Settle | Advances knock off | ☐ |
| 8.4 | `/PAMS/CurrentInpatients` | **Discharge the mother** | **Succeeds even though the baby is still admitted in NICU** — nothing links them | ☐ |

> 8.4 is worth seeing with your own eyes. It is the clearest demonstration of §N.

---

## §N — What is missing for the newborn, precisely

### The stub

`/PCARE/BirthNotification` looks like the feature but is not one:

```
BirthNotificationController → Index() { return View(); }
                              Add()   { return View(); }
```

No service, no repository, no entity, no table. It is a design-reference page
(the same "dummy pages kept" convention used elsewhere in HRM). **Do not report it as broken** —
it was never wired.

### Missing

| Gap | Consequence |
|---|---|
| **No mother→baby link** | `Patient` has no `MotherPatientId`. The baby is an unrelated stranger in the system |
| **No birth event** | Delivery outcome (time, sex, weight, APGAR, live/still) is recorded nowhere |
| **No newborn auto-registration** | Nobody can create the baby from the delivery; reception must type a new patient by hand |
| **No family/episode billing** | Mother and baby cannot share advances or settle together |
| **Immunisation does not bill** | `/PCARE/Immunization` is clinical-only, like MAR was before 2026-07-30 |
| **Nothing gates mother discharge on the baby** | 8.4 |

### Smallest useful first slice

1. `Patient.MotherPatientId` — one nullable self-FK. *(Migration → run it yourself.)*
2. A real **Birth Notification** page that creates the baby patient from the mother's admission,
   sets the link, and stamps birth details.
3. "Admit newborn to NICU" as a one-click action from that page, reusing the normal admission flow.

Family-shared billing is a **separate, larger** decision — do not bundle it into the first slice.
Ask first whether a Bangladeshi hospital bills mother and baby together or separately; it varies,
and the answer changes the data model.

---

## Known gaps this journey exposes

- **§N — the newborn, end to end.** The main one.
- **Immunisation raises no charge** (6.3).
- **No stored consent record / gate** (3.4).
- **No pending-test gate at discharge** (8.4).
- **No No-Due certificate.**
- **Ward/room gender segregation is bed-level only** — the room→ward cascade was designed but
  never built, so 2.3 relies on `RoomUnit.Gender` alone.
