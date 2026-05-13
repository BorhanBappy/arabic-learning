# PAMS — Database Design

**Module:** Patient Admission Management System (Inpatient / Admission Area)
**Table prefix:** `pams_<snake_case>` (admission header lives in `pcare_patient_admissions`)
**All entities inherit:** `AuditableEntity` (Id Guid, Created/LastModified, CreatedBy/LastModifiedBy, IsActive, IsDeleted)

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

### 2.8 `pams_bed_definitions` — BedDefinition (master)

Department, BedGender (Male/Female/Unisex), BedStatus (Vacant/Occupied/Under Maintenance), BedClass (General/Semi-Private/Private), ServiceCenter (ER/ICU/General Ward), BedType (Regular/ICU/Isolation), BedCategory (Pediatric/Maternity/General), Unit, BedNumber, DepartmentId?, RoomUnitId? → `facility_room_units`, DailyCharge?, IsolationCapable.

### 2.9 `pams_bed_allocations` — BedAllocation

PatientAdmissionId?, RoomUnitId?, BedDefinitionId?, AllocatedAt, VacatedAt?, Status (Active/Vacated/Transferred), Notes.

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

## 3. ER Diagram (Text)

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

## 4. Enums

### 4.1 `EnumAdmissionJourney`

| Value | Name | Origin |
|---|---|---|
| 0 | Direct | Walk-in counter |
| 1 | DoctorReferral | OPD doctor referral |
| 2 | Emergency | EMERG disposition (AdmitWard / AdmitICU) |
| 3 | PrePlanned | Scheduled elective |

### 4.2 `EnumPamsStage`

```
Workup (0) → Financial (1) → Registration (2) → AdmissionGate (3) → Orientation (4)
```

### 4.3 `EnumAdmissionStatus`

`Admitted → Discharged | Transferred | Cancelled | Deceased | Referred`

### 4.4 PipelineStatus (PatientAdmissionRequest)

`Pending → Accepted (→ PatientAdmission created) | Rejected`

### 4.5 PreAdmissionWorkup.Status

`Pending → InProgress → Completed → Cleared (IsCleared = true)`

### 4.6 FinancialClearance.Status

`Pending → Pending-Insurance → Cleared` (or `Waived`)

### 4.7 BedAllocation.Status

`Active → Vacated | Transferred`

### 4.8 BedDefinition.BedStatus

`Vacant ↔ Occupied`; `Under Maintenance`.

---

## 5. Schema Decisions (Locked)

| Decision | Reason |
|---|---|
| `PatientAdmission.Journey` nullable | New column on existing table — avoid migration backfill failures |
| `PatientInvestigation.AdmissionId` (new column, not reuse `AppointmentId`) | Reusing `AppointmentId` would violate its FK to `Appointment` — see logic doc |
| `AdmissionNo` format `yy + 7 + seq` | Aligns with PatientID generator (`GenerateNumberService` Adm code = 7) |
| `AdmissionVital` separate from `pcare_vital_signs` | Nursing-round queries need to be fast without OPD joins |
| `PatientChargeLine` is the single billing spine | Reused across Bed/Drug/Pharmacy/Procedure/Service/Lab/Imaging — no new invoice entity |
| All new columns nullable | Per `feedback_new_columns_nullable` to avoid migration breakage |

---

## 6. Migrations (run via `dotnet ef migrations add …`)

Key recent migrations:
1. `AddJourneyToPatientAdmission` — adds nullable `Journey` to `pcare_patient_admissions`.
2. `AddAdmissionIdToPatientInvestigation` — adds nullable `AdmissionId` FK to `pcare_patient_investigations`.
3. `AddPamsPreAdmissionWorkupOrientationVitals` — 3 new entities (Workup/Orientation/Vitals).
4. `AddAdmissionIdAndJourneyToPatientInvestigations` — admission/journey linkage for lab orders.

Standard command:
```
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```
