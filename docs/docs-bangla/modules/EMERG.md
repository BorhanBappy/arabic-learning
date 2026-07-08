# EMERG — Emergency Department

**Module code:** `EMERG`
**Area folder:** [HMS.Web/Areas/EMERG/](../../HMS.Web/Areas/EMERG/)
**Sidebar group:** *Emergency* · icon `fa fa-ambulance` · order `5`
**Status:** 🟡 ~20% — stub controllers; prototype পেজ চালু আছে
**Data model rules:** 🔒 [EMERG-DATA-MODEL-RULES.md](EMERG-DATA-MODEL-RULES.md) — source-of-truth ও denormalization policy
**Cleanup audit:** 📋 [EMERG-CLEANUP-AUDIT.md](EMERG-CLEANUP-AUDIT.md) — unused/redundant ইনভেন্টরি (dead code বনাম refactor)

---

## 1. Overview

EMERG-এর অধীনে থাকে **Emergency Department command surface** — arrival, triage (ESI 1-5), bay assignment, active bedside care, reassessment, disposition, এবং critical events (Code Blue, Trauma, MCI)। মডিউলটি ডিজাইন করা হয়েছে ED Charge Physician-এর "single pane of glass" এবং admission-এর জন্য [PAMS](PAMS.md), emergency surgery-র জন্য [OTM](OTM.md) এবং morgue/LAMA workflow-এ downstream handoff-কে কেন্দ্র করে।

মূল ব্যবহারকারী: **EmergencyStaff**, **Nurse**, **Doctor**; ED Charge-এর তত্ত্বাবধানে। clinical documentation-এর জন্য [PCARE](PCARE.md) এবং arrival registration-এর জন্য [ACARE](ACARE.md) short-form ব্যবহার করে।

---

## 2. Menu & Submenu

```
Emergency (EMERG)
├── Live Operations
│   ├── ED Dashboard                    → /EMERG/EmergencyDashboard
│   ├── ED Census Board                 → /EMERG/EmergencyCensus
│   └── Waiting Room                    → /EMERG/WaitingRoom
├── Patient Flow
│   ├── Patient Arrival                 → /EMERG/PatientArrival
│   ├── Emergency Patient               → /EMERG/EmergencyPatient
│   ├── Triage Assessment               → /EMERG/TriageAssessment
│   ├── Triage Category                 → /EMERG/TriageCategory
│   └── Bay Assignment                  → /EMERG/BayAssignment
├── Clinical Care
│   ├── ED Orders & Treatment           → /EMERG/EdOrders
│   └── Re-assessment                   → /EMERG/Reassessment
├── Disposition
│   ├── ED Disposition                  → /EMERG/EdDisposition
│   └── Admit to IPD                    → /EMERG/EmergencyAdmit
├── Critical Events
│   ├── Code Blue / Trauma              → /EMERG/CodeBlue
│   ├── Ambulance Dispatch              → /EMERG/Ambulance
│   └── Mass Casualty (MCI)             → /EMERG/MassCasualty
└── Insights
    └── Reports                         → /EMERG/EmergencyReports
```

### URL Reference

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/EMERG/EmergencyDashboard` | ED Dashboard | Charge-physician command screen — ৬টি KPI (arrivals, waiting, in-bay, critical ESI 1-2, awaiting admission, discharged)। |
| `/EMERG/EmergencyCensus` | Census Board | Resus / Acute / Fast Track / Observation zone জুড়ে real-time bay-by-bay map। TV Display Mode। |
| `/EMERG/WaitingRoom` | Waiting Room | ESI acuity অনুযায়ী সাজানো সব waiting patient; re-triage overdue রোগীদের red-flag করে। |
| `/EMERG/PatientArrival` | Patient Arrival | ED প্রবেশমুখে দ্রুত registration — arrival mode, chief complaint, police case / MLC flag, Activate Resus skip। |
| `/EMERG/EmergencyPatient` | Emergency Patient list | triage + bay + orders state মিলিয়ে active ED patient list। |
| `/EMERG/TriageAssessment` | Triage Assessment | Vitals tile (BP/HR/RR/SpO2/Temp/GCS/Glucose/Pain) এবং ESI algorithm scoring। |
| `/EMERG/TriageCategory` | Triage Category master | color + SLA সহ ESI 1-5 level master। |
| `/EMERG/BayAssignment` | Bay Assignment | ESI + zone অনুযায়ী auto-suggest bay; resus case-এর জন্য Notify Team page। |
| `/EMERG/EdOrders` | ED Orders & Treatment | রোগীপ্রতি Labs / Imaging / Meds / Procedures / O2 / IV / Consults; Sepsis / Chest pain / Stroke order set। |
| `/EMERG/Reassessment` | Re-assessment Queue | যেসব রোগীর re-triage interval পার হয়েছে — one-click Re-triage / Vitals / Repeat Trop action। |
| `/EMERG/EdDisposition` | ED Disposition | ৮-option সিদ্ধান্ত (Admit ICU / Admit Ward / Discharge / Observe / OR / Transfer / LAMA / Expired)। |
| `/EMERG/EmergencyAdmit` | ED → IPD Admit | PAMS admission pipeline-এ থাকা ED রোগীদের handoff screen; bed wait এবং ED hold time দেখায়। |
| `/EMERG/CodeBlue` | Code Blue / Trauma | হাসপাতালজুড়ে rapid response activation — auto-page করে Anaesthesia, ICU, Cardio, RT, Code Team, Pharmacy-কে। |
| `/EMERG/Ambulance` | Ambulance Dispatch | ৪-vehicle fleet dispatcher + ETA ও pre-arrival note সহ inbound ambulance tracking। |
| `/EMERG/MassCasualty` | MCI Mode | Disaster activation — command centre, triage, discharge stable, recall staff জুড়ে cascade হওয়া ১০-step checklist। |
| `/EMERG/EmergencyReports` | Reports | ১২টি report — Door-to-Doc, Door-to-Disposition, ESI Mix, LWBS, Code Blue Log, Sepsis Bundle, STEMI D2B, 72-hr Return। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `emerg` | Module root |
| `emerg.triage` | Triage Assessment + category master |
| `emerg.bay` | Bay Assignment |
| `emerg.code-blue` | Code Blue / Trauma activation |

EMERG-এর জন্য কোনো ডেডিকেটেড C# permission constant নেই — auth হয় `emerg` slug pattern দিয়ে।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | **Primary** — সম্পূর্ণ ED workflow |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Clinical care + disposition |
| Nurse | ✅ | ✅ | 🟡 | ⛔ | Triage, vitals, reassessment |

Slug pattern: `emerg`, `pcare`, `acare`, `patient` (দেখুন [SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping))।

---

## 5. Key Features

- **ESI 5-level triage** — vitals + chief complaint থেকে real-time algorithm scoring।
- **Bay map** — Resus / Acute Care / Fast Track / Observation zone জুড়ে; floor staff-এর জন্য TV Display Mode।
- **Order Sets** — Sepsis, Chest Pain, Stroke, Trauma, Asthma-এর জন্য এক ক্লিকে bundled labs / imaging / meds order।
- **Re-triage SLA** — প্রতি ESI level-এ enforced; overdue রোগী স্বয়ংক্রিয়ভাবে red highlight হয়।
- **Code Blue / Trauma** activation পুরো response team-কে auto-page করে এবং time-stamped Run Sheet রেকর্ড করে।
- **Ambulance Dispatch + Inbound** tracker — reserved bay এবং pre-arrival clinical note সহ।
- **Mass Casualty** mode — হাসপাতালজুড়ে cascade হওয়া checklist সহ।
- **Door-to-Doc / Door-to-Disposition** KPI — daily export সহ।

---

## 6. User Journeys (Full Workflow)

### Journey A — Walk-In Triage → Treat → Discharge

**Actors:** Nurse → Doctor · **Trigger:** রোগী হেঁটে ED-তে আসে · **Outcome:** চিকিৎসা শেষে বাড়িতে discharge।

1. Triage Nurse `/EMERG/PatientArrival` খোলেন → Name, NID/MRN (জানা থাকলে), arrival mode, chief complaint নেন → **Register**।
2. রোগী `/EMERG/TriageAssessment`-এ routed হয় → nurse vitals tile নেন → ESI auto-scored হয়; nurse level confirm করেন।
3. `/EMERG/BayAssignment` ESI + zone অনুযায়ী bay auto-suggest করে → nurse confirm করেন → রোগীকে bay-তে নেওয়া হয়।
4. Doctor `/EMERG/EmergencyPatient` খোলেন → নতুন row-এ ক্লিক করেন → vitals trend + quick action সহ bedside working view-তে পৌঁছান।
5. `/EMERG/EdOrders` → **Sepsis Order Set** apply করেন (অথবা free-order labs + CXR) — order গুলো [LIS](LIS.md) / [RIS](RIS.md)-এ প্রবাহিত হয়।
6. Result ফিরে আসে; doctor note লেখেন; `/EMERG/EdDisposition` → **Discharge** বাছেন → prescription + advice → [PHAR](PHAR.md) fill করে; row বন্ধ হয়।

### Journey B — Critical Resuscitation (ESI 1)

**Actors:** Triage Nurse → Code Team · **Trigger:** unresponsive রোগী আসে · **Outcome:** stabilise করে ICU-তে admit।

1. `/EMERG/PatientArrival`-এ Nurse **Activate Resus**-এ চাপেন → triage form skip হয়, রোগী Resus Bay 1-এ route হয়।
2. `/EMERG/CodeBlue` → activation পুরো team-কে page করে (Anaesthesia / ICU / Cardio / RT / Pharmacy) — timer শুরু হয়।
3. Code Team `/EMERG/CodeBlue/:id`-এ run sheet চালায় — প্রতিটি compression, medication, shock, rhythm check timestamped হয়।
4. রোগী stabilise হয় → `/EMERG/EdDisposition` = **Admit ICU** → `/EMERG/EmergencyAdmit` handoff [PAMS](PAMS.md) ICU pipeline-এ।
5. M&M review-এর জন্য `/EMERG/EmergencyReports` থেকে Code Blue Log export করা হয়।

### Journey C — Inbound Ambulance Pre-Alert

**Actors:** Control Room → Triage Nurse → Doctor · **Trigger:** ambulance হাসপাতালের দিকে dispatch হয় · **Outcome:** bay reserved এবং team প্রস্তুত।

1. Dispatcher `/EMERG/Ambulance`-এ → inbound row দেখেন — vehicle, scene, ETA, patient summary, pre-arrival note।
2. Dispatcher **Reserve Bay**-এ ক্লিক করেন → `/EMERG/EmergencyCensus`-এ bay-টি **Reserved — Inbound** flag হয়।
3. Receiving doctor pre-arrival note খোলেন → equipment / O-neg blood / intubation kit প্রস্তুত করেন।
4. আসার পর `/EMERG/PatientArrival` ambulance packet থেকে pre-fill হয় → triage skip হয়, রোগী সরাসরি reserved bay-তে যায়।

### Journey D — Re-assessment Overdue

**Actors:** Triage Nurse · **Trigger:** waiting room-এ রোগীর re-triage SLA পার হয় · **Outcome:** re-assess হয়; খারাপ হলে acuity adjust।

1. `/EMERG/WaitingRoom` overdue row গুলো স্বয়ংক্রিয়ভাবে red highlight করে।
2. Nurse `/EMERG/Reassessment` খোলেন — queue-তে last-assessed, trigger reason দেখায়।
3. **Re-triage**-এ ক্লিক করেন → নতুন vitals নেওয়া হয় → ESI escalate হতে পারে (যেমন 3 → 2) → bay assignment queue-এর সামনে চলে আসে।
4. Audit trail সংরক্ষিত থাকে — original ESI + re-triage ESI + time delta।

### Journey E — Disposition Admit to IPD

**Actors:** Doctor → ED Coordinator → [PAMS](PAMS.md) Coordinator · **Trigger:** রোগীর inpatient care দরকার · **Outcome:** রোগী ward bed-এ; ED bay ফাঁকা।

1. Doctor `/EMERG/EdDisposition`-এ → **Admit Ward** বাছেন → specialty → preliminary diagnosis → handoff note।
2. `/EMERG/EmergencyAdmit` row তৈরি হয় — ED hold time, bed wait, requested specialty দেখায়।
3. [PAMS](PAMS.md) `/PAMS/EmergencyAdmissions` row-টি তুলে নেয়, [WBM](WBM.md)-এর মাধ্যমে bed allocate করে।
4. Porter রোগীকে নেয়; ED bay ফাঁকা হয়; `/EMERG/EmergencyCensus` update হয়।

### Journey F — LAMA / Absconded

**Actors:** ED Coordinator · **Trigger:** রোগী পরামর্শের বিরুদ্ধে চলে যায় · **Outcome:** LAMA documented, ঝুঁকি স্বীকৃত।

1. `/EMERG/EdDisposition` → **LAMA** → required reason picker + risk-acknowledgement capture (signature বা thumbprint)।
2. Row বন্ধ হয়; bay ফাঁকা হয়; `/EMERG/EmergencyReports`-এ LAMA count দেখায়।
3. sign-off ছাড়া absconded সন্দেহ হলে coordinator **Abscond** flag করে → security + CCTV notified হয় (cross-link [MC](MC.md))।

### Journey G — Mass Casualty Incident

**Actors:** ED Charge → Hospital Admin → All Departments · **Trigger:** bus crash / fire / disaster · **Outcome:** হাসপাতাল MCI footing-এ; surge capacity online।

1. ED Charge `/EMERG/MassCasualty` খোলেন → **Activate MCI** — ১০-step checklist চালু হয়।
2. Checklist cascade হয়: command centre খোলে, START triage tag issue হয়, stable IPD রোগী discharge হয়, elective OT cancel হয়, off-duty staff [HRM](HRM.md)-এর মাধ্যমে recall হয়, [IMS](IMS.md)-এর মাধ্যমে inventory surge হয়।
3. Arrival গুলো tented triage-এর মধ্য দিয়ে route হয় — colored tag (Red/Yellow/Green/Black) bay allocation চালায়।
4. `/EMERG/MassCasualty/Close`-এ de-activation — regulator report-এর জন্য evidence pack auto-generate হয়।

---

## 7. Related Modules

- [ACARE](ACARE.md) — short-form arrival registration।
- [PCARE](PCARE.md) — ED bay-তে clinical documentation।
- [PAMS](PAMS.md) — admit-to-IPD handoff।
- [LIS](LIS.md) / [RIS](RIS.md) — ED Orders থেকে placed order।
- [PHAR](PHAR.md) — discharge prescription।
- [TRANS](TRANS.md) — Resus থেকে emergency blood request।
- [OTM](OTM.md) — emergency OR booking।
- [MC](MC.md) — security incident-এর জন্য CCTV cross-link।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/EMERG_Menu_Structure.md](../../HMS.Web/docs/all/EMERG_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/EMERG_Task_List.md](../../HMS.Web/docs/all/EMERG_Task_List.md)
- Prototype: [HMS.Web/docs/all/EMERG_Prototype.html](../../HMS.Web/docs/all/EMERG_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#emerg--emergency-department)
