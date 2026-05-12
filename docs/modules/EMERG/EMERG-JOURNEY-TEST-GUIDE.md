# EMERG — Journey A-G End-to-End Test Guide

**Module:** EMERG (Emergency Department)
**Branch:** `feat/705-emergency-and-admission-l2`
**Login:** `admin` / `HMSapp@12345`
**Run:** `dotnet run --project HMS.Web`
**Last updated:** 2026-05-12

This guide walks through every Emergency Department journey (A-G) defined in [EMERG.md](../EMERG.md#6-user-journeys-full-workflow). Each step lists the **action** to perform, the **expected UI**, and the **DB row(s)** that should be written.

---

## Part 0 — One-Time Setup

### 0.1 Apply migrations + seed everything

```powershell
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext
dotnet run --project HMS.Web
```

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| 0.1 | Login `admin` / `HMSapp@12345` | Dashboard loads | — |
| 0.2 | Navigate `/EMERG/SeedEmergency` | Seed page with 3 colored sections | — |
| 0.3 | Click big red **Seed Everything** button | All 14 steps run; green log appears | `SELECT COUNT(*) FROM emerg_arrivals` ≥ 8 |

After step 0.3 the DB has: 4 ambulances, 12 bays, 5 ESI categories, ~10 arrivals across mixed statuses, 1 closed MCI drill, and **1 active MCI** ready for Journey G.

### 0.2 Verify new columns exist

```sql
SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='emerg_dispositions';
-- Expect: PrescriptionText, DischargeAdvice, FollowUpDate, RiskSignedBy, RiskSignedRelation, RiskSignedAt, IsAbsconded

SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='emerg_arrivals';
-- Expect: MassCasualtyId, MciTag
```

---

## Journey A — Walk-In Triage → Treat → Discharge (with Prescription)

**Actors:** Triage Nurse → Doctor · **Goal:** Patient registered, triaged, treated, discharged with prescription.

### A.1 — Register Walk-in Arrival

| # | Action | Expected UI | DB Check |
|---|--------|------------|----------|
| A.1.1 | `/EMERG/PatientArrival` → **Register Arrival** | Modal opens | — |
| A.1.2 | First Name: `Rahim`, Last: `Uddin`, Mobile: `01711000777`, Gender: M, Age: 45 | Demographics filled | — |
| A.1.3 | Arrival Mode: `Walk-in`, ESI: `4`, Chief Complaint: `Fever, headache` | Form valid | — |
| A.1.4 | Click **Register Arrival** | Toast: "Arrival ARR-…  registered". Stay on Arrival page. | `SELECT TOP 1 * FROM emerg_arrivals ORDER BY Created DESC` — Status=`Awaiting Triage`, ArrivalMode=`Walk-in`, EsiLevel=4 |

### A.2 — Triage (Nurse)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| A.2.1 | Click **Mark Triaged** in row dropdown OR click the "Open Triage" banner link | TriageAssessment page opens with arrival pre-loaded | — |
| A.2.2 | Vitals: BP 130/85, Pulse 96, Temp 38.5, SpO2 98, RR 18; Pain 3 | Form valid | — |
| A.2.3 | ESI: 4 → Save | Redirect to Waiting Room | `SELECT * FROM emerg_triage_assessments WHERE ArrivalId='<id>'` — row inserted. `emerg_triage_vitals` — 5 rows. `emerg_arrivals.Status='Waiting'` |

### A.3 — Bay Assignment (Charge Nurse)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| A.3.1 | `/EMERG/BayAssignment` → find Rahim, click **Assign** | Assignment modal opens | — |
| A.3.2 | Bay: `ACUTE-1`, Attending Doctor dropdown shows seeded doctors → pick one | **Doctor dropdown populated** (was previously broken — text input) | — |
| A.3.3 | **AssignedBy auto-filled** with logged-in user name (read-only) | — | — |
| A.3.4 | Click **Save** | Redirect to EmergencyPatient | `SELECT TOP 1 * FROM emerg_bay_assignments ORDER BY Created DESC` — AssignedAt set, ReleasedAt NULL, BayId=ACUTE-1. `emerg_arrivals.Status='InBay'`. `emerg_bays.Status='Occupied'`. |

### A.4 — Doctor opens Emergency Patient board

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| A.4.1 | `/EMERG/EmergencyPatient` | Rahim's row **auto-appears** on the board (new behavior — no manual "Add" needed) | `SELECT * FROM emerg_emergency_patients WHERE ArrivalId='<id>'` — row auto-created on first view |
| A.4.2 | Click Rahim row → **Details** | Emergency Patient details page opens, vitals + bay shown | — |

### A.5 — ED Orders

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| A.5.1 | `/EMERG/EdOrders?arrivalId=<id>` → **Add Order** | Order modal opens | — |
| A.5.2 | Type: Lab, Detail: `CBC`, Priority: Routine | — | — |
| A.5.3 | Save | Order appears with Pending status | `SELECT * FROM emerg_ed_orders WHERE EmergencyArrivalId='<id>'` — 1 row, Status=Pending |
| A.5.4 | (Nurse) click **Complete** on order row | Order moves to Completed | `Status=Completed`, `CompletedAt` populated |

### A.6 — ED Disposition: **Discharge with Prescription** (NEW)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| A.6.1 | `/EMERG/EdDisposition?arrivalId=<id>` | Disposition form opens with 8 radio cards | — |
| A.6.2 | Click **Discharge** radio | **Discharge Bundle block appears** (green alert) with Prescription / Advice / Follow-up fields | — |
| A.6.3 | Prescription: `Tab Paracetamol 500mg 1+0+1 × 5 days`<br>Advice: `Hydration. Return if fever > 39° for 2+ days.`<br>Follow-up: pick a date | Fields fill | — |
| A.6.4 | Doctor + Specialty + Preliminary Diagnosis → **Submit & Hand Off** | Redirects to ACARE Invoice (billing) | `SELECT TOP 1 * FROM emerg_dispositions ORDER BY Created DESC` — Decision='Discharge', **PrescriptionText**, **DischargeAdvice**, **FollowUpDate** populated. `emerg_arrivals.Status='Discharged'`. `emerg_bay_assignments.ReleasedAt` set (bay freed). |

**Verify prescription persisted:**
```sql
SELECT PrescriptionText, DischargeAdvice, FollowUpDate
FROM emerg_dispositions WHERE EmergencyArrivalId='<arrival-id>';
```

---

## Journey B — Critical Resuscitation (ESI 1) → Code Blue → Admit ICU

**Actors:** Reception → Code Team · **Goal:** Unresponsive patient stabilised, admitted ICU.

### B.1 — Resus Arrival

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| B.1.1 | `/EMERG/PatientArrival` → **Register Arrival** | Modal | — |
| B.1.2 | Fill demographics: `Karim Mia, 60, M`. Tick **Activate Resus** checkbox | Resus mode flag set | — |
| B.1.3 | Submit | **Hard redirect** to BayAssignment with `resus=1` | `emerg_arrivals.Status='In Treatment'`, `IsResus=true`, `EsiLevel=1` |

### B.2 — Bay Assignment (Resus zone pre-selected)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| B.2.1 | BayAssignment opens, Resus zone bays at top | "Resus mode" banner visible | — |
| B.2.2 | Pick `RESUS-1` → Save | **Hard redirect** to Code Blue page (auto-activation) | `emerg_bay_assignments` row inserted; `emerg_arrivals.Status='InBay'` |

### B.3 — Code Blue Run-sheet

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| B.3.1 | Code Blue page auto-opens with header inserted | Code Number `CODE-yyyyMMdd-NNN` visible | `SELECT TOP 1 * FROM emerg_code_blues ORDER BY Created DESC` |
| B.3.2 | Add event: **CPR Started** | Event appears with timestamp | `emerg_code_blue_events` — row inserted |
| B.3.3 | Add: **Adrenaline 1mg IV**, **Shock 200J**, **ROSC** | Timeline grows | Multiple rows |
| B.3.4 | Click **Close Code** → Outcome: `ROSC / Stabilised` | Code closed | `emerg_code_blues.Outcome='ROSC'`, `EndedAt` set |

### B.4 — Disposition → Admit ICU (Cross-write to PAMS)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| B.4.1 | `/EMERG/EdDisposition?arrivalId=<id>` → pick **Admit ICU** | — | — |
| B.4.2 | Doctor + Specialty `Critical Care` + Preliminary Diagnosis → Submit | Redirect to `/PAMS/EmergencyAdmissions` | `emerg_dispositions.Decision='AdmitICU'`. **`emerg_admits` row inserted**. **`pams_admission_requests` row inserted with Source='ED'**, EmergencyArrivalId FK set, BedType='ICU', AdmissionType='Emergency-ICU' |

**Verify PAMS cross-write:**
```sql
SELECT TOP 1 Source, EmergencyArrivalId, BedType, AdmissionType, RequestStatus, PipelineStatus
FROM pams_admission_requests
WHERE EmergencyArrivalId='<arrival-id>';
-- Source='ED', BedType='ICU', RequestStatus='Approved', PipelineStatus='Pending'
```

---

## Journey C — Inbound Ambulance Pre-Alert → Auto-Prefill (NEW)

**Actors:** Dispatcher → Reception · **Goal:** Pre-arrival call links to arrival on hospital arrival.

### C.1 — Dispatch

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| C.1.1 | `/EMERG/Ambulance` → **New Dispatch** | Modal | — |
| C.1.2 | Caller, Location, Complaint: `Suspected STEMI`, ETA: 8 min, Reserve Bay: `RESUS-2`, Pre-arrival notes: `Activate cath lab` | Form valid | — |
| C.1.3 | Save | Call appears with Status=Dispatched | `emerg_ambulance_calls` row inserted, `ReservedBayId` populated |

### C.2 — Lifecycle transitions

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| C.2.1 | Row menu → **Mark On-Scene** | Status flips | `OnSceneTime` populated, `Outcome='OnScene'` |
| C.2.2 | **Mark Transporting** | — | `Outcome='InTransit'`, ambulance Status='Transporting' |
| C.2.3 | **Mark ED Arrived** | Toast success | `EdArrivedTime` set, `Outcome='Delivered'` |

### C.3 — Auto-Prefill Patient Arrival (NEW)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| C.3.1 | After step C.2.3, navigate `/EMERG/PatientArrival?ambulanceCallId=<call-id>` | **Modal auto-opens** with:<br>• Info banner: "Ambulance pre-arrival — Call CL-…"<br>• First/Last name pre-filled from PatientName<br>• Arrival Mode = Ambulance (pre-selected)<br>• Pre-arrival notes shown in banner | — |
| C.3.2 | Confirm fields, ESI: 2, Submit | Arrival created | `emerg_arrivals` new row; **`emerg_ambulance_calls.EmergencyArrivalId` linked back** |

---

## Journey D — Re-assessment Overdue Highlight (NEW)

**Actors:** Triage Nurse · **Goal:** Overdue waiting patient is visibly red-flagged.

### D.1 — Setup an overdue patient

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| D.1.1 | After seed-all, navigate `/EMERG/WaitingRoom` | Page loads | — |
| D.1.2 | Manually backdate one triage row's TriagedAt to 2½ hours ago for an ESI-3:<br>`UPDATE emerg_triage_assessments SET TriagedAt = DATEADD(MINUTE, -150, GETDATE()) WHERE Status IN ('Waiting','Triaged') AND EsiLevel=3` | — | One row now 150 min old (ESI-3 SLA = 120 min) |

### D.2 — Verify the red flag

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| D.2.1 | Refresh `/EMERG/WaitingRoom` | • Red alert banner: "N patient(s) overdue for re-assessment"<br>• Overdue KPI card turns red showing count<br>• Patient's token card has red shadow + **OVERDUE (SLA 120 min)** label + red **Re-triage now** button | — |
| D.2.2 | Click **Re-triage now** | Reassessment page opens | — |
| D.2.3 | Capture new vitals → Save | `emerg_reassessments` row inserted | — |

---

## Journey E — Disposition Admit to IPD (PAMS Cross-write) (NEW)

**Actors:** Doctor → PAMS Admission Officer · **Goal:** Admit Ward decision creates linked PAMS request.

### E.1 — Pick an InBay arrival

Pick any seeded arrival with Status='InBay' (or run Journey A.1-A.3 to create one).

### E.2 — Admit Ward decision

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| E.2.1 | `/EMERG/EdDisposition?arrivalId=<id>` → **Admit Ward** | Form expands | — |
| E.2.2 | Doctor: pick one, Specialty: `Internal Medicine`, Preliminary Diagnosis, Handoff Notes | — | — |
| E.2.3 | Submit | Redirect to `/PAMS/EmergencyAdmissions` | `emerg_dispositions.Decision='AdmitWard'`. **`emerg_admits` row inserted**. **`pams_admission_requests` row** with `Source='ED'`, `BedType='General'`, `AdmissionType='Emergency'`, `RequestStatus='Approved'`, `PipelineStatus='Pending'`, `EmergencyArrivalId` set |

**Verify both writes in one query:**
```sql
SELECT a.Id AS AdmitId, p.Id AS PamsRequestId, p.Source, p.BedType, p.PipelineStatus
FROM emerg_admits a
JOIN emerg_dispositions d ON d.Id = a.EdDispositionId
JOIN pams_admission_requests p ON p.EmergencyArrivalId = d.EmergencyArrivalId
WHERE d.EmergencyArrivalId='<arrival-id>';
```

### E.3 — Idempotent re-submission

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| E.3.1 | Click same disposition save again | No duplicate rows | Both tables still have exactly 1 row for this arrival |

---

## Journey F — LAMA / Absconded (Signature + Abscond Flag) (NEW)

**Actors:** Doctor · **Goal:** Patient leaves against advice with risk acknowledgement captured.

### F.1 — Pick an InBay arrival, open Disposition

### F.2 — LAMA with signature

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| F.2.1 | Click **LAMA** radio | **LAMA Bundle block appears** (grey alert) with Signed By / Relation / Absconded fields | — |
| F.2.2 | LAMA Reason: `Patient refused admission`, Signed By: `Mr. Karim (patient)`, Relation: `Self`, leave Absconded unchecked, Risk Acknowledged: ✓ | — | — |
| F.2.3 | Submit | Disposition saved, stays on page | `emerg_dispositions.Decision='LAMA'`, **`RiskSignedBy`**, **`RiskSignedRelation`**, **`RiskSignedAt`** populated, **`RiskAcknowledged`=1**, **`IsAbsconded`=0** |

### F.3 — Absconded variant

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| F.3.1 | Repeat F.2.1 on a different arrival, tick **Absconded** instead of filling Signed By | — | — |
| F.3.2 | Submit | — | `IsAbsconded=1`, `RiskSignedBy` NULL |

```sql
SELECT EmergencyArrivalId, Decision, LamaReason, RiskSignedBy, RiskSignedRelation, RiskSignedAt, RiskAcknowledged, IsAbsconded
FROM emerg_dispositions WHERE Decision='LAMA';
```

---

## Journey G — Mass Casualty Incident (Activate + Tag + Stand Down) (NEW)

**Actors:** ED Charge + Reception · **Goal:** MCI declared, casualties tagged, incident closed.

### G.1 — Verify active MCI from seed

The `SeedActiveMci` step (or Seed-Everything's step 14) inserts one active MCI.

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| G.1.1 | `/EMERG/MassCasualty` | • Red banner: "MCI-… — Bus crash · Activated …"<br>• 10-step checklist visible (all unchecked)<br>• KPI strip showing 0 Red/Yellow/Green/Black | `SELECT * FROM emerg_mass_casualties WHERE Status='Active'` — 1 row |

### G.2 — Activate manually (alternative)

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| G.2.1 | If no active MCI, fill Incident Type / Estimated Casualties / Notes → click red **Activate MCI** | Confirm dialog → activate | `emerg_mass_casualties` row, Status='Active', MciCode auto-generated |
| G.2.2 | Try to activate another → blocked | Toast: "MCI … is already active. Stand it down first." | — |

### G.3 — Work the 10-step checklist

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| G.3.1 | Click **Mark** on Step 1 (Command centre) | Row turns green, **Done** badge + timestamp | `emerg_mass_casualties.ChecklistJson` — `{"CMD":{"Done":true,"DoneAt":"…","DoneByUserId":"…"}}` |
| G.3.2 | Mark Step 2 (Triage tent), Step 5 (Recall staff) | Multiple rows green | JSON grows |
| G.3.3 | Click an already-Done step | Toggles back to Mark | Step removed from JSON |

**10-step checklist (canonical order):**
1. Open command centre + activate MCI coordinator
2. Set up tented triage outside ED + issue START tags
3. Free up Resus + Acute bays; cancel elective OT
4. Discharge stable IPD patients to surge capacity
5. Recall off-duty staff via HRM call tree
6. Surge IV / O₂ / trauma kits via IMS request
7. Pre-activate blood bank — O-neg + plasma
8. Notify OT + Anaesthesia + ICU teams
9. Hand media liaison to PR; lock down ED entrance
10. Open MCI run-sheet — every arrival logged + timestamped

### G.4 — MCI casualty tagging on arrival

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| G.4.1 | While MCI active, `/EMERG/PatientArrival` → **Register Arrival** | Modal shows **red MCI banner** with START Tag dropdown (Red/Yellow/Green/Black) | — |
| G.4.2 | Fill demographics for a casualty, pick **Red** tag, ESI 1, submit | Arrival created | `emerg_arrivals.MassCasualtyId` = active MCI Id, `MciTag='Red'`, `emerg_mass_casualties.RedTags` incremented |
| G.4.3 | Refresh `/EMERG/MassCasualty` | Casualties table shows the new arrival with RED badge; KPI Red Tags = 1 | — |
| G.4.4 | Register another with Yellow tag | Yellow KPI = 1 | — |

### G.5 — Stand down

| # | Action | Expected | DB Check |
|---|--------|----------|----------|
| G.5.1 | Click **Stand Down** in banner → confirm | Toast: "MCI stood down." Banner gone; activation form back. | `emerg_mass_casualties.Status='Closed'`, `DeactivatedAt` set |
| G.5.2 | New arrivals no longer see MCI banner | Patient Arrival modal back to normal | — |

---

## Quick DB Verification — All Journeys

```sql
-- Journey A: discharge with prescription
SELECT COUNT(*) AS WithPrescription
FROM emerg_dispositions
WHERE Decision='Discharge' AND PrescriptionText IS NOT NULL;

-- Journey B: code blue cases linked to admits
SELECT cb.Id, cb.Outcome, a.Id AS AdmitId
FROM emerg_code_blues cb
JOIN emerg_dispositions d ON d.EmergencyArrivalId = cb.EmergencyArrivalId
JOIN emerg_admits a ON a.EdDispositionId = d.Id
WHERE d.Decision IN ('AdmitICU','AdmitWard');

-- Journey C: ambulance calls successfully linked to arrivals
SELECT CallNumber, EmergencyArrivalId, EdArrivedTime
FROM emerg_ambulance_calls
WHERE EmergencyArrivalId IS NOT NULL;

-- Journey D: any patient waiting > SLA for their ESI
SELECT t.TokenNumber, t.EsiLevel, DATEDIFF(MINUTE, t.TriagedAt, GETDATE()) AS WaitMin
FROM emerg_triage_assessments t
WHERE t.Status IN ('Waiting','Triaged')
  AND (
    (t.EsiLevel = 2 AND DATEDIFF(MINUTE, t.TriagedAt, GETDATE()) > 60) OR
    (t.EsiLevel = 3 AND DATEDIFF(MINUTE, t.TriagedAt, GETDATE()) > 120) OR
    (t.EsiLevel = 4 AND DATEDIFF(MINUTE, t.TriagedAt, GETDATE()) > 240)
  );

-- Journey E: ED → PAMS cross-writes
SELECT p.Source, p.BedType, p.PipelineStatus, a.ArrivalNumber
FROM pams_admission_requests p
JOIN emerg_arrivals a ON a.Id = p.EmergencyArrivalId
WHERE p.Source = 'ED';

-- Journey F: LAMA with signature OR abscond flag
SELECT EmergencyArrivalId, LamaReason, RiskSignedBy, IsAbsconded
FROM emerg_dispositions
WHERE Decision='LAMA';

-- Journey G: active MCI + tagged casualties
SELECT m.MciCode, m.Status, m.RedTags, m.YellowTags, m.GreenTags, m.BlackTags,
       (SELECT COUNT(*) FROM emerg_arrivals WHERE MassCasualtyId = m.Id) AS TaggedArrivals
FROM emerg_mass_casualties m
WHERE m.Status='Active';
```

---

## What's New in This Revision (vs prior code)

| Feature | Where | Why |
|---------|-------|-----|
| Discharge prescription bundle | EdDisposition Discharge radio | Journey A — Rx + advice + follow-up persist on `emerg_dispositions` |
| LAMA signature capture | EdDisposition LAMA radio | Journey F — RiskSignedBy/Relation/At + IsAbsconded |
| Mass Casualty live controller | `/EMERG/MassCasualty` | Journey G — Activate / 10-step checklist / Stand Down / casualty tagging |
| MCI tagging on Patient Arrival | Patient Arrival modal red banner | Journey G — `MassCasualtyId` + `MciTag` on arrivals when MCI active |
| Ambulance call → arrival prefill | `?ambulanceCallId=` query | Journey C — call data auto-opens arrival modal, links back on save |
| Reassessment overdue red highlight | Waiting Room cards | Journey D — SLA breach by ESI level surfaces red KPI + per-row callout |
| PAMS cross-write on Admit | EmergencyAdmitModel.HandoffToPamsAsync | Journey E — `pams_admission_requests` row inserted with Source=ED |
| Bay Assignment doctor dropdown | BayAssignment modal | Doctor select now a real list, AssignedBy auto = logged-in user |
| Emergency Patient auto-show | EmergencyPatient Index | Triaged/InBay arrivals auto-create `emerg_emergency_patients` rows on view |
| Seed-Everything one-click | `/EMERG/SeedEmergency` | Big red button runs 14 seeds in serial order, shows numbered log |

---

## Test Sign-off

| Journey | Tested | Notes |
|---------|:------:|-------|
| A — Walk-in → Discharge w/ Rx | ☐ | |
| B — Resus → Code Blue → ICU | ☐ | |
| C — Ambulance pre-arrival prefill | ☐ | |
| D — Re-assessment overdue red | ☐ | |
| E — Admit → PAMS cross-write | ☐ | |
| F — LAMA signature + Abscond | ☐ | |
| G — Mass Casualty + tag | ☐ | |

**Tester:** ___________________________ **Date:** ___________
