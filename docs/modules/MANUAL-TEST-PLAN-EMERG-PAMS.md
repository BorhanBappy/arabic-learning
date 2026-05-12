# Manual Test Plan — EMERG + PAMS (Emergency → Admission Full Flow)

**Branch:** feat/705-emergency-and-admission-l2
**Date:** 2026-05-12
**Scope:** EMERG (17 pages) + PAMS (25 pages) — every button, every action, every redirect

---

## 🔑 Login & Setup

| Step | Action | Expected |
|------|--------|----------|
| 0.1 | Open https://localhost:9001/ | Login page |
| 0.2 | Username: `admin` Password: `HMSapp@12345` | Dashboard loads |
| 0.3 | Browser cache: clear if upgrading | Fresh JS bundle |
| 0.4 | DB: `dotnet ef database update --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext` | "Done" |

---

## 🌱 SECTION A — Seed Master Data (run once on fresh DB)

### A1. EMERG Seed (`/EMERG/SeedEmergency`)
Run buttons in order:

| # | Button | Expected toast |
|---|--------|----------------|
| 1 | Seed Ambulance | "Ambulance seed complete — X inserted" |
| 2 | Seed Bay | "Bay seed complete — X inserted" |
| 3 | Seed Triage Category | "Triage Category seed complete" |
| 4 | Seed Patient Arrival | "Arrival seed complete" |
| 5 | Seed Triage Assessment | "Triage Assessment seed complete" |
| 6 | Seed Emergency Patient | "Roster seed complete" |
| 7 | Seed ED Orders | "Orders seed complete" |
| 8 | Seed Reassessment | "Reassessment seed complete" |
| 9 | Seed Disposition | "Disposition seed complete" |
| 10 | Seed Emergency Admit | "Emergency Admit seed complete" |
| 11 | Seed Code Blue | "Code Blue seed complete" |
| 12 | Seed Ambulance Dispatch | "Dispatch seed complete" |
| 13 | Seed Mass Casualty | "Mass Casualty seed complete" |

**Pass:** All 13 toasts appear, no exceptions.

### A2. PAMS Seed (`/PAMS/SeedPams`)
Run buttons 1-16 in order:

| # | Button | Expected |
|---|--------|----------|
| 1 | Admission Type | 4+ types inserted |
| 2 | Bed Definition | beds inserted |
| 3 | Referral Hospital | hospitals inserted |
| 4 | Risk Predictor | 5 predictors inserted |
| 5 | Admission Request | sample requests inserted |
| 6 | Patient Admission | patients admitted |
| 7 | Financial Clearance | clearances inserted |
| 8 | Admission Checklist | items seeded for stages |
| 9 | Waiting List | entries inserted |
| 10 | Cancellation | cancellations inserted |
| 11 | Nursing Care Plan | 1 plan + items inserted |
| 12 | Backfill AdmissionNo | numbers backfilled |
| 13 | Pre-Admission Workup | workups for 8 admissions |
| 14 | Patient Orientation | orientation rows inserted |
| 15 | Admission Vitals | 5 readings per admission |
| 16 | Sterilization | 3 requests + items inserted |

---

# 🚑 PART 1 — EMERG Module Tests (17 pages)

---

## TC-E01: Ambulance (`/EMERG/Ambulance`)

| # | Action | Expected |
|---|--------|----------|
| 1.1 | Open page | 4 KPI cards (Fleet/Available/On Call/Maintenance) + Live Map + Fleet Status table + Recent Calls |
| 1.2 | Click "Add Ambulance" button | Modal opens |
| 1.3 | Fill: Code=AMB-10, Type=BLS, Status=Available, Lat/Lng (click map) → Save | Toast "Saved", new row in fleet table |
| 1.4 | Click ⋮ menu on any ambulance row → Edit | Modal pre-filled |
| 1.5 | Change Driver name → Save | Toast "Updated", row updated |
| 1.6 | Click ⋮ → Delete | Confirm dialog → row removed |
| 1.7 | Click "New Dispatch" | Dispatch modal opens, next call# pre-filled |
| 1.8 | Fill: Caller name, location (map), complaint, select ambulance → Dispatch | Toast, call appears in Recent Calls, ambulance status="Dispatched" |
| 1.9 | On Dispatched ambulance ⋮ → Mark On-Scene | Status → OnScene, response time calculated |
| 1.10 | ⋮ → Mark Transporting | Status → Transporting, row turns red |
| 1.11 | ⋮ → Mark ED Arrived | Status → Returning, outcome=Delivered |
| 1.12 | ⋮ → Mark At Base | Status → Available |
| 1.13 | ⋮ → Notify ED | Toast "ED notified" |
| 1.14 | ⋮ → Track | Modal with map + ETA |
| 1.15 | On Recent Calls row: 👁 button | Track modal |
| 1.16 | ✏️ button | Edit dispatch modal |
| 1.17 | 🗑 button | Confirm → call deleted |
| 1.18 | Click "Refresh" on map | Map markers reload |
| 1.19 | Click "Fullscreen" | Map enlarges |

**Pass criteria:** All 19 actions succeed, ambulance state machine follows Dispatched → OnScene → Transporting → Returning → Available.

---

## TC-E02: Patient Arrival (`/EMERG/PatientArrival`)

| # | Action | Expected |
|---|--------|----------|
| 2.1 | Open page | 5 KPI cards + Today's Arrival Log |
| 2.2 | Click "Register Arrival" | Modal opens |
| 2.3 | Type 3 chars in Search → existing patient list | Autocomplete dropdown |
| 2.4 | Click existing patient | MR# + demographics auto-fill |
| 2.5 | OR fill new patient: First Name="Test", Mobile="01700000001" | "No match — new patient" badge |
| 2.6 | Select Arrival Mode=Walk-in, ESI=3, Bay=B-01 | Form valid |
| 2.7 | Click "Register Arrival" | Toast with ARR-yyyy-NNNN, stays on Patient Arrival page (ESI 3) |
| 2.8 | Banner shows "Open Triage →" link | Click → goes to TriageAssessment |
| 2.9 | Back. Register new arrival with **Resus checked** | Auto redirect → **Code Blue page** |
| 2.10 | Back. Register with **ESI=2** | Auto redirect → **Triage Assessment** page |
| 2.11 | Back. Register with **ESI=1** | Auto redirect → **Code Blue page** |
| 2.12 | Test filters: Date, Mode (Ambulance), ESI=2, Status=Awaiting Triage, Search | Filtered list |
| 2.13 | Row ⋮ → Edit | Modal pre-filled, save updates row |
| 2.14 | Row ⋮ → Mark Triaged | Status → "Triaged" |
| 2.15 | Row ⋮ → In Treatment | Status → "In Treatment" |
| 2.16 | Row ⋮ → Admit | Status → "Admitted" |
| 2.17 | Row ⋮ → Discharge | Status → "Discharged" |
| 2.18 | Row ⋮ → Delete | Confirm → soft delete |

**Pass criteria:** Hybrid redirect rules work (Resus/1→CodeBlue, 2→Triage, 3-5→stay).

---

## TC-E03: Triage Assessment (`/EMERG/TriageAssessment`)

### Basic CRUD
| # | Action | Expected |
|---|--------|----------|
| 3.1 | Open `/EMERG/TriageAssessment?arrivalId={guid}` | Form pre-filled with arrival info |
| 3.2 | Fill: Chief Complaint, Pain=6, Triaged By=staff name | Form valid |
| 3.7 | List page filters: ESI=2, Search="chest pain" | Filtered |
| 3.8 | Row ⋮ → Edit | Modal works |
| 3.9 | Row ⋮ → Update Status | New status saves |
| 3.10 | Row ⋮ → Delete | Soft delete |

### Vital-based ESI auto-detect (standard ESI v4)
> Nurse vitals enter করলে real-time ESI suggest হয়। Dropdown auto-select হয় কিন্তু nurse override করতে পারে।

| # | Vitals Input | Expected Auto-ESI | Badge Reason |
|---|--------------|-------------------|--------------|
| 3.A1 | BP=70/40, Pulse=72, SpO2=98, Temp=98.6, Pain=0 | **ESI-1** (red badge) | `SBP<80` |
| 3.A2 | BP=120/80, Pulse=140, SpO2=98, Temp=98.6 | **ESI-1** | `HR 140` |
| 3.A3 | BP=120/80, Pulse=72, SpO2=85, Temp=98.6 | **ESI-1** | `SpO2<90` |
| 3.A4 | RR=32 (others normal) | **ESI-1** | `RR 32` |
| 3.A5 | Temp=42 (others normal) | **ESI-1** | `Temp 42` |
| 3.B1 | BP=110/70, Pulse=115, SpO2=93, Temp=99 | **ESI-2** (orange) | `HR 115, SpO2 93` |
| 3.B2 | BP=190/100, others normal | **ESI-2** | `SBP 190` |
| 3.B3 | Vitals normal, Pain=8 | **ESI-2** | `Pain 8` |
| 3.C1 | BP=120/80, Pulse=72, SpO2=98, Temp=98.6, Pain=5 | **ESI-3** (blue) | `Pain 5` |
| 3.C2 | All normal, Pain=2 | **ESI-4** (green) | `Pain 2` |
| 3.C3 | All normal, Pain=0 | **ESI-5** (grey) | `No pain` |

### Override behavior
| # | Action | Expected |
|---|--------|----------|
| 3.O1 | Enter BP=70/40 → badge shows ESI-1 | Dropdown auto-selects ESI-1 |
| 3.O2 | Manually change dropdown to ESI-3 | `nurseOverrode=true`, suggestion no longer auto-updates dropdown |
| 3.O3 | Now change Pulse to 140 → badge updates | But dropdown stays on ESI-3 (override respected) |
| 3.O4 | Submit | Saved with nurse's choice (ESI-3), not auto-detected ESI-1 |

### Routing after Submit
| # | ESI submitted | Expected redirect |
|---|---------------|-------------------|
| 3.R1 | ESI=1 | → **Code Blue** page (`/EMERG/CodeBlue?arrivalId=X`) |
| 3.R2 | ESI=2 | → **Bay Assignment** page |
| 3.R3 | ESI=3/4/5 | Stay on Triage page, banner: "Open Waiting Room →" link |

---

## TC-E04: Bay Assignment (`/EMERG/BayAssignment`)

| # | Action | Expected |
|---|--------|----------|
| 4.1 | Open page | Bay grid + active assignments table |
| 4.2 | "Add Bay" → Code=B-99, Zone=General, Capacity=1 | Bay saved |
| 4.3 | Edit bay → Save | Updated |
| 4.4 | Delete bay (empty one) | Soft delete |
| 4.5 | "Assign Bay" → select arrival + free bay → Save | Assignment created, redirect to EmergencyPatient or Index |
| 4.6 | Edit assignment → change bay | Saved |
| 4.7 | Vacate bay button | Bay back to Available |
| 4.8 | Mark Ready / Out of Service / Restore | Status updates |
| 4.9 | Delete assignment | Soft delete |

---

## TC-E05: Reassessment (`/EMERG/Reassessment`)

| # | Action | Expected |
|---|--------|----------|
| 5.1 | Open `?arrivalId={guid}` | Reassessment list for that arrival |
| 5.2 | Fill: New ESI=1, trigger=Cardiac arrest, notes | Submit |
| 5.3 | If ESI=1 | Redirect → Code Blue |
| 5.4 | If ESI=2 | Redirect → Bay Assignment |
| 5.5 | If ESI=3+ | Stay on Index |

---

## TC-E06: Code Blue (`/EMERG/CodeBlue`)

| # | Action | Expected |
|---|--------|----------|
| 6.1 | Open `?arrivalId={guid}` | If no active code: banner + "ACTIVATE CODE BLUE" button |
| 6.2 | Click ACTIVATE | Modal with Code Type, Notes → Activate |
| 6.3 | Code created — Active section shows timeline | Code# CB-yyyy-NNNN visible |
| 6.4 | Add Event: CPR Started | New event row in timeline |
| 6.5 | Add Event: Adrenaline 1mg | Logged |
| 6.6 | Add Event: ROSC | Logged |
| 6.7 | Click "Close Code" → outcome=Stabilised | Redirect to EdDisposition |
| 6.8 | New Code, close with outcome=Expired | Stays on Index |
| 6.9 | KPIs update | Codes This Month/ROSC Rate/Active increment |
| 6.10 | Recent Code Blue Log shows row | Code# + Patient + Outcome |

---

## TC-E07: ED Orders (`/EMERG/EdOrders`)

| # | Action | Expected |
|---|--------|----------|
| 7.1 | Open `?arrivalId={guid}` | Order list |
| 7.2 | Filters: status=Pending, priority=STAT, patient name | Filtered |
| 7.3 | Add Order: Order Type=Medication, Detail=Paracetamol 1g, Priority=STAT | Order saved, row appears |
| 7.4 | Delete order | Soft delete |
| 7.5 | Click "Proceed to Disposition" | Redirect to EdDisposition |

---

## TC-E08: ED Disposition (`/EMERG/EdDisposition`)

| # | Action | Expected |
|---|--------|----------|
| 8.1 | Open `?arrivalId={guid}` | Form |
| 8.2 | Decision=Discharge, reason | Submit → redirect to /ACARE/Invoice |
| 8.3 | Decision=AdmitWard, specialty=Cardiology, doctorId | Submit → cross-write `emerg_admits` + redirect to /PAMS/EmergencyAdmissions |
| 8.4 | Decision=AdmitICU | Same as ward but ICU flagged |
| 8.5 | Decision=LAMA, reason="patient refused" | Submit → stays on Index, status updated |
| 8.6 | Decision=Death | Submit → stays on Index |

---

## TC-E09: Emergency Admit (`/EMERG/EmergencyAdmit`)

| # | Action | Expected |
|---|--------|----------|
| 9.1 | Open page | Pending admits list |
| 9.2 | Click "Open in PAMS" on a row | Redirect to /PAMS/EmergencyAdmissions?arrivalId=X |

---

## TC-E10: Waiting Room (`/EMERG/WaitingRoom`)

| # | Action | Expected |
|---|--------|----------|
| 10.1 | Open page | Waiting queue + recently called |
| 10.2 | Click "Call Next" → sent to Bay | First in queue called, redirect to BayAssignment |
| 10.3 | Click "Call" on specific patient | JSON ok, queue updates |

---

## TC-E11: Emergency Patient (`/EMERG/EmergencyPatient`)

| # | Action | Expected |
|---|--------|----------|
| 11.1 | Open page | Roster list |
| 11.2 | Add → fill form → Save | Row created |
| 11.3 | Edit → save | Updated |
| 11.4 | Details | Read-only view |

---

## TC-E12: Triage Category (`/EMERG/TriageCategory`)

| # | Action | Expected |
|---|--------|----------|
| 12.1 | Open page | List of ESI categories |
| 12.2 | Add → Code=ESI-X, Level=5 | Save → row created |
| 12.3 | Edit → save | Updated |
| 12.4 | Delete | Soft delete |
| 12.5 | Validation: duplicate Name | "Already exists" |

---

## TC-E13: Mass Casualty (`/EMERG/MassCasualty`)
| # | Action | Expected |
|---|--------|----------|
| 13.1 | Open page | Dashboard renders |

---

## TC-E14: Emergency Census (`/EMERG/EmergencyCensus`)
| # | Action | Expected |
|---|--------|----------|
| 14.1 | Open page | Today's census |
| 14.2 | Date picker → past date | Census for that day |

---

## TC-E15: Emergency Dashboard (`/EMERG/EmergencyDashboard`)
| # | Action | Expected |
|---|--------|----------|
| 15.1 | Open page | KPI cards: Today's arrivals, Active roster, Waiting, Bays, Codes |
| 15.2 | All counts match other pages | Cross-check |

---

## TC-E16: Emergency Reports (`/EMERG/EmergencyReports`)
| # | Action | Expected |
|---|--------|----------|
| 16.1 | Open page | Default range last 30 days |
| 16.2 | Change date range | Report regenerates |

---

## TC-E17: Seed Emergency (`/EMERG/SeedEmergency`)
Already covered in **Section A1**.

---

# 🏥 PART 2 — PAMS Module Tests (25 pages)

---

## TC-P01: Register Patient (`/PAMS/RegisterPatient`)

| # | Action | Expected |
|---|--------|----------|
| 1.1 | Open page | Search box + New Patient form |
| 1.2 | Type 2+ chars → search | Autocomplete dropdown |
| 1.3 | Click existing patient | Green card with name + MR# + Continue button |
| 1.4 | Click "**Continue to Admission Request**" | → /PAMS/PatientAdmissionRequest/Add?patientId={guid} |
| 1.5 | Back. Fill new patient form → Save & Issue Patient ID | Toast "Saved. New PID: ...", green card shows |
| 1.6 | Click "**Continue to Admission Request**" from green card | → Request form pre-filled |
| 1.7 | Clear button | Form reset, green card hidden |

**Pass criteria:** Continue button navigates with patientId query param ✓

---

## TC-P02: Patient Admission Request (`/PAMS/PatientAdmissionRequest`)

| # | Action | Expected |
|---|--------|----------|
| 2.1 | Open `/Add?patientId=X` | Form with patient pre-filled (green card shows) |
| 2.2 | Without patient | Form blank — must search/create |
| 2.3 | Fill: Doctor, Department, Type, BedType, Priority, Source=Elective, Diagnosis, Advance | Save |
| 2.4 | Save without PatientId | Error "Please select a patient" |
| 2.5 | Save without valid Source | Error "Please select a valid admission source" |
| 2.6 | Save with all valid | Toast + **redirect to /PAMS/PlannedAdmissions** |
| 2.7 | Index page → row shows | Yes |
| 2.8 | Details / Edit | Works |
| 2.9 | From Index, click Accept on a row | Creates admission → **redirect to /PAMS/AdmissionChecklist?admissionId=X** |
| 2.10 | Reject (prompt) | Status=Rejected |

**Pass criteria:** Save→Planned, Accept→Checklist (matches doc) ✓

---

## TC-P03: Planned Admissions (`/PAMS/PlannedAdmissions`)

| # | Action | Expected |
|---|--------|----------|
| 3.1 | Open page | 4 KPI cards (Today/Tomorrow/Week/Pending) + table |
| 3.2 | Filter by Status=Pending | Pending only |
| 3.3 | Search "patient name" | Filtered |
| 3.4 | Click "Schedule Admission" | → /PAMS/PatientAdmissionRequest |
| 3.5 | Row Action: Accept (✓) | Confirm → admission created → **redirect to /PAMS/AdmissionChecklist?admissionId=X** |
| 3.6 | Row Action: Reject (✗) — prompt for reason | Rejected status |
| 3.7 | Reset filter | All visible |

---

## TC-P04: Emergency Admissions (`/PAMS/EmergencyAdmissions`)

| # | Action | Expected |
|---|--------|----------|
| 4.1 | Open page | 4 KPIs from real DB (Today's ED Admits/From ED %/Direct/ICU) |
| 4.2 | Pending row with Status=Pending | Yellow row, "Accept" button visible |
| 4.3 | Click Accept | Confirm dialog "Accept this emergency admission and create the PAMS admission record?" |
| 4.4 | Confirm | Button shows spinner "Accepting…" → **redirect to /PAMS/AdmissionChecklist?admissionId=X** |
| 4.5 | Admitted row | "Checklist" button (blue outline) instead of Accept |
| 4.6 | Click "Checklist" | → /PAMS/AdmissionChecklist?admissionId=X |

---

## TC-P05: Admission Checklist (`/PAMS/AdmissionChecklist`)

| # | Action | Expected |
|---|--------|----------|
| 5.1 | Open `?admissionId=X` | Patient header + Progress bar + Accordion stages |
| 5.2 | Open without admissionId | Empty-state card with hints |
| 5.3 | Stage 1 (Pre-Admission) shows items | Auto-seeded |
| 5.4 | Click "Mark Cleared" on item | Item ticked, ClearedAt timestamp |
| 5.5 | Clear all stage-1 items | Progress 100% → **redirect to /PAMS/PatientOrientation?admissionId=X** |
| 5.6 | Stages 2-5 | Each accordion expands/collapses |

---

## TC-P06: Pre-Admission Workup (`/PAMS/PreAdmissionWorkup`)

| # | Action | Expected |
|---|--------|----------|
| 6.1 | Open page (no admissionId) | KPIs + all workups list |
| 6.2 | Open `?admissionId=X` | Order form + admission's workups |
| 6.3 | Order Workup: Type=Lab, Notes="CBC STAT" → submit | Toast, row added with Status=Pending |
| 6.4 | Row action: Mark Completed (prompt for result) | Status=Completed |
| 6.5 | Row action: Clear (✓) | Status=Cleared, IsCleared=true |
| 6.6 | Row action: Delete (🗑) | Confirm → soft delete |
| 6.7 | Try all 4 types (Lab/Imaging/Cardiology/Anesthesia) | All order rows distinct |

---

## TC-P07: Financial Clearance (`/PAMS/FinancialClearance`)

| # | Action | Expected |
|---|--------|----------|
| 7.1 | Open page (no admissionId) | 4 KPIs (Pending Today/Cleared Today/Total Deposit/Failed) + Recent table |
| 7.2 | Click 👁 on a row | Detail mode loads (Capture form visible) |
| 7.3 | Capture: Amount=50000, Mode=Cash → submit | **Redirect to /PAMS/RegisterPatient?admissionId=X** |
| 7.4 | Patient list shows row in table | Yes |

---

## TC-P08: Waiting List (`/PAMS/WaitingList`)

| # | Action | Expected |
|---|--------|----------|
| 8.1 | Open page | 4 KPIs (Total/Critical/Avg Wait/Escalated) + queue table |
| 8.2 | Row sorted by priority (P1 top) then JoinedAt | P1 rows highlighted red |
| 8.3 | Row action: Cancel | Confirm → entry removed |
| 8.4 | Allocate (from elsewhere) → bed assigned + promoted | Removed from list, redirect to AdmissionChecklist |

---

## TC-P09: Patient Orientation (`/PAMS/PatientOrientation`)

| # | Action | Expected |
|---|--------|----------|
| 9.1 | Open `?admissionId=X` | Patient header + 7 area checkboxes + Notes + Acknowledge |
| 9.2 | Tick 3-4 areas, Notes="initial round", Acknowledge checked | Click "Save Progress" → stays on page, toast |
| 9.3 | Reopen page | Previous ticks preserved |
| 9.4 | Tick all 7 → "Mark Complete & Continue" | **Redirect to /PAMS/ActiveAdmission?admissionId=X** |
| 9.5 | Open page without admissionId | Just list of all orientations |

---

## TC-P10: Admission Vitals (`/PAMS/AdmissionVitals`)

| # | Action | Expected |
|---|--------|----------|
| 10.1 | Open `?admissionId=X` | Record form + history table |
| 10.2 | Enter: BP 120/80, Pulse 88, Temp 98.6, SpO2 97 → Record | Toast, row prepended |
| 10.3 | Enter abnormal: BP 160/100 | Cell shows red bold (alert color) |
| 10.4 | Enter SpO2 88 | Red bold |
| 10.5 | Enter Temp 102 | Red bold |
| 10.6 | Row Delete | Soft delete |
| 10.7 | Open without admissionId | "Recent across all admissions" + info banner |

---

## TC-P11: Active Admission (`/PAMS/ActiveAdmission`)

| # | Action | Expected |
|---|--------|----------|
| 11.1 | Open page | Active inpatients list |
| 11.2 | Open `?admissionId=X` | Detail view: allocation + clearance + labs (dummy) + samples + consultations + vitals |

---

## TC-P12: Current Inpatients (`/PAMS/CurrentInpatients`)

| # | Action | Expected |
|---|--------|----------|
| 12.1 | Open page | 4 KPIs (Total/ICU/Ward/Today) — real counts (not 245/38/189/18) |
| 12.2 | Active patient list | Yes |
| 12.3 | Transfer → select new bed → submit | Confirm transfer toast, row updates bed |
| 12.4 | Discharge → reason → submit | **Redirect to /ACARE/Invoice?patientId=X** |

---

## TC-P13: PAMS Dashboard (`/PAMS/PamsDashboard`)

| # | Action | Expected |
|---|--------|----------|
| 13.1 | Open page | Top banner (today's date, real counts) |
| 13.2 | 6 KPI tiles | All from DB (not hardcoded) |
| 13.3 | Today's Admission Pipeline | Today's real admissions |
| 13.4 | Bed Occupancy by Ward | Group by RoomUnitType.Name |
| 13.5 | Action Required (dynamic) | Shows alerts when ICU>90%, pending>0, etc. |
| 13.6 | Quick Links | All work (Register/Planned/Emergency/Inpatients/Waiting/Financial/Checklist) |

---

## TC-P14: Consultations (`/PAMS/Consultations`)

| # | Action | Expected |
|---|--------|----------|
| 14.1 | Open `?admissionId=X` | List for that admission |
| 14.2 | "New Request" → fill form → submit | New consultation row |
| 14.3 | "Complete" on a row → findings + recommendation | Status=Completed |

---

## TC-P15: Nursing Care Plan (`/PAMS/NursingCarePlan`)

| # | Action | Expected |
|---|--------|----------|
| 15.1 | Open page | Care plan list |
| 15.2 | Add → fill → save | New plan |
| 15.3 | Details | Plan + Problems + Outcomes + Interventions + Instructions |
| 15.4 | Edit | Save updates |

---

## TC-P16: Patient Cost Estimation (`/PAMS/PatientCostEstimation`)

| # | Action | Expected |
|---|--------|----------|
| 16.1 | Open page | Estimation list |
| 16.2 | Add → fill → save | New estimate |
| 16.3 | Details | Estimate + charges (bed/procedure/drug/pharmacy/service) |

---

## TC-P17: PAMS Cancellations (`/PAMS/PamsCancellations`)

| # | Action | Expected |
|---|--------|----------|
| 17.1 | Open page | List |
| 17.2 | Filter by reason | Filtered |
| 17.3 | New → fill → save | New cancellation |

---

## TC-P18: PAMS Reports (`/PAMS/PamsReports`)

| # | Action | Expected |
|---|--------|----------|
| 18.1 | Open page | Default last 30 days |
| 18.2 | Change from/to | Regenerates |

---

## TC-P19: Sterilization (`/PAMS/Sterilization`)

| # | Action | Expected |
|---|--------|----------|
| 19.1 | Open page | Sterilization list (3 seeded rows) |
| 19.2 | Add → fill → save | New row |
| 19.3 | Details | Sterilization + methods list |
| 19.4 | Edit | Save updates |

---

## TC-P20: Admission Type (`/PAMS/AdmissionType`)

| # | Action | Expected |
|---|--------|----------|
| 20.1 | Open page | List |
| 20.2 | Add → fill → save | New type |
| 20.3 | Edit / Details | Works |

---

## TC-P21: Bed Definition (`/PAMS/BedDefinition`)

| # | Action | Expected |
|---|--------|----------|
| 21.1 | Open page | List |
| 21.2 | Add → fill → save | New bed |
| 21.3 | Edit / Details | Works |

---

## TC-P22: Referral Hospital (`/PAMS/ReferralHospital`)

| # | Action | Expected |
|---|--------|----------|
| 22.1 | Open page | List |
| 22.2 | Add → fill → save | New hospital |
| 22.3 | Edit / Details | Works |

---

## TC-P23: Risk Predictor (`/PAMS/RiskPredictor`)

| # | Action | Expected |
|---|--------|----------|
| 23.1 | Open page | 5 seeded predictors |
| 23.2 | Add → fill → save | New predictor |
| 23.3 | Edit / Details | Works |

---

## TC-P24: Drug (`/PAMS/Drug`)

| # | Action | Expected |
|---|--------|----------|
| 24.1 | Open page | Drug list |
| 24.2 | Add → fill → save | New drug |
| 24.3 | Details / Edit | Works |
| 24.4 | Pharmacy Orders / Administration List | Filtered views |

---

## TC-P25: Seed Pams (`/PAMS/SeedPams`)
Already covered in **Section A2**.

---

# 🔄 PART 3 — End-to-End Workflow Tests

## E2E-1: Walk-in ER patient → Discharge (No admission)

```
1. /EMERG/PatientArrival → Register: Walk-in, ESI=4 → stays on page
2. /EMERG/TriageAssessment?arrivalId=X → ESI=4 saved → stays
3. /EMERG/WaitingRoom → Call Next → redirect to BayAssignment
4. /EMERG/BayAssignment → Assign bay → EmergencyPatient
5. /EMERG/EdOrders → Add order, complete order
6. /EMERG/EdDisposition → Decision=Discharge → /ACARE/Invoice
```
**Pass:** Patient closed without admission, invoice page reached.

---

## E2E-2: ER Critical patient → ICU admission

```
1. /EMERG/PatientArrival → Register: Ambulance, Resus checked → redirect to CodeBlue
2. /EMERG/CodeBlue → Activate → Add events (CPR, Adrenaline, ROSC) → Close (Stabilised) → EdDisposition
3. /EMERG/EdDisposition → Decision=AdmitICU → cross-write emerg_admits → /PAMS/EmergencyAdmissions
4. /PAMS/EmergencyAdmissions → Accept → /PAMS/AdmissionChecklist
5. /PAMS/AdmissionChecklist → clear stage 1 items → /PAMS/PatientOrientation
6. /PAMS/PatientOrientation → tick + complete → /PAMS/ActiveAdmission
7. /PAMS/AdmissionVitals?admissionId=X → record Q4H vitals
8. /PAMS/CurrentInpatients → Discharge → /ACARE/Invoice
```
**Pass:** Full lifecycle, 8 stages, all redirects work.

---

## E2E-3: Elective surgery (planned)

```
1. /PAMS/RegisterPatient → select/create patient → Continue to Admission Request
2. /PAMS/PatientAdmissionRequest/Add?patientId=X → fill → Save → /PAMS/PlannedAdmissions
3. /PAMS/PreAdmissionWorkup?admissionId=X → Order Lab, X-ray, ECG, Anesthesia → Complete → Clear all
4. /PAMS/PlannedAdmissions → Accept → /PAMS/AdmissionChecklist
5. /PAMS/FinancialClearance?admissionId=X → Capture deposit → /PAMS/RegisterPatient
6. /PAMS/AdmissionChecklist → clear all → /PAMS/PatientOrientation
7. /PAMS/PatientOrientation → complete → /PAMS/ActiveAdmission
8. (Surgery happens)
9. /PAMS/AdmissionVitals → record vitals daily
10. /PAMS/Consultations → add consults if needed
11. /PAMS/CurrentInpatients → Discharge → /ACARE/Invoice
```
**Pass:** All 11 stages, planned admission complete.

---

## E2E-4: Bed unavailable → Waiting List

```
1. /PAMS/PatientAdmissionRequest → Save (ICU bed requested)
2. /PAMS/PlannedAdmissions → Accept → /PAMS/AdmissionChecklist
3. /PAMS/AdmissionChecklist → "Bed Assigned" item — no ICU bed
4. Patient joins /PAMS/WaitingList
5. Wait... ICU bed frees up
6. /PAMS/WaitingList → Allocate → bed + redirect to AdmissionChecklist
7. Continue normal flow
```
**Pass:** Waiting list flow + Promote works.

---

# 📋 Test Results Tracking Template

Copy this for each test session:

```
Date: __________
Tester: __________
Browser: __________
DB seeded fresh: Y/N

EMERG (17 pages):
  [ ] TC-E01 Ambulance (19 sub-tests)
  [ ] TC-E02 Patient Arrival (18)
  [ ] TC-E03 Triage Assessment (10)
  [ ] TC-E04 Bay Assignment (9)
  [ ] TC-E05 Reassessment (5)
  [ ] TC-E06 Code Blue (10)
  [ ] TC-E07 ED Orders (5)
  [ ] TC-E08 ED Disposition (6)
  [ ] TC-E09 Emergency Admit (2)
  [ ] TC-E10 Waiting Room (3)
  [ ] TC-E11 Emergency Patient (4)
  [ ] TC-E12 Triage Category (5)
  [ ] TC-E13 Mass Casualty (1)
  [ ] TC-E14 Census (2)
  [ ] TC-E15 Dashboard (2)
  [ ] TC-E16 Reports (2)
  [ ] TC-E17 Seed (13 buttons)

PAMS (25 pages):
  [ ] TC-P01 Register Patient (7)
  [ ] TC-P02 Patient Admission Request (10)
  [ ] TC-P03 Planned Admissions (7)
  [ ] TC-P04 Emergency Admissions (6)
  [ ] TC-P05 Admission Checklist (6)
  [ ] TC-P06 Pre-Admission Workup (7)
  [ ] TC-P07 Financial Clearance (4)
  [ ] TC-P08 Waiting List (4)
  [ ] TC-P09 Patient Orientation (5)
  [ ] TC-P10 Admission Vitals (7)
  [ ] TC-P11 Active Admission (2)
  [ ] TC-P12 Current Inpatients (4)
  [ ] TC-P13 PAMS Dashboard (6)
  [ ] TC-P14 Consultations (3)
  [ ] TC-P15 Nursing Care Plan (4)
  [ ] TC-P16 Cost Estimation (3)
  [ ] TC-P17 Cancellations (3)
  [ ] TC-P18 Reports (2)
  [ ] TC-P19 Sterilization (4)
  [ ] TC-P20 Admission Type (3)
  [ ] TC-P21 Bed Definition (3)
  [ ] TC-P22 Referral Hospital (3)
  [ ] TC-P23 Risk Predictor (3)
  [ ] TC-P24 Drug (4)
  [ ] TC-P25 Seed Pams (16 buttons)

End-to-End:
  [ ] E2E-1 Walk-in → Discharge
  [ ] E2E-2 Critical → ICU admission
  [ ] E2E-3 Elective surgery
  [ ] E2E-4 Waiting list → Promote

Failures / Notes:
  (list any failures here with screenshots / steps to reproduce)
```

---

# 🐛 Common Failure Modes — Quick Triage

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Empty KPI cards | Seed not run | Run `/PAMS/SeedPams` 1-16 in order |
| 404 on `?admissionId=X` | Wrong guid | Copy guid from list page |
| "Cannot resolve" error | DI registration missing | Check Startup.cs `services.AddTransient<...>` |
| Page blank | View model null | Controller didn't populate; check service injection |
| Migration mismatch | DB not updated | `dotnet ef database update --context ApplicationDbContext` |
| Accept button does nothing | Form-in-table HTML issue | Should be JS handler now; check console |
| Redirect to wrong page | Old code | Pull latest, rebuild |

---

# ✅ Sign-off Criteria

- All 42 pages load without exceptions
- All seed buttons return success toast
- All E2E flows complete end-to-end
- No DEV NOTE banners visible
- No hidden mock data leaking into UI
- Build: 0 errors, 0 critical warnings

**Total test cases: ~200 sub-tests + 4 E2E workflows**
**Estimated test time:** 4-6 hours for a thorough first pass
