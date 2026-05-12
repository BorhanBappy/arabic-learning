# EMERG — Emergency Department

**Module code:** `EMERG`
**Area folder:** [HMS.Web/Areas/EMERG/](../../HMS.Web/Areas/EMERG/)
**Sidebar group:** *Emergency* · icon `fa fa-ambulance` · order `5`
**Status:** 🟡 ~20% — stub controllers; prototype pages live

---

## 1. Overview

EMERG owns the **Emergency Department command surface** — arrival, triage (ESI 1-5), bay assignment, active bedside care, reassessment, disposition, and critical events (Code Blue, Trauma, MCI). The module is designed around the ED Charge Physician's "single pane of glass" and downstream handoffs to [PAMS](PAMS.md) for admission, [OTM](OTM.md) for emergency surgery, and the morgue/LAMA workflows.

Primary users: **EmergencyStaff**, **Nurse**, **Doctor**; supervised by ED Charge. Uses [PCARE](PCARE.md) for clinical documentation and [ACARE](ACARE.md) short-form for arrival registration.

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/EMERG/EmergencyDashboard` | ED Dashboard | Charge-physician command screen — 6 KPIs (arrivals, waiting, in-bay, critical ESI 1-2, awaiting admission, discharged). |
| `/EMERG/EmergencyCensus` | Census Board | Real-time bay-by-bay map across Resus / Acute / Fast Track / Observation zones. TV Display Mode. |
| `/EMERG/WaitingRoom` | Waiting Room | All waiting patients sorted by ESI acuity; red-flags re-triage overdue patients. |
| `/EMERG/PatientArrival` | Patient Arrival | Quick registration at ED entrance — arrival mode, chief complaint, police case / MLC flags, Activate Resus skip. |
| `/EMERG/EmergencyPatient` | Emergency Patient list | Active ED patient list combining triage + bay + orders state. |
| `/EMERG/TriageAssessment` | Triage Assessment | Vitals tiles (BP/HR/RR/SpO2/Temp/GCS/Glucose/Pain) and ESI algorithm scoring. |
| `/EMERG/TriageCategory` | Triage Category master | ESI 1-5 level master with color + SLA. |
| `/EMERG/BayAssignment` | Bay Assignment | Auto-suggest bay by ESI + zone; Notify Team page for resus cases. |
| `/EMERG/EdOrders` | ED Orders & Treatment | Labs / Imaging / Meds / Procedures / O2 / IV / Consults per patient; Sepsis / Chest pain / Stroke order sets. |
| `/EMERG/Reassessment` | Re-assessment Queue | Patients whose re-triage interval elapsed — one-click Re-triage / Vitals / Repeat Trop actions. |
| `/EMERG/EdDisposition` | ED Disposition | 8-option decision (Admit ICU / Admit Ward / Discharge / Observe / OR / Transfer / LAMA / Expired). |
| `/EMERG/EmergencyAdmit` | ED → IPD Admit | Handoff screen for ED patients in the PAMS admission pipeline; shows bed wait and ED hold time. |
| `/EMERG/CodeBlue` | Code Blue / Trauma | Hospital-wide rapid response activation — auto-pages Anaesthesia, ICU, Cardio, RT, Code Team, Pharmacy. |
| `/EMERG/Ambulance` | Ambulance Dispatch | 4-vehicle fleet dispatcher + inbound ambulance tracking with ETA and pre-arrival notes. |
| `/EMERG/MassCasualty` | MCI Mode | Disaster activation — 10-step checklist cascading across command centre, triage, discharge stable, recall staff. |
| `/EMERG/EmergencyReports` | Reports | 12 reports — Door-to-Doc, Door-to-Disposition, ESI Mix, LWBS, Code Blue Log, Sepsis Bundle, STEMI D2B, 72-hr Return. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `emerg` | Module root |
| `emerg.triage` | Triage Assessment + category master |
| `emerg.bay` | Bay Assignment |
| `emerg.code-blue` | Code Blue / Trauma activation |

No dedicated C# permission constants for EMERG — auth is via the `emerg` slug pattern.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | **Primary** — full ED workflow |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Clinical care + disposition |
| Nurse | ✅ | ✅ | 🟡 | ⛔ | Triage, vitals, reassessment |

Slug pattern: `emerg`, `pcare`, `acare`, `patient` (see [SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping)).

---

## 5. Key Features

- **ESI 5-level triage** with real-time algorithm scoring from vitals + chief complaint.
- **Bay map** across Resus / Acute Care / Fast Track / Observation zones — TV Display Mode for floor staff.
- **Order Sets** for Sepsis, Chest Pain, Stroke, Trauma, Asthma — one click orders bundled labs / imaging / meds.
- **Re-triage SLA** enforced per ESI level; overdue patients auto-highlight red.
- **Code Blue / Trauma** activation auto-pages the full response team and records a time-stamped Run Sheet.
- **Ambulance Dispatch + Inbound** tracker with reserved bay and pre-arrival clinical notes.
- **Mass Casualty** mode with cascading checklist across the hospital.
- **Door-to-Doc / Door-to-Disposition** KPIs with daily export.

---

## 6. User Journeys (Full Workflow)

### Journey A — Walk-In Triage → Treat → Discharge

**Actors:** Nurse → Doctor · **Trigger:** Patient walks into ED · **Outcome:** Treated and discharged home.

1. Triage Nurse opens `/EMERG/PatientArrival` → captures Name, NID/MRN (if known), arrival mode, chief complaint → **Register**.
2. Patient routed to `/EMERG/TriageAssessment` → nurse captures vitals tiles → ESI auto-scored; nurse confirms level.
3. `/EMERG/BayAssignment` auto-suggests bay by ESI + zone → nurse confirms → patient wheeled to bay.
4. Doctor opens `/EMERG/EmergencyPatient` → clicks the new row → lands on bedside working view with vitals trend + quick actions.
5. `/EMERG/EdOrders` → applies **Sepsis Order Set** (or free-orders labs + CXR) — orders flow to [LIS](LIS.md) / [RIS](RIS.md).
6. Results come back; doctor writes note; `/EMERG/EdDisposition` → selects **Discharge** → prescription + advice → [PHAR](PHAR.md) fills; row closes.

### Journey B — Critical Resuscitation (ESI 1)

**Actors:** Triage Nurse → Code Team · **Trigger:** Unresponsive patient arrives · **Outcome:** Stabilised and admitted to ICU.

1. Nurse at `/EMERG/PatientArrival` → hits **Activate Resus** → skips triage form, patient routes to Resus Bay 1.
2. `/EMERG/CodeBlue` → activation pages the full team (Anaesthesia / ICU / Cardio / RT / Pharmacy) — timer starts.
3. Code Team runs sheet on `/EMERG/CodeBlue/:id` — every compression, medication, shock, rhythm check is timestamped.
4. Patient stabilises → `/EMERG/EdDisposition` = **Admit ICU** → `/EMERG/EmergencyAdmit` handoff to [PAMS](PAMS.md) ICU pipeline.
5. Code Blue Log exported from `/EMERG/EmergencyReports` for M&M review.

### Journey C — Inbound Ambulance Pre-Alert

**Actors:** Control Room → Triage Nurse → Doctor · **Trigger:** Ambulance dispatches toward hospital · **Outcome:** Bay reserved and team standing by.

1. Dispatcher on `/EMERG/Ambulance` → sees inbound row — vehicle, scene, ETA, patient summary, pre-arrival notes.
2. Dispatcher clicks **Reserve Bay** → bay on `/EMERG/EmergencyCensus` flagged **Reserved — Inbound**.
3. Receiving doctor opens pre-arrival note → prepares equipment / O-neg blood / intubation kit.
4. On arrival, `/EMERG/PatientArrival` pre-fills from ambulance packet → triage skipped, patient goes straight to reserved bay.

### Journey D — Re-assessment Overdue

**Actors:** Triage Nurse · **Trigger:** Patient in waiting room exceeds re-triage SLA · **Outcome:** Re-assessed; acuity adjusted if worse.

1. `/EMERG/WaitingRoom` auto-highlights overdue rows in red.
2. Nurse opens `/EMERG/Reassessment` — queue shows last-assessed, trigger reason.
3. Clicks **Re-triage** → new vitals captured → ESI may escalate (e.g., 3 → 2) → bay assignment bumped to front of queue.
4. Audit trail preserved — original ESI + re-triage ESI + time delta.

### Journey E — Disposition Admit to IPD

**Actors:** Doctor → ED Coordinator → [PAMS](PAMS.md) Coordinator · **Trigger:** Patient needs inpatient care · **Outcome:** Patient moved to ward bed; ED bay freed.

1. Doctor on `/EMERG/EdDisposition` → selects **Admit Ward** → specialty → preliminary diagnosis → handoff notes.
2. `/EMERG/EmergencyAdmit` row created — shows ED hold time, bed wait, specialty requested.
3. [PAMS](PAMS.md) `/PAMS/EmergencyAdmissions` picks up the row, allocates bed via [WBM](WBM.md).
4. Porter transports; ED bay freed; `/EMERG/EmergencyCensus` updates.

### Journey F — LAMA / Absconded

**Actors:** ED Coordinator · **Trigger:** Patient leaves against advice · **Outcome:** LAMA documented, risks acknowledged.

1. `/EMERG/EdDisposition` → **LAMA** → required reason picker + risk-acknowledgement capture (signature or thumbprint).
2. Row closes; bay freed; LAMA count shows in `/EMERG/EmergencyReports`.
3. If suspected absconded without sign-off, coordinator flags **Abscond** → security + CCTV notified (cross-links [MC](MC.md)).

### Journey G — Mass Casualty Incident

**Actors:** ED Charge → Hospital Admin → All Departments · **Trigger:** Bus crash / fire / disaster · **Outcome:** Hospital on MCI footing; surge capacity online.

1. ED Charge opens `/EMERG/MassCasualty` → **Activate MCI** — 10-step checklist launches.
2. Checklist cascades: command centre opens, START triage tags issued, stable IPD patients discharged, elective OT cancelled, off-duty staff recalled via [HRM](HRM.md), inventory surged via [IMS](IMS.md).
3. Arrivals routed through tented triage — colored tags (Red/Yellow/Green/Black) drive bay allocation.
4. De-activation on `/EMERG/MassCasualty/Close` — evidence pack auto-generated for regulator report.

---

## 7. Related Modules

- [ACARE](ACARE.md) — short-form arrival registration.
- [PCARE](PCARE.md) — clinical documentation in the ED bay.
- [PAMS](PAMS.md) — admit-to-IPD handoff.
- [LIS](LIS.md) / [RIS](RIS.md) — orders placed from ED Orders.
- [PHAR](PHAR.md) — discharge prescription.
- [TRANS](TRANS.md) — emergency blood requests from Resus.
- [OTM](OTM.md) — emergency OR booking.
- [MC](MC.md) — CCTV cross-link for security incidents.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/EMERG_Menu_Structure.md](../../HMS.Web/docs/all/EMERG_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/EMERG_Task_List.md](../../HMS.Web/docs/all/EMERG_Task_List.md)
- Prototype: [HMS.Web/docs/all/EMERG_Prototype.html](../../HMS.Web/docs/all/EMERG_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#emerg--emergency-department)
