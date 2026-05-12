# RIS — Radiology & Imaging (DICOM)

**Module code:** `RIS`
**Area folder:** [HMS.Web/Areas/RIS/](../../HMS.Web/Areas/RIS/)
**Sidebar group:** *Radiology & Imaging* · icon `fa fa-image` · order `10`
**Status:** 🟡 ~15% — stub controllers; DICOM viewer integrated via FellowOakDicom

---

## 1. Overview

RIS is the radiology workflow — **order intake → scheduling → patient arrival → DICOM acquisition → reading → certification → EMR push**. It pairs a DICOM C-STORE listener (PACS) with an in-browser viewer (OHIF/Cornerstone-style) so radiologists can read studies without a separate desktop application. Images and certified reports flow into [PCARE](PCARE.md) patient timeline; orders come from [PCARE](PCARE.md) consultations and emergency orders from [EMERG](EMERG.md).

Primary users: **RadiologyTechnician** (scheduling + acquisition), **Doctor** (radiologist reads and certifies). Front-desk staff check in patients at the modality reception.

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/RIS/RadDashboard` | RAD Dashboard | KPIs — volume, TAT, pending reads, critical findings, modality utilization. |
| `/RIS/OrderSchedule` | Order & Schedule | Incoming imaging orders from PCARE; slot booking per modality calendar with STAT lane. |
| `/RIS/RadPatientArrival` | Patient Arrival | Reception worklist — mark arrived, pre-procedure checklist (NPO / allergy / contrast IV / pregnancy check / jewellery). |
| `/RIS/DicomViewer` | DICOM Viewer | In-browser viewer — window/level, MPR, measurements, annotations, side-by-side with prior. |
| `/RIS/Reporting` | Reporting | Radiologist reading worklist and report editor with templates, voice dictation, dot-phrases, embedded key images. |
| `/RIS/RadCertification` | Certification | Radiologist sign-off; SMS/Email; PDF + EMR push; addendum-only post-certification. |
| `/RIS/ServiceCenter` | Service Centre Manager | Modality master + status, tech/radiologist roster, contrast inventory, downtime log. |
| `/RIS/RadMasterData` | Master Data | Modality / Procedure / Body-part / Protocol / Prep Instruction / Report Template masters. |
| `/RIS/RadReports` | RAD Reports | TAT, productivity, utilization, critical-finding log, peer review, radiation dose tracking. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ris` | Module root |
| `ris.order` | Order & Schedule |
| `ris.dicom` | DICOM Viewer |
| `ris.report` | Reporting + Certification |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| RadiologyTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — scheduling, acquisition, arrival |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Radiologist — reading, certification |
| Nurse | ✅ | ⛔ | 🟡 | ⛔ | Pre-procedure prep |

Slug pattern: `ris`, `rad`.

---

## 5. Key Features

- **Order intake from [PCARE](PCARE.md)** — unscheduled queue, STAT first then by age.
- **Modality calendar** per machine with STAT lane and emergency walk-in reserved capacity.
- **DICOM MWL server** pushes patient to scanner — no manual entry at machine.
- **DICOM C-STORE listener** (PACS) receives images on completion.
- **In-browser viewer** — MPR, side-by-side prior comparison, hanging protocols, cine, mobile.
- **Report editor** with per-procedure templates, voice dictation, dot-phrases, embedded key images.
- **Critical findings** trigger same urgent-acknowledgement workflow as [LIS](LIS.md).
- **Pregnancy check** mandatory before X-ray/CT in females 12-50; creatinine check for contrast.
- **Radiation dose tracking** per study + cumulative per patient.
- **Peer review** — random study sample audited by another radiologist.

---

## 6. User Journeys (Full Workflow)

### Journey A — Standard CT Abdomen (with contrast)

**Actors:** Referring Doctor → RadiologyTechnician → Radiologist · **Trigger:** CT ordered in [PCARE](PCARE.md) · **Outcome:** Report delivered to EMR + patient SMS.

1. Doctor orders on [PCARE](PCARE.md) consultation → order lands in `/RIS/OrderSchedule` unscheduled queue.
2. Scheduler books slot on modality calendar; creatinine check passes; prep SMS fires (NPO 6h, drink 1L water, hold metformin).
3. Patient arrives → `/RIS/RadPatientArrival` → checked in; pre-procedure checklist clears.
4. Tech opens DICOM MWL on scanner → patient + protocol auto-loaded → acquisition runs.
5. Images flow through C-STORE → PACS → `/RIS/DicomViewer` lights up for radiologist.
6. Radiologist on `/RIS/Reporting` → report editor with template → findings + impression → saves.
7. `/RIS/RadCertification` → sign off → SMS + Email + PDF → EMR push to [PCARE](PCARE.md) RIS Reports tab.

### Journey B — STAT Imaging from ED

**Actors:** ED Doctor → Tech → Radiologist · **Trigger:** [EMERG](EMERG.md) CT head STAT order · **Outcome:** Report in <30 min.

1. ED orders on [EMERG](EMERG.md) `/EMERG/EdOrders` with STAT flag → auto-jumps to top of `/RIS/OrderSchedule`.
2. Next available slot reserved; emergency walk-in capacity consumed.
3. Arrival + acquisition expedited; no prep SMS.
4. Radiologist reads → if **Critical Finding** flagged, calls ED doctor + registers acknowledgement.
5. Report TAT tracked on `/RIS/RadReports` against <30 min STAT target.

### Journey C — Inpatient Portable X-Ray

**Actors:** Ward Nurse → Portable Tech · **Trigger:** Bedside CXR ordered for ICU patient · **Outcome:** Image read, no transport.

1. Order created on [PCARE](PCARE.md); order specifies **Portable** modality.
2. Portable tech takes mobile unit to ward; captures image; image pushed to PACS.
3. Radiologist reads on `/RIS/Reporting`; critical finding triggers bedside call.

### Journey D — Contrast Allergy / Contraindication

**Actors:** Scheduler · **Trigger:** Patient with prior contrast reaction or raised creatinine · **Outcome:** Non-contrast alternative or allergy protocol.

1. `/RIS/OrderSchedule` auto-warns on allergy + high creatinine at scheduling.
2. Scheduler consults radiologist → either non-contrast study or pre-medication protocol.
3. Pre-procedure checklist at arrival re-verifies allergy; IV access with epi-pen at bedside if proceeding.
4. Post-acquisition 30-min observation; any reaction escalates to [EMERG](EMERG.md).

### Journey E — Re-take Request

**Actors:** Radiologist → Tech · **Trigger:** Image quality inadequate · **Outcome:** Retake done, original kept in archive.

1. Radiologist on `/RIS/DicomViewer` → **Request Re-take** → reason (motion / incorrect protocol / inadequate coverage).
2. Order status flipped; tech gets alert; patient recalled if still onsite.
3. Re-acquisition runs; original series preserved for audit.

### Journey F — Bulk Reschedule (machine down)

**Actors:** Service Centre Manager · **Trigger:** MRI machine down for service · **Outcome:** Affected patients rescheduled or redirected.

1. Manager on `/RIS/ServiceCenter` → flips MRI status to Maintenance.
2. Affected slots flagged; bulk-reschedule tool offers next available slots.
3. SMS notifications go out to patients; STAT cases redirected to partner centre if available.
4. Downtime logged for SLA tracking.

### Journey G — Peer Review / QA

**Actors:** Radiology Head · **Trigger:** Quarterly peer review cycle · **Outcome:** Discrepancy rate measured; training needs identified.

1. `/RIS/ServiceCenter` random-sample picker selects 5% of past-quarter studies.
2. Reviewer reads independently → enters finding → system compares with original.
3. Discrepancies logged in `/RIS/RadReports` discrepancy log.
4. Educational feedback to original reporter; trend tracked per radiologist.

---

## 7. Related Modules

- [PCARE](PCARE.md) — orders from consultation; results back to patient timeline.
- [EMERG](EMERG.md) — STAT imaging orders.
- [LIS](LIS.md) — parallel diagnostic workflow with same critical-finding model.
- [OTM](OTM.md) — intra-op imaging (C-arm) integration.
- [ACARE](ACARE.md) — imaging billing lines.
- [PHAR](PHAR.md) — contrast media dispensing.

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/RIS_Feature_List.md](../../HMS.Web/docs/all/RIS_Feature_List.md)
- Task list: [HMS.Web/docs/all/RIS_Task_List.md](../../HMS.Web/docs/all/RIS_Task_List.md)
- Prototype: [HMS.Web/docs/all/RIS_Prototype.html](../../HMS.Web/docs/all/RIS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ris--radiology-information-system)
