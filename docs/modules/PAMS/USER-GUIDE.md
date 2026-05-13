# PAMS — Patient Admission Module Complete User Guide (Bangla)

**Module:** Patient Admission Management System (PAMS) — Inpatient lifecycle থেকে discharge পর্যন্ত
**Audience:** Reception, Admission Officer, Doctor (Duty + Consultant), Ward Nurse, Bed Manager, Cashier, MRD, Hospital Admin
**Login (dev):** `admin` / `HMSapp@12345`
**Last updated:** 2026-05-13
**Total pages covered:** 27 (23 canonical + 4 inpatient daily-care: AdmissionVitals, AdmissionLabOrder, DoctorRound, MedicineAdministration)

---

## 📑 Table of Contents

1. [Setup & First-Time Demo Prep](#-০-setup--first-time-demo-prep)
2. [Module Glossary — Terms + Acronyms](#-১-module-glossary--terms--acronyms)
3. [Big-Picture Patient Journey (3 mega flows)](#-২-big-picture-patient-journey)
4. [27 Pages — Per-Page Scenario + Walkthrough](#-৩-27-pages--per-page-scenario--walkthrough)
5. [Role-wise User Stories (Day in the Life)](#-৪-role-wise-user-stories-day-in-the-life)
6. [Cross-Module Touch Points](#-৫-cross-module-touch-points)
7. [Troubleshooting Cheat Sheet](#-৬-troubleshooting-cheat-sheet)
8. [Demo Success Criteria](#-৭-demo-success-criteria)

---

## 🎯 ০. Setup & First-Time Demo Prep

### Demo এর আগে 90 seconds-এর setup:

1. **Login:** `admin` / `HMSapp@12345`
2. **PAMS seed:** `/PAMS/SeedPams` → **"Seed Everything (PAMS)"** click
3. Browser-এ green toast: `PAMS Seed-Everything finished — 21 ok, 0 failed.`
4. **RBAC menu seed:** `/RbacSeed` → "Seed All" — new pages (DoctorRound, MedicineAdministration) menu-তে appear করবে
5. `/PAMS/PamsDashboard` খুলুন — 6 KPI tiles + 4-journey strip দেখা যাবে

### Seed-এ কী কী হয় (auto, এই order-এ):

| # | Step | কী হয় |
|---|------|--------|
| 1 | Bootstrap doctors/patients | 5 doctors + 10 patients |
| 2 | Lab Catalogue | LIS LabTest + MedicalService twins |
| 3 | Admission Types | Elective/Emergency/Day-care/Transfer/Newborn |
| 4 | Bed Definitions | General, ICU, HDU, Cabin (with DailyCharge) |
| 5 | Referral Hospitals | External hospital list |
| 6 | Risk Predictors | Fall, VTE, Pressure injury rules |
| 7 | Nursing Care Plans | Standard care plan templates |
| 8 | Sterilization | Sterilization log seed |
| 9 | Admission Requests | 10 requests (4-journey mix) |
| 10 | Patient Admissions | 10 admission rows |
| 11 | Backfill AdmissionNo | Number generator alignment |
| 12 | Financial Clearance | Deposit captured per admission |
| 13 | Admission Checklist | Items seeded per stage |
| 14 | Pre-Admission Workup | Per-admission workup row |
| 15 | Patient Orientation | Orientation checklist seeded |
| 16 | Admission Vitals | 5 readings × 6 admissions (Q4h) |
| 17 | Doctor Rounds ⭐ NEW | 2 Duty + 1 Consultant per admission |
| 18 | Waiting List | Bed-pending queue seed |
| 19 | Cancellations | Sample cancellation reasons |
| 20 | Invoice + Lab Demo | Lab charges per admission |
| 21 | Medicine Administration ⭐ NEW | 2 Given + 1 Skipped per inpatient medicine |

---

## 📘 ১. Module Glossary — Terms + Acronyms

| Term | মানে | কোথায় use হয় |
|------|------|-----------------|
| **Admission** | Patient hospital-এ ভর্তি হয়েছে (header row) | PatientAdmission entity |
| **Journey** | কীভাবে admit হলো — Direct / DoctorReferral / Emergency / PrePlanned | EnumAdmissionJourney |
| **Stage** | Admission lifecycle-এর step — Workup / Financial / Registration / AdmissionGate / Orientation | EnumPamsStage |
| **Pipeline** | Pre-admission flow (request → accept → admit) | AdmissionPipeline |
| **Checklist** | Stage-wise items যা mark করতে হয় ("Done") | AdmissionChecklistItem |
| **Clearance** | Financial sign-off — deposit OK, insurance verified | FinancialClearance |
| **Bed Allocation** | Patient-কে specific bed assign | BedAllocation entity |
| **Workup** | Pre-admission investigation + documentation | PreAdmissionWorkup |
| **Round** | Doctor patient-এর কাছে দেখতে যায় | DoctorRound |
| **Consultation** | Onno specialty doctor-এর second opinion | ConsultationRequest |
| **ChargeLine** | Single billing item (Bed/Lab/Drug/Procedure) | PatientChargeLine |
| **LOS** | Length of Stay (days admitted) | calculated field |
| **PRN** | "Pro Re Nata" = as-needed (vital, medication) | clinical abbreviation |
| **Q4h / Q1h** | Every 4 hours / every 1 hour | vital frequency |
| **JCI** | Joint Commission International (accreditation) | compliance ref |

---

## 🗺️ ২. Big-Picture Patient Journey

### Flow A: OPD → Planned Admission → Discharge (full happy path)

```
Day 0:
  /PAMS/PatientAdmissionRequest (Source=DoctorReferral, by OPD doctor)
    ↓ status=Pending
  /PAMS/PreAdmissionWorkup (investigations + clearance docs)
    ↓ all cleared
  /PAMS/FinancialClearance (deposit captured)
    ↓ status=Cleared
  /PAMS/PlannedAdmissions (Accept) ──→ PatientAdmission created (Journey=DoctorReferral)
    ↓ redirects to AdmissionChecklist

Day 1 (admit):
  /PAMS/AdmissionChecklist (bed picker → assign + checklist clear)
    ↓ Bed allocated
  /PAMS/RegisterPatient (identity verify + wristband print)
    ↓
  /PAMS/PatientOrientation (11-topic patient orientation)
    ↓ Patient now in ward

Days 2-5 (active stay):
  /PAMS/ActiveAdmission (live dashboard for the admission)
    ↓ uses:
    /PAMS/AdmissionVitals (Q4h nursing rounds)
    /PAMS/DoctorRound (duty 2x + consultant 1x)
    /PAMS/AdmissionLabOrder (when needed)
    /PAMS/Consultations (when specialist opinion needed)
    /PCARE/Prescription (with admissionId — for IPD meds)
    MedicineAdministration card (nurse marks Given/Skip)

Day 6 (discharge):
  /PAMS/CurrentInpatients → Discharge action
    ↓ Bed-fee ChargeLine auto-generated (days × DailyCharge)
    ↓ /ACARE/Invoice/Admission opens
    ↓ Patient pays balance, bed vacates
```

### Flow B: ED → Emergency Admit → ICU

```
ED arrives → ED doctor stabilises → /PAMS/EmergencyAdmissions (Accept emergency)
  ↓ Journey=Emergency
PatientAdmission (Status=Admitted)
  ↓ AdmissionChecklist (bed picker shows ICU only)
  ↓ Bed allocated to ICU
  ↓ Same active stay flow as A, but vitals Q1h instead of Q4h
```

### Flow C: Walk-in → Direct Admission → Same-Day Discharge

```
Patient walks in → Reception → /PAMS/RegisterPatient
  ↓ /PAMS/PatientAdmissionRequest (Source=Direct)
  ↓ /PAMS/PlannedAdmissions (Accept) — Journey=Direct
  ↓ AdmissionChecklist → bed → orientation
  ↓ Same-day discharge → BedFee=1 day × DailyCharge
```

---

## 🏥 ৩. 27 Pages — Per-Page Scenario + Walkthrough

প্রতিটা page-এর জন্য একই pattern: **কারা use করেন → কখন → real scenario → step-by-step → কোথায় data save → related pages**

---

### 🔢 Group 1: Top-Level Dashboard & Reports

#### Page 1: `/PAMS/PamsDashboard` — PAMS Dashboard

**কারা:** Hospital Admin, Floor Manager, On-duty Doctor (overview)
**কখন:** দিনের শুরুতে (8 AM standup), মাঝের সময় load check করতে, রাতে shift handoff-এ
**Scenario:** Mr. Rashid (Admin) সকাল 8:30 AM-এ daily standup শুরুর আগে module overview চান।

**Step-by-step:**
1. Left menu → "Patient Admission" → "Dashboard" click
2. Page-এর top-এ **6 KPI tiles:**
   - 🛏️ Admissions Today (count)
   - ⏳ Pending Requests (need triage)
   - 📋 Waiting List (bed pending)
   - 🛌 Beds Available (across types)
   - 💰 Deposits Collected (today)
   - ❌ Cancellations (this week)
3. **4-Journey strip:** Direct / DoctorReferral / Emergency / PrePlanned — কাউন্ট per journey
4. **Today's Referrals card:** Referred-out + Referred-in patients
5. Click any KPI tile → drill-down filtered list (e.g. "Pending Requests" → `/PAMS/PatientAdmissionRequest` pending filter)

**Data source:** PatientAdmission, PatientAdmissionRequest, FinancialClearance counts
**Related:** All PAMS workflow pages, /PAMS/PamsReports

---

#### Page 2: `/PAMS/PamsReports` — PAMS Reports

**কারা:** Hospital Admin, Finance, Department Head, Quality Officer
**কখন:** Month-end review, regulatory submission, executive board meetings
**Scenario:** Quality Officer monthly JCI audit-এর জন্য last month-এর data সংগ্রহ করছেন।

**Step-by-step:**
1. `/PAMS/PamsReports` → 10 report cards দেখা যাবে
2. Reports available:
   - **Daily Admissions** — date range, journey breakdown
   - **ED-to-Floor TAT** — emergency-to-bed turnaround time
   - **Deposit Collection** — per-day deposit + outstanding
   - **Cancellation Analysis** — reason codes, refund status
   - **Bed Occupancy** — per ward type %
   - **LOS (Length of Stay) Analysis** — avg + outliers
   - **Daily Census** — current inpatients snapshot
   - **Ward Admissions** — admissions per ward
   - **Discharge Summary** — discharge breakdown
   - **Reports Master List** — meta
3. Click report → date range picker → "Generate" → PDF/Excel export

**Data source:** Aggregated queries from PatientAdmission + ChargeLine + FinancialClearance
**Related:** /PAMS/PamsDashboard

---

### 🔢 Group 2: Admission Intake (Step 1 — Patient চলে আসছে)

#### Page 3: `/PAMS/PatientAdmissionRequest` — Admission Requests Inbox

**কারা:** Reception, Admission Officer, OPD Doctor (refer from chart)
**কখন:** Patient/family hospital-এ এসে admission-এর কথা বললে; OPD doctor referral পাঠালে; ED stabilize হলে
**Scenario:** Nadia (Reception) সকাল 9 AM — ৩ জন patient register হয়েছেন কেউ admit চান।

**Step-by-step:**
1. `/PAMS/PatientAdmissionRequest` খুলুন — inbox list
2. **Filters:** Source (OPD/ED/Direct/Planned/External), Status (Pending/Accepted/Rejected)
3. **"+ New Request"** click → form:
   - Patient name search (auto-complete)
   - Source dropdown: Direct / OPD / ED / Elective / Day-care / External
   - Doctor (Admitting Doctor)
   - Department / Specialty
   - Bed Type preference (General/ICU/HDU/Cabin)
   - Advance Amount (deposit collected at counter)
   - Remarks (clinical reason for admission)
   - Save
4. Status = Pending → goes to Planned or Emergency queue based on Source

**Data save:** `pams_admission_requests` table (`PipelineStatus=Pending`)
**Related:** /PAMS/PlannedAdmissions, /PAMS/EmergencyAdmissions

---

#### Page 4: `/PAMS/PlannedAdmissions` — Planned (Elective) Admissions

**কারা:** Booking Officer, Surgery Coordinator
**কখন:** Pre-scheduled surgery patient arrive করলে; admission request accept করার সময়
**Scenario:** Mr. Karim (45 yrs) আজ scheduled gallbladder surgery-র জন্য admit হবেন।

**Step-by-step:**
1. `/PAMS/PlannedAdmissions` খুলুন
2. Week-grid দেখা যাবে — current week-এর সব scheduled admissions, department-wise
3. Capacity over-run থাকলে red flag (e.g., "Ward A — 5/4 booked!")
4. Patient row → **"Accept"** click
5. System auto-creates PatientAdmission (Journey=PrePlanned, Status=Admitted)
6. Auto-redirect → `/PAMS/AdmissionChecklist?admissionId=<new-guid>`

**Data save:** New PatientAdmission row + request status flip to Accepted
**Related:** /PAMS/PatientAdmissionRequest, /PAMS/AdmissionChecklist

---

#### Page 5: `/PAMS/EmergencyAdmissions` — Emergency Admissions

**কারা:** ED Coordinator, Emergency Doctor
**কখন:** ED থেকে patient-কে IPD-তে move করতে হবে (stabilized but needs admit)
**Scenario:** Mr. Ahmed (60 yrs, MI) ED-তে stabilize হয়েছেন, এখন ICU-তে admit করতে হবে।

**Step-by-step:**
1. `/PAMS/EmergencyAdmissions` → pending ED handoff queue
2. Each row shows: patient name, ED hold time, presenting complaint, recommended bed
3. **ED hold time spike** = bottleneck flag (Code Stretch trigger)
4. Patient row → **"Accept"** click
5. Auto-creates PatientAdmission (Journey=Emergency, ED-handoff flag set)
6. Auto-redirect → AdmissionChecklist with ICU-preferred bed list

**Data save:** PatientAdmission + ED handoff audit row
**Related:** EMERG module (upstream), /PAMS/AdmissionChecklist

---

#### Page 6: `/PAMS/WaitingList` — Waiting List

**কারা:** Bed Manager, Booking Officer
**কখন:** No bed available — patient queue করতে হবে; bed free হলে auto-promote
**Scenario:** ICU full, 3 patients waiting. Bed Manager queue manage করছেন।

**Step-by-step:**
1. `/PAMS/WaitingList` → queue by bed type (ICU/HDU/General)
2. Position, expected wait time, urgency flag visible
3. Bed free হলে **"Auto-promote"** engine top of queue থেকে allocate
4. Manual override: row → "Promote" or "Cancel"

**Data save:** `pams_waiting_list_entries`
**Related:** /PAMS/PlannedAdmissions (queue source), /PAMS/AdmissionChecklist (auto-promote target)

---

### 🔢 Group 3: Pre-Admission Stage (Step 2 — Clearance)

#### Page 7: `/PAMS/PreAdmissionWorkup` — Pre-Admission Workup

**কারা:** Admitting Doctor, Surgical Coordinator, Nurse
**কখন:** Admission accept হওয়ার পর ক্লিনিক্যাল clearance আগে; bed allocate করার আগে
**Scenario:** Mr. Karim-এর gallbladder surgery 24h-এর মধ্যে। Pre-op investigations chai।

**Step-by-step:**
1. `/PAMS/PreAdmissionWorkup?admissionId=<karim>` খুলুন
2. ২টা parallel checklist দেখা যাবে:
   - **Pre-Op Investigations** — Suggested Labs panel: journey-aware (Direct=0, DoctorReferral=4, Emergency=6, **PrePlanned=7**)
   - **Documentation & Clearance** — Consent forms, Anaesthesia note, NPO confirm
3. Each suggested lab → **"Order & Bill"** button (one-click)
4. Click করলে atomic write: PatientInvestigation + PatientChargeLine
5. সব items "Done" mark হলে → stage complete → checklist auto-advance

**Data save:** PreAdmissionWorkup, PatientInvestigation, PatientChargeLine
**Related:** /PAMS/AdmissionLabOrder, /PAMS/FinancialClearance

---

#### Page 8: `/PAMS/FinancialClearance` — Financial Clearance

**কারা:** Cashier, Front Office, Insurance Coordinator
**কখন:** Workup-এর পরে; bed allocate করার আগে; deposit collect করতে
**Scenario:** Karim-এর estimate ৳60,000। Insurance covers 50%। Patient ৳15,000 deposit দিচ্ছেন।

**Step-by-step:**
1. `/PAMS/FinancialClearance?admissionId=<karim>` খুলুন
2. Form দেখাবে:
   - **Estimate:** ৳60,000 (from PreAdmissionWorkup or PatientCostEstimation)
   - **Insurance:** Company select → expected coverage ৳30,000
   - **Patient Share:** ৳30,000
   - **Deposit Today:** ৳15,000
   - **Payment Mode:** Cash / Card / bKash / Bank Transfer
3. **"Capture Payment"** click → FinancialClearance row update
4. Status: Pending → PartiallyCleared → FullyCleared
5. Receipt print

**Data save:** `pams_financial_clearances` (DepositAmount, PaymentMode, Status)
**Related:** /PAMS/PatientCostEstimation, /PAMS/AdmissionChecklist

---

#### Page 9: `/PAMS/PatientCostEstimation` — Cost Estimation

**কারা:** Cashier, Patient Counsellor
**কখন:** Patient family-কে estimate চাইলে; insurance pre-auth submission-এর জন্য
**Scenario:** Surgery-র আগে family জানতে চাইছে total কত পড়বে।

**Step-by-step:**
1. `/PAMS/PatientCostEstimation?admissionId=<karim>` খুলুন
2. Itemized form:
   - **Bed Fee:** General Ward ৳1,500 × 4 days = ৳6,000
   - **OT Charges:** ৳15,000
   - **Investigations:** CBC + LFT + USG = ৳3,500
   - **Medicines (estimated):** ৳5,000
   - **Surgeon Fee:** ৳20,000
   - **Anaesthesia:** ৳8,000
   - **Total Estimate:** ৳57,500
3. **"Print Estimate"** → PDF for family / insurance

**Data save:** Estimate row (header + line items)
**Related:** /PAMS/FinancialClearance, /ACARE/Invoice/Admission (eventual)

---

#### Page 10: `/PAMS/RiskPredictor` — Risk Predictor

**কারা:** Doctor, Nurse Manager
**কখন:** Pre-admission assessment-এ; high-risk patient identify করতে
**Scenario:** 85-year-old patient — fall risk + pressure injury risk assess করতে হবে।

**Step-by-step:**
1. `/PAMS/RiskPredictor?admissionId=<elderly>` খুলুন
2. Scoring form:
   - **Fall Risk** (Morse Scale): age, history of fall, gait — score auto-calc
   - **VTE Risk** (Caprini Score): surgery type, mobility, age
   - **Pressure Injury** (Braden Scale): sensory, moisture, mobility
3. Each score → Low/Medium/High flag
4. High risk → care plan auto-trigger (Nursing Care Plan template select)

**Data save:** Risk scores per admission
**Related:** /PAMS/NursingCarePlan (care plan auto-select)

---

### 🔢 Group 4: Day-of-Admission (Step 3 — Admit হচ্ছে আজকে)

#### Page 11: `/PAMS/RegisterPatient` — Register Patient (Day-of-Admission Desk)

**কারা:** Reception (Admission Desk)
**কখন:** Patient hospital-এ পৌঁছানোর moment-এ; wristband print করতে
**Scenario:** Karim arrive korechen, identity verify + wristband prep।

**Step-by-step:**
1. `/PAMS/RegisterPatient?admissionId=<karim>` খুলুন
2. Existing patient search OR new patient form
3. **Identity verify:**
   - NID number (BD national ID)
   - DOB confirm
   - Photo capture (optional)
4. **Wristband print** → **3 copies:**
   - Patient wrist
   - File copy
   - Chart copy
5. (Optional) `returnUrl` round-trip — যদি অন্য page থেকে এসেছেন, redirect back with `?newPatientId=<guid>`

**Data save:** Patient row (if new) + Admission patient FK confirm
**Related:** /ACARE/Registration (uses returnUrl for cross-area handoff)
**JCI:** IPSG.1 (Identify Patients Correctly) compliance

---

#### Page 12: `/PAMS/AdmissionChecklist` — Admission Checklist (with Bed Picker)

**কারা:** Admission Officer, Ward Nurse, Charge Nurse
**কখন:** Admission accept হওয়ার পর; bed allocate + pre-care items clear করতে
**Scenario:** Karim's admission accept হয়েছে, এখন bed assign + চেকলিস্ট পূর্ণ করতে হবে।

**Step-by-step:**
1. `/PAMS/AdmissionChecklist?admissionId=<karim>` খুলুন
2. **Top card: "Ward / Bed Allocation"** ⭐ NEW (2026-05-13)
   - যদি bed already assigned → active allocation card দেখাবে (Room + Bed + Allocated time)
   - না হলে — **Room Unit dropdown** (available rooms only) + Bed Definition dropdown
   - **"Assign Bed"** click → bed allocated, "Bed Assigned" checklist task auto-cleared
3. **Below: 5-stage stepper:**
   - Stage 1: **Workup** — clinical items
   - Stage 2: **Financial** — deposit captured
   - Stage 3: **Registration** — patient identified
   - Stage 4: **Admission Gate** — orders written, bed assigned
   - Stage 5: **Orientation** — patient oriented
4. প্রতিটা task row → **"Done"** button click → mark cleared
5. Progress bar শতাংশ দেখায়
6. সব tasks done = stage complete = admission ready for clinical care

**Data save:**
- Bed: `pams_bed_allocations` (Status=Active)
- Checklist: `pams_admission_checklist_items` (IsCleared=true)
**JCI:** ACC.1.4 — no clinical activity until critical items signed
**Related:** /PAMS/PatientOrientation (next stage), /PAMS/ActiveAdmission (post-checklist)

---

#### Page 13: `/PAMS/PatientOrientation` — Patient Orientation

**কারা:** Ward Nurse (assigned to patient's bed)
**কখন:** Patient ward-এ পৌঁছানোর প্রথম ঘণ্টায়
**Scenario:** Karim-কে ward-এ নিয়ে এসেছে, Nurse Salma 15 min orientation দিচ্ছেন।

**Step-by-step:**
1. `/PAMS/PatientOrientation?admissionId=<karim>` খুলুন
2. **11-topic checklist:**
   - Ward layout
   - Meal schedule + dietary preferences
   - Visiting hours
   - Doctor round schedule
   - Medication policy
   - Call bell + emergency button
   - Bathroom + safety bars
   - Patient rights + grievance
   - Fire exit + emergency code
   - Insurance + billing window
   - Family attendant policy
3. প্রতিটা topic explain করার পর checkbox tick
4. **"Mark Complete"** click
5. (Optional) WhatsApp handout — patient-এর phone-এ pre-written orientation summary send

**Data save:** `pams_patient_orientations` (CompletedAt, Notes)
**Related:** /PAMS/AdmissionChecklist (Orientation stage feeds back), /PAMS/ActiveAdmission (post-orientation patient ready)

---

### 🔢 Group 5: Active Stay (Step 4 — Patient ward-এ আছে)

#### Page 14: `/PAMS/ActiveAdmission` — Active Admission Detail (Hub Page)

**কারা:** Doctor (round), Nurse, Bed Manager — everyone touching this admission
**কখন:** Every clinical interaction-এ; round-এর সময়; family update-এ
**Scenario:** Dr. Rahim morning round-এ এসে Karim-এর pre-rounds quick scan নিচ্ছেন।

**Step-by-step:**
1. `/PAMS/ActiveAdmission?admissionId=<karim>` খুলুন
2. **Top section:** Patient header (name, MR#, AdmissionNo, Doctor, Admit date)
3. **Action button row:**
   - 🔵 **Doctor Round** → /PAMS/DoctorRound
   - 🟢 **Advice / Prescription** → /PCARE/Prescription/Add (admissionId attached)
   - 🟢 **Daily Vitals** → /PAMS/AdmissionVitals
   - 🟦 **Order Lab** → /PAMS/AdmissionLabOrder/Add
   - ⚪ **Consultation** → /PAMS/Consultations
   - ⚫ **Invoice** → /ACARE/Invoice/Admission
   - 🟡 **Discharge** → /PAMS/CurrentInpatients (action)
4. **Middle cards (3 columns):**
   - 💗 **Recent Vitals** (last 5)
   - 🧪 **Lab Orders** (recent)
   - 👨‍⚕️ **Consultations** (active requests)
5. **Inpatient Medications card** ⭐ NEW (2026-05-13):
   - প্রতিটা prescribed medicine + "Given" / "Skip" buttons
   - Last action timestamp visible
6. **Invoice Summary card:** ByChargeType totals + Deposit + Balance

**Data source:** All linked services aggregated
**Related:** Every other admission page (this is the hub)

---

#### Page 15: `/PAMS/AdmissionVitals` — Admission Vitals

**কারা:** Ward Nurse (Q4h routine), ICU Nurse (Q1h-Q2h), any nurse for PRN
**কখন:** Standard schedule (6 AM, 10 AM, 2 PM, 6 PM, 10 PM, 2 AM) OR PRN
**Scenario:** Salma morning Q4h round, ICU-তে Rina-র Q1h check।

**Step-by-step:**
1. `/PAMS/AdmissionVitals?admissionId=<karim>` খুলুন
2. **Record New Reading form:**
   - BP Systolic + Diastolic
   - Pulse (bpm)
   - Respiratory Rate (br/min)
   - Temperature (°F)
   - SpO₂ (%)
   - Pain Score (0-10)
   - GCS (3-15) — ICU
   - Notes (e.g., "Q4H nursing round" or "PRN — patient unstable")
3. **"Record"** click → saved with `RecordedAt = DateTime.Now`
4. **History table below:** trending — abnormal values in red bold
5. Random/extra check possible — কোনো শিফট enforcement নেই

**Data save:** `pams_admission_vitals` table
**JCI:** AOP.1 (Assessment of Patients) — reassessment per care plan frequency
**Related:** /PAMS/ActiveAdmission (Recent Vitals card pulls from here)

---

#### Page 16: `/PAMS/DoctorRound` ⭐ NEW — Doctor Round

**কারা:** Duty Doctor (2x/day), Consultant (1x/day)
**কখন:** Standard round time (7 AM Duty, 11 AM Consultant, 8 PM Duty) OR ad-hoc
**Scenario:** Dr. Hasina morning duty round; Dr. Mahbub 11 AM consultant round।

**Step-by-step:**
1. `/PAMS/DoctorRound?admissionId=<karim>` খুলুন
2. **2-column layout:**
   - **Left: "Add Today's Round" form:**
     - **RoundType** dropdown: Duty / Consultant
     - **RoundDateTime** — auto-now, edit possible
     - **Findings** — physical exam result
     - **Progress Note** — overall patient status
     - **Next Plan** — পরবর্তী step
   - **Right: Timeline (latest-first):**
     - সব previous rounds with findings + plan
     - Last 5 vitals beside it
3. Form submit → new round entry, timeline auto-refresh

**Data save:** `pams_doctor_rounds`
**Use case:** Continuity of care — next doctor (duty/consultant) আগের findings + plan দেখে decide করেন
**Related:** /PAMS/ActiveAdmission ("Doctor Round" button), /PAMS/AdmissionVitals (read-only side)

---

#### Page 17: `/PAMS/MedicineAdministration` ⭐ NEW — Medicine Administration

**কারা:** Ward Nurse (every dose)
**কখন:** Per medicine schedule (8 AM, 12 PM, 6 PM, 10 PM, etc.)
**Scenario:** Salma 8 AM medication round — cart নিয়ে প্রতিটা bed-এ।

**Step-by-step:**
1. Standalone view নেই — UI surfaces inside `/PAMS/ActiveAdmission?admissionId=<karim>` "Inpatient Medications" card
2. প্রতিটা prescribed medicine row-এ ২টা button:
   - **Given (green):** modal খুলবে — Actual Dose ("500 mg"), Route ("Oral") → submit
   - **Skip (orange):** modal — Skip reason ("Patient nauseous") → submit
3. Submit করলে dose log entry তৈরি
4. Last action প্রতিটা row-এর নিচে দেখাবে:
   - *"Last given: 13-May 10:30 by Nurse X"*
   - *"Skipped 13-May 06:00 — vomited"*

**Data save:** `pams_medicine_administrations`
- `SkippedReason` set হলে → skip entry
- `SkippedReason` null → given dose entry
**Audit trail:** "5 Rights of Medication Administration" compliance — right patient, drug, dose, route, time
**Related:** /PCARE/Prescription (source of medicine list), /PAMS/ActiveAdmission (UI host)

---

#### Page 18: `/PAMS/AdmissionLabOrder` ⭐ NEW — Admission Lab Order

**কারা:** Doctor (during round), Ward Nurse (on doctor's verbal order)
**কখন:** Daily round-এ lab order; PRN — clinical change হলে
**Scenario:** Dr. Mahbub round-এ decided — repeat CBC tomorrow morning।

**Step-by-step:**
1. `/PAMS/AdmissionLabOrder/Add?admissionId=<karim>&patientId=<karim-pid>` খুলুন
2. **Available Labs catalogue:** MedicalService rows where `LabTestId` set + `IsBillable=true`, price visible
3. Existing orders for this admission shown
4. Lab(s) tick → **"Order & Bill"** click
5. Per selected lab → atomic write:
   - PatientChargeLine (ChargeType="Lab", UnitPrice from ServiceFee)
   - PatientInvestigation (AdmissionId set)
6. Lab list updates with new orders

**Data save:** `pams_patient_charge_lines` + `pcare_patient_investigations`
**Why PAMS-side (not LIS):** LIS LabOrder/Add crashed on dynamic anon types; user banned LIS edits, so PAMS owns this path
**Related:** /PAMS/ActiveAdmission (Lab Orders card), /ACARE/Invoice/Admission (charges aggregate)

---

#### Page 19: `/PAMS/Consultations` — Consultations

**কারা:** Primary Doctor (request), Specialist Doctor (respond)
**কখন:** Cross-team second opinion lagle (e.g. Medicine doctor needs Cardiology opinion)
**Scenario:** Dr. Rahim morning round-এ ECG abnormal পেলেন — Cardiology consult লাগবে।

**Step-by-step:**

**Part A (Request — Dr. Rahim):**
1. ActiveAdmission → "Consultation" button click
2. `/PAMS/Consultations?admissionId=<karim>` খুলবে
3. **"New Consultation Request" form:**
   - **Consulting Doctor:** Dr. Karim (Cardiologist) select
   - **Specialty:** Cardiology
   - **Urgency:** Routine / **Urgent** / Stat
   - **Reason:** "ECG shows ST elevation in lead II, III, aVF. R/O acute MI."
4. Submit → row created with Status=Requested, RequestedAt=now

**Part B (Respond — Dr. Karim, separately):**
1. Dr. Karim login → `/PAMS/Consultations` (no admissionId → **global inbox**)
2. তার নাম-এ assigned "Requested" entries দেখা যাবে
3. Patient দেখে এসে row → **"Complete"** click
4. Modal খুলবে:
   - **Findings:** "Acute inferior wall MI. Troponin elevated."
   - **Recommendation:** "Start dual antiplatelet (Aspirin + Clopidogrel). Continue Atorvastatin. ECG Q4h. Consider angiography <24h."
5. Submit → same row update — Status=Completed, CompletedAt=now

**Part C (Follow-through — Dr. Rahim next day):**
1. Dr. Rahim ActiveAdmission → "Consultations" card → "Cardiology [Completed]" দেখবেন
2. "Manage" link → full Recommendation পড়েন
3. DoctorRound entry-তে NextPlan-এ "Following Cardio advice — antiplatelets started"
4. Prescription update — Aspirin + Clopidogrel add

**Data save:** `pams_consultation_requests` — same row updated through lifecycle
**Related:** /PAMS/DoctorRound (continuity), /PAMS/ActiveAdmission (UI surface)

---

### 🔢 Group 6: Inpatient Management (Step 5 — Manage + Exit)

#### Page 20: `/PAMS/CurrentInpatients` — Current Inpatients

**কারা:** Bed Manager, Floor Manager, Charge Nurse
**কখন:** Mid-day bed planning; discharge approval; transfer coordinate; refer-out
**Scenario:** Anwar (Bed Manager) দুপুর 12 PM — 3 discharge ready, 1 transfer pending, ICU bed expected to free।

**Step-by-step:**
1. `/PAMS/CurrentInpatients` খুলুন — live census table
2. **Columns:** Ward / Patient / Doctor / Admit Date / LOS / Status / Actions
3. **Per-row actions (4 buttons):**
   - 🔄 **Transfer (orange)** — Modal: select new RoomUnit → submit → BedAllocation row close + new row create
   - 📤 **Refer (blue)** — Modal: Referred to (hospital name) + reason → Status=Referred, bed vacate
   - 🖨️ **Print (green)** — Printable Discharge Summary opens in new tab
   - 👤❌ **Discharge (red)** — Modal: discharge reason → **NEW:** auto-generates Bed ChargeLine `(DischargeDate - AdmissionDate).Days × DailyCharge` → Status=Discharged → bed vacate → redirect to Invoice

**Data save:**
- Transfer: BedAllocation rows close+create
- Refer: PatientAdmission.Status=Referred + bed close
- Discharge: PatientAdmission.Status=Discharged + DischargeDate + **NEW Bed ChargeLine** + bed close
**Related:** /ACARE/Invoice/Admission (post-discharge), /PAMS/PamsDashboard ("Today's Referrals")

---

#### Page 21: `/PAMS/Invoice` (or `/ACARE/Invoice/Admission`) — Admission Invoice

**কারা:** Cashier, Finance, Patient Counsellor, Family
**কখন:** Discharge-এর সময়; family progress check; insurance claim submission
**Scenario:** Karim discharge হচ্ছেন — Sumi (Cashier) final bill print করছেন।

**Step-by-step:**
1. `/ACARE/Invoice/Admission?admissionId=<karim>` খুলুন
2. **Grouped by ChargeType:**
   - 🛏️ **Bed** — ৳1,500 × 5 days = ৳7,500 (auto-generated at discharge)
   - 🧪 **Lab** — CBC, Troponin, LFT = ৳3,500
   - 💊 **Drug** — pharmacy issued = ৳2,800
   - ⚕️ **Procedure** — OT charges = ৳15,000
   - 🩺 **Service** — Anesthesia, Surgeon = ৳28,000
   - **Subtotal:** ৳56,800
   - **− Deposit Captured:** ৳15,000
   - **= Balance Due:** ৳41,800
3. **"Print"** button → A4 invoice (hospital header + line items + signature blocks)

**Data source:** Aggregated from `pams_patient_charge_lines` + `pams_financial_clearances`
**Related:** /PAMS/CurrentInpatients (post-discharge auto-redirect here)

---

#### Page 22: `/PAMS/PamsCancellations` — Cancellations

**কারা:** Admin, Quality Officer, Booking Officer
**কখন:** Patient last-minute cancel করলে; weekly review
**Scenario:** Karim's elective surgery cancel — family decision, 2 ঘণ্টা আগে।

**Step-by-step:**
1. `/PAMS/PamsCancellations` → list of cancellations
2. **"+ Cancel Admission"** button (from PlannedAdmissions row also possible)
3. Form:
   - Admission select
   - **Reason code:** Patient withdrew / Family decision / Clinical reason / Hospital issue
   - Notes
   - **Bed released:** auto-check
   - **Refund status:** Pending / Processed
4. Save → admission archived, bed freed, waiting list auto-promote engine triggers

**Data save:** `pams_admission_cancellations`
**Target:** ≤3% cancellation rate (industry standard)
**Related:** /PAMS/WaitingList (auto-promote on bed release), /PAMS/PamsDashboard (cancellation KPI)

---

### 🔢 Group 7: Master Data (Step 6 — Admin one-time setup)

#### Page 23: `/PAMS/AdmissionType` — Admission Type Master

**কারা:** System Admin
**কখন:** Initial hospital setup; new admission type যোগ করতে
**Page কী দেখায়:** List of admission types (Elective / Emergency / Day-care / Transfer / Newborn)
**Step-by-step:**
1. `/PAMS/AdmissionType` → list
2. **"+ Add"** → form: Name, Code, Description
3. Save
**Data save:** `pams_admission_types`

---

#### Page 24: `/PAMS/BedDefinition` — Bed Definition Master

**কারা:** System Admin, Finance
**কখন:** Initial setup; new bed type যোগ করতে; bed pricing update
**Scenario:** ICU bed pricing ৳9,000 থেকে ৳10,000 করতে হবে।

**Step-by-step:**
1. `/PAMS/BedDefinition` → list (General/ICU/HDU/Cabin with DailyCharge)
2. Row edit → **DailyCharge** update → save
3. **Important:** এই value future discharges-এ bed-fee calculation-এ use হবে (existing in-progress admissions affected by current rate)

**Data save:** `pams_bed_definitions`
**Critical for:** Bed-fee auto-generation at discharge
**Related:** FACILITY module Building/Ward/Room/RoomUnit (BedDefinition linked to RoomUnit), CurrentInpatients (discharge bed-fee calc)

---

#### Page 25: `/PAMS/NursingCarePlan` — Nursing Care Plan Master

**কারা:** Nursing Director, Senior Nurse
**কখন:** Initial setup; new care plan templates by diagnosis
**Scenario:** Post-op cardiac care plan template define করতে হবে।

**Step-by-step:**
1. `/PAMS/NursingCarePlan` → list templates
2. **"+ Add"** → form:
   - Plan name: "Post-op CABG"
   - Diagnosis category
   - **Items collection:** Wound care, Pain assessment, Vitals frequency
   - **Instructions collection:** Patient mobility, Diet
   - **Interventions collection:** Wound dressing change, Drain monitoring
3. Save
4. Later: assigned to admission via RiskPredictor or manually

**Data save:** `pams_nursing_care_plans` (+ child item/instruction/intervention rows)
**Related:** /PAMS/RiskPredictor (auto-trigger), /PAMS/ActiveAdmission (assigned plan shown)

---

#### Page 26: `/PAMS/Drug` — Drug Master (PAMS-slice)

**কারা:** Pharmacy admin
**কখন:** Initial setup; new drug catalog add
**Note:** PAMS-slice — sample / stub data; full pharmacy catalog elsewhere (PCARE.MedicineInformation)
**Step-by-step:**
1. `/PAMS/Drug` → list
2. **"+ Add"** → Name, Strength, Form
3. Save
**Data save:** Stub (currently hardcoded test data per earlier audit)
**Future:** Wire to real pharmacy/IMS module

---

#### Page 27: `/PAMS/ReferralHospital` — Referral Hospital Master

**কারা:** Admin, Finance
**কখন:** Initial setup; new partner/referral hospital add
**Scenario:** "Square Hospital, Dhaka" — new external referral partner।

**Step-by-step:**
1. `/PAMS/ReferralHospital` → list
2. **"+ Add"** → Hospital Name, Address, Phone, Specialty, Contact Person
3. Save
4. Later: used in `/PAMS/CurrentInpatients` Refer modal dropdown

**Data save:** `pams_referral_hospitals`
**Related:** /PAMS/CurrentInpatients (Refer action), /PAMS/PamsDashboard (Today's Referrals)

---

#### Page 28: `/PAMS/Sterilization` — Sterilization Log

**কারা:** Sterilization Dept, Surgical Nurse
**কখন:** Per surgery / procedure
**Scenario:** OT-এর জন্য items sterilize হচ্ছে — log entry প্রয়োজন।

**Step-by-step:**
1. `/PAMS/Sterilization` → list of sterilization requests
2. **"+ New Request"** → form:
   - Request Date
   - Items (Gloves, Syringes, Instruments) — collection
   - Quantity per item
   - Sterilization method (Autoclave, EtO, Chemical)
3. Save

**Data save:** `pams_patient_sterilizations` (header) + `pams_sterilizations` (item rows)
**Compliance:** Sterility audit trail for infection control

---

#### Page 29: `/PAMS/SeedPams` — Seed Demo Data (Admin / Demo only)

**কারা:** System Admin (one-time), Demo team (every demo prep)
**কখন:** Initial setup; UAT; demo session-এর আগে
**Step-by-step:**
1. `/PAMS/SeedPams` → 21 individual seed buttons + **"Seed Everything"**
2. "Seed Everything" click → all 21 steps run in dependency order
3. Result message: `21 ok, 0 failed`

**Data save:** All PAMS tables populated with sample data
**Not for production!** Demo + UAT only

---

## 👤 ৪. Role-wise User Stories (Day in the Life)

### 📖 Story A: Receptionist (Nadia) — Morning rush

| Time | Page | Action |
|------|------|--------|
| 08:30 | `/PAMS/PatientAdmissionRequest` | ED call entry — Source=ED, advance ৳0 |
| 08:35 | `/PAMS/RegisterPatient` | Walk-in: search existing → wristband print 3 copies |
| 08:38 | `/PAMS/PatientAdmissionRequest/Add` | New request: Source=Direct, advance ৳5000 |
| 08:42 | `/PAMS/RegisterPatient` | Walk-in 2: new patient form → "Continue to Admission Request" |
| 08:45 | `/PAMS/EmergencyAdmissions` | ED patient row visible → handoff to ED Coord |

---

### 📖 Story B: Admission Officer (Karim) — Mid-morning

| Time | Page | Action |
|------|------|--------|
| 09:00 | `/PAMS/PlannedAdmissions` | "Accept" → auto-redirect to checklist |
| 09:01 | `/PAMS/AdmissionChecklist` | Bed Allocation card: Room A-102, Bed 3 → "Assign Bed" ⭐ |
| 09:03 | Same page | Stage tasks "Done" mark — Patient Arrived, Documents Verified, Clinical Cleared |
| 09:08 | `/PAMS/PatientOrientation` | 11-topic checklist → "Mark Complete" |
| 09:12 | `/PAMS/ActiveAdmission` | Patient ready for clinical care |

---

### 📖 Story C: Cashier (Sumi)

| Time | Page | Action |
|------|------|--------|
| 09:05 | `/PAMS/FinancialClearance` | Estimate auto-fill → Insurance split → Payment capture |
| 09:08 | `/PAMS/PatientCostEstimation` | Print estimate PDF for family |
| 12:30 | `/ACARE/Invoice/Admission` | Final bill: Bed + Lab + Drug + Procedure totals; balance due |

---

### 📖 Story D: Duty Doctor (Dr. Hasina)

| Time | Page | Action |
|------|------|--------|
| 07:00 | `/PAMS/ActiveAdmission` | Patient roster live status |
| 07:02 | Click "Doctor Round" | `/PAMS/DoctorRound` opens |
| 07:03 | Right column | Read last night's consultant round + vitals trend |
| 07:05 | Left form | RoundType=Duty, Findings, ProgressNote, NextPlan → Submit |
| 07:08 | Next patient → repeat |

---

### 📖 Story E: Consultant (Dr. Mahbub)

| Time | Page | Action |
|------|------|--------|
| 11:00 | `/PAMS/DoctorRound` | Right column: overnight Duty + morning Duty rounds + last 5 vitals |
| 11:03 | Left form | RoundType=Consultant, full plan revision → Submit |
| 11:05 | `/PAMS/AdmissionLabOrder/Add` | Order CBC, Lipid → "Order & Bill" |
| 11:08 | `/PCARE/Prescription/Add` | Update medicines (AdmissionId persists) |
| 11:10 | `/PAMS/Consultations` | If specialist needed → request Cardiology |

---

### 📖 Story F: Ward Nurse (Salma) — 8 AM medication pass

| Time | Page | Action |
|------|------|--------|
| 06:00 | `/PAMS/AdmissionVitals` | Q4h routine vital entry — BP/HR/RR/Temp/SpO2 |
| 08:00 | `/PAMS/ActiveAdmission` | "Inpatient Medications" card |
| 08:02 | Medicine row → "Given" | Modal: actual dose + route → submit → log entry |
| 08:05 | Next medicine (vomiting patient) → "Skip" | Modal: skip reason → submit |
| 10:00 | `/PAMS/AdmissionVitals` | Next Q4h round |
| 14:00 | `/PAMS/AdmissionVitals` | Random PRN — patient unstable, extra reading |

---

### 📖 Story G: Bed Manager (Anwar) — Mid-day

| Time | Page | Action |
|------|------|--------|
| 12:00 | `/PAMS/CurrentInpatients` | Live census, color-coded LOS |
| 12:02 | Discharge-ready row → Discharge action | Reason → submit → **Bed ChargeLine auto-generate** → invoice opens |
| 12:05 | `/ACARE/Invoice/Admission` | Final invoice review → print → cashier handoff |
| 12:08 | `/PAMS/WaitingList` | ICU queue top → "Promote" → freed bed auto-allocate |
| 12:10 | `/PAMS/CurrentInpatients` | Transfer action — select new RoomUnit |

---

### 📖 Story H: Hospital Admin (Mr. Rashid)

| Time | Page | Action |
|------|------|--------|
| 08:25 | `/PAMS/PamsDashboard` | 6 KPI tiles screenshot for meeting |
| 08:30 | `/PAMS/PamsReports` → Daily Admissions | Yesterday counts + journey breakdown |
| 08:32 | `/PAMS/PamsReports` → Cancellation Analysis | Last week trends |
| 08:35 | `/PAMS/PamsReports` → Bed Occupancy | ICU 92%, General 78% → expansion decision |
| 08:38 | `/PAMS/PamsReports` → Deposit Collection | Outstanding amount → finance escalation |

---

### 📖 Story I: Specialist (Dr. Karim, Cardiologist) — Consultation respondent

| Time | Page | Action |
|------|------|--------|
| 12:00 | `/PAMS/Consultations` (no admissionId) | Global inbox — assigned requests |
| 12:05 | Row → patient visit | Bedside examination |
| 12:30 | Return → row → "Complete" | Findings + Recommendation → submit |

---

## 🔗 ৫. Cross-Module Touch Points

| PAMS Page | Connected Module | Hand-off |
|-----------|------------------|----------|
| `/PAMS/PatientAdmissionRequest` (Source=OPD) | **PCARE** | Refer-for-admission button creates request |
| `/PAMS/EmergencyAdmissions` | **EMERG** | ED disposition Admit → PAMS pickup |
| `/PAMS/AdmissionLabOrder` | **LIS** | Lab order eventually flows to LIS for result |
| `/PCARE/Prescription/Add?admissionId=...` | **PCARE** | Admission-tied prescription |
| `/PAMS/MedicineAdministration` | **Pharmacy / IMS** | Dose-given log audits drug dispensing |
| `/PAMS/CurrentInpatients` Discharge | **ACARE Invoice** | Final invoice render |
| `/PAMS/RegisterPatient` | **ACARE Registration** | New patient creation (returnUrl flow) |
| `/PAMS/FinancialClearance` | **ACC / FIN** | Deposit collection booked |
| `/PAMS/Sterilization` | **OT / Surgery** | Surgical kit prep audit |

---

## 🆘 ৬. Troubleshooting Cheat Sheet

| লক্ষণ | কারণ | কোথায় check করবেন |
|-------|------|---------------------|
| "Admission not found" message | URL admissionId stale/wrong | Pick from list shown below |
| Bed picker empty | All RoomUnits Occupied | `/WBM` or BedAllocation table — check Status |
| Checklist task won't clear | Permission missing | RBAC menu → check user role |
| Vitals not saving | Form validation (range) | Browser console + check ranges (BP 50-250, etc.) |
| Doctor Round timeline empty | First round on this admission | Submit one to populate |
| Medicine dose button missing | No inpatient prescription yet | First create prescription with admissionId |
| "Order & Bill" fails | MedicalService.ServiceFee missing | Check service catalog setup |
| Bed-fee not in invoice | Discharge not run yet | `/PAMS/CurrentInpatients` → Discharge action |
| Cardiology consultation not visible to specialist | ConsultingDoctorId wrong | Verify doctor selection in request form |
| ED admission not showing | Source ≠ ED in request | `pams_admission_requests.Source` field |
| Auto-close database timeout | SQL Express AUTO_CLOSE=ON | `ALTER DATABASE [HMSDb3] SET AUTO_CLOSE OFF` |

---

## ✅ ৭. Demo Success Criteria

### Core flows
- [ ] Story A (Direct admission) — register → admit → orient → active
- [ ] Story B (Bed allocation) — checklist bed picker → submit → allocation card
- [ ] Story C (Financial) — deposit capture → balance display
- [ ] Story D (Duty Round) — 2 Duty rounds visible in timeline
- [ ] Story E (Consultant) — Consultant round + lab order from this page
- [ ] Story F (Medicine Admin) — Given + Skip both work, reasons logged
- [ ] Story G (Discharge) — Bed line auto-generated, invoice shows all types

### Per-page demo
- [ ] Page 1 PamsDashboard — KPIs load
- [ ] Page 2 PamsReports — at least 1 report generates
- [ ] Pages 3-6 (Intake) — request, planned, emergency, waiting all responsive
- [ ] Pages 7-10 (Pre-admission) — workup + financial + estimate + risk
- [ ] Pages 11-13 (Day-of) — register, checklist (bed picker), orientation
- [ ] Pages 14-19 (Active stay) — all 6 hub pages working
- [ ] Pages 20-22 (Manage) — current, invoice, cancel
- [ ] Pages 23-29 (Master) — at least 1 master CRUD demonstrated

সব tick হলে demo successful! 🎉

---

## 📚 Related Documentation

- `docs/modules/PAMS/IMPLEMENTATION-STATUS.md` — Engineering status
- `docs/modules/PAMS/DATABASE-DESIGN.md` — Entity-relationship details
- `docs/modules/PAMS/LOGIC-DOCUMENTATION.md` — Business rules
- `docs/modules/PAMS/FUTURE-IMPLEMENTATION.md` — Inpatient daily-care notes (2026-05-13 batch)
- `docs/modules/PCARE/USER-GUIDE.md` — Patient Care module (handoff source)
- `docs/HMS_FULL_SYSTEM_GUIDE.md` — Overall architecture

---

## 📌 Quick Reference Card (Print this!)

**Patient admission start:** `/PAMS/PatientAdmissionRequest`
**Find any admission:** `/PAMS/CurrentInpatients` or `/PAMS/ActiveAdmission`
**Doctor round:** `/PAMS/DoctorRound?admissionId=...`
**Lab order:** `/PAMS/AdmissionLabOrder/Add?admissionId=...&patientId=...`
**Discharge:** `/PAMS/CurrentInpatients` → row → Discharge button
**Final invoice:** `/ACARE/Invoice/Admission?admissionId=...`
**Demo data:** `/PAMS/SeedPams` → "Seed Everything"

**Default login:** `admin` / `HMSapp@12345`
