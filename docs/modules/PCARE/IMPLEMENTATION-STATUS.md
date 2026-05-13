# PCARE — Implementation Status

**Branch:** `feat/705-emergency-and-admission-l2` (current working branch — PCARE is mature, mostly stable; recent changes are admission-linkage additions)
**Status as of:** 2026-05-12

---

## 1. Done (Mature)

### 1.1 Clinical Encounter Pipeline
- [x] **Prescription** header + 8 child entity types saved transactionally via `IPrescriptionUnitOfWork.CompleteAsync()`
- [x] **PatientMedicine** with GenericName, Dosage, Duration, MedicineInformation link
- [x] **PatientComplaint** + **PatientDisease** + **PatientAllergy**
- [x] **PatientVital** (per-row Value column, FK to `VitalSign` master)
- [x] **PatientDiagnosisTest** + **PatientProcedure**
- [x] **PatientInvestigation** — Radiology + Lab (LabTestId) + **Admission (AdmissionId)** linkage
- [x] **NurseQuickEntry** for pre-doctor vitals/complaint capture

### 1.2 Doctor Desk
- [x] **DoctorConsultation.cshtml** with 3-column layout (Pending / Completed / Missed)
- [x] Bucketing logic — Confirmed/Ongoing in future = Pending; in past = Missed; Completed = Completed
- [x] "Next" pulsing badge on first Pending row
- [x] Row click → `Prescription/PatientChart?appointmentId=…`
- [x] Date filter + doctor filter + paging
- [x] Stats strip (per-page counts — known limitation that this isn't total)

### 1.3 PatientChart (live consultation page)
- [x] Vitals quick-add (auto-pull from NurseQuickEntry if present)
- [x] Complaint / Disease / Allergy add-grid
- [x] DiagnosisTest + Procedure ordering
- [x] Medicine auto-complete from `MedicineInformation`
- [x] Investigation order (Radiology vs Lab via `LabTestId`)
- [x] Next Follow-up date
- [x] Single Save → all children persisted in one UoW
- [x] Print prescription (A4)
- [x] Bulk Excel import for medicines

### 1.4 Master Data CRUD (all Index/Add/Edit/Details working)
- [x] Complaint, Disease, VitalSign, Allergy, DiagnosisTest, DiagnosisDepartment
- [x] Investigation, Procedure, ProcedureRecording
- [x] MedicineInformation, MedicineManufacturer, GenericType, GenericTypeMedicine
- [x] DrugCategory, Dosage, Unit
- [x] Modality, Equipment, Exercise, Immunization
- [x] TumorBoard
- [x] BedType, BedStatus, BedGender (queried by PAMS too)
- [x] InfectionCategory (+ Type / Child / Parent)
- [x] LabTestType, MRDRequestType
- [x] MedicalService, MedicalServiceCategory, ServiceGroup, ServiceGroupItem
- [x] HealthInsurance, Customer
- [x] DeviceRecording, DicomImage, UrlShortener

### 1.5 PatientAdmission (header in PCARE, workflow in PAMS)
- [x] `PatientAdmission` entity with `Journey EnumAdmissionJourney?` (added on this branch)
- [x] `AdmissionNo` via `GenerateNumberService(Adm=7)` — `yy + 7 + seq` format
- [x] PAMS workflow creates/updates this header; PCARE has legacy direct CRUD via `PatientAdmissionController`

### 1.6 Cross-area Wiring
- [x] PCARE → ACARE for Patient/Doctor/Appointment master (Guid FK references)
- [x] PCARE → LIS via `PatientInvestigation.LabTestId` → `LabResult` (read-through)
- [x] PCARE → PAMS via `PatientAdmission` (header) + `PatientInvestigation.AdmissionId` (inpatient orders)
- [x] PCARE ↔ EMERG: shared `VitalSign` master (used by `TriageVital`)

### 1.7 Patient Chart Timeline
- [x] Multi-visit chronological view
- [x] Per-user column display order (`PatientChartDisplayOrder`)
- [x] DicomImage references render inline

### 1.8 Adjacent Features
- [x] `PatientModality` — patient imaging assignment
- [x] `PatientExercise` — physio
- [x] `PatientFluidBalance` — I/O tracking
- [x] `PatientHealthInsurance` — insurance linkage
- [x] `BirthNotification` — birth event
- [x] `LabResult` (PCARE-side view of LIS-written results)
- [x] DoctorProfile public view + DICOM tab

---

## 2. Partial

| Item | Status | Note |
|---|---|---|
| Stats strip totals | Per-page count only | Counts come from in-memory `pendingList.Count` etc.; server-side totals (`pagedListData.TotalItemCount`) not surfaced |
| DICOM viewer | Image refs stored | Full DICOMweb viewer is placeholder |
| Excel medicine import | Works | Error rows not surfaced gracefully |
| Patient timeline | Renders all | "View all" / older-than-1-year pagination not optimized |
| Lab result back-reference | `LabResult` entity exists | Real LIS write-back depends on LIS branch |

---

## 3. Pending (Not started)

- [ ] **e-Prescription / SMS** — printed Rx is A4; no SMS PDF link.
- [ ] **Drug-drug interaction check** at prescribe time.
- [ ] **Allergy alert** when prescribing a known-allergen medicine.
- [ ] **Standing-order templates** (per-doctor saved prescription stub).
- [ ] **PatientChart column-order CRUD UI** for end-users (DB and entity exist; admin-only currently).
- [ ] **TumorBoard collaborative workflow** — multi-doctor sign-off.

---

## 4. Recent Changes on `feat/705-emergency-and-admission-l2`

- Added `AdmissionId` FK to `PatientInvestigation` (admission-driven lab/radiology orders).
- Added `Journey` enum to `PatientAdmission`.
- Added `Referred` value to `EnumAdmissionStatus` (driven by PAMS Refer feature).
- Minor: discharge summary printable view (`PatientAdmissionController`).

For chronological detail: `git log -- HMS.Entities/Areas/PCARE/ HMS.Web/Areas/PCARE/`.

---

## 5. Demo Path

Doctor daily flow (see [USER-GUIDE.md](USER-GUIDE.md)):
1. Login → DoctorConsultation
2. Click pending row → PatientChart
3. Add vitals (auto if nurse pre-entered), complaints, disease, medicines, investigations
4. Save → status Completed → Print

Cross-area demos:
- OPD → PAMS admission: PatientChart → "Refer for Admission" → PAMS PatientAdmissionRequest (Journey=DoctorReferral)
- ER → PAMS admission: EMERG disposition AdmitWard → PAMS handoff with `PatientAdmission` eventually inserted in PCARE table

---

## 6. Key Files (Quick Map)

| Concern | File |
|---|---|
| Doctor Desk view | `HMS.Web/Areas/PCARE/Views/Consultation/DoctorConsultation.cshtml` |
| PatientChart view | `HMS.Web/Areas/PCARE/Views/Prescription/PatientChartView.cshtml` |
| Prescription transactional save | `HMS.Repository/Areas/PCARE/PrescriptionUnitOfWork.cs` |
| Bucketing logic | `DoctorConsultation.cshtml` lines 18-40 |
| Admission header | `HMS.Entities/Areas/PCARE/PatientAdmission.cs` |
| Investigation FK shape | `HMS.Entities/Areas/PCARE/PatientInvestigation.cs` |
| Generator service | `HMS.Services/Generators/GenerateNumberService.cs` |

---

## 7. Companion Module Status

- PAMS: `../PAMS/IMPLEMENTATION-STATUS.md`
- EMERG: `../EMERG/IMPLEMENTATION-STATUS.md`
