# PAMS — Patient Admission Management

**Module code:** `PAMS`
**Area folder:** [HMS.Web/Areas/PAMS/](../../HMS.Web/Areas/PAMS/)
**Sidebar group:** *Patient Admission* · icon `fa fa-bed` · order `6`
**Status:** 🟡 ~25% — stub controller, workflow prototype চালু আছে

---

## 1. সংক্ষিপ্ত পরিচিতি

PAMS-এর অধীনে থাকে **ইনপেশেন্ট ভর্তি পাইপলাইন** — ভর্তির অনুরোধ (OPD, [EMERG](EMERG.md), ইলেকটিভ প্ল্যান, বা বাইরের রেফারেল থেকে) থেকে শুরু করে প্রি-অ্যাডমিশন ওয়ার্কআপ, আর্থিক ছাড়পত্র, বেড বরাদ্দ, ভর্তির দিনের রেজিস্ট্রেশন, এবং ক্লিনিক্যাল টিমের কাছে অ্যাক্টিভ-অ্যাডমিশন হ্যান্ডঅফ পর্যন্ত। এটি আউটপেশেন্ট জীবন ([ACARE](ACARE.md)) ও ইনপেশেন্ট জীবনের ([WBM](WBM.md) + [PCARE](PCARE.md) inpatient) মধ্যকার প্রবেশদ্বার।

প্রধান ব্যবহারকারী: **WardNurse**, **Nurse**, **Receptionist**, Admissions Officers। আর্থিক ছাড়পত্র [ACC](ACC.md) ও ইনস্যুরেন্স ওয়ার্কফ্লো থেকে তথ্য টানে; বেড বরাদ্দ রিয়েল-টাইমে [WBM](WBM.md) থেকে পড়ে।

---

## 2. মেনু ও সাবমেনু

```
Patient Admission (PAMS)
├── Overview
│   └── Dashboard                       → /PAMS/PamsDashboard
├── Admission Pipeline
│   ├── Admission Requests              → /PAMS/PatientAdmissionRequest
│   ├── Planned Admissions              → /PAMS/PlannedAdmissions
│   ├── Emergency Admissions            → /PAMS/EmergencyAdmissions
│   └── Waiting List                    → /PAMS/WaitingList
├── Pre-Admission
│   ├── Pre-Admission Workup            → /PAMS/PreAdmissionWorkup
│   ├── Financial Clearance             → /PAMS/FinancialClearance
│   ├── Cost Estimation                 → /PAMS/PatientCostEstimation
│   └── Risk Predictor                  → /PAMS/RiskPredictor
├── Day of Admission
│   ├── Register Patient                → /PAMS/RegisterPatient
│   ├── Admission Checklist             → /PAMS/AdmissionChecklist
│   ├── Patient Orientation             → /PAMS/PatientOrientation
│   └── Active Admission                → /PAMS/ActiveAdmission
├── Inpatient Operations
│   ├── Current Inpatients              → /PAMS/CurrentInpatients
│   └── Cancellations                   → /PAMS/PamsCancellations
├── Master Data
│   ├── Admission Type                  → /PAMS/AdmissionType
│   ├── Bed Definition                  → /PAMS/BedDefinition
│   ├── Nursing Care Plan               → /PAMS/NursingCarePlan
│   ├── Drug Master                     → /PAMS/Drug
│   ├── Referral Hospital               → /PAMS/ReferralHospital
│   └── Sterilization                   → /PAMS/Sterilization
└── Insights
    └── Reports                         → /PAMS/PamsReports
```

### URL Reference

| Route | Page | কী কাজের জন্য |
|-------|------|---------------|
| `/PAMS/PamsDashboard` | Dashboard | ৬টি KPI — আজকের ভর্তি, পেন্ডিং, ওয়েটিং লিস্ট, খালি বেড, ডিপোজিট, ক্যানসেলেশন। |
| `/PAMS/PatientAdmissionRequest` | Admission Requests | OPD / ED / planned / day-care / external থেকে আসা অনুরোধের ইনবক্স। ট্রায়াজ + accept/reject। |
| `/PAMS/PlannedAdmissions` | Planned Admissions | বিভাগ অনুযায়ী ইলেকটিভ ভর্তির সাপ্তাহিক গ্রিড; ক্যাপাসিটি ওভার-রান ফ্ল্যাগ করে। |
| `/PAMS/EmergencyAdmissions` | Emergency Admissions | ED হোল্ড টাইম ও Code Stretch অ্যাক্টিভেশনসহ দ্রুতগতির ED-to-IPD পাইপলাইন। |
| `/PAMS/WaitingList` | Waiting List | বেড টাইপ অনুযায়ী কিউ; বেড খালি হওয়ার ইভেন্টে auto-promote engine। |
| `/PAMS/PreAdmissionWorkup` | Pre-Admission Workup | দুটি সমান্তরাল চেকলিস্ট — Pre-Op Investigations এবং Documentation & Clearance। |
| `/PAMS/FinancialClearance` | Financial Clearance | এস্টিমেট বনাম ইনস্যুরেন্স কভারেজ বনাম ডিপোজিট; পেমেন্ট ক্যাপচার (Cash/Card/bKash/transfer)। |
| `/PAMS/PatientCostEstimation` | Cost Estimation | আর্থিক ছাড়পত্রের আগে আইটেমওয়ারি এস্টিমেট বিল্ডার। |
| `/PAMS/RiskPredictor` | Risk Predictor | ভর্তির আগে ক্যাপচার করা ক্লিনিক্যাল রিস্ক স্কোরিং (fall risk, VTE, pressure injury)। |
| `/PAMS/RegisterPatient` | Register Patient | ভর্তির দিনের ডেস্ক — পরিচয় যাচাই + wristband প্রিন্ট (৩ কপি)। |
| `/PAMS/AdmissionChecklist` | Admission Checklist | ৮-ধাপের stepper — বেড মুভের আগে Items Verified + Clinical Gates অবশ্যই ক্লিয়ার হতে হবে। |
| `/PAMS/PatientOrientation` | Patient Orientation | ১১-টপিকের চেকলিস্ট (layout, meals, rounds, meds, rights); WhatsApp হ্যান্ডআউট। |
| `/PAMS/ActiveAdmission` | Active Admission Detail | ভর্তির স্ন্যাপশট, আর্থিক সারাংশ, cross-module হ্যান্ডঅফ স্ট্যাটাস। |
| `/PAMS/CurrentInpatients` | Current Inpatients | ওয়ার্ড / ডাক্তার / LOS / ডায়াগনোসিস অনুযায়ী লাইভ সেন্সাস। |
| `/PAMS/PamsCancellations` | Cancellations | কারণ কোড + বেড রিলিজ + রিফান্ড স্ট্যাটাস; লক্ষ্য ≤3%। |
| `/PAMS/AdmissionType` | Admission Type master | Elective / Emergency / Day-care / Transfer / Newborn। |
| `/PAMS/BedDefinition` | Bed Definition | বেড ক্যাটালগ / ক্লাস / সুবিধা ([WBM](WBM.md) map-এর পরিপূরক)। |
| `/PAMS/NursingCarePlan` | Nursing Care Plan master | ডায়াগনোসিস অনুযায়ী স্ট্যান্ডার্ড কেয়ার প্ল্যান টেমপ্লেট। |
| `/PAMS/Drug` | Drug master | ভর্তির মেডিকেশন অর্ডারে ব্যবহৃত ড্রাগ ক্যাটালগ স্লাইস। |
| `/PAMS/ReferralHospital` | Referral Hospital | transfer-in / transfer-out-এর জন্য বাইরের হাসপাতাল ডিরেক্টরি। |
| `/PAMS/Sterilization` | Sterilization | ভর্তির প্রস্তুতিসংক্রান্ত স্টেরিলাইজেশন লগ। |
| `/PAMS/PamsReports` | Reports | ১০টি রিপোর্ট — Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `pams` | Module root |
| `pams.admission` | Admission request + planned/emergency |
| `pams.discharge` | Discharge workflow |
| `pams.bed-allocation` | Bed Allocation |

C# constant: `Permissions.Settings.PatientAdmissionConfiguration` → `Permissions.Conf.PatientAdmission`।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — সম্পূর্ণ ভর্তি ওয়ার্কফ্লো |
| Nurse | ✅ | ✅ | 🟡 | ⛔ | Pre-admission + orientation |
| Receptionist | ✅ | ✅ | 🟡 | ⛔ | রেজিস্ট্রেশন ডেস্ক + wristband প্রিন্ট |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | শুধু Emergency admissions |

Slug প্যাটার্ন: `pams`, `pcare`, `patient`।

---

## 5. মূল ফিচার

- **Multi-source pipeline** — OPD, ED, Planned, Day-care, Direct, Transfer-in সবই একই ইনবক্সে প্রবাহিত হয়।
- **Bed auto-match engine** যা fit score (class, gender, isolation, companion) সহ top-3 প্রার্থী বেড ফেরত দেয়।
- **Financial Clearance gate** — ছাড়প্রাপ্ত ডিপোজিট বা অনুমোদিত ইনস্যুরেন্স pre-auth ছাড়া বেড মুভ নয়।
- **8-stage Admission Checklist** — সমান্তরাল Items + Clinical Gates বেড মুভ ব্লক করে।
- **Wristband** — Register Patient-এ ৩ কপি (patient / chart / spare) প্রিন্ট হয়।
- বেড খালি হওয়ার ইভেন্টে ক্লিনিক্যাল-প্রায়োরিটি সর্টসহ **auto-promote waiting list**।
- **11-topic orientation** রোগীর WhatsApp-এ বহুভাষিক হ্যান্ডআউট হিসেবে পুশ করা হয়।
- Active Admission-এ **cross-module handoff status** টাইল যা ডাউনস্ট্রিম নির্ভরতা ট্র্যাক করে।

---

## 6. ব্যবহারকারীর যাত্রা (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — Elective Planned Admission (আগে থেকে বুক করা সার্জারি)

**Actors:** Counsellor → Admissions Officer → WardNurse · **Trigger:** রোগী [PKGC](PKGC.md)-তে consent স্বাক্ষর করেছে · **Outcome:** ওয়ার্ডে ভর্তি, সার্জারির জন্য প্রস্তুত।

1. Counsellor `/PAMS/PatientAdmissionRequest`-এ ভর্তির অনুরোধ তৈরি করেন (Source = Elective) → [PKGC](PKGC.md) প্যাকেজ + সার্জারির তারিখ লিংক করেন।
2. `/PAMS/PlannedAdmissions` গ্রিডে দেখা যায় → Admissions Officer প্রি-অ্যাডমিশন শিডিউল করেন।
3. রোগী ৪৮ ঘণ্টা আগে আসেন → `/PAMS/PreAdmissionWorkup` → [LIS](LIS.md)-এর মাধ্যমে pre-op labs অর্ডার, anaesthesia review, clearance চেকলিস্ট।
4. `/PAMS/PatientCostEstimation` আইটেমওয়ারি এস্টিমেট বানায় → `/PAMS/FinancialClearance` → ইনস্যুরেন্স pre-auth বা ডিপোজিট ক্যাপচার হয়।
5. ভর্তির দিন: রোগী আসেন → `/PAMS/RegisterPatient` পরিচয় যাচাই + wristband প্রিন্ট।
6. `/PAMS/AdmissionChecklist` ৮-ধাপের stepper ক্লিয়ার হয় → [WBM](WBM.md)-এ বেড রিলিজ → `/PAMS/PatientOrientation` হ্যান্ডআউট।
7. `/PAMS/ActiveAdmission` খোলে; [PCARE](PCARE.md) inpatient chart শুরু হয়; [OTM](OTM.md) কেস বুকিং তুলে নেয়।

### Journey B — ED থেকে Emergency Admission

**Actors:** EmergencyStaff → WardNurse · **Trigger:** ED disposition = Admit · **Outcome:** স্ট্যান্ডার্ড ওয়ার্কআপ ছাড়াই রোগী IPD বেডে স্থানান্তর।

1. [EMERG](EMERG.md) `/EMERG/EdDisposition`-এ ED ডাক্তার = Admit Ward → রো `/PAMS/EmergencyAdmissions`-এ নামে।
2. Coordinator ESI, ডায়াগনোসিস, বেড টাইপ, ED হোল্ড টাইম দেখেন → bed allocation স্বয়ংক্রিয়ভাবে top 3 বেড সাজেস্ট করে → নিশ্চিত করেন।
3. `/PAMS/FinancialClearance` দ্রুতগতিতে — bedside-এ ডিপোজিট ক্যাপচার বা under-taking নোটসহ deferred।
4. Porter স্থানান্তর করেন; `/PAMS/ActiveAdmission` খোলে; [WBM](WBM.md) বেড স্ট্যাটাস Occupied-এ পাল্টায়।
5. ED হোল্ড টাইম থ্রেশহোল্ড ছাড়ালে **Code Stretch** চালু হয় — ডিসচার্জ দ্রুত করে পরিষ্কার বেড খালি করে।

### Journey C — Bed Auto-Match + Waiting List Promotion

**Actors:** Admissions Officer · **Trigger:** এখন কোনো ম্যাচিং বেড খালি নেই · **Outcome:** রোগী অপেক্ষা করেন; বেড খালি হলে auto-promote হয়।

1. `/PAMS/WaitingList` → প্রয়োজনীয় class + clinical priority + companion need সহ রোগী যোগ হন।
2. [WBM](WBM.md)-এ বেড রিলিজ হলে auto-promote engine কিউ মূল্যায়ন করে → সর্বোচ্চ-প্রায়োরিটি ম্যাচ বাছাই করে → coordinator-কে অ্যালার্ট করে।
3. Coordinator অনুরোধ খোলেন → এক-ক্লিকে **Allocate** → রোগীর আগমনের অপেক্ষায় বেড ৩০ মিনিট রিজার্ভ।
4. ক্লিনিক্যাল-সেফটি থ্রেশহোল্ড ছাড়ালে wait time লাল দেখায়; ward supervisor-এর কাছে এসকেলেশন।

### Journey D — Admission Cancelled (রোগীর অনুপস্থিতি বা ক্লিনিক্যাল কারণ)

**Actors:** Admissions Officer · **Trigger:** রোগী আসেন না বা ক্লিনিক্যালি অস্থিতিশীল · **Outcome:** স্লট রিলিজ, waiting-list auto-promote হয়।

1. `/PAMS/PamsCancellations` → **New** → অনুরোধ বাছাই → কারণ কোড (No-show / Clinical / Financial / Personal)।
2. [WBM](WBM.md)-এ বেড সঙ্গে সঙ্গে রিলিজ; waiting list পরের রোগীকে auto-promote করে।
3. কোনো ডিপোজিট পরিশোধিত থাকলে refund workflow [ACC](ACC.md)-তে রুট হয়।
4. Cancellation rate KPI ট্র্যাক করা হয় — লক্ষ্য ≤3%।

### Journey E — External Transfer-In

**Actors:** Admissions Officer + Doctor on Call · **Trigger:** অন্য হাসপাতাল থেকে রেফারেল · **Outcome:** রোগী গৃহীত, বেড প্রস্তুত, পরিবহন সমন্বিত।

1. External referral আসে; admissions `/PAMS/PatientAdmissionRequest`-এ অনুরোধ লগ করে (Source = Transfer-In, `/PAMS/ReferralHospital`-এ লিংক)।
2. Doctor on call ক্লিনিক্যাল প্যাকেট রিভিউ করেন; accept করেন → বেড টাইপ নির্ধারিত হয়।
3. প্রয়োজনে [EMERG](EMERG.md) `/EMERG/Ambulance`-এর মাধ্যমে অ্যাম্বুলেন্স সমন্বিত হয়।
4. আগমনে, `/PAMS/RegisterPatient` short-form (পরিচয় ইতিমধ্যে ক্যাপচার করা) → বেড মুভ → `/PAMS/ActiveAdmission` খোলে।

### Journey F — Newborn Admission (ডেলিভারি থেকে)

**Actors:** Ward Staff · **Trigger:** লেবার রুমে জন্ম সম্পন্ন · **Outcome:** লিংকড MRN সহ newborn ভর্তি।

1. [PCARE](PCARE.md) `/PCARE/BirthNotification`-এ জন্ম ক্যাপচার হয় → newborn MRN স্বয়ংক্রিয়ভাবে তৈরি হয়।
2. `/PAMS/PatientAdmissionRequest` (Source = Newborn) স্বয়ংক্রিয়ভাবে মা + শিশুকে লিংক করে।
3. `/PAMS/RegisterPatient` → newborn wristband + মায়ের-লিংকড wristband ম্যাচ কোড → [WBM](WBM.md)-এর মাধ্যমে Nursery-তে বেড।
4. [PCARE](PCARE.md)-তে immunization schedule খোলে; breastfeeding + bathing orientation দেওয়া হয়।

### Journey G — Discharge (PAMS থেকে প্রস্থান)

**Actors:** Doctor → Discharge Desk → [ACC](ACC.md) · **Trigger:** ডাক্তার fit-for-discharge মার্ক করেন · **Outcome:** রোগী প্রস্থান করেন, বেড Dirty → Cleaned-এ পাল্টায়।

1. [PCARE](PCARE.md) clinical note-এ ডাক্তার **Fit for Discharge** মার্ক করেন → `/PAMS/ActiveAdmission`-এ discharge pending দেখায়।
2. Discharge desk চূড়ান্ত বিল বানায় (pharmacy, lab, imaging, ward charges একত্রিত করে) → co-pay সংগ্রহ।
3. Discharge summary প্রিন্ট হয়; patient orientation চেক-আউট হয়; [PHAR](PHAR.md) থেকে pharmacy take-home meds।
4. [WBM](WBM.md)-এ বেড Dirty-তে পাল্টায়; [HK](HK.md) পরিষ্কার শিডিউল করে; বেড আবার Available-এ ফিরে আসে।

---

## 7. সম্পর্কিত মডিউল

- [EMERG](EMERG.md) — emergency admission handoff।
- [ACARE](ACARE.md) — upstream OPD রোগী।
- [PCARE](PCARE.md) — ক্লিনিক্যাল inpatient chart।
- [WBM](WBM.md) — bed map + status transitions।
- [PKGC](PKGC.md) — package-চালিত elective admissions।
- [OTM](OTM.md) — OR case booking।
- [ACC](ACC.md) — deposit + চূড়ান্ত বিল + refunds।
- [HK](HK.md) — discharge-পরবর্তী bed cleaning।

---

## 8. রেফারেন্স ডকুমেন্ট

- Menu structure: [HMS.Web/docs/all/PAMS_Menu_Structure.md](../../HMS.Web/docs/all/PAMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/PAMS_Task_List.md](../../HMS.Web/docs/all/PAMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/PAMS_Prototype.html](../../HMS.Web/docs/all/PAMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pams--patient-admission-management-system)
