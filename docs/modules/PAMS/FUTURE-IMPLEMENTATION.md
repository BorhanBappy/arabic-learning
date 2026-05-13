# PAMS — Inpatient Daily-Care Journey: Implementation Notes & Follow-Ups

**Branch:** `feat/705-emergency-and-admission-l2`
**Landed:** 2026-05-13
**Migration:** `AddDoctorRoundMedicineAdminAndAdmissionPrescription`

Captures the inpatient daily-care journey that just shipped (admit → ward bed → vitals → rounds → orders → medicine administration → reports → discharge with full invoice), plus the gaps consciously deferred. Update when follow-ups land.

---

## 1. Journey Snapshot

| Step | Page / Action | Entity | Status |
|------|---------------|--------|--------|
| 1. Admission accepted | `/PAMS/PatientAdmissionRequest` → Accept | `PatientAdmission` | done (pre-existing) |
| 2. Ward bed allocated | `/PAMS/AdmissionChecklist` → "Ward / Bed Allocation" card | `BedAllocation` | **new UI (2026-05-13)** |
| 3. Vitals (any frequency) | `/PAMS/AdmissionVitals` | `AdmissionVital` | done (pre-existing) |
| 4. Duty doctor / consultant rounds | `/PAMS/DoctorRound` | `DoctorRound` | **new (2026-05-13)** |
| 5. Prescriptions (admission-tied) | `/PCARE/Prescription/Add?admissionId=…` | `Prescription.AdmissionId` | **new column (2026-05-13)** |
| 6. Lab orders (charged) | `/PAMS/AdmissionLabOrder/Add` | `PatientInvestigation` + `PatientChargeLine` | done (pre-existing) |
| 7. Medicine doses given / skipped | ActiveAdmission → "Inpatient Medications" card | `MedicineAdministration` | **new (2026-05-13)** |
| 8. Discharge + final invoice | `/PAMS/CurrentInpatients` → Discharge → `/ACARE/Invoice/Admission` | `PatientChargeLine` + `FinancialClearance` | **bed-fee line auto-generated at discharge (2026-05-13)** |

---

## 2. What's Locked

### 2.1 DoctorRound entity
File: [DoctorRound.cs](../../../HMS.Entities/Areas/PAMS/DoctorRound.cs)

Fields: `PatientAdmissionId`, `DoctorId`, `RoundDateTime`, `RoundType` (string: `"Duty"` or `"Consultant"`), `Findings`, `ProgressNote`, `NextPlan`. Free-form `RoundDateTime` — no shift/slot enum, so a doctor can record any number of rounds per day.

UI: two-column page — left = add form, right = history timeline (latest first) with recent vitals beside it.

### 2.2 MedicineAdministration entity
File: [MedicineAdministration.cs](../../../HMS.Entities/Areas/PAMS/MedicineAdministration.cs)

Fields: `PatientMedicineId`, `PatientAdmissionId`, `DoseDateTime`, `ActualDose`, `Route`, `AdministeredByUserId`, `Notes`, `SkippedReason`. **Convention:** when `SkippedReason` is set, the row represents a skip event; otherwise it's a given dose.

UI: lives inside the ActiveAdmission page's "Inpatient Medications" card. Each `PatientMedicine` row has **Given** (records dose) and **Skip** (prompts for reason). Latest action surfaces under each medicine.

### 2.3 Prescription.AdmissionId
Nullable `Guid?` FK added to [Prescription.cs](../../../HMS.Entities/Areas/PCARE/Prescription.cs). Flowed through `PrescriptionModel`, `PrescriptionService.AddAsync`, and `Add.cshtml`'s hidden input.

The "Advice / Prescription" button on ActiveAdmission already passes `&admissionId=`, so admission-tied prescriptions now persist correctly.

### 2.4 Bed-fee at discharge
[`PamsInvoiceService.GenerateBedChargeAtDischargeAsync(admissionId, userId)`](../../../HMS.Services/Areas/PAMS/PamsInvoiceService.cs) computes `(DischargeDate − AdmissionDate).Days × BedDefinition.DailyCharge` (min 1 day) and appends a `PatientChargeLine` with `ChargeType = "Bed"`. **Idempotent** — checks for an existing Bed line before inserting. Called from `CurrentInpatientsController.Discharge` before `Status = Discharged` is set.

### 2.5 Bed picker UI
Card added at the top of [AdmissionChecklist/Index.cshtml](../../../HMS.Web/Areas/PAMS/Views/AdmissionChecklist/Index.cshtml). Shows the active allocation (if any) or a two-dropdown form (Room Unit + optional Bed Definition) that posts to the pre-existing `AssignBed` action.

---

## 3. Conscious Deferrals (Follow-Up PRs)

These were considered and deferred so the demo could ship; pick them up in order of business value.

### 3.1 Per-line PaymentStatus on PatientChargeLine
**Why deferred:** `FinancialClearance.DepositAmount` already gives `Balance = Subtotal − Deposit`, which covers the demo's "pay later" case.

**When to add:** if billing wants to mark *which* charges are paid (e.g. cash-on-the-spot lab vs deferred drug), add a `PaymentStatus` enum (`Pending` / `Paid` / `Deferred`) + `PaidAt` + `PaidAmount` to `PatientChargeLine`. Update the Lab Order page to offer "Pay Now" vs "Add to Bill". Update the invoice view to colour-code lines.

### 3.2 Nightly bed-fee accrual
**Why deferred:** compute-on-discharge is simpler and matches the demo flow.

**When to switch:** production needs the running invoice to reflect bed cost without waiting for discharge. Add a Hangfire / scheduled job (or a Quartz hosted service) that runs once a day and appends one `Bed` line per admission per day. Keep the discharge-time generator as a fallback for short stays so a same-day discharge still gets billed.

### 3.3 LabResult ↔ PatientInvestigation FK
**Why deferred:** the LIS branch owns `LabResult` / `LabOrder` and is in flight. Touching the FK now creates merge churn.

**When to wire:** once LIS lands, add `LabResult.PatientInvestigationId` (or `LabOrderId` if the order hub is preferred — see memory `project_labresult_appointment_link` for the deferred Option C). Then surface lab results on the ActiveAdmission "Lab Orders" card (currently dummy data via `BuildDummyLabOrders`).

### 3.4 Vitals reading-type tag (Routine / PRN / Pre-Op / Post-Op / Critical)
**Why deferred:** free-form `RecordedAt` handles random checks fine — nothing breaks if a nurse records 2 AM emergency vitals between routine 6 AM and 6 PM rounds.

**When to add:** if reporting wants to separate routine from PRN frequency, add a nullable `ReadingType` string column on `AdmissionVital` and a dropdown on the entry form. Defaults to `"Routine"`.

### 3.5 WBM (Ward & Bed Manager) backend wiring
**Why deferred:** WBM area exists with stub views and mock data. The bed picker on AdmissionChecklist covers the demo path.

**When to wire:** when the bed-allocation queue needs to be reachable from outside the checklist (e.g. orderly assignment, transfer requests). Hook the existing controllers to `IBedAllocationService.GetActiveAsync` and `GetAvailableRoomUnitsAsync`.

### 3.6 Admission-scoped Patient Chart
**Why deferred:** the existing `/PCARE/Prescription/PatientChart` is patient-wide (loads all prior prescriptions). Doctor rounds get a focused view via the right column of `/PAMS/DoctorRound`, which is enough for the demo.

**When to add:** a single page that aggregates everything for an admission — vitals + rounds + prescriptions + lab orders + lab results + administered medicines + charges — chronologically. Could be a new tab on ActiveAdmission or a dedicated `/PAMS/AdmissionChart?admissionId=…` route.

### 3.7 Medicine administration scheduler
**Why deferred:** nurses record doses ad-hoc as they give them. No calendar / due-list yet.

**When to add:** parse `PatientMedicine.Dosage` + `Duration` into discrete due-time rows, surface a "Doses Due Now" worklist on the nursing dashboard, and let one-click action create the `MedicineAdministration` row. Needs a structured frequency field on `PatientMedicine` (currently free text).

---

## 4. Demo Test Plan (end-to-end)

Run the journey to verify before any demo:

1. `dotnet run --project HMS.Web` → login `admin/HMSapp@12345`.
2. `/PAMS/PatientAdmissionRequest` → Accept a planned request → lands on `/PAMS/AdmissionChecklist`.
3. **Assign bed:** pick room unit + bed → submit → see active allocation + checklist auto-cleared.
4. **Vitals:** `/PAMS/AdmissionVitals?admissionId=…` → record 2 routine + 1 random reading.
5. **Doctor Round:** `/PAMS/DoctorRound?admissionId=…` → submit 2 Duty + 1 Consultant round → see them in the right-column timeline.
6. **Prescription:** ActiveAdmission → "Advice / Prescription" → form saves with `AdmissionId` set.
7. **Lab order:** ActiveAdmission → "Order Lab" → order 2 tests → charges accumulate.
8. **Medicine doses:** ActiveAdmission → "Inpatient Medications" → click **Given** on one row, **Skip** on another (with reason).
9. **Discharge:** `/PAMS/CurrentInpatients` → Discharge an admission → bed-fee line auto-generated.
10. **Final invoice:** `/ACARE/Invoice/Admission?admissionId=…` → grouped totals: Bed + Lab + Drug + others, deposit subtracted, balance shown.

---

## 5. Files Touched (2026-05-13)

**New:**
- `HMS.Entities/Areas/PAMS/DoctorRound.cs`
- `HMS.Entities/Areas/PAMS/MedicineAdministration.cs`
- `HMS.Web/Areas/PAMS/Controllers/DoctorRoundController.cs`
- `HMS.Web/Areas/PAMS/Controllers/MedicineAdministrationController.cs`
- `HMS.Web/Areas/PAMS/Views/DoctorRound/Index.cshtml`
- `HMS.Repository/Migrations/*_AddDoctorRoundMedicineAdminAndAdmissionPrescription.*`

**Modified (key files):**
- `HMS.Entities/Areas/PCARE/Prescription.cs` (added `AdmissionId`)
- `HMS.Repository/ApplicationDbContext.cs` (added `PamsDoctorRounds`, `PamsMedicineAdministrations`)
- `HMS.Services/Areas/PAMS/PreAdmissionWorkupService.cs` (DoctorRoundService + MedicineAdministrationService)
- `HMS.Services/Areas/PAMS/PamsInvoiceService.cs` (`GenerateBedChargeAtDischargeAsync` + `GetInpatientMedicinesAsync`)
- `HMS.Services/Areas/PCARE/PrescriptionService.cs` (flowed `AdmissionId`)
- `HMS.Web/Startup.cs` (registered 2 new services)
- `HMS.Web/Areas/PAMS/Controllers/AdmissionChecklistController.cs` (loaded bed picker data)
- `HMS.Web/Areas/PAMS/Controllers/ActiveAdmissionController.cs` (Inpatient Medications card data)
- `HMS.Web/Areas/PAMS/Controllers/CurrentInpatientsController.cs` (call `GenerateBedChargeAtDischargeAsync` before Discharge)
- `HMS.Web/Areas/PAMS/Models/PamsWorkflowModels.cs` (added `AvailableRoomUnits` + `ActiveAllocation` to checklist model)
- `HMS.Web/Areas/PAMS/Views/AdmissionChecklist/Index.cshtml` (bed picker card)
- `HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml` (Doctor Round button + Inpatient Medications card)
- `HMS.Web/Areas/PCARE/Controllers/PrescriptionController.cs` (accept `admissionId`)
- `HMS.Web/Areas/PCARE/Models/PrescriptionModel.cs` (added `AdmissionId`)
- `HMS.Web/Areas/PCARE/Views/Prescription/Add.cshtml` (hidden `AdmissionId` input)
