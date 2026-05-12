# PAMS — Complete Module Implementation Plan

## Context

PAMS (Patient Admission Management) is the natural successor to the just-completed EMERG module — it receives every "Admit" handoff from `/EMERG/EdDisposition` and is the gate between outpatient ([ACARE](docs/modules/ACARE.md)) and inpatient ([PCARE](docs/modules/PCARE.md) inpatient + [WBM](docs/modules/WBM.md)) life. The module is currently **~25% complete**: 18 entities sit in `HMS.Entities/Areas/PAMS/` but **none are mapped in DbContext, zero repositories or services exist**, **13 of 22 controllers are stubs**, and there is no seed model. The existing 9 wired controllers cover only master data (AdmissionType, BedDefinition, Drug, NursingCarePlan, PatientAdmissionRequest, PatientCostEstimation, ReferralHospital, RiskPredictor, Sterilization). The workflow-critical screens (PamsDashboard, EmergencyAdmissions, FinancialClearance, AdmissionChecklist, RegisterPatient, ActiveAdmission, CurrentInpatients, WaitingList, Cancellations, PreAdmissionWorkup, PatientOrientation, PlannedAdmissions, PamsReports) are stubs.

The goal is to mirror the EMERG approach: build the data layer first, wire each stub controller + page model, replace mock data in existing rich-design views with live `@Model.X` bindings (no visual design changes), and stitch the cross-screen workflow with `?admissionId=`/`?requestId=` redirects.

## Architecture decisions (confirmed)

- **Central admission record:** [PCARE.PatientAdmission](HMS.Entities/Areas/PCARE/PatientAdmission.cs). It already has the full stack (entity + repo + UoW + service + DI), is referenced by [EMERG.EmergencyAdmit](HMS.Entities/Areas/EMERG/EmergencyAdmit.cs) via `PatientAdmissionId`, and is the canonical state for any admitted patient. **All PAMS workflow tables FK to `PatientAdmissionId`** — no new central PAMS entity.
- **Physical bed:** [FACILITY.RoomUnit](HMS.Entities/Areas/FACILITY/RoomUnit.cs). PAMS.BedDefinition stays as a class/amenities catalog only (gender restriction, isolation-capable, daily charge, etc.) — actual occupancy tracked on RoomUnit.
- **Table prefix:** `pams_*`.
- **FK convention:** all nullable `Guid?` (per project rule: new columns on existing tables nullable; FKs nullable to allow the workflow to progress without requiring every parent to be set).
- **Configurations:** every entity gets an `IEntityTypeConfiguration<T>` under `HMS.Repository/Configurations/PAMS/` — DbContext only carries `builder.Entity<X>().ToTable("pams_*")` lines.
- **Services:** repositories and UoWs grouped by aggregate (one UoW per workflow cluster), services depend only on their UoW (never directly on `ApplicationDbContext`).

## Workflow shape

```
EMERG.EdDisposition (Admit*) ─┐
ACARE OPD referral            ├─► PAMS.PatientAdmissionRequest
PKGC elective package         │       ↓ (accept)
External transfer-in          │   PCARE.PatientAdmission ◄──── canonical record
                              │       ↓
                              ├─► PAMS.PreAdmissionWorkup ─► PAMS.FinancialClearance
                              │       ↓                          ↓ (cleared)
                              ├─► PAMS.RegisterPatient ─► PAMS.AdmissionChecklist
                              │       ↓ (all gates pass)
                              ├─► FACILITY.RoomUnit (bed move) ─► PAMS.PatientOrientation
                              │       ↓
                              └─► PAMS.ActiveAdmission ─► /PCARE/PatientChart (clinical)
                                      │
                                      ├─► WaitingList (when no bed)
                                      ├─► Cancellation (no-show / clinical / financial)
                                      └─► Discharge → /ACARE/Invoice
```

---

## Phase 0 — Data layer foundation

### 0.1 Refine existing PAMS entities

The 18 existing entities need cleanup before they can be mapped. Several use legacy `int Id` overrides and string-typed FKs:

- **[HMS.Entities/Areas/PAMS/PatientAdmissionRequest.cs](HMS.Entities/Areas/PAMS/PatientAdmissionRequest.cs)** — replace string Department/Doctor/AdmissionType with `Guid? PatientId` (FK ACARE.Patient), `Guid? DoctorId` (FK ACARE.Doctor), `Guid? AdmissionTypeId` (FK PAMS.AdmissionType), `Guid? DepartmentId` (FK ACARE.Department). Add `Guid? EmergencyArrivalId` (FK EMERG.EmergencyArrival, nullable — only set when source = ED). Keep cache string fields. Add `Source` enum: OPD/ED/Elective/Newborn/Transfer-In/Direct. Add `Status` enum: Pending/Accepted/Rejected.
- **[HMS.Entities/Areas/PAMS/BedDefinition.cs](HMS.Entities/Areas/PAMS/BedDefinition.cs)** — keep as a master, add `Guid? RoomUnitId` (FK FACILITY.RoomUnit) so a BedDefinition row can be optionally bound to a real bed. Replace string Department with `Guid? DepartmentId` FK.
- **[HMS.Entities/Areas/PAMS/AdmissionType.cs](HMS.Entities/Areas/PAMS/AdmissionType.cs)** — already clean, keep.
- **[HMS.Entities/Areas/PAMS/RiskPredictor.cs](HMS.Entities/Areas/PAMS/RiskPredictor.cs)**, **ReferralHospital.cs** — already clean, keep.
- **NursingCarePlan + 4 sub-entities (PatientProblem, ExpectedOutcome, NursingIntervention, NursingInstruction)** — **collapse** the 4 sub-entities into a single `NursingCarePlanItem` table with `ItemType` discriminator (Problem/Outcome/Intervention/Instruction) + `Guid? ParentItemId` for hierarchy (Outcome→Problem, Intervention→Outcome, etc). Delete the 4 legacy sub-entity classes. Keep `NursingCarePlan` as the header. Use `Guid` Id from `AuditableEntity` (drop legacy `int Id` overrides).
- **PatientCostEstimation** — remove `int PatientCostEstimationId`/`int PatientId` legacy keys; convert to `Guid`. FK to PCARE.PatientAdmission via `Guid? PatientAdmissionId` so an estimate can attach to an admission. PatientId stays as `Guid? PatientId` FK to ACARE.Patient.
- **🔧 Consolidate 5 charge tables → 1 `PatientChargeLine` table.** The legacy `PatientBedCharge`, `PatientDrugCharge`, `PatientPharmacyCharge`, `PatientProcedureCharge`, `PatientServiceCharge` entities are all the same shape (line item + amount + FK to estimation). Delete those 5 entities; replace with **one** `PatientChargeLine` entity:
  ```
  PatientChargeLine : AuditableEntity
  ┣ Guid? PatientCostEstimationId   (FK estimate)
  ┣ Guid? PatientAdmissionId        (FK admission — line attached during stay)
  ┣ Guid? PatientId                 (FK ACARE.Patient — denormalized for reporting)
  ┣ string ChargeType               (Bed | Drug | Pharmacy | Procedure | Service | Lab | Imaging)
  ┣ Guid? RoomUnitId / DrugId / MedicineInformationId / ProcedureId / MedicalServiceId  — optional FK to the source master, only one populated based on ChargeType
  ┣ string ItemName                 (cache from source master)
  ┣ int Quantity, decimal UnitPrice, decimal TotalAmount
  ┣ DateTime ChargeDate
  ┗ string Notes
  ```
  This drops 4 tables, makes reporting (group by ChargeType) trivial, and lets a single screen render any charge type. Existing master tables (Drug, MedicineInformation, Procedure, MedicalService, RoomUnit) provide the catalog — `PatientChargeLine` only stores quantity/price/timing.
- **PatientSterilization, Sterilization** — convert `int` legacy FKs to `Guid`.

### 0.2 New entities

These do not exist yet and are required for the workflow. **Aggressively normalized** — 4 checklist-shaped tables collapse into 1 generic `AdmissionChecklistItem`, and the 4 nursing sub-entities collapse into 1 `NursingCarePlanItem`. Net new entities = 7 instead of 10.

| New entity | Purpose | Key FKs / columns |
|---|---|---|
| `FinancialClearance` | Per-admission deposit/insurance gate | `PatientAdmissionId`, `PatientId`, captured-by user, `EstimateAmount`, `DepositAmount`, `InsuranceCoverage`, `Status` (Pending/Cleared/Pending-Insurance/Waived) |
| **`AdmissionChecklistItem`** (replaces `AdmissionChecklist`, `PreAdmissionWorkup`, `PatientOrientation`, `RegistrationVerification`) | Generic per-admission gate row — one row per item across every stage of the pipeline | `PatientAdmissionId` (or `PatientAdmissionRequestId` for pre-acceptance items), `Stage` enum (Workup / Financial / Registration / AdmissionGate / Orientation), `ItemKey` (e.g. `labs_ordered`, `wristband_printed`, `topic_visiting_hours`), `IsCleared`, `ClearedAt`, `ClearedByUserId`, `IntValue` (wristband copies), `Notes` |
| `BedAllocation` | Tracks which RoomUnit a PatientAdmission occupies + history | `PatientAdmissionId`, `RoomUnitId` (FK FACILITY), `BedDefinitionId` (FK PAMS), `AllocatedAt`, `VacatedAt`, `Status` |
| `WaitingListEntry` | Queue with auto-promote | `PatientAdmissionRequestId`, `RequiredBedClass`, `ClinicalPriority` (1-5), `JoinedAt`, `PromotedAt`, `Status` (Waiting/Promoted/Cancelled) |
| `AdmissionCancellation` | Cancellation with reason | `PatientAdmissionRequestId` or `PatientAdmissionId`, `Reason` (No-show/Clinical/Financial/Personal), `RefundIssued`, `CancelledAt`, `CancelledByUserId` |
| `RiskScore` | Per-admission instance of a `RiskPredictor` template | `PatientAdmissionId`, `RiskPredictorId`, `Score`, `Category`, `RecordedAt` |
| **`NursingCarePlanItem`** (replaces `PatientProblem`, `ExpectedOutcome`, `NursingIntervention`, `NursingInstruction`) | Generic care-plan child row | `NursingCarePlanId`, `ItemType` enum (Problem / Outcome / Intervention / Instruction), `Guid? ParentItemId` (self-FK for hierarchy), `Text`, `Order` |

Define a static `ChecklistItemKeys` constants class (`HMS.Common`) listing every supported `ItemKey` per stage — keeps typo risk down across the pipeline screens.

### 0.3 DbContext + Configurations

- Add DbSets to [HMS.Repository/ApplicationDbContext.cs](HMS.Repository/ApplicationDbContext.cs) for every PAMS entity (existing + new).
- Add ToTable mappings under a new `// PAMS (Patient Admission)` block — table-name only:
  ```csharp
  // ── Admission spine
  builder.Entity<PatientAdmissionRequest>().ToTable("pams_admission_requests");
  builder.Entity<AdmissionType>().ToTable("pams_admission_types");
  builder.Entity<FinancialClearance>().ToTable("pams_financial_clearances");
  builder.Entity<AdmissionChecklistItem>().ToTable("pams_admission_checklist_items"); // generic — Stage discriminator
  builder.Entity<AdmissionCancellation>().ToTable("pams_cancellations");

  // ── Bed
  builder.Entity<BedDefinition>().ToTable("pams_bed_definitions");
  builder.Entity<BedAllocation>().ToTable("pams_bed_allocations");
  builder.Entity<WaitingListEntry>().ToTable("pams_waiting_list");

  // ── Nursing care plan (header + generic items)
  builder.Entity<NursingCarePlan>().ToTable("pams_nursing_care_plans");
  builder.Entity<NursingCarePlanItem>().ToTable("pams_nursing_care_plan_items"); // ItemType discriminator

  // ── Risk + referral
  builder.Entity<RiskPredictor>().ToTable("pams_risk_predictors");
  builder.Entity<RiskScore>().ToTable("pams_risk_scores");
  builder.Entity<ReferralHospital>().ToTable("pams_referral_hospitals");

  // ── Charges + sterilization
  builder.Entity<PatientCostEstimation>().ToTable("pams_cost_estimations");
  builder.Entity<PatientChargeLine>().ToTable("pams_charge_lines"); // ChargeType discriminator
  builder.Entity<PatientSterilization>().ToTable("pams_sterilizations");
  builder.Entity<Sterilization>().ToTable("pams_sterilization_items");
  // ── 16 tables total (down from 23 — checklist family 4→1, nursing tree 5→2)
  ```
- Create `IEntityTypeConfiguration<T>` files under `HMS.Repository/Configurations/PAMS/` — one per entity, declaring all FK relationships with `OnDelete(DeleteBehavior.Restrict)`. Apply via existing `ApplyConfigurationsFromAssembly` (already in the OnModelCreating).

### 0.4 Repositories + UoWs (grouped)

Follow the pattern from `HMS.Repository/Areas/EMERG/EmergencyWorkflowRepositories.cs`. Group repositories by aggregate so we end up with 4 UoWs instead of 27:

| UoW | Repositories |
|---|---|
| `IAdmissionPipelineUnitOfWork` | PatientAdmissionRequest, FinancialClearance, **AdmissionChecklistItem** (single repo serves all 5 stages), AdmissionCancellation |
| `IBedAllocationUnitOfWork` | BedAllocation, WaitingListEntry, BedDefinition |
| `INursingCarePlanUnitOfWork` | NursingCarePlan, **NursingCarePlanItem** (single repo serves Problem/Outcome/Intervention/Instruction) |
| `IPamsMasterDataUnitOfWork` | AdmissionType, RiskPredictor, RiskScore, ReferralHospital, PatientCostEstimation, PatientChargeLine, PatientSterilization, Sterilization |

All under `HMS.Repository/Areas/PAMS/` mirroring `HMS.Repository/Areas/EMERG/` layout.

### 0.5 Services

One service per entity (or grouped where logical), all under `HMS.Services/Areas/PAMS/`:

- `IPatientAdmissionRequestService` (CRUD + accept/reject + GetByEmergencyArrival)
- `IFinancialClearanceService` (per-admission GetOrCreate, Capture, Status updates)
- **`IAdmissionChecklistService`** — single service powers 4 screens (PreAdmissionWorkup, AdmissionChecklist, RegisterPatient, PatientOrientation) by filtering on `Stage`. Methods: `GetItems(admissionId, stage)`, `MarkCleared(admissionId, stage, itemKey, byUser)`, `IsStageComplete(admissionId, stage)`, `SeedItemsForStage(admissionId, stage)` (creates the canonical key set on first visit).
- `IBedAllocationService` (Allocate, Vacate, AutoMatch — returns top-3 RoomUnit candidates with fit score)
- `IWaitingListService` (Add, Promote, Cancel — promote engine on bed-free)
- `IAdmissionCancellationService`
- `IPamsDashboardService` (aggregates KPIs from across PAMS + PCARE)
- `IRiskScoreService`
- Existing master services: `IAdmissionTypeService` (already wired by AdmissionTypeController), `IBedDefinitionService`, `INursingCarePlanService`, `IPatientCostEstimationService`, `IReferralHospitalService`, `IRiskPredictorService`, `ISterilizationService`, `IDrugService` — these already have controllers wired; verify they have full stacks or fill the gaps.

### 0.6 DI registration

Add a new `// PAMS` block to [HMS.Web/Startup.cs](HMS.Web/Startup.cs) with all repositories, UoWs, and services as `AddTransient`.

### 0.7 Migration

Single migration `AddPamsModuleFlow` covering all the new tables + FK columns added to existing PAMS entities. Run:
```
dotnet ef migrations add AddPamsModuleFlow --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext
```

### 0.8 LIS bridge (dependency for inpatient lab ordering)

`/PAMS/ActiveAdmission` needs an "Order Lab" handoff for the flow **Order → Invoice (Paid or Due) → Sample collect → Result on chart**. Audit (2026-05) showed: LIS entities exist but `LabOrderController` is stub/mock; nothing in LIS or ACARE FKs to `PCARE.PatientAdmission`; there is a `Specimen` master but no per-collection instance entity.

**Alignment principle:** mirror the catalog/instance split already used elsewhere in the codebase (`BedDefinition` ↔ `BedAllocation`). Reuse existing `Invoice` + payment status for the "due on admission tab" case — no new payment mode.

**Schema additions (all FKs nullable per project rule):**

| File | Change |
|---|---|
| [HMS.Entities/Areas/LIS/LabOrder.cs](HMS.Entities/Areas/LIS/LabOrder.cs) | + `Guid? PatientAdmissionId` (FK PCARE.PatientAdmission) |
| [HMS.Entities/Areas/LIS/LabResult.cs](HMS.Entities/Areas/LIS/LabResult.cs) | + `Guid? PatientAdmissionId` |
| [HMS.Entities/Areas/PCARE/LabResult.cs](HMS.Entities/Areas/PCARE/LabResult.cs) | + `Guid? PatientAdmissionId` |
| [HMS.Entities/Areas/ACARE/Invoice.cs](HMS.Entities/Areas/ACARE/Invoice.cs) | + `Guid? PatientAdmissionId` (Due rows on this admission = the "admission tab"; settle at discharge) |
| **NEW** `HMS.Entities/Areas/LIS/LabOrderSample.cs` | One row per collected sample (instance, not catalog): `Guid? LabOrderId`, `Guid? SpecimenId` (FK existing LIS.Specimen), `Guid? PatientAdmissionId`, `string Barcode`, `DateTime? CollectedAt`, `Guid? CollectedByUserId`, `Status` (Pending/Collected/Rejected), `string RejectReason`. Table `lis_lab_order_samples`. |

**Out of scope (tracked, not built here):** wiring `LabOrderController` from mock to real DB is a LIS-module task — not bundled into the PAMS migration. PAMS Phase 3 only adds the deep-link; if the link lands on a stub screen, that is acceptable and surfaces the LIS work as a follow-up.

**Migration:** include the 4 FK columns + `lis_lab_order_samples` in `AddPamsModuleFlow` so PAMS ships with a single migration.

**Flow once LIS catches up:**
```
/PAMS/ActiveAdmission  ──Order Lab──►  /LIS/LabOrder/Add?patientId=…&admissionId=…
                                              │
                                              ▼
                                   ACARE.Invoice (Paid | Due → admission tab)
                                              │
                                              ▼
                                   LIS.LabOrderSample (Pending → Collected)
                                              │
                                              ▼
                                   PCARE.LabResult (PatientAdmissionId set)
                                              │
                                              ▼
                                   /PCARE/PatientChart shows result
                                              │
                                              ▼
                                   /ACARE/Invoice at discharge rolls up all Due rows
```

### 0.9 Seed

- New `HMS.Web/Areas/PAMS/Models/SeedModel.cs` — patterns lifted from `HMS.Web/Areas/EMERG/Models/SeedModel.cs`. FK lookups against existing patients/doctors/rooms — never type a string when an FK can resolve it.
  - SeedAdmissionTypeData (Elective/Emergency/Day-care/Transfer/Newborn)
  - SeedBedDefinitionData (linked to FACILITY.RoomUnit rows where they exist)
  - SeedReferralHospitalData
  - SeedRiskPredictorData
  - SeedAdmissionRequestData (creates 8-12 sample requests across all 6 sources, FK'd to real patients/doctors)
  - SeedPatientAdmissionData (creates ~10 PCARE.PatientAdmission records — accepted requests that have moved through workup)
  - SeedFinancialClearanceData (one per accepted admission)
  - SeedAdmissionChecklistItemData — single seeder fans out across all 5 stages (Workup, Financial, Registration, AdmissionGate, Orientation), reading `ChecklistItemKeys` constants
  - SeedWaitingListData, SeedCancellationData (a few each)
  - SeedNursingCarePlanData — header + `NursingCarePlanItem` rows (typed Problem/Outcome/Intervention/Instruction with ParentItemId chain)
- New `HMS.Web/Areas/PAMS/Controllers/SeedPamsController.cs` — mirrors [HMS.Web/Areas/EMERG/Controllers/SeedEmergencyController.cs](HMS.Web/Areas/EMERG/Controllers/SeedEmergencyController.cs); one POST per seeder.
- New `HMS.Web/Areas/PAMS/Views/SeedPams/Index.cshtml` — admin-only seed page (not a user-facing screen — visual design is fine to be utilitarian, matches the EMERG seed page style).

---

## Phase 1 — Workflow chain (admission pipeline)

For every screen below: keep the existing rich visual design intact, swap mock `<tbody>` rows for `@foreach` over real model data, add the patient/admission context strip at the top, wire the redirect to the next step.

### 1.1 PatientAdmissionRequest (already partially wired — extend)
**Files:** [HMS.Web/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs](HMS.Web/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs), [HMS.Web/Areas/PAMS/Views/PatientAdmissionRequest/Index.cshtml](HMS.Web/Areas/PAMS/Views/PatientAdmissionRequest/Index.cshtml)

- Add `Source` filter chips (OPD/ED/Elective/Newborn/Transfer-In).
- Add **Accept** action: creates a `PCARE.PatientAdmission` row with FK back to the request, redirects to `/PAMS/PreAdmissionWorkup?admissionId={newId}`.
- Add **Reject** action: marks request rejected with reason.
- Inbox: list rows joined to Patient + Doctor + AdmissionType (real FKs after Phase 0).

### 1.2 EmergencyAdmissions (REWRITE STUB)
**Files:** [HMS.Web/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs](HMS.Web/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs), `Models/EmergencyAdmissionsModel.cs` (new), [HMS.Web/Areas/PAMS/Views/EmergencyAdmissions/Index.cshtml](HMS.Web/Areas/PAMS/Views/EmergencyAdmissions/Index.cshtml)

- `Index(Guid? arrivalId, Guid? patientId)` — list active `EMERG.EmergencyAdmit` rows joined to PatientAdmission (which may still be null if not yet accepted), Patient, EmergencyArrival.
- POST `Accept(Guid emergencyAdmitId, Guid? roomUnitId)` — creates `PCARE.PatientAdmission`, sets `EmergencyAdmit.PatientAdmissionId` (FK already wired), creates `BedAllocation` if `roomUnitId` provided. Sets `EmergencyAdmit.TransferredAt`. Redirects to `/PAMS/AdmissionChecklist?admissionId={newId}`.
- Code Stretch banner — fires when ED hold > threshold (read from `EmergencyAdmit.EdHoldMinutes`).
- View: keep KPI strip and triage-color rows, swap mock list for real `Model.PendingAdmits`.

### 1.3 PreAdmissionWorkup (REWRITE STUB)
**Files:** Controller + `Models/PreAdmissionWorkupModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/PreAdmissionWorkup/Index.cshtml](HMS.Web/Areas/PAMS/Views/PreAdmissionWorkup/Index.cshtml)

- Two parallel checklists (Pre-Op Investigations + Documentation & Clearance).
- POST handlers to mark each item; on full clearance → redirect to `/PAMS/FinancialClearance?admissionId=…`.

### 1.4 FinancialClearance (REWRITE STUB)
**Files:** Controller + `Models/FinancialClearanceModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/FinancialClearance/Index.cshtml](HMS.Web/Areas/PAMS/Views/FinancialClearance/Index.cshtml)

- Estimate (pulled from `PatientCostEstimation` if present) vs insurance coverage vs deposit captured.
- POST `Capture(Guid admissionId, decimal amount, string mode, ...)` — payment records (mode = Cash/Card/bKash/Transfer). Currency capture — call out to ACC for actual ledger entry (out of scope for PAMS).
- On clearance → redirect to `/PAMS/RegisterPatient?admissionId=…`.

### 1.5 RegisterPatient (REWRITE STUB)
**Files:** Controller + `Models/RegisterPatientModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/RegisterPatient/Index.cshtml](HMS.Web/Areas/PAMS/Views/RegisterPatient/Index.cshtml)

- Identity verify (NID/MRN match). Wristband print form (3 copies — patient/chart/spare). Photo capture optional.
- Writes `AdmissionChecklistItem` rows with `Stage = Registration` (item keys: `identity_verified`, `wristband_printed` with `IntValue`=copy count, `photo_captured`, `companion_recorded`).
- On submit → redirect to `/PAMS/AdmissionChecklist?admissionId=…`.

### 1.6 AdmissionChecklist (REWRITE STUB)
**Files:** Controller + `Models/AdmissionChecklistModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/AdmissionChecklist/Index.cshtml](HMS.Web/Areas/PAMS/Views/AdmissionChecklist/Index.cshtml)

- 8-stage stepper UI already exists in the view. Wire each step to a POST that flips a flag on the `AdmissionChecklist` row.
- When all 8 cleared → bed move triggered (calls `BedAllocationService.Allocate`) → redirect to `/PAMS/PatientOrientation?admissionId=…`.

### 1.7 PatientOrientation (REWRITE STUB)
**Files:** Controller + `Models/PatientOrientationModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/PatientOrientation/Index.cshtml](HMS.Web/Areas/PAMS/Views/PatientOrientation/Index.cshtml)

- 11-topic checklist, mark each. WhatsApp send button (placeholder action).
- On complete → redirect to `/PAMS/ActiveAdmission?admissionId=…`.

### 1.8 ActiveAdmission (REWRITE STUB)
**Files:** Controller + `Models/ActiveAdmissionModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml](HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml)

- Snapshot of admission: patient, bed, attending doctor, financial summary, downstream-handoff status (clinical chart opened? OR booked? PHAR active?).
- Action buttons: **Open Clinical Chart** → `/PCARE/PatientChart?patientId=…`, **Order Lab** → `/LIS/LabOrder/Add?patientId=…&admissionId=…` (admission FK travels through LabOrder → invoice Due → sample → PCARE.LabResult; see 0.8), **Discharge** → starts discharge flow → `/ACARE/Invoice?patientId=…` (rolls up all Due invoices on this admission).

### 1.9 WaitingList (REWRITE STUB)
**Files:** Controller + `Models/WaitingListModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/WaitingList/Index.cshtml](HMS.Web/Areas/PAMS/Views/WaitingList/Index.cshtml)

- Queue list grouped by `RequiredBedClass`, sorted by `ClinicalPriority` then `JoinedAt`.
- POST `Allocate(Guid waitingId, Guid roomUnitId)` — creates `BedAllocation`, marks waiting entry promoted, redirects to `/PAMS/AdmissionChecklist?admissionId=…`.
- Auto-promote engine — service-side method called from `BedAllocationService.Vacate` when a bed frees up.

### 1.10 PamsCancellations (REWRITE STUB)
**Files:** Controller + `Models/PamsCancellationsModel.cs` (new) + view

- List of cancellations + filter by reason. POST `New` form to record a cancellation. Refund routing call (out of scope — TODO marker linking to ACC).

---

## Phase 2 — Operations & insights

### 2.1 PamsDashboard (REWRITE STUB)
**Files:** Controller + `Models/PamsDashboardModel.cs` (new) + [HMS.Web/Areas/PAMS/Views/PamsDashboard/Index.cshtml](HMS.Web/Areas/PAMS/Views/PamsDashboard/Index.cshtml)

KPIs from real data:
- Admissions today, pending requests, waiting list count, beds available (FACILITY.RoomUnit), deposits collected today, cancellations today.
- Source breakdown (OPD/ED/Elective/Newborn/Transfer/Direct).
- Recent admissions table (live `PatientAdmission` rows).
- Quick links to all PAMS screens.

### 2.2 CurrentInpatients (REWRITE STUB)
- Live census joined to PatientAdmission + Ward + Doctor + LOS calc.

### 2.3 PlannedAdmissions (REWRITE STUB)
- Week grid: rows = departments, columns = days. Show count + capacity flag.

### 2.4 PamsReports (REWRITE STUB)
- 10 reports per [docs/modules/PAMS.md](docs/modules/PAMS.md): Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis, Source Mix, etc. Date range filter; KPI tiles.

---

## Phase 3 — Cross-module redirect chain

| From | To | Trigger |
|---|---|---|
| `/EMERG/EdDisposition` Admit Ward/ICU | `/PAMS/EmergencyAdmissions?arrivalId=…` | Already wired |
| `/PAMS/PatientAdmissionRequest` Accept | `/PAMS/PreAdmissionWorkup?admissionId=…` | New |
| `/PAMS/PreAdmissionWorkup` Clear | `/PAMS/FinancialClearance?admissionId=…` | New |
| `/PAMS/FinancialClearance` Capture | `/PAMS/RegisterPatient?admissionId=…` | New |
| `/PAMS/RegisterPatient` Submit | `/PAMS/AdmissionChecklist?admissionId=…` | New |
| `/PAMS/AdmissionChecklist` All cleared | `/PAMS/PatientOrientation?admissionId=…` | New |
| `/PAMS/PatientOrientation` Complete | `/PAMS/ActiveAdmission?admissionId=…` | New |
| `/PAMS/ActiveAdmission` Open Chart | `/PCARE/PatientChart?patientId=…` | New |
| `/PAMS/ActiveAdmission` Order Lab | `/LIS/LabOrder/Add?patientId=…&admissionId=…` | New (lands on stub until LIS wires LabOrderController — see 0.8) |
| `/PAMS/ActiveAdmission` Discharge | `/ACARE/Invoice?patientId=…` | New |
| `/PAMS/WaitingList` Allocate | `/PAMS/AdmissionChecklist?admissionId=…` | New |
| `/PAMS/PamsDashboard` Quick Action | each screen | New |

---

## Critical existing files to reuse (do NOT duplicate)

- [HMS.Entities/Areas/PCARE/PatientAdmission.cs](HMS.Entities/Areas/PCARE/PatientAdmission.cs) — anchor entity, already has full stack
- [HMS.Services/Areas/PCARE/Contracts/IPatientAdmissionService.cs](HMS.Services/Areas/PCARE/Contracts/IPatientAdmissionService.cs) — inject this in PAMS workflow services
- [HMS.Entities/Areas/FACILITY/RoomUnit.cs](HMS.Entities/Areas/FACILITY/RoomUnit.cs) — physical bed
- [HMS.Entities/Areas/EMERG/EmergencyAdmit.cs](HMS.Entities/Areas/EMERG/EmergencyAdmit.cs) — already FK'd to PatientAdmissionId
- [HMS.Web/Areas/EMERG/Models/SeedModel.cs](HMS.Web/Areas/EMERG/Models/SeedModel.cs) — pattern source for `GetOrCreatePatientAsync` helper
- [HMS.Repository/Areas/EMERG/EmergencyWorkflowRepositories.cs](HMS.Repository/Areas/EMERG/EmergencyWorkflowRepositories.cs) — template for grouped repository file
- [HMS.Repository/Areas/EMERG/EmergencyWorkflowUnitOfWorks.cs](HMS.Repository/Areas/EMERG/EmergencyWorkflowUnitOfWorks.cs) — template for grouped UoW file
- [HMS.Repository/Configurations/EMERG/](HMS.Repository/Configurations/EMERG/) — template for per-entity configuration files
- View design tokens: `card.border-custom`, `card-header.bg-custom`, `table.table-bordered.table-condensed.table-striped.font-size-small`, ESI badge palette

## Build verification

```
dotnet build HMS.Web/HMS.Web.csproj -nologo -v minimal
```

Must compile clean (0 errors / 0 warnings). Then run the migration:

```
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext
```

## End-to-end verification

1. Run `dotnet run --project HMS.Web`. Log in as `admin`/`HMSapp@12345`.
2. Open `/PAMS/SeedPams` → run all seeders in order.
3. Walk the elective journey:
   - `/PAMS/PatientAdmissionRequest` → click **Accept** on a Pending row → `/PAMS/PreAdmissionWorkup?admissionId=…`
   - Mark all clearance items → `/PAMS/FinancialClearance?admissionId=…`
   - Capture deposit → `/PAMS/RegisterPatient?admissionId=…`
   - Verify identity + print wristband → `/PAMS/AdmissionChecklist?admissionId=…`
   - Clear all 8 gates → bed allocated → `/PAMS/PatientOrientation?admissionId=…`
   - Mark all 11 topics → `/PAMS/ActiveAdmission?admissionId=…`
   - Click **Open Clinical Chart** → lands on `/PCARE/PatientChart?patientId=…`
   - Click **Discharge** → lands on `/ACARE/Invoice?patientId=…`
4. Walk the emergency journey:
   - From a previous EMERG session, an `EmergencyAdmit` row exists.
   - `/PAMS/EmergencyAdmissions` shows it. Click **Accept** → admission created → checklist screen.
5. `/PAMS/WaitingList` — add a request when no bed; vacate a bed elsewhere → see auto-promote.
6. `/PAMS/PamsDashboard` shows live KPIs.
7. `/PAMS/CurrentInpatients` matches the rows from `/PAMS/ActiveAdmission` plus older active admissions.
8. `/PAMS/PamsReports` — date range produces real KPI values.

## Order of execution (suggested batches)

1. **Batch A (data layer):** Phase 0.1 → 0.2 → 0.3 → 0.4 → 0.5 → 0.6 → 0.7 → 0.8 → 0.9. Build verification at the end.
2. **Batch B (admission spine):** 1.1, 1.2 — the EMERG → PAMS handoff is the most-used path; get this clickable first.
3. **Batch C (rest of pipeline):** 1.3 → 1.4 → 1.5 → 1.6 → 1.7 → 1.8.
4. **Batch D (queue + cancel):** 1.9 → 1.10.
5. **Batch E (operations):** 2.1 → 2.2 → 2.3 → 2.4.
6. **Batch F (final verification):** end-to-end walk.
