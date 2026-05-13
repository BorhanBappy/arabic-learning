# EMERG — Implementation Status

**Branch:** `feat/705-emergency-and-admission-l2` (L2 emergency + admission bundle)
**Status as of:** 2026-05-12

---

## 1. Done

### 1.1 Entities & Schema
- [x] `EmergencyArrival` (central spine, `ARR-yyyy-NNNNN`)
- [x] `TriageAssessment` + `TriageVital` (shared `VitalSign` master with PCARE)
- [x] `TriageCategory` (ESI 1-5 master)
- [x] `Bay` (Resus / General / Observation zones)
- [x] `BayAssignment` (Assignment / Reassignment / Release actions)
- [x] `EdOrder` (Lab / Imaging / Med / Procedure / O2 / IV / Consult + 5 order-sets)
- [x] `EdReassessment` (with NewTriageAssessmentId pointer)
- [x] `CodeBlue` + `CodeBlueEvent` (timeline log)
- [x] `EdDisposition` (8 decisions; idempotent — one per arrival)
- [x] `EmergencyAdmit` (PAMS bridge with KPI columns)
- [x] `EmergencyPatient` (doctor board, lazy created)
- [x] `Ambulance`, `AmbulanceCall`
- [x] `MassCasualty` with START tag counters + ChecklistJson
- [x] `EnumEmergencyArrivalStatus` extension methods (ToValue / Parse)

### 1.2 Controllers (every screen routed)
- [x] **PatientArrivalController** — register / edit / delete arrival; smart search; ESI-1/Resus auto-route to BayAssignment, ESI-2 to Triage
- [x] **TriageAssessmentController** — assessment + vitals + abnormal-vital escalation
- [x] **WaitingRoomController** — ESI-sorted FIFO queue + Call Next
- [x] **BayAssignmentController** — assign / release; auto-Code-Blue in resus zone
- [x] **EmergencyPatientController** — doctor board
- [x] **EdOrdersController** — order entry + order-sets + Proceed to Disposition
- [x] **ReassessmentController** — escalation; ESI-1 → CodeBlue, ESI-2 escalated → BayAssignment
- [x] **EdDispositionController** — idempotent decision recording; Admit cross-writes PAMS
- [x] **CodeBlueController** — auto-activate / manual activate / event log / close with outcome
- [x] **AmbulanceController** — fleet CRUD + call lifecycle (Dispatch → OnScene → Inbound → Arrived)
- [x] **EmergencyAdmitController** — pending PAMS handoffs
- [x] **EmergencyCensusController** — live occupancy
- [x] **EmergencyDashboardController** — KPI live
- [x] **EmergencyReportsController** — historical reports
- [x] **TriageCategoryController** — ESI master CRUD
- [x] **MassCasualtyController** — MCI activation / standdown
- [x] **SeedEmergencyController** — demo data

### 1.3 Views
- [x] All Index pages + add/edit modals
- [x] `_ArrivalPatientBanner.cshtml` — shared header across triage/bay/orders/reassessment/disposition
- [x] Bay grid with status colors + zone segregation
- [x] CodeBlue timeline view
- [x] EdDisposition modal with 8 decisions + LAMA consent + discharge Rx
- [x] Ambulance dispatch/track modals

### 1.4 Routing Rules (uniform across save actions)
- [x] ESI-1 / IsResus = true → BayAssignment (resus mode) → auto Code Blue
- [x] ESI-2 OR (ESI-3 + abnormal vital) → BayAssignment
- [x] ESI-3 normal / 4 / 5 → WaitingRoom
- [x] Reassessment ESI-1 → auto Code Blue activate
- [x] Disposition Admit → cross-write PAMS `PatientAdmissionRequest`

### 1.5 Cross-area Wiring
- [x] EMERG → PAMS handoff (Source="ED", EmergencyArrivalId set, PipelineStatus="Approved")
- [x] EMERG `TriageVital.VitalSignId` → PCARE `VitalSign` master
- [x] EMERG → ACARE for patient/doctor master
- [x] EMERG → FACILITY for Room/Bay linkage

---

## 2. Partial

| Item | Status | Note |
|---|---|---|
| Patient autocomplete | Mobile-based works; name-based partial | Index search filter present; name fuzzy match could be tuned |
| Ambulance GPS | Lat/Long stored, no live map | Tracking modal is static — placeholder for map widget |
| Pre-arrival notification | `EdNotified` bool only | No paging / alert wiring to ED staff yet |
| Notify ED button | Recorded as flag | No actual notification dispatch |
| MCI checklist UI | Schema (`ChecklistJson`) stored | UI is text area; per-tag toggles pending |
| Death certificate auto-fire | Status only | Cert generation lives elsewhere |
| MLC paperwork | `IsMlc` flag stored | Police case forms not built into EMERG yet |

---

## 3. Pending (Not Started)

- [ ] **STEMI / Stroke fast-track timers** — `CodeType` exists; door-to-balloon / door-to-needle KPI not surfaced.
- [ ] **In-ED inventory link** — order placed ≠ supply deducted. SCM bridge needed.
- [ ] **Ambulance auto-dispatch by zone** — currently manual choice.
- [ ] **Tele-triage** — remote ESI assignment.
- [ ] **EMR auto-attach** for OPD patients walking in via EMERG.

---

## 4. Demo Path

The demo-ready paths are documented in [USER-GUIDE.md](USER-GUIDE.md):
- Walk-in ESI-3 → Triage → Waiting Room → Bay → Doctor → Disposition (Discharge)
- Resus ESI-1 → Bay (auto-Resus) → CodeBlue → ROSC → Disposition (AdmitICU) → PAMS handoff
- Ambulance call → Dispatch → On-Scene → Inbound → Arrived → links to new arrival
- MCI activation → tag arrivals Red/Yellow/Green/Black → counters live on dashboard

---

## 5. Key Files (Quick Map)

| Concern | File |
|---|---|
| State machine | `HMS.Common/Enums/EnumEmergencyArrivalStatus.cs` |
| Abnormal vital thresholds | `HMS.Web/Areas/EMERG/Controllers/TriageAssessmentController.cs` (`HasAbnormalVitalsAsync`) |
| ER→PAMS cross-write | `HMS.Web/Areas/EMERG/Controllers/EdDispositionController.cs` (`RecordDecision`) |
| Auto Code Blue trigger | `HMS.Web/Areas/EMERG/Controllers/BayAssignmentController.cs` (`Assign`) |
| Arrival number generator | `HMS.Repository/Areas/EMERG/EmergencyArrivalRepository.cs` |

---

## 6. Recent Commit Areas

The branch `feat/705-emergency-and-admission-l2` bundles both EMERG L2 enhancements and PAMS journey-aware admission. See `git log feat/705-emergency-and-admission-l2` for the chronological list. Companion PAMS status: `../PAMS/IMPLEMENTATION-STATUS.md`.
