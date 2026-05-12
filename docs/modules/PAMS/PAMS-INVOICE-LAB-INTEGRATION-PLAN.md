# PAMS — 4 Journeys + Invoice + Lab Integration Plan

**Status:** SCHEMA LOCKED — pre-implementation (2026-05-12). Implementation in a fresh chat session.

This document locks the data-model and flow decisions for the next PAMS feature batch before any code is written, per the `feedback_lock_model_first` rule.

## 1. Four canonical admission journeys

The 4 journeys you named:

| # | Code | Label | Trigger / Source |
|---|------|-------|-------------------|
| 1 | `Direct` | Direct Admission | Walk-in, no prior request |
| 2 | `DoctorReferral` | Doctor Referral | Outside or in-house doctor refers patient |
| 3 | `Emergency` | Emergency | Patient arrives via ED |
| 4 | `PrePlanned` | Pre-Planned (Elective) | Scheduled surgery / package |

### 1.1 Schema decision

Add a **new enum** `HMS.Common/Enums/EnumAdmissionJourney.cs`:

```csharp
public enum EnumAdmissionJourney
{
    Direct = 0,
    DoctorReferral = 1,
    Emergency = 2,
    PrePlanned = 3
}
```

The existing `PatientAdmissionRequest.Source` (free-form string) and `PatientAdmission.AdmissionType` already capture similar intent. To avoid double-truth:
- `PatientAdmissionRequest.Source` keeps current "OPD / ED / Elective / Newborn / Transfer-In / Direct" strings — backward compatible.
- Add `PatientAdmission.Journey EnumAdmissionJourney?` (nullable) on **PatientAdmission**, populated when an admission is created via any flow. New column, nullable per `feedback_new_columns_nullable`.
- Map: ED → Emergency, Elective → PrePlanned, Direct → Direct, OPD/Referral inbox → DoctorReferral, anything else → Direct.

### 1.2 UI exposure

PamsDashboard gets 4 tiles (one per journey) showing today's count. The Active Admission unified page (see §4) shows a `Journey` badge.

---

## 2. PatientInvestigation — admission linkage

**Locked decision:** add a new nullable column. Do not repurpose `AppointmentId`.

```csharp
// HMS.Entities/Areas/PCARE/PatientInvestigation.cs
public Guid? AdmissionId { get; set; }
[ForeignKey(nameof(AdmissionId))]
public PatientAdmission Admission { get; set; }
```

**Why a new column?** Putting `PatientAdmission.Id` into `AppointmentId` would violate the existing FK to `Appointment` (the exact same class of bug that just crashed AdmissionChecklist today). Keeping `AppointmentId` for appointments and `AdmissionId` for admissions is the only safe shape. Both nullable; at most one populated.

**Migration:** `AddAdmissionIdToPatientInvestigation` (via `dotnet ef migrations add`, per `feedback_dotnet_ef_migrations`).

**Existing rows:** untouched (NULL).

---

## 3. Invoice + Lab alignment

**Locked entity:** reuse `HMS.Entities/Areas/PAMS/PatientChargeLine` + `PamsPatientCostEstimation`. No new invoice entity.

`PatientChargeLine` already has everything needed:
- `PatientAdmissionId` (FK to admission)
- `ChargeType` string — already documents Bed/Drug/Pharmacy/Procedure/Service/**Lab**/Imaging
- `MedicalServiceId` (FK to MedicalService, which holds the price)
- `ItemName`, `Quantity`, `UnitPrice`, `TotalAmount`, `ChargeDate`

### 3.1 Lab test → charge line flow

```
Operator selects LabTest in PAMS PreAdmissionWorkup
   ↓
LIS LabTest row has exactly one MedicalService (per LabTest.cs class comment)
   ↓
Service layer (new IPamsInvoiceService.AddLabTestChargeAsync) reads
LabTest → MedicalService.Price, inserts a PatientChargeLine with
ChargeType="Lab", MedicalServiceId set, UnitPrice from MedicalService.
   ↓
PatientInvestigation row is also written (AdmissionId set) so the
clinical record exists alongside the financial line.
```

### 3.2 Suggested lab tests

On the PreAdmissionWorkup page, show a "Suggested Lab Tests" panel that lists `LabTest` rows ordered by `SortOrder`, filtered by:
- The admission's `Department` (matched against `LabTest.LabDepartmentId` indirectly via LabDepartment naming) — best-effort.
- Common pre-op panels for elective surgery (CBC, BMP, PT/PTT, ECG) when `Journey == PrePlanned`.
- Trauma panel + type-and-screen for `Journey == Emergency`.

Selection writes a PatientChargeLine + PatientInvestigation row in one transaction.

### 3.3 Invoice view

New view `Areas/PAMS/Views/Invoice/Index.cshtml` rendered by a new `InvoiceController.Index(Guid admissionId)`:
- Header: admission + patient + journey badge
- Table of all `PatientChargeLine` rows for the admission, grouped by `ChargeType` (Lab section, Bed, Drug, etc.)
- Footer: subtotal, deposit (from FinancialClearance), balance
- Action: "Print" + "Mark Paid" (sets a flag on the cost estimation, doesn't move stages)

---

## 4. Consolidated "Active Admission" page

The existing `ActiveAdmissionController` already aggregates lab orders + samples + consultations + vitals (dummy data per memory `admission-lab-dummy` until LIS branch lands). After all 5 PAMS stages complete:

- Operator clicks final "Next: Active Admission" CTA on the Orientation page.
- ActiveAdmission view shows:
  - Patient header + journey badge
  - Vitals (from `AdmissionVital`)
  - Lab orders (from PatientInvestigation + PatientChargeLine, joined)
  - Consultations
  - Duty doctor + ward + bed
  - Invoice summary card with link to full invoice view

Duty doctor is captured during AdmissionGate as a checklist item (`assigned_doctor`) — schema sufficient via existing `PatientAdmission.DoctorId`.

Vitals are captured during the AdmissionVitals page (already exists).

---

## 5. Migration list (in order)

1. `AddJourneyToPatientAdmission` — nullable `Journey` column on `pcare_patient_admissions`.
2. `AddAdmissionIdToPatientInvestigation` — nullable `AdmissionId` FK column on `pcare_patient_investigations`.

Each runs via `dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web`.

---

## 6. Out of scope for this batch

- Real LIS integration (lab result entry) — owned by LIS branch.
- Real OPD invoice generation — accounts module handles that separately.
- Multi-currency / tax / discount rules on the invoice — flat unit price × qty only.
- Editing committed charge lines — append-only.

---

## 7. Open questions to resolve before coding

(none — all locked above; if implementation hits an ambiguity, re-open this doc.)

---

## 8. Touch list (estimated)

**Entities (2 changed, 1 new enum):**
- `HMS.Common/Enums/EnumAdmissionJourney.cs` (new)
- `HMS.Entities/Areas/PCARE/PatientAdmission.cs` (+1 nullable column)
- `HMS.Entities/Areas/PCARE/PatientInvestigation.cs` (+1 nullable column)

**Migrations:** 2 (above).

**Services:**
- New `IPamsInvoiceService` (`AddLabTestChargeAsync`, `GetLinesAsync`, `GetTotalsAsync`).
- Touch `PamsServices.cs` to add the impl.
- Touch `PreAdmissionWorkupService` to write `PatientInvestigation` alongside the lab order.

**Controllers (new):** `InvoiceController` (Index + Print).

**Controllers (touched):**
- `PreAdmissionWorkupController` — add `OrderLabTest(admissionId, labTestId)`.
- `PamsDashboardController` — add 4 journey-count tiles.
- `ActiveAdmissionController` — surface invoice link + journey badge.

**Views:**
- New `Areas/PAMS/Views/Invoice/Index.cshtml`
- Touch `Areas/PAMS/Views/PreAdmissionWorkup/Index.cshtml` (suggested labs card)
- Touch `Areas/PAMS/Views/ActiveAdmission/Index.cshtml` (invoice summary)
- Touch `Areas/PAMS/Views/PamsDashboard/Index.cshtml` (4 tiles)

---

## 9. Done criteria

- A new admission can be created with any of the 4 `EnumAdmissionJourney` values.
- Ordering a lab test on PreAdmissionWorkup writes exactly one `PatientInvestigation` row (with `AdmissionId`) **and** one `PatientChargeLine` row (with `ChargeType="Lab"`).
- Invoice page lists every charge line, grouped, totalled, and matches the sum of `PatientChargeLine.TotalAmount` for that admission.
- ActiveAdmission page renders journey badge + invoice link + all current sections.
- 5 stage pages still work as in this chat — manual handoff, Done buttons, Next CTA.
- No FK violations possible on stale GUIDs (already fixed in current chat for checklist; same guard pattern in new InvoiceController).
