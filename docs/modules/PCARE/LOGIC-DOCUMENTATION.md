# PCARE — Logic Documentation

**What this file is for:** the non-obvious decisions, business rules, and integration logic in the PCARE (OPD / Consultation) module. Companion docs: [DATABASE-DESIGN.md](DATABASE-DESIGN.md) for schema, [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md) for build state, [USER-GUIDE.md](USER-GUIDE.md) for the user manual.

---

## 1. The OPD Visit Loop (canonical)

```
1. Patient registered (ACARE)              → has PatientId
2. Appointment booked (ACARE)              → Status=Confirmed
3. Cashier collects fee                    → Invoice (ACARE/PAMS)
4. Patient arrives at chamber:
   a. Nurse opens NurseQuickEntry          → vitals + chief complaint
   b. Doctor opens DoctorConsultation desk
   c. Click pending row                    → Status=Ongoing
5. PatientChartView:
   a. Doctor adds Complaints, Vitals (auto-pulled from NurseQuickEntry),
      Diseases, Allergies, DiagnosisTests, Procedures, Medicines, Investigations
   b. Save                                  → Prescription + all children in one UoW
   c. NextFollowUp date set if needed
6. Doctor finalises                        → Appointment.Status=Completed
7. Print prescription
8. If lab requested → PatientInvestigation with LabTestId → LIS picks up
9. If radiology requested → PatientInvestigation without LabTestId → Radiology queue
```

The whole loop is **two pages** — DoctorConsultation desk and PatientChart. Everything else hangs off PatientChart sections.

---

## 2. Transactional Prescription Save

`IPrescriptionUnitOfWork.CompleteAsync()` wraps:

1. `Prescription` header
2. N × `PatientMedicine`
3. N × `PatientComplaint`
4. N × `PatientVital`
5. N × `PatientDisease`
6. N × `PatientAllergy`
7. N × `PatientDiagnosisTest`
8. N × `PatientProcedure`
9. N × `PatientInvestigation`

Single transaction → either all saved or all rolled back. Audit fields (`CreatedBy`, `LastModifiedBy`) come from `ICurrentUserService`.

**Why one big UoW?** A prescription is a single clinical event. If the medicine list saves but the diagnosis fails, the patient walks out with an incomplete record — worse than no record. All-or-nothing.

---

## 3. Doctor Consultation Desk — Bucketing Logic

File: `HMS.Web/Areas/PCARE/Views/Consultation/DoctorConsultation.cshtml` (lines 18-40)

```csharp
Func<Appointment, DateTime?> apptDateTime = a =>
    a.AppointmentDate.HasValue && a.AppointmentStartTime.HasValue
        ? a.AppointmentDate.Value.Add(a.AppointmentStartTime.Value)
        : (DateTime?)null;

pendingList = items where Status ∈ {Confirmed, Ongoing} AND apptDateTime >= Now
              .OrderBy(apptDateTime)
doneList    = items where Status == Completed
              .OrderByDescending(apptDateTime)
missedList  = items where Status ∈ {Confirmed, Ongoing} AND apptDateTime < Now
              .OrderByDescending(apptDateTime)
```

### Edge cases
- **`apptDateTime == null`** — appointment row exists but has no date/time. Falls out of all 3 buckets (silent skip). This is a data bug (booking row incomplete).
- **First pending row** gets the blue "Next" pulsing badge: `isNext = col.Key == "pending" && sl == 1`.
- **Stats strip counts** are per-page (in-memory list counts), not server totals. Known limitation — for true total use `pagedListData.TotalItemCount`.

### Why a patient might "go missing" from Pending
- Status not in {Confirmed, Ongoing} (e.g., Cancelled)
- `apptDateTime` null
- DoctorId mismatch (wrong doctor's list)
- Date filter set to a different day
- Pagination cut-off
- Soft-deleted (`IsDeleted = 1` / `IsActive = 0`)

---

## 4. NurseQuickEntry — Pre-doctor capture

Nurse can save vitals + complaint **before** the doctor opens PatientChart. The flow:

```
Nurse saves NurseQuickEntry
    │
    ▼
INSERT pcare_nurse_quick_entries (PatientId, AppointmentId)
INSERT pcare_patient_vitals (PatientId, VitalSignId, Value,
                             NurseQuickEntryId = <new>,
                             PrescriptionId = NULL)
INSERT pcare_patient_complaints (PatientId, Remarks,
                                 NurseQuickEntryId = <new>,
                                 PrescriptionId = NULL)
```

When the doctor opens PatientChart, `PrescriptionModel` loads vitals/complaints where:
- `PatientId = current`
- `NurseQuickEntryId IS NOT NULL`
- `PrescriptionId IS NULL` (nurse capture, not yet attached to a Rx)

On Save, those rows are updated with the new `PrescriptionId` — they're "claimed" by the prescription.

**If nurse vitals don't show on doctor screen:** check that `NurseQuickEntryId` is set on the vital rows. If they have `PrescriptionId` already, they were claimed by a previous Rx.

---

## 5. The PatientInvestigation Admission Link (the FK trap)

### 5.1 The Problem

Original schema had `PatientInvestigation.AppointmentId Guid? → Appointment`. When inpatient labs were added, the temptation was: "Just put the admission GUID in `AppointmentId`."

That fails. The FK constraint requires `AppointmentId` to resolve to a real `Appointment` row. An admission GUID won't. The exact bug surfaced in admission checklist work: passing an admission GUID into an `AppointmentId` slot caused FK violation on save.

### 5.2 The Fix (Option B)

Add a **separate nullable** `AdmissionId` FK:

```csharp
public Guid? AppointmentId { get; set; }
[ForeignKey(nameof(AppointmentId))]
public Appointment Appointment { get; set; }

public Guid? AdmissionId { get; set; }
[ForeignKey(nameof(AdmissionId))]
public PatientAdmission Admission { get; set; }
```

Both nullable. At most one populated.

- OPD-driven lab → `AppointmentId` set, `AdmissionId` NULL.
- Admission-driven lab → `AdmissionId` set, `AppointmentId` NULL.

The timeline query joins on either, depending on context.

### 5.3 Why Not Option C (LabOrder Hub)?

A "LabOrder" hub entity that fans out to admissions + appointments + labs is a bigger refactor. Option B is sufficient until lab volume warrants the hub. Memory `project_labresult_appointment_link` documents this trade-off explicitly.

---

## 6. PatientChart Timeline Display Order

`PatientChartDisplayOrder` is **per-user**. Same patient, two doctors → can see different column orders.

Why? Different specialists care about different things:
- Cardiologist wants Vitals + Diagnoses + Medicines top
- Surgeon wants Procedures + Allergies + Investigations top
- GP wants Complaints + Medicines top

Schema:
- `PatientChartDisplayOrder` has `UserId`, `ColumnName`, `IsVisible`, `SortOrder`.
- On chart open, model loads the user's preferences; falls back to system default if missing.

**If a column is "missing":** data still exists; check `PatientChartDisplayOrder` for `IsVisible = false`.

---

## 7. Lab Order Bridge (PCARE → LIS)

```
Doctor adds investigation row with LabTestId
        ↓
INSERT pcare_patient_investigations (LabTestId set)
        ↓
LIS module reads new orders by LabTestId
        ↓
Sample collection → result entry → pcare_lab_results
        ↓
PCARE displays result on PatientChart timeline via LabResult reference
```

- `LabTestId IS NULL` → it's a Radiology order, not a Lab. Radiology module reads same table, filtered by `LabTestId IS NULL`.
- `AdmissionId` set → inpatient order; PAMS sees it too.
- `AppointmentId` set → OPD order.

`LabResult` lives in PCARE as a reference snapshot. LIS writes the canonical result; PCARE just displays it. Until the LIS branch lands, the result display is shimmed/dummy in PAMS (memory `project_admission_lab_dummy`).

---

## 8. PatientAdmission — header lives here, workflow doesn't

`PatientAdmission` (the inpatient header row) is in **PCARE**, but the **5-stage admission workflow** is in PAMS:
- Workup → PAMS `PreAdmissionWorkup`
- Financial → PAMS `FinancialClearance`
- Registration → PAMS `RegisterPatientController` (rounds-trips to ACARE)
- AdmissionGate → PAMS `AdmissionChecklistItem`
- Orientation → PAMS `PatientOrientation`

**Why this split?** Inpatient clinical record (prescriptions, vitals, lab results during stay) belongs in the clinical area (PCARE), so a discharged patient's history is queryable as one timeline. The operational workflow (intake → financial → bed) is a different concern and lives in PAMS.

In practice: PAMS creates / updates the `PatientAdmission` row; PCARE clinical entities (Prescription, PatientInvestigation, etc.) attach to it via `AdmissionId` or `PatientAdmissionId`.

`AdmissionNo` is generated in PCARE via `GenerateNumberService.GetNext("Adm")` → `yy + 7 + seq` (matches PatientID generator's format — same generator, different code).

---

## 9. The `Confirmed → Ongoing → Completed` State

Doctor desk shows three buckets driven by `Appointment.Status` (ACARE-owned enum). PCARE doesn't write Status directly — clicking PatientChart from the Pending row transitions to `Ongoing` via an ACARE service call; saving the prescription via `IPrescriptionService` triggers the transition to `Completed`.

This keeps appointment state machine in ACARE (its home) while PCARE drives the transitions through the consultation lifecycle.

---

## 10. Controller/Model Convention — No Service Injection in Controllers

Per memory `feedback_no_service_in_controller`:

```csharp
// WRONG
public class FooController : Controller {
    private readonly IFooService _service;
    public FooController(IFooService service) { _service = service; }
}

// RIGHT
public class FooController : Controller {
    public IActionResult Index() {
        var model = new FooModel();  // model resolves services via Autofac in its ctor
        return View(model);
    }
}
```

This keeps controllers thin and avoids per-action DI noise. Every PCARE controller follows this pattern.

---

## 11. Bug-Finder Tree

### 11.1 "Patient not showing in Doctor Consultation Desk"

```
Is appointment for the correct doctor + date?
├─ NO → fix DoctorId / AppointmentDate filter
└─ YES
   ├─ Status in {Confirmed, Ongoing, Completed}?
   │   ├─ Pending / Cancelled / NoShow → won't show (by design)
   │   └─ YES → continue
   ├─ AppointmentDate + AppointmentStartTime both set?
   │   └─ apptDateTime null → falls out of all buckets (silent skip!)
   ├─ Paged out? (URL ?page=, PageSize)
   └─ Soft-deleted? (IsDeleted=1 / IsActive=0)
```

### 11.2 "Stats strip count looks wrong"
- Counts are per-page in-memory list counts, not totals — by design.
- For server totals use `pagedListData.TotalItemCount` (not currently surfaced).

### 11.3 "Prescription saved but Medicines missing"
- Form post must use `[index]` syntax for model binder to capture the list.
- Check `Prescription_<date>.log` (Serilog) for SaveChanges error.
- `IPrescriptionUnitOfWork.CompleteAsync` should INSERT children — if children missing, UoW commit ran but children weren't passed in.

### 11.4 "Lab order placed but LIS doesn't see it"
- `LabTestId` must be NOT NULL.
- If NULL → it's a radiology order, not a lab.

### 11.5 "Admission lab doesn't appear on inpatient timeline"
- `PatientInvestigation.AdmissionId` must be set at insert time.
- If NULL → it's an OPD order; timeline query must filter by `AdmissionId OR AppointmentId`.
- Per code comment: *"Admission link — separate from AppointmentId so the existing Appointment FK can't be violated by passing an admission GUID."*

### 11.6 "Vitals captured by nurse not visible to doctor"
- `NurseQuickEntry` row exists?
- `PatientVital` rows have `NurseQuickEntryId` set + `PrescriptionId` NULL?
- Doctor model loads vitals filtered by `(PatientId, NurseQuickEntryId NOT NULL, PrescriptionId NULL)`.

### 11.7 "AdmissionNo duplicate or wrong format"
- Format: `yy + 7 + seq` (Adm code = 7).
- `GenerateNumberService.GetNext("Adm")` — UoW concurrency guard.
- If duplicates → concurrency guard regressed.

### 11.8 "Master data dropdown empty"
- Each entity has `IsActive` + `IsDeleted`. Repos filter to active.
- Seed via `SeedController` if missing.

### 11.9 "Patient chart timeline missing items"
- `PatientChartDisplayOrder` per-user controls column visibility. Disabled column = data hidden, not deleted.

### 11.10 "PatientAdmission.Journey is null"
- Nullable column (memory `feedback_new_columns_nullable`). Legacy rows pre-migration have NULL.
- Fix via PAMS workflow re-classify or PCARE `PatientAdmission/Edit`.

---

## 12. Cross-area Map

| Linkage | Direction | Mechanism |
|---|---|---|
| Patient / Appointment / Doctor master | ACARE → PCARE | Guid FK on every clinical entity |
| Lab order | PCARE → LIS | `PatientInvestigation.LabTestId` |
| Lab result | LIS → PCARE | `LabResult` entity (read-through) |
| Admission header row | PCARE owns it; PAMS workflow operates | `PatientAdmission` |
| Admission-driven lab/radiology | PCARE → PAMS context | `PatientInvestigation.AdmissionId` |
| Vital master | PCARE → EMERG | `TriageVital.VitalSignId` → `pcare_vital_signs` |
| Service / Procedure / Medicine master | PCARE → PAMS billing | `PatientChargeLine.MedicalServiceId / ProcedureId / MedicineInformationId` |

---

## 13. Glossary

| Term | Meaning |
|---|---|
| **PCARE** | Patient Care — OPD clinical core |
| **OPD** | Out-Patient Department |
| **IPD** | In-Patient Department |
| **Prescription** | Header row tying medicines + complaints + vitals + … to a patient + appointment |
| **PatientChart** | Live consultation page (Prescription/PatientChartView) |
| **NurseQuickEntry** | Pre-doctor vitals/complaint capture by nurse |
| **AdmissionNo** | `yy + 7 + seq` (e.g. 257000123), via `GenerateNumberService` |
| **Journey** | Direct / DoctorReferral / Emergency / PrePlanned — drives PAMS workflow |
| **EnumAppointmentStatus** | Confirmed → Ongoing → Completed (+ Cancelled, NoShow) |
| **EnumAdmissionStatus** | Admitted, Discharged, Transferred, Cancelled, Deceased, Referred |
| **LIS** | Lab Information System |
| **ACARE** | Appointment + Patient master area |
| **PAMS** | Patient Admission Management System |
| **EMERG** | Emergency Department |
| **UoW** | Unit of Work — transactional repository bundle |
| **AuditableEntity** | Base class — Id Guid + audit + IsActive + IsDeleted |
