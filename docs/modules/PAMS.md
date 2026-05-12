# PAMS — Patient Admission Management

**Module code:** `PAMS`
**Area folder:** [HMS.Web/Areas/PAMS/](../../HMS.Web/Areas/PAMS/)
**Sidebar group:** *Patient Admission* · icon `fa fa-bed` · order `6`
**Status:** 🟡 ~25% — stub controllers, workflow prototype live

---

## 1. Overview

PAMS owns the **inpatient admission pipeline** — from the admission request (from OPD, [EMERG](EMERG.md), elective plan, or external referral) through pre-admission workup, financial clearance, bed allocation, day-of-admission registration, and active-admission handoff to clinical teams. It is the gate between outpatient life ([ACARE](ACARE.md)) and inpatient life ([WBM](WBM.md) + [PCARE](PCARE.md) inpatient).

Primary users: **WardNurse**, **Nurse**, **Receptionist**, Admissions Officers. Financial clearance draws on [ACC](ACC.md) and insurance workflows; bed allocation cross-reads [WBM](WBM.md) in real time.

---

## 2. Menu & Submenu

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/PAMS/PamsDashboard` | Dashboard | 6 KPIs — admissions today, pending, waiting list, beds available, deposits, cancellations. |
| `/PAMS/PatientAdmissionRequest` | Admission Requests | Inbox of requests from OPD / ED / planned / day-care / external. Triage + accept/reject. |
| `/PAMS/PlannedAdmissions` | Planned Admissions | Week-grid of elective admissions by department; flags capacity over-runs. |
| `/PAMS/EmergencyAdmissions` | Emergency Admissions | Expedited ED-to-IPD pipeline with ED hold time and Code Stretch activation. |
| `/PAMS/WaitingList` | Waiting List | Queue by bed type; auto-promote engine on bed-free events. |
| `/PAMS/PreAdmissionWorkup` | Pre-Admission Workup | Two parallel checklists — Pre-Op Investigations and Documentation & Clearance. |
| `/PAMS/FinancialClearance` | Financial Clearance | Estimate vs insurance coverage vs deposit; payment capture (Cash/Card/bKash/transfer). |
| `/PAMS/PatientCostEstimation` | Cost Estimation | Itemized estimate builder before financial clearance. |
| `/PAMS/RiskPredictor` | Risk Predictor | Clinical risk scoring (fall risk, VTE, pressure injury) captured pre-admission. |
| `/PAMS/RegisterPatient` | Register Patient | Day-of-admission desk — identity verify + wristband print (3 copies). |
| `/PAMS/AdmissionChecklist` | Admission Checklist | 8-stage stepper — Items Verified + Clinical Gates must clear before bed move. |
| `/PAMS/PatientOrientation` | Patient Orientation | 11-topic checklist (layout, meals, rounds, meds, rights); WhatsApp handout. |
| `/PAMS/ActiveAdmission` | Active Admission Detail | Admission snapshot, financial summary, cross-module handoff status. |
| `/PAMS/CurrentInpatients` | Current Inpatients | Live census by ward / doctor / LOS / diagnosis. |
| `/PAMS/PamsCancellations` | Cancellations | Reason codes + bed released + refund status; target ≤3%. |
| `/PAMS/AdmissionType` | Admission Type master | Elective / Emergency / Day-care / Transfer / Newborn. |
| `/PAMS/BedDefinition` | Bed Definition | Bed catalog / class / amenities (complements [WBM](WBM.md) map). |
| `/PAMS/NursingCarePlan` | Nursing Care Plan master | Standard care plan templates by diagnosis. |
| `/PAMS/Drug` | Drug master | Drug catalog slice used in admission medication orders. |
| `/PAMS/ReferralHospital` | Referral Hospital | External hospital directory for transfer-ins / transfer-outs. |
| `/PAMS/Sterilization` | Sterilization | Sterilization log relevant to admission prep. |
| `/PAMS/PamsReports` | Reports | 10 reports — Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `pams` | Module root |
| `pams.admission` | Admission request + planned/emergency |
| `pams.discharge` | Discharge workflow |
| `pams.bed-allocation` | Bed Allocation |

C# constant: `Permissions.Settings.PatientAdmissionConfiguration` → `Permissions.Conf.PatientAdmission`.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | **Primary** — full admission workflow |
| Nurse | ✅ | ✅ | 🟡 | ⛔ | Pre-admission + orientation |
| Receptionist | ✅ | ✅ | 🟡 | ⛔ | Registration desk + wristband print |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | Emergency admissions only |

Slug pattern: `pams`, `pcare`, `patient`.

---

## 5. Key Features

- **Multi-source pipeline** — OPD, ED, Planned, Day-care, Direct, Transfer-in all flow to the same inbox.
- **Bed auto-match engine** returning top-3 candidate beds with fit score (class, gender, isolation, companion).
- **Financial Clearance gate** — no bed move without cleared deposit or approved insurance pre-auth.
- **8-stage Admission Checklist** — parallel Items + Clinical Gates blocking bed move.
- **Wristband** — 3 copies (patient / chart / spare) printed on Register Patient.
- **Auto-promote waiting list** on bed-free events with clinical-priority sort.
- **11-topic orientation** pushed as multi-language handout to patient WhatsApp.
- **Cross-module handoff status** tile on Active Admission tracking downstream dependencies.

---

## 6. User Journeys (Full Workflow)

### Journey A — Elective Planned Admission (pre-booked surgery)

**Actors:** Counsellor → Admissions Officer → WardNurse · **Trigger:** Patient signed consent in [PKGC](PKGC.md) · **Outcome:** Admitted to ward, ready for surgery.

1. Counsellor creates admission request on `/PAMS/PatientAdmissionRequest` (Source = Elective) → links [PKGC](PKGC.md) package + surgery date.
2. Appears on `/PAMS/PlannedAdmissions` grid → Admissions Officer schedules pre-admission.
3. Patient visits 48h before → `/PAMS/PreAdmissionWorkup` → pre-op labs ordered via [LIS](LIS.md), anaesthesia review, clearance checklist.
4. `/PAMS/PatientCostEstimation` builds itemized estimate → `/PAMS/FinancialClearance` → insurance pre-auth or deposit captured.
5. Day-of: patient arrives → `/PAMS/RegisterPatient` identity verify + wristband print.
6. `/PAMS/AdmissionChecklist` 8-stage stepper clears → bed released on [WBM](WBM.md) → `/PAMS/PatientOrientation` handout.
7. `/PAMS/ActiveAdmission` opens; [PCARE](PCARE.md) inpatient chart begins; [OTM](OTM.md) picks up case booking.

### Journey B — Emergency Admission from ED

**Actors:** EmergencyStaff → WardNurse · **Trigger:** ED disposition = Admit · **Outcome:** Patient moved to IPD bed without standard workup.

1. ED doctor on [EMERG](EMERG.md) `/EMERG/EdDisposition` = Admit Ward → row lands on `/PAMS/EmergencyAdmissions`.
2. Coordinator sees ESI, diagnosis, bed type, ED hold time → bed allocation auto-suggests top 3 beds → confirms.
3. `/PAMS/FinancialClearance` expedited — deposit captured at bedside or deferred with under-taking note.
4. Porter transports; `/PAMS/ActiveAdmission` opens; [WBM](WBM.md) bed status flips to Occupied.
5. If ED hold time exceeds threshold, **Code Stretch** fires — freeing clean beds by accelerating discharges.

### Journey C — Bed Auto-Match + Waiting List Promotion

**Actors:** Admissions Officer · **Trigger:** No matching bed available now · **Outcome:** Patient waits; auto-promoted on bed-free.

1. `/PAMS/WaitingList` → patient added with required class + clinical priority + companion need.
2. When a bed is released on [WBM](WBM.md), auto-promote engine evaluates queue → picks highest-priority match → alerts coordinator.
3. Coordinator opens request → one-click **Allocate** → bed reserved 30 min awaiting patient arrival.
4. Wait time displayed red if exceeding clinical-safety threshold; escalation to ward supervisor.

### Journey D — Admission Cancelled (patient no-show or clinical)

**Actors:** Admissions Officer · **Trigger:** Patient doesn't arrive or clinically unstable · **Outcome:** Slot released, waiting-list auto-promotes.

1. `/PAMS/PamsCancellations` → **New** → picks request → reason code (No-show / Clinical / Financial / Personal).
2. Bed released on [WBM](WBM.md) immediately; waiting list auto-promotes next patient.
3. If any deposit paid, refund workflow routed to [ACC](ACC.md).
4. Cancellation rate KPI tracked — target ≤3%.

### Journey E — External Transfer-In

**Actors:** Admissions Officer + Doctor on Call · **Trigger:** Referral from another hospital · **Outcome:** Patient accepted, bed prepared, transport coordinated.

1. External referral received; admissions logs request on `/PAMS/PatientAdmissionRequest` (Source = Transfer-In, link to `/PAMS/ReferralHospital`).
2. Doctor on call reviews clinical packet; accepts → bed type determined.
3. Ambulance coordinated via [EMERG](EMERG.md) `/EMERG/Ambulance` if needed.
4. On arrival, `/PAMS/RegisterPatient` short-form (identity already captured) → bed move → `/PAMS/ActiveAdmission` opens.

### Journey F — Newborn Admission (from delivery)

**Actors:** Ward Staff · **Trigger:** Birth completed in labour room · **Outcome:** Newborn admitted with linked MRN.

1. Birth captured on [PCARE](PCARE.md) `/PCARE/BirthNotification` → newborn MRN auto-created.
2. `/PAMS/PatientAdmissionRequest` (Source = Newborn) auto-links mother + baby.
3. `/PAMS/RegisterPatient` → newborn wristband + mother-linked wristband match codes → bed in Nursery via [WBM](WBM.md).
4. Immunization schedule opens in [PCARE](PCARE.md); breastfeeding + bathing orientation delivered.

### Journey G — Discharge (exit from PAMS)

**Actors:** Doctor → Discharge Desk → [ACC](ACC.md) · **Trigger:** Doctor marks fit-for-discharge · **Outcome:** Patient exits, bed flipped Dirty → Cleaned.

1. Doctor on [PCARE](PCARE.md) clinical note marks **Fit for Discharge** → `/PAMS/ActiveAdmission` shows discharge pending.
2. Discharge desk builds final bill (consolidates pharmacy, lab, imaging, ward charges) → co-pay collection.
3. Discharge summary printed; patient orientation checks out; pharmacy take-home meds from [PHAR](PHAR.md).
4. Bed flipped to Dirty on [WBM](WBM.md); [HK](HK.md) schedules cleaning; bed cycles back to Available.

---

## 7. Related Modules

- [EMERG](EMERG.md) — emergency admission handoff.
- [ACARE](ACARE.md) — OPD patient upstream.
- [PCARE](PCARE.md) — clinical inpatient chart.
- [WBM](WBM.md) — bed map + status transitions.
- [PKGC](PKGC.md) — package-driven elective admissions.
- [OTM](OTM.md) — OR case booking.
- [ACC](ACC.md) — deposit + final bill + refunds.
- [HK](HK.md) — post-discharge bed cleaning.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/PAMS_Menu_Structure.md](../../HMS.Web/docs/all/PAMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/PAMS_Task_List.md](../../HMS.Web/docs/all/PAMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/PAMS_Prototype.html](../../HMS.Web/docs/all/PAMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pams--patient-admission-management-system)
