# EMERG — Database Design

**Module:** Emergency Department
**Table prefix:** `emerg_<snake_case>`
**All entities inherit:** `AuditableEntity` (Id Guid + audit + IsActive + IsDeleted)

---

## 1. Module Boundary

**Owned by EMERG:**
- Ambulance fleet + dispatch (pre-arrival)
- Patient arrival registration (`EmergencyArrival` — central spine, one per ED visit)
- ESI v4 triage (`TriageAssessment` + `TriageVital`)
- Bay / Zone management (`Bay`, `BayAssignment`)
- Waiting room queue (derived from triage status)
- ED orders (Labs/Imaging/Meds/Procedures/Consults — `EdOrder`)
- Reassessment (`EdReassessment`)
- Code Blue activation + event log (`CodeBlue`, `CodeBlueEvent`)
- Disposition decision (`EdDisposition`)
- ER → PAMS admission handoff (`EmergencyAdmit`)
- Mass Casualty Incident mode (`MassCasualty`)

**Not owned by EMERG:**
- Patient / Doctor master → **ACARE**
- Room master → **FACILITY**
- Vital sign master → **PCARE** (shared `VitalSign`)
- Admission workflow stages → **PAMS**
- Lab result entry → **LIS**

---

## 2. Entity Inventory

### 2.1 `emerg_arrivals` — EmergencyArrival (central spine)

| Column | Type | Notes |
|---|---|---|
| ArrivalNumber | string(30) | **UNIQUE** — `ARR-yyyy-NNNNN` auto-generated |
| ArrivalTime | DateTime | auto on insert |
| PatientId | Guid? | → `acare_patients` |
| DoctorId | Guid? | → `acare_doctors` (ER doctor on duty) |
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
| IsResus | bool | resuscitation flag (drives Code Blue auto-fire) |
| MassCasualtyId | Guid? | → `emerg_mass_casualties` |
| MciTag | string(10) | START tag — Red / Yellow / Green / Black |
| Notes | string(500) | — |

### 2.2 `emerg_triage_assessments` — TriageAssessment

ArrivalId? → `emerg_arrivals`, PatientId? (denorm), BayId?, TriagedByUserId?, PatientName, Mrn, Age?, Gender, ChiefComplaint, EsiLevel? (1-5), TriageCategoryId?, PainScore? (0-10), TriagedByName, TriagedAt, Status (Waiting / Called / InTreatment / Completed), TokenNumber (T-001), BayCode, SentTo, CalledAt?, Notes. Children: `TriageVital`.

### 2.3 `emerg_triage_vitals` — TriageVital

TriageAssessmentId Required, **VitalSignId Required → `pcare_vital_signs`** (shared master with PCARE), Value (e.g., "120/80", "98.6", "92%").

### 2.4 `emerg_triage_categories` — TriageCategory (ESI master)

| Level | Name | Color | TimeToTreat |
|---|---|---|---|
| 1 | Resuscitation | Red | Immediate |
| 2 | Emergent | Orange | 10 Minutes |
| 3 | Urgent | Yellow | 30 Minutes |
| 4 | Less Urgent | Green | 60 Minutes |
| 5 | Non-Urgent | Blue | 120 Minutes |

### 2.5 `emerg_bays` — Bay (master)

Code Required (R1, G2, O3), ZoneType Required (Resus / General / Observation), RoomId? → `facility_rooms`, RoomNumber, Status Required (Available / Occupied / Cleaning / Maintenance), SortOrder, Notes.

### 2.6 `emerg_bay_assignments` — BayAssignment

BayId Required, RoomId?, PatientId?, DoctorId?, EmergencyArrivalId?, TriageAssessmentId?, AssignedByUserId?, snapshots (PatientName/Mrn/Age/Gender/Complaint/Doctor/AssignedBy), EsiLevel? (cached), AssignedAt, VacatedAt?, Action Required (Assignment / Reassignment / Release).

### 2.7 `emerg_ed_orders` — EdOrder

EmergencyArrivalId?, PatientId?, DoctorId?, BayId?, OrderType Required (Lab / Imaging / Med / Procedure / O2 / IV / Consult), OrderSet (Sepsis / ChestPain / Stroke / Trauma / Asthma — null for free order), OrderDetail, Status (Ordered / Pending / Completed / Cancelled), OrderedAt, CompletedAt?, Notes.

### 2.8 `emerg_reassessments` — EdReassessment

EmergencyArrivalId?, OriginalTriageAssessmentId?, NewTriageAssessmentId?, PatientId?, ReassessedByUserId?, OriginalEsi?, NewEsi?, TriggerReason (Routine / PatientWorsening / WaitTimeSLA / FamilyRequest), ReassessedAt, Notes.

### 2.9 `emerg_code_blues` — CodeBlue

CodeNumber Required (auto), EmergencyArrivalId?, PatientId?, BayId?, CodeType Required (CodeBlue / Trauma / STEMI / Stroke / Sepsis), ActivatedAt, ActivatedByUserId?, ClosedAt?, Outcome (ROSC / Stabilised / Expired / FalseAlarm), Notes. Children: `CodeBlueEvent`.

### 2.10 `emerg_code_blue_events` — CodeBlueEvent

CodeBlueId Required, EventType Required (CPRStart / Compression / Shock / RhythmCheck / Medication / Intubation / ROSC / End), Detail, RecordedAt, RecordedByUserId?.

### 2.11 `emerg_dispositions` — EdDisposition

EmergencyArrivalId?, PatientId?, DoctorId?, BayAssignmentId?, **Decision Required** (AdmitICU / AdmitWard / Discharge / Observe / OR / Transfer / LAMA / Expired), Specialty, PreliminaryDiagnosis, HandoffNotes, LamaReason, RiskAcknowledged, RiskSignedBy / Relation, RiskSignedAt?, IsAbsconded, PrescriptionText, DischargeAdvice, FollowUpDate?, DecisionAt.

### 2.12 `emerg_admits` — EmergencyAdmit (ER → PAMS bridge)

EdDispositionId?, **PatientAdmissionId? → `pcare_patient_admissions`**, BedWaitMinutes? (KPI), EdHoldMinutes? (KPI), RequestedAt, TransferredAt?.

### 2.13 `emerg_emergency_patients` — EmergencyPatient (doctor board)

Denormalized doctor board. Created lazily on first doctor open. Holds: PatientId?, ArrivalId?, TriageAssessmentId?, BayId?, RoomId?, DoctorId?, Name, Mrn, BayCode, DoctorName, Triage, Status, CurrentState, EsiLevel?, Lab/RAD/Procedure summaries, LabOrderCount, RadOrderCount, ProcedureCount, AdmittedAt?, DischargedAt?.

### 2.14 `emerg_ambulances` — Ambulance

Code Required, RegistrationNumber, Type Required (BLS / ALS / Transport), DriverEmployeeId?, DriverName, DriverPhone, Crew, DriverAge? (18-100), Status Required (Available / Dispatched / OnScene / Inbound), CurrentLocation, Latitude / Longitude?.

### 2.15 `emerg_ambulance_calls` — AmbulanceCall

CallNumber Required, CallTime, Caller, Location, Lat / Long?, Complaint, AmbulanceId?, PatientId?, PatientName, ResponseTimeMinutes?, OnSceneTime?, EdArrivedTime?, EtaMinutes?, Outcome (Transported / Refused / Cancelled), EdNotified (pre-arrival alert), ReservedBayId?, EmergencyArrivalId? (after arrival), DispatchedAt?, Status (Dispatched / Inbound / Arrived).

### 2.16 `emerg_mass_casualties` — MassCasualty (MCI)

MciCode Required, IncidentType Required (BusCrash / Fire / Flood / Industrial / Stampede / Other), ActivatedAt, DeactivatedAt?, ActivatedByUserId?, EstimatedCasualties?, **RedTags / YellowTags / GreenTags / BlackTags?** (START triage counters), Status (Active / Standdown / Closed), Notes, ChecklistJson (state machine JSON).

---

## 3. ER Diagram (Text)

```
        emerg_ambulance_calls (pre-arrival, optional)
                 │
                 │ EmergencyArrivalId
                 ▼
   ┌──────────────────────────────────────────────┐
   │             emerg_arrivals                   │ UNIQUE: ArrivalNumber
   │ (central spine, exactly one per ED visit)    │
   └────┬───────┬──────┬────────┬─────────┬───────┘
        │       │      │        │         │
        ▼       ▼      ▼        ▼         ▼
   triage   bay_assign emergency_  ed_orders   reassessments
   _assess  │   │      patients    │           │
   │        │   │      (doctor     │           │
   │  emerg_bays      board)       │           │
   │  (master)                     │           │
   triage_vitals                   ▼           ▼
   │                          code_blues   dispositions
   pcare_vital_signs               │            │
   (shared master)                 ▼            │
                              code_blue_events  │
                                                │
                                                ▼
                                        emerg_admits
                                                │
                                                ▼
                                pcare_patient_admissions (→ PAMS workflow)

  Cross-area / master:
    emerg_triage_categories  ─── ESI master
    emerg_mass_casualties    ─── MCI tagging
    emerg_ambulances         ─── fleet
    facility_rooms           ─── (BayId → RoomId optional)
    acare_patients           ─── PatientId everywhere
    acare_doctors            ─── DoctorId everywhere
```

---

## 4. Enums & Status Machines

### 4.1 `EnumEmergencyArrivalStatus`

`AwaitingTriage` · `Triaged` · `Waiting` · `InBay` · `InTreatment` · `Observation` · `Admitted` · `Discharged` · `Transferred` · `LAMA` · `Expired` · `Dispositioned`

### 4.2 Arrival.Status State Machine

```
                 register
   (none) ─────────────────► AwaitingTriage
                                  │ triage saved
                                  ▼
                              Triaged ──────► Waiting
                                  │              │ call next
                                  ▼              ▼
                                InBay ◄──────────┘
                                  │ doctor sees
                                  ▼
                              InTreatment ──► Observation ──► (reassess loop)
                                  │ disposition
                                  ▼
                              Dispositioned
                              ┌──┬──┬──┬──┐
                              ▼  ▼  ▼  ▼  ▼
                       Admitted Discharged Transferred LAMA Expired
                              │ (Admit only)
                              ▼
                       PAMS PatientAdmissionRequest (Source="ED")
```

### 4.3 TriageAssessment.Status
`Waiting → Called → InTreatment → Completed`

### 4.4 Bay.Status
`Available → Occupied → Cleaning → Available` (cycle); `Maintenance` side state.

### 4.5 CodeBlue.Outcome
`(open) → ROSC | Stabilised | Expired | FalseAlarm`

### 4.6 EdDisposition.Decision (8 exits)
`AdmitICU` · `AdmitWard` · `Discharge` · `Observe` · `OR` · `Transfer` · `LAMA` · `Expired`

---

## 5. ESI v4 Abnormal Vital Thresholds

Used by `TriageAssessmentController.HasAbnormalVitalsAsync` to escalate ESI-3 patients into the bay queue:

| Vital | Abnormal if |
|---|---|
| SpO2 (%) | < 95 |
| Heart Rate (bpm) | < 60 or > 110 |
| Systolic BP (mmHg) | < 100 or > 180 |
| Respiratory Rate (br/min) | < 12 or > 20 |
| Temperature | < 35 °C or > 39 °C (< 95 °F or > 102.2 °F) |
| Pain Score | ≥ 7 |

---

## 6. Auto-Generated Numbers

| Field | Format | Generator |
|---|---|---|
| `EmergencyArrival.ArrivalNumber` | `ARR-yyyy-NNNNN` | `IEmergencyArrivalRepository.GenerateNextArrivalNumberAsync()` |
| `CodeBlue.CodeNumber` | (auto, per year) | `ICodeBlueRepository.GenerateNextCodeNumberAsync()` |
| `TriageAssessment.TokenNumber` | `T-001` (per day) | `ITriageAssessmentRepository.GenerateNextTokenAsync()` |
| `AmbulanceCall.CallNumber` | (auto) | repository helper |

All generators use `MAX(seq) + 1` within their window inside a UoW transaction.

---

## 7. Migrations

Standard command:
```
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

Recent additions on `feat/705-emergency-and-admission-l2`:
- Triage vital join table denormalisation
- ED disposition decision idempotency
- MCI counters
- Emergency admit KPI columns (BedWaitMinutes, EdHoldMinutes)
