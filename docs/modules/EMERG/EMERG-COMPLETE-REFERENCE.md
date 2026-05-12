# EMERG — Complete Reference Document
## Emergency Department Module

**Project:** HMS (Hospital Management System)
**Stack:** .NET 8 MVC · EF Core 8 · SQL Server · Autofac · Serilog · Identity
**Document version:** 2026-05-12
**Branch:** feat/705-emergency-and-admission-l2 (L2 features bundled)
**Audience:** ER Reception, Triage Nurse, Charge Nurse, ER Doctor, Admission Officer, Developers, QA
**Purpose:** Single source of truth for the EMERG area — schema, business logic, user journey, troubleshooting. If any bug appears in arrival/triage/disposition flow, this document points to the entity, controller, view, or column to inspect.

---

## Table of Contents

1.  [Module Overview & Boundaries](#1-module-overview--boundaries)
2.  [Database Schema — Full Entity Inventory](#2-database-schema--full-entity-inventory)
3.  [ER Diagram (Text)](#3-er-diagram-text)
4.  [Enums & Status Machines](#4-enums--status-machines)
5.  [Controllers — Every Action Surface](#5-controllers--every-action-surface)
6.  [Models, Services & Repositories Map](#6-models-services--repositories-map)
7.  [Views — Page-by-Page Inventory](#7-views--page-by-page-inventory)
8.  [Business Logic — End-to-End Flows](#8-business-logic--end-to-end-flows)
9.  [ESI v4 Triage Algorithm](#9-esi-v4-triage-algorithm)
10. [Code Blue Lifecycle](#10-code-blue-lifecycle)
11. [Disposition Decisions (Exit Paths)](#11-disposition-decisions-exit-paths)
12. [Mass Casualty Incident (MCI)](#12-mass-casualty-incident-mci)
13. [Cross-module Integration (PAMS, PCARE, ACARE, FACILITY)](#13-cross-module-integration-pams-pcare-acare-facility)
14. [User Journey (Step-by-Step, by Role)](#14-user-journey-step-by-step-by-role)
15. [Bug-Finder Tree — Common Issues & Where to Look](#15-bug-finder-tree--common-issues--where-to-look)
16. [Glossary](#16-glossary)

---

## 1. Module Overview & Boundaries

**EMERG = Emergency Department** — owns the entire ED patient journey from arrival → triage → bay assignment → orders → disposition. Every ED patient gets exactly **one** `EmergencyArrival` row (the central spine).

**Owned by EMERG:**
- Ambulance fleet + dispatch (pre-arrival)
- Patient arrival registration (`EmergencyArrival`)
- ESI v4 triage (`TriageAssessment` + `TriageVital`)
- Bay/Zone management (`Bay`, `BayAssignment`)
- Waiting room queue
- ED orders (Labs/Imaging/Meds/Procedures/Consults — `EdOrder`)
- Reassessment (`EdReassessment`)
- Code Blue activation + event log (`CodeBlue`, `CodeBlueEvent`)
- Disposition decision (`EdDisposition` — discharge/admit/transfer/LAMA/expired)
- ER → PAMS admission handoff (`EmergencyAdmit`)
- Mass Casualty Incident mode (`MassCasualty` + MCI tags)

**Not owned by EMERG:**
- Patient master, Doctor master → **ACARE**
- Room master → **FACILITY**
- Vital sign master → **PCARE** (`VitalSign`)
- Admission workflow stages → **PAMS**
- Lab result entry → **LIS**

URL prefix: `/EMERG/{controller}/{action}` · Table prefix: `emerg_<snake_case>`.

**Design philosophy:** *Independent pages, soft-redirect via TempData banners.* No hard auto-redirect except for life-saving Code Blue / ESI-1 / Resus flow.

---

## 2. Database Schema — Full Entity Inventory

All inherit `AuditableEntity` (Guid Id + audit fields + IsActive + IsDeleted).

### 2.1 `emerg_arrivals` — **EmergencyArrival** (central spine)

| Column | Type | Notes |
|---|---|---|
| ArrivalNumber | string(30) | **UNIQUE** — `ARR-yyyy-NNNNN` auto-generated |
| ArrivalTime | DateTime | auto on insert |
| PatientId | Guid? | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BayId | Guid? | → `emerg_bays` |
| RoomId | Guid? | → `facility_rooms` |
| RoomNumber | string(50) | denormalized |
| TriageCategoryId | Guid? | → `emerg_triage_categories` |
| ArrivalMode | string(20) | WalkIn / Ambulance / Police / Referral |
| ChiefComplaint | string(250) | — |
| EsiLevel | int? | 1-5 |
| BayCode | string(20) | denormalized |
| Status | string(20) | state machine — see §4 |
| IsMlc | bool | police / legal case |
| IsResus | bool | resuscitation flag (drives Code Blue auto) |
| Notes | string(500) | — |
| MassCasualtyId | Guid? | → `emerg_mass_casualties` |
| MciTag | string(10) | START tag: Red / Yellow / Green / Black |

### 2.2 `emerg_triage_assessments` — **TriageAssessment**

| Column | Type | Notes |
|---|---|---|
| ArrivalId | Guid? | → `emerg_arrivals` |
| PatientId | Guid? | → `acare_patients` (denorm) |
| BayId | Guid? | → `emerg_bays` |
| TriagedByUserId | Guid? | — |
| PatientName | string(150) | snapshot |
| Mrn | string(30) | snapshot |
| Age | int? | snapshot |
| Gender | string(10) | snapshot |
| ChiefComplaint | string(250) | — |
| EsiLevel | int? | 1-5 |
| TriageCategoryId | Guid? | → `emerg_triage_categories` |
| PainScore | int? | 0-10 |
| TriagedByName | string(100) | denorm |
| TriagedAt | DateTime | — |
| Status | string(30) | Waiting / Called / InTreatment / Completed |
| TokenNumber | string(20) | queue token (e.g., T-001) |
| BayCode | string(20) | denorm |
| SentTo | string(50) | "Bay R1" / "Observation" |
| CalledAt | DateTime? | when nurse called the patient |
| Notes | string(500) | — |
Children: `TriageVital` collection.

### 2.3 `emerg_triage_vitals` — **TriageVital**

| Column | Type | Notes |
|---|---|---|
| TriageAssessmentId | Guid Required | → `emerg_triage_assessments` |
| VitalSignId | Guid Required | → `pcare_vital_signs` (shared master with PCARE) |
| Value | string(50) | "120/80", "98.6", "92%" |

### 2.4 `emerg_triage_categories` — **TriageCategory** (ESI master)

| Column | Type | Notes |
|---|---|---|
| Name | string | "Level 1 — Resuscitation" |
| Color | string | Red / Orange / Yellow / Green / Blue |
| TimeToTreat | string | "Immediate" / "10 Minutes" |
| TimeUnit | string | Minutes / Hours / Immediate |
| Level | int? | 1-5 (nullable for legacy) |

### 2.5 `emerg_bays` — **Bay**

| Column | Type | Notes |
|---|---|---|
| Code | string(20) Required | "R1", "G2", "O3" |
| ZoneType | string(20) Required | Resus / General / Observation |
| RoomId | Guid? | → `facility_rooms` |
| RoomNumber | string(50) | denorm |
| Status | string(20) Required | Available / Occupied / Cleaning / Maintenance |
| SortOrder | int | — |
| Notes | string(250) | — |

### 2.6 `emerg_bay_assignments` — **BayAssignment**

| Column | Type | Notes |
|---|---|---|
| BayId | Guid Required | → `emerg_bays` |
| RoomId | Guid? | → `facility_rooms` |
| PatientId | Guid? | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| EmergencyArrivalId | Guid? | → `emerg_arrivals` |
| TriageAssessmentId | Guid? | → `emerg_triage_assessments` |
| AssignedByUserId | Guid? | — |
| PatientName, Mrn, Age, Gender, Complaint, Doctor, AssignedBy | snapshots | — |
| EsiLevel | int? | cached |
| AssignedAt | DateTime | — |
| VacatedAt | DateTime? | when patient left bay |
| Action | string(20) Required | Assignment / Reassignment / Release |

### 2.7 `emerg_ed_orders` — **EdOrder**

| Column | Type | Notes |
|---|---|---|
| EmergencyArrivalId | Guid? | → `emerg_arrivals` |
| PatientId | Guid? | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BayId | Guid? | → `emerg_bays` |
| OrderType | string(20) Required | Lab / Imaging / Med / Procedure / O2 / IV / Consult |
| OrderSet | string(50) | Sepsis / ChestPain / Stroke / Trauma / Asthma (null if free order) |
| OrderDetail | string(500) | — |
| Status | string(20) | Ordered / Pending / Completed / Cancelled |
| OrderedAt | DateTime | — |
| CompletedAt | DateTime? | — |
| Notes | string(500) | — |

### 2.8 `emerg_reassessments` — **EdReassessment**

| Column | Type | Notes |
|---|---|---|
| EmergencyArrivalId | Guid? | → `emerg_arrivals` |
| OriginalTriageAssessmentId | Guid? | → `emerg_triage_assessments` |
| NewTriageAssessmentId | Guid? | → `emerg_triage_assessments` |
| PatientId | Guid? | → `acare_patients` |
| ReassessedByUserId | Guid? | — |
| OriginalEsi / NewEsi | int? | — |
| TriggerReason | string(60) | Routine / PatientWorsening / WaitTimeSLA / FamilyRequest |
| ReassessedAt | DateTime | — |
| Notes | string(500) | — |

### 2.9 `emerg_code_blues` — **CodeBlue**

| Column | Type | Notes |
|---|---|---|
| CodeNumber | string(30) Required | auto-generated |
| EmergencyArrivalId | Guid? | → `emerg_arrivals` |
| PatientId | Guid? | → `acare_patients` |
| BayId | Guid? | → `emerg_bays` |
| CodeType | string(20) Required | CodeBlue / Trauma / STEMI / Stroke / Sepsis |
| ActivatedAt | DateTime | — |
| ActivatedByUserId | Guid? | — |
| ClosedAt | DateTime? | — |
| Outcome | string(30) | ROSC / Stabilised / Expired / FalseAlarm |
| Notes | string(1000) | — |
Children: `CodeBlueEvent` collection.

### 2.10 `emerg_code_blue_events` — **CodeBlueEvent**

| Column | Type | Notes |
|---|---|---|
| CodeBlueId | Guid Required | → `emerg_code_blues` |
| EventType | string(30) Required | CPRStart / Compression / Shock / RhythmCheck / Medication / Intubation / ROSC / End |
| Detail | string(250) | — |
| RecordedAt | DateTime | — |
| RecordedByUserId | Guid? | — |

### 2.11 `emerg_dispositions` — **EdDisposition**

| Column | Type | Notes |
|---|---|---|
| EmergencyArrivalId | Guid? | → `emerg_arrivals` |
| PatientId | Guid? | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` |
| BayAssignmentId | Guid? | → `emerg_bay_assignments` |
| Decision | string(20) Required | AdmitICU / AdmitWard / Discharge / Observe / OR / Transfer / LAMA / Expired |
| Specialty | string(50) | target specialty for admit |
| PreliminaryDiagnosis | string(500) | — |
| HandoffNotes | string(1000) | — |
| LamaReason | string(200) | — |
| RiskAcknowledged | bool | — |
| RiskSignedBy / RiskSignedRelation | string | — |
| RiskSignedAt | DateTime? | — |
| IsAbsconded | bool | — |
| PrescriptionText | string(2000) | discharge Rx |
| DischargeAdvice | string(1000) | — |
| FollowUpDate | DateTime? | — |
| DecisionAt | DateTime | — |

### 2.12 `emerg_admits` — **EmergencyAdmit** (ER→PAMS bridge)

| Column | Type | Notes |
|---|---|---|
| EdDispositionId | Guid? | → `emerg_dispositions` |
| PatientAdmissionId | Guid? | → `pcare_patient_admissions` |
| BedWaitMinutes | int? | KPI metric |
| EdHoldMinutes | int? | KPI metric |
| RequestedAt | DateTime | — |
| TransferredAt | DateTime? | — |

### 2.13 `emerg_emergency_patients` — **EmergencyPatient** (doctor board)

Denormalized doctor board view. Created on first doctor open. Fields: PatientId?, ArrivalId?, TriageAssessmentId?, BayId?, RoomId?, RoomNumber, DoctorId?, Name, Mrn, BayCode, DoctorName, Triage, Status, CurrentState, EsiLevel?, Lab, RAD, Procedure (summary), LabOrderCount, RadOrderCount, ProcedureCount, AdmittedAt?, DischargedAt?

### 2.14 `emerg_ambulances` — **Ambulance**

| Column | Type | Notes |
|---|---|---|
| Code | string(20) Required | — |
| RegistrationNumber | string(30) | plate |
| Type | string(10) Required | BLS / ALS / Transport |
| DriverEmployeeId | Guid? | — |
| DriverName, DriverPhone, Crew | string | — |
| DriverAge | int? | range 18-100 |
| Status | string(20) Required | Available / Dispatched / OnScene / Inbound |
| CurrentLocation | string(150) | — |
| Latitude, Longitude | double? | GPS |

### 2.15 `emerg_ambulance_calls` — **AmbulanceCall**

| Column | Type | Notes |
|---|---|---|
| CallNumber | string(30) Required | — |
| CallTime | DateTime | — |
| Caller, Location | string | — |
| Latitude, Longitude | double? | — |
| Complaint | string(250) | — |
| AmbulanceId | Guid? | → `emerg_ambulances` |
| PatientId | Guid? | → `acare_patients` |
| PatientName | string(150) | denorm |
| ResponseTimeMinutes | int? | — |
| OnSceneTime, EdArrivedTime | DateTime? | — |
| EtaMinutes | int? | — |
| Outcome | string(30) | Transported / Refused / Cancelled |
| EdNotified | bool | pre-arrival notification |
| ReservedBayId | Guid? | → `emerg_bays` |
| EmergencyArrivalId | Guid? | → `emerg_arrivals` (after arrival) |
| DispatchedAt | DateTime? | — |
| Status | string(20) | Dispatched / Inbound / Arrived |

### 2.16 `emerg_mass_casualties` — **MassCasualty** (MCI)

| Column | Type | Notes |
|---|---|---|
| MciCode | string(30) Required | incident ID |
| IncidentType | string(30) Required | BusCrash / Fire / Flood / Industrial / Stampede / Other |
| ActivatedAt / DeactivatedAt | DateTime / DateTime? | — |
| ActivatedByUserId | Guid? | — |
| EstimatedCasualties | int? | — |
| RedTags / YellowTags / GreenTags / BlackTags | int? | START triage counts |
| Status | string(20) | Active / Standdown / Closed |
| Notes | string(2000) | — |
| ChecklistJson | nvarchar(max) | JSON state machine |

### 2.17 NotMapped Query Objects
`AmbulanceQuery`, `AmbulanceCallQuery` — filter DTOs for list pages.

---

## 3. ER Diagram (Text)

```
                  PATIENT JOURNEY THROUGH EMERG
─────────────────────────────────────────────────────────────────

        emerg_ambulance_calls  (pre-arrival, optional)
                 │
                 │ EmergencyArrivalId
                 ▼
   ┌──────────────────────────────────────────────┐
   │             emerg_arrivals                   │   ← UNIQUE: ArrivalNumber
   │ (central spine, exactly one per ED visit)    │
   └────┬───────┬──────┬────────┬─────────┬───────┘
        │       │      │        │         │
        │       │      │        │         │
        ▼       ▼      ▼        ▼         ▼
   triage  bay_assign emergency_patients ed_orders reassessments
   _assess │   │      (doctor board)    │           │
   │       │   │                        │           │
   │   emerg_bays                       │           │
   │   (master)                         │           │
   │                                    │           │
   triage_vitals                        ▼           ▼
   │                                code_blues  dispositions
   pcare_vital_signs   ◄──────┐         │              │
   (shared master)            │         ▼              │
                              │   code_blue_events     │
                              │                        │
                              └────────────────────────┤
                                                       ▼
                                              emerg_admits
                                                       │
                                                       ▼
                                       pcare_patient_admissions (PAMS workflow takes over)

  Master / cross-area:
   emerg_triage_categories ─── (ESI level master)
   emerg_mass_casualties   ─── (MCI tagging)
   emerg_ambulances        ─── (fleet)
   facility_rooms          ─── (BayId → RoomId optional)
   acare_patients          ─── (PatientId everywhere)
   acare_doctors           ─── (DoctorId everywhere)
```

### Key FK Map per Entity

```
EmergencyArrival       ──► Patient, Doctor, Bay, Room, TriageCategory, MassCasualty
TriageAssessment       ──► Arrival, Patient, Bay, TriageCategory; children TriageVital
TriageVital            ──► TriageAssessment, VitalSign (PCARE)
BayAssignment          ──► Bay(Req), Room, Patient, Doctor, Arrival, TriageAssessment
EdOrder                ──► Arrival, Patient, Doctor, Bay
EdReassessment         ──► Arrival, OriginalTriage, NewTriage, Patient
CodeBlue               ──► Arrival, Patient, Bay; children CodeBlueEvent
EdDisposition          ──► Arrival, Patient, Doctor, BayAssignment
EmergencyAdmit         ──► EdDisposition, PatientAdmission (PCARE)
AmbulanceCall          ──► Ambulance, Patient, ReservedBay, Arrival
EmergencyPatient       ──► Patient, Arrival, TriageAssessment, Bay, Room, Doctor
```

---

## 4. Enums & Status Machines

### 4.1 `EnumEmergencyArrivalStatus`

| Value | Display |
|---|---|
| AwaitingTriage | "Awaiting Triage" |
| Triaged | Triaged |
| Waiting | Waiting |
| InBay | InBay |
| InTreatment | "In Treatment" |
| Observation | Observation |
| Admitted | Admitted |
| Discharged | Discharged |
| Transferred | Transferred |
| LAMA | LAMA |
| Expired | Expired |
| Dispositioned | Dispositioned |

Extension methods: `ToValue()` (display), `Parse(string)` (case-insensitive).

### 4.2 EmergencyArrival.Status — State Machine

```
                 register
   (none) ─────────────────► AwaitingTriage
                                  │
                                  │ triage saved
                                  ▼
                              Triaged ─────►  Waiting
                                  │              │
                                  │              │ call next
                                  ▼              ▼
                                InBay ◄──────────┘
                                  │
                                  │ doctor sees
                                  ▼
                              InTreatment ─► Observation ─► (loop reassess)
                                  │
                                  │ disposition
                                  ▼
                              Dispositioned
                              ┌──┬──┬──┬──┐
                              │  │  │  │  │
                              ▼  ▼  ▼  ▼  ▼
                       Admitted Discharged Transferred LAMA Expired
                              │
                              │ (Admit only)
                              ▼
                       PAMS PatientAdmissionRequest (Source="ED")
```

### 4.3 TriageAssessment.Status

`Waiting → Called → InTreatment → Completed`

### 4.4 Bay.Status

`Available → Occupied → Cleaning → Available` (cycle); `Maintenance` is a side state.

### 4.5 CodeBlue Outcome

`(open) → ROSC | Stabilised | Expired | FalseAlarm` (close).

### 4.6 EdDisposition.Decision (8 exits)

`AdmitICU` · `AdmitWard` · `Discharge` · `Observe` · `OR` · `Transfer` · `LAMA` · `Expired`

---

## 5. Controllers — Every Action Surface

All under `HMS.Web/Areas/EMERG/Controllers/`.

### 5.1 PatientArrivalController

| Action | Method | Purpose |
|---|---|---|
| `Index(mode, esi, status, search, date, ambulanceCallId)` | GET | list arrivals + filters; pre-fill from ambulance if linked |
| `RegisterArrival(...)` | POST | new/existing patient → insert `EmergencyArrival`; ESI-1/Resus → BayAssignment, ESI-2 → Triage, else stay |
| `EditArrival(...)` | POST | update arrival |
| `DeleteArrival(id)` | POST | soft delete |
| `UpdateStatus(id, status)` | POST | state change |
| `GetPatientById(id)` | GET JSON | autocomplete |
| `SearchPatientByMobile(mobile)` | GET JSON | mobile lookup |

### 5.2 TriageAssessmentController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId, open, esi, status, triagedBy, search, date)` | GET | triage list + assessments + filter state |
| `AddTriage(arrivalId, esiLevel, triageCategoryId, painScore, triagedByName, status, chiefComplaint, vitalSignIds[], vitalValues[])` | POST | save assessment + vitals; routes by ESI + abnormal-vital check |
| `GetById(id)` | POST JSON | load |
| `Delete(id)` | POST JSON | — |
| `UpdateStatus(id, status)` | POST JSON | — |
Key internal: `HasAbnormalVitalsAsync()` — ESI v4 thresholds (§9).

### 5.3 WaitingRoomController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId)` | GET | ESI-sorted FIFO board |
| `CallNext(sentTo)` | POST | call top of queue → BayAssignment |
| `Call(id, sentTo)` | POST JSON | call a specific patient |

### 5.4 BayAssignmentController

| Action | Method | Purpose |
|---|---|---|
| `Index` | GET | bay grid |
| `Assign(...)` | POST | insert `BayAssignment` → Status InBay; auto Code Blue if resus |
| `Release(id)` | POST | VacatedAt = now |

### 5.5 EmergencyPatientController

| Action | Method | Purpose |
|---|---|---|
| `Index` | GET | doctor board (all in-bay) |
| `Add / Edit / Details` | GET/POST | board CRUD (mostly auto-created) |

### 5.6 EdOrdersController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId, status, priority, patient)` | GET | order list |
| `AddOrder(arrivalId, patientId, doctorId, bayId, orderType, orderSet, orderDetail, status, notes)` | POST | place order |
| `Delete(id, arrivalId)` | POST JSON | — |
| `ProceedToDisposition(arrivalId)` | redirect | → EdDisposition |

### 5.7 ReassessmentController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId)` | GET | list + waiting board |
| `Reassess(arrivalId, originalTriageId, newEsi, triggerReason, notes)` | POST | new triage; ESI-1 → CodeBlue, ESI-2 escalated → BayAssignment |

### 5.8 EdDispositionController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId)` | GET | disposition list + current per arrival |
| `RecordDecision(...)` | POST | idempotent (replace if exists); Admit → cross-write PAMS request |

### 5.9 CodeBlueController

| Action | Method | Purpose |
|---|---|---|
| `Index(arrivalId)` | GET | active codes + timeline; auto-activate if ESI-1/Resus |
| `Activate(arrivalId, codeType, notes)` | POST | manual activation |
| `AddEvent(codeBlueId, eventType, detail, arrivalId)` | POST | log CPR step |
| `Close(id, outcome, arrivalId)` | POST | ROSC/Stabilised → EdDisposition, Expired → close |

### 5.10 Other Controllers
- **AmbulanceController** — fleet + calls + Dispatch / OnScene / Inbound / Arrived actions
- **EmergencyAdmitController** — pending PAMS handoffs
- **EmergencyCensusController** — live occupancy
- **EmergencyDashboardController** — KPI dashboard
- **EmergencyReportsController** — historical reports
- **TriageCategoryController** — ESI master CRUD
- **MassCasualtyController** — MCI activation / standdown
- **SeedEmergencyController** — demo data

---

## 6. Models, Services & Repositories Map

### 6.1 Page Models (`HMS.Web/Areas/EMERG/Models/`)
- `EmergencyArrivalModel` / `PatientArrivalPageModel`
- `TriageAssessmentModel` / `TriageAssessmentPageModel`
- `BayModel` / `BayAssignmentModel`
- `CodeBlueModel` / `CodeBluePageModel`
- `EdDispositionModel` / `EdDispositionPageModel`
- `EdOrdersPageModel`
- `ReassessmentPageModel`
- `AmbulanceModel`
- `EmergencyReportsModel`, `EmergencyCensusModel`, `EmergencyDashboardModel`

### 6.2 Services (`HMS.Services/Areas/EMERG/`)

| Interface | Implementation | Key methods |
|---|---|---|
| `IEmergencyArrivalService` | `EmergencyArrivalService` | GetById, GetWithRelations, Add (auto ArrivalNumber + Status + ArrivalTime), Update, Delete, GetTodayList, GetRecent |
| `ITriageAssessmentService` | `TriageAssessmentService` | Add(entity, vitals), Update(entity, vitals), GetWaitingList, GetRecentlyCalled, Call(id, sentTo, user), UpdateStatus |
| `IEdDispositionService` | `EdDispositionService` | GetByArrival, Add (auto DecisionAt), Delete, GetRecent |
| `ICodeBlueService` | `CodeBlueService` | Activate (auto CodeNumber + ActivatedAt), AddEvent, Close(id, outcome), GetActiveList |
| `IEdReassessmentService` | `EdReassessmentService` | Add, GetRecent |
| `IEdOrderService` | `EdOrderService` | Add, GetByArrival, GetRecent, Delete |
| `IEmergencyAdmitService` | `EmergencyAdmitService` | GetPendingList, GetRecent |
| `ITriageCategoryService` | `TriageCategoryService` | GetAll |
| `IBayService` | `BayService` | — |
| `IBayAssignmentService` | `BayAssignmentService` | — |
| `IAmbulanceService` | `AmbulanceService` | — |
| `IAmbulanceCallService` | `AmbulanceCallService` | — |
| `IMassCasualtyService` | `MassCasualtyService` | — |
| `IEmergencyPatientService` | `EmergencyPatientService` | — |

### 6.3 Repositories (`HMS.Repository/Areas/EMERG/`)

Paired pattern + UoW:
- `IEmergencyArrivalRepository` — `GetTodayListAsync()`, `GetRecentAsync()`, `GetWithRelationsAsync()`, **`GenerateNextArrivalNumberAsync()`** (`ARR-yyyy-NNNNN`)
- `ITriageAssessmentRepository` — `GetWaitingListAsync()`, `GetRecentlyCalledAsync()`, `GenerateNextTokenAsync()` (e.g., T-001)
- `ITriageVitalRepository` — `DeleteByAssessmentAsync(id)` (used on edit-reassess)
- `ICodeBlueRepository` — `GetActiveListAsync()`, `GenerateNextCodeNumberAsync()`
- `ICodeBlueEventRepository`
- `IEdDispositionRepository`, `IEdOrderRepository`, `IEdReassessmentRepository`
- `IBayRepository`, `IBayAssignmentRepository`, `IAmbulanceRepository`, `IAmbulanceCallRepository`, `IEmergencyAdmitRepository`, `IMassCasualtyRepository`, `IEmergencyPatientRepository`, `ITriageCategoryRepository`

UoWs:
- `IEmergencyArrivalUnitOfWork`
- `ITriageAssessmentUnitOfWork` (assessments + vitals)
- `ICodeBlueUnitOfWork` (codes + events)
- `IEmergencyWorkflowUnitOfWork` (dispositions + orders + reassessments)

---

## 7. Views — Page-by-Page Inventory

| Path | Purpose |
|---|---|
| `PatientArrival/Index.cshtml` | arrival log + register modal + filters |
| `TriageAssessment/Index.cshtml` | triage queue + add modal (vitals grid + pain) + token |
| `WaitingRoom/Index.cshtml` | live ESI-sorted board + Call Next |
| `BayAssignment/Index.cshtml` | bay grid (status colors) + assign modal |
| `EmergencyPatient/Index.cshtml` (+ Add/Edit/Details) | doctor patient board |
| `EdOrders/Index.cshtml` | orders list + Place Order modal + order-set buttons |
| `Reassessment/Index.cshtml` | reassessment list + waiting board + Reassess modal |
| `EdDisposition/Index.cshtml` | disposition list + Record Decision modal (9 decisions, LAMA consent, discharge Rx) |
| `CodeBlue/Index.cshtml` | active codes + timeline + Add Event modal |
| `EmergencyAdmit/Index.cshtml` | pending PAMS handoffs |
| `Ambulance/Index.cshtml` (+ _AmbulanceModal / _DispatchModal / _TrackModal) | fleet & calls |
| `TriageCategory/Index|Add|Edit.cshtml` | ESI master CRUD |
| `MassCasualty/Index.cshtml` | MCI activation |
| `EmergencyDashboard/Index.cshtml` | KPI live |
| `EmergencyCensus/Index.cshtml` | occupancy |
| `EmergencyReports/Index.cshtml` | reports |
| `SeedEmergency/Index.cshtml` | demo seed |
| `Shared/_ArrivalPatientBanner.cshtml` | shared patient card |

---

## 8. Business Logic — End-to-End Flows

### 8.1 Normal Flow (ESI 2-5)

```
Reception:  PatientArrival/RegisterArrival
            → INSERT emerg_arrivals (Status="AwaitingTriage")
            → ESI-2  → redirect Triage
            → ESI-3/4/5/null → stay, TempData "Open Triage →"

Triage:     TriageAssessment/AddTriage
            → INSERT emerg_triage_assessments + N × emerg_triage_vitals
            → ESI-2 OR (ESI-3 + abnormal vital) → redirect BayAssignment
            → ESI-3 normal / 4 / 5 → redirect WaitingRoom

Wait Room:  WaitingRoom/CallNext
            → UPDATE triage Status=Called, SentTo
            → redirect BayAssignment

Bay:        BayAssignment/Assign
            → INSERT emerg_bay_assignments (Action="Assignment")
            → UPDATE emerg_bays.Status=Occupied
            → UPDATE arrivals.Status=InBay
            → redirect EmergencyPatient (doctor board)

Doctor:     EmergencyPatient (board) — opens detail
            → auto-create emerg_emergency_patients row if first time
            → EdOrders/AddOrder for each test/med
            → optional Reassessment/Reassess
            → EdDisposition/RecordDecision when ready

Exit:       8 decisions (see §11)
```

### 8.2 Code Blue Flow (ESI 1 / Resus — life-saving exception)

```
Reception:  RegisterArrival with IsResus=true OR EsiLevel=1
            → INSERT arrivals (Status="InTreatment")
            → HARD redirect BayAssignment (resus bay)

Bay:        Assign → auto-activate CodeBlue
            → INSERT emerg_code_blues (CodeNumber auto, CodeType=CodeBlue,
              ActivatedAt=now)
            → redirect CodeBlue/Index

CPR Team:   CodeBlue/AddEvent — for each event
            → INSERT emerg_code_blue_events
              (CPRStart, Compression, Shock, RhythmCheck, Medication,
               Intubation, ROSC, End)

Close:      CodeBlue/Close
            outcome=ROSC | Stabilised → redirect EdDisposition (continue flow)
            outcome=Expired           → close to CodeBlue page (death cert)
            outcome=FalseAlarm        → archive
```

### 8.3 Reassessment Escalation

```
Anytime during treatment:
   ReassessmentController/Reassess(arrivalId, originalTriageId, newEsi, ...)
       INSERT emerg_reassessments (Original → New)
       newEsi=1  → auto-activate CodeBlue, redirect CodeBlue
       newEsi=2 escalated → redirect BayAssignment (upgrade bay)
       else       → stay on EmergencyPatient
```

---

## 9. ESI v4 Triage Algorithm

The Emergency Severity Index level (1-5) drives the entire downstream routing. The triage controller computes **abnormal vital** flags using the following thresholds:

| Vital | Abnormal if |
|---|---|
| SpO2 (%) | < 95 |
| Heart Rate (bpm) | < 60 or > 110 |
| Systolic BP (mmHg) | < 100 or > 180 |
| Respiratory Rate (br/min) | < 12 or > 20 |
| Temperature | < 35 °C or > 39 °C (< 95 °F or > 102.2 °F) |
| Pain Score | ≥ 7 |

**Routing decision tree** (post-triage):

```
ESI-1 (Resus)          ─► BayAssignment (resus) → auto Code Blue
ESI-2 (Emergent)       ─► BayAssignment
ESI-3 + any abnormal   ─► BayAssignment
ESI-3 normal           ─► WaitingRoom
ESI-4 (Less urgent)    ─► WaitingRoom
ESI-5 (Non-urgent)     ─► WaitingRoom
```

**ESI categories** (`emerg_triage_categories`):

| Level | Name | Color | TimeToTreat |
|---|---|---|---|
| 1 | Resuscitation | Red | Immediate |
| 2 | Emergent | Orange | 10 Minutes |
| 3 | Urgent | Yellow | 30 Minutes |
| 4 | Less Urgent | Green | 60 Minutes |
| 5 | Non-Urgent | Blue | 120 Minutes |

---

## 10. Code Blue Lifecycle

```
              auto-activate (ESI-1 / Resus / Bay Assign in resus zone)
   ┌────────────────────────────────────────┐
   │                                        │
   │            Code Blue created           │  CodeNumber: CB-yyyy-NNNNN
   │            ActivatedAt = now           │
   │                                        │
   └────────────────────────────────────────┘
                       │
                       │ CPR team logs events
                       ▼
              ┌─────────────────┐
              │  CodeBlueEvent  │  × N
              │   - CPRStart    │
              │   - Compression │
              │   - Shock       │
              │   - RhythmCheck │
              │   - Medication  │
              │   - Intubation  │
              │   - ROSC        │
              │   - End         │
              └────────┬────────┘
                       ▼
              CodeBlue/Close
                       │
   ┌───────────────────┼──────────────────┐
   │                   │                  │
   ▼                   ▼                  ▼
ROSC/Stabilised   Expired            FalseAlarm
   │                   │                  │
   └───► EdDisposition │                  └─► Archive
                       └─► Death Certificate + MLC (if IsMlc)
```

---

## 11. Disposition Decisions (Exit Paths)

`EdDisposition.Decision` drives 8 different downstream actions:

| Decision | Effect | Cross-module Write |
|---|---|---|
| **AdmitICU** | INSERT EdDisposition + EmergencyAdmit | `pams_patient_admission_requests` INSERT (Source="ED", EmergencyArrivalId=X, PipelineStatus="Approved") |
| **AdmitWard** | Same as ICU but ward target | Same as above |
| **Discharge** | Bay released; ACARE billing opens | Patient invoice / Rx |
| **Observe** | Status=Observation; loop reassessment | none |
| **OR** | Direct surgical handoff | OR scheduling |
| **Transfer** | Referral slip + ambulance dispatch | AmbulanceCall (outbound) |
| **LAMA** | Risk consent form required (RiskSignedBy, RiskSignedRelation, RiskSignedAt). If IsAbsconded=true → no signature | Case closed |
| **Expired** | Death certificate; MLC paperwork if `IsMlc=true` | Death certificate module |

**Idempotency:** `RecordDecision` replaces existing disposition for the arrival (per arrival, one disposition).

---

## 12. Mass Casualty Incident (MCI)

When a mass-casualty event hits the ED:

1. **Activate** in `MassCasualty/Index` → INSERT `emerg_mass_casualties` (MciCode, IncidentType, Status="Active").
2. **Tag arriving patients** with `MassCasualtyId` + `MciTag` (Red / Yellow / Green / Black START tags).
3. **START triage**:
   - **Red** — immediate (priority 1)
   - **Yellow** — delayed (priority 2)
   - **Green** — walking wounded (priority 3)
   - **Black** — deceased / non-salvageable
4. `MassCasualty.RedTags / YellowTags / GreenTags / BlackTags` counters auto-increment.
5. Dashboard + reports filter by `MciCode`.
6. **Standdown** → Status="Standdown" → "Closed".

`ChecklistJson` holds the incident-state-machine (per-tag flags, evac status, staff calls).

---

## 13. Cross-module Integration (PAMS, PCARE, ACARE, FACILITY)

### 13.1 EMERG ↔ ACARE
- `EmergencyArrival.PatientId` → `acare_patients` (every arrival links a master patient; new patients are created up-front).
- `EmergencyArrival.DoctorId` → `acare_doctors` (ER doctor on duty).
- `BayAssignment.PatientId / DoctorId`, `EdOrder.PatientId / DoctorId`, `EdDisposition.PatientId / DoctorId` — all reference ACARE.

### 13.2 EMERG ↔ PCARE
- `TriageVital.VitalSignId` → `pcare_vital_signs` (shared vital master — same definitions as OPD).
- `EmergencyAdmit.PatientAdmissionId` → `pcare_patient_admissions` (header inserted after PAMS workflow completes).

### 13.3 EMERG → PAMS (admission handoff)
When `EdDisposition.Decision = AdmitWard | AdmitICU`:
1. INSERT `emerg_dispositions` row.
2. INSERT `emerg_admits` row (`EdDispositionId` = above).
3. **Cross-write** `pams_patient_admission_requests`:
   - `Source = "ED"`
   - `EmergencyArrivalId` = arrival GUID (FK back to EMERG)
   - `PatientId`, `DoctorId` = copied from disposition
   - `PipelineStatus = "Approved"` (auto, no gate)
4. PAMS area takes over: pre-admission workup → financial clearance → registration → admission gate → orientation → bed allocation → official `PatientAdmission` (PCARE) row created.
5. Once `PatientAdmission` exists, `EmergencyAdmit.PatientAdmissionId` is back-filled and `BedWaitMinutes` / `EdHoldMinutes` KPIs computed.

### 13.4 EMERG ↔ FACILITY
- `Bay.RoomId` → `facility_rooms` (optional physical-room mapping).
- `BayAssignment.RoomId`, `EmergencyArrival.RoomId` — same.

---

## 14. User Journey (Step-by-Step, by Role)

### 14.1 Reception (Triage Officer)

1. Login → EMERG → PatientArrival.
2. Patient walks in (or ambulance arrives → call already in `AmbulanceCall`).
3. Click **Register Arrival**.
4. Existing patient? → search by mobile / ID → autofill. New? → "Quick Register".
5. Pick **ArrivalMode** (WalkIn / Ambulance / Police / Referral).
6. Enter Chief Complaint (1 line).
7. Tick **IsResus** if obvious life-threat, or **IsMlc** if police/legal.
8. Optional initial ESI guess.
9. Save.
   - **Resus / ESI-1?** → hard redirect to BayAssignment.
   - **ESI-2?** → redirect Triage.
   - **Else?** → stay; banner "Open Triage →".

### 14.2 Triage Nurse

1. EMERG → TriageAssessment → click arrival from queue.
2. Capture **vitals** (BP, HR, RR, Temp, SpO2, Pain) in the modal grid.
3. Pick **ESI level** (1-5) from category dropdown.
4. Enter or refine ChiefComplaint.
5. Status: `Waiting` (default).
6. Save:
   - **ESI-1** → BayAssignment (resus).
   - **ESI-2 OR ESI-3 with any abnormal vital** → BayAssignment.
   - **ESI-3 normal / 4 / 5** → WaitingRoom (with token).

### 14.3 Charge Nurse (Bay Coordinator)

1. EMERG → BayAssignment → see grid of bays (Available / Occupied / Cleaning).
2. Click free bay → pick patient from triaged list.
3. Save → bay flips Occupied; patient appears on Doctor board.
4. If resus zone → Code Blue auto-fires; charge nurse pages the team.

### 14.4 Waiting-Room Nurse

1. EMERG → WaitingRoom → ESI-sorted FIFO board (Red top, Blue bottom).
2. Click **Call Next** → top patient called; redirect BayAssignment to seat them.

### 14.5 ER Doctor

1. EMERG → EmergencyPatient (board) → click in-bay patient.
2. Review vitals, complaint, history.
3. **Orders** → click EdOrders → use **order-sets** (Sepsis / ChestPain / Stroke / Trauma / Asthma) for one-click bundles, or free order.
4. If worsening → **Reassessment** → new ESI; if ESI-1 → CodeBlue auto.
5. When stable / decided → **EdDisposition** → pick one of 8 decisions.
6. Fill discharge Rx / handoff notes / LAMA consent / death cert as applicable.

### 14.6 Admission Officer (PAMS handoff)

1. PAMS → EmergencyAdmissions → list of pending requests with `Source="ED"`.
2. Pick admission → continue PAMS stages (Workup → Financial → Registration → AdmissionGate → Orientation).
3. Bed allocation → official `PatientAdmission` created → `EmergencyAdmit.PatientAdmissionId` back-filled.

### 14.7 CPR Team (Code Blue)

1. Page received → arrive at bay → CodeBlue/Index already showing active code.
2. Log events as they happen: CPRStart → Compressions (count) → Shock #1 → RhythmCheck → Adrenaline mg → Intubation → ROSC.
3. Close code → outcome ROSC → continue to EdDisposition.

### 14.8 Ambulance Dispatcher

1. EMERG → Ambulance.
2. New call → enter caller, location, complaint.
3. Pick available ambulance → Dispatch → mark OnScene → Inbound (ETA) → Arrived (link to new arrival).
4. Outbound transfer (Transfer disposition) → reverse — schedule + dispatch.

---

## 15. Bug-Finder Tree — Common Issues & Where to Look

### 15.1 "Patient not in Triage queue"
```
emerg_arrivals.Status == "AwaitingTriage" ?
├─ NO → wrong status (Triaged / InBay / …) — already triaged or rolled forward
└─ YES → check date filter / search filter / IsDeleted
```

### 15.2 "Waiting-room board missing patients"
```
emerg_triage_assessments.Status == "Waiting" ?
├─ NO (Called / In Treatment / Completed) → patient already moved
└─ YES → check Repository GetWaitingListAsync filter (IsActive, IsDeleted)
```

### 15.3 "Bay shows Occupied but no patient"
```
emerg_bay_assignments where BayId = X AND VacatedAt IS NULL
├─ no row → orphaned bay state → fix Bay.Status manually
└─ row exists → check PatientId / TriageAssessmentId — soft-deleted patient?
```

### 15.4 "Code Blue didn't auto-fire on Resus"
```
EmergencyArrival.IsResus == true ?
├─ NO → arrival wasn't tagged Resus at registration
└─ YES → check BayAssignmentController for the auto-trigger;
         Bay.ZoneType must be "Resus" too
```

### 15.5 "ESI-1 patient routed to Waiting Room"
- Triage save logic in `TriageAssessmentController` — must redirect to BayAssignment when `esiLevel==1`. Check `HasAbnormalVitalsAsync` short-circuit and TempData target action.

### 15.6 "Disposition saved twice"
- `RecordDecision` is **idempotent** — should DELETE existing per arrival and re-INSERT. If duplicates appear, that delete-first is broken.

### 15.7 "ER → PAMS handoff missing"
```
EdDisposition.Decision in {AdmitWard, AdmitICU} ?
├─ NO → wrong decision
└─ YES → check EmergencyAdmit row created? PAMS PatientAdmissionRequest row inserted?
         Search by EmergencyArrivalId in PAMS table
```

### 15.8 "ArrivalNumber duplicate"
- `GenerateNextArrivalNumberAsync()` uses `MAX(seq) + 1` within year. If concurrent inserts race, two arrivals may collide. Use the existing UoW transaction; consider DB-level sequence if seen in production.

### 15.9 "TriageVitals not saved on edit"
- `UpdateAsync` of `TriageAssessmentService` should `DeleteByAssessmentAsync` first then INSERT new. If old vitals persist, the delete-step regressed.

### 15.10 "Reassessment doesn't escalate to Code Blue"
- `Reassess` action must check `newEsi == 1` and call Code Blue activation. Otherwise it just records the row.

### 15.11 "Ambulance call attached to wrong arrival"
- `AmbulanceCall.EmergencyArrivalId` is set when reception clicks the call link on `PatientArrival/Index?ambulanceCallId=…`. If link missing, manually back-fill via Edit modal.

### 15.12 "MCI counts not updating"
- `MassCasualty.RedTags / YellowTags / GreenTags / BlackTags` increment when an arrival is tagged. Counter increments live in the MassCasultyService; check that the arrival's `MciTag` was non-null at save.

### 15.13 "LAMA case discharged without consent capture"
- `EdDisposition.RiskAcknowledged` must be `true` AND (`RiskSignedBy` set OR `IsAbsconded=true`). Form validation must enforce.

### 15.14 "Death case missing MLC link"
- `EdDisposition.Decision == "Expired"` + `EmergencyArrival.IsMlc == true` → MLC paperwork should fire. Check workflow trigger.

### 15.15 "Doctor board (EmergencyPatient) blank"
- Auto-created on first open of detail. If no row, check that the open route calls `EmergencyPatientService.EnsureExists(arrivalId)`. If row exists but blank → denorm copy at save-time didn't fire (Status / BayCode / Triage stale).

---

## 16. Glossary

| Term | Meaning |
|---|---|
| **EMERG** | Emergency Department module |
| **ESI** | Emergency Severity Index (v4) — 1-5 acuity scale |
| **Arrival** | A single ED visit; one row in `emerg_arrivals` |
| **ArrivalNumber** | UNIQUE `ARR-yyyy-NNNNN` ID per arrival |
| **Triage** | Acuity assessment with vitals + chief complaint → ESI level |
| **Bay** | Physical treatment space (Resus / General / Observation zones) |
| **Token** | Queue number for waiting-room patients |
| **Code Blue** | Life-saving response activation |
| **ROSC** | Return Of Spontaneous Circulation |
| **LAMA** | Left Against Medical Advice |
| **MLC** | Medico-Legal Case (police / legal involvement) |
| **MCI** | Mass Casualty Incident |
| **START** | Simple Triage And Rapid Treatment — Red/Yellow/Green/Black tagging |
| **Disposition** | Final exit decision (8 types) |
| **EmergencyAdmit** | Bridge row linking ED disposition to PAMS admission |
| **Order-set** | One-click bundle of orders (Sepsis, ChestPain, Stroke, Trauma, Asthma) |
| **Reassessment** | Re-evaluating ESI mid-stay (can escalate) |
| **PAMS** | Patient Admission Management System (next module after admit decision) |

---

**End of EMERG Reference.**
Companion docs:
- [PCARE-COMPLETE-REFERENCE.md](../PCARE/PCARE-COMPLETE-REFERENCE.md) — OPD / Consultation
- [PAMS-COMPLETE-REFERENCE.md](../PAMS/PAMS-COMPLETE-REFERENCE.md) — Inpatient Admission
- [EMERG-USER-FLOW.md](EMERG-USER-FLOW.md) — Existing BN/EN flow guide
- [BRANCH-701-DB-DESIGN.md](BRANCH-701-DB-DESIGN.md) — Pre-L2 schema
