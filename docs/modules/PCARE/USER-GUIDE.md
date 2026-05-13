# PCARE — Patient Care Module User Guide (Bangla)

**Module:** Patient Care (OPD / Consultation core, PCARE)
**Audience:** Doctor, Nurse, Receptionist, OPD Cashier, MRD Officer, System Admin
**Login (dev):** `admin` / `HMSapp@12345`
**Last updated:** 2026-05-13

---

## 🎯 ০. Demo এর আগে কী করতে হবে (Setup — 90 seconds)

1. **Login:** `admin` / `HMSapp@12345`
2. **Master data seed:** `/PCARE/Seed` খুলুন → "Seed All Master Data" click
3. **ACARE Registration + Appointment seed:** ACARE module-এ ও patient + appointment seed চালান (PCARE flow শুরু হয় ACARE Appointment থেকে)
4. **Dev login হিসেবে doctor হিসেবেও login করুন** যাতে DoctorConsultation desk-এ আজকের patient দেখা যায়

Master data seed হলে নিচের catalogue গুলো ready থাকবে:
- Complaint, Disease, DiagnosisTest, Procedure
- Medicine (MedicineInformation + GenericType + Manufacturer)
- Dosage, Unit
- Modality + Equipment + Investigation (radiology master)
- LabTestType + DiagnosisDepartment
- Allergy, Immunization
- VitalSign master (BP, HR, Temp, RR, SpO2, Pain)
- BedType + BedStatus + BedGender (PCARE bed master, separate from FACILITY)
- MRDRequestType, HealthInsurance

---

## 🚶 Story 1: OPD Walk-in — সকাল 9 AM (Receptionist + Nurse + Doctor)

**Context:** ঢাকা Square Hospital-এর OPD-এ Mr. Karim (45 yrs) chest pain নিয়ে এসেছেন। কোনো appointment নেই — walk-in।

### Steps:

| Time | User | Page | Action |
|------|------|------|--------|
| 09:00 | Receptionist | `/ACARE/Registration` | Patient register (যদি new) — phone, name, age, gender, NID |
| 09:02 | Receptionist | `/ACARE/Appointment/Add` | Doctor select (Dr. Rahim, Medicine), slot pick, payment capture |
| 09:05 | Nurse | `/PCARE/Consultation/NurseQuickEntry` | Patient + Appointment select → vitals + chief complaint enter |
| 09:10 | Doctor | `/PCARE/Consultation/DoctorConsultation` | আজকের patient list — "Karim" Pending column-এ → click "Next" |
| 09:11 | Doctor | `/PCARE/Prescription/PatientChart?appointmentId=...` | চারটা work do — see Story Detail below |
| 09:25 | Doctor | Same page → "Save" then "Print" | Prescription A4 print, appointment Status=Completed |
| 09:26 | Cashier | Patient → ACARE invoice + medicine pickup at pharmacy |

### Story Detail — Doctor কী করেন PatientChart-এ?

1. **Vitals review** — nurse-এর pre-entered BP/HR/SpO2 auto-display, doctor edit/confirm
2. **Chief Complaint section** — patient symptoms list, severity, duration
3. **Disease section** — ICD master থেকে diagnosis pick: "R/O Acute Coronary Syndrome"
4. **DiagnosisTest section** — bedside ECG result enter
5. **Investigation section** — Lab order: Troponin-I (`LabTestId` set → LIS-এ যাবে), Imaging order: Chest X-ray (`LabTestId` empty → Radiology queue)
6. **Procedure section** — যদি bedside কিছু করেছেন (e.g., Nebulisation)
7. **Medicine section** — Drug catalogue থেকে: Aspirin 75mg OD × 30 days, Clopidogrel 75mg OD × 30 days
8. **Allergy section** — Penicillin allergy known? → add for safety
9. **Next Follow-up** — Date picker: 7 days
10. **Save** — Prescription header + সব child row এক transaction-এ save → Appointment Status = Completed → Print

---

## 🚶 Story 2: Scheduled Appointment — Patient already booked

**Context:** Mrs. Aisha 9:30 AM-এর Cardiology follow-up appointment। গতকাল phone-এ book করেছিলেন।

### Steps:

| Time | User | Page | Action |
|------|------|------|--------|
| 09:25 | Reception desk | Patient arrives | "Check-in" mark (ACARE Appointment Status → Arrived) |
| 09:28 | Nurse | `/PCARE/Consultation/NurseQuickEntry` | Vitals enter — auto-pre-fill হবে doctor screen-এ |
| 09:30 | Doctor | `/PCARE/Consultation/DoctorConsultation` | Aisha row Pending column-এ "Next" badge-এ |
| 09:31 | Doctor | `PatientChart` | পুরোনো prescription left panel-এ visible (PatientChart timeline) — last visit-এর medicine + diagnosis দেখে continuation/change decide |
| 09:40 | Doctor | Save → Print | Done, follow-up date 14 days |

**Key insight:** PatientChart আগের visit-এর data সব দেখায় — doctor manual recall লাগে না।

---

## 🚶 Story 3: Doctor → Admission Referral (OPD-IPD handoff)

**Context:** Mr. Karim-এর Troponin elevated আসছে। Dr. Rahim admission decide করেন।

### Steps:

| Time | User | Page | Action |
|------|------|------|--------|
| 11:00 | Doctor | `/PCARE/Prescription/PatientChart` | Patient row open |
| 11:01 | Doctor | Same page | "Refer for Admission" button click (যদি UI-তে আছে) — OR directly `/PAMS/PatientAdmissionRequest/Add` |
| 11:03 | Doctor | `/PAMS/PatientAdmissionRequest/Add` | Source=DoctorReferral, patient pre-filled, doctor=self, advance ৳5000 — submit |
| 11:05 | Admission Officer | `/PAMS/PlannedAdmissions` | Accept → patient enters PAMS workflow (see PAMS USER-GUIDE) |

**Flow note:** PCARE-এ `PatientAdmission` entity আছে (header row), কিন্তু পুরো admission workflow PAMS module-এ চলে। OPD doctor PCARE থেকে handoff করেন।

---

## 🚶 Story 4: Patient Timeline দেখা (MRD Officer / Follow-up Doctor)

**Context:** Aisha-র last visit ছিল 2 সপ্তাহ আগে। আজ আবার এসেছেন, ভিন্ন complaint। Doctor পুরো history চান।

### Steps:

| Time | User | Page | Action |
|------|------|------|--------|
| 14:00 | Doctor | `/PCARE/Prescription/PatientChart?patientId=...` | Patient timeline — all visits chronological |
| 14:01 | Doctor | Same page | Last 6 months-এর medicine list, lab trend (Hb falling?), diagnosis history |
| 14:02 | Doctor | Same page | Click on a prior prescription → expand details (medicines, diagnoses, vitals snapshot) |

**Column visibility:** `/PCARE/PatientChartDisplayOrder` — admin per-user PatientChart-এ কোন column show/hide করবে configure করতে পারে।

---

## 🚶 Story 5: Lab Order + Result Loop

**Context:** Doctor lab order দিয়েছেন, sample collect হয়েছে, lab tech result enter করছেন।

### Steps:

| Time | User | Page | Action |
|------|------|------|--------|
| 09:15 | Doctor | PatientChart → Investigation → Add | "CBC" select (LabTestId set), reason: "fever workup" → Save → goes to LIS |
| 09:20 | Phlebotomist | LIS / sample collection | Sample taken, barcode tag |
| 09:45 | Lab tech | `/PCARE/LabResult/Add` OR LIS module | Result enter: Hb=9.5, WBC=12000, Status=Reported |
| 10:00 | Doctor | PatientChart timeline | Result auto-visible under Investigation row |
| 10:05 | Doctor | Same row → expand | Trending: last 3 CBC results comparison |

**Inpatient note:** যদি patient admitted, `PatientInvestigation.AdmissionId` set হলে PAMS Invoice-এ ও charge line auto-add হবে।

---

## 🚶 Story 6: Master Data Setup (System Admin — one-time)

**Context:** Hospital চালু হচ্ছে। Admin সব master data setup করতে চান।

### Steps:

| Order | Page | কী enter করবেন |
|-------|------|----------------|
| 1 | `/PCARE/Seed` | Click "Seed All Master Data" — bulk default data |
| 2 | `/PCARE/Vital` | Hospital-specific VitalSign (যদি default-এর বাইরে কিছু চান) |
| 3 | `/PCARE/Complaint` | Common chief complaints — "Chest pain", "Fever", "Cough" |
| 4 | `/PCARE/Disease` | ICD code-based disease master |
| 5 | `/PCARE/DiagnosisDepartment` + `/PCARE/DiagnosisTest` | Bedside test catalogue (ECG, Glucometer, Pulse-Ox) |
| 6 | `/PCARE/Procedure` | Procedure catalogue (Nebulisation, IV insertion, ECG) |
| 7 | `/PCARE/Investigation` + `/PCARE/Modality` + `/PCARE/Equipment` | Radiology catalogue |
| 8 | `/PCARE/MedicineManufacturer` + `/PCARE/GenericType` + `/PCARE/MedicineInformation` | Drug master |
| 9 | `/PCARE/Dosage` + `/PCARE/Unit` | Dosage instruction master (1+0+1, BD, TDS) |
| 10 | `/PCARE/Allergy` | Allergy master |
| 11 | `/PCARE/Immunization` | Vaccine schedule master |
| 12 | `/PCARE/LabTestType` | Lab test type taxonomy (LIS-এ ও use হয়) |
| 13 | `/PCARE/HealthInsurance` | Insurance company master |
| 14 | `/PCARE/MRDRequestType` | Medical Records Department request types |
| 15 | `/PCARE/BedType` + `/PCARE/BedStatus` + `/PCARE/BedGender` | Bed master (PCARE-side, FACILITY-এর সাথে separate) |
| 16 | `/PCARE/InfectionCategoryType` + `/PCARE/InfectionCategory` + `/PCARE/InfectionType` | Infection control taxonomy |
| 17 | `/PCARE/PatientChartDisplayOrder` | Per-user column visibility config (optional) |

---

## 📚 Full Menu Reference — কোন page কী জন্য, কারা use করেন

PCARE-এ মোট ~40টা page (master data + workflow + specialty)। নিচে গ্রুপ-wise।

### 🩺 Clinical Workflow (Doctor + Nurse — daily use)

#### `/PCARE/Consultation/DoctorConsultation` — Doctor Consultation Desk
**কারা:** Doctor
**কী দেখায়:** আজকের appointment 3 columns-এ — 🔵 Pending / 🟢 Completed / 🔴 Missed। প্রথম pending-এ "Next" badge।
**কেন:** Doctor দিনের start-এ এক page-এ আজকের সব patient + status দেখেন। Workflow entry point।

#### `/PCARE/Consultation/NurseQuickEntry` — Nurse Quick Entry
**কারা:** Nurse, Health Assistant
**কী দেখায়:** Quick form — patient + appointment select → vitals (BP, HR, RR, SpO2, Temp, Pain) + chief complaint enter।
**কেন:** Doctor-এর আগে vitals + complaint pre-fill করা — doctor সময় বাঁচায়, accuracy বাড়ে।

#### `/PCARE/Prescription/PatientChart` — Patient Chart (Consultation Page)
**কারা:** Doctor (primary), Nurse (review)
**কী দেখায়:** Live consultation page — vitals + complaint + diagnosis + medicine + lab + procedure + allergy + follow-up। Left panel-এ patient timeline (prior visits, medicines, labs)।
**কেন:** এক page-এ সব consultation data entry — paper file replace।

#### `/PCARE/Consultation/Print` — Prescription Print
**কারা:** Doctor (or Reception forwards to printer)
**কী দেখায়:** A4 printable prescription — hospital header + medicines + diagnoses + signature blocks।
**কেন:** Patient handout + record copy।

#### `/PCARE/Prescription` — Prescription List / History
**কারা:** Doctor, MRD officer
**কী দেখায়:** All prescriptions filterable by patient/doctor/date।
**কেন:** Audit, follow-up tracking।

---

### 🏥 Patient Admission Header (PCARE-side, IPD workflow PAMS-এ)

#### `/PCARE/PatientAdmission` — Patient Admission List
**কারা:** Doctor (refer for admission), MRD
**কী দেখায়:** Admission header rows — list filterable।
**কেন:** PCARE-এ admission record clinical data-এর part হিসেবে থাকে; workflow PAMS-এ চলে। OPD থেকে directly admit করতে চাইলে এখানে।

#### `/PCARE/PatientHealthInsurance` — Patient Insurance Mapping
**কারা:** Reception, Cashier
**কী দেখায়:** Patient-এর active insurance policies।
**কেন:** Billing-এর সময় insurance pre-auth + co-pay calculation।

---

### 🔬 Investigation + Lab + Imaging

#### `/PCARE/Investigation` — Radiology / Investigation Master
**কারা:** System Admin
**কী দেখায়:** Investigation catalogue (XR-Chest, US-Abdomen, CT-Brain, MRI-Spine)।
**কেন:** Doctor PatientChart-এ Investigation order করার সময় এই master থেকে select করেন। Charge line ও এই master-এর price থেকে generate হয়।

#### `/PCARE/LabResult` — Lab Result Entry / View
**কারা:** Lab tech (entry), Doctor (view)
**কী দেখায়:** Result entry form (manual) + result list।
**কেন:** PatientInvestigation-এর result link। LIS module থাকলে LIS preferred, PCARE LabResult fallback।

#### `/PCARE/LabTestType` — Lab Test Type Master
**কারা:** System Admin
**কী দেখায়:** Lab test taxonomy (Haematology, Biochemistry, Microbiology ইত্যাদি)।
**কেন:** Lab catalogue grouping।

#### `/PCARE/DiagnosisTest` + `/PCARE/DiagnosisDepartment` — Bedside Test Master
**কারা:** System Admin
**কী দেখায়:** Bedside test catalogue (ECG, Glucometer, Pulse-Ox) + departments।
**কেন:** Doctor-nurse bedside test perform করলে PatientChart-এ select করার জন্য।

---

### 💊 Medicine + Prescription Support

#### `/PCARE/MedicineInformation` — Medicine Catalogue
**কারা:** Pharmacy admin
**কী দেখায়:** Drug list — Brand name, Generic, Strength, Manufacturer।
**কেন:** Doctor prescription-এ এই master থেকে select।

#### `/PCARE/Manufacturer` — Medicine Manufacturer Master
**কারা:** Pharmacy admin
**কী দেখায়:** Drug manufacturer list।
**কেন:** Drug → manufacturer FK।

#### `/PCARE/GenericType` + `/PCARE/GenericTypeMedicine` — Generic + Generic-Medicine Map
**কারা:** Pharmacy admin
**কী দেখায়:** Generic drug master + which brand belongs to which generic।
**কেন:** Generic substitution, allergy cross-reference।

#### `/PCARE/Dosage` — Dosage Instruction Master
**কারা:** System Admin
**কী দেখায়:** Dosage shorthand (1+0+1, BD, TDS, QID, PRN)।
**কেন:** Standardize dosage entry।

#### `/PCARE/Unit` — Unit Master
**কারা:** System Admin
**কী দেখায়:** Drug units (mg, ml, tab, cap, drops)।
**কেন:** Medicine ordering precision।

---

### 📋 Master Data — Clinical Vocabulary

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/Complaint` | System Admin | Chief complaint master (Fever, Cough, Chest pain) |
| `/PCARE/Disease` | System Admin | ICD-style disease catalogue |
| `/PCARE/Vital` | System Admin | VitalSign master (BP, HR, RR, SpO2, Temp, Pain) — Nurse + Doctor entry |
| `/PCARE/Allergy` | System Admin | Allergy master — Penicillin, Sulfa, Latex etc. |
| `/PCARE/Procedure` | System Admin | Clinical procedure catalogue (Nebulisation, IV insertion, Suturing) |
| `/PCARE/Immunization` | System Admin | Vaccine schedule master |
| `/PCARE/HealthInsurance` | System Admin, Cashier | Insurance company master |
| `/PCARE/MRDRequestType` | MRD officer | Medical Records request type (Copy, Transfer, Insurance) |

---

### 🛏️ Bed Master (PCARE-side, FACILITY-এর সাথে separate)

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/BedType` | System Admin | Bed type taxonomy (General, ICU, HDU, Cabin) |
| `/PCARE/BedStatus` | System Admin | Bed status (Available, Occupied, Cleaning, Maintenance) |
| `/PCARE/BedGender` | System Admin | Bed gender allocation rule (Male/Female/Mixed) |

**Note:** PCARE bed master historical। FACILITY (PAMS module-এ used) bed model বেশি detailed (Building → Ward → Room → RoomUnit → BedDefinition)। নতুন code FACILITY use করে।

---

### 🦠 Infection Control

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/InfectionCategoryType` | Infection Control nurse | Top-level category (Hospital-acquired, Community-acquired) |
| `/PCARE/InfectionCategory` (`ParentInfectionCategory`) | Infection Control nurse | Mid-level grouping (Respiratory, GI, UTI) |
| `/PCARE/InfectionType` | Infection Control nurse | Specific infection (MRSA, C.diff, COVID-19) |
| `/PCARE/ChildInfectionCategory` | Infection Control nurse | Pediatric infection-specific category |

**Use case:** Infection isolation, antibiotic stewardship, outbreak tracking।

---

### 🩻 Imaging + Procedure Equipment

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/Modality` | System Admin | Imaging modality (XR, US, CT, MR, MAMMO) |
| `/PCARE/Equipment` | System Admin | Specific equipment (XR-Room-1, CT-Toshiba-128) |
| `/PCARE/PatientModality` | Radiology tech | Patient → modality assignment |
| `/PCARE/DicomImage` | Radiology tech | DICOM image upload (linked to PatientModality) |
| `/PCARE/DeviceRecording` | Cath Lab tech, Cardiology | Device-level recording (Holter, Echo machine output) |
| `/PCARE/ProcedureRecording` | OT nurse, Surgeon | Procedure step-by-step recording |

---

### 🎯 Specialty Pages

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/PatientFluidBalance` | ICU nurse, Ward nurse | I/O chart — fluid intake vs output |
| `/PCARE/PatientExercise` | Physio, Rehab nurse | Patient exercise log |
| `/PCARE/Exercise` | Physio admin | Exercise master catalogue |
| `/PCARE/BirthNotification` | OBGYN nurse, MRD | Newborn registration |
| `/PCARE/TumorBoard` | Oncology team | Tumor board meeting decisions |
| `/PCARE/Consultation` (different from DoctorConsultation desk) | Doctor | Specialty consultation entry |
| `/PCARE/MedicalService` | System Admin | Medical service catalogue (PCARE-side; PAMS/ACARE-এ ও use হয়) |
| `/PCARE/Customer` | Reception | Customer/sponsor entry (corporate billing) |
| `/PCARE/Url` | System Admin | External URL/resource registration |
| `/PCARE/DoctorProfile` | Doctor, HR | Doctor profile master (speciality, qualifications) |

---

### ⚙️ Admin / Setup

| Page | কারা use | কেন দরকার |
|------|----------|-----------|
| `/PCARE/PcareDashboard` | Department Head | PCARE-specific KPIs (today's OPD count, completion rate) |
| `/PCARE/PatientChartDisplayOrder` | System Admin | Per-user PatientChart column visibility |
| `/PCARE/Seed` | System Admin | One-click master data seed |

---

## 👤 User Stories — Role-wise Day in the Life

### 📖 Story A: Receptionist (Nadia)

> **Scenario:** সকাল 8:00 AM, OPD reception। দিনের appointments শুরু হবে 9 AM থেকে। 4 জন walk-in, 12 জন scheduled।

| Time | Page | Action |
|------|------|--------|
| 08:00 | `/ACARE/Registration` | Walk-in patient register (new) — phone, name, NID |
| 08:05 | `/ACARE/Appointment/Add` | Slot pick — Dr. Rahim 9:30 AM → payment capture |
| 08:30 | Same screen | Next walk-in repeat |
| 09:00 | Reception desk physical | Patient arrive — check ACARE Appointment Status → "Arrived" mark |
| 09:00-12:00 | Front desk | Continuous: register + appoint + check-in |
| Anytime | `/PCARE/PatientHealthInsurance` | Insurance card patient-এর কাছে থাকলে enter — billing-এ ও যাবে |

**Nadia-র key concern:** Appointment slot conflict avoid (ACARE প্রতিটা slot একবার allow করে), insurance info-তে typo না হওয়া।

---

### 📖 Story B: OPD Nurse (Salma)

> **Scenario:** সকাল 8:45 — patient ক্রমে নাম ডাকছে। প্রতি patient-এ 2-3 min, vitals + complaint take।

| Time | Page | Action |
|------|------|--------|
| 08:45 | `/PCARE/Consultation/NurseQuickEntry` | Today's appointment list filter — search by patient name |
| 08:46 | Same page | Patient row → form open → BP=130/85, HR=78, SpO2=98, Temp=98.6F, Pain=2/10 |
| 08:48 | Same page | Chief complaint: "Chest pain × 2 days, on exertion, radiating to L arm" |
| 08:49 | Save → next |
| 09:00-12:00 | Continuous | Repeat for every arrived patient |

**Salma-র key concern:** Doctor screen-এ vitals pre-fill হচ্ছে কিনা confirm (একবার patient screen খুলে check)।

---

### 📖 Story C: OPD Doctor (Dr. Rahim)

> **Scenario:** সকাল 9:00 — DoctorConsultation desk। 18 appointments আজ। গড়ে 6-7 min per patient।

| Time | Page | Action |
|------|------|--------|
| 09:00 | `/PCARE/Consultation/DoctorConsultation` | Pending column-এ "Karim 09:00" — "Next" badge |
| 09:00 | Click row → `/PCARE/Prescription/PatientChart` | Karim-এর chart open |
| 09:01 | PatientChart left panel | Patient timeline review (none — new patient) |
| 09:02 | Vitals section | Nurse-এর pre-entered BP/HR/SpO2 confirm |
| 09:03 | Complaint section | "Chest pain × 2 days, exertional" — already entered by nurse, confirm |
| 09:04 | Disease section | "R/O Acute Coronary Syndrome" select |
| 09:05 | DiagnosisTest section | "ECG done — ST elevation lead II,III,aVF" enter |
| 09:06 | Investigation section | Troponin-I (LabTestId set), Chest X-Ray (LabTestId empty) |
| 09:08 | Medicine section | Aspirin 75mg OD × 30d, Atorvastatin 40mg HS × 90d |
| 09:09 | Allergy section | "No known drug allergy" |
| 09:10 | Next Follow-up | 3 days |
| 09:10 | Save → Print → next patient |
| 09:15 | Same flow | Next patient (Aisha) — PatientChart left panel-এ last 5 visits visible |

**Dr. Rahim-এর key concern:** Patient-এর full history quick access — left timeline না দেখলে missed allergies / drug-drug interaction।

---

### 📖 Story D: Lab Tech (Karim)

> **Scenario:** সকাল 10:00 — lab-এ samples এসেছে। আজকের তিনটা Troponin urgent।

| Time | Page | Action |
|------|------|--------|
| 10:00 | LIS / `/PCARE/LabResult/Add` | Sample barcode scan → patient + test auto-resolve |
| 10:02 | Result form | Troponin-I = 2.5 ng/mL (elevated), Reference = <0.04 |
| 10:03 | Status = Reported → Save | Doctor-এর screen-এ auto-visible PatientChart timeline-এ |
| 10:05 | Next sample | Continue |

**Karim-এর key concern:** Reference range entry, abnormal flag (auto-detect against range)।

---

### 📖 Story E: MRD Officer (Mr. Hossain)

> **Scenario:** Patient family একটা insurance claim-এর জন্য last 3 years-এর record চাইছেন।

| Time | Page | Action |
|------|------|--------|
| 11:00 | `/PCARE/Prescription/PatientChart?patientId=...` | Patient timeline — সব visits |
| 11:02 | Filter date range | 3 years back |
| 11:05 | Print individual prescriptions | Each via `/PCARE/Consultation/Print?prescriptionId=...` |
| 11:10 | `/PCARE/MRDRequestType` | Create MRD request: type="Insurance Claim Copy" — audit trail |

**Mr. Hossain-এর key concern:** Patient consent verify, document audit trail।

---

### 📖 Story F: System Admin (Rashid)

> **Scenario:** New hospital go-live। সব master data setup 2 days-এ complete করতে হবে।

| Day | Pages |
|-----|-------|
| Day 1 morning | `/PCARE/Seed` → "Seed All Master Data" (10 min) |
| Day 1 noon | `/PCARE/Vital`, `/PCARE/Complaint`, `/PCARE/Disease` — hospital-specific edit |
| Day 1 afternoon | `/PCARE/MedicineInformation` + `Manufacturer` + `GenericType` — pharmacy team-এর সাথে |
| Day 2 morning | `/PCARE/Investigation` + `Modality` + `Equipment` — radiology team-এর সাথে |
| Day 2 afternoon | `/PCARE/Allergy`, `/PCARE/Immunization`, `/PCARE/HealthInsurance` |
| Day 2 evening | `/PCARE/PatientChartDisplayOrder` — per-role column config |

**Rashid-এর key concern:** Sequence — Manufacturer আগে, GenericType মাঝে, MedicineInformation শেষে (FK dependency)।

---

## 🆘 Common Troubleshooting

| লক্ষণ | কারণ | কোথায় check করবেন |
|---|---|---|
| Patient register কিন্তু DoctorConsultation desk-এ নেই | Appointment Status ≠ Confirmed/Ongoing | ACARE Appointment row |
| Pending-এ ছিল, এখন নেই | Appointment time/date null | AppointmentStartTime / AppointmentDate |
| Missed-এ চলে গেছে | Time past + Completed হয়নি | Doctor finalise করেননি বা time skew |
| অন্য doctor-এর list | DoctorId mismatch | URL filter / hidden form input |
| Nurse vitals দেখাচ্ছে না | PatientVital row-এ NurseQuickEntryId set নাই | Nurse save করেছেন কিনা confirm |
| Medicine print-এ আসছে না | PrescriptionMedicine row insert fail | Serilog `Prescription_<date>.log` |
| Lab order LIS-এ যাচ্ছে না | PatientInvestigation.LabTestId NULL | Lab order vs Radiology distinguish |
| Timeline-এ items missing | PatientChartDisplayOrder column disabled | Admin column visibility config |
| Same patient duplicate appointments | ACARE slot collision validation skip | ACARE Appointment slot uniqueness |

---

## 🎓 কে কোন Page মুখ্যত ব্যবহার করেন

| Role | Primary Pages |
|------|---------------|
| **Receptionist** | ACARE Registration / Appointment (handoff to PCARE) |
| **OPD Nurse** | `Consultation/NurseQuickEntry`, `Vital`, `Allergy` (read) |
| **Doctor (OPD)** | `Consultation/DoctorConsultation`, `Prescription/PatientChart`, `Consultation/Print` |
| **Doctor (Specialist)** | `Consultation` (specialty entry), `TumorBoard` (oncology) |
| **Lab Tech** | `LabResult` |
| **Radiology Tech** | `PatientModality`, `DicomImage`, `Modality` |
| **Cath Lab / Cardiology** | `DeviceRecording`, `ProcedureRecording` |
| **OBGYN Nurse** | `BirthNotification` |
| **Physio** | `PatientExercise`, `Exercise` |
| **Infection Control** | `InfectionType` + `InfectionCategory` + `ChildInfectionCategory` |
| **Pharmacy Admin** | `MedicineInformation`, `Manufacturer`, `GenericType`, `GenericTypeMedicine` |
| **Cashier** | `PatientHealthInsurance` (verify insurance) |
| **MRD Officer** | `PatientChart` timeline, `MRDRequestType`, `Prescription` (history) |
| **Department Head** | `PcareDashboard` |
| **System Admin** | All master data CRUD + `Seed` + `PatientChartDisplayOrder` |

---

## 🔗 Cross-Module Touch Points

| PCARE Page | Connected Module | কী Hand-off হয় |
|------------|------------------|-----------------|
| `Prescription/PatientChart` (Investigation section, LabTestId set) | **LIS** | Lab order → LIS pickup, result back via LabResult |
| `Prescription/PatientChart` (Investigation section, LabTestId empty) | **Radiology queue** | Imaging order |
| `PatientAdmission` create + handoff button | **PAMS** | `PatientAdmissionRequest` create (Journey=DoctorReferral) |
| `PatientInvestigation.AdmissionId` set | **PAMS** | Charge line auto-add to admission invoice |
| `MedicineInformation` | **Pharmacy / IMS** | Drug inventory + dispensing |
| `PatientHealthInsurance` | **Billing / ACARE / FIN** | Insurance pre-auth, co-pay calc |
| ACARE `Appointment` (entry point) | **PCARE** `DoctorConsultation` | Patient enters PCARE flow |

---

## ✅ Demo Success Criteria

আপনি এই গুলো client-এর সামনে দেখাতে পেরেছেন কিনা:

- [ ] Story 1 (OPD walk-in) — register → vitals → consultation → prescription print
- [ ] Story 2 (Scheduled) — last visit timeline visible
- [ ] Story 3 (Admission referral) — PCARE → PAMS handoff
- [ ] Story 4 (Timeline) — multi-visit history one page
- [ ] Story 5 (Lab loop) — order → result → doctor view
- [ ] Story 6 (Master data setup) — Seed All works
- [ ] Nurse vitals pre-fill in doctor screen
- [ ] Prescription A4 print correct layout
- [ ] Patient allergy alert visible
- [ ] PatientChart left panel shows prior medicines + diagnoses

সব tick হলে demo successful। 🎉

---

## 12. Related Documentation

- `docs/modules/PAMS/USER-GUIDE.md` — Admission workflow (PCARE handoff destination)
- `docs/modules/LIS/USER-GUIDE.md` — Lab module (PCARE Investigation handoff)
- `docs/modules/ACARE/USER-GUIDE.md` — Appointment + Registration (PCARE source)
- `docs/CREATE_FEATURE_GUIDE.md` — End-to-end feature development recipe
- `docs/modules/PCARE/IMPLEMENTATION-STATUS.md` — Engineering status (if exists)
