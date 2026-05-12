# PAMS — Complete Reference Document
## Patient Admission Management System (Inpatient / Admission Area)

**Project:** HMS (Hospital Management System)
**Stack:** .NET 8 MVC · EF Core 8 · SQL Server · Autofac · Serilog · Identity
**Document version:** 2026-05-12
**Branch:** feat/705-emergency-and-admission-l2
**Audience:** Admission Officer, Floor Nurse, Cashier, Doctor, Bed Manager, Developers, QA
**Purpose:** Single source of truth for the PAMS area — schema, business logic, 5-stage workflow, lab/invoice integration, user journey, troubleshooting. If any bug appears anywhere from a referral request through bed allocation, discharge, or invoicing, this document points to the entity, controller, view, or column to inspect.

---

## Table of Contents

1.  [Module Overview & Boundaries](#1-module-overview--boundaries)
2.  [The 4 Admission Journeys](#2-the-4-admission-journeys)
3.  [The 5 PAMS Stages](#3-the-5-pams-stages)
4.  [Database Schema — Full Entity Inventory](#4-database-schema--full-entity-inventory)
5.  [ER Diagram (Text)](#5-er-diagram-text)
6.  [Enums & Status Machines](#6-enums--status-machines)
7.  [Controllers — Every Action Surface (23-page menu)](#7-controllers--every-action-surface-23-page-menu)
8.  [Models, Services & Repositories Map](#8-models-services--repositories-map)
9.  [Views — Page-by-Page Inventory](#9-views--page-by-page-inventory)
10. [Business Logic — End-to-End Flows](#10-business-logic--end-to-end-flows)
11. [Admission ↔ Lab Test Linkage](#11-admission--lab-test-linkage)
12. [Admission ↔ Invoice / Billing Pipeline](#12-admission--invoice--billing-pipeline)
13. [Cross-module Integration (PCARE, EMERG, ACARE, LIS, FACILITY)](#13-cross-module-integration-pcare-emerg-acare-lis-facility)
14. [User Journey (Step-by-Step, by Role)](#14-user-journey-step-by-step-by-role)
15. [Bug-Finder Tree — Common Issues & Where to Look](#15-bug-finder-tree--common-issues--where-to-look)
16. [Glossary](#16-glossary)

---

## 1. Module Overview & Boundaries

**PAMS = Patient Admission Management System** — owns every step from when an admission is **requested** until the patient is **on a bed with all clearances**, plus invoicing and discharge.

**Owned by PAMS:**
- Admission request intake (`PatientAdmissionRequest`)
- Stage workflow (Workup → Financial → Registration → Admission Gate → Orientation)
- Pre-admission investigations (`PreAdmissionWorkup`)
- Financial clearance + deposits (`FinancialClearance`, `PatientCostEstimation`)
- Admission vitals (nursing rounds — `AdmissionVital`)
- Patient orientation (JCI PFR.2 — `PatientOrientation`)
- Checklist tracking per stage (`AdmissionChecklistItem`)
- Bed master + allocation (`BedDefinition`, `BedAllocation`)
- Charge accumulation (`PatientChargeLine` per Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging)
- Cancellation tracking (`AdmissionCancellation`)
- Consultation requests across teams (`ConsultationRequest`)
- Risk scoring (`RiskScore`, `RiskPredictor`)
- Nursing care plan (`NursingCarePlan` + items, interventions, instructions)
- Sterilization log (`Sterilization`, `PatientSterilization`)
- Referral hospital list (`ReferralHospital`)
- Admission type catalog (`AdmissionType`)
- Waiting list (`WaitingListEntry`)
- Invoice generation per admission (`InvoiceController`)

**Not owned by PAMS:**
- Patient master, Doctor master, Appointment → **ACARE**
- The PatientAdmission header row itself → **PCARE** (deliberate — keeps inpatient row in clinical area)
- Vital sign master → **PCARE**
- Lab test orders → **LIS** (via `PatientInvestigation.AdmissionId` in PCARE)
- Emergency arrival → **EMERG** (PAMS receives admit requests via `EmergencyArrival → PatientAdmissionRequest`)
- Room/Floor master → **FACILITY** (`RoomUnit`)

URL prefix: `/PAMS/{controller}/{action}` · Table prefix: `pams_<snake_case>`. PatientAdmission header lives in `pcare_patient_admissions`.

---

## 2. The 4 Admission Journeys

Enum `EnumAdmissionJourney` (file: [EnumAdmissionJourney.cs](../../../HMS.Common/Enums/EnumAdmissionJourney.cs)):

| Value | Name | Origin | When Used |
|---|---|---|---|
| 0 | **Direct** | Walk-in admission counter | Patient or family asks for admission directly, no prior appointment |
| 1 | **DoctorReferral** | OPD doctor referral | OPD doctor decides admission during consultation, raises a request |
| 2 | **Emergency** | EMERG disposition (AdmitWard / AdmitICU) | ER doctor admits via `EdDisposition` → `PatientAdmissionRequest (Source="ED")` |
| 3 | **PrePlanned** | Scheduled elective | Patient pre-booked weeks ahead (surgery, chemo, delivery), goes through full workup |

The same enum drives:
- Dashboard tile counts
- Status badges
- Lab-suggestion filters (different journeys suggest different default tests)
- KPI segmentation

---

## 3. The 5 PAMS Stages

Enum `EnumPamsStage` (file: [EnumPamsStage.cs](../../../HMS.Common/Enums/EnumPamsStage.cs)):

```
Workup (0)  →  Financial (1)  →  Registration (2)  →  AdmissionGate (3)  →  Orientation (4)
```

| Stage | Controller / Page | Purpose | "Done" Criteria |
|---|---|---|---|
| **Workup** | `PreAdmissionWorkupController` | Pre-admission investigations: ECG, X-ray, blood work, anesthesia review | All `PreAdmissionWorkup` rows for the request have `IsCleared = true` |
| **Financial** | `FinancialClearanceController` | Estimate cost, collect deposit, verify insurance | `FinancialClearance.Status` = `Cleared` |
| **Registration** | `RegisterPatientController` | Ensure ACARE patient master exists (round-trip to ACARE if new), capture next-of-kin, consent | Patient master complete + admission record drafted |
| **AdmissionGate** | `AdmissionChecklistController` | Final go/no-go: wristband, ID band, file open, nurse acknowledged | All `AdmissionChecklistItem` rows for stage AdmissionGate have `IsCleared = true` |
| **Orientation** | `PatientOrientationController` | Ward-orientation by ward nurse (JCI PFR.2): bathroom, call button, fire exit, mealtimes, visiting hours | `PatientOrientation.IsCompleted = true` AND `PatientAcknowledged = true` |

Each stage controller:
1. **Guards `admissionId`** — if missing, redirects to `_AdmissionPicker.cshtml` (shared partial)
2. Renders the task panel (`_PamsTaskPanel.cshtml`) showing stage progress
3. Provides "Done" buttons that mark `AdmissionChecklistItem.IsCleared = true`
4. **No cross-controller auto-redirect** — user can stop and resume any time

> Memory: `project_pams_stage_enum` — "5 stage controllers guard admissionId, fall back to picker, render task panel with Done buttons; no cross-controller auto-redirect"

---

## 4. Database Schema — Full Entity Inventory

All inherit `AuditableEntity`. Tables follow `pams_<snake_case>` (with a few `pcare_` cross-area).

### 4.1 Admission Header — `pcare_patient_admissions` (lives in PCARE)

| Column | Type | Notes |
|---|---|---|
| AdmissionNo | string | `yy + 7 + seq` via GenerateNumberService (Adm=7) |
| PatientId | Guid Required | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BuildingName, WardNo, BedNo | string | snapshot |
| AdmissionDate | DateTime | — |
| DischargeDate | DateTime? | — |
| Status | `EnumAdmissionStatus` | Admitted / Discharged / Transferred / Cancelled / Deceased |
| **Journey** | `EnumAdmissionJourney?` | Direct / DoctorReferral / Emergency / PrePlanned |
| BedFee | decimal | — |
| OthersFee | decimal? | — |
| DiscountAmount | decimal? | — |
| TotalAmount | decimal | — |
| DischargeReason | string | — |
| Remarks | string | — |

> All PAMS tables FK to `PatientAdmissionId` → this row.

### 4.2 `pams_patient_admission_requests` — **PatientAdmissionRequest** (Intake)

| Column | Type | Notes |
|---|---|---|
| Department, Doctor (text) | string | denorm |
| AdmissionType (text) | string | — |
| StayLengthValue, StayLengthType | int, string | — |
| AdmissionCategory | string | — |
| PatientName, Mobile, Email | string | — |
| BedType | string | — |
| AdmissionRequestOn | DateTime | — |
| ReasonForRequest, DietPreference | string | — |
| Priority | string | — |
| ProbableDiagnosis | string | — |
| AdvanceAmount | decimal | — |
| AmountCollectionType | string | — |
| RequestStatus (legacy) | string | Approved / Pending / Rejected |
| Remarks | string | — |
| **PatientId** | Guid? | → `acare_patients` |
| **DoctorId** | Guid? | → `acare_doctors` |
| **AdmissionTypeId** | Guid? | → `pams_admission_types` |
| **DepartmentId** | Guid? | → `acare_departments` |
| **EmergencyArrivalId** | Guid? | → `emerg_arrivals` (set only when Source="ED") |
| **Source** | string | OPD / ED / Elective / Newborn / Transfer-In / Direct |
| **PipelineStatus** | string | Pending / Accepted / Rejected (modern pipeline state) |

### 4.3 `pams_pre_admission_workups` — **PreAdmissionWorkup**

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | → `pcare_patient_admissions` |
| AdmissionRequestId | Guid? | → `pams_patient_admission_requests` |
| PatientId | Guid? | → `acare_patients` |
| InvestigationType | string Required | Lab / Imaging / Cardiology / Anesthesia / Other |
| OrderedAt | DateTime | — |
| OrderedByDoctorId | Guid? | → `acare_doctors` |
| Status | string | Pending / InProgress / Completed / Cleared |
| ResultSummary | string | — |
| ResultDate | DateTime? | — |
| IsCleared | bool | — |
| ClearedByUserId | Guid? | — |
| ClearedAt | DateTime? | — |
| Notes | string | — |

### 4.4 `pams_financial_clearances` — **FinancialClearance**

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | — |
| PatientId | Guid? | — |
| CapturedByUserId | Guid? | — |
| EstimateAmount, DepositAmount, InsuranceCoverage | decimal? | — |
| PaymentMode | string | — |
| Status | string | Pending / Cleared / Pending-Insurance / Waived |
| CapturedAt | DateTime? | — |
| Notes | string | — |

### 4.5 `pams_patient_orientations` — **PatientOrientation**

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | — |
| PatientId | Guid? | — |
| OrientationDate | DateTime | — |
| ConductedByUserId | Guid? | — |
| AreasCovered | string (CSV) | "WardLayout,Bathroom,CallButton,VisitingHours,FireExit,Mealtime" |
| PatientAcknowledged | bool | — |
| IsCompleted | bool | — |
| CompletedAt | DateTime? | — |

### 4.6 `pams_admission_vitals` — **AdmissionVital** (nursing rounds)

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | — |
| RecordedAt | DateTime | — |
| RecordedByUserId | Guid? | — |
| BPSystolic, BPDiastolic, Pulse, RespiratoryRate | int? | — |
| Temperature | decimal? | **Fahrenheit** (98.6 = normal) |
| SpO2 | int? | — |
| PainScore | int? | 0-10 |
| GcsScore | int? | 3-15 |
| Notes | string | — |

> Why separate from `PatientVital` (PCARE)? Comment in code: *"Admission-vitals belong to the admission lifecycle (nursing rounds every ~4h) and need to be queryable without joining outpatient vitals."*

### 4.7 `pams_admission_checklist_items` — **AdmissionChecklistItem**

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | — |
| PatientAdmissionRequestId | Guid? | — |
| Stage | string | Workup / Financial / Registration / AdmissionGate / Orientation (same vocabulary as `EnumPamsStage`) |
| ItemKey | string | seed key: `labs_ordered`, `wristband_printed`, `topic_visiting_hours`, etc. |
| ItemLabel | string | display |
| IsCleared | bool | — |
| ClearedAt | DateTime? | — |
| ClearedByUserId | Guid? | — |
| IntValue | int? | optional numeric (e.g., deposit amount snapshot) |
| Notes | string | — |
| SortOrder | int | display order |

### 4.8 `pams_bed_definitions` — **BedDefinition** (master)

| Column | Type | Notes |
|---|---|---|
| Department (text) | string | — |
| BedGender | string | Male / Female / Unisex |
| BedStatus | string | Occupied / Vacant / Under Maintenance |
| BedClass | string | General / Semi-Private / Private |
| ServiceCenter | string | ER / ICU / General Ward |
| BedType | string | Regular / ICU / Isolation |
| BedCategory | string | Pediatric / Maternity / General |
| Unit | string | — |
| BedNumber | string | — |
| DepartmentId | Guid? | → `acare_departments` |
| RoomUnitId | Guid? | → `facility_room_units` (optional physical-bed bind) |
| DailyCharge | decimal? | — |
| IsolationCapable | bool | — |

### 4.9 `pams_bed_allocations` — **BedAllocation**

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | — |
| RoomUnitId | Guid? | → `facility_room_units` |
| BedDefinitionId | Guid? | → `pams_bed_definitions` |
| AllocatedAt | DateTime | — |
| VacatedAt | DateTime? | — |
| Status | string | Active / Vacated / Transferred |
| Notes | string | — |

### 4.10 `pams_patient_charge_lines` — **PatientChargeLine** (the billing spine)

| Column | Type | Notes |
|---|---|---|
| PatientCostEstimationId | Guid? | → `pams_patient_cost_estimations` |
| **PatientAdmissionId** | Guid? | → `pcare_patient_admissions` (the billing anchor) |
| PatientId | Guid? | — |
| **ChargeType** | string | **Bed / Drug / Pharmacy / Procedure / Service / Lab / Imaging** |
| RoomUnitId | Guid? | → `facility_room_units` (for Bed) |
| MedicineInformationId | Guid? | → `pcare_medicine_informations` (for Drug/Pharmacy) |
| ProcedureId | Guid? | → `pcare_procedures` |
| MedicalServiceId | Guid? | → `pcare_medical_services` |
| ItemName | string | denorm display |
| Quantity | int | — |
| UnitPrice | decimal | — |
| TotalAmount | decimal | — |
| ChargeDate | DateTime | — |
| Notes | string | — |

### 4.11 `pams_patient_cost_estimations` — **PatientCostEstimation**

| Column | Type | Notes |
|---|---|---|
| PatientId (legacy int) | int | legacy column |
| Department, DoctorId (legacy text) | string | — |
| CostTemplateId | int | — |
| Remarks | string | — |
| EstimatedDate | DateTime | — |
| AdditionalCost, AdditionalCostReason | string | — |
| TotalCost | int | — |
| PatientFkId | Guid? | → `acare_patients` (modern FK) |
| PatientAdmissionId | Guid? | — |
| PatientBedChargeList | nav | → `pams_patient_bed_charges` |
| PatientProcedureChargeList | nav | → `pams_patient_procedure_charges` |
| PatientPharmacyChargeList | nav | → `pams_patient_pharmacy_charges` |
| PatientDrugChargeList | nav | → `pams_patient_drug_charges` |
| PatientServiceChargeList | nav | → `pams_patient_service_charges` |

### 4.12 Other PAMS Entities (file-name list)

| File | Purpose |
|---|---|
| `AdmissionType.cs` | Master: Elective, Emergency, Newborn, Day-care, Transfer-In |
| `AdmissionCancellation.cs` | Cancellation reason log |
| `ConsultationRequest.cs` | Cross-team consult requests during admission |
| `WaitingListEntry.cs` | Patient on waiting list (insufficient beds) |
| `RiskScore.cs` / `RiskPredictor.cs` | Risk scoring master + per-patient score |
| `NursingCarePlan.cs` / `NursingCarePlanItem.cs` / `NursingInstruction.cs` / `NursingIntervention.cs` | Nursing care plan structure |
| `PatientProblem.cs` / `ExpectedOutcome.cs` | Care-plan problem-outcome pairs |
| `Sterilization.cs` / `PatientSterilization.cs` | Sterilization log (instruments + per-patient) |
| `ReferralHospital.cs` | Referral hospital master |
| `PatientBedCharge.cs` / `PatientDrugCharge.cs` / `PatientPharmacyCharge.cs` / `PatientProcedureCharge.cs` / `PatientServiceCharge.cs` | Child rows under `PatientCostEstimation` (one per charge type) |

---

## 5. ER Diagram (Text)

```
                                  ┌────────────────────────────┐
                                  │   acare_patients (master)  │◄────┐
                                  └────────────┬───────────────┘     │
                                               │ PatientId           │
                                               │                     │
   ┌─────────────────────────┐                 │                     │
   │ emerg_arrivals (EMERG)  │── EmergencyArrivalId ──┐              │
   └─────────────────────────┘                        │              │
                                                      ▼              │
                              ┌────────────────────────────────────┐ │
                              │ pams_patient_admission_requests    │ │
                              │ (intake — Source: OPD/ED/Direct/.. │ │
                              │  PipelineStatus: Pending/Accepted) │ │
                              └────────────────┬───────────────────┘ │
                                               │                     │
                                               │ AdmissionRequestId  │
                                               ▼                     │
   ┌─────────────────────────────────────────────────────────────────┘
   │
   │  pcare_patient_admissions  ◄── (the header row)
   │  (AdmissionNo, Journey, Status, Bed/WardNo, BedFee, TotalAmount)
   │
   │  PatientAdmissionId is the spine for everything below
   │
   ▼─┬──────────┬───────────┬──────────┬──────────────┬────────────┬─────────────┐
     │          │           │          │              │            │             │
     ▼          ▼           ▼          ▼              ▼            ▼             ▼
 pams_pre   pams_finan  pams_       pams_admiss  pams_admiss  pams_bed     pams_patient
 admission  cial_       patient_    ion_         ion_         allocations  charge_lines
 _workups   clearances  orientat-   checklist_   vitals       │              │
 (Stage 1)  (Stage 2)   ions        items        (nursing      │              │
                        (Stage 5)   (per stage)  rounds)       │              │
                                                                ▼              ▼
                                                          BedDefinition   PatientCostEstimation
                                                          (master)        │
                                                                          ▼
                                                                          5 charge child tables
                                                                          (Bed/Drug/Pharmacy/
                                                                           Procedure/Service)

                            Cross-area FKs from PatientChargeLine:
                              RoomUnitId           → facility_room_units
                              MedicineInformationId → pcare_medicine_informations
                              ProcedureId          → pcare_procedures
                              MedicalServiceId     → pcare_medical_services

                            Cross-area FKs from PatientInvestigation (PCARE):
                              AdmissionId          → pcare_patient_admissions
                              LabTestId            → lis_lab_tests
                              (so a single PatientInvestigation row links
                               admission ↔ lab order)
```

---

## 6. Enums & Status Machines

### 6.1 `EnumAdmissionJourney` — see §2

### 6.2 `EnumPamsStage` — see §3

### 6.3 `EnumAdmissionStatus`

```
Admitted → Discharged
Admitted → Transferred (to another hospital)
Admitted → Cancelled   (request withdrawn)
Admitted → Deceased
```

### 6.4 PipelineStatus (PatientAdmissionRequest)

```
Pending → Accepted → (downstream PatientAdmission created)
Pending → Rejected
```

### 6.5 PreAdmissionWorkup.Status

`Pending → InProgress → Completed → Cleared (IsCleared=true)`

### 6.6 FinancialClearance.Status

`Pending → Pending-Insurance → Cleared` (or `Waived`)

### 6.7 BedAllocation.Status

`Active → Vacated` (cycle); `Transferred` on intra-hospital bed move.

### 6.8 BedDefinition.BedStatus

`Vacant → Occupied → Vacant` (cycle); `Under Maintenance`.

---

## 7. Controllers — Every Action Surface (23-page menu)

All under `HMS.Web/Areas/PAMS/Controllers/`.

> Memory: `project_pams_full_menu` — "canonical route list; don't drop or invent PAMS URLs when touching nav/dashboard"

| # | Controller | Page Purpose |
|---|---|---|
| 1 | **PamsDashboardController** | Landing — KPI tiles per journey, stage funnel, today's admissions |
| 2 | **PatientAdmissionRequestController** | Intake — list + Add/Edit/Details + AdmissionList |
| 3 | **EmergencyAdmissionsController** | ER handoffs — pending requests with `Source="ED"` |
| 4 | **PlannedAdmissionsController** | Elective (PrePlanned journey) queue |
| 5 | **WaitingListController** | Bed shortage waiting list |
| 6 | **PreAdmissionWorkupController** | **Stage 1** — pre-admission investigations |
| 7 | **FinancialClearanceController** | **Stage 2** — deposit + insurance |
| 8 | **RegisterPatientController** | **Stage 3** — ensure ACARE patient master + consent |
| 9 | **AdmissionChecklistController** | **Stage 4 (AdmissionGate)** — final go/no-go |
| 10 | **PatientOrientationController** | **Stage 5** — ward orientation |
| 11 | **ActiveAdmissionController** | Real-time view of one active admission — vitals, charges, labs, orders, discharge prep |
| 12 | **CurrentInpatientsController** | Census view — all currently admitted |
| 13 | **AdmissionVitalsController** | Nursing round vital entries |
| 14 | **ConsultationsController** | Cross-team consult requests |
| 15 | **InvoiceController** | Invoice generation + print (see §12) |
| 16 | **PamsCancellationsController** | Cancelled admissions log |
| 17 | **PamsReportsController** | Reports (occupancy, ALOS, journey mix, etc.) |
| 18 | **BedDefinitionController** | Bed master CRUD |
| 19 | **AdmissionTypeController** | Admission type master CRUD |
| 20 | **ReferralHospitalController** | Referral hospital master CRUD |
| 21 | **RiskPredictorController** | Risk predictor master |
| 22 | **DrugController** | Inpatient drug administration log + pharmacy orders |
| 23 | **NursingCarePlanController** | Nursing care plan CRUD |
| (+) | **SterilizationController** | Sterilization log |
| (+) | **PatientCostEstimationController** | Cost estimation builder |
| (+) | **SeedPamsController** | Demo seed |

### Convention reminders
- **Controllers `new XxxModel()`** — never inject services directly (memory: `feedback_no_service_in_controller`).
- **Lightweight services** for the 3 newer entities (Workup / Orientation / Vitals) bypass the UoW pattern (memory: `project_pams_new_entities`).
- **Stage controllers** guard `admissionId` — fall back to `_AdmissionPicker.cshtml` if missing.

---

## 8. Models, Services & Repositories Map

### 8.1 Page Models (`HMS.Web/Areas/PAMS/Models/`)
- `PatientAdmissionRequestModel` / `PatientAdmissionRequestPageModel`
- `PreAdmissionWorkupModel` / `PreAdmissionWorkupPageModel`
- `FinancialClearanceModel` / `FinancialClearancePageModel`
- `AdmissionChecklistModel` / `AdmissionChecklistPageModel`
- `PatientOrientationModel` / `PatientOrientationPageModel`
- `AdmissionVitalsModel` / `AdmissionVitalsPageModel`
- `ActiveAdmissionPageModel` (aggregator)
- `CurrentInpatientsPageModel`
- `InvoiceModel` / `InvoicePageModel`
- `BedDefinitionModel` etc.

### 8.2 Services (`HMS.Services/Areas/PAMS/` and some `HMS.Services/Areas/ACARE/`)

| Interface | Implementation | Key methods |
|---|---|---|
| `IPatientAdmissionRequestService` | impl | CRUD + GetByPipelineStatus |
| `IPreAdmissionWorkupService` | impl (lightweight, bypasses UoW) | Add, Clear(id, userId), GetByAdmissionId, IsAllCleared(admissionId) |
| `IFinancialClearanceService` | impl | Add, Update, GetByAdmissionId |
| `IPatientOrientationService` | impl (lightweight) | Add, Complete(id, userId), GetByAdmissionId |
| `IAdmissionChecklistService` | impl | GetByStage(admissionId, stage), Clear(itemId, userId), SeedFor(admissionId) |
| `IAdmissionVitalsService` | impl (lightweight) | Add, GetByAdmissionId(top N) |
| `IBedDefinitionService` / `IBedAllocationService` | impl | Allocate, Vacate, Transfer |
| `IPatientChargeLineService` | impl | AddCharge, GetByAdmission |
| `IPatientCostEstimationService` | impl | Build, GetByAdmission |
| `IInvoiceService` | impl | GenerateForAdmission(admissionId) — assembles invoice from charge lines + Lab tests |
| `IPamsLabService` *(per memory `project_pams_invoice_lab_plan`)* | impl | SuggestLabsForJourney(journey), CreatePatientInvestigation(admissionId, labTestId) |
| `IPatientAdmissionService` *(shared with PCARE)* | impl | GenerateAdmissionNo, GetByJourney |
| `IConsultationRequestService` | impl | — |
| `IWaitingListService` | impl | — |
| `INursingCarePlanService` | impl | — |
| `ISterilizationService` | impl | — |
| `IReferralHospitalService` | impl | — |
| `IRiskPredictorService` | impl | — |
| `IAdmissionTypeService` | impl | — |
| `IAdmissionCancellationService` | impl | — |

### 8.3 Repositories (`HMS.Repository/Areas/PAMS/`)

Same paired pattern: `IXxxRepository` + `XxxRepository` + `IXxxUnitOfWork` + `XxxUnitOfWork` (where transactional grouping is needed). Generator: `GenerateNumberService` for `AdmissionNo`.

DbSets registered in [HMS.Repository/ApplicationDbContext.cs](../../../HMS.Repository/ApplicationDbContext.cs).

---

## 9. Views — Page-by-Page Inventory

All under `HMS.Web/Areas/PAMS/Views/`.

### Stage Pages (the 5-stage workflow)
| View | Stage |
|---|---|
| `PreAdmissionWorkup/Index.cshtml` | 1 — Workup |
| `FinancialClearance/Index.cshtml` | 2 — Financial |
| `RegisterPatient/Index.cshtml` | 3 — Registration |
| `AdmissionChecklist/Index.cshtml` | 4 — Admission Gate |
| `PatientOrientation/Index.cshtml` | 5 — Orientation |

### Queue / Funnel Pages
| View | Purpose |
|---|---|
| `PamsDashboard/Index.cshtml` | Dashboard KPIs |
| `PatientAdmissionRequest/Index|Add|Edit|Details|AdmissionList.cshtml` | Request intake |
| `EmergencyAdmissions/Index.cshtml` | ED handoff queue |
| `PlannedAdmissions/Index.cshtml` | Elective queue |
| `WaitingList/Index.cshtml` | Waiting list |
| `Consultations/Index.cshtml` | Consult requests |
| `CurrentInpatients/Index.cshtml` | Currently admitted census |
| `ActiveAdmission/Index.cshtml` | Active admission live view |
| `AdmissionVitals/Index.cshtml` | Nursing vital entries |
| `Invoice/Index.cshtml`, `Invoice/Print.cshtml` | Invoice + print |
| `PamsCancellations/Index.cshtml` | Cancellations |
| `PamsReports/Index.cshtml` | Reports |

### Master Pages (CRUD)
| View | Master |
|---|---|
| `BedDefinition/Index|Add|Edit|Details.cshtml` | Bed master |
| `AdmissionType/Index|Add|Edit|Details.cshtml` | Admission type |
| `ReferralHospital/Index|Add|Edit|Details.cshtml` | Referral hospitals |
| `RiskPredictor/Index|Add|Edit|Details.cshtml` | Risk predictors |
| `Drug/Index|Add|Details|AdministrationList|PharmacyOrders.cshtml` | Drug admin + pharmacy |
| `Sterilization/Index|Add|Details.cshtml` | Sterilization |
| `NursingCarePlan/Index|Add|Edit|Details.cshtml` | Nursing care plan |
| `PatientCostEstimation/Index|Add|Details.cshtml` | Cost estimation |

### Shared Partials (`Views/Shared/`)
| Partial | Purpose |
|---|---|
| `_PamsStageNav.cshtml` | The 5-stage breadcrumb nav (shared across all stage pages) |
| `_PamsTaskPanel.cshtml` | Per-stage task list with Done buttons (drives `AdmissionChecklistItem` toggles) |
| `_AdmissionPicker.cshtml` | Fallback when no `admissionId` in query string |

> Memory: `project_pams_stage_enum` — "5 stage controllers guard admissionId, fall back to picker, render task panel with Done buttons"

---

## 10. Business Logic — End-to-End Flows

### 10.1 Direct Journey (walk-in)

```
1. Admission Officer:  PatientAdmissionRequest/Add
   → INSERT pams_patient_admission_requests
     (Source="Direct", PipelineStatus="Pending", Journey=Direct)
2. Officer accepts:   PipelineStatus="Accepted"
3. System (or officer) creates pcare_patient_admissions header
   → AdmissionNo via GenerateNumberService(Adm=7) → yy + 7 + seq
   → Journey="Direct", Status="Admitted"
4. Stage 1 (Workup):   officer can skip for true walk-in,
                       or order minimal tests via PreAdmissionWorkup/Add
5. Stage 2 (Financial): FinancialClearance/Add — capture deposit
6. Stage 3 (Registration): ensure ACARE patient master exists
                       (Round-trip — see memory: project_registration_returnurl)
7. Stage 4 (AdmissionGate): AdmissionChecklist — tick wristband, file, etc.
8. Stage 5 (Orientation): PatientOrientation/Index — ward nurse conducts
9. BedAllocation:      assign bed from BedDefinition pool (status Vacant→Occupied)
10. Patient now on bed → ActiveAdmission/Index for ongoing care.
```

### 10.2 DoctorReferral Journey

```
1. OPD doctor on PCARE/Consultation: clicks "Refer for Admission"
   → POST creates PatientAdmissionRequest (Source="OPD", Journey=DoctorReferral)
   → DoctorId, DepartmentId, ProbableDiagnosis filled from consultation
2. Admission Officer reviews → PatientAdmissionRequest/Edit → Accept
3. Same downstream stages as Direct (10.1 steps 3-10).
```

### 10.3 Emergency Journey (ER → PAMS handoff)

```
1. ER Doctor: EdDisposition.Decision = AdmitWard | AdmitICU
   → EMERG cross-writes pams_patient_admission_requests
     (Source="ED", EmergencyArrivalId=X, PipelineStatus="Approved",
      Journey=Emergency, Priority=High)
2. PAMS Officer: EmergencyAdmissions/Index → click row
3. Stage 1-2-3 may be **short-circuited** (workup already done in ER,
   financial often post-stabilisation)
4. Stage 4 (AdmissionGate): seed checklist with ER-handoff items
5. Stage 5 (Orientation): conducted bedside (patient may be too ill —
   PatientAcknowledged can be by family attendant)
6. BedAllocation: typically ICU for AdmitICU disposition
7. emerg_admits.PatientAdmissionId back-filled once admission created
8. BedWaitMinutes / EdHoldMinutes KPIs computed.
```

### 10.4 PrePlanned (Elective) Journey

```
1. Admission booked weeks ahead via PlannedAdmissions/Index
   → INSERT request (Source="Elective", Journey=PrePlanned, scheduled date)
2. Stage 1 (Workup): full elective workup — ECG, X-ray, blood,
   anesthesia review, cardiology clearance, etc.
   → multiple PreAdmissionWorkup rows; all must IsCleared=true
3. Stage 2 (Financial): full estimate + advance deposit
4. T-1 day: SMS/call patient, confirm
5. Day of admission: Stage 3 (Registration) → Stage 4 → Stage 5
6. Bed allocated → admission active.
```

### 10.5 The PatientChargeLine Lifecycle (Billing Spine)

Every chargeable event during admission INSERTs one `pams_patient_charge_lines` row, keyed by `PatientAdmissionId`:

| Event | ChargeType | Linked FK |
|---|---|---|
| Bed charge per day | "Bed" | `RoomUnitId` (or denorm via `BedDefinition`) |
| Drug administered | "Drug" | `MedicineInformationId` |
| Pharmacy dispense | "Pharmacy" | `MedicineInformationId` |
| Procedure performed | "Procedure" | `ProcedureId` |
| Service rendered (X-ray, MRI, etc.) | "Service" | `MedicalServiceId` |
| Lab test ordered | "Lab" | — *(LabTestId via PatientInvestigation linkage)* |
| Imaging ordered | "Imaging" | — *(InvestigationId)* |

At invoice generation, `InvoiceController` GROUPs lines by `ChargeType` and totals → `PatientAdmission.TotalAmount`.

---

## 11. Admission ↔ Lab Test Linkage

### Schema design (the canonical link)

The bridge lives in PCARE's `PatientInvestigation`:

```csharp
// HMS.Entities/Areas/PCARE/PatientInvestigation.cs
public Guid? AppointmentId { get; set; }   // for OPD-driven labs
public Appointment Appointment { get; set; }

public Guid? LabTestId { get; set; }
public LabTest LabTest { get; set; }       // LIS link

// Admission link — separate from AppointmentId so the existing
// Appointment FK can't be violated by passing an admission GUID.
public Guid? AdmissionId { get; set; }
[ForeignKey(nameof(AdmissionId))]
public PatientAdmission Admission { get; set; }
```

A single `PatientInvestigation` row binds:
- the **patient** (`PatientId`)
- the **admission** (`AdmissionId`)
- the **lab test** (`LabTestId`)
- the **history note** (`InvestigationHistory`)

### Flow for Admission-driven Lab Order

```
PAMS/ActiveAdmission (or PreAdmissionWorkup)
        │
        │ Doctor / Nurse picks LabTest
        ▼
INSERT pcare_patient_investigations
  PatientId      = admission's patient
  AdmissionId    = the admission GUID  ◄── KEY (admission-bound)
  AppointmentId  = NULL
  LabTestId      = the chosen lab test
  InvestigationHistory = clinical reason
        │
        ▼
LIS module sees new row by LabTestId
        │
        ▼
Sample collection → Result → lis_lab_results
        │
        ▼
LabResult visible on ActiveAdmission timeline
        │
        ▼
On invoice generation:
  PatientChargeLine INSERT (ChargeType="Lab", ItemName=labTest.Name,
                            UnitPrice=labTest.Price, Quantity=1)
```

> Memory: `project_labresult_appointment_link` — for feat/658, LabResult got `AppointmentId`; the admission link uses the **`AdmissionId` on PatientInvestigation** (Option B per the plan, not LabOrder hub Option C).
> Memory: `project_admission_lab_dummy` — until LIS branch lands, ActiveAdmission page fakes labs.

### Suggested Labs by Journey

`IPamsLabService.SuggestLabsForJourney(journey)` returns default lab panels per journey:
- **Direct** — minimal (basic CBC)
- **DoctorReferral** — per OPD doctor's pre-existing investigations
- **Emergency** — typically already done in ER (skip suggestions)
- **PrePlanned** — full workup panel (CBC, BUN/Cr, LFT, coagulation, ECG, X-ray, blood group)

---

## 12. Admission ↔ Invoice / Billing Pipeline

### The Lifecycle

```
Admission accepted
        │
        ▼
PatientCostEstimation builds INITIAL estimate
  (BedCharge × estimated days + ProcedureCharge + DrugCharge + ServiceCharge)
        │
        ▼
FinancialClearance captures deposit
        │
        ▼
During stay: PatientChargeLine INSERT per event
  Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging
        │
        ▼
Discharge time: InvoiceController/Index?admissionId=X
        │
        ├─ SUM all charges by ChargeType
        ├─ Apply DiscountAmount (PatientAdmission)
        ├─ Apply InsuranceCoverage (FinancialClearance)
        ├─ Subtract DepositAmount paid
        └─ Compute final BalanceDue
        ▼
PatientAdmission.TotalAmount = final billed amount
        │
        ▼
Invoice/Print → print A4 invoice
        │
        ▼
Cashier collects BalanceDue → discharge cleared
        │
        ▼
PatientAdmission.Status = "Discharged"
PatientAdmission.DischargeDate = now
BedAllocation.VacatedAt = now → BedDefinition.BedStatus = "Vacant"
```

### Key Invoice Logic

`IInvoiceService.GenerateForAdmission(admissionId)`:
1. Load `PatientAdmission` (header).
2. Load all `PatientChargeLine` WHERE `PatientAdmissionId = X` (NOT IsDeleted).
3. GROUP BY `ChargeType` → 7 subtotals.
4. Load `FinancialClearance` for deposit/insurance.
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

> Memory: `project_pams_invoice_lab_plan` — "Schema + flow locked 2026-05-12; reuses PatientChargeLine, adds AdmissionId to PatientInvestigation."

---

## 13. Cross-module Integration (PCARE, EMERG, ACARE, LIS, FACILITY)

### 13.1 PAMS ↔ PCARE
- **Admission header** lives in `pcare_patient_admissions`. PAMS workflow creates/updates it.
- **`PatientInvestigation.AdmissionId`** binds inpatient lab/radiology orders to the admission.
- **Vital sign master** — PAMS `AdmissionVital` is a separate denormalized table (BP/Pulse/etc. as direct columns), **not** a join to `pcare_vital_signs`. Justification in code comment: nursing rounds need fast queries without OPD joins.
- **MedicalService, Procedure, MedicineInformation** masters live in PCARE; PAMS `PatientChargeLine` FKs them.

### 13.2 PAMS ↔ EMERG
- `PatientAdmissionRequest.EmergencyArrivalId` → `emerg_arrivals` (set when ER doctor admits via disposition).
- `emerg_admits.PatientAdmissionId` → `pcare_patient_admissions` (back-filled once PAMS workflow creates the admission).
- PAMS dashboard `EmergencyAdmissions` page surfaces all requests with `Source="ED"`.

### 13.3 PAMS ↔ ACARE
- `PatientAdmissionRequest.PatientId` / `DoctorId` / `DepartmentId` — all ACARE FKs.
- Stage 3 (Registration) round-trips to **ACARE Registration** if patient master missing:
  - Memory: `project_registration_returnurl` — "ACARE Registration/Add accepts returnUrl + prefills, redirects back with ?newPatientId=<Guid>"

### 13.4 PAMS ↔ LIS
- Indirectly via `PatientInvestigation.LabTestId` (LIS owns `LabTest` master + `LabResult` entry).

### 13.5 PAMS ↔ FACILITY
- `BedDefinition.RoomUnitId` → `facility_room_units` (the physical bed).
- `BedAllocation.RoomUnitId` → same.
- `PatientChargeLine.RoomUnitId` → same.

### 13.6 PAMS ↔ Staff/Room alignment (in development)
- Memory: `project_staff_room_alignment` — "FacilityRoomTypeRole + StaffRoomAssignment; only ConsultationRoom→Doctor is exclusive; blueprint pre-impl 2026-05-12"

---

## 14. User Journey (Step-by-Step, by Role)

### 14.1 Admission Officer — Direct Walk-in

1. Login → PAMS → PatientAdmissionRequest → **Add**.
2. Patient walks in → fill: PatientName, Mobile, ProbableDiagnosis, Department, AdmissionType.
3. Mark Source="Direct", Journey="Direct", Priority="Normal".
4. Save → request in Pending state.
5. Review → click **Accept** → PipelineStatus="Accepted".
6. System creates `PatientAdmission` header (AdmissionNo auto-gen).
7. Hand patient to Bed Manager for bed allocation.
8. Move through stages via `_PamsStageNav` breadcrumb at top of every stage page.

### 14.2 OPD Doctor — Refer for Admission

1. Inside PCARE PatientChart → click **Refer for Admission**.
2. Form pre-fills: PatientId, DoctorId, Diagnosis from prescription.
3. Choose AdmissionType, expected stay.
4. Save → creates PatientAdmissionRequest (Source="OPD", Journey="DoctorReferral").
5. Admission Officer picks up from PlannedAdmissions or PatientAdmissionRequest queue.

### 14.3 ER Doctor — Admit from Emergency

1. EMERG → EdDisposition → Decision = "AdmitWard" or "AdmitICU".
2. Fill PreliminaryDiagnosis, Specialty, HandoffNotes.
3. Save → EMERG inserts `emerg_admits` + cross-writes `pams_patient_admission_requests` (Source="ED").
4. PAMS Officer alerted via EmergencyAdmissions queue.

### 14.4 Admission Officer — Process ER Admit

1. PAMS → EmergencyAdmissions/Index → see new request with ER link.
2. Click request → already Approved (no further accept step).
3. Skip workup (already done in ER) → Financial → Registration → AdmissionGate → Orientation.
4. ICU bed allocated (if AdmitICU) → patient transferred from ED.

### 14.5 Ward Nurse — Stage 5 Orientation

1. PAMS → PatientOrientation/Index?admissionId=X.
2. Conduct orientation bedside: explain ward layout, bathroom, call button, fire exit, visiting hours, meal times.
3. Tick **AreasCovered** checkboxes.
4. Have patient (or family attendant) acknowledge → tick **PatientAcknowledged**.
5. Save → IsCompleted=true, CompletedAt=now.

### 14.6 Ward Nurse — Vitals Rounds (every ~4h)

1. PAMS → AdmissionVitals/Index?admissionId=X.
2. Enter BP, Pulse, RR, Temp (°F), SpO2, Pain, GCS.
3. Save → INSERT `pams_admission_vitals`.
4. Vital trend chart auto-updates on ActiveAdmission page.

### 14.7 Cashier — Discharge Invoice

1. PAMS → Invoice/Index?admissionId=X.
2. System assembles invoice (see §12).
3. Verify charges with patient → apply additional discount if approved.
4. Cashier collects BalanceDue.
5. Print invoice → set PatientAdmission.Status="Discharged", DischargeDate=now.
6. BedAllocation.VacatedAt=now → bed flips to Vacant.

### 14.8 Floor Manager — Daily Census

1. PAMS → CurrentInpatients/Index.
2. See all `Status="Admitted"` patients with bed/ward.
3. Filter by Journey to see ED-admits vs Elective load.
4. Click row → ActiveAdmission detail for any patient.

### 14.9 Bed Manager — Bed Allocation

1. PAMS → BedDefinition/Index → see Vacant beds by ward / unit / category.
2. From any admission with no bed → click **Allocate Bed**.
3. Pick from list → INSERT `pams_bed_allocations` (Status=Active).
4. BedDefinition.BedStatus → Occupied.
5. PatientAdmission.WardNo + BedNo snapshot updated.

### 14.10 Pharmacist — Inpatient Drug

1. PAMS → Drug/PharmacyOrders → see active orders for inpatients.
2. Dispense → mark dispensed.
3. INSERT `pams_patient_charge_lines` (ChargeType="Pharmacy", MedicineInformationId, Quantity, UnitPrice).

---

## 15. Bug-Finder Tree — Common Issues & Where to Look

### 15.1 "Admission request not showing in PAMS queue"
```
Check PatientAdmissionRequest.PipelineStatus
├─ Pending → should be in main queue
├─ Accepted → moved to downstream stages (look in PatientAdmissionRequest/AdmissionList)
└─ Rejected → in cancellations
Also: Source filter — EmergencyAdmissions only shows Source="ED"
```

### 15.2 "Stage button disabled (can't proceed)"
- Each stage controller checks **previous-stage Done criteria**:
  - Workup → all `PreAdmissionWorkup.IsCleared=true`
  - Financial → `FinancialClearance.Status="Cleared"`
  - AdmissionGate → all `AdmissionChecklistItem.IsCleared=true` for that stage
  - Orientation → `PatientOrientation.IsCompleted=true`
- Check the missing checklist row in `_PamsTaskPanel`.

### 15.3 "AdmissionNo wrong format"
- Format `yy + 7 + seq` (Adm code=7). Memory: `project_admissionno_pattern`.
- `GenerateNumberService.GetNext("Adm")` — concurrency safety via UoW.

### 15.4 "Bed shows occupied but patient discharged"
```
pams_bed_allocations.VacatedAt IS NULL && Status="Active" ?
├─ YES → discharge didn't release bed; manually update VacatedAt + Status="Vacated"
│        AND BedDefinition.BedStatus="Vacant"
└─ NO → Vacated but BedDefinition stuck — manually fix BedDefinition
```

### 15.5 "Invoice missing lab charges"
```
PatientChargeLine WHERE PatientAdmissionId=X AND ChargeType="Lab"
├─ no rows → InvoiceService didn't pull from PatientInvestigation
│             → check: are PatientInvestigation rows tagged AdmissionId=X?
│             → if AdmissionId NULL, they're OPD orders, not admission orders
└─ rows missing UnitPrice → labTest.Price missing
```

### 15.6 "PatientInvestigation linked to wrong admission"
- `AdmissionId` must be set at insert time. If `AppointmentId` was set instead, the inpatient lab won't appear on admission timeline.
- Code comment: *"Admission link — separate from AppointmentId so the existing Appointment FK can't be violated by passing an admission GUID."*

### 15.7 "ER patient stuck in PAMS pending"
```
PatientAdmissionRequest.Source="ED" ?
├─ check EmergencyArrivalId set → if NULL, EMERG handoff was incomplete
├─ check PipelineStatus="Approved" (ER autosets this)
└─ check that EmergencyAdmissions/Index repository filter isn't excluding it
```

### 15.8 "Stage page redirects to picker (no admissionId)"
- Stage controllers fall back to `_AdmissionPicker.cshtml` when `admissionId` query string is missing.
- Pass admissionId via Url.Action: `Url.Action("Index", "FinancialClearance", new { admissionId = X })`.

### 15.9 "FinancialClearance.Status stuck on Pending"
- Status="Pending-Insurance" → waiting for insurance pre-auth (legitimate hold).
- Status="Pending" without insurance → cashier didn't tick Cleared.

### 15.10 "Workup row stays uncleared after result entered"
- `IsCleared` is independent of `Status="Completed"`. Doctor must explicitly clear (review result + sign).
- ClearedByUserId + ClearedAt set on click → triggers next stage availability.

### 15.11 "Orientation IsCompleted but no acknowledgement"
- `PatientAcknowledged` must also be true for JCI compliance.
- Form validation: if patient incapable, family attendant signs → still tick PatientAcknowledged.

### 15.12 "Vitals don't appear on ActiveAdmission chart"
- `AdmissionVital.PatientAdmissionId` must match.
- Trend chart queries `RecordedAt >= AdmissionDate` — old vitals from prior admissions filtered out.

### 15.13 "Charges duplicated"
- Each chargeable event should INSERT exactly one `PatientChargeLine`. If duplicates appear, check the calling service for double-fire (e.g., drug admin form submit twice).
- Quick fix: dedupe by `(PatientAdmissionId, MedicineInformationId, ChargeDate, ChargeType)` for drugs.

### 15.14 "Journey is null on admission"
- `EnumAdmissionJourney?` is nullable (memory: `feedback_new_columns_nullable`). Legacy admissions pre-migration won't have Journey set.
- Fix: re-classify in PAMS via re-open Edit and pick Journey.

### 15.15 "Checklist seed empty for new admission"
- `IAdmissionChecklistService.SeedFor(admissionId)` should seed default items per stage on admission creation.
- If empty: seed call wasn't made — fire `SeedFor` manually from controller.
- Memory: `PAMS-CHECKLIST-ITEM-KEYS.md` documents canonical ItemKey values.

### 15.16 "BedDefinition dropdown empty when allocating"
- Repository filters `BedStatus="Vacant"` AND `IsActive=true`.
- Bed master not seeded? Run `SeedPamsController/Index`.

### 15.17 "Lab suggestions not appearing"
- `IPamsLabService.SuggestLabsForJourney(journey)` requires `Journey` set on the admission.
- If `Journey` is null → no suggestions. Fix on admission Edit.

### 15.18 "Cost estimation totals wrong"
- `PatientCostEstimation` has a legacy `int PatientId` AND a modern `Guid? PatientFkId`. Make sure new code uses `PatientFkId` — the int field is legacy.

### 15.19 "Discharge happens but TotalAmount is 0"
- `InvoiceService.GenerateForAdmission` writes back to `PatientAdmission.TotalAmount`. If 0, either:
  - No charge lines exist (free admission?) — verify charges were recorded
  - Generator failed silently — check Serilog for SaveChanges error

### 15.20 "BedAllocation transferred but two beds show occupied"
- Intra-hospital transfer: old row should be Status="Transferred" with VacatedAt set; new row Status="Active". If both Active → transfer service didn't close old row first.

---

## 16. Glossary

| Term | Meaning |
|---|---|
| **PAMS** | Patient Admission Management System |
| **AdmissionNo** | `yy + 7 + seq` (e.g., 257000123) — generated by `GenerateNumberService` (Adm code=7) |
| **Journey** | One of 4: Direct / DoctorReferral / Emergency / PrePlanned |
| **PAMS Stage** | One of 5: Workup → Financial → Registration → AdmissionGate → Orientation |
| **AdmissionRequest** | Intake row — `pams_patient_admission_requests` (pre-admission) |
| **PatientAdmission** | Header row — `pcare_patient_admissions` (post-acceptance) |
| **Workup** | Pre-admission investigations (ECG, X-ray, blood, anesthesia review) |
| **FinancialClearance** | Deposit + insurance verification step |
| **AdmissionGate** | Final go/no-go before bed allocation |
| **Orientation** | Ward-introduction by nurse (JCI PFR.2) |
| **AdmissionVital** | Nursing-round vitals (every ~4h) — separate from OPD `PatientVital` |
| **PatientChargeLine** | Single billable event — Bed / Drug / Pharmacy / Procedure / Service / Lab / Imaging |
| **PatientCostEstimation** | Pre-admission estimate (built from cost template) |
| **BedDefinition** | Bed master — gender, class, type, daily charge |
| **BedAllocation** | Patient-to-bed assignment row (Active / Vacated / Transferred) |
| **ChecklistItem** | Per-stage task with IsCleared flag |
| **PipelineStatus** | Modern intake state — Pending / Accepted / Rejected |
| **Source** | OPD / ED / Elective / Newborn / Transfer-In / Direct |
| **PCARE** | Patient Care module (OPD) — owns `PatientAdmission` row |
| **EMERG** | Emergency Department — handoffs to PAMS via `EmergencyArrivalId` |
| **LIS** | Lab Information System |
| **FACILITY** | Building / Floor / Room / RoomUnit master |
| **JCI PFR.2** | Joint Commission International — Patient & Family Rights orientation standard |
| **AuditableEntity** | Base class — Id (Guid), Created*, LastModified*, IsActive, IsDeleted |

---

**End of PAMS Reference.**
Companion docs:
- [PCARE-COMPLETE-REFERENCE.md](../PCARE/PCARE-COMPLETE-REFERENCE.md) — OPD / Consultation
- [EMERG-COMPLETE-REFERENCE.md](../EMERG/EMERG-COMPLETE-REFERENCE.md) — Emergency Department
- [PAMS-USER-FLOW.md](PAMS-USER-FLOW.md) — Existing flow walkthrough
- [PAMS-COMPLETE-FLOW.md](PAMS-COMPLETE-FLOW.md) — Existing complete flow
- [PAMS-PAGE-GUIDE.md](PAMS-PAGE-GUIDE.md) — Page-by-page guide
- [PAMS-CHECKLIST-ITEM-KEYS.md](PAMS-CHECKLIST-ITEM-KEYS.md) — Canonical checklist keys
- [PAMS-INVOICE-LAB-INTEGRATION-PLAN.md](PAMS-INVOICE-LAB-INTEGRATION-PLAN.md) — Invoice + lab integration plan
- [PAMS-ADMISSION-SOURCES.md](PAMS-ADMISSION-SOURCES.md) — Admission sources detail
- [ADMISSION-LABTEST-LINK.md](ADMISSION-LABTEST-LINK.md) — Admission-lab linkage swap doc
- [PAMS-USER-JOURNEY-DEMO-BD.md](PAMS-USER-JOURNEY-DEMO-BD.md) — Bengali demo journey
- [PAMS-JOURNEY-TEST-GUIDE-BN.md](PAMS-JOURNEY-TEST-GUIDE-BN.md) — Bengali journey test
