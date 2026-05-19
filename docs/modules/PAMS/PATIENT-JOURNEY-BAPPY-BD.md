# Bappy এর Admission Journey — Full User Guide (Bangla)

> এই guide এ আমরা **Bappy** নামের একজন patient এর সাথে চলব — OPD এ আসা থেকে শুরু করে discharge হওয়া পর্যন্ত। প্রতিটা feature কেন আছে, কোন button click করলে কী হয়, কেন এই design choice করা হয়েছে — সব explain করা আছে।

**Patient Profile:**
- Name: Bappy Ahmed
- Age: 32
- Mobile: 01711-111111
- Complaint: তীব্র পেট ব্যথা, জ্বর, বমি (২ দিন)

---

## 📋 Table of Contents

1. [Phase 1: OPD Consultation](#phase-1-opd-consultation)
2. [Phase 2: Admission Request Creation](#phase-2-admission-request-creation)
3. [Phase 3: Admission Desk Verification](#phase-3-admission-desk-verification)
4. [Phase 4: Pre-Admission Workup](#phase-4-pre-admission-workup)
5. [Phase 5: Financial Clearance (Deposit)](#phase-5-financial-clearance-deposit)
6. [Phase 6: Cost Estimation](#phase-6-cost-estimation)
7. [Phase 7: Risk Prediction](#phase-7-risk-prediction)
8. [Phase 8: Day-of-Admission Registration](#phase-8-day-of-admission-registration)
9. [Phase 9: Admission Checklist + Bed Allocation](#phase-9-admission-checklist--bed-allocation)
10. [Phase 10: Patient Orientation](#phase-10-patient-orientation)
11. [Phase 11: Active Admission Hub](#phase-11-active-admission-hub)
12. [Phase 12: Nurse Vitals Recording](#phase-12-nurse-vitals-recording)
13. [Phase 13: Duty Doctor Round](#phase-13-duty-doctor-round)
14. [Phase 14: Consultant Doctor Round](#phase-14-consultant-doctor-round)
15. [Phase 15: Inpatient Prescription](#phase-15-inpatient-prescription)
16. [Phase 16: Lab/Investigation Order](#phase-16-labinvestigation-order)
17. [Phase 17: Investigation Status Update](#phase-17-investigation-status-update)
18. [Phase 18: Nurse Medicine Administration](#phase-18-nurse-medicine-administration)
19. [Phase 19: Specialist Consultation](#phase-19-specialist-consultation)
20. [Phase 20: Discharge Prescription](#phase-20-discharge-prescription)
21. [Phase 21: Discharge Summary Print](#phase-21-discharge-summary-print)
22. [Phase 22: Final Discharge + Billing](#phase-22-final-discharge--billing)
23. [Features যা MISS করা হয়েছে (এবং কেন)](#features-যা-miss-করা-হয়েছে-এবং-কেন)
24. [Master Data Pages (Admin)](#master-data-pages-admin)

---

## Phase 1: OPD Consultation

### 🎯 Goal
Bappy পেট ব্যথা নিয়ে hospital এ এসেছে। প্রথমে OPD এ doctor এর কাছে যাবে।

### 🚪 Entry Point
```
URL:  /PCARE/Consultation/DoctorConsultation?doctorId=<DR_ID>
Doctor: Dr. Karim (Surgery)
```

### 👀 কী দেখবেন
Doctor এর dashboard এ ৩টা column:
- **Pending** (নীল) — অপেক্ষমান patients
- **Completed** (সবুজ) — শেষ হওয়া consultations
- **Missed** (লাল) — যারা miss করেছে

Bappy "Pending" column এ থাকবে, সবার প্রথমে — কারণ তার appointment time এখন।

### 🖱️ কোন Button Click করব?
**Bappy এর card** এ click করুন।

### ⚙️ কী Happen করবে?
- Card এ "Next" pill animation দেখাবে (next-up patient)
- Click করলে redirect হবে: `/PCARE/Prescription/PatientChart?appointmentId=<APPT_ID>`

### 💭 কেন এই Design?
3-column board দিয়ে doctor এক নজরে দেখতে পারেন কতজন waiting, কতজন completed। **Kanban-style** UI clinical workflow এ proven।

---

## Phase 2: Doctor Patient Chart এ Examination

### 🚪 Page
```
URL:  /PCARE/Prescription/PatientChart?appointmentId=<APPT_ID>
```

### 👀 কী দেখবেন
Patient এর full chart — tabbed interface:
1. **Vitals** — BP, Pulse, Temp, SpO₂, Weight, Height
2. **Chief Complaints** — symptoms
3. **Diseases** — diagnosis
4. **Procedures/Operations**
5. **Investigations** — radiology tests
6. **Allergies**
7. **Medicines**

প্লাস top-right এ **"Refer for Admission"** yellow button ⭐ NEW

### 🖱️ Doctor কী Action নিবেন?

**Step 2.1: Vitals record**
- BP: 130/85
- Pulse: 102
- Temp: 102°F
- SpO₂: 96%

**Step 2.2: Complaints add**
- "Severe abdominal pain"
- "Fever (3 days)"
- "Vomiting"

**Step 2.3: Initial diagnosis**
- "Suspected acute appendicitis"

**Step 2.4: Decision — Admit করতে হবে**
Doctor decide করলেন যে surgery দরকার, তাই admit করাবেন।

### 🖱️ Button Click
**Top-right এ "Refer for Admission"** yellow button click করুন।

### ⚙️ কী Happen করবে?
Redirect হবে: `/PAMS/PatientAdmissionRequest/Add?patientId=<P_ID>&doctorId=<DR_ID>`

পরের page এ patient + doctor already prefilled থাকবে।

### 💭 কেন এই Design?
আগে doctor কে manually `/PAMS/PatientAdmissionRequest/Add` এ যেতে হতো এবং patient খুঁজতে হতো। এখন এক click এ patient context সহ চলে যাবে — **less friction, fewer errors**।

---

## Phase 3: Admission Request Creation

### 🚪 Page
```
URL:  /PAMS/PatientAdmissionRequest/Add?patientId=<P_ID>&doctorId=<DR_ID>
```

### 👀 কী দেখবেন
Form fields:
- **Patient** (already selected ✅)
- **Source** dropdown — OPD / Direct / Elective / ED
- **Department**
- **Bed Type** — General/ICU/Cabin
- **Admitting Doctor**
- **Diagnosis** (chief)
- **Admission Reason**

### 🖱️ Doctor কী Fill করবেন?

| Field | Value |
|---|---|
| Source | OPD |
| Department | General Surgery |
| Bed Type | General |
| Admitting Doctor | Dr. Karim |
| Diagnosis | Acute appendicitis |
| Reason | Emergency surgery required |

### 🖱️ Button: **"Submit Request"**

### ⚙️ কী Happen করবে?
- নতুন `PatientAdmissionRequest` row তৈরি হবে
- `PipelineStatus = "Pending"`
- `Source = "OPD"`
- Admission desk এর dashboard এ চলে যাবে

### 💭 কেন এই Design?
**Doctor admit করতে পারে না সরাসরি** — admission desk এ verify করতে হবে (bed availability, financial pre-check)। এই **request → verify → accept** pattern hospital governance এর জন্য critical।

---

## Phase 4: Admission Desk Verification

### 🚪 Page
```
URL:  /PAMS/PlannedAdmissions
```

### 👀 কী দেখবেন
Admission desk এর staff এই page এ দেখবে:
- All pending requests
- Filter: Source / Date / Department
- প্রতি row এ: Patient name, requesting doctor, diagnosis, time

Bappy এর request এখানে দেখাবে।

### 🖱️ Admission Desk Staff কী করবেন?

**Option A: Accept** — bed available, সব ঠিক
**Option B: Reject** — কোনো issue থাকলে

### 🖱️ Button: **"Accept"** (green)

### ⚙️ কী Happen করবে?
- `PlannedAdmissionsController.Accept` action call হবে
- নতুন `PatientAdmission` entity তৈরি হবে
- `AdmissionNo` generate হবে (e.g. `26Adm00045`)
- `Status = Admitted`
- `Journey = DoctorReferral` (OPD থেকে এসেছে বলে)
- Request এর `PipelineStatus = "Accepted"`

### 💭 কেন এই Design?
- **AdmissionNo** ICD-billing-compliance এ লাগে। প্রতি admission এ unique number।
- **Journey enum** ৪ ধরনের admission flow সাপোর্ট করে: Direct, DoctorReferral, Emergency, PrePlanned। প্রতিটার জন্য আলাদা lab suggestions।

### ⚡ এর পরে কী?
এখন থেকে Bappy একটা **AdmissionId** পেয়ে গেছে। সব URL এ এই ID যাবে query param হিসেবে।

---

## Phase 5: Pre-Admission Workup

### 🚪 Page
```
URL:  /PAMS/PreAdmissionWorkup?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
Journey-specific suggested labs:
- CBC
- CRP
- Urea/Creatinine
- Urine R/E
- USG abdomen (since suspected appendicitis)

### 🖱️ Button: **"Order & Bill"** (প্রতি test এর পাশে)

### ⚙️ কী Happen করবে?
- `PreAdmissionWorkup` entity তৈরি
- `PatientChargeLine` যোগ হবে (Lab charge)
- `PatientInvestigation` row তৈরি হবে (clinical record)

### 💭 কেন এই Design?
**Pre-op clearance** ছাড়া surgery হতে পারে না। এই page এ যা order হয়, সব **billing + clinical chart এ একসাথে যায়** — atomic transaction।

---

## Phase 6: Financial Clearance (Deposit)

### 🚪 Page
```
URL:  /PAMS/FinancialClearance?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
Form fields:
- Estimated cost (auto-calculated)
- Deposit amount
- Payment mode (Cash/Card/Insurance)
- Insurance details (if applicable)

### 🖱️ Cashier কী করবেন?

| Field | Value |
|---|---|
| Deposit Amount | ৳ 20,000 |
| Payment Mode | Cash |
| Receipt # | RCP-001234 |

### 🖱️ Button: **"Confirm Payment"**

### ⚙️ কী Happen করবে?
- `FinancialClearance` row create
- `Status = "FullyCleared"` (যদি full deposit হয়) বা `"PartiallyCleared"`
- Receipt number stored

### 💭 কেন এই Design?
- Hospital cash flow management এর জন্য essential
- Partial payment allow করে — সব patient full upfront দিতে পারে না
- Insurance split support করে

### 💡 যদি payment পরে করতে চায়?
Status = "Pending" রেখে admission চালু রাখা যায় — flexible workflow।

---

## Phase 7: Cost Estimation (Optional)

### 🚪 Page
```
URL:  /PAMS/PatientCostEstimation?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
Itemized estimate:
| Item | Qty | Unit Price | Total |
|---|---|---|---|
| Bed (General, 3 days) | 3 | ৳1,500 | ৳4,500 |
| OT charges | 1 | ৳15,000 | ৳15,000 |
| Surgeon fee | 1 | ৳12,000 | ৳12,000 |
| Anesthesia | 1 | ৳5,000 | ৳5,000 |
| Drugs (estimate) | 1 | ৳3,000 | ৳3,000 |
| Lab (post-op) | 1 | ৳2,500 | ৳2,500 |
| **Estimated Total** | | | **৳42,000** |

### 🖱️ Button: **"Print Estimate"**

### 💭 কেন এই Design?
Patient + family কে আগে থেকে cost জানালে **dispute কম হয়**। Bangladesh এ private hospital এ এটা mandatory practice।

---

## Phase 8: Risk Prediction (Optional)

### 🚪 Page
```
URL:  /PAMS/RiskPredictor?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
3টা risk score:
- **Fall Risk** (0-10)
- **VTE Risk** (Venous Thromboembolism)
- **Pressure Injury Risk**

### 🖱️ Doctor/Nurse কী করবেন?
Questions answer করবেন — system score calculate করবে।

Bappy এর জন্য:
- Fall Risk: 3 (Low)
- VTE Risk: 2 (Low)
- Pressure Injury: 1 (Very Low)

### ⚙️ কী Happen করবে?
- High risk হলে automatically **Nursing Care Plan** trigger হবে
- Bed-side precaution flag set হবে

### 💭 কেন এই Design?
JCI compliance এর জন্য pre-admission risk assessment mandatory। **High-risk patients এ extra monitoring** দরকার।

---

## Phase 9: Day-of-Admission Registration

### 🚪 Page
```
URL:  /PAMS/RegisterPatient?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
- NID verification field
- DOB confirmation
- Photo capture button
- Wristband print preview

### 🖱️ Admission desk staff কী করবেন?

1. Bappy এর NID number enter
2. DOB confirm — Bappy বলে "১২ জানুয়ারি ১৯৯৩"
3. Webcam দিয়ে photo capture
4. **"Print Wristband"** button click → ৩টা wristband print (patient + 2 spare)

### ⚙️ কী Happen করবে?
- Patient identity verification record save
- Wristband label PDF generate

### 💭 কেন এই Design?
- **Patient identification errors** hospital এ #1 cause of medical errors
- Wristband এ AdmissionNo + barcode থাকে — verify করার জন্য
- **3 wristbands** কারণ patient ছেঁড়ে ফেলতে পারে, spare লাগে

---

## Phase 10: Admission Checklist + Bed Allocation

### 🚪 Page
```
URL:  /PAMS/AdmissionChecklist?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
5 stages এর checklist:
1. **Workup** (Stage 0) — pre-op labs
2. **Financial** (Stage 1) — deposit
3. **Registration** (Stage 2) — ID verify
4. **AdmissionGate** (Stage 3) — clinical orders + **bed assignment** ⭐
5. **Orientation** (Stage 4) — ward orientation

প্রতি stage এ ৫টা task — সব tick হলে next stage এ যায়।

### 🖱️ Nurse কী করবেন?

**AdmissionGate stage এ — Bed Allocation Card:**

| Field | Value |
|---|---|
| Room Unit | Surgical Ward A |
| Bed | Bed-12 |

### 🖱️ Button: **"Assign Bed"**

### ⚙️ কী Happen করবে?
- `BedAllocation` entity তৈরি — `Status = Active`
- Bed এর `Status = Occupied`
- Patient এখন physically ward এ যাবে

### 💭 কেন এই Design?
- ৫-stage checklist দিয়ে **systematic admission** হয় — কোনো step skip হয় না
- **Bed picker** dynamic — শুধু available bed দেখায়, double-booking impossible
- **Daily charge** auto-set হয় (e.g. General ৳1500/day)

---

## Phase 11: Patient Orientation

### 🚪 Page
```
URL:  /PAMS/PatientOrientation?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
11-topic orientation checklist:
- ☐ Ward layout shown
- ☐ Bathroom location
- ☐ Call bell instruction
- ☐ Visiting hours explained
- ☐ Meal timing
- ☐ Doctor round schedule
- ☐ Patient rights leaflet given
- ☐ Fire exit shown
- ☐ Insurance/billing contact
- ☐ Attendant rules
- ☐ Smoking policy

### 🖱️ Nurse কী করবেন?
Bappy এর সাথে বসে এক এক করে explain করবেন, প্রতিটা tick mark করবেন। শেষে "Save" button।

### ⚙️ কী Happen করবে?
`PatientOrientation` entity save হবে — JCI audit trail এ লাগবে।

### 💭 কেন এই Design?
**Patient education** JCI accreditation এর mandatory অংশ। Documented orientation দেখাতে না পারলে hospital accreditation harm হয়।

---

## Phase 12: Active Admission Hub (Doctor & Nurse এর Daily View)

### 🚪 Page
```
URL:  /PAMS/ActiveAdmission?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন

**Top section:**
- Patient name + Journey badge
- Bed info + Clearance status
- **Action buttons row:**
  - Clinical Chart
  - Advice/Prescription
  - Daily Vitals
  - **Doctor Round** ⭐
  - Order Lab
  - Consultation
  - Invoice
  - Discharge

**Middle section — 3 cards:**
1. **Recent Vitals** — last 5 readings
2. **Investigation Orders** ⭐ NEW — কী order দিয়েছে + Mode (Ward/Dept) + Status badge
3. **Consultations** — specialist consults

**Bottom section:**
- **Inpatient Medications** card — কী prescribed + Given/Skip buttons
- **Invoice Summary** — subtotal/deposit/balance

### 💭 কেন এই Design?
এটাই **single-page hub** যেখান থেকে doctor + nurse সব কাজ করে। অন্য page এ ঘোরাঘুরি না করে এখান থেকেই vitals, medicines, labs, consultations সব manage হয়।

---

## Phase 13: Nurse Vitals Recording (Q4h)

### 🚪 Page
```
URL:  /PAMS/AdmissionVitals?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
- New reading form
- History table (chronological)
- Abnormal values **red color** এ highlight

### 🖱️ Duty Nurse কী করবেন?
প্রতি ৪ ঘন্টা পর পর reading নিবেন:

**Reading at 8 AM:**
| Vital | Value |
|---|---|
| BP Systolic | 135 |
| BP Diastolic | 88 |
| Pulse | 98 |
| RR | 18 |
| Temperature | 101°F |
| SpO₂ | 97% |
| Pain Score | 7/10 |

### 🖱️ Button: **"Record Vitals"**

### ⚙️ কী Happen করবে?
- `AdmissionVital` entity save
- ActiveAdmission এর "Recent Vitals" card এ instantly visible
- Abnormal হলে red flag

### 💭 কেন এই Design?
- **Q4h vital monitoring** standard practice
- Doctor round এর আগে nurse এর data ready থাকে
- Trends দেখা যায় — patient deteriorate হলে early warning

---

## Phase 14: Duty Doctor Round (Morning)

### 🚪 Page
```
URL:  /PAMS/DoctorRound?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
- **Left side:** Add Round form
- **Right side:** Timeline of previous rounds + last 5 vitals (read-only context)

### 🖱️ Duty Doctor কী করবেন?

| Field | Value |
|---|---|
| Round Date/Time | 2026-05-13 09:00 AM |
| Round Type | **Duty** |
| Findings | "Patient stable, abdominal tenderness in RIF, no rebound" |
| Progress Note | "Day 1 post-arrival. Awaiting consultant review" |
| Next Plan | "NPO, IV fluids, await USG result" |

### 🖱️ Button: **"Save Round"**

### ⚙️ কী Happen করবে?
- `DoctorRound` entity save
- Timeline এ instantly visible

### 💭 কেন এই Design?
- **Two-tier doctor system** real hospital workflow
- Duty doctor 24x7 available, consultant দিনে ১-২ বার আসেন
- Duty doctor stabilize করেন, consultant decision নেন

---

## Phase 15: Consultant Doctor Round

### 🖱️ Same Page, কিন্তু RoundType = "Consultant"

| Field | Value |
|---|---|
| Round Type | **Consultant** |
| Findings | "Confirmed acute appendicitis. Surgery indicated" |
| Progress Note | "Pre-op clearance OK. CBC normal. USG confirms enlarged appendix" |
| Next Plan | "Plan for appendectomy tomorrow 10 AM. Start IV antibiotics" |

### 💭 কেন এই Design?
Same entity (DoctorRound) different `RoundType` দিয়ে দুই ধরনের round track করা — schema simple রাখতে।

---

## Phase 16: Inpatient Prescription

### 🚪 Page
```
URL:  /PCARE/Prescription/Add?patientId=<P_ID>&admissionId=<ADM_ID>
```
(ActiveAdmission এর "Advice/Prescription" button থেকে আসা)

### 👀 কী দেখবেন
Regular prescription form, কিন্তু `AdmissionId` hidden field থাকে।

### 🖱️ Consultant কী Prescribe করবেন?

**Medicines:**
| Medicine | Dosage | Route | Duration |
|---|---|---|---|
| Inj. Ceftriaxone 1g | BD (1+0+1) | IV | 5 days |
| Inj. Metronidazole 500mg | TDS (1+1+1) | IV | 5 days |
| Tab. Paracetamol 500mg | TDS | PO | SOS |
| Inj. Pantoprazole 40mg | OD (1+0+0) | IV | 3 days |

**Investigations:**
- USG abdomen
- CBC repeat

### 🖱️ Button: **"Save Prescription"**

### ⚙️ কী Happen করবে?
- `Prescription` row create — `AdmissionId` set
- প্রতি medicine = `PatientMedicine` row
- প্রতি investigation = `PatientInvestigation` row

### 💭 কেন এই Design?
- **Same Prescription entity** OPD আর IPD দুটোতেই কাজ করে
- `AdmissionId` set থাকলে — IPD prescription
- `AppointmentId` set থাকলে — OPD prescription

---

## Phase 17: Lab/Investigation Order (PAMS-side)

### 🚪 Page
```
URL:  /PAMS/AdmissionLabOrder/Add?admissionId=<ADM_ID>&patientId=<P_ID>
```

### 👀 কী দেখবেন

**⭐ NEW dropdown:** Sample Collection Mode
- **Ward Collection** — phlebotomist bed-এ আসবে (CBC, biochem)
- **Patient Visits Department** — patient যাবে dept-এ (X-Ray, CT, MRI)

Available labs list — checkbox দিয়ে select।

### 🖱️ Doctor/Nurse কী করবেন?

**Order #1: Ward Collection labs**
- Mode: Ward Collection
- Select: CBC, CRP, Urea, Creatinine
- Click **"Order Selected Tests"**

**Order #2 (separate page visit): Patient Visits**
- Mode: Patient Visits Department
- Select: USG abdomen
- Click **"Order Selected Tests"**

### ⚙️ কী Happen করবে?
প্রতিটা test এর জন্য:
- `PatientChargeLine` (Lab) — billing
- `PatientInvestigation` — clinical record
  - `CollectionMode` set
  - `Status = "Ordered"` ⭐ NEW

### 💭 কেন এই Design?
- Patient এর কাছে staff আসবে নাকি patient যাবে — সেটা hospital workflow এর critical info
- Lab dept বুঝে কোন test ward থেকে collect করতে হবে আর কোন test এ patient আসবে
- **Atomic transaction** — charge আর investigation separated হলে data inconsistency হবে

---

## Phase 18: Investigation Status Update

### 🚪 Same Page
```
URL:  /PAMS/ActiveAdmission?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
**Investigation Orders card** এ প্রতি test এর পাশে:
- Status badge (blue/yellow/green)
- **"→"** advance button ⭐ NEW

### 🖱️ Lab Staff / Phlebotomist কী করবেন?

**Stage 1: Sample collect হওয়ার পর**
- CBC এর row এ "→" button click
- Status: `Ordered` → `SampleCollected`

**Stage 2: Result publish হওয়ার পর**
- আবার "→" click
- Status: `SampleCollected` → `ResultReady`

### ⚙️ কী Happen করবে?
`PatientInvestigation.Status` update হয় (no result data stored here — actual result LabResult entity তে যাবে future এ)।

### 💭 কেন এই Design?
- Doctor real-time দেখতে পারেন কোন test pending, কোন test ready
- Manual click দিয়ে advance — automation এর আগের stage
- Future এ LIS module merge হলে এই status auto-update হবে

---

## Phase 19: Nurse Medicine Administration (Given/Skip)

### 🚪 Page
```
URL:  /PAMS/ActiveAdmission?admissionId=<ADM_ID>
```
**Inpatient Medications** card এ।

### 👀 কী দেখবেন
প্রতি medicine এর row:
| Column | Detail |
|---|---|
| Medicine | Inj. Ceftriaxone 1g |
| Dosage | 1+0+1 |
| Duration | 5 days |
| Last Activity | "Not given yet" / "Given 8AM" / "Skipped" |
| Actions | **Given** (green) / **Skip** (yellow) |

### 🖱️ Nurse কী করবেন?

**8 AM dose দেওয়ার পর:**
- "Given" button click

### ⚙️ কী Happen করবে?
- `MedicineAdministration` row create:
  - `DoseDateTime = now`
  - `ActualDose = "1+0+1"`
  - `AdministeredByUserId = nurse এর ID`
- "Last Activity" এ "Given 8:00 AM" দেখাবে

**বা যদি patient refuse করে:**
- "Skip" button → modal pop up
- Reason select: "Patient refused" / "Patient vomited" / "Drug unavailable" / "Held by doctor"
- Notes add
- **"Record Skip"**

### ⚙️ কী Happen করবে?
- Same `MedicineAdministration` row, কিন্তু `SkippedReason` set
- "Skipped — Patient refused" badge

### 💭 কেন এই Design?
- **5 Rights** of medication administration: Right Patient, Right Drug, Right Dose, Right Route, Right Time — সব audit trail এ থাকে
- Skipped doses তে reason mandatory — clinical accountability
- Doctor পরে দেখলে বুঝবে কেন medicine miss হল

---

## Phase 20: Specialist Consultation (Optional)

### 🚪 Page
```
URL:  /PAMS/Consultations?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন
- "New Consultation" form
- Timeline of past consults

### 🖱️ Primary Doctor কী করবেন?
যদি anesthesia clearance দরকার হয়:

| Field | Value |
|---|---|
| Consulting Doctor | Dr. Hasan (Anesthesia) |
| Urgency | Urgent |
| Reason | "Pre-op anesthesia clearance for appendectomy tomorrow" |

### 🖱️ Button: **"Send Request"**

### ⚙️ কী Happen করবে?
- `ConsultationRequest` row create
- Status = "Requested"
- Specialist এর inbox এ চলে যাবে

### 💭 কেন এই Design?
- Multi-doctor coordination essential
- Primary doctor request করে, specialist independently view + respond করে
- Timeline দেখে treatment progression বোঝা যায়

---

## Phase 21: Surgery Day (Day 2)

> Bappy এর surgery 10 AM এ হয়েছে। Post-op nurse আবার vitals নিতে শুরু করেছে, doctor round করছে, medicines continue হচ্ছে।

### Day 3 Morning
- Bappy stable
- Pain reduced
- Eating soft food
- Wound dressing clean
- **Doctor decide:** আজ discharge করানো যাবে

---

## Phase 22: Discharge Prescription ⭐ NEW Flow

### 🚪 Entry Point
```
URL:  /PAMS/CurrentInpatients
```

### 👀 কী দেখবেন
Live census এ Bappy এর row। Right side এ action buttons:
- Open Admission (folder icon)
- Clinical Chart (chart icon)
- Transfer (exchange icon)
- Refer (share icon)
- **Write Discharge Rx** ⭐ NEW (prescription icon, নীল)
- Print Discharge Summary (print icon)
- Discharge (user-minus icon, লাল)

### 🖱️ Doctor কী Click করবেন?
**"Write Discharge Rx"** নীল prescription icon।

### ⚙️ কী Happen করবে?
Redirect to: `/PCARE/Prescription/Add?patientId=<P_ID>&admissionId=<ADM_ID>&isDischarge=true`

---

### 🚪 Discharge Prescription Page

### 👀 কী দেখবেন

**⭐ Yellow banner** top এ:
> "Discharge Prescription (take-home) — Medicines and follow-up date entered here will appear on the printable Discharge Summary."

**⭐ Two new fields:**
- **Discharge Diagnosis** (text area)
- **Discharge Advice** (text area)

**Plus regular prescription form** (medicines, follow-up date)।

### 🖱️ Doctor কী Fill করবেন?

| Field | Value |
|---|---|
| Discharge Diagnosis | "Acute appendicitis, status post-laparoscopic appendectomy" |
| Discharge Advice | "Rest 7 days. Avoid heavy lifting 4 weeks. Wound check on day 5. Suture removal day 7." |

**Take-home medicines:**
| Medicine | Dosage | Duration | Comment |
|---|---|---|---|
| Tab. Augmentin 625mg | TDS | 5 days | After meal |
| Tab. Paracetamol 500mg | TDS | SOS | For pain |
| Cap. Omeprazole 20mg | OD | 5 days | Empty stomach |

**Next Follow-up:** 2026-05-20 (7 days later)

### 🖱️ Button: **"Save Prescription"**

### ⚙️ কী Happen করবে?
- নতুন `Prescription` row create (with all medicines)
- `PatientAdmission` update:
  - `DischargePrescriptionId = <newRxId>` ⭐
  - `DischargeDiagnosis = "Acute appendicitis..."`
  - `DischargeAdvice = "Rest 7 days..."`
- Toast: "Discharge prescription saved. You can now discharge the patient."
- Redirect to: `/PAMS/CurrentInpatients`

### 💭 কেন এই Design?

**Q: Prescription entity তেই কেন রাখা হল, আলাদা DischargePrescription না?**

**A:** Reuse principle। Prescription entity আগেই OPD + IPD prescriptions সাপোর্ট করে। নতুন entity = duplicate code। **DischargePrescriptionId FK** দিয়ে identify করা হয় কোনটা discharge prescription।

**Q: কেন `isDischarge=true` query param দিয়ে?**

**A:** Same form reuse করা যায়, কিন্তু banner + extra fields conditional show হয়। User experience এ clear separation, code এ DRY।

---

## Phase 23: Print Discharge Summary

### 🚪 Page
```
URL:  /PAMS/CurrentInpatients/DischargeSummary?admissionId=<ADM_ID>
```

### 🖱️ কে Print করবে?
CurrentInpatients এ Bappy এর row এ **print icon** click।

### 👀 কী দেখবেন

**Printable A4 page:**

1. **Header**
   - Document # 26Adm00045
   - Hospital name + date

2. **Patient Section**
   - Name, PID, Sex/Age, Mobile

3. **Admission Section**
   - Admission No, Status, Journey badge
   - Admitted/Discharged dates
   - Days of stay
   - Ward/Bed
   - Doctor
   - Total Charged

4. **Discharge Diagnosis** ⭐ NEW
   > "Acute appendicitis, status post-laparoscopic appendectomy"

5. **Discharge Advice** ⭐ NEW
   > "Rest 7 days. Avoid heavy lifting 4 weeks..."

6. **Take-Home Medicines Table** ⭐ NEW
   | Medicine | Dosage | Duration | Instructions |
   |---|---|---|---|
   | Tab. Augmentin 625mg | TDS | 5 days | After meal |
   | Tab. Paracetamol 500mg | TDS | SOS | For pain |
   | Cap. Omeprazole 20mg | OD | 5 days | Empty stomach |

7. **Follow-up Section** ⭐ NEW
   - Next Follow-up: 20 May 2026
   - Doctor's Notes

8. **Signature Blocks**
   - Attending Doctor
   - Nurse-in-Charge
   - Patient/Guardian

### 🖱️ Button: **"🖨 Print"** (top)

### ⚙️ কী Happen করবে?
Browser print dialog open হবে — direct A4 print বা PDF save।

### 💭 কেন এই Design?
- **Patient hand-off document** — discharge এর সবচেয়ে important paper
- Take-home meds clearly listed — patient ভুল করে wrong dose নিতে পারবে না
- Follow-up date prominent — appointment book করতে remind করে

---

## Phase 24: Final Discharge + Billing

### 🚪 Page
```
URL:  /PAMS/CurrentInpatients
```

### 🖱️ কে Click করবেন?
Bappy এর row এ **red user-minus button** ("Discharge")।

### 👀 Modal পপ-আপ হবে:
- Days admitted: 3
- Discharge reason (text area)

### 🖱️ Doctor/Admin কী Type করবেন?
> "Stable post-op recovery. Patient comfortable, eating well. Follow-up in 7 days."

### 🖱️ Button: **"Discharge & Bill"** (red)

### ⚙️ কী Happen করবে?

**Step 1: Bed Fee Auto-generate**
- `PamsInvoiceService.GenerateBedChargeAtDischargeAsync()` call
- Calculate: 3 days × ৳1,500 = ৳4,500
- `PatientChargeLine` (Bed) যোগ
- **Idempotent** — accidentally আবার click করলে duplicate হবে না

**Step 2: Bed Vacate**
- `BedAllocation.Status = Vacated`
- `BedAllocation.VacatedAt = now`
- Room unit এর `Status = Available`

**Step 3: Admission Status Update**
- `PatientAdmission.Status = Discharged`
- `DischargeDate = now`
- `DischargeReason = "Stable post-op recovery..."`

**Step 4: Redirect**
- Toast: "Patient discharged. Routing to invoice."
- Redirect to: `/ACARE/Invoice/Admission?admissionId=<ADM_ID>`

### 💭 কেন এই Design?
- **Atomic operation** — bed-fee generate + vacate + status update একসাথে
- **Auto-redirect to invoice** — cashier কখনো manually billing skip করতে পারবে না
- **Bed instantly available** — next patient ভর্তি হতে পারবে

---

## Phase 25: Final Invoice (ACARE area)

### 🚪 Page
```
URL:  /ACARE/Invoice/Admission?admissionId=<ADM_ID>
```

### 👀 কী দেখবেন

**All charge lines:**
| Item | Type | Qty | Unit Price | Total |
|---|---|---|---|---|
| CBC | Lab | 1 | ৳500 | ৳500 |
| CRP | Lab | 1 | ৳600 | ৳600 |
| Urea | Lab | 1 | ৳400 | ৳400 |
| Creatinine | Lab | 1 | ৳400 | ৳400 |
| USG Abdomen | Lab | 1 | ৳1,500 | ৳1,500 |
| Appendectomy | Procedure | 1 | ৳15,000 | ৳15,000 |
| OT Charges | Service | 1 | ৳5,000 | ৳5,000 |
| Anesthesia | Service | 1 | ৳5,000 | ৳5,000 |
| Surgeon Fee | Service | 1 | ৳12,000 | ৳12,000 |
| Ceftriaxone | Drug | 10 | ৳150 | ৳1,500 |
| Metronidazole | Drug | 15 | ৳50 | ৳750 |
| Pantoprazole | Drug | 6 | ৳80 | ৳480 |
| Bed (3 days × ৳1500) | Bed | 3 | ৳1,500 | ৳4,500 |
| **Subtotal** | | | | **৳47,630** |
| **Deposit** | | | | **৳20,000** |
| **Balance Due** | | | | **৳27,630** |

### 🖱️ Cashier কী করবেন?
Patient/family final ৳27,630 pay করবে — Cash / Card / Cheque।

### ⚙️ কী Happen করবে?
- Receipt generate
- Status = "FullyPaid"
- Bappy আনুষ্ঠানিকভাবে discharge!

---

# 🚫 Features যা MISS করা হয়েছে (এবং কেন)

আপনার describe করা journey এর মধ্যে কিছু feature এই system এ এখনো implemented না। এগুলো intentionally deferred — কেন তা explain করছি:

## 1. ❌ Lab Result Entry/Upload

### আপনার Journey এ ছিল:
> "Manual report upload/add করা যাবে। Doctor report দেখতে পারবেন"

### এখন কেন নাই?
- `LabResult` entity আছে (PCARE area) কিন্তু:
  - এখনো `AdmissionId` FK যোগ হয়নি (planned future)
  - Doctor side থেকে result publish workflow নাই
  - Result entry UI lab dept এর জন্য আলাদা page নাই
- **LIS module** parallel branch এ আছে — সেটা merge হলে এই gap filled হবে

### এখন যা আছে:
- `PatientInvestigation.Status` দিয়ে track হয় ("Ordered" → "SampleCollected" → "ResultReady")
- Doctor দেখতে পারেন কোন test এর result ready, কিন্তু actual value দেখতে পারেন না (এই page এ)

### Workaround:
Lab dept manually report print করে patient file এ রাখে। Doctor round এ physically দেখেন।

---

## 2. ❌ QR/Barcode Scan workflow

### আপনার Journey এ ছিল:
> "Lab/Investigation department এ গিয়ে Admission ID অথবা QR/Barcode scan করে patient এর pending investigations দেখা যাবে"

### এখন কেন নাই?
- Barcode infrastructure (printer + scanner) hospital এ first install করতে হবে
- **Wristband print code** এ barcode placeholder আছে কিন্তু scan endpoint নাই
- Software একদম ready, hardware integration দরকার

### এখন যা আছে:
- Wristband এ Admission No printed হয় (e.g. `26Adm00045`)
- Lab staff manually enter করে patient খুঁজে

---

## 3. ❌ Standalone Nurse Dashboard (centralized)

### আপনার Journey এ ছিল:
> "nurse dashboard এ automatically medicine schedule দেখা যাবে"

### এখন কেন নাই?
- Nurse এর কাজগুলো **per-patient ActiveAdmission page** এ আছে (decentralized)
- ওয়ার্ডে nurse একসাথে ১০-১২ patient handle করেন — তার জন্য aggregated view দরকার
- Build করা যাচ্ছে, কিন্তু priority আগে discharge prescription ছিল

### এখন যা আছে:
- প্রতি patient এর medicine schedule **ActiveAdmission এর Inpatient Medications card** এ
- "Given/Skip" buttons কাজ করে

### Workaround:
Nurse `/PAMS/CurrentInpatients` থেকে list দেখে, এক এক করে patient click করেন।

---

## 4. ❌ Medicine Schedule Auto-Generation (8 AM, 8 PM time slots)

### আপনার Journey এ ছিল:
> "কখন medicine administer করতে হবে"

### এখন কেন নাই?
- Dosage parsing complex ("1+0+1" থেকে "8 AM, 8 PM" derive করা)
- Different hospital different timing রাখে (some 6-2-10, some 8-2-8)
- Configuration আগে design করতে হবে

### এখন যা আছে:
- Dosage string ("1+0+1") দেখা যায়
- Nurse own discretion এ time এ administer করে "Given" mark করে
- Audit trail এ time স্বয়ংক্রিয়ভাবে record হয়

---

## 5. ❌ Department-wise Bed Availability Filter

### আপনার Journey এ ছিল:
> "doctor দেখতে পারবেন তার department এ seat/bed available আছে কিনা"

### এখন কেন নাই?
- AdmissionRequest form এ general bed count দেখায়
- Department-specific filter এখনো নাই
- Bed-Ward-Department hierarchy আছে, শুধু filter UI miss

### এখন যা আছে:
- AdmissionChecklist এ bed picker — সব available bed দেখায়
- Manually department filter করতে পারেন

---

## 6. ❌ Auto-Promotion from Waiting List

### আপনার Journey এ ছিল:
> Implied — bed free হলে next patient auto-admit

### এখন কেন নাই?
- Background scheduler service নাই (cron-job)
- WaitingList entity + UI আছে, কিন্তু "Promote" button manually click করতে হয়

### এখন যা আছে:
- `/PAMS/WaitingList` page — pending bed-requests
- Manual "Promote" button — bed free হলে staff click করে

---

# 📚 Master Data Pages (Admin)

এই pages গুলো admission flow এর **support data** maintain করে — daily journey এর অংশ না, কিন্তু আগে set করা থাকতে হবে।

## 1. `/PAMS/AdmissionType` — Admission Type Master
**কেন?** Elective / Emergency / Day-care / Transfer / Newborn — এই 5 type seed করা।

## 2. `/PAMS/BedDefinition` — Bed Master
**কেন?** General bed = ৳1500/day, ICU bed = ৳5000/day, Cabin = ৳3000/day — pricing এখানে set।

## 3. `/PAMS/NursingCarePlan` — Care Plan Templates
**কেন?** Common care plans (Post-op, ICU, Pediatric) template হিসাবে — nurse copy-paste করে।

## 4. `/PAMS/ReferralHospital` — External Hospital List
**কেন?** যদি refer করতে হয়, কোথায় refer করা যায় — pre-defined list।

## 5. `/PAMS/Drug` — Drug Master (stub)
**কেন?** Pharmacy stock এর সাথে integrate হলে এটা ব্যবহার হবে। এখন stub data।

## 6. `/PAMS/RiskPredictor` — Risk Templates
**কেন?** Fall/VTE/Pressure injury scoring questions configurable।

## 7. `/PAMS/Sterilization` — OT Kit Sterilization Log
**কেন?** Surgical kit prep audit trail — infection control।

## 8. `/PAMS/PamsCancellations` — Cancellation Reasons
**কেন?** Patient last-moment cancel করলে reason + refund track।

## 9. `/PAMS/WaitingList` — Bed-pending Queue
**কেন?** No bed available হলে patient queue এ অপেক্ষা।

## 10. `/PAMS/PamsDashboard` — KPI Dashboard
**কেন?** 6 KPI tiles — admissions today, pending requests, beds available, deposits collected।

## 11. `/PAMS/PamsReports` — 10 Reports
**কেন?** Daily census, LOS analysis, discharge summary list, bed occupancy ইত্যাদি।

## 12. `/PAMS/SeedPams` — Demo Data
**কেন?** Demo presentation এর জন্য one-click full data setup।

---

# 🎯 সংক্ষেপে — পুরো Bappy Journey এর Endpoint Map

```
1.  /PCARE/Consultation/DoctorConsultation         → Doctor dashboard
2.  /PCARE/Prescription/PatientChart               → Examine + "Refer for Admission" click ⭐
3.  /PAMS/PatientAdmissionRequest/Add              → Admission request submit
4.  /PAMS/PlannedAdmissions                        → Admin desk Accept
5.  /PAMS/PreAdmissionWorkup                       → Pre-op labs order
6.  /PAMS/FinancialClearance                       → Deposit collect
7.  /PAMS/PatientCostEstimation                    → Cost estimate print (optional)
8.  /PAMS/RiskPredictor                            → Risk scoring (optional)
9.  /PAMS/RegisterPatient                          → ID verify + wristband
10. /PAMS/AdmissionChecklist                       → Bed allocate
11. /PAMS/PatientOrientation                       → 11-topic orientation
12. /PAMS/ActiveAdmission                          → Hub (doctor + nurse main view)
13. /PAMS/AdmissionVitals                          → Nurse Q4h vitals
14. /PAMS/DoctorRound                              → Duty + Consultant rounds
15. /PCARE/Prescription/Add?admissionId=X          → Inpatient prescription
16. /PAMS/AdmissionLabOrder/Add                    → Lab order (Mode select ⭐)
17. /PAMS/ActiveAdmission → status advance         → SampleCollected → ResultReady ⭐
18. /PAMS/ActiveAdmission → Given/Skip             → Medicine administration
19. /PAMS/Consultations                            → Specialist consult (optional)
20. /PAMS/CurrentInpatients → "Write Discharge Rx" → Discharge prescription button ⭐
21. /PCARE/Prescription/Add?isDischarge=true       → Discharge Rx form ⭐
22. /PAMS/CurrentInpatients/DischargeSummary       → Print summary ⭐
23. /PAMS/CurrentInpatients → Discharge            → Bed fee + invoice
24. /ACARE/Invoice/Admission                       → Final billing
```

---

# ✅ Test করার আগে যা যা করবেন

1. **Database update done কিনা confirm** করুন (`dotnet ef database update`)
2. **App restart** করুন (entity changes এর পর)
3. **Seed Data refresh** — `/PAMS/SeedPams` → "Seed Everything" (full demo data)
4. **Login**: `admin / HMSapp@12345`
5. **Doctor select**: যেকোনো demo doctor (Dr. Karim, Surgery)
6. **Start journey**: `/PCARE/Consultation/DoctorConsultation?doctorId=<DR_ID>`

---

# 🐛 কোথাও আটকালে — Common Issues

| Issue | Solution |
|---|---|
| "Admission not found" | URL এ admissionId valid কিনা check |
| Bed picker খালি | `/PAMS/BedDefinition` এ bed seed আছে কিনা |
| Medicines খালি | Prescription Add page এ medicine select করেছেন তো? |
| Discharge button disabled | Bed allocation active থাকতে হবে |
| "Write Discharge Rx" নাই | New build deploy + browser refresh |

---

**শেষ কথা:** Bappy এর journey এই system এ ২৩টা step এ complete হবে। প্রতিটা step intentionally designed — কোনো click waste না, কিন্তু কোনো critical compliance step skip ও না।
