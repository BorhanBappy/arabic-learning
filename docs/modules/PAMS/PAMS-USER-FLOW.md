# PAMS — সম্পূর্ণ User Flow (পদক্ষেপ অনুযায়ী)

**Module:** PAMS (Patient Admission Management System)
**Area:** `/PAMS/...`
**শেষ আপডেট:** 2026-05-11

এই ডকুমেন্টে দেখানো হয়েছে — একজন user PAMS module কীভাবে ব্যবহার করবে (sudo/dummy flow), serial-wise কোন স্ক্রিন থেকে শুরু, কোন table থেকে data পড়া হয়, save/update করলে কোন কোন table-এ data যায়। এটা একটা **end-to-end walkthrough** — একজন রোগী ভর্তির আবেদন থেকে শুরু করে ভর্তি, treatment চলাকালীন, এবং অবশেষে cancellation/discharge পর্যন্ত।

---

## 0. ব্যাকগ্রাউন্ড — কারা PAMS ব্যবহার করে?

| User Role | কী করে |
|-----------|--------|
| **Reception / Admission Clerk** | New admission request নেয়, registration করে, financial clearance |
| **Doctor** | Admission request approve করে, consultation request করে |
| **Nurse** | Pre-admission workup, vitals নেয়, care plan তৈরি করে, orientation দেয় |
| **Ward / Bed Manager** | Bed allocate করে, transfer করে |
| **Billing Staff** | Cost estimation, deposit, charges entry |
| **PAMS Admin** | Master data setup (AdmissionType, BedDefinition, RiskPredictor ইত্যাদি) |
| **Reporting Manager** | Dashboard, reports দেখে |

---

## 1. প্রথমেই কী করতে হবে — Master Data Setup

PAMS module **প্রথমবার ব্যবহারের আগে** কিছু master/lookup data সেট করতে হয়। এগুলো একবার সেট করা হয়, তারপর সাধারণত কম পরিবর্তন হয়।

### Step 1.1 — Admission Type (ভর্তির ধরন) সেট করো

📍 **URL:** `/PAMS/AdmissionType/Index`
**Controller:** `AdmissionTypeController`
**User Role:** PAMS Admin

```
┌──────────────────────────────────────────────────────────┐
│ Index page                                                │
│ READ: pams_admission_types                                │
│ → list সব admission type (Elective, Emergency, Day Care…) │
└──────────────────┬───────────────────────────────────────┘
                   │ "Add New" বাটন
                   ▼
┌──────────────────────────────────────────────────────────┐
│ Create page (ফর্ম)                                        │
│ User input: Name, Code, Description                       │
│ Submit → INSERT into pams_admission_types                 │
└──────────────────────────────────────────────────────────┘
```

**Table affected:** `pams_admission_types`
**Action:** CREATE / UPDATE / DELETE

### Step 1.2 — Bed Definition (বেডের তালিকা) সেট করো

📍 **URL:** `/PAMS/BedDefinition/Index`
**Controller:** `BedDefinitionController`
**User Role:** Ward Manager / PAMS Admin

```
READ:  pams_bed_definitions, scm_room_units (ward/room dropdown-এ)
WRITE: pams_bed_definitions (নতুন bed/ward যোগ করার সময়)
```

প্রতিটা bed-এর জন্য entry: কোন ward, কোন room, bed number, type (General/ICU/Private), rate.

### Step 1.3 — Referral Hospital (রেফারেল হাসপাতাল) সেট করো

📍 **URL:** `/PAMS/ReferralHospital/Index`
**Controller:** `ReferralHospitalController`

```
WRITE: pams_referral_hospitals
```

বাইরের যেসব হাসপাতাল থেকে রোগী রেফার হয়ে আসে — তাদের তালিকা।

### Step 1.4 — Risk Predictor (ঝুঁকি নির্ধারক) সেট করো

📍 **URL:** `/PAMS/RiskPredictor/Index`
**Controller:** `RiskPredictorController`

```
WRITE: pams_risk_predictors
```

কী কী criteria দেখে risk score বের করা হবে (যেমন: BP, BMI, age, comorbidity) — এই predictor রাখা হয় এখানে।

### Step 1.5 — Sterilization Items সেট করো

📍 **URL:** `/PAMS/Sterilization/Index`
**Controller:** `SterilizationController`

```
WRITE: pams_sterilization_items
```

OT-তে যেসব sterilization কাজ করতে হবে — তার catalog।

---

## 2. New Patient Admission Request (নতুন ভর্তির আবেদন)

এটাই PAMS-এর **প্রধান entry point** — সব ভর্তি এখান থেকেই শুরু হয়।

### Step 2.1 — Dashboard থেকে শুরু

📍 **URL:** `/PAMS/PamsDashboard/Index` (login করার পর default landing)
**Controller:** `PamsDashboardController`

```
READ (counts ও summaries-এর জন্য):
  - pams_admission_requests   (Pending, Approved counts)
  - pcare_patient_admissions  (Active admissions)
  - pams_bed_allocations      (Bed occupancy)
  - pams_waiting_list         (Waiting count)
  - pams_cancellations        (Cancellation rate)
```

User এখানে দেখে আজকের stats, এবং side menu থেকে navigate করে।

### Step 2.2 — New Admission Request ফর্ম

📍 **URL:** `/PAMS/PatientAdmissionRequest/Create`
**Controller:** `PatientAdmissionRequestController`
**User Role:** Reception

```
─────────── Page Load (GET) ───────────
READ:
  - pcare_patients              → Patient search/select dropdown
  - sys_users (Doctors)         → Admitting doctor dropdown
  - pams_admission_types        → Admission type dropdown
  - sys_departments             → Department dropdown
  - pams_bed_definitions        → Preferred bed dropdown
  - pams_referral_hospitals     → Referral hospital dropdown
  - PamsAdmissionSources.All    → Source dropdown (constant)
  - emerg_arrivals (if any)     → Emergency arrival link

─────────── User Input ───────────
  - রোগী select
  - Source: "DoctorReferral" / "ED" / "OPD" / ...
  - Admitting doctor
  - Admission type
  - Department
  - Preferred bed (optional)
  - Advance amount
  - Notes / reason for admission

─────────── Submit (POST) ───────────
Validation: PamsAdmissionSources.All-এ source আছে কিনা
WRITE:
  - pams_admission_requests     ← নতুন row INSERT (Status = "Pending")
```

**Generated:** `RequestNo` (auto, `GenerateNumberService`-এর মাধ্যমে)
**Initial status:** `Pending`

### Step 2.3 — Admission Request List / Approval

📍 **URL:** `/PAMS/PatientAdmissionRequest/Index`

```
READ:
  - pams_admission_requests     → list of all requests with status filter
  - pcare_patients (join)       → patient name display
  - sys_users (join)            → doctor name

Actions:
  - "Approve" → UPDATE pams_admission_requests.Status = "Approved"
  - "Reject"  → UPDATE pams_admission_requests.Status = "Rejected"
  - "View"    → go to Details page
```

**Doctor/Senior Reception approve করলে** request "Approved" হয় এবং পরের ধাপ (Pre-Admission Workup) শুরু হয়।

---

## 3. Pre-Admission Workup (ভর্তির আগে মেডিকেল প্রস্তুতি)

📍 **URL:** `/PAMS/PreAdmissionWorkup/Index?admissionId={id}`
**Controller:** `PreAdmissionWorkupController`
**User Role:** Nurse / Doctor

```
─────────── Page Load (GET) ───────────
READ:
  - pcare_patient_admissions (admission details)
  - pams_admission_checklist_items
      WHERE PatientAdmissionId = X AND Stage = "Workup"

WRITE (auto-seed first time):
  - pams_admission_checklist_items
      INSERT 8 rows (labs_ordered, labs_resulted, imaging_ordered, ...)
      using PamsChecklistItemKeys.ItemsForStage("Workup")
      → সব IsCleared = false initially
```

```
─────────── UI: Checklist দেখায় ───────────
☐ Labs Ordered
☐ Labs Resulted
☐ Imaging Ordered
☐ Imaging Completed
☐ Consult Obtained
☐ Consent Signed
☐ Anesthesia Cleared
☐ Cardiac Cleared
```

```
─────────── User কোনো item-এ tick দিলে (POST /Clear) ───────────
UPDATE: pams_admission_checklist_items
  SET IsCleared = true, ClearedAt = now(), ClearedBy = userId
  WHERE Id = X
```

**সব 8 item cleared হলে** → এই stage complete, user "Next Stage" বাটন পায়।

---

## 4. Risk Assessment (ঝুঁকি মূল্যায়ন)

📍 **URL:** `/PAMS/RiskPredictor/Score?admissionId={id}`
**Controller:** `RiskPredictorController`
**User Role:** Nurse / Doctor

```
─────────── Page Load (GET) ───────────
READ:
  - pams_risk_predictors        → predictor list (BP, BMI, Age, ...)
  - pams_risk_scores            → existing scores (যদি থাকে)
  - pcare_patient_admissions    → admission/patient info

─────────── User Input ───────────
প্রতিটা predictor-এ value দেয় (BP=140/90, BMI=29, ...)

─────────── Submit (POST) ───────────
WRITE:
  - pams_risk_scores            → INSERT/UPDATE rows
  Auto-calculated overall risk score saved
```

---

## 5. Cost Estimation (খরচের আনুমানিক হিসাব)

📍 **URL:** `/PAMS/PatientCostEstimation/Create?admissionId={id}`
**Controller:** `PatientCostEstimationController`
**User Role:** Billing Staff

```
─────────── Page Load (GET) ───────────
READ:
  - pams_bed_definitions        → daily bed rate
  - acc_service_charges         → procedure/service rates
  - pcare_patient_admissions    → patient info

─────────── User Input ───────────
  - Expected stay (days)
  - Procedures planned
  - Services
  - Insurance coverage %

─────────── Submit (POST) ───────────
WRITE:
  - pams_cost_estimations       → INSERT new estimation header
  - pams_charge_lines           → INSERT line items (per service/bed/drug)
```

---

## 6. Financial Clearance (অর্থনৈতিক ছাড়পত্র)

📍 **URL:** `/PAMS/FinancialClearance/Index?admissionId={id}`
**Controller:** `FinancialClearanceController`
**User Role:** Billing Staff

```
─────────── Page Load (GET) ───────────
READ:
  - pams_financial_clearances   → existing record (if any)
  - pams_cost_estimations       → estimated total
  - acc_patient_deposits        → already paid deposit

─────────── User Input ───────────
  - Estimate confirmed
  - Deposit amount captured
  - Insurance verified ✓
  - Package selected

─────────── Submit (POST) ───────────
WRITE:
  - pams_financial_clearances   → INSERT/UPDATE
  - pams_admission_checklist_items
      Stage = "Financial", auto mark cleared items
```

---

## 7. Patient Registration (রোগী রেজিস্ট্রেশন — ভর্তির দিন)

📍 **URL:** `/PAMS/RegisterPatient/Index?admissionId={id}`
**Controller:** `RegisterPatientController`
**User Role:** Reception

```
─────────── Page Load (GET) ───────────
READ:
  - pcare_patient_admissions
  - pams_admission_checklist_items
      WHERE Stage = "Registration"
  (auto-seed if first time — Identity, Wristband, Photo, Companion)

─────────── User Input ───────────
☑ Identity Verified  (NID check করে tick)
☑ Wristband Printed  (কয়টা copy?)
☑ Photo Captured
☑ Companion Recorded (companion-এর নাম, contact)

─────────── Submit (POST) ───────────
UPDATE: pams_admission_checklist_items
  SET IsCleared = true, ClearedBy = userId, ClearedAt = now
  WHERE ItemKey IN (identity_verified, wristband_printed, ...)

WRITE (যদি wristband print হয়):
  - print log table (optional)
```

---

## 8. Admission Gate (চূড়ান্ত ভর্তি গেট)

এটাই **সবচেয়ে গুরুত্বপূর্ণ stage** — এখানে bed allocate হয় এবং patient officially admitted হয়।

📍 **URL:** `/PAMS/AdmissionChecklist/Index?admissionId={id}`
**Controller:** `AdmissionChecklistController`
**User Role:** Admission Officer / Ward Manager

```
─────────── Page Load (GET) ───────────
READ:
  - pcare_patient_admissions
  - pams_admission_checklist_items WHERE Stage = "AdmissionGate"
  - pams_bed_definitions (available beds)
  - pams_bed_allocations (occupied beds → filter out)
  - scm_room_units (ward/room hierarchy)

─────────── Checklist ───────────
☐ Patient Arrived
☐ Documents Verified
☐ Clinical Cleared
☐ Financial Cleared
☐ Bed Assigned        ← bed allocate করলে auto-clear
☐ Orders Written
☐ Medication Reconciled
☐ Diet Plan Captured
```

### 8a. Bed Allocation (গুরুত্বপূর্ণ sub-step)

```
─────────── User: "Allocate Bed" বাটন ───────────
   ▼
─────────── BedAllocationModal খোলে ───────────
READ:
  - scm_room_units, pams_bed_definitions
    WHERE bed not in active pams_bed_allocations

User selects: Ward → Room → Bed

─────────── POST /AllocateBed ───────────
WRITE:
  - pams_bed_allocations
      INSERT new row (PatientAdmissionId, BedDefinitionId,
                       AllocatedAt, AllocatedBy)
  - pams_admission_checklist_items
      Auto-clear BedAssigned item

UPDATE:
  - pcare_patient_admissions
      SET CurrentBedId = X, Status = "Admitted",
          AdmissionDate = now (যদি প্রথমবার হয়)
```

**সব 8 item cleared হলে** → admission complete, patient officially in-patient।

---

## 9. Admission Vitals (ভর্তির সময় vitals নেওয়া)

📍 **URL:** `/PAMS/AdmissionVitals/Index?admissionId={id}`
**Controller:** `AdmissionVitalsController`
**User Role:** Nurse

```
READ:  pcare_patient_admissions, pcare_patient_vitals (history)
WRITE: pcare_patient_vitals (BP, Pulse, Temp, SpO2, Weight, Height)
```

ভর্তির সাথে সাথে baseline vitals নেওয়া বাধ্যতামূলক।

---

## 10. Patient Orientation (রোগীকে শিক্ষা)

📍 **URL:** `/PAMS/PatientOrientation/Index?admissionId={id}`
**Controller:** `PatientOrientationController`
**User Role:** Nurse

```
─────────── Page Load ───────────
READ + auto-seed:
  pams_admission_checklist_items WHERE Stage = "Orientation"
  (11টা topic: Visiting Hours, Call Bell, Emergency Exits, ...)

─────────── User tick দেয় প্রতিটা topic-এ ───────────
UPDATE: pams_admission_checklist_items
  SET IsCleared = true (per topic)
```

---

## 11. Nursing Care Plan (নার্সিং কেয়ার প্ল্যান)

📍 **URL:** `/PAMS/NursingCarePlan/Create?admissionId={id}`
**Controller:** `NursingCarePlanController`
**User Role:** Nurse / Head Nurse

```
─────────── Page Load (GET) ───────────
READ:
  - pcare_patient_admissions
  - pams_nursing_care_plans (existing plans)
  - master tables: nursing_interventions, nursing_instructions,
                   expected_outcomes, patient_problems

─────────── User Input ───────────
  - Patient problem(s) select
  - Goal/expected outcome
  - Nursing interventions (multi-select)
  - Frequency, duration

─────────── Submit (POST) ───────────
WRITE:
  - pams_nursing_care_plans       → header row
  - pams_nursing_care_plan_items  → per intervention/instruction
```

---

## 12. Consultation Request (অন্য বিভাগের consultation চাওয়া)

📍 **URL:** `/PAMS/Consultations/Create?admissionId={id}`
**Controller:** `ConsultationsController`
**User Role:** Doctor / Nurse

```
─────────── User Input ───────────
  - Specialty (Cardiology/Neuro/...)
  - Consulting doctor
  - Reason
  - Urgency

─────────── Submit (POST) ───────────
WRITE:
  - pams_consultation_requests
      INSERT row, Status = "Pending"
```

পরে consulting doctor এসে দেখে → status update করে "Completed"।

---

## 13. Active Admission View (চলমান ভর্তির সব তথ্য একসাথে)

📍 **URL:** `/PAMS/ActiveAdmission/Details?admissionId={id}`
**Controller:** `ActiveAdmissionController`
**User Role:** Doctor / Nurse (in-charge)

এটা মূলত **dashboard for one admission** — সব তথ্য একসাথে দেখায়।

```
READ (অনেক table থেকে aggregate):
  - pcare_patient_admissions (header)
  - pcare_patients (demographics)
  - pams_bed_allocations + pams_bed_definitions (current bed)
  - pcare_patient_vitals (latest vitals)
  - pams_admission_checklist_items (overall progress)
  - pams_risk_scores
  - pams_nursing_care_plans
  - pams_consultation_requests
  - lis_lab_results (dummy data — LIS branch পর্যন্ত)
  - pams_charge_lines (current bill)
```

---

## 14. Current Inpatients (এই মুহূর্তে যত রোগী ভর্তি)

📍 **URL:** `/PAMS/CurrentInpatients/Index`
**Controller:** `CurrentInpatientsController`
**User Role:** Ward Manager / Doctor

```
READ:
  - pcare_patient_admissions WHERE Status = "Admitted"
  - JOIN pcare_patients
  - JOIN pams_bed_allocations + pams_bed_definitions + scm_room_units
```

Ward/Bed-wise grouped list।

---

## 15. Cancellation (যদি ভর্তি বাতিল হয়)

📍 **URL:** `/PAMS/PamsCancellations/Create?admissionId={id}`
**Controller:** `PamsCancellationsController`
**User Role:** Reception / Admission Officer

```
─────────── User Input ───────────
  - Cancellation reason
  - Refund amount (if any)
  - Notes

─────────── Submit (POST) ───────────
WRITE:
  - pams_cancellations          INSERT row
UPDATE:
  - pams_admission_requests     SET Status = "Cancelled"
  - pcare_patient_admissions    SET Status = "Cancelled" (if admitted)
  - pams_bed_allocations        SET ReleasedAt = now (free up bed)
```

---

## 16. Waiting List (বেড না থাকলে অপেক্ষমাণ)

📍 **URL:** `/PAMS/WaitingList/Index`
**Controller:** `WaitingListController`

```
যখন admission request approved হয় কিন্তু bed পাওয়া যায়নি:
  WRITE: pams_waiting_list  INSERT entry
                            (PatientAdmissionRequestId, PreferredBedType, Position)

Bed খালি হলে / new bed available হলে:
  READ: pams_waiting_list ORDER BY Position
  → top entry-কে allocate করা হয়
  → DELETE/UPDATE row
```

---

## 17. Emergency Admissions (ER থেকে আসা admission)

📍 **URL:** `/PAMS/EmergencyAdmissions/Index`
**Controller:** `EmergencyAdmissionsController`
**User Role:** ER staff / Reception

```
READ:
  - emerg_arrivals (EMERG module থেকে)
  - pams_admission_requests WHERE Source = "ED"

WRITE (ER রোগীকে admit করতে):
  - pams_admission_requests  INSERT (Source="ED", EmergencyArrivalId=X)
  → normal admission flow (step 3-8) follow করে
```

---

## 18. Planned Admissions (পূর্ব-নির্ধারিত ভর্তি)

📍 **URL:** `/PAMS/PlannedAdmissions/Index`
**Controller:** `PlannedAdmissionsController`

```
READ:
  - pams_admission_requests WHERE Source = "Scheduled"
                              AND ScheduledDate >= today
List: কোন তারিখে কে আসবে, কোন bed reserve করা আছে।
```

---

## 19. Reports & Dashboard

📍 **URL:** `/PAMS/PamsReports/...`
**Controller:** `PamsReportsController`

```
READ (read-only aggregate queries):
  - সব pams_* table
  - pcare_patient_admissions
```

বিভিন্ন report: admission count, bed occupancy %, cancellation rate, avg LOS (length of stay), ইত্যাদি।

---

## সম্পূর্ণ Flow — একটা পথে (Patient Journey)

```
┌────────────────────────────────────────────────────────────────────┐
│ Day 0: রোগী ভর্তির আবেদন করল                                       │
│  → /PAMS/PatientAdmissionRequest/Create                            │
│  → INSERT pams_admission_requests (Status=Pending)                 │
└──────────────────────┬─────────────────────────────────────────────┘
                       ▼
┌────────────────────────────────────────────────────────────────────┐
│ Day 0: Doctor approve করল                                          │
│  → UPDATE pams_admission_requests SET Status=Approved              │
└──────────────────────┬─────────────────────────────────────────────┘
                       ▼
┌────────────────────────────────────────────────────────────────────┐
│ Day 0-1: Pre-admission preparation                                 │
│  1. Workup checklist  → /PAMS/PreAdmissionWorkup                   │
│     INSERT 8 rows in pams_admission_checklist_items                │
│     User clears one by one (labs, imaging, consent, ...)           │
│                                                                    │
│  2. Risk score        → /PAMS/RiskPredictor/Score                  │
│     INSERT pams_risk_scores                                        │
│                                                                    │
│  3. Cost estimation   → /PAMS/PatientCostEstimation                │
│     INSERT pams_cost_estimations + pams_charge_lines               │
│                                                                    │
│  4. Financial clear.  → /PAMS/FinancialClearance                   │
│     INSERT pams_financial_clearances                               │
│     Auto-clear "Financial" stage checklist items                   │
└──────────────────────┬─────────────────────────────────────────────┘
                       ▼
┌────────────────────────────────────────────────────────────────────┐
│ Day of Admission: রোগী হাসপাতালে এল                                │
│                                                                    │
│  5. Registration      → /PAMS/RegisterPatient                      │
│     UPDATE pams_admission_checklist_items (Stage=Registration)     │
│     identity_verified, wristband_printed, photo_captured, ...      │
│                                                                    │
│  6. Admission Gate    → /PAMS/AdmissionChecklist                   │
│     UPDATE pams_admission_checklist_items (Stage=AdmissionGate)    │
│                                                                    │
│     6a. Bed Allocate (sub-step):                                   │
│         INSERT pams_bed_allocations                                │
│         UPDATE pcare_patient_admissions (CurrentBedId, Status)     │
│         AUTO-CLEAR bed_assigned item                               │
│                                                                    │
│  7. Vitals captured   → /PAMS/AdmissionVitals                      │
│     INSERT pcare_patient_vitals                                    │
│                                                                    │
│  8. Orientation       → /PAMS/PatientOrientation                   │
│     UPDATE pams_admission_checklist_items (Stage=Orientation)      │
│     11 topics one-by-one                                           │
└──────────────────────┬─────────────────────────────────────────────┘
                       ▼
┌────────────────────────────────────────────────────────────────────┐
│ During Stay: চিকিৎসা চলাকালীন                                       │
│                                                                    │
│  9. Care Plan         → /PAMS/NursingCarePlan                      │
│     INSERT pams_nursing_care_plans + items                         │
│                                                                    │
│ 10. Consultations     → /PAMS/Consultations                        │
│     INSERT pams_consultation_requests                              │
│                                                                    │
│ 11. Active Admission view (read-only)                              │
│     → /PAMS/ActiveAdmission (aggregate from many tables)           │
│                                                                    │
│ 12. Charges accrued daily (background/triggered):                  │
│     INSERT pams_charge_lines (bed daily, drug, procedure, service) │
└──────────────────────┬─────────────────────────────────────────────┘
                       ▼
┌────────────────────────────────────────────────────────────────────┐
│ Exit (Discharge or Cancellation)                                   │
│                                                                    │
│   Option A — Cancellation (ভর্তির আগেই বাতিল):                      │
│     INSERT pams_cancellations                                      │
│     UPDATE pams_admission_requests.Status=Cancelled                │
│                                                                    │
│   Option B — Discharge (চিকিৎসা শেষে):                              │
│     UPDATE pcare_patient_admissions SET Status=Discharged,         │
│             DischargeDate=now                                      │
│     UPDATE pams_bed_allocations SET ReleasedAt=now                 │
│     Bed available → waiting list check                             │
└────────────────────────────────────────────────────────────────────┘
```

---

## Table-Usage Summary (কোন table কোথায়)

| Table | Read করা হয় কোথায় | Write করা হয় কোথায় |
|-------|-------------------|---------------------|
| `pams_admission_types` | Admission Request form, Dashboard | AdmissionType CRUD |
| `pams_bed_definitions` | Bed allocation, Cost estimation, Inpatients list | BedDefinition CRUD |
| `pams_referral_hospitals` | Admission Request form | ReferralHospital CRUD |
| `pams_risk_predictors` | Risk Score page | RiskPredictor CRUD |
| `pams_sterilization_items` | Sterilization page | Sterilization CRUD |
| `pams_admission_requests` | List, Dashboard, Planned, Emergency | Create/Approve/Reject Request |
| `pams_admission_checklist_items` | Workup, Registration, AdmissionGate, Orientation pages | Auto-seed + Clear actions |
| `pams_risk_scores` | Active Admission, Risk page | Risk Score submit |
| `pams_cost_estimations` | Financial Clearance, Active Admission | Cost Estimation create |
| `pams_charge_lines` | Cost Estimation, billing | Estimation + ongoing charges |
| `pams_financial_clearances` | Admission Gate, Active Admission | Financial Clearance submit |
| `pams_bed_allocations` | Admission Gate, Inpatients, Bed availability | Allocate / Release bed |
| `pams_nursing_care_plans` | Active Admission, Care Plan list | Care Plan create |
| `pams_nursing_care_plan_items` | Care Plan details | Care Plan create |
| `pams_consultation_requests` | Active Admission, Consultations list | Consultation Request create |
| `pams_waiting_list` | Waiting List page, Dashboard | Waiting list add/remove |
| `pams_cancellations` | Cancellation list, reports | Cancellation submit |
| `pams_sterilizations` | OT prep, sterilization page | Patient sterilization log |
| `pcare_patient_admissions` (cross-module) | প্রায় সব PAMS page | Admission Gate, Discharge |
| `pcare_patient_vitals` (cross-module) | Active Admission, vitals | Vitals capture |
| `pcare_patients` (cross-module) | প্রায় সব page (patient info) | Patient module থেকে |

---

## একনজরে — Serial flow

1. **Master data setup** (একবার): Admission Type → Bed Definition → Referral Hospital → Risk Predictor
2. **Admission Request** → INSERT `pams_admission_requests`
3. **Approval** → UPDATE status
4. **Workup checklist** (8 items)
5. **Risk score** (optional)
6. **Cost estimation**
7. **Financial clearance**
8. **Registration** (NID, wristband, photo)
9. **Admission Gate + Bed Allocation** ← officially admitted এখানে
10. **Vitals capture**
11. **Orientation** (11 topics)
12. **Care plan**
13. **Consultations** (as needed)
14. **Daily charges** (background)
15. **Cancellation / Discharge**

---

## সম্পর্কিত ডকুমেন্ট

- [PAMS-ADMISSION-SOURCES.md](PAMS-ADMISSION-SOURCES.md) — admission source codes
- [PAMS-CHECKLIST-ITEM-KEYS.md](PAMS-CHECKLIST-ITEM-KEYS.md) — checklist stages ও items
- [ADMISSION-LABTEST-LINK.md](ADMISSION-LABTEST-LINK.md) — lab test linking (LIS integration)
