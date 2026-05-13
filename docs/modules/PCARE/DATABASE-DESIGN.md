# PCARE — Database Design

**Module:** Patient Care (OPD / Consultation core)
**Table prefix:** `pcare_<snake_case>`
**All entities inherit:** `AuditableEntity` (Id Guid + Created/LastModified/CreatedBy/LastModifiedBy + IsActive + IsDeleted)

---

## 1. Module Boundary

**Owned by PCARE:**
- OPD clinical data (prescriptions, complaints, vitals, allergies, diagnoses, procedures, investigations, medicines)
- Master data: diseases, medicines, generic types, diagnosis tests, modalities, dosages, units
- Doctor consultation desk
- Prescription printing
- Patient chart timeline
- Investigations (Radiology) + Lab bridge to LIS
- Inpatient `PatientAdmission` **header row** (full workflow lives in PAMS)

**Not owned by PCARE:**
- Patient registration → **ACARE**
- Appointments / Slots → **ACARE**
- Doctor profile master → **ACARE** (PCARE has `DoctorProfile` view only)
- Lab result entry → **LIS** (PCARE has `LabResult` reference)
- Admission workflow stages → **PAMS**
- Emergency arrival → **EMERG**

---

## 2. Clinical Encounter Entities

| Entity | Key Columns | FK / Nav |
|---|---|---|
| **Prescription** | PatientId, DoctorId?, AppointmentId?, Remarks, NextFollowUp? | → Patient/Doctor/Appointment (ACARE); children: Medicines, DiagnosisTests, Complaints, Diseases, Investigations, Procedures, Vitals, Allergies |
| **PatientMedicine** | PatientId, Medicine, GenericName, Dosage, DosageComment, Duration, DurationUnit, Availability, PrescriptionId?, AppointmentId?, MedicineInformationId? | → Patient, Prescription, Appointment, MedicineInformation |
| **PatientComplaint** | PatientId, Remarks, ComplaintState (bool), ComplaintHistory, PrescriptionId?, AppointmentId?, ComplaintId?, NurseQuickEntryId? | → Patient, Prescription, Appointment, Complaint, NurseQuickEntry |
| **PatientDisease** | PatientId, Remarks, DiseaseState, DiseaseHistory, PrescriptionId?, AppointmentId?, DiseaseId? | → Patient, Prescription, Appointment, Disease |
| **PatientVital** | PatientId, VitalSignId, Value, AppointmentId?, PrescriptionId?, NurseQuickEntryId? | → Patient, VitalSign, Appointment, Prescription, NurseQuickEntry |
| **PatientAllergy** | PatientId, AllergyId?, Reaction, Severity, AppointmentId?, PrescriptionId? | → Patient, Allergy, Appointment, Prescription |
| **PatientDiagnosisTest** | PatientId, DiagnosisTestId, Result, Comments, AppointmentId?, PrescriptionId? | → Patient, DiagnosisTest, Appointment, Prescription |
| **PatientProcedure** | PatientId, ProcedureId, Notes, AppointmentId?, PrescriptionId? | → Patient, Procedure, Appointment, Prescription |
| **PatientInvestigation** | PatientId, InvestigationHistory, PrescriptionId?, AppointmentId?, **LabTestId?**, **AdmissionId?** | → Patient, Prescription, Appointment, LabTest (LIS), **PatientAdmission** (admission-driven order) |
| **NurseQuickEntry** | PatientId, AppointmentId?, Notes | Nurse pre-doctor capture |

Every clinical-encounter entity carries `PatientId` (ACARE) Required + (usually) `AppointmentId` (ACARE) nullable.

---

## 3. PatientAdmission Header (sits in PCARE, owned operationally by PAMS)

| Column | Type | Notes |
|---|---|---|
| AdmissionNo | string | `yy + 7 + seq` via `GenerateNumberService` (Adm = 7) |
| PatientId | Guid Required | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BuildingName, WardNo, BedNo | string | snapshot |
| AdmissionDate | DateTime | — |
| DischargeDate | DateTime? | — |
| **Status** | `EnumAdmissionStatus` | Admitted / Discharged / Transferred / Cancelled / Deceased / Referred |
| **Journey** | `EnumAdmissionJourney?` | Direct / DoctorReferral / Emergency / PrePlanned |
| BedFee, OthersFee?, DiscountAmount?, TotalAmount | decimal | billing snapshot |
| DischargeReason, Remarks | string | — |

The PAMS workflow creates this header at AdmissionGate stage (or it's created directly by `PatientAdmissionController.Create` for legacy paths).

---

## 4. Master Data Entities

### 4.1 Clinical Catalogues

| Entity | Purpose |
|---|---|
| **Complaint** | Symptom catalog |
| **Disease** | ICD-style disease catalog |
| **VitalSign** | Vital types (BP, HR, SpO2, Temp, RR, Pain) — also used by EMERG `TriageVital` |
| **Allergy** | Known allergens |
| **DiagnosisTest** + **DiagnosisDepartment** | Bedside diagnostic test catalog + department grouping |
| **Investigation** | Radiology master |
| **Procedure** + **ProcedureRecording** | Clinical procedure catalog + per-patient logs |
| **Immunization** | Vaccine schedule master |
| **Limb** | Anatomical site master |
| **Modality** | Imaging modality (XR, CT, MR, US, etc.) |
| **Equipment** | Equipment master |
| **Exercise** + **PatientExercise** | Physiotherapy catalog + patient assignments |
| **TumorBoard** | Tumor board records |
| **PatientChart** + **PatientChartDisplayOrder** | Patient chart timeline + per-user column order |

### 4.2 Medicine Catalogues

| Entity | Purpose |
|---|---|
| **MedicineInformation** | Drug catalog (brand, strength, form) |
| **MedicineManufacturer** | Pharma companies |
| **GenericType** + **GenericTypeMedicine** | Active-ingredient master + Generic ↔ Medicine join |
| **DrugCategory** | OTC / Prescription / Controlled |
| **Medication** | Standing medication library |
| **Dosage** + **Unit** | Dosage instruction + measurement unit masters |

### 4.3 Infection Control

`InfectionCategoryType`, `InfectionCategory`, `InfectionRecording`, `ChildInfectionCategory`, `ParentInfectionCategory` — taxonomy + recordings.

### 4.4 Service / Billing-aligned

`MedicalService`, `MedicalServiceCategory`, `ServiceGroup`, `ServiceGroupItem` — service catalogue (FK target for `PatientChargeLine.MedicalServiceId` in PAMS).

### 4.5 Bed Master (queried by PAMS too)

`BedType`, `BedStatusQuery`, `BedGenderQuery` — bed type definition. PAMS owns `BedDefinition` (the per-bed instance) and `BedAllocation`.

### 4.6 Other

| Entity | Purpose |
|---|---|
| **MRDRequestType** | Medical Record Department request types |
| **DicomImage** | DICOM image references |
| **UrlShortener** | Short-link generator |
| **LabResult** | Lab result snapshot (LIS bridge) |
| **Customer** | External customer (for B2B) |
| **DoctorProfile** | Doctor public profile view |
| **HealthInsurance** + **PatientHealthInsurance** | Insurance master + assignment |
| **DeviceRecording** | Device-based readings |
| **FluidIntake / FluidOutput / PatientFluidBalance** | I/O tracking |
| **PatientModality** | Imaging assignments |

---

## 5. ER Diagram (Text)

```
┌───────────────────────────────────────────────────────────────┐
│                          ACARE                                │
│   Patient ─── Appointment ─── Doctor ─── Slot                 │
│      ▲             ▲              ▲                           │
└──────┼─────────────┼──────────────┼───────────────────────────┘
       │             │              │
┌──────┴─────────────┴──────────────┴───────────────────────────┐
│                          PCARE                                │
│                                                               │
│                   ┌─────────────────┐                         │
│                   │  Prescription   │                         │
│                   │  (per appt/pt)  │                         │
│                   └────────┬────────┘                         │
│           ┌─────────┬──────┼───────┬────────┬─────────┐       │
│           ▼         ▼      ▼       ▼        ▼         ▼       │
│   PatientMedicine PtComp PtVital PtDisease PtAllergy ...      │
│           │                                                   │
│           ▼                                                   │
│   MedicineInformation ── GenericTypeMedicine ── GenericType   │
│                                                               │
│   PatientInvestigation ── (LabTest LIS) ── PatientAdmission   │
│       │                                          │            │
│       └─AppointmentId  ───────────────────────  AdmissionId   │
│                                                               │
│   PatientDiagnosisTest ── DiagnosisTest ── DiagnosisDepartment│
│   PatientProcedure     ── Procedure                           │
│   PatientModality      ── Modality                            │
│   NurseQuickEntry  (pre-doctor)                               │
│                                                               │
│   PatientAdmission ── AdmissionNo (yy + 7 + seq)              │
│       │  ▲                                                    │
│       │  └─────── used by PAMS workflow                       │
│       └─ Journey ∈ {Direct, DoctorReferral, Emergency,        │
│                     PrePlanned}                               │
└────────────┬──────────────────────┬───────────────────────────┘
             │                      │
             ▼                      ▼
            LIS                  PAMS / EMERG
        (LabTest,             (admission stages,
         LabResult)            emergency arrivals)
```

---

## 6. Enums

### 6.1 `EnumAppointmentStatus` (ACARE driver for Doctor Desk)

Observed in PCARE views: `Confirmed`, `Ongoing`, `Completed` (others in ACARE: `Pending`, `Cancelled`, `NoShow`).

### 6.2 `EnumAdmissionJourney`

`Direct = 0` · `DoctorReferral = 1` · `Emergency = 2` · `PrePlanned = 3`

### 6.3 `EnumAdmissionStatus`

`Admitted` · `Discharged` · `Transferred` · `Cancelled` · `Deceased` · `Referred`

### 6.4 Appointment State Machine

```
            booked + paid
   (none)  ───────────►  Confirmed
                            │ doctor pressed "Start"
                            ▼
                         Ongoing
                            │ prescription saved & finalised
                            ▼
                        Completed
```

A `Confirmed` or `Ongoing` appointment whose `apptDateTime` is **in the past** falls into the **Missed** bucket on the consultation desk.

---

## 7. Key Schema Decisions

| Decision | Reason |
|---|---|
| Prescription is a header with N child entities (Medicine/Complaint/Vital/Disease/Allergy/DiagnosisTest/Procedure/Investigation) | One transactional save via `IPrescriptionUnitOfWork.CompleteAsync()` — either all save or all rollback |
| `PatientInvestigation` has both `AppointmentId` and `AdmissionId` (both nullable, at most one set) | Reuse of one FK column would violate the other's constraint — see PAMS LOGIC §5 |
| `PatientAdmission` lives in PCARE table, owned by PAMS workflow | Inpatient clinical history belongs in clinical area; only the workflow is operational (PAMS) |
| `NurseQuickEntry` separate from Prescription | Nurse can capture before doctor opens chart; PatientVital rows link via `NurseQuickEntryId` |
| Master entities filter `IsActive AND NOT IsDeleted` in repos | Soft-delete + activation toggle without DELETE |

---

## 8. NotMapped Query Objects (Filter DTOs)

`ConsulatationQuery`, `PrescriptionQuery`, `PatientChartQuery`, `PatientAdmissionQuery`, `LabResultQuery`, `MedicineQuery`, `InvestigationQuery`, `MedicalServiceQuery`, `BedStatusQuery`, `BedTypeQuery`, `BedGenderQuery`, `ComplaintQuery`, `DiseaseQuery`, `DiagnosisTestQuery`, `DiagnosisDepartmentQuery`, `EquipmentQuery`, `ExerciseQuery`, `GenericTypeQuery`, `GenericTypeMedicineQuery`, `HealthInsuranceQuery`, `ImmunizationQuery`, `InfectionCategoryQuery` (+ Type / Child / Parent), `MedicineInformationQuery`, `MedicineManufacturerQuery`, `ModalityQuery`, `PatientExerciseQuery`, `PatientFluidBalanceQuery`, `PatientHealthInsuranceQuery`, `PatientChartDisplayOrderQuery`, `ProcedureQuery`, `ProcedureRecordingQuery`, `ServingCategoryQuery`, `ServiceGroupQuery`, `TumorBoardQuery`, `UnitQuery`, `VitalQuery`, `AllergyQuery`, `CustomerQuery`, `DeviceRecordingQuery`, `DosageQuery`, `MRDRequestTypeQuery`.

These are filter shapes for list pages — not EF entities (NotMapped).

---

## 9. Migrations

Standard command:
```
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

Recent additions affecting PCARE:
- `AddJourneyToPatientAdmission` — nullable Journey enum
- `AddAdmissionIdToPatientInvestigation` — nullable AdmissionId FK (the Option B fix)
- Various master-data additions (`AddMRDRequestType`, etc.)
