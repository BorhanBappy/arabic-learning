# feat/701-emergency-module-database — Database Design (Hierarchical)

Every new / changed table on this branch, what it's for, its columns, the foreign keys that link it to other tables, and the URLs (controllers + actions) that read/write it. Read top to bottom — tables are ordered the way data flows through the system.

Legend: **PK** primary key · **FK→** foreign key target · **A** audit columns (`Created`, `LastModified`, `CreatedBy`, `LastModifiedBy`, `IsActive`, `IsDeleted`) appear on every table and are not repeated.

---

# 1. EMERG — Emergency Department

```
911 call          patient walks in / brought in
    │                       │
    ▼                       ▼
emerg_ambulance_calls ──► emerg_arrivals ──► emerg_triage_assessments ──► emerg_bay_assignments
                                                      │                            │
                                                      └── emerg_triage_vitals      │
                                                                                   ▼
                                                                      emerg_emergency_patients (board)
                                                                                   │
                                  ┌────────────────────┬─────────────────┬────────┴─────────┐
                                  ▼                    ▼                 ▼                  ▼
                            emerg_ed_orders     emerg_reassessments  emerg_code_blues  emerg_dispositions
                                                                            │                  │
                                                                emerg_code_blue_events    emerg_admits ──► PAMS
emerg_ambulances  (master vehicle list — referenced from ambulance_calls)
emerg_bays        (master bay list — referenced from bay_assignments, arrivals, triage, code_blue …)
emerg_triage_categories (ESI color/level master — referenced from arrivals, triage)
emerg_mass_casualties   (standalone MCI activations)
```

## 1.1 `emerg_ambulances` — vehicle master

**Purpose:** Master list of ambulance vehicles the hospital dispatches. One row per physical ambulance.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| Code | nvarchar(20) | unique short code shown on UI |
| RegistrationNumber | nvarchar(30) | plate number |
| Type | nvarchar(10) | BLS / ALS / Patient-Transport / ICU |
| DriverEmployeeId | uniqueidentifier | optional staff link |
| DriverName, DriverPhone, DriverAge, Crew | strings | denormalized crew info |
| Status | nvarchar(20) | AtBase / Dispatched / OnScene / Inbound / Maintenance |
| CurrentLocation, Latitude, Longitude | text + float | live GPS |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/Ambulance/Index` | `AmbulanceController.Index` | List ambulances + their open calls |
| `POST /EMERG/Ambulance/AddAmbulance` | `AddAmbulance` | Create vehicle |
| `POST /EMERG/Ambulance/EditAmbulance` | `EditAmbulance` | Update vehicle |
| `POST /EMERG/Ambulance/DeleteAmbulance` | `DeleteAmbulance` | Soft delete |
| `POST /EMERG/Ambulance/IsCodeExists` | `IsCodeExists` | Code-uniqueness check (form validator) |
| `POST /EMERG/Ambulance/MarkAtBase` | `MarkAtBase` | Reset status |
| `POST /EMERG/Ambulance/UpdateLocation` | `UpdateLocation` | JSON: push GPS coords |
| `POST /EMERG/SeedEmergency/SeedAmbulance` | `SeedEmergencyController.SeedAmbulance` | Seed demo data |

## 1.2 `emerg_ambulance_calls` — inbound call / dispatch record

**Purpose:** One row per call received OR per dispatch. After the `MergeAmbulanceDispatch…` migration, **dispatch is folded in here** — the separate `emerg_ambulance_dispatches` table was dropped.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| CallNumber | nvarchar(30) | unique-ish call ref |
| CallTime | datetime2 | when the call came in |
| Caller, Location, Latitude, Longitude, Complaint | strings + floats | caller info |
| AmbulanceId | uniqueidentifier? | **FK→ `emerg_ambulances`** Restrict |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** (if known on call) |
| PatientName | nvarchar(150) | denormalized |
| ResponseTimeMinutes, EtaMinutes | int? | SLA timers |
| OnSceneTime, EdArrivedTime, DispatchedAt | datetime2? | timeline |
| DispatchedByUserId | uniqueidentifier? | who dispatched |
| Outcome | nvarchar(30) | Transported / Refused / Cancelled / Other |
| EdNotified | bit | flag for pre-arrival notification |
| Status | nvarchar(20) | Dispatched / Inbound / Arrived / Cancelled (added by Merge migration) |
| PreArrivalNotes | nvarchar(500) | (added by Merge) what ED should prep |
| ReservedBayId | uniqueidentifier? | **FK→ `emerg_bays`** Restrict (added by Merge) |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** Restrict (added by Merge — once patient arrives, links to the arrival row) |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/Ambulance/Index` | `AmbulanceController.Index` | Lists calls beside vehicles |
| `POST /EMERG/Ambulance/AddDispatch` | `AddDispatch` | Create dispatch (call + reserve bay) |
| `POST /EMERG/Ambulance/EditDispatch` | `EditDispatch` | Update dispatch |
| `POST /EMERG/Ambulance/DeleteCall` | `DeleteCall` | Soft delete |
| `POST /EMERG/Ambulance/NotifyEd` | `NotifyEd` | Set `EdNotified=true`, write pre-arrival notes |
| `POST /EMERG/Ambulance/MarkOnScene` | `MarkOnScene` | Set `OnSceneTime` |
| `POST /EMERG/Ambulance/MarkTransporting` | `MarkTransporting` | Status → Inbound |
| `POST /EMERG/Ambulance/MarkEdArrived` | `MarkEdArrived` | Set `EdArrivedTime`, status → Arrived |
| `POST /EMERG/SeedEmergency/SeedAmbulanceDispatch` | seeder | Demo data |

## 1.3 `emerg_arrivals` — ED arrival log (entry point)

**Purpose:** Every person who arrives in the ED gets one row here. This is the head of the patient's ED journey. Unique `ArrivalNumber`.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| ArrivalNumber | nvarchar(30) UNIQUE | display token |
| ArrivalTime | datetime2 | |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** Restrict (null if registered later) |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** Restrict |
| BayId | uniqueidentifier? | **FK→ `emerg_bays`** (added by ModuleFlow migration) |
| RoomId | uniqueidentifier? | **FK→ `facility_rooms`** (added by ModuleFlow) |
| RoomNumber | nvarchar(50) | (added by ModuleFlow) |
| TriageCategoryId | uniqueidentifier? | **FK→ `emerg_triage_categories`** (added by ModuleFlow) |
| ArrivalMode | nvarchar(20) | WalkIn / Ambulance / Police / Referral |
| ChiefComplaint | nvarchar(250) | |
| EsiLevel | int? | 1 (most urgent) – 5 |
| BayCode | nvarchar(20) | denormalized for board view |
| Status | nvarchar(20) | Arrived / Triaged / InBay / Disposed / Closed |
| IsMlc | bit | police/legal case flag |
| IsResus | bit | activate resus flag |
| Notes | nvarchar(500) | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/PatientArrival/Index` | `PatientArrivalController.Index` | Arrival queue (filterable by mode/ESI/status/date) |
| `POST /EMERG/PatientArrival/RegisterArrival` | `RegisterArrival` | New arrival (also quick-creates patient if needed) |
| `POST /EMERG/PatientArrival/EditArrival` | `EditArrival` | Update arrival |
| `POST /EMERG/PatientArrival/DeleteArrival` | `DeleteArrival` | Soft delete |
| `POST /EMERG/PatientArrival/UpdateStatus` | `UpdateStatus` | Move state forward |
| `POST /EMERG/SeedEmergency/SeedPatientArrival` | seeder | Demo data |

Read references from: most EMERG screens take `arrivalId` query string and pivot off this row (Triage, Bay, EdOrders, Reassessment, CodeBlue, EdDisposition, EmergencyAdmit, EmergencyPatient).

## 1.4 `emerg_triage_categories` — ESI category master

**Purpose:** Reference list of triage categories (color + name + time-to-treat target). Lightweight master.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| Name | nvarchar(max) | "Immediate", "Urgent", … |
| Color | nvarchar(max) | UI color chip |
| TimeToTreat | nvarchar(max) | numeric, but stored as text |
| TimeUnit | nvarchar(max) | minutes / hours |
| A | | |

Referenced as FK from `emerg_arrivals.TriageCategoryId` and `emerg_triage_assessments.TriageCategoryId` (both Restrict).

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/TriageCategory/Index` | `TriageCategoryController.Index` | List |
| `GET POST /EMERG/TriageCategory/Add` | `Add` | Create |
| `GET /EMERG/TriageCategory/Details/{id}` | `Details` | View |
| `GET POST /EMERG/TriageCategory/Edit/{id}` | `Edit` | Update |
| `POST /EMERG/TriageCategory/Delete` | `Delete` | Soft delete |
| `POST /EMERG/TriageCategory/IsNameExists` | uniqueness check | |
| `POST /EMERG/SeedEmergency/SeedTriageCategory` | seeder | |

## 1.5 `emerg_triage_assessments` — triage encounter

**Purpose:** One row per triage performed on an arrival. Captures ESI assignment, pain score, who triaged, where the patient is sent next.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| ArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** Restrict |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** Restrict |
| BayId | uniqueidentifier? | **FK→ `emerg_bays`** (added by ModuleFlow) |
| TriageCategoryId | uniqueidentifier? | **FK→ `emerg_triage_categories`** Restrict |
| TriagedByUserId | uniqueidentifier? | (added by ModuleFlow) |
| PatientName, Mrn, Age, Gender, ChiefComplaint, BayCode | strings/int | denormalized snapshot |
| EsiLevel, PainScore | int? | |
| TriagedByName | nvarchar(100) | display name |
| TriagedAt | datetime2 | |
| Status | nvarchar(30) | Waiting / Called / InBay / Sent |
| TokenNumber | nvarchar(20) | waiting-room token |
| SentTo | nvarchar(50) | OPD / Lab / Imaging / Bay |
| CalledAt | datetime2? | when called from waiting room |
| Notes | nvarchar(500) | |
| A | | |
| **Children:** `emerg_triage_vitals` (Cascade) | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/TriageAssessment/Index` | `TriageAssessmentController.Index` | Triage queue (filters: ESI / status / triagedBy / date) |
| `POST /EMERG/TriageAssessment/AddTriage` | `AddTriage` | Create assessment + vitals |
| `POST /EMERG/TriageAssessment/Delete` | `Delete` | Soft delete |
| `POST /EMERG/TriageAssessment/UpdateStatus` | `UpdateStatus` | Move state |
| `GET /EMERG/WaitingRoom/Index` | `WaitingRoomController.Index` | Lists `Status=Waiting` |
| `POST /EMERG/WaitingRoom/CallNext` / `Call` | calls patient — sets `CalledAt`, `SentTo` |
| `POST /EMERG/SeedEmergency/SeedTriageAssessment` | seeder | |

## 1.6 `emerg_triage_vitals` — vitals captured at triage

**Purpose:** Many-to-one with triage assessment. Each row is one vital (BP, HR, SpO₂…) keyed to the existing PCARE `VitalSign` master so values stay consistent across modules.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| TriageAssessmentId | uniqueidentifier | **FK→ `emerg_triage_assessments`** **Cascade** |
| VitalSignId | uniqueidentifier | **FK→ `pcare_VitalSign`** Restrict |
| Value | nvarchar(50) | string so "120/80" works |
| A | | |

Written via `AddTriage`. No standalone screen — embedded in triage form. Seeded by `POST /EMERG/SeedEmergency/SeedVitalSign`.

## 1.7 `emerg_bays` — ED bay/cubicle master

**Purpose:** Physical layout of the ED. Used by board, dispatch (reserved bay), bay-assignment screen.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| Code | nvarchar(20) | "RESUS-1", "TRAUMA-2" |
| ZoneType | nvarchar(20) | Resus / Trauma / Fast-Track / Pediatric / Observation |
| RoomId | uniqueidentifier? | **FK→ `facility_rooms`** (added by ModuleFlow) |
| RoomNumber | nvarchar(50) | (added by ModuleFlow) |
| Status | nvarchar(20) | Ready / Occupied / Cleaning / OutOfService |
| SortOrder | int | display order |
| Notes | nvarchar(250) | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/BayAssignment/Index` | `BayAssignmentController.Index` | Combined bay + assignment screen |
| `POST /EMERG/BayAssignment/AddBay` / `EditBay` / `DeleteBay` | bay CRUD | |
| `POST /EMERG/BayAssignment/MarkReady` | `MarkReady` | Status → Ready |
| `POST /EMERG/BayAssignment/SetOutOfService` | takes a reason | |
| `POST /EMERG/BayAssignment/RestoreBay` | Out → Ready | |
| `POST /EMERG/BayAssignment/IsCodeExists` | uniqueness | |
| `POST /EMERG/SeedEmergency/SeedBay` | seeder | |

## 1.8 `emerg_bay_assignments` — patient ↔ bay occupancy

**Purpose:** Each assignment of a patient to a bay (and its vacate). Many rows per bay over time.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| BayId | uniqueidentifier | **FK→ `emerg_bays`** Restrict |
| RoomId | uniqueidentifier? | **FK→ `facility_rooms`** (added by ModuleFlow) |
| RoomNumber | nvarchar(50) | (added by ModuleFlow) |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** Restrict |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** Restrict (added by ModuleFlow) |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** Restrict (added by ModuleFlow) |
| TriageAssessmentId | uniqueidentifier? | **FK→ `emerg_triage_assessments`** Restrict (added by ModuleFlow) |
| AssignedByUserId | uniqueidentifier? | (added by ModuleFlow) |
| PatientName, Mrn, Age, Gender, Complaint, Doctor (text), AssignedBy (text) | denormalized snapshot |
| EsiLevel | int? | |
| AssignedAt | datetime2 | |
| VacatedAt | datetime2? | null while occupied |
| Action | nvarchar(20) | Assigned / Vacated / Transferred |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/BayAssignment/Index?arrivalId=…` | `Index` | Shows current + history |
| `POST /EMERG/BayAssignment/AssignBay` | `AssignBay` | Create assignment |
| `POST /EMERG/BayAssignment/EditAssignment` | edit fields | |
| `POST /EMERG/BayAssignment/DeleteAssignment` | soft delete | |
| `POST /EMERG/BayAssignment/VacateBay` | set `VacatedAt`, bay → Cleaning | |

## 1.9 `emerg_emergency_patients` — ED board (denormalized)

**Purpose:** The "tracking board" row — one per active ED patient, pre-joined from arrival/triage/bay/doctor so the dashboard query is O(1) per row. Carries a single `CurrentState` enum.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| ArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** |
| TriageAssessmentId | uniqueidentifier? | **FK→ `emerg_triage_assessments`** |
| BayId | uniqueidentifier? | **FK→ `emerg_bays`** |
| RoomId | uniqueidentifier? | **FK→ `facility_rooms`** |
| RoomNumber | nvarchar(50) | |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| Name, Mrn, BayCode, DoctorName, Triage | strings | denormalized |
| Status, CurrentState | nvarchar(30) | states: ARRIVED / TRIAGED / WAITING / IN_BAY / UNDER_TREATMENT / OBSERVATION / DISPOSITION_PENDING / ADMITTED / DISCHARGED / LAMA / EXPIRED |
| EsiLevel | int? | |
| Lab, RAD, Procedure | nvarchar(50) | quick-tag chips |
| LabOrderCount, RadOrderCount, ProcedureCount | int | counters for board badges |
| AdmittedAt, DischargedAt | datetime2? | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/EmergencyPatient/Index?arrivalId=…` | `EmergencyPatientController.Index` | Board view |
| `GET POST /EMERG/EmergencyPatient/Add` | `Add` | New row (rare — usually system-created) |
| `GET /EMERG/EmergencyPatient/Details/{id}` | `Details` | |
| `GET POST /EMERG/EmergencyPatient/Edit/{id}` | `Edit` | |
| `GET /EMERG/EmergencyDashboard/Index` | reads counts | |
| `GET /EMERG/EmergencyCensus/Index?date=…` | reads board snapshot | |
| `GET /EMERG/EmergencyReports/Index?fromDate&toDate` | aggregates | |
| `POST /EMERG/SeedEmergency/SeedEmergencyPatient` | seeder | |

## 1.10 `emerg_ed_orders` — orders placed from inside ED

**Purpose:** Lab / imaging / med / procedure / O2 / IV / consult orders made while the patient is in the ED. Different from PCARE prescriptions — these are short-cycle ED orders.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| BayId | uniqueidentifier? | **FK→ `emerg_bays`** |
| OrderType | nvarchar(20) | Lab / Imaging / Med / Procedure / O2 / IV / Consult |
| OrderSet | nvarchar(50) | Sepsis / ChestPain / Stroke / Trauma / Asthma — null if free order |
| OrderDetail | nvarchar(500) | |
| Status | nvarchar(20) | Pending / InProgress / Completed / Cancelled |
| OrderedAt, CompletedAt | datetime2 | |
| Notes | nvarchar(500) | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/EdOrders/Index?arrivalId=&status=&priority=&patient=` | `EdOrdersController.Index` | Order list |
| `POST /EMERG/EdOrders/AddOrder` | create | |
| `POST /EMERG/EdOrders/Delete` | soft delete | |
| `GET /EMERG/EdOrders/ProceedToDisposition?arrivalId=` | redirect helper | |
| `POST /EMERG/SeedEmergency/SeedEdOrders` | seeder | |

## 1.11 `emerg_reassessments` — periodic re-triage

**Purpose:** Snapshot of a re-triage event (ESI changes from X → Y, why, when, by whom). Each row references both the original triage and the new one.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** |
| OriginalTriageAssessmentId | uniqueidentifier? | **FK→ `emerg_triage_assessments`** |
| NewTriageAssessmentId | uniqueidentifier? | **FK→ `emerg_triage_assessments`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| ReassessedByUserId | uniqueidentifier? | |
| OriginalEsi, NewEsi | int? | |
| TriggerReason | nvarchar(60) | Routine / PatientWorsening / WaitTimeSLA / FamilyRequest |
| ReassessedAt | datetime2 | |
| Notes | nvarchar(500) | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/Reassessment/Index?arrivalId=` | `ReassessmentController.Index` | History |
| `POST /EMERG/Reassessment/Reassess` | new row + creates new triage row | |
| `POST /EMERG/SeedEmergency/SeedReassessment` | seeder | |

## 1.12 `emerg_dispositions` — discharge / admit / transfer decision

**Purpose:** The ED's final clinical decision for a patient. Hands off to PAMS for admits, to discharge flow otherwise.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| BayAssignmentId | uniqueidentifier? | **FK→ `emerg_bay_assignments`** |
| Decision | nvarchar(20) | AdmitICU / AdmitWard / Discharge / Observe / OR / Transfer / LAMA / Expired |
| Specialty | nvarchar(50) | which service the patient is admitted to |
| PreliminaryDiagnosis | nvarchar(500) | |
| HandoffNotes | nvarchar(1000) | |
| LamaReason | nvarchar(200) | filled when Decision=LAMA |
| RiskAcknowledged | bit | LAMA risk consent |
| DecisionAt | datetime2 | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/EdDisposition/Index?arrivalId=` | `EdDispositionController.Index` | |
| `POST /EMERG/EdDisposition/RecordDecision` | `RecordDecision` | Creates row; if admit, drives EmergencyAdmit |
| `POST /EMERG/SeedEmergency/SeedDisposition` | seeder | |

## 1.13 `emerg_admits` — handoff token to PAMS

**Purpose:** Thin handoff record. After the Strip migration it's just the link table between an ED disposition (admit decision) and the resulting PAMS `PatientAdmission`. Previous columns (`PatientId`, `EmergencyArrivalId`, `Status`, `Specialty`, `Notes`) were intentionally **dropped** — those facts live on `emerg_dispositions` already.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| EdDispositionId | uniqueidentifier? | **FK→ `emerg_dispositions`** |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| BedWaitMinutes, EdHoldMinutes | int? | metrics |
| RequestedAt, TransferredAt | datetime2 | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/EmergencyAdmit/Index` | `EmergencyAdmitController.Index` | Pending handoffs |
| `GET /EMERG/EmergencyAdmit/OpenInPams?arrivalId=&patientId=` | redirect to PAMS | |
| `POST /EMERG/SeedEmergency/SeedEmergencyAdmit` | seeder | |
| `GET /PAMS/EmergencyAdmissions/Index?arrivalId=&patientId=` | PAMS-side pickup | |
| `POST /PAMS/EmergencyAdmissions/Accept` | creates PAMS PatientAdmission, sets `PatientAdmissionId` here | |

## 1.14 `emerg_code_blues` + `emerg_code_blue_events`

**Purpose:** Resus activation header + per-second event timeline.

`emerg_code_blues`

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| CodeNumber | nvarchar(30) | display |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| BayId | uniqueidentifier? | **FK→ `emerg_bays`** |
| CodeType | nvarchar(20) | CodeBlue / Trauma / STEMI / Stroke / Sepsis |
| ActivatedAt, ClosedAt | datetime2 | |
| ActivatedByUserId | uniqueidentifier? | |
| Outcome | nvarchar(30) | ROSC / Stabilised / Expired / FalseAlarm |
| Notes | nvarchar(1000) | |
| A | | |

`emerg_code_blue_events`

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| CodeBlueId | uniqueidentifier | **FK→ `emerg_code_blues`** (required) |
| EventType | nvarchar(30) | CPRStart / Compression / Shock / RhythmCheck / Medication / Intubation / ROSC / End |
| Detail | nvarchar(250) | |
| RecordedAt | datetime2 | |
| RecordedByUserId | uniqueidentifier? | |
| A | | |

**URLs that use these tables:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/CodeBlue/Index?arrivalId=` | `CodeBlueController.Index` | List + active timeline |
| `POST /EMERG/CodeBlue/Activate` | `Activate` | new header row |
| `POST /EMERG/CodeBlue/AddEvent` | `AddEvent` | append event |
| `POST /EMERG/CodeBlue/Close` | `Close` | set outcome + `ClosedAt` |
| `POST /EMERG/SeedEmergency/SeedCodeBlue` | seeder | |

## 1.15 `emerg_mass_casualties` — MCI activation

**Purpose:** Standalone — one row per Mass Casualty Incident activation (bus crash, fire, …). Tracks triage tag counts.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| MciCode | nvarchar(30) | display |
| IncidentType | nvarchar(30) | BusCrash / Fire / Flood / Industrial / Stampede / Other |
| ActivatedAt, DeactivatedAt | datetime2 | |
| ActivatedByUserId | uniqueidentifier? | |
| EstimatedCasualties, RedTags, YellowTags, GreenTags, BlackTags | int? | |
| Status | nvarchar(20) | Active / Standdown / Closed |
| Notes | nvarchar(2000) | |
| ChecklistJson | nvarchar(max) | freeform checklist state |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /EMERG/MassCasualty/Index` | `MassCasualtyController.Index` | UI screen |
| `POST /EMERG/SeedEmergency/SeedMassCasualty` | seeder | |

---

# 2. PAMS — Patient Admission Management System

This branch laid down the schema PAMS will run on once the ED hand-off lands. The pipeline shape:

```
pams_admission_requests ──► (Accept) ──► pcare_patient_admissions ──► pams_bed_allocations
        │                                          │
        │                                          ├─► pams_admission_checklist_items   (orientation, workup, gates)
        │                                          ├─► pams_financial_clearances
        │                                          ├─► pams_consultation_requests
        │                                          ├─► pams_risk_scores
        │                                          ├─► pams_charge_lines  (per PatientCostEstimation)
        │                                          └─► pams_cancellations
        │
        └─► (Wait) ──► pams_waiting_list_entries
```

Masters: `pams_bed_definitions`, `pams_nursing_care_plans` + `pams_nursing_care_plan_items`, plus the existing `pams_admission_types` / `pams_risk_predictors` / `pams_referral_hospitals` / `pams_cost_estimations`.

## 2.1 `pams_admission_requests` (entity: `PatientAdmissionRequest`)

**Purpose:** Front door of every admission. Filled out at OPD, ED, or planned-elective. A pipeline state moves it Pending → Accepted → (creates `PatientAdmission`) or → Rejected.

Key columns (selection):

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| Department, Doctor, AdmissionType, PatientName, Mobile, Email, BedType, AdmissionCategory, Priority, DietPreference, ProbableDiagnosis, ReasonForRequest, Remarks | strings | legacy text fields kept |
| AdmissionRequestOn | datetime2 | |
| StayLengthValue / StayLengthType | int + string | |
| AdvanceAmount, AmountCollectionType | money + string | |
| RequestStatus | string | legacy text (Approved / Pending / Rejected) |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| AdmissionTypeId | uniqueidentifier? | **FK→ `pams_admission_types`** |
| DepartmentId | uniqueidentifier? | **FK→ `geo_departments`** |
| EmergencyArrivalId | uniqueidentifier? | **FK→ `emerg_arrivals`** — set only when source is ED |
| Source | string | OPD / ED / Elective / Newborn / TransferIn / Direct |
| PipelineStatus | string | Pending / Accepted / Rejected — the field the new pipeline actually queries |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/PatientAdmissionRequest/Index` | list | |
| `GET /PAMS/PatientAdmissionRequest/AdmissionList` | active queue | |
| `GET POST /PAMS/PatientAdmissionRequest/Add` | new request | |
| `GET POST /PAMS/PatientAdmissionRequest/Edit/{id}` | update | |
| `GET /PAMS/PatientAdmissionRequest/Details/{id}` | view | |
| `POST /PAMS/PatientAdmissionRequest/Accept` | flips status, creates PatientAdmission | |
| `POST /PAMS/PatientAdmissionRequest/Reject` | with reason | |
| `GET /PAMS/PlannedAdmissions/Index` | filtered list | |
| `GET /PAMS/EmergencyAdmissions/Index?arrivalId=&patientId=` | ED-origin requests | |
| `POST /PAMS/EmergencyAdmissions/Accept` | accept + create admission | |
| `GET /PAMS/PamsDashboard/Index` | counts | |
| `GET /PAMS/PamsReports/Index?from&to` | aggregates | |
| `POST /PAMS/SeedPams/SeedAdmissionRequest` | seeder | |

## 2.2 `pams_bed_definitions` (entity: `BedDefinition`) — bed master

**Purpose:** What beds exist, what each bed costs, what kind of patient it serves. Updated this branch to add Guid FKs alongside the legacy text fields.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| Department, BedGender, BedStatus, BedClass, ServiceCenter, BedType, BedCategory, Unit, BedNumber | strings | legacy text |
| DepartmentId | uniqueidentifier? | **FK→ `geo_departments`** |
| RoomUnitId | uniqueidentifier? | **FK→ `facility_room_units`** — optional bind to a real physical bed |
| DailyCharge | decimal? | |
| IsolationCapable | bit | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/BedDefinition/Index` | list | |
| `GET POST /PAMS/BedDefinition/Add` | create | |
| `GET POST /PAMS/BedDefinition/Edit/{id}` | update | |
| `GET /PAMS/BedDefinition/Details/{id}` | view | |
| `POST /PAMS/SeedPams/SeedBedDefinition` | seeder | |

## 2.3 `pams_bed_allocations` (entity: `BedAllocation`)

**Purpose:** Track which bed an admitted patient is currently in, with history.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| RoomUnitId | uniqueidentifier? | **FK→ `facility_room_units`** |
| BedDefinitionId | uniqueidentifier? | **FK→ `pams_bed_definitions`** |
| AllocatedAt, VacatedAt | datetime2 | |
| Status | string | Active / Vacated / Transferred |
| Notes | string | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `POST /PAMS/AdmissionChecklist/AssignBed` | initial allocation | |
| `POST /PAMS/CurrentInpatients/Transfer` | new allocation + vacate previous | |
| `GET /PAMS/CurrentInpatients/Index` | reads current rows | |
| `POST /PAMS/WaitingList/Allocate` | promote from waiting list | |

## 2.4 `pams_admission_checklist_items` (entity: `AdmissionChecklistItem`)

**Purpose:** Generic per-stage checklist. Each row is one item the admission has to clear (Workup / Financial / Registration / AdmissionGate / Orientation). `ItemKey` values come from [PamsChecklistItemKeys.cs](../../../HMS.Common/Values/PamsChecklistItemKeys.cs).

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| PatientAdmissionRequestId | uniqueidentifier? | **FK→ `pams_admission_requests`** |
| Stage | string | Workup / Financial / Registration / AdmissionGate / Orientation |
| ItemKey, ItemLabel | strings | machine + display |
| IsCleared | bit | |
| ClearedAt | datetime2? | |
| ClearedByUserId | uniqueidentifier? | |
| IntValue | int? | for items like wristband-copies |
| Notes | string | |
| SortOrder | int | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/PreAdmissionWorkup/Index?admissionId=` | Workup stage | |
| `POST /PAMS/PreAdmissionWorkup/MarkCleared` | flips one item | |
| `GET /PAMS/AdmissionChecklist/Index?admissionId=` | AdmissionGate stage | |
| `POST /PAMS/AdmissionChecklist/MarkCleared` | | |
| `GET /PAMS/PatientOrientation/Index?admissionId=` | Orientation stage | |
| `POST /PAMS/PatientOrientation/MarkCleared` | | |
| `POST /PAMS/RegisterPatient/Submit` | writes registration items (wristband copies, identityVerified, …) | |
| `POST /PAMS/SeedPams/SeedAdmissionChecklist` | seeder | |

## 2.5 `pams_financial_clearances` (entity: `FinancialClearance`)

**Purpose:** Capture deposit / insurance / payment-mode so admission can pass the Financial gate.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| CapturedByUserId | uniqueidentifier? | |
| EstimateAmount, DepositAmount, InsuranceCoverage | decimal? | |
| PaymentMode | string | |
| Status | string | Pending / Cleared / Pending-Insurance / Waived |
| CapturedAt | datetime2? | |
| Notes | string | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/FinancialClearance/Index?admissionId=` | view | |
| `POST /PAMS/FinancialClearance/Capture` | save + flip Status | |
| `POST /PAMS/SeedPams/SeedFinancialClearance` | seeder | |

## 2.6 `pams_consultation_requests` (entity: `ConsultationRequest`)

**Purpose:** Inpatient consult requests (ward team asks another specialty to see the patient).

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| RequestingDoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| ConsultingDoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| Specialty | string | |
| Urgency | string | Routine / Urgent / Stat |
| Reason, Findings, Recommendation | string | |
| Status | string | Requested / Scheduled / Completed / Declined |
| RequestedAt, ScheduledAt, CompletedAt | datetime2 | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/Consultations/Index?admissionId=` | list | |
| `POST /PAMS/Consultations/NewRequest` | create | |
| `POST /PAMS/Consultations/Complete` | save findings + recommendation | |

## 2.7 `pams_nursing_care_plans` (existing) + `pams_nursing_care_plan_items` (new)

**Purpose:** Care-plan template tree — a plan has many items, each typed (`Problem` / `Outcome` / `Intervention` / `Instruction`) and optionally parented to another item. Also seed reference tables `NursingInstruction`, `ExpectedOutcome`, `NursingIntervention`, `PatientProblem` created by the same migration.

`pams_nursing_care_plan_items`

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| NursingCarePlanId | uniqueidentifier? | **FK→ `pams_nursing_care_plans`** |
| ItemType | string | Problem / Outcome / Intervention / Instruction |
| ParentItemId | uniqueidentifier? | **FK→ `pams_nursing_care_plan_items`** (self) |
| Text | string | |
| CanSelect | bit | |
| SortOrder | int | |
| A | | |

**URLs that use these tables:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/NursingCarePlan/Index` | list | |
| `GET /PAMS/NursingCarePlan/Details/{id}` | view tree | |
| `GET POST /PAMS/NursingCarePlan/Add` | create header | |
| `GET POST /PAMS/NursingCarePlan/Edit/{id}` | update | |
| `POST /PAMS/SeedPams/SeedNursingCarePlan` | seeder | |

## 2.8 `pams_charge_lines` (entity: `PatientChargeLine`)

**Purpose:** Itemized cost lines under a `PatientCostEstimation` and/or a `PatientAdmission`. Each line points to whichever master makes sense (medicine / procedure / service / bed).

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientCostEstimationId | uniqueidentifier? | **FK→ `pams_cost_estimations`** |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| PatientId | uniqueidentifier? | **FK→ `acare_patients`** |
| ChargeType | string | Bed / Drug / Pharmacy / Procedure / Service / Lab / Imaging |
| RoomUnitId | uniqueidentifier? | **FK→ `facility_room_units`** |
| MedicineInformationId | uniqueidentifier? | **FK→ `pcare_medicine_information`** |
| ProcedureId | uniqueidentifier? | **FK→ `pcare_procedures`** |
| MedicalServiceId | uniqueidentifier? | **FK→ `pcare_medical_services`** |
| ItemName | string | denormalized display |
| Quantity, UnitPrice, TotalAmount | int + decimal | |
| ChargeDate | datetime2 | |
| Notes | string | |
| A | | |

**URLs that use this table:**

Reads under `/PAMS/PatientCostEstimation/*` (CRUD already existed) and read paths on Active Admission / Reports. Written by `PamsServices` when a charge is added.

## 2.9 `pams_risk_scores` (entity: `RiskScore`)

**Purpose:** Recorded fall/pressure-ulcer/etc risk scores against an admission, using the existing `pams_risk_predictors` master.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| RiskPredictorId | uniqueidentifier? | **FK→ `pams_risk_predictors`** |
| Score | decimal? | |
| Category | string | computed band |
| RecordedAt | datetime2 | |
| Notes | string | |
| A | | |

Written by the workup screens; no dedicated controller.

## 2.10 `pams_waiting_list_entries` (entity: `WaitingListEntry`)

**Purpose:** Queue for when a request is accepted but no bed of the right class is free.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionRequestId | uniqueidentifier? | **FK→ `pams_admission_requests`** |
| RequiredBedClass | string | General / Semi-Private / Private / ICU / Isolation |
| ClinicalPriority | int? | 1 (highest) – 5 |
| JoinedAt, PromotedAt | datetime2 | |
| Status | string | Waiting / Promoted / Cancelled |
| Notes | string | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/WaitingList/Index` | list | |
| `POST /PAMS/WaitingList/Add` | enqueue | |
| `POST /PAMS/WaitingList/Allocate` | promote (creates BedAllocation, updates Status) | |
| `POST /PAMS/WaitingList/Cancel` | Status → Cancelled | |
| `POST /PAMS/SeedPams/SeedWaitingList` | seeder | |

## 2.11 `pams_cancellations` (entity: `AdmissionCancellation`)

**Purpose:** Audit of cancellations against either a request or an actual admission.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientAdmissionRequestId | uniqueidentifier? | **FK→ `pams_admission_requests`** |
| PatientAdmissionId | uniqueidentifier? | **FK→ `pcare_patient_admissions`** |
| Reason | string | NoShow / Clinical / Financial / Personal |
| ReasonDetail | string | |
| RefundIssued | bit | |
| RefundAmount | decimal? | |
| CancelledAt | datetime2 | |
| CancelledByUserId | uniqueidentifier? | |
| A | | |

**URLs that use this table:**

| URL | Action | What it does |
|-----|--------|--------------|
| `GET /PAMS/PamsCancellations/Index?reason=` | filtered list | |
| `POST /PAMS/PamsCancellations/New` | create | |
| `POST /PAMS/SeedPams/SeedCancellation` | seeder | |

## 2.12 `pams_admission_vitals` *(routed through PCARE vitals)* and other auxiliary

- `GET /PAMS/AdmissionVitals/Index?admissionId=` and `POST /PAMS/AdmissionVitals/Record` reuse the existing PCARE `pcare_patient_vitals` table — no new table on this branch for vitals.
- `GET /PAMS/RegisterPatient/Index|Search|Get|QuickCreate|Submit` and `POST /PAMS/CurrentInpatients/Discharge|Transfer` operate on existing `acare_patients` + `pcare_patient_admissions` + the new PAMS rows above.
- `pams_cost_estimations` (existing) gained a Guid FK `PatientFkId → acare_patients` and `PatientAdmissionId → pcare_patient_admissions` alongside the legacy int `PatientId`.

---

# 3. PCARE — Nurse Quick Entry

```
pcare_nurse_quick_entries
        │ (parent id back-referenced from child rows)
        ├─► pcare_patient_vitals.NurseQuickEntryId
        ├─► pcare_patient_diseases.NurseQuickEntryId
        └─► pcare_patient_complaints.NurseQuickEntryId
```

## 3.1 `pcare_nurse_quick_entries` (entity: `NurseQuickEntry`)

**Purpose:** A nurse can capture vitals + complaints + diseases on one screen for a patient (optionally tied to an appointment). The header row groups everything so the children can be displayed together.

| Column | Type | Notes |
|--------|------|-------|
| Id | uniqueidentifier PK | |
| PatientId | uniqueidentifier | **FK→ `acare_patients`** **Cascade** |
| AppointmentId | uniqueidentifier? | **FK→ `acare_appointments`** |
| DoctorId | uniqueidentifier? | **FK→ `acare_doctors`** |
| NurseId | uniqueidentifier? | |
| ComplaintRemarks, DiseaseRemarks | nvarchar(max) | header-level notes |
| A | | |

## 3.2 New columns on existing PCARE tables

The migration adds **nullable** `NurseQuickEntryId` columns (per the project rule that new columns on existing tables must be nullable) to:

- `pcare_patient_vitals.NurseQuickEntryId`
- `pcare_patient_diseases.NurseQuickEntryId`
- `pcare_patient_complaints.NurseQuickEntryId`

Each is **FK→ `pcare_nurse_quick_entries`**. When the entry is created the children inherit this id; when displayed under "Nurse Quick Entry", the children are queried by it.

**URLs that use this table:**

`NurseQuickEntryService` is registered in [Startup.cs](../../../HMS.Web/Startup.cs) and consumed from existing PCARE screens (Patient Chart, Quick Entry). Inspect [HMS.Web/Areas/PCARE/Views/Prescription/QuickEntry.cshtml](../../../HMS.Web/Areas/PCARE/Views/Prescription/QuickEntry.cshtml) for the front-end flow.

---

# 4. Foreign-key summary (what links to what)

```
acare_patients  ◄── EmergencyArrival, AmbulanceCall, TriageAssessment, BayAssignment,
                    EdOrder, EdReassessment, EdDisposition, CodeBlue, EmergencyPatient,
                    PatientAdmissionRequest, FinancialClearance, ConsultationRequest,
                    PatientChargeLine, PatientCostEstimation, NurseQuickEntry

acare_doctors   ◄── EmergencyArrival, BayAssignment, EdOrder, EdDisposition,
                    PatientAdmissionRequest, ConsultationRequest (requesting + consulting),
                    NurseQuickEntry

acare_appointments ◄── NurseQuickEntry

facility_rooms     ◄── Bay, BayAssignment, EmergencyArrival, EmergencyPatient
facility_room_units◄── BedDefinition, BedAllocation, PatientChargeLine

emerg_ambulances           ◄── AmbulanceCall
emerg_arrivals             ◄── AmbulanceCall (reserved/linked), TriageAssessment,
                                BayAssignment, EmergencyPatient, EdOrder, EdReassessment,
                                EdDisposition, CodeBlue, PatientAdmissionRequest
emerg_bays                 ◄── BayAssignment, EmergencyArrival, EmergencyPatient,
                                AmbulanceCall (reserved), EdOrder, CodeBlue, TriageAssessment
emerg_triage_categories    ◄── EmergencyArrival, TriageAssessment
emerg_triage_assessments   ◄── TriageVital (Cascade), BayAssignment, EmergencyPatient,
                                EdReassessment (original + new)
emerg_dispositions         ◄── EmergencyAdmit
emerg_bay_assignments      ◄── EdDisposition
emerg_code_blues           ◄── CodeBlueEvent (required)

pcare_patient_admissions   ◄── EmergencyAdmit, BedAllocation, AdmissionChecklistItem,
                                FinancialClearance, ConsultationRequest, RiskScore,
                                PatientChargeLine, AdmissionCancellation, PatientCostEstimation
pcare_VitalSign            ◄── TriageVital
pcare_medicine_information ◄── PatientChargeLine
pcare_procedures           ◄── PatientChargeLine
pcare_medical_services     ◄── PatientChargeLine
pcare_patient_vitals       ◄── (NurseQuickEntryId added)
pcare_patient_diseases     ◄── (NurseQuickEntryId added)
pcare_patient_complaints   ◄── (NurseQuickEntryId added)

pams_admission_types       ◄── PatientAdmissionRequest
pams_risk_predictors       ◄── RiskScore
pams_admission_requests    ◄── AdmissionChecklistItem, WaitingListEntry,
                                AdmissionCancellation
pams_bed_definitions       ◄── BedAllocation
pams_cost_estimations      ◄── PatientChargeLine
pams_nursing_care_plans    ◄── NursingCarePlanItem
pams_nursing_care_plan_items ◄── NursingCarePlanItem (self, ParentItemId)
```

All FKs use `ReferentialAction.Restrict` except:

- `TriageVital → TriageAssessment` is **Cascade** (vitals deleted with their assessment).
- `CodeBlueEvent → CodeBlue` is required (cascade by EF default for required FK).
- `NurseQuickEntry → Patient` is **Cascade**.

---

# 5. Audit columns (on every table above)

| Column | Type |
|--------|------|
| Created | datetime2 |
| LastModified | datetime2? |
| CreatedBy | uniqueidentifier? |
| LastModifiedBy | uniqueidentifier? |
| IsActive | bit |
| IsDeleted | bit (soft-delete flag — repos filter `IsDeleted = false` by default) |

Inherited from `AuditableEntity`. Set by the auditing interceptor wired in `ApplicationDbContext`.
