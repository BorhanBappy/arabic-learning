# PAMS — Database Design

**Module:** Patient Admission Management System (Inpatient / Admission Area)
**Table prefix:** `pams_<snake_case>` (admission header lives in `pcare_patient_admissions`)
**All entities inherit:** `AuditableEntity` (Id Guid, Created/LastModified, CreatedBy/LastModifiedBy, IsActive, IsDeleted)
**Last updated:** 2026-05-15 (added 2-step bed allocation + doctor-ordered tests)

---

## 1. Module Boundary

**Owned by PAMS:**
- Admission request intake (`PatientAdmissionRequest`)
- 5-stage workflow data (Workup → Financial → Registration → AdmissionGate → Orientation)
- Pre-admission investigations (`PreAdmissionWorkup`)
- Financial clearance + deposits (`FinancialClearance`, `PatientCostEstimation`)
- Admission vitals — nursing rounds (`AdmissionVital`)
- Patient orientation — JCI PFR.2 (`PatientOrientation`)
- Stage checklist (`AdmissionChecklistItem`)
- Bed master + allocation (`BedDefinition`, `BedAllocation`)
- Charge accumulation (`PatientChargeLine` — Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging)
- Cancellation, consultation requests, risk scoring, nursing care plan, sterilization, referral hospital, admission type, waiting list, invoice generation.

**Not owned by PAMS:**
- Patient / Doctor / Appointment master → **ACARE**
- `PatientAdmission` header row itself → **PCARE** (keeps inpatient row in clinical area)
- Vital sign master → **PCARE**
- Lab test orders → **LIS** (via `PatientInvestigation.AdmissionId`)
- Emergency arrival → **EMERG** (`EmergencyArrival → PatientAdmissionRequest`)
- Room/Floor master → **FACILITY** (`RoomUnit`)

---

## 2. Entity Inventory

### 2.1 `pcare_patient_admissions` — PatientAdmission (header, in PCARE)

| Column | Type | Notes |
|---|---|---|
| AdmissionNo | string | `yy + 7 + seq` via `GenerateNumberService` (Adm code = 7) |
| PatientId | Guid Required | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BuildingName, WardNo, BedNo | string | snapshot |
| AdmissionDate | DateTime | — |
| DischargeDate | DateTime? | — |
| Status | `EnumAdmissionStatus` | Admitted / Discharged / Transferred / Cancelled / Deceased / Referred |
| **Journey** | `EnumAdmissionJourney?` | Direct / DoctorReferral / Emergency / PrePlanned |
| BedFee, OthersFee?, DiscountAmount?, TotalAmount | decimal | billing snapshot |
| DischargeReason, Remarks | string | — |

All PAMS tables FK to `PatientAdmissionId` → this row.

### 2.2 `pams_patient_admission_requests` — Intake

| Column | Type | Notes |
|---|---|---|
| Department, Doctor (text), AdmissionType (text), BedType | string | denorm for backward-compat |
| StayLengthValue, StayLengthType | int / string | — |
| PatientName, Mobile, Email | string | — |
| AdmissionRequestOn | DateTime | — |
| ReasonForRequest, DietPreference, Priority, ProbableDiagnosis | string | — |
| AdvanceAmount | decimal | — |
| RequestStatus *(legacy)* | string | Approved / Pending / Rejected |
| **PatientId** | Guid? | → `acare_patients` |
| **DoctorId** | Guid? | → `acare_doctors` |
| **AdmissionTypeId** | Guid? | → `pams_admission_types` |
| **DepartmentId** | Guid? | → `acare_departments` |
| **EmergencyArrivalId** | Guid? | → `emerg_arrivals` (set only when Source = "ED") |
| **Source** | string | OPD / ED / Elective / Newborn / Transfer-In / Direct |
| **PipelineStatus** | string | Pending / Accepted / Rejected (modern state) |

### 2.2a `pams_admission_request_tests` — AdmissionRequestTest ⭐ NEW (2026-05-15)

**Why this table:** Doctor at OPD already knows what tests are needed. The request form lets them tick-box those tests; on Accept, each row is materialized into a `PatientInvestigation` so nurses see the test list on Workup without re-entering anything.

| Column | Type | Notes |
|---|---|---|
| **PatientAdmissionRequestId** | Guid (required) | → `pams_admission_requests` (cascade delete) |
| **LabTestId** | Guid (required) | → `lis_lab_tests` (cascade delete) |
| ClinicalNote | nvarchar(500) nullable | Optional doctor note on this test |

**Lifecycle:**
```
OPD doctor selects tests → AdmissionRequestTest rows (one per LabTest)
                          ↓
Booking Officer "Accept" → For each AdmissionRequestTest:
                            CREATE PatientInvestigation (AdmissionId set, Status='Ordered')
                          ↓
Ward Nurse enters result → UPDATE PatientInvestigation (Status='ResultReady')
```

### 2.3 `pams_pre_admission_workups` — PreAdmissionWorkup

PatientAdmissionId?, AdmissionRequestId?, PatientId?, InvestigationType (Lab/Imaging/Cardiology/Anesthesia/Other), OrderedAt, OrderedByDoctorId?, Status (Pending/InProgress/Completed/Cleared), ResultSummary, ResultDate?, IsCleared, ClearedByUserId?, ClearedAt?, Notes.

### 2.4 `pams_financial_clearances` — FinancialClearance

PatientAdmissionId?, PatientId?, CapturedByUserId?, EstimateAmount?, DepositAmount?, InsuranceCoverage?, PaymentMode, Status (Pending/Cleared/Pending-Insurance/Waived), CapturedAt?, Notes.

### 2.5 `pams_patient_orientations` — PatientOrientation

PatientAdmissionId?, PatientId?, OrientationDate, ConductedByUserId?, AreasCovered (CSV — WardLayout, Bathroom, CallButton, VisitingHours, FireExit, Mealtime, ...), PatientAcknowledged, IsCompleted, CompletedAt?.

### 2.6 `pams_admission_vitals` — AdmissionVital (nursing rounds)

PatientAdmissionId?, RecordedAt, RecordedByUserId?, BPSystolic?, BPDiastolic?, Pulse?, RespiratoryRate?, Temperature? (Fahrenheit), SpO2?, PainScore? (0-10), GcsScore? (3-15), Notes.

> Why separate from `pcare_vital_signs`? Nursing rounds (every ~4h) need fast queries without OPD joins.

### 2.7 `pams_admission_checklist_items` — AdmissionChecklistItem

PatientAdmissionId?, PatientAdmissionRequestId?, **Stage** (Workup / Financial / Registration / AdmissionGate / Orientation — same vocabulary as `EnumPamsStage`), ItemKey (e.g. `labs_ordered`, `wristband_printed`, `topic_visiting_hours`), ItemLabel, IsCleared, ClearedAt?, ClearedByUserId?, IntValue?, Notes, SortOrder.

### 2.8 `pams_bed_definitions` — BedDefinition (master) — **single source of truth**

**Why this table:** "What beds exist, what's the price, what's the status?" — all answered here. No parallel ward master, no parallel bed catalog elsewhere in PAMS.

| Column | Type | Why |
|---|---|---|
| **BedNumber** | string | "101", "201" — patient-facing identifier |
| **DailyCharge** | decimal? | Drives bed-fee on discharge + cost-estimation total |
| **BedStatus** | string | `Vacant` / `Occupied` / `Under Maintenance` / `Reserved` — availability filter |
| **ServiceCenter** | string | **Ward identifier** — drives 2-step allocation Ward dropdown (ICU / General Ward / HDU / ER / Cabin per `EnumPamsWard`) |
| Department | string | Department this bed serves |
| BedGender | string | Male / Female / Unisex |
| BedClass | string | General / Semi-Private / Private |
| BedType | string | Regular / ICU / Isolation |
| BedCategory | string | Pediatric / Maternity / General |
| Unit | string | Unit A / Unit B (sub-zone within ward) |
| DepartmentId | Guid? | → `acare_departments` |
| RoomUnitId | Guid? | → `facility_room_units` (optional FACILITY link) |
| IsolationCapable | bool | Negative-pressure capable |

**Used by:**
- Step 1 Ward dropdown: `SELECT DISTINCT ServiceCenter FROM pams_bed_definitions`
- Step 2 Bed picker: filtered by `ServiceCenter = @reservedWard AND BedStatus IN ('Vacant','Available','Reserved')`
- Cost Estimation: `DailyCharge × days` → Bed line
- Discharge bill: same as cost estimation but with actual days

### 2.9 `pams_bed_allocations` — BedAllocation

**Why this table:** Records which patient is on which bed *over time*. One open row per active admission. Multiple rows per admission if the patient is transferred between beds.

| Column | Type | Notes |
|---|---|---|
| PatientAdmissionId | Guid? | → `pcare_patient_admissions` |
| RoomUnitId | Guid? | → `facility_room_units` (optional — for FACILITY hierarchy) |
| BedDefinitionId | Guid? | → `pams_bed_definitions` (THE bed identity — null in Step 1) |
| **ReservedWard** ⭐ NEW | nvarchar(50)? | Step 1 of 2-step allocation — stores `EnumPamsWard` name (e.g., `"ICU"`) |
| AllocatedAt | DateTime | Row create time |
| VacatedAt | DateTime? | When row closed (discharge/transfer) — null = currently open |
| Status | string | `WardReserved` (Step 1) → `Active` (Step 2) → `Vacated` / `Transferred` |
| Notes | string | — |

**2-step lifecycle:**
```
Step 1 (Admission Officer):
   INSERT (ReservedWard='ICU', BedDefinitionId=NULL, Status='WardReserved')
Step 2 (Ward Nurse):
   UPDATE same row → BedDefinitionId=<id>, Status='Active'
```
Same row, no parallel reservation table — clean audit trail.

### 2.10 `pams_patient_charge_lines` — PatientChargeLine (billing spine)

PatientCostEstimationId?, **PatientAdmissionId?** (the billing anchor), PatientId?, **ChargeType** (Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging), RoomUnitId? (Bed), MedicineInformationId? (Drug/Pharmacy), ProcedureId?, MedicalServiceId?, ItemName, Quantity, UnitPrice, TotalAmount, ChargeDate, Notes.

### 2.11 `pams_patient_cost_estimations` — PatientCostEstimation

Legacy `PatientId int` + modern `PatientFkId Guid?` → `acare_patients`; Department, DoctorId (legacy text), CostTemplateId, Remarks, EstimatedDate, AdditionalCost / Reason, TotalCost, **PatientAdmissionId?**; nav children: PatientBedCharge, PatientProcedureCharge, PatientPharmacyCharge, PatientDrugCharge, PatientServiceCharge.

### 2.12 Other Entities

| File | Purpose |
|---|---|
| `AdmissionType.cs` | Master: Elective, Emergency, Newborn, Day-care, Transfer-In |
| `AdmissionCancellation.cs` | Cancellation reason log |
| `ConsultationRequest.cs` | Cross-team consult requests during admission |
| `WaitingListEntry.cs` | Patients held when no bed available |
| `RiskScore.cs` / `RiskPredictor.cs` | Risk scoring master + per-patient score |
| `NursingCarePlan.cs` + `NursingCarePlanItem.cs` + `NursingInstruction.cs` + `NursingIntervention.cs` | Care-plan structure |
| `PatientProblem.cs` / `ExpectedOutcome.cs` | Problem-outcome pairs |
| `Sterilization.cs` / `PatientSterilization.cs` | Sterilization log |
| `ReferralHospital.cs` | Referral hospital master |
| `PatientBedCharge` / `PatientDrugCharge` / `PatientPharmacyCharge` / `PatientProcedureCharge` / `PatientServiceCharge` | Child rows under `PatientCostEstimation` |

---

## 3. Why Each Table — Purpose Map

প্রতিটা table কী কাজে আছে, কে use করে, কখন write হয় — সব এক জায়গায়:

### 🟦 Group 1 — Intake (request stage)
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pams_admission_requests` | ভর্তির আবেদন (header) | Receptionist / OPD Doctor | PlannedAdmissions, EmergencyAdmissions, Dashboard |
| `pams_admission_request_tests` ⭐ | Doctor-ordered tests at request time | Doctor (multi-select) | Accept → materializes to PatientInvestigation |
| `pams_admission_cancellations` | Cancel reason + refund status | Officer | PamsCancellations page, KPI ≤3% |
| `pams_waiting_list_entries` | Queue when bed nai | Bed Manager | WaitingList page, auto-promote engine |

### 🟦 Group 2 — Admission header (PCARE area)
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pcare_patient_admissions` | **The spine** — AdmissionNo, Journey, Status, dates | AcceptAsync | সব PAMS pages, ACARE Invoice, PCARE Chart |

### 🟦 Group 3 — Pre-admission stage data
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pams_pre_admission_workups` | Free-text workup (Lab/Imaging/Cardiology) | Doctor / Nurse | PreAdmissionWorkup page |
| `pcare_patient_investigations` | Specific lab orders (with AdmissionId) | AcceptAsync (from request) OR PreAdmissionWorkup "Order & Bill" | Workup result panel, ActiveAdmission Lab card |
| `pams_financial_clearances` | Deposit + insurance + status | Cashier | FinancialClearance page, Dashboard |
| `pams_patient_cost_estimations` | Estimate header (TotalCost) | Counsellor (Save mode) | PatientCostEstimation page, Invoice rollup |
| `pams_risk_scores` | Per-admission risk score | Nurse Manager | RiskPredictor page, NursingCarePlan trigger |

### 🟦 Group 4 — Day-of-admission
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pams_admission_checklist_items` | 5-stage tasks (Workup/Financial/Reg/Gate/Orientation) | Operator clicks "Done" | Stage pages, ActiveAdmission |
| `pams_bed_definitions` | **Bed master** (price, status, ward) | Admin (master setup) | Ward dropdown, Bed picker, Cost Est., Discharge |
| `pams_bed_allocations` | Patient ↔ Bed over time | Officer (Step 1) + Nurse (Step 2) | AdmissionChecklist, ActiveAdmission, BedMap |
| `pams_patient_orientations` | 11-topic patient briefing | Ward Nurse | Orientation page |

### 🟦 Group 5 — Active stay (continuous writes)
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pams_admission_vitals` | Q4h nursing rounds | Ward Nurse | ActiveAdmission Vitals card, trending |
| `pams_doctor_rounds` | Duty + Consultant round notes | Duty Doctor + Consultant | DoctorRound timeline |
| `pams_medicine_administrations` | Dose Given / Skipped log | Ward Nurse | ActiveAdmission Medicine card |
| `pams_consultation_requests` | Specialist consult request + response | Primary Doctor → Specialist | Consultations page, ActiveAdmission |

### 🟦 Group 6 — Billing spine
| Table | কী রাখে | লেখে কে | পড়ে কোথায় |
|---|---|---|---|
| `pams_patient_charge_lines` | **Every charge** (Bed/Lab/Drug/Procedure/Service) | Multiple paths — Workup order, CostEstimation save, Discharge bed-fee | ACARE Invoice aggregation |

### 🟦 Group 7 — Master data (one-time setup)
| Table | কী রাখে | কে set করে |
|---|---|---|
| `pams_admission_types` | Elective / Emergency / Day-care / Transfer / Newborn | Admin |
| `pams_nursing_care_plans` (+ items + instructions + interventions) | Diagnosis-wise care templates | Nursing Director |
| `pams_risk_predictors` | Morse / Caprini / Braden scoring rules | Quality Officer |
| `pams_referral_hospitals` | External hospital directory | Admin |
| `pams_patient_sterilizations` + `pams_sterilizations` | Sterilization kit definitions | Sterilization Dept |
| `lis_lab_tests` (LIS) | Lab catalogue (name, code) | LIS Admin — PAMS reads only |
| `pcare_medical_services` (PCARE) | **Billing prices** (ServiceFee) per LabTest/Procedure | PCARE Admin — PAMS reads only |
| `facility_room_units` (FACILITY) | Ward → Room → RoomUnit hierarchy | FACILITY Admin — PAMS reads via RoomUnitId |

---

## 4. Final Table Map (all PAMS tables in one place)

```
┌──────────────────────────── INTAKE ─────────────────────────────┐
│                                                                  │
│  pams_admission_requests                                         │
│        │                                                         │
│        ├─── pams_admission_request_tests ⭐ ─→ lis_lab_tests     │
│        ├─── pams_admission_cancellations                         │
│        └─── pams_waiting_list_entries                            │
│                                                                  │
└─────────────────────┬────────────────────────────────────────────┘
                      │ Accept
                      ▼
┌──────── HEADER (in PCARE area) ──────┐
│                                       │
│  pcare_patient_admissions             │   ← THE SPINE
│        │                              │   AdmissionNo / Journey / Status
└────────┼──────────────────────────────┘
         │
         ├──── PRE-ADMISSION STAGE ────────────────────────────────┐
         │   pams_pre_admission_workups                            │
         │   pcare_patient_investigations (AdmissionId FK)         │
         │   pams_financial_clearances                             │
         │   pams_patient_cost_estimations                         │
         │       ├── (5 legacy child tables)                       │
         │   pams_risk_scores                                      │
         │                                                          │
         ├──── DAY-OF-ADMISSION ────────────────────────────────────┤
         │   pams_admission_checklist_items (Stage = Enum string)  │
         │   pams_bed_allocations (Step1→ReservedWard, Step2→Bed)  │
         │   pams_patient_orientations (11-topic)                  │
         │                                                          │
         ├──── ACTIVE STAY ─────────────────────────────────────────┤
         │   pams_admission_vitals                                  │
         │   pams_doctor_rounds                                     │
         │   pams_medicine_administrations                          │
         │   pams_consultation_requests                             │
         │                                                          │
         └──── BILLING ─────────────────────────────────────────────┘
              pams_patient_charge_lines (all ChargeType in one)
                  │
                  └─→ ACARE.Invoice aggregation

┌────────── MASTER DATA (one-time setup) ──────────┐
│                                                   │
│  pams_admission_types        ─┐                   │
│  pams_bed_definitions        ─┤  Ward dropdown,   │
│      ServiceCenter ────────────┘  bed price,      │
│                                   discharge calc  │
│                                                   │
│  pams_nursing_care_plans                          │
│      ├── pams_nursing_care_plan_items             │
│      ├── pams_nursing_instructions                │
│      └── pams_nursing_interventions               │
│                                                   │
│  pams_risk_predictors                             │
│  pams_referral_hospitals                          │
│  pams_patient_sterilizations + pams_sterilizations│
│                                                   │
└───────────────────────────────────────────────────┘

┌────────── EXTERNAL FKs (read-only from PAMS) ──────────┐
│                                                          │
│  acare_patients               (patient identity)         │
│  acare_doctors                (doctor identity)          │
│  acare_departments            (department)               │
│  emerg_arrivals               (ED handoff)               │
│  facility_room_units          (FACILITY hierarchy)       │
│  pcare_medicine_informations  (drug catalogue)           │
│  pcare_procedures             (procedure catalogue)      │
│  pcare_medical_services       (billing prices)           │
│  lis_lab_tests                (lab catalogue)            │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## 5. ER Diagram (Text)

```
                            ┌────────────────────────────┐
                            │   acare_patients (master)  │◄────┐
                            └────────────┬───────────────┘     │
                                         │ PatientId           │
   ┌─────────────────────────┐           │                     │
   │ emerg_arrivals (EMERG)  │── EmergencyArrivalId ──┐        │
   └─────────────────────────┘                        │        │
                                                      ▼        │
                       ┌────────────────────────────────────┐  │
                       │ pams_patient_admission_requests    │  │
                       │ (intake — Source: OPD/ED/Direct…)  │  │
                       │ PipelineStatus: Pending/Accepted   │  │
                       └────────────────┬───────────────────┘  │
                                        │ AdmissionRequestId   │
                                        ▼                      │
                       ┌────────────────────────────────────┐  │
                       │ pcare_patient_admissions  ◄────────┼──┘
                       │ (header — AdmissionNo, Journey,    │
                       │  Status, Bed/WardNo, TotalAmount)  │
                       └────────────┬───────────────────────┘
                                    │ PatientAdmissionId (the spine)
   ─────────────────────────────────┴─────────────────────────────────
     │           │            │            │           │            │
     ▼           ▼            ▼            ▼           ▼            ▼
   pre_       financial_   patient_     admission_  admission_   bed_
   admission  clearances   orient-      checklist_  vitals       allocations
   _workups   (Stage 2)    ations       items       (nursing      │
   (Stage 1)               (Stage 5)    (per-stage) rounds)        ▼
                                                              BedDefinition
                                                                  │
                                                                  ▼
                                                          patient_charge_lines
                                                                  │
                                                                  ▼
                                                  PatientCostEstimation
                                                  + 5 charge child tables

  Cross-area FKs:
    PatientChargeLine.RoomUnitId            → facility_room_units
    PatientChargeLine.MedicineInformationId → pcare_medicine_informations
    PatientChargeLine.ProcedureId           → pcare_procedures
    PatientChargeLine.MedicalServiceId      → pcare_medical_services
    PatientInvestigation.AdmissionId        → pcare_patient_admissions
                                              (binds admission ↔ lab order)
```

---

## 6. Enums

### 6.1 `EnumAdmissionJourney`

| Value | Name | Origin |
|---|---|---|
| 0 | Direct | Walk-in counter |
| 1 | DoctorReferral | OPD doctor referral |
| 2 | Emergency | EMERG disposition (AdmitWard / AdmitICU) |
| 3 | PrePlanned | Scheduled elective |

### 6.2 `EnumPamsStage`

```
Workup (0) → Financial (1) → Registration (2) → AdmissionGate (3) → Orientation (4)
```

### 6.3 `EnumPamsWard` ⭐ NEW (2026-05-15)

```
ICU, GeneralWard, HDU, ER, Cabin
```
ToString() value matches `BedDefinition.ServiceCenter` strings and `BedAllocation.ReservedWard`.

### 6.4 `EnumAdmissionStatus`

`Admitted → Discharged | Transferred | Cancelled | Deceased | Referred`

### 6.5 PipelineStatus (PatientAdmissionRequest)

`Pending → Accepted (→ PatientAdmission created) | Rejected`

### 6.6 PreAdmissionWorkup.Status

`Pending → InProgress → Completed → Cleared (IsCleared = true)`

### 6.7 PatientInvestigation.Status (used by Workup test result panel)

`Ordered → SampleCollected → ResultReady`

### 6.8 FinancialClearance.Status

`Pending → Pending-Insurance → Cleared` (or `Waived`)

### 6.9 BedAllocation.Status ⭐ EXTENDED

`WardReserved (Step 1) → Active (Step 2) → Vacated | Transferred`

### 6.10 BedDefinition.BedStatus

`Vacant ↔ Occupied`; `Under Maintenance`; `Reserved`.

---

## 7. Schema Decisions (Locked)

| Decision | Reason |
|---|---|
| `PatientAdmission.Journey` nullable | New column on existing table — avoid migration backfill failures |
| `PatientInvestigation.AdmissionId` (new column, not reuse `AppointmentId`) | Reusing `AppointmentId` would violate its FK to `Appointment` — see logic doc |
| `AdmissionNo` format `yy + 7 + seq` | Aligns with PatientID generator (`GenerateNumberService` Adm code = 7) |
| `AdmissionVital` separate from `pcare_vital_signs` | Nursing-round queries need to be fast without OPD joins |
| `PatientChargeLine` is the single billing spine | Reused across Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging — no new invoice entity |
| All new columns nullable | Per `feedback_new_columns_nullable` to avoid migration breakage |
| `BedAllocation.ReservedWard` nullable string ⭐ | 2-step allocation — Officer reserves ward (Step 1) before Nurse picks bed (Step 2). Same row, two updates. |
| `pams_admission_request_tests` is a link table (not collection on request) ⭐ | Clean many-to-many; cascade delete from request keeps it tidy. |
| Ward dropdown = distinct `ServiceCenter` (not hardcoded) ⭐ | If a hospital later adds "Pediatric Ward", the dropdown picks it up automatically without code change. |
| Doctor-ordered tests carried via `PatientInvestigation` (not duplicate) ⭐ | Accept materializes once; nurse, LIS, invoice all read the same row. |

---

## 8. Migrations (run via `dotnet ef migrations add …`)

Key recent migrations:
1. `AddJourneyToPatientAdmission` — adds nullable `Journey` to `pcare_patient_admissions`.
2. `AddAdmissionIdToPatientInvestigation` — adds nullable `AdmissionId` FK to `pcare_patient_investigations`.
3. `AddPamsPreAdmissionWorkupOrientationVitals` — 3 new entities (Workup/Orientation/Vitals).
4. `AddAdmissionIdAndJourneyToPatientInvestigations` — admission/journey linkage for lab orders.
5. `AddReservedWardToBedAllocation` ⭐ 2026-05-15 — 2-step bed allocation (`pams_bed_allocations.ReservedWard nvarchar(50) null`).
6. `AddAdmissionRequestTests` ⭐ 2026-05-15 — doctor-ordered tests link table (`pams_admission_request_tests`).

Standard command:
```
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```
