# PCARE — Complete Reference Document
## Patient Care / OPD Consultation Module

**Project:** HMS (Hospital Management System)
**Stack:** .NET 8 MVC · EF Core 8 · SQL Server · Autofac · Serilog · Identity (Cookie + JWT)
**Document version:** 2026-05-12
**Branch:** feat/705-emergency-and-admission-l2
**Audience:** Developers, QA, Trainers, Power Users, Domain Analysts
**Purpose:** Single source of truth for the PCARE area — schema, business logic, user journey, troubleshooting. If a bug appears anywhere in OPD/Consultation/Prescription, this document tells you which entity, controller, service, and view to inspect.

---

## Table of Contents

1.  [Module Overview & Boundaries](#1-module-overview--boundaries)
2.  [Database Schema — Full Entity Inventory](#2-database-schema--full-entity-inventory)
3.  [ER Diagram (Text)](#3-er-diagram-text)
4.  [Enums & Status Machines](#4-enums--status-machines)
5.  [Controllers — Every Action Surface](#5-controllers--every-action-surface)
6.  [Models, Services & Repositories Map](#6-models-services--repositories-map)
7.  [Views — Page-by-Page Inventory](#7-views--page-by-page-inventory)
8.  [Business Logic — End-to-End Flows](#8-business-logic--end-to-end-flows)
9.  [Doctor Consultation Desk (Pending / Completed / Missed)](#9-doctor-consultation-desk-pending--completed--missed)
10. [Cross-module Integration (LIS, ACARE, PAMS, EMERG)](#10-cross-module-integration-lis-acare-pams-emerg)
11. [User Journey (Step-by-Step)](#11-user-journey-step-by-step)
12. [Bug-Finder Tree — Common Issues & Where to Look](#12-bug-finder-tree--common-issues--where-to-look)
13. [Glossary](#13-glossary)

---

## 1. Module Overview & Boundaries

**PCARE = Patient Care** — the clinical/OPD core. Owns:
- OPD clinical data (prescriptions, complaints, vitals, allergies, diagnoses, procedures, investigations, medicines)
- Master data: diseases, medicines, generic types, diagnosis tests, modalities, dosages, units
- Doctor consultation desk
- Prescription printing
- Patient chart timeline
- Investigations (Radiology), Lab orders (LIS bridge)
- Inpatient `PatientAdmission` *header row* (the financial/bed snapshot — full admission workflow lives in PAMS; PCARE just holds the canonical inpatient row)

PCARE does **not** own:
- Patient registration → **ACARE**
- Appointments / Slots → **ACARE**
- Doctor profile master → **ACARE** (PCARE has `DoctorProfile` view only)
- Lab result entry → **LIS** (PCARE has `LabResult` reference)
- Admission workflow stages → **PAMS**
- Emergency arrival → **EMERG**

URL prefix: `/PCARE/{controller}/{action}` · Table prefix: `pcare_<snake_case>` · Code path: `HMS.Web/Areas/PCARE`, `HMS.Entities/Areas/PCARE`, `HMS.Repository/Areas/PCARE`, `HMS.Services/Areas/PCARE`.

---

## 2. Database Schema — Full Entity Inventory

Every entity inherits `AuditableEntity` (Guid `Id`, `Created`, `CreatedBy`, `LastModified`, `LastModifiedBy`, `IsActive`, `IsDeleted`). Tables follow `pcare_<snake_case>`.

### 2.1 Clinical Encounter Entities

| Entity | File | Key Columns | FK / Nav |
|---|---|---|---|
| **Prescription** | [Prescription.cs](../../../HMS.Entities/Areas/PCARE/Prescription.cs) | PatientId, DoctorId?, AppointmentId?, Remarks, NextFollowUp? | → Patient (ACARE), Doctor (ACARE), Appointment (ACARE); nav children: Medicines, DiagnosisTests, Complaints, Diseases, Investigations, Procedures, Vitals, Allergies |
| **PatientMedicine** | [PatientMedicine.cs](../../../HMS.Entities/Areas/PCARE/PatientMedicine.cs) | PatientId, Medicine, GenericName, Dosage, DosageComment, Duration, DurationUnit, Availability, PrescriptionId?, AppointmentId?, MedicineInformationId? | → Patient, Prescription, Appointment, MedicineInformation |
| **PatientComplaint** | [PatientComplaint.cs](../../../HMS.Entities/Areas/PCARE/PatientComplaint.cs) | PatientId, Remarks, ComplaintState (bool), ComplaintHistory, PrescriptionId?, AppointmentId?, ComplaintId?, NurseQuickEntryId? | → Patient, Prescription, Appointment, Complaint, NurseQuickEntry |
| **PatientDisease** | [PatientDisease.cs](../../../HMS.Entities/Areas/PCARE/PatientDisease.cs) | PatientId, Remarks, DiseaseState, DiseaseHistory, PrescriptionId?, AppointmentId?, DiseaseId? | → Patient, Prescription, Appointment, Disease |
| **PatientVital** | [PatientVital.cs](../../../HMS.Entities/Areas/PCARE/PatientVital.cs) | PatientId, VitalSignId, Value, AppointmentId?, PrescriptionId?, NurseQuickEntryId? | → Patient, VitalSign, Appointment, Prescription, NurseQuickEntry |
| **PatientAllergy** | [PatientAllergy.cs](../../../HMS.Entities/Areas/PCARE/PatientAllergy.cs) | PatientId, AllergyId?, Reaction, Severity, AppointmentId?, PrescriptionId? | → Patient, Allergy, Appointment, Prescription |
| **PatientDiagnosisTest** | [PatientDiagnosisTest.cs](../../../HMS.Entities/Areas/PCARE/PatientDiagnosisTest.cs) | PatientId, DiagnosisTestId, Result, Comments, AppointmentId?, PrescriptionId? | → Patient, DiagnosisTest, Appointment, Prescription |
| **PatientProcedure** | [PatientProcedure.cs](../../../HMS.Entities/Areas/PCARE/PatientProcedure.cs) | PatientId, ProcedureId, Notes, AppointmentId?, PrescriptionId? | → Patient, Procedure, Appointment, Prescription |
| **PatientInvestigation** | [PatientInvestigation.cs](../../../HMS.Entities/Areas/PCARE/PatientInvestigation.cs) | PatientId, InvestigationHistory, PrescriptionId?, AppointmentId?, LabTestId?, **AdmissionId?** | → Patient, Prescription, Appointment, LabTest (LIS), **PatientAdmission** (PCARE — admission-driven radiology) |
| **NurseQuickEntry** | [NurseQuickEntry.cs](../../../HMS.Entities/Areas/PCARE/NurseQuickEntry.cs) | PatientId, AppointmentId?, Notes | Nurse pre-doctor capture of vitals/complaints |

### 2.2 Master Data Entities

| Entity | Purpose |
|---|---|
| **Complaint** | Symptom catalog |
| **Disease** | ICD-style disease catalog |
| **VitalSign** | Vital types (BP, HR, SpO2, Temp, RR, Pain) |
| **Allergy** | Known allergens |
| **DiagnosisTest** | Bedside diagnostic tests |
| **DiagnosisDepartment** | Department grouping for diagnostic tests |
| **Investigation** | Radiology master |
| **Procedure** | Clinical procedure catalog |
| **MedicineInformation** | Drug catalog (brand, strength, form) |
| **MedicineManufacturer** | Pharma companies |
| **GenericType** | Active-ingredient master |
| **GenericTypeMedicine** | Generic ↔ Medicine join |
| **DrugCategory** | OTC / Prescription / Controlled |
| **Medication** | Standing medication library |
| **Immunization** | Vaccine schedule master |
| **Limb** | Anatomical site master |
| **Modality** | Imaging modality (XR, CT, MR, US, etc.) |
| **Equipment** | Equipment master |
| **Exercise** | Physiotherapy exercise catalog |
| **PatientExercise** | Patient exercise assignment |
| **FluidIntake / FluidOutput / PatientfFluidBalance** | I/O tracking |
| **InfectionCategoryType / InfectionCategory / InfectionRecording / ChildInfectionCategory** | Infection control catalog & recordings |
| **DeviceRecording** | Device-based readings |
| **HealthInsurance / PatientHealthInsurance** | Insurance master + assignment |
| **BedType / BedStatusQuery / BedGenderQuery** | Bed master |
| **MedicalService / MedicalServiceCategory / ServiceGroup / ServiceGroupItem** | Service catalog (billing-aligned) |
| **TumorBoard / ProcedureRecording / PatientModality** | Tumor board, procedure logs, imaging assignments |
| **PatientChart / PatientChartDisplayOrder** | Patient chart timeline + column order config |
| **MRDRequestType** | Medical Record Department request types |
| **DicomImage** | DICOM image references |
| **UrlShortener** | Short-link generator |
| **LabResult** | Lab result snapshot (LIS bridge) |
| **Customer** | External customer (for B2B) |
| **DoctorProfile** | Doctor public profile view |

### 2.3 Admission Header (sits in PCARE, owned operationally by PAMS)

| Entity | File | Key Columns |
|---|---|---|
| **PatientAdmission** | [PatientAdmission.cs](../../../HMS.Entities/Areas/PCARE/PatientAdmission.cs) | AdmissionNo, PatientId, DoctorId?, BuildingName, WardNo, BedNo, AdmissionDate, DischargeDate?, **Status** `EnumAdmissionStatus`, **Journey** `EnumAdmissionJourney?`, BedFee, OthersFee?, DiscountAmount?, TotalAmount, DischargeReason, Remarks |

> `PatientAdmission` is the **billing/bed snapshot row**. The full pre-admission workflow, financial clearance, orientation, vitals, checklist, etc. live in **PAMS** — see the PAMS reference document.

### 2.4 NotMapped Query Objects (filter DTOs)

`ConsulatationQuery`, `PrescriptionQuery`, `PatientChartQuery`, `PatientAdmissionQuery`, `LabResultQuery`, `MedicineQuery`, `InvestigationQuery`, `MedicalServiceQuery`, `BedStatusQuery`, `BedTypeQuery`, `BedGenderQuery`, `ComplaintQuery`, `DiseaseQuery`, `DiagnosisTestQuery`, `DiagnosisDepartmentQuery`, `EquipmentQuery`, `ExerciseQuery`, `GenericTypeQuery`, `GenericTypeMedicineQuery`, `HealthInsuranceQuery`, `ImmunizationQuery`, `InfectionCategoryQuery`, `InfectionCategoryTypeQuery`, `InfectionTypeQuery`, `LabResultQuery`, `MedicineInformationQuery`, `MedicineManufacturerQuery`, `ModalityQuery`, `ParentInfectionCategoryQuery`, `PatientExerciseQuery`, `PatientFluidBalanceQuery`, `PatientHealthInsuranceQuery`, `PatientChartDisplayOrderQuery`, `ProcedureQuery`, `ProcedureRecordingQuery`, `ServingCategoryQuery`, `ServiceGroupQuery`, `TumorBoardQuery`, `UnitQuery`, `VitalQuery`, `AllergyQuery`, `ChildInfectionCategoryQuery`, `CustomerQuery`, `DeviceRecordingQuery`, `DosageQuery`, `MRDRequestTypeQuery`.

---

## 3. ER Diagram (Text)

```
                ┌─────────────────────────────────────────────────────────────┐
                │                          ACARE                              │
                │   Patient ─── Appointment ─── Doctor ─── Slot               │
                │      ▲             ▲              ▲                         │
                └──────┼─────────────┼──────────────┼─────────────────────────┘
                       │             │              │
       ┌───────────────┴─────────────┴──────────────┴───────────────┐
       │                          PCARE                             │
       │                                                            │
       │                   ┌─────────────────┐                      │
       │                   │  Prescription   │                      │
       │                   │  (per appt/pt)  │                      │
       │                   └────────┬────────┘                      │
       │           ┌─────────┬──────┼───────┬────────┬─────────┐    │
       │           ▼         ▼      ▼       ▼        ▼         ▼    │
       │   PatientMedicine PtComp PtVital PtDisease PtAllergy ...   │
       │           │                                                │
       │           ▼                                                │
       │   MedicineInformation ── GenericTypeMedicine ── GenericType│
       │                                                            │
       │   PatientInvestigation ── (LabTest LIS)  ── PatientAdmission│
       │       │                                          │         │
       │       └─AppointmentId  ───────────────────────  AdmissionId│
       │                                                            │
       │   PatientDiagnosisTest ── DiagnosisTest ── DiagnosisDept   │
       │   PatientProcedure     ── Procedure                        │
       │   PatientModality      ── Modality                         │
       │   NurseQuickEntry  (pre-doctor)                            │
       │                                                            │
       │   PatientAdmission ── AdmissionNo (yy + 7 + seq)           │
       │       │  ▲                                                 │
       │       │  └─────── used by PAMS workflow                    │
       │       └─ Journey ∈ {Direct, DoctorReferral, Emergency,     │
       │                     PrePlanned}                            │
       └────────────────────────────────────────────────────────────┘
                  │                          │
                  ▼                          ▼
                LIS                       PAMS / EMERG
            (LabTest,                   (admission stages,
             LabResult)                  emergency arrivals)
```

---

## 4. Enums & Status Machines

### 4.1 `EnumAppointmentStatus` (ACARE — driver for Doctor Consultation Desk)

Observed values in PCARE views:
- `Confirmed` — booked & paid, waiting to be seen
- `Ongoing` — patient currently in chamber
- `Completed` — consultation done, prescription saved
- (others in ACARE: `Pending`, `Cancelled`, `NoShow`)

### 4.2 `EnumAdmissionJourney` ([file](../../../HMS.Common/Enums/EnumAdmissionJourney.cs))

```
Direct          = 0
DoctorReferral  = 1
Emergency       = 2
PrePlanned      = 3
```

### 4.3 `EnumAdmissionStatus`

`Admitted` · `Discharged` · `Transferred` · `Cancelled` · `Deceased`

### 4.4 Appointment State Machine (the heart of DoctorConsultation.cshtml)

```
            booked + paid
   (none)  ───────────►  Confirmed
                            │
                  doctor pressed "Start"
                            ▼
                         Ongoing
                            │
              prescription saved & finalised
                            ▼
                        Completed
```

A `Confirmed` or `Ongoing` appointment whose `apptDateTime` is **in the past** falls into the **Missed** bucket on the consultation desk (the patient never came / never got finalised).

---

## 5. Controllers — Every Action Surface

All under `HMS.Web/Areas/PCARE/Controllers/`.

| Controller | Primary responsibility |
|---|---|
| **ConsultationController** | Doctor Consultation Desk — list pending/completed/missed appointments, hand off to PatientChart, finalise visit, print |
| **PrescriptionController** | PatientChart (live consultation page), add/edit medicines/complaints/vitals/diseases/diagnoses/procedures/investigations/allergies, upload Excel, print |
| **PatientAdmissionController** | PatientAdmission CRUD header (full workflow via PAMS) |
| **PatientChartController** | Patient timeline / chart view + display order |
| **PatientChartDisplayOrderController** | Per-user chart column order |
| **PcareDashboardController** | PCARE landing KPIs |
| **PatientModalityController** | Imaging assignments |
| **PatientExerciseController** | Physiotherapy assignments |
| **PatientFluidBalanceController** | I/O recording |
| **PatientHealthInsuranceController** | Patient insurance link |
| **VitalController** | VitalSign master CRUD |
| **AllergyController** | Allergy master CRUD |
| **ComplaintController** | Complaint master CRUD |
| **DiseaseController** | Disease master CRUD |
| **DiagnosisTestController / DiagnosisDepartmentController** | Diagnostic master |
| **InvestigationController** | Radiology master |
| **ProcedureController / ProcedureRecordingController** | Procedure master + recordings |
| **MedicineInformationController / MedicineManufacturerController** | Medicine master |
| **GenericTypeController / GenericTypeMedicineController** | Generic master + link |
| **DosageController** | Dosage instructions master |
| **DrugCategoryController** *(via Drug routes)* | Drug categories |
| **DoctorProfileController** | Public/private doctor profile view |
| **BedTypeController / BedStatusController / BedGenderController** | Bed master |
| **BirthNotificationController** | Birth event capture |
| **CustomerController** | External customer master |
| **DeviceRecordingController** | Device readings |
| **DicomImageController** | DICOM viewer & ingest |
| **EquipmentController** | Equipment master |
| **ExerciseController** | Exercise master |
| **HealthInsuranceController** | Insurance master |
| **ImmunizationController** | Vaccine schedule master |
| **InfectionCategoryController / InfectionCategoryTypeController / InfectionTypeController / ChildInfectionCategoryController / ParentInfectionCategoryController** | Infection control taxonomy |
| **LabResultController** | Lab result snapshots (LIS bridge) |
| **LabTestTypeController** | Lab test type master |
| **MedicalServiceController** | Service catalog |
| **ModalityController** | Imaging modality master |
| **MRDRequestTypeController** | MRD request types |
| **TumorBoardController** | Tumor board records |
| **UnitController** | Measurement units |
| **UrlController** | Short URL generator |
| **SeedController** | Demo seed data |

### Key Convention
> **No service injection in controllers.** Controllers `new XxxModel()`; the model resolves services through Autofac. (memory: `feedback_no_service_in_controller`)

---

## 6. Models, Services & Repositories Map

### 6.1 Page Models (`HMS.Web/Areas/PCARE/Models/`)

Each entity gets:
- `XxxModel` — wraps the entity, exposes `AddAsync()`, `EditAsync()`, `DeleteAsync(id)`, `GetXxxAsync()`. Services resolved via Autofac in constructor.
- `XxxPageModel` — view-model bundle: filter state + lists for dropdowns + computed counts.

Most-used in clinical flow:
- `ConsultationPageModel` — DoctorConsultation list page state
- `PrescriptionModel`, `PrescriptionPageModel` — PatientChart core
- `PatientChartModel` — chart timeline aggregation
- `PatientAdmissionModel`, `PatientAdmissionPageModel`
- `VitalModel`, `ComplaintModel`, `DiseaseModel`, `AllergyModel`, etc.

### 6.2 Services (`HMS.Services/Areas/PCARE/`)

Pattern: `IXxxService` + `XxxService` (registered in [Startup.cs](../../../HMS.Web/Startup.cs)).
- `IPrescriptionService` — assemble/edit a full prescription transactionally (header + all child rows)
- `IPatientMedicineService`, `IPatientComplaintService`, `IPatientVitalService`, `IPatientDiseaseService`, `IPatientAllergyService`, `IPatientDiagnosisTestService`, `IPatientProcedureService`, `IPatientInvestigationService`
- `INurseQuickEntryService` — nurse pre-doctor capture
- `IPatientAdmissionService`
- Master-data services: `IComplaintService`, `IDiseaseService`, `IVitalSignService`, `IAllergyService`, `IDiagnosisTestService`, `IInvestigationService`, `IProcedureService`, `IMedicineInformationService`, `IMedicineManufacturerService`, `IGenericTypeService`, `IGenericTypeMedicineService`, `IModalityService`, `IDosageService`, `IBedTypeService`, etc.
- `IConsultationService` — pulls Appointments and groups by status for the desk

### 6.3 Repositories (`HMS.Repository/Areas/PCARE/`)

Pattern: `IXxxRepository` + `XxxRepository` + `IXxxUnitOfWork` + `XxxUnitOfWork`.
- Each repo wraps EF Core `DbContext` access for one entity.
- UoWs group several repos transactionally — `IPrescriptionUnitOfWork` owns the whole prescription save (header + children + audit).
- Generator service `GenerateNumberService` (shared) supplies `AdmissionNo` (Adm code = 7) and other counters.

DbSets are registered in [HMS.Repository/ApplicationDbContext.cs](../../../HMS.Repository/ApplicationDbContext.cs).

---

## 7. Views — Page-by-Page Inventory

All under `HMS.Web/Areas/PCARE/Views/`.

### Clinical / Doctor-Facing
| Path | Purpose |
|---|---|
| `Consultation/DoctorConsultation.cshtml` | **Doctor Desk** — three columns: Pending, Completed, Missed |
| `Consultation/Print.cshtml` | Print prescription |
| `Prescription/PatientChartView.cshtml` | **PatientChart** — live consultation page (medicines, vitals, complaints, etc.) |
| `Prescription/UploadExcel.cshtml` | Bulk medicine import |
| `PatientChart/Index.cshtml`, `Display order config` | Chart timeline view |
| `DoctorProfile/DoctorProfile.cshtml`, `DoctorProfile/DicomImage.cshtml` | Doctor profile + DICOM |
| `DicomImage/Index.cshtml`, `DicomImage/TakeDicomImage.cshtml` | DICOM viewer + capture |
| `LabResult/Index|Add|Edit|Details.cshtml` | Lab result snapshot |
| `PatientModality/Index.cshtml` | Patient imaging |
| `PatientExercise/Add|Index.cshtml` | Physio |
| `PatientFluidBalance/Add|Index.cshtml` | I/O log |
| `PatientHealthInsurance/Add|Edit|Details.cshtml` | Insurance |
| `BirthNotification/Add|Index.cshtml` | Birth event |
| `PatientAdmission/Edit.cshtml` | Admission header edit (PAMS does full flow) |
| `TumorBoard/Add|Edit|Details.cshtml` | Tumor board |
| `ProcedureRecording/Add|Edit|Details.cshtml` | Procedure logs |

### Master Data (each follows Add / Edit / Details / Index / `_XxxAddOrEdit.cshtml`)
Complaint · Disease · VitalSign (Vital) · Allergy · DiagnosisTest · DiagnosisDepartment · Investigation · Procedure · MedicineInformation · MedicineManufacturer · GenericType · GenericTypeMedicine · Dosage · Unit · MedicalService · Modality · Equipment · Exercise · Immunization · DrugCategory · BedType · BedStatus · BedGender · InfectionCategoryType · InfectionCategory · InfectionType · ChildInfectionCategory · ParentInfectionCategory · LabTestType · MRDRequestType · DeviceRecording · HealthInsurance · Customer · Url (shortener)

---

## 8. Business Logic — End-to-End Flows

### 8.1 OPD Visit (the canonical clinical loop)

```
1. Patient registered (ACARE) → has PatientID
2. Front desk creates Appointment (ACARE)        Status=Confirmed
3. Cashier collects fee → Invoice (ACARE/PAMS)
4. Patient arrives at chamber:
   a. Nurse opens NurseQuickEntry  → captures vitals, chief complaint
   b. Doctor opens DoctorConsultation desk
   c. Doctor clicks Pending row    → Status=Ongoing
5. PatientChartView (Prescription/PatientChartView)
   a. Doctor adds Complaints, Vitals (auto-pulled from NurseQuickEntry if present),
      Diseases, Allergies, DiagnosisTests, Procedures, Medicines, Investigations
   b. Save → Prescription INSERTed with all child rows in one UoW
   c. NextFollowUp date set if needed
6. Doctor finalises  → Appointment.Status=Completed
7. Print prescription (Consultation/Print)
8. If lab requested → PatientInvestigation rows with LabTestId → flows to LIS
9. If radiology requested → PatientInvestigation with no LabTestId → flows to Radiology queue
```

### 8.2 Prescription Save (transactional)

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

Single transaction → either all saved or all rolled back. Audit fields (`CreatedBy`, `LastModifiedBy`) pulled from `ICurrentUserService`.

### 8.3 Lab Order Generation (PCARE → LIS bridge)

```
Doctor adds investigation row (LabTestId != null)
        ↓
PatientInvestigation INSERT  (PCARE table)
        ↓
LIS picks up via LabTestId for sample collection / result entry
        ↓
LIS writes LabResult (referenced back in PCARE via LabResult entity)
        ↓
Result visible on PatientChart timeline
```

### 8.4 Inpatient Investigation (Admission-driven)

Admission-driven radiology / lab orders use `PatientInvestigation.AdmissionId` (not `AppointmentId`) — see [PatientInvestigation.cs](../../../HMS.Entities/Areas/PCARE/PatientInvestigation.cs):

```csharp
public Guid? AdmissionId { get; set; }
[ForeignKey(nameof(AdmissionId))]
public PatientAdmission Admission { get; set; }
```

> Comment in code: *"Admission link — separate from AppointmentId so the existing Appointment FK can't be violated by passing an admission GUID."*

### 8.5 Patient Admission Header Creation

`PatientAdmission` row is created either:
- By PAMS workflow at the **AdmissionGate** stage (`EnumPamsStage.AdmissionGate`), OR
- Directly by `PatientAdmissionController.Create` for legacy admissions.

`AdmissionNo` is generated via `GenerateNumberService` (Adm code = 7) → format `yy + 7 + seq` (memory: `project_admissionno_pattern`), matching the PatientID generator.

---

## 9. Doctor Consultation Desk (Pending / Completed / Missed)

File: [DoctorConsultation.cshtml](../../../HMS.Web/Areas/PCARE/Views/Consultation/DoctorConsultation.cshtml) · Model: `ConsulatationQuery`

### 9.1 Inputs
- `Model.DoctorId` (Guid, hidden form input)
- `Model.AppointmentDate` (date)
- `Model.PageSize` (paging)
- `ViewData["PagedListData"]` → `IPagedList<Appointment>` from ACARE

### 9.2 Bucketing Logic (lines 18-40)

```csharp
Func<Appointment, DateTime?> apptDateTime = a =>
    a.AppointmentDate.HasValue && a.AppointmentStartTime.HasValue
        ? a.AppointmentDate.Value.Add(a.AppointmentStartTime.Value)
        : (DateTime?)null;

pendingList   = items where Status ∈ {Confirmed, Ongoing} AND apptDateTime >= Now
                .OrderBy(apptDateTime)
doneList      = items where Status == Completed
                .OrderByDescending(apptDateTime)
missedList    = items where Status ∈ {Confirmed, Ongoing} AND apptDateTime < Now
                .OrderByDescending(apptDateTime)
```

### 9.3 First Pending = "Next" badge

```csharp
var isNext = col.Key == "pending" && sl == 1;
```
A blue pulsing pill marks the next patient.

### 9.4 Row click → PatientChart

```cshtml
<a href="@Url.Action("PatientChart", "Prescription", new { area = "PCARE", appointmentId = item.AppointmentID })">
```
Opens the live consultation page for that appointment.

### 9.5 Why a patient might "go missing" from the Pending column

| Symptom | Cause | Where to check |
|---|---|---|
| Patient registered but not in Pending | Appointment not in `Confirmed/Ongoing` status | ACARE `appointments` table → `Status` column |
| Patient in Pending but disappears | `apptDateTime` is `null` (slot time missing) | `AppointmentStartTime` / `AppointmentDate` columns |
| Patient appears in Missed | Appointment time in the past + not Completed | Clock skew on server, or doctor forgot to finalise |
| Wrong doctor's list | `Model.DoctorId` mismatches `Appointment.DoctorId` | Hidden input on filter form |
| Date filter empty | `Model.AppointmentDate` defaults to `DateTime.Today` | Line 16 |
| Pagination cut-off | `pendingList.Count` larger than `PageSize` | URL `PageSize`, server `PagedListData` |

### 9.6 Stats Strip
- **Total** = pending+done+missed (computed locally from the paged set, **not** a server count — see Bug-Finder §12.2)
- **Pending / Completed / Missed** = per-bucket counts.

---

## 10. Cross-module Integration (LIS, ACARE, PAMS, EMERG)

### 10.1 ACARE (Patient + Appointment + Doctor) → PCARE
- Every clinical record references **`PatientId`** (ACARE) and (usually) **`AppointmentId`** (ACARE).
- `Prescription`, `PatientMedicine`, `PatientComplaint`, `PatientVital`, `PatientAllergy`, etc. all carry `PatientId` Required + `AppointmentId` nullable.
- Doctor master + Slot live in ACARE; PCARE just references via Guid.

### 10.2 PCARE → LIS (Lab)
- `PatientInvestigation.LabTestId` → `LabTest` (LIS)
- `LabResult` entity in PCARE acts as a read-through reference (LIS writes; PCARE displays).
- Lab orders generated on the consultation page → LIS queue picks them up by `LabTestId`.

### 10.3 PCARE → PAMS (Admission)
- `PatientAdmission` (PCARE) is the header. PAMS owns:
  - `PatientAdmissionRequest` (intake)
  - `PreAdmissionWorkup`, `PatientOrientation`, `AdmissionVital` (stage data)
  - `FinancialClearance`, `PatientCostEstimation`, `PatientChargeLine` (billing)
  - `BedDefinition`, `BedAllocation` (bed mgmt)
- `PatientInvestigation.AdmissionId` lets the inpatient timeline pull labs/radiology tied to the admission, not just appointments.

### 10.4 PCARE ↔ EMERG
- EMERG `TriageVital.VitalSignId` → PCARE `VitalSign` (shared vital sign master)
- EMERG `EdDisposition.Decision = AdmitWard | AdmitICU` → creates `PatientAdmissionRequest` (PAMS) → eventually a `PatientAdmission` (PCARE).

---

## 11. User Journey (Step-by-Step)

### 11.1 Doctor — Daily Consultation

1. **Login** (`admin / HMSapp@12345` for dev) → role-based dashboard.
2. Navigate → **PCARE → Consultation → Doctor Consultation Desk**.
3. Page loads with today's appointments for the logged-in doctor.
4. **Three columns:**
   - 🔵 **Pending** — patients still to be seen today (next one badged "Next").
   - 🟢 **Completed** — already seen.
   - 🔴 **Missed** — past time, not finalised.
5. **Click pending row** → routes to `PatientChart?appointmentId=…`.
6. On PatientChart:
   a. Quick-add Vitals (nurse data pre-filled if present)
   b. Add Chief Complaints + History
   c. Add Diseases (selected from `Disease` master) + diagnosis notes
   d. Order DiagnosisTests (bedside) + Procedures
   e. Prescribe Medicines (auto-complete from `MedicineInformation`)
   f. Order Investigations (Radiology) or Labs (set `LabTestId`)
   g. Note allergies (severity, reaction)
   h. Set NextFollowUp date
7. **Save** → Prescription + all children persisted; Appointment → `Completed`.
8. **Print** → A4 prescription via `Consultation/Print`.

### 11.2 Nurse — Quick Entry (pre-consultation)

1. PCARE → NurseQuickEntry → New
2. Pick patient → enter Vitals + Chief Complaint
3. Save → Doctor's PatientChart auto-pulls these on open.

### 11.3 OPD Receptionist — Patient Admission (legacy direct)

1. PCARE → PatientAdmission → Edit (or Add)
2. Fill: PatientId, DoctorId, BuildingName, WardNo, BedNo, AdmissionDate, BedFee
3. Pick **Journey** (`Direct`, `DoctorReferral`, `Emergency`, `PrePlanned`)
4. Save → `AdmissionNo` auto-generated → admission header live.
5. Hand-off to PAMS for stage workflow (Workup → Financial → Registration → AdmissionGate → Orientation).

### 11.4 Doctor — Lab Order Lifecycle

1. On PatientChart, add Investigation row → pick LabTest from dropdown → Save.
2. `PatientInvestigation` row created with `LabTestId`.
3. **LIS module** picks up new order → sample collection → result entry.
4. Result back in PCARE via `LabResult` reference.
5. Doctor reviews result on next visit (PatientChart timeline).

---

## 12. Bug-Finder Tree — Common Issues & Where to Look

> Use this to triage **any** bug reported in OPD/Consultation/Prescription. Each leaf points to the entity, controller, view, or column to inspect.

### 12.1 "Patient not showing in Doctor Consultation Desk"
```
Is the appointment for the correct doctor & date?
├─ NO → fix DoctorId/AppointmentDate filter
└─ YES
   ├─ Is Appointment.Status in {Confirmed, Ongoing, Completed}?
   │   ├─ Pending/Cancelled/NoShow → won't show (by design)
   │   └─ YES → continue
   ├─ Is AppointmentDate + AppointmentStartTime both set?
   │   └─ apptDateTime null → falls out of all buckets (silent skip!)
   ├─ Paged out?
   │   └─ Check PageSize + URL ?page= param
   └─ Soft-deleted? (IsDeleted=1 / IsActive=0)
       └─ Repository filters AuditableEntity by IsDeleted
```

### 12.2 "Stats strip count looks wrong"
- Counts (pendingList.Count etc.) are **per-page**, not per total result set — by design.
- For server-side totals, use `pagedListData.TotalItemCount` (currently not surfaced in stats strip — known limitation).

### 12.3 "Prescription saved but Medicines missing"
```
Prescription.cs        → has PatientMedicineList navigation ✓
PrescriptionModel      → AddAsync passes the full child list to service
IPrescriptionService   → must INSERT children inside same UoW
IPrescriptionUnitOfWork → CompleteAsync wraps all repos
```
Check:
- Did the form post the medicine grid as a list? (model binder needs `[index]` syntax)
- Look at `Prescription_<date>.log` (Serilog) for the SaveChanges error.

### 12.4 "Lab order placed but LIS doesn't see it"
```
PatientInvestigation must have LabTestId NOT NULL
└─ if LabTestId IS NULL → it's a radiology order, not a lab
   └─ Radiology module reads same table but filters LabTestId IS NULL
```

### 12.5 "Admission lab doesn't appear on inpatient timeline"
```
PatientInvestigation.AdmissionId NULL?
├─ YES → wasn't set when ordered from admission context → bug in caller
└─ NO  → check timeline query: must filter by AdmissionId OR AppointmentId
```
Per code comment: "Admission link — separate from AppointmentId so the existing Appointment FK can't be violated by passing an admission GUID." Always set `AdmissionId` (not `AppointmentId`) for admission orders.

### 12.6 "Vitals captured by nurse not visible to doctor"
```
NurseQuickEntry record exists?
├─ NO → nurse didn't save
└─ YES → PatientVital.NurseQuickEntryId set on the rows?
         └─ PrescriptionModel must load vitals where (PatientId & NurseQuickEntryId & no PrescriptionId yet)
```

### 12.7 "AdmissionNo duplicate or wrong format"
- Format: `yy + 7 + seq` (Adm code = 7). Memory: `project_admissionno_pattern`.
- Generator: `GenerateNumberService.GetNext("Adm")` — single source.
- If duplicates: check generator concurrency (should be UoW-locked).

### 12.8 "Master data dropdown empty"
- Each master entity has `IsActive` + `IsDeleted`. Repos filter active by default.
- Check seed: `SeedController` in PCARE seeds defaults.

### 12.9 "Patient chart timeline missing items"
- `PatientChartDisplayOrder` controls column order *and* visibility per user. If a column was disabled here, data is still present but hidden.

### 12.10 "PatientAdmission.Journey is null"
- `Journey` is **nullable** (memory: `feedback_new_columns_nullable`). Legacy rows pre-migration are null — fix by updating individually or in PAMS workflow re-classify.

---

## 13. Glossary

| Term | Meaning |
|---|---|
| **PCARE** | Patient Care module — OPD clinical core |
| **OPD** | Out-Patient Department |
| **IPD** | In-Patient Department (admission) |
| **Prescription** | Header row tying medicines + complaints + vitals + … to a patient+appointment |
| **PatientChart** | Live consultation page (Prescription/PatientChartView) |
| **NurseQuickEntry** | Pre-doctor vitals/complaint capture by nurse |
| **AdmissionNo** | yy + 7 + sequence (e.g., 257000123) — generated by `GenerateNumberService` |
| **Journey** | One of Direct / DoctorReferral / Emergency / PrePlanned — drives PAMS workflow |
| **LIS** | Lab Information System |
| **ACARE** | Appointment + Patient master area |
| **PAMS** | Patient Admission Management System |
| **EMERG** | Emergency Department area |
| **EnumAppointmentStatus** | Confirmed → Ongoing → Completed (plus Cancelled, NoShow) |
| **EnumAdmissionStatus** | Admitted, Discharged, Transferred, Cancelled, Deceased |
| **EnumAdmissionJourney** | Direct, DoctorReferral, Emergency, PrePlanned |
| **AuditableEntity** | Base class providing Id, Created*, LastModified*, IsActive, IsDeleted |
| **UoW** | Unit of Work — transactional repository bundle |

---

**End of PCARE Reference.**
For Emergency see [EMERG-COMPLETE-REFERENCE.md](../EMERG/EMERG-COMPLETE-REFERENCE.md).
For Admission see [PAMS-COMPLETE-REFERENCE.md](../PAMS/PAMS-COMPLETE-REFERENCE.md).
