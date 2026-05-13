# PAMS — Logic Documentation

**What this file is for:** every non-obvious design choice, business rule, integration point, and "why-not-the-other-way" decision in PAMS. Companion docs cover the data model ([DATABASE-DESIGN.md](DATABASE-DESIGN.md)), what is built vs. pending ([IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md)), and the user-facing demo flow ([USER-GUIDE.md](USER-GUIDE.md)).

---

## 1. The 4-Journey Model

| Journey | When used | Lab panel | Status badge color |
|---|---|---|---|
| **Direct** | Walk-in admission counter, no prior appointment | Minimal (basic CBC) | Grey |
| **DoctorReferral** | OPD doctor refers during consultation | CBC, RBS, Urine, Lipid | Blue |
| **Emergency** | EMERG disposition (AdmitWard / AdmitICU) | CBC, BS, Electrolyte, Creatinine, Cross-match, PT | Red |
| **PrePlanned** | Scheduled elective (surgery, chemo, delivery) | CBC, LFT, RFT, ECG, CXR, PT, PTT | Primary blue |

**Why this enum?** Different journeys drive different default lab panels, KPI tiles, dashboard counts, and lab-suggestion filters. `PatientAdmissionRequest.Source` (free-form string OPD/ED/Elective/…) is kept for backward compatibility; the new `PatientAdmission.Journey` enum is the canonical strong-typed switch.

**Mapping** when an admission is created from a request:
- `Source="ED"` → `Journey=Emergency`
- `Source="Elective"` → `Journey=PrePlanned`
- `Source="Direct"` → `Journey=Direct`
- `Source="OPD"` or in-house referral inbox → `Journey=DoctorReferral`
- Anything else → `Direct` (safe fallback)

---

## 2. The 5-Stage Workflow

```
Workup (0) → Financial (1) → Registration (2) → AdmissionGate (3) → Orientation (4)
```

| Stage | Controller | Done criteria |
|---|---|---|
| Workup | `PreAdmissionWorkupController` | All `PreAdmissionWorkup` rows for the request have `IsCleared = true` |
| Financial | `FinancialClearanceController` | `FinancialClearance.Status = "Cleared"` |
| Registration | `RegisterPatientController` | ACARE patient master complete + admission record drafted |
| AdmissionGate | `AdmissionChecklistController` | All `AdmissionChecklistItem` rows for stage `AdmissionGate` have `IsCleared = true` |
| Orientation | `PatientOrientationController` | `PatientOrientation.IsCompleted = true` AND `PatientAcknowledged = true` |

### 2.1 Stage Controller Pattern (uniform across all 5)
1. **Guard `admissionId`** — if missing in query string, render `_AdmissionPicker.cshtml`.
2. **Render the task panel** (`_PamsTaskPanel.cshtml`) showing stage progress.
3. **Provide "Done" buttons** that flip `AdmissionChecklistItem.IsCleared = true`.
4. **No cross-controller auto-redirect** — user can stop and resume any time.

This pattern keeps each stage independently testable and avoids the "where did the user go after I clicked Save?" UX problem.

---

## 3. Stage Skipping by Journey

Not all journeys go through all 5 stages in the same order:

- **Direct (walk-in)** — Workup can be skipped or minimal; Financial → Registration → AdmissionGate → Orientation.
- **DoctorReferral** — full sequence; Workup often partly pre-done in OPD.
- **Emergency** — Stages 1–3 may be **short-circuited** (workup done in ER, financial post-stabilization, registration auto-from-arrival). AdmissionGate seeded with ER-handoff items; Orientation bedside (family may sign if patient incapacitated).
- **PrePlanned** — full sequence with the largest Workup load; T-1 day confirmation call.

The stage data is always recorded; only the *order* and *who fills it* differs.

---

## 4. Why a Separate `AdmissionVital` (Not Reuse PCARE's `PatientVital`)

`pcare_vital_signs` is master data (vital types: BP, Pulse, etc.). `pcare_patient_vitals` (PatientVital) is per-row capture tied to appointments/prescriptions.

For **inpatient nursing rounds** (every ~4h, sometimes more), we need:
- Direct columns (`BPSystolic`, `BPDiastolic`, `Pulse`, `Temperature`…) not a join across master→value rows.
- Fast trend queries scoped to `PatientAdmissionId`, not joined with appointment-bound OPD vitals.
- Independent retention/archive policy.

So `pams_admission_vitals` denormalises BP/Pulse/RR/Temp/SpO2/Pain/GCS as direct columns, keyed by `PatientAdmissionId`.

**Temperature is stored in Fahrenheit** (98.6 = normal) to match the existing nursing UI norm in Bangladesh hospitals.

---

## 5. The PatientInvestigation Admission Link

### 5.1 The Decision (Option B, not Option C)

Three approaches were considered for binding inpatient lab/radiology orders to an admission:

| Option | Approach | Verdict |
|---|---|---|
| A | Stuff the admission GUID into `PatientInvestigation.AppointmentId` | **Rejected** — violates the existing FK to `Appointment`; crashed checklist when GUID didn't resolve. |
| B | Add a separate `AdmissionId Guid?` column on `PatientInvestigation` | **Adopted** — both `AppointmentId` and `AdmissionId` nullable; at most one populated. |
| C | New `LabOrder` hub entity bridging admissions/appointments/labs | **Deferred** — bigger refactor, not needed yet. |

### 5.2 The Shape

```csharp
// HMS.Entities/Areas/PCARE/PatientInvestigation.cs
public Guid? AppointmentId { get; set; }   // OPD-driven labs
public Guid? LabTestId { get; set; }       // LIS master
public Guid? AdmissionId { get; set; }     // ★ inpatient orders (Option B)
public PatientAdmission Admission { get; set; }
```

### 5.3 The Flow for Admission-Driven Lab Order

```
PAMS/PreAdmissionWorkup (or ActiveAdmission)
        │ click "Order & Bill" on a suggested lab
        ▼
INSERT pcare_patient_investigations
    PatientId      = admission.PatientId
    AdmissionId    = admission.Id        ◄── KEY
    AppointmentId  = NULL
    LabTestId      = the chosen lab test
    InvestigationHistory = clinical reason
        │
        ▼
INSERT pams_patient_charge_lines (same transaction)
    PatientAdmissionId = admission.Id
    ChargeType         = "Lab"
    MedicalServiceId   = labTest.MedicalServiceId
    ItemName           = labTest.Name
    UnitPrice          = labTest.MedicalService.Price
    Quantity           = 1
    TotalAmount        = UnitPrice
```

Clinical + financial rows are written **atomically** — they cannot drift.

### 5.4 Suggested Labs per Journey

`IPamsLabService.SuggestLabsForJourney(EnumAdmissionJourney journey)`:
- **Direct** — minimal (basic CBC). Walk-in stabilization first.
- **DoctorReferral** — per pre-existing OPD investigations.
- **Emergency** — typically already done in ER (skip the suggestion panel; show "Already-ordered" list instead).
- **PrePlanned** — full pre-op panel (CBC, BUN/Cr, LFT, coagulation, ECG, X-ray, blood group).

---

## 6. PatientChargeLine — The Billing Spine

Every chargeable event during admission writes exactly one `pams_patient_charge_lines` row keyed by `PatientAdmissionId`.

| Event | ChargeType | Linked FK |
|---|---|---|
| Daily bed | `Bed` | `RoomUnitId` (or `BedDefinition` denorm) |
| Drug administered | `Drug` | `MedicineInformationId` |
| Pharmacy dispense | `Pharmacy` | `MedicineInformationId` |
| Procedure performed | `Procedure` | `ProcedureId` |
| Service (X-ray, MRI…) | `Service` | `MedicalServiceId` |
| Lab test ordered | `Lab` | via `PatientInvestigation.LabTestId` |
| Imaging | `Imaging` | via `PatientInvestigation` (no LabTestId) |

### 6.1 Invoice Generation Logic

`IInvoiceService.GenerateForAdmission(admissionId)`:
1. Load `PatientAdmission` header.
2. Load all `PatientChargeLine` WHERE `PatientAdmissionId = X AND IsDeleted = 0`.
3. GROUP BY `ChargeType` → 7 subtotals.
4. Load `FinancialClearance` for deposit + insurance.
5. Compute:
   ```
   GrossTotal     = SUM(PatientChargeLine.TotalAmount)
   Discount       = PatientAdmission.DiscountAmount
   InsuranceCover = FinancialClearance.InsuranceCoverage
   NetTotal       = GrossTotal − Discount − InsuranceCover
   AmountPaid     = FinancialClearance.DepositAmount
   BalanceDue     = NetTotal − AmountPaid
   ```
6. Write back `PatientAdmission.TotalAmount = NetTotal`.
7. Render `Invoice/Index` with line items + summary.

### 6.2 Append-Only Charge Lines

A charge line is **never edited** once committed. Talking point for client demos: "Like a paper bill book — every entry is one row, no entry can be overwritten, full audit guarantee." This rule simplifies dispute resolution.

---

## 7. AdmissionNo Generation

Format: `yy + 7 + seq` (where `7` is the entity code for Admission).

```
GenerateNumberService.GetNext("Adm") → "25" + "7" + "000123" = 257000123
```

The same generator drives `PatientID` (different code), so an admission and a patient cannot share a number. Concurrency is guarded by the UoW; if two inserts race and DB-level dedupe is needed, we'll move to a SQL Server SEQUENCE — not needed yet.

Memory `project_admissionno_pattern` documents this convention; see also PCARE `GenerateNumberService`.

---

## 8. PAMS ↔ EMERG Handoff

When the ER doctor records `EdDisposition.Decision = AdmitWard | AdmitICU`:

1. **INSERT** `emerg_dispositions` row.
2. **INSERT** `emerg_admits` (`EdDispositionId` = above; `PatientAdmissionId` back-filled later).
3. **Cross-write** `pams_patient_admission_requests`:
   - `Source = "ED"`
   - `EmergencyArrivalId` = arrival GUID (FK back to EMERG)
   - `PatientId`, `DoctorId` = copied from disposition
   - `PipelineStatus = "Approved"` (no PAMS-side gate; ER decision is final)
   - `Journey = Emergency` (auto)
4. PAMS surfaces it on `EmergencyAdmissions/Index`.
5. Officer clicks Accept → admission header created → `EmergencyAdmit.PatientAdmissionId` back-filled.
6. KPI: `BedWaitMinutes` and `EdHoldMinutes` computed for ED→IPD pipeline.

---

## 9. PAMS ↔ PCARE

- **Header row lives in PCARE** (`pcare_patient_admissions`). Operationally owned by PAMS workflow. Reason: a discharged inpatient's history belongs in the clinical area, not the admission-ops area.
- `PatientInvestigation.AdmissionId` binds inpatient lab/radiology to the admission (§5).
- **MedicalService / Procedure / MedicineInformation** masters live in PCARE; PAMS `PatientChargeLine` FKs them.
- Doctor round → ActiveAdmission detail → green "Advice / Prescription" button opens existing PCARE `Prescription/Add?patientId=…&admissionId=…` form. Same screen used in OPD; the inpatient context is just a query string flag.

---

## 10. PAMS ↔ ACARE

- `PatientAdmissionRequest.PatientId` / `DoctorId` / `DepartmentId` are all ACARE FKs.
- Stage 3 (Registration) round-trips to ACARE when patient master is missing:
  - PAMS → ACARE `Registration/Add?returnUrl=...&prefillName=…&prefillMobile=…`
  - ACARE saves new patient → redirects back with `?newPatientId=<Guid>`
  - PAMS picks up the GUID and resumes admission.
- Memory `project_registration_returnurl` is the spec.

---

## 11. PAMS ↔ FACILITY

- `BedDefinition.RoomUnitId` → `facility_room_units` (the physical bed).
- `BedAllocation.RoomUnitId` → same.
- `PatientChargeLine.RoomUnitId` → same (so daily bed charges reference the exact physical bed).

Bed master is seeded via migration (`RoomUnit` rows pre-existing). If the bed dropdown is empty, the migration wasn't applied or seed wasn't run.

---

## 12. Controller / Service / Model Conventions

### 12.1 No Service Injection in Controllers
Per `feedback_no_service_in_controller` memory:
- Controllers `new XxxModel()`.
- `XxxModel` resolves services through Autofac in its constructor.
- This keeps controllers thin and avoids per-action DI noise.

### 12.2 Lightweight Services Bypass UoW
The 3 newer entities — `PreAdmissionWorkup` / `PatientOrientation` / `AdmissionVital` — use lightweight services that directly take repositories, bypassing the UnitOfWork pattern. Reason: they're single-table writes with no cross-entity transactional needs.

Memory `project_pams_new_entities` documents this.

### 12.3 Models Use the Same Service Resolution Across Areas
A `PatientAdmissionModel` may live in PCARE Areas/Models/, but it can still pull `IPatientChargeLineService` from PAMS — Autofac wires across areas.

---

## 13. Bug-Finder Tree

### 13.1 "Admission request not in PAMS queue"
- Check `PatientAdmissionRequest.PipelineStatus` — `Accepted` means it's already past intake, look downstream.
- `Source` filters: `EmergencyAdmissions` only shows `Source="ED"`.

### 13.2 "Stage button disabled / can't proceed"
- Each stage checks previous-stage Done criteria (§2).
- Open `_PamsTaskPanel` to see which checklist row is still red.

### 13.3 "AdmissionNo wrong format"
- `GenerateNumberService.GetNext("Adm")` — Adm code = 7 (§7).
- If duplicates: UoW concurrency guard regressed.

### 13.4 "Bed shows occupied but patient discharged"
- `pams_bed_allocations.VacatedAt IS NULL && Status = "Active"` → discharge didn't release bed.
- Fix: update VacatedAt + Status="Vacated"; also flip `BedDefinition.BedStatus = "Vacant"`.

### 13.5 "Invoice missing lab charges"
- `PatientChargeLine` rows missing for `ChargeType="Lab"`? `PatientInvestigation.AdmissionId` is the join key — if NULL, the lab was OPD-bound not admission-bound.

### 13.6 "PatientInvestigation linked to wrong admission"
- Must set `AdmissionId` at insert time. Setting `AppointmentId` to an admission GUID = FK violation (this is the bug that drove Option B in §5).

### 13.7 "ER patient stuck in PAMS pending"
- `Source="ED"` row exists?
- `EmergencyArrivalId` populated?
- `PipelineStatus="Approved"` (ER auto-sets)?
- Repository filter on EmergencyAdmissions list excluding it?

### 13.8 "Stage page redirects to picker"
- `admissionId` not in query string. Pass it via `Url.Action("Index", "FinancialClearance", new { admissionId = X })`.

### 13.9 "FinancialClearance.Status stuck on Pending"
- `Pending-Insurance` = waiting for insurer (legitimate hold).
- `Pending` without insurance flag = cashier didn't tick Cleared.

### 13.10 "Workup uncleared after result entered"
- `IsCleared` is independent of `Status="Completed"`. Doctor must explicitly clear (review + sign).

### 13.11 "Orientation IsCompleted but PatientAcknowledged false"
- Both required for JCI compliance. If patient incapacitated, family attendant signs and Acknowledged is still ticked.

### 13.12 "Charges duplicated"
- Each chargeable event = one `PatientChargeLine`. Duplicates → calling service double-fires (e.g., form submit twice). Dedupe by `(PatientAdmissionId, MedicineInformationId, ChargeDate, ChargeType)`.

### 13.13 "Journey null on admission"
- Nullable column; legacy rows pre-migration have NULL.
- Fix: Edit admission and pick Journey.

### 13.14 "Checklist seed empty for new admission"
- `IAdmissionChecklistService.SeedFor(admissionId)` should fire on admission create. If empty, call it manually.
- Canonical ItemKey values: see git history `PAMS-CHECKLIST-ITEM-KEYS.md` (now folded into this doc).

### 13.15 "BedDefinition dropdown empty when allocating"
- Repository filters `BedStatus="Vacant" AND IsActive=true`.
- If bed master not seeded → run `SeedPamsController/Index`.

### 13.16 "Lab suggestion panel empty"
- `IPamsLabService.SuggestLabsForJourney(journey)` requires `Journey` set on the admission. If null → no suggestions.

### 13.17 "Discharge happens but TotalAmount = 0"
- `InvoiceService.GenerateForAdmission` writes `PatientAdmission.TotalAmount`. If 0 → no charge lines OR generator failed silently. Check Serilog.

### 13.18 "Transfer leaves two beds occupied"
- Old `BedAllocation` should be `Status="Transferred" + VacatedAt=now`; new one `Status="Active"`. If both Active → transfer service didn't close old row first.

---

## 14. Glossary

| Term | Meaning |
|---|---|
| **PAMS** | Patient Admission Management System |
| **AdmissionNo** | `yy + 7 + seq` (e.g. 257000123) — via `GenerateNumberService` (Adm = 7) |
| **Journey** | One of Direct / DoctorReferral / Emergency / PrePlanned |
| **PAMS Stage** | One of Workup / Financial / Registration / AdmissionGate / Orientation |
| **AdmissionRequest** | Intake row in `pams_patient_admission_requests` (pre-admission) |
| **PatientAdmission** | Header row in `pcare_patient_admissions` (post-acceptance) |
| **PatientChargeLine** | One billable event — Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging |
| **PatientCostEstimation** | Pre-admission estimate (cost-template-driven) |
| **AdmissionGate** | Final go/no-go before bed allocation |
| **Orientation** | Ward introduction (JCI PFR.2) |
| **AdmissionVital** | Nursing-round vitals (separate from OPD `PatientVital`) |
| **PipelineStatus** | Modern intake state — Pending / Accepted / Rejected |
| **Source** | OPD / ED / Elective / Newborn / Transfer-In / Direct (free-form, backward-compat) |
| **JCI PFR.2** | Joint Commission International — Patient & Family Rights orientation standard |
| **AuditableEntity** | Base class — Id Guid + audit fields + IsActive + IsDeleted |
