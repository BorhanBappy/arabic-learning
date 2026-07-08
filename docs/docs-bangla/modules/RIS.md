# RIS — Radiology & Imaging (DICOM)

**Module code:** `RIS`
**Area folder:** [HMS.Web/Areas/RIS/](../../HMS.Web/Areas/RIS/)
**Sidebar group:** *Radiology & Imaging* · icon `fa fa-image` · order `10`
**Status:** 🟡 ~15% — stub controllers; FellowOakDicom দিয়ে DICOM viewer integrated

---

## 1. Overview

RIS হলো radiology workflow — **order intake → scheduling → patient arrival → DICOM acquisition → reading → certification → EMR push**। এটি একটি DICOM C-STORE listener (PACS)-এর সঙ্গে একটি in-browser viewer (OHIF/Cornerstone-style) জোড়া দেয়, যাতে radiologist আলাদা desktop application ছাড়াই study পড়তে পারেন। Image এবং certified report [PCARE](PCARE.md) patient timeline-এ প্রবাহিত হয়; order আসে [PCARE](PCARE.md) consultation থেকে এবং emergency order আসে [EMERG](EMERG.md) থেকে।

মূল ব্যবহারকারী: **RadiologyTechnician** (scheduling + acquisition), **Doctor** (radiologist read করেন ও certify করেন)। Front-desk staff modality reception-এ রোগী check in করেন।

---

## 2. Menu & Submenu

```
Radiology & Imaging (RIS)
├── Overview
│   └── RAD Dashboard                   → /RIS/RadDashboard
├── Order & Schedule
│   ├── Order Schedule                  → /RIS/OrderSchedule
│   └── Patient Arrival                 → /RIS/RadPatientArrival
├── Acquisition & Viewer
│   └── DICOM Viewer                    → /RIS/DicomViewer
├── Reporting
│   ├── Reporting                       → /RIS/Reporting
│   └── Certification                   → /RIS/RadCertification
├── Operations
│   └── Service Centre                  → /RIS/ServiceCenter
├── Master Data
│   └── RAD Master Data                 → /RIS/RadMasterData
└── Insights
    └── RAD Reports                     → /RIS/RadReports
```

### URL Reference

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/RIS/RadDashboard` | RAD Dashboard | KPI — volume, TAT, pending read, critical finding, modality utilization। |
| `/RIS/OrderSchedule` | Order & Schedule | PCARE থেকে আসা incoming imaging order; STAT lane সহ modality calendar-এ slot booking। |
| `/RIS/RadPatientArrival` | Patient Arrival | Reception worklist — mark arrived, pre-procedure checklist (NPO / allergy / contrast IV / pregnancy check / jewellery)। |
| `/RIS/DicomViewer` | DICOM Viewer | In-browser viewer — window/level, MPR, measurement, annotation, prior-এর সঙ্গে side-by-side। |
| `/RIS/Reporting` | Reporting | Radiologist reading worklist এবং template, voice dictation, dot-phrase, embedded key image সহ report editor। |
| `/RIS/RadCertification` | Certification | Radiologist sign-off; SMS/Email; PDF + EMR push; certification-এর পরে addendum-only। |
| `/RIS/ServiceCenter` | Service Centre Manager | Modality master + status, tech/radiologist roster, contrast inventory, downtime log। |
| `/RIS/RadMasterData` | Master Data | Modality / Procedure / Body-part / Protocol / Prep Instruction / Report Template master। |
| `/RIS/RadReports` | RAD Reports | TAT, productivity, utilization, critical-finding log, peer review, radiation dose tracking। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ris` | Module root |
| `ris.order` | Order & Schedule |
| `ris.dicom` | DICOM Viewer |
| `ris.report` | Reporting + Certification |

কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| RadiologyTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — scheduling, acquisition, arrival |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Radiologist — reading, certification |
| Nurse | ✅ | ⛔ | 🟡 | ⛔ | Pre-procedure prep |

Slug pattern: `ris`, `rad`।

---

## 5. Key Features

- **[PCARE](PCARE.md) থেকে Order intake** — unscheduled queue, প্রথমে STAT এরপর age অনুযায়ী।
- **Modality calendar** — প্রতি machine-এ STAT lane এবং emergency walk-in reserved capacity সহ।
- **DICOM MWL server** রোগীকে scanner-এ push করে — machine-এ কোনো manual entry নেই।
- **DICOM C-STORE listener** (PACS) completion-এ image receive করে।
- **In-browser viewer** — MPR, side-by-side prior comparison, hanging protocol, cine, mobile।
- **Report editor** — per-procedure template, voice dictation, dot-phrase, embedded key image সহ।
- **Critical findings** [LIS](LIS.md)-এর মতোই একই urgent-acknowledgement workflow trigger করে।
- **Pregnancy check** — ১২-৫০ বয়সী মহিলাদের X-ray/CT-র আগে বাধ্যতামূলক; contrast-এর জন্য creatinine check।
- **Radiation dose tracking** — প্রতি study + রোগীপ্রতি cumulative।
- **Peer review** — random study sample অন্য একজন radiologist দ্বারা audited।

---

## 6. User Journeys (Full Workflow)

### Journey A — Standard CT Abdomen (with contrast)

**Actors:** Referring Doctor → RadiologyTechnician → Radiologist · **Trigger:** [PCARE](PCARE.md)-এ CT order · **Outcome:** report EMR-এ delivered + রোগীর SMS।

1. Doctor [PCARE](PCARE.md) consultation-এ order করেন → order `/RIS/OrderSchedule` unscheduled queue-তে পৌঁছায়।
2. Scheduler modality calendar-এ slot book করেন; creatinine check pass হয়; prep SMS fire করে (NPO 6h, 1L পানি পান, metformin বন্ধ)।
3. রোগী আসেন → `/RIS/RadPatientArrival` → check in হয়; pre-procedure checklist clear হয়।
4. Tech scanner-এ DICOM MWL খোলেন → রোগী + protocol auto-load হয় → acquisition চলে।
5. Image C-STORE → PACS → `/RIS/DicomViewer`-এর মধ্য দিয়ে প্রবাহিত হয়ে radiologist-এর জন্য জ্বলে ওঠে।
6. Radiologist `/RIS/Reporting`-এ → template সহ report editor → finding + impression → save করেন।
7. `/RIS/RadCertification` → sign off → SMS + Email + PDF → [PCARE](PCARE.md) RIS Reports tab-এ EMR push।

### Journey B — STAT Imaging from ED

**Actors:** ED Doctor → Tech → Radiologist · **Trigger:** [EMERG](EMERG.md) CT head STAT order · **Outcome:** <৩০ মিনিটে report।

1. ED [EMERG](EMERG.md) `/EMERG/EdOrders`-এ STAT flag দিয়ে order করে → auto-jump করে `/RIS/OrderSchedule`-এর শীর্ষে।
2. পরবর্তী available slot reserve হয়; emergency walk-in capacity consumed হয়।
3. Arrival + acquisition দ্রুত করা হয়; কোনো prep SMS নেই।
4. Radiologist read করেন → **Critical Finding** flag হলে ED doctor-কে call করেন + acknowledgement register করেন।
5. Report TAT `/RIS/RadReports`-এ <৩০ মিনিট STAT target-এর বিপরীতে tracked হয়।

### Journey C — Inpatient Portable X-Ray

**Actors:** Ward Nurse → Portable Tech · **Trigger:** ICU রোগীর জন্য bedside CXR order · **Outcome:** image read হয়, transport লাগে না।

1. [PCARE](PCARE.md)-এ order তৈরি হয়; order **Portable** modality specify করে।
2. Portable tech mobile unit ward-এ নিয়ে যায়; image capture করে; image PACS-এ push হয়।
3. Radiologist `/RIS/Reporting`-এ read করেন; critical finding bedside call trigger করে।

### Journey D — Contrast Allergy / Contraindication

**Actors:** Scheduler · **Trigger:** পূর্বে contrast reaction বা raised creatinine সহ রোগী · **Outcome:** non-contrast alternative বা allergy protocol।

1. `/RIS/OrderSchedule` scheduling-এর সময় allergy + high creatinine-এ auto-warn করে।
2. Scheduler radiologist-এর সঙ্গে পরামর্শ করেন → হয় non-contrast study অথবা pre-medication protocol।
3. Arrival-এ pre-procedure checklist allergy পুনরায় verify করে; proceed করলে bedside-এ epi-pen সহ IV access।
4. Post-acquisition ৩০-মিনিট observation; যেকোনো reaction [EMERG](EMERG.md)-এ escalate হয়।

### Journey E — Re-take Request

**Actors:** Radiologist → Tech · **Trigger:** image quality অপর্যাপ্ত · **Outcome:** retake হয়, original archive-এ রাখা হয়।

1. Radiologist `/RIS/DicomViewer`-এ → **Request Re-take** → reason (motion / incorrect protocol / inadequate coverage)।
2. Order status flip হয়; tech alert পায়; রোগী onsite থাকলে recall হয়।
3. Re-acquisition চলে; audit-এর জন্য original series সংরক্ষিত থাকে।

### Journey F — Bulk Reschedule (machine down)

**Actors:** Service Centre Manager · **Trigger:** MRI machine service-এর জন্য down · **Outcome:** ক্ষতিগ্রস্ত রোগীরা reschedule বা redirect।

1. Manager `/RIS/ServiceCenter`-এ → MRI status Maintenance-এ flip করেন।
2. ক্ষতিগ্রস্ত slot flag হয়; bulk-reschedule tool পরবর্তী available slot অফার করে।
3. রোগীদের কাছে SMS notification যায়; available থাকলে STAT case partner centre-এ redirect হয়।
4. SLA tracking-এর জন্য downtime log হয়।

### Journey G — Peer Review / QA

**Actors:** Radiology Head · **Trigger:** Quarterly peer review cycle · **Outcome:** discrepancy rate measured; training need চিহ্নিত।

1. `/RIS/ServiceCenter` random-sample picker গত quarter-এর study-র ৫% বাছাই করে।
2. Reviewer স্বাধীনভাবে read করেন → finding enter করেন → system original-এর সঙ্গে তুলনা করে।
3. Discrepancy `/RIS/RadReports` discrepancy log-এ log হয়।
4. Original reporter-কে educational feedback; radiologist-প্রতি trend tracked হয়।

---

## 7. Related Modules

- [PCARE](PCARE.md) — consultation থেকে order; result রোগীর timeline-এ ফেরত।
- [EMERG](EMERG.md) — STAT imaging order।
- [LIS](LIS.md) — একই critical-finding model সহ parallel diagnostic workflow।
- [OTM](OTM.md) — intra-op imaging (C-arm) integration।
- [ACARE](ACARE.md) — imaging billing line।
- [PHAR](PHAR.md) — contrast media dispensing।

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/RIS_Feature_List.md](../../HMS.Web/docs/all/RIS_Feature_List.md)
- Task list: [HMS.Web/docs/all/RIS_Task_List.md](../../HMS.Web/docs/all/RIS_Task_List.md)
- Prototype: [HMS.Web/docs/all/RIS_Prototype.html](../../HMS.Web/docs/all/RIS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ris--radiology-information-system)
