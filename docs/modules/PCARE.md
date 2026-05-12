# PCARE — Patient Care

**Module code:** `PCARE`
**Area folder:** [HMS.Web/Areas/PCARE/](../../HMS.Web/Areas/PCARE/)
**Sidebar group:** *Patient Care* · icon `fa fa-heartbeat` · order `4`
**Status:** 🟢 ~95% complete

---

## 1. Overview

PCARE is the **clinical workspace** — where doctors and nurses do their real work after a patient is registered in [ACARE](ACARE.md). It holds consultations, prescriptions, vitals, nursing notes, allergies, diagnoses, procedures, investigations, immunizations, charts, and bedside device recordings. Every PCARE record is anchored to an ACARE visit/appointment.

Primary users: **Doctor**, **Nurse**, **WardNurse**.

---

## 2. Menu & Submenu

```
Patient Care
├── Clinical Workspace
│   ├── Consultation                  → /PCARE/Consultation
│   ├── Doctor Profile                → /PCARE/DoctorProfile
│   └── Customer (Patient clinical)   → /PCARE/Customer
├── Clinical Master Data
│   ├── Complaint                     → /PCARE/Complaint
│   ├── Disease                       → /PCARE/Disease
│   ├── Diagnosis Department          → /PCARE/DiagnosisDepartment
│   ├── Diagnosis Test                → /PCARE/DiagnosisTest
│   ├── Investigation                 → /PCARE/Investigation
│   ├── Procedure                     → /PCARE/Procedure
│   ├── Procedure Recording           → /PCARE/ProcedureRecording
│   ├── Medical Service               → /PCARE/MedicalService
│   ├── Exercise                      → /PCARE/Exercise
│   └── Dosage                        → /PCARE/Dosage
├── Medicine
│   ├── Medicine Information          → /PCARE/MedicineInformation
│   ├── Medicine Manufacturer         → /PCARE/MedicineManufacturer
│   ├── Generic Type                  → /PCARE/GenericType
│   └── Generic Type Medicine         → /PCARE/GenericTypeMedicine
├── Infection & Allergy
│   ├── Allergy                       → /PCARE/Allergy
│   ├── Infection Type                → /PCARE/InfectionType
│   ├── Infection Category            → /PCARE/InfectionCategory
│   ├── Infection Category Type       → /PCARE/InfectionCategoryType
│   └── Child Infection Category      → /PCARE/ChildInfectionCategory
├── Immunization & Birth
│   ├── Immunization                  → /PCARE/Immunization
│   └── Birth Notification            → /PCARE/BirthNotification
├── Ward / Bed Catalog
│   ├── Bed Type                      → /PCARE/BedType
│   ├── Bed Status                    → /PCARE/BedStatus
│   └── Bed Gender                    → /PCARE/BedGender
├── Lab / DICOM
│   ├── Lab Result                    → /PCARE/LabResult
│   ├── Lab Test Type                 → /PCARE/LabTestType
│   └── DICOM Image                   → /PCARE/DicomImage
├── Insurance
│   ├── Health Insurance              → /PCARE/HealthInsurance
│   └── Patient Health Insurance      → /PCARE/PatientHealthInsurance
├── Equipment & Devices
│   ├── Equipment                     → /PCARE/Equipment
│   └── Device Recording              → /PCARE/DeviceRecording
└── Other
    ├── MRD Request Type              → /PCARE/MRDRequestType
    └── Seed (UAT)                    → /PCARE/Seed
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/PCARE/Consultation` | Consultation | Tabbed clinical workspace: Complaint · Exam · Diagnosis · Rx · Advice · Follow-up. |
| `/PCARE/DoctorProfile` | Doctor Profile | Doctor's own view — today's schedule, pending reviews, dashboard tiles. |
| `/PCARE/Customer` | Customer (Patient clinical) | Clinical patient view (separate from ACARE demographics-only view). |
| `/PCARE/Complaint` | Complaint master | Chief-complaint catalog used in consultation tab 1. |
| `/PCARE/Disease` | Disease master | ICD-aligned disease list for diagnosis picker. |
| `/PCARE/DiagnosisDepartment` | Diagnosis Department | Department buckets for diagnostic tests (Path/Micro/Radiology). |
| `/PCARE/DiagnosisTest` | Diagnosis Test | Individual tests under each diagnosis department. |
| `/PCARE/Investigation` | Investigation master | Orderable investigations that flow to [LIS](LIS.md). |
| `/PCARE/Procedure` | Procedure master | Minor-OT / bedside procedure catalog (with fees). |
| `/PCARE/ProcedureRecording` | Procedure Recording | Log of procedures performed per patient (who/when/notes). |
| `/PCARE/MedicalService` | Medical Service | Clinical service master (shared with ACARE). |
| `/PCARE/Exercise` | Exercise | Physio / rehab exercise templates recommended on discharge advice. |
| `/PCARE/Dosage` | Dosage | Dosage catalog (1-0-1, SOS, HS, etc.) used in Rx. |
| `/PCARE/MedicineInformation` | Medicine Information | Master drug list with generic, manufacturer, strength, route. |
| `/PCARE/MedicineManufacturer` | Medicine Manufacturer | Drug makers used for drug-info records. |
| `/PCARE/GenericType` | Generic Type | Generic classification (antibiotic, analgesic, etc.). |
| `/PCARE/GenericTypeMedicine` | Generic Type Medicine | Many-to-many mapping of medicines to generic types. |
| `/PCARE/Allergy` | Allergy | Per-patient allergy registry — surfaces red banner everywhere. |
| `/PCARE/InfectionType` | Infection Type | Infection classification parent. |
| `/PCARE/InfectionCategory` | Infection Category | Infection category (MRSA, VRE, etc.). |
| `/PCARE/InfectionCategoryType` | Infection Category Type | Link table between category and type. |
| `/PCARE/ChildInfectionCategory` | Child Infection Category | Sub-category under a parent infection category. |
| `/PCARE/Immunization` | Immunization | Vaccine schedule & administration log (paediatric focus). |
| `/PCARE/BirthNotification` | Birth Notification | Newborn record linked to mother's MRN — feeds civil registration. |
| `/PCARE/BedType` | Bed Type | Bed class master (General / Cabin / ICU / ICCU / CCU). |
| `/PCARE/BedStatus` | Bed Status | Status values (Available / Occupied / Dirty / Reserved / Maintenance). |
| `/PCARE/BedGender` | Bed Gender | Gender restriction per bed (Male / Female / Any). |
| `/PCARE/LabResult` | Lab Result | Patient-facing lab result viewer (reads from [LIS](LIS.md)). |
| `/PCARE/LabTestType` | Lab Test Type | Lab test-type master (grouping for result display). |
| `/PCARE/DicomImage` | DICOM Image | In-browser DICOM viewer via FellowOakDicom. |
| `/PCARE/HealthInsurance` | Health Insurance | Insurance provider catalog. |
| `/PCARE/PatientHealthInsurance` | Patient Health Insurance | Patient's active insurance policies (policy no, validity, sum insured). |
| `/PCARE/Equipment` | Equipment | Clinical equipment catalog (monitors, ventilators). |
| `/PCARE/DeviceRecording` | Device Recording | Captured readings from bedside devices (vitals, ECG strips). |
| `/PCARE/MRDRequestType` | MRD Request Type | Medical Records Department request categories. |
| `/PCARE/Seed` | UAT Seed | Seeds master data + demo admissions for testing. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `pcare` | Module root |
| `pcare.consultation` | Consultation page |
| `pcare.prescription` | Prescription pad |
| `pcare.vitals` | Vitals capture |
| `pcare.nursing-note` | Nursing note |
| `pcare.doctor-profile` | Doctor Profile page |

Related C# permission constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs) Settings class):

| C# constant | Slug |
|-------------|------|
| `Permissions.Settings.DiseaseConfiguration` | `Permissions.Conf.Disease` |
| `Permissions.Settings.ProcedureConfiguration` | `Permissions.Conf.Procedure` |
| `Permissions.Settings.InvestigationConfiguration` | `Permissions.Conf.Investigation` |
| `Permissions.Settings.ImmunizationConfiguration` | `Permissions.Conf.Immunization` |
| `Permissions.Settings.MedicineInformationConfiguration` | `Permissions.Conf.MedicineInformation` |
| `Permissions.Settings.PatientChartConfiguration` | `Permissions.Conf.PatinetChart` |
| `Permissions.Settings.HealthInsuranceConfiguration` | `Permissions.Conf.HealthInsurance` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **Primary** — consultation, Rx, diagnosis |
| Nurse | ✅ | ✅ | ✅ | ⛔ | Vitals, nursing notes, patient |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | Extended with [WBM](WBM.md) + [PAMS](PAMS.md) |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | PCARE + [EMERG](EMERG.md) |

Grant pattern: roles matching `pcare`, `prescription`, or `patient` slugs (see [SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping)).

---

## 5. Key Features

- **Consultation screen** — tabbed: Complaint · Examination · Diagnosis · Rx · Advice · Follow-up.
- **Prescription** with generic/brand toggle, dosage picker, Bangla Unicode support, signature/print.
- **Investigation order** lines create LIS orders directly.
- **Vitals** + **Nursing Note** timeline visible to doctor during next visit.
- **Allergy** flags show as red banners on patient profile everywhere.
- **DICOM Image** viewer for radiology reads ([RIS](RIS.md) integration).
- **Immunization** schedule tracking for pediatric cases.
- **Birth Notification** records newborn attached to mother's MRN.

---

## 6. User Journeys (Full Workflow)

### Journey A — OPD Consultation (from ACARE appointment)

**Actors:** Doctor · **Trigger:** Confirmed ACARE appointment is ready · **Outcome:** Rx issued, advice given, visit ready to settle.

1. Doctor opens `/PCARE/DoctorProfile` → today's appointment queue is visible. Clicks **Start** on the next patient.
2. `/PCARE/Consultation` opens with patient context (MRN, age, allergies banner, prior visits timeline on the left).
3. **Tab 1 — Complaint**: doctor picks from `/PCARE/Complaint` master or free-types, adds duration/severity.
4. **Tab 2 — Examination**: captures vitals (BP, pulse, temp, SpO2), system exam notes.
5. **Tab 3 — Diagnosis**: picks disease from `/PCARE/Disease` (ICD-aligned) → provisional vs confirmed.
6. **Tab 4 — Prescription**: for each drug, picks from `/PCARE/MedicineInformation` → dosage from `/PCARE/Dosage` (1-0-1 / SOS / HS) → duration → instructions. Generic/brand toggle available.
7. **Tab 5 — Advice**: picks exercise plan from `/PCARE/Exercise`, diet advice, follow-up date.
8. **Tab 6 — Investigations**: adds tests from `/PCARE/Investigation` master → each test row auto-creates a **lab order** in [LIS](LIS.md) and/or **imaging order** in [RIS](RIS.md).
9. Clicks **Save & Print** → prescription prints with doctor signature (uploaded in ACARE doctor profile).
10. ACARE appointment row auto-transitions to **Settled**; Rx becomes visible to [PHAR](PHAR.md) for dispensing.

### Journey B — Inpatient Ward Round

**Actors:** Doctor + WardNurse · **Trigger:** Doctor arrives at ward for round · **Outcome:** Progress note, med reconciliation, new orders.

1. Doctor opens `/PCARE/Customer` → filters by ward (jumps from [WBM](WBM.md) bed map).
2. For each bed, reviews **prior notes** timeline, **vitals** (nurse-captured on `/PCARE/DeviceRecording`), **lab results** (`/PCARE/LabResult`).
3. If imaging ordered, opens `/PCARE/DicomImage` → in-browser DICOM viewer.
4. Writes **Progress Note**, **new orders** (meds / investigations / procedures).
5. New Rx orders flow to PHAR; investigations to LIS/RIS; procedures scheduled on `/PCARE/ProcedureRecording`.
6. **WardNurse** opens the bed's chart → executes new orders, documents administration, captures next round of vitals.

### Journey C — Paediatric Immunization Visit

**Actors:** Doctor / Nurse · **Trigger:** Child brought for scheduled vaccine · **Outcome:** Vaccine administered, next-dose alert set.

1. Registration in [ACARE](ACARE.md) with **Patient Type = Paediatric**.
2. On `/PCARE/Immunization` → picks patient → schedule shows **EPI + optional vaccines** per age with due dates.
3. Selects vaccines due today → captures vial batch no, route, site → **Administer**.
4. System auto-schedules next dose and sends SMS reminder (via ALERT) 7 days before due.
5. If adverse event, nurse captures note; flags trigger doctor review.

### Journey D — Newborn Birth Notification

**Actors:** Ward Staff · **Trigger:** Delivery completed · **Outcome:** Newborn MRN created + civil-registration packet.

1. `/PCARE/BirthNotification/Add` → links **mother's MRN**, captures baby's weight, sex, time-of-birth, APGAR, attending doctor.
2. System auto-creates the **newborn's MRN** in ACARE → parent-child link preserved.
3. Prints **Birth Notification certificate** for civil registration authority.
4. Newborn automatically appears on `/PCARE/Immunization` schedule with Day-0 vaccines due.

### Journey E — Allergy Flag Capture (one-time per patient)

**Actors:** Doctor / Nurse · **Trigger:** Patient reports drug/food allergy on first visit · **Outcome:** Red banner surfaces everywhere.

1. On `/PCARE/Consultation`, doctor clicks **Allergy** action → `/PCARE/Allergy/Add` opens for this MRN.
2. Captures allergen (drug / food / other), reaction description, severity.
3. From this moment, the **red allergy banner** appears on top of every PCARE, ACARE, PAMS and PHAR screen for this patient.
4. PHAR dispensing refuses to fill a drug matching the allergen without an override + reason.

### Journey F — Lab / DICOM Result Review

**Actors:** Doctor · **Trigger:** Results available · **Outcome:** Reviewed, acknowledged, annotated.

1. `/PCARE/LabResult` lists results awaiting review (red = critical values).
2. Doctor clicks a row → full report with reference ranges → clicks **Acknowledge**.
3. For imaging, `/PCARE/DicomImage` opens DICOM viewer → doctor can annotate, measure, window/level.
4. Written report (RIS-side) appears inline; doctor can create a **follow-up appointment** directly from here.

### Journey G — Clinical Master Data Maintenance (admin)

**Actors:** Admin / Clinical Lead · **Trigger:** New drug / new test / new disease · **Outcome:** Master data updated, visible to all clinicians.

1. Admin opens the respective master (`/PCARE/MedicineInformation`, `/PCARE/Disease`, `/PCARE/Investigation`, etc.).
2. Clicks **New** → fills fields → **Save**.
3. Item becomes immediately selectable in the Consultation screen's pickers (no restart needed — pickers query DB).

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient + appointment upstream.
- [LIS](LIS.md) — investigations ordered here land there.
- [RIS](RIS.md) — imaging orders, DICOM viewer.
- [PHAR](PHAR.md) — pharmacy dispenses from Rx.
- [PAMS](PAMS.md) / [WBM](WBM.md) — inpatient charts use same PCARE entities.
- [EMERG](EMERG.md) — emergency consultation uses the same consultation screen.

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/PCARE_Feature_List.md](../../HMS.Web/docs/all/PCARE_Feature_List.md)
- Task list: [HMS.Web/docs/all/PCARE_Task_List.md](../../HMS.Web/docs/all/PCARE_Task_List.md)
- Prototype: [HMS.Web/docs/all/PCARE_Prototype.html](../../HMS.Web/docs/all/PCARE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pcare--patient-care)
