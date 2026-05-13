# EMERG — Logic Documentation

**What this file is for:** the non-obvious decisions, business rules, and integration logic behind the Emergency Department module. Companion docs: [DATABASE-DESIGN.md](DATABASE-DESIGN.md) for the schema, [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md) for build state, [USER-GUIDE.md](USER-GUIDE.md) for the user-facing manual.

---

## 1. Design Philosophy

**Independent pages, soft-redirect via TempData banners.** No hard auto-redirect except for life-saving Code Blue / ESI-1 / Resus flow. Reason: in a real ED, staff stop and resume work constantly (codes, family calls, equipment moves). A hard wizard locks them in; a soft banner says "next step is X — click when ready."

The **only** hard auto-redirects:
- ESI-1 / IsResus at arrival → BayAssignment (resus mode)
- BayAssignment in a Resus-zone bay → Code Blue activate
- Reassessment with new ESI = 1 → Code Blue activate

Everything else is a TempData "Open Triage →" / "Proceed to Disposition →" hint.

---

## 2. Central Spine: `emerg_arrivals`

Every ED patient gets **exactly one** `EmergencyArrival` row. This is the spine that ties together triage, bay, orders, reassessment, code blue, disposition. Every downstream entity carries `EmergencyArrivalId`.

`ArrivalNumber` (`ARR-yyyy-NNNNN`) is the human-readable label used on the patient banner across every EMERG page.

**Why this shape?** A patient visiting ED might leave and come back hours later — that's a new arrival with a new `ArrivalNumber`, even if `PatientId` is the same. Audit, KPI, and billing all roll up to the arrival, not the patient.

---

## 3. ESI v4 Triage Algorithm

The Emergency Severity Index level (1-5) drives everything downstream:

### 3.1 Abnormal Vital Thresholds

| Vital | Abnormal if |
|---|---|
| SpO2 (%) | < 95 |
| Heart Rate (bpm) | < 60 or > 110 |
| Systolic BP (mmHg) | < 100 or > 180 |
| Respiratory Rate (br/min) | < 12 or > 20 |
| Temperature | < 35 °C or > 39 °C |
| Pain Score | ≥ 7 |

### 3.2 Routing Tree (post-triage)

```
ESI-1 (Resus)            ──► BayAssignment (resus) ──► auto Code Blue
ESI-2 (Emergent)         ──► BayAssignment
ESI-3 + any abnormal     ──► BayAssignment
ESI-3 normal             ──► WaitingRoom
ESI-4 (Less Urgent)      ──► WaitingRoom
ESI-5 (Non-Urgent)       ──► WaitingRoom
```

**Why ESI-3 splits?** Vital-stable Urgent patients can wait safely; vital-unstable Urgent patients need bed-side reassessment in a bay. This split caught real cases where stable-looking ESI-3s with low SpO2 deteriorated in the waiting room.

---

## 4. The "Open Triage" Soft Hand-off

When reception saves a new arrival with ESI-3/4/5 (or no ESI):
1. The arrival row is INSERTed with `Status="AwaitingTriage"`.
2. Reception **stays on `PatientArrival/Index`** (so they can keep registering the next person).
3. A TempData banner appears at the top: *"Open Triage →"* linking to `TriageAssessment/Index?arrivalId=…&open=1`.
4. The triage nurse picks it up from the queue at her own pace.

The `open=1` query parameter auto-opens the triage modal so the nurse doesn't have to click again.

> **Direct `/EMERG/TriageAssessment` (no `arrivalId`)** — the "Quick Triage" button is **disabled by design**. Every triage assessment must come from a registered arrival. This guarantees patient banner data flows correctly and no orphan triage rows exist.

---

## 5. Resus / Code Blue Flow (the exception to soft-redirect)

For life-threatening cases, time matters more than UX:

```
Reception ticks IsResus or picks ESI-1 → save
        │ HARD redirect
        ▼
BayAssignment (page opens in Resus mode)
   - Resus-zone bays shown at top of dropdown
   - If no Resus bay free → red banner "No Resus bay free — using nearest available"
        │ save (any zone)
        ▼
If bay was Resus zone → auto CodeBlue activate
        │ HARD redirect
        ▼
CodeBlue/Index
   - CodeNumber auto-generated
   - Timeline visible
   - "Add Event" buttons: CPRStart / Compression / Shock / RhythmCheck / Medication / Intubation / ROSC / End
        │ "Close" with outcome
        ▼
ROSC | Stabilised → EdDisposition (continue flow)
Expired           → death cert page (close)
FalseAlarm        → archive
```

**Why Bay → CodeBlue, not Reception → CodeBlue directly?** User feedback: "CPR needs a bay first; activating Code Blue while patient is still on the trolley is meaningless." The Bay step locks the physical location before the CPR team is paged.

---

## 6. Idempotent Disposition

`EdDisposition.RecordDecision(...)` is idempotent — at most one disposition per arrival. If the doctor revises:
1. Existing `EdDisposition` row for the arrival is soft-deleted (or replaced).
2. New row inserted.

**Why?** A doctor might initially mark "Observe" then change to "AdmitICU" after labs come back. The arrival should have one current disposition, not a stack of historical ones (though audit trail is preserved via `IsDeleted` rows).

---

## 7. EMERG → PAMS Handoff (the cross-area write)

When `EdDisposition.Decision = AdmitWard | AdmitICU`:

```
INSERT emerg_dispositions
        │
        ▼
INSERT emerg_admits (EdDispositionId = above; PatientAdmissionId NULL for now)
        │
        ▼
CROSS-WRITE pams_patient_admission_requests
   Source              = "ED"
   EmergencyArrivalId  = arrival.Id       ◄── FK back to EMERG
   PatientId           = disposition.PatientId
   DoctorId            = disposition.DoctorId
   PipelineStatus      = "Approved"       ◄── no PAMS gate; ER decision is final
   Journey             = Emergency        (auto, on Accept)
        │
        ▼
PAMS team picks it up on /PAMS/EmergencyAdmissions
        │
        ▼
After PAMS workflow creates the official PatientAdmission:
   UPDATE emerg_admits SET PatientAdmissionId = X, TransferredAt = now
   Compute BedWaitMinutes / EdHoldMinutes KPIs
```

**Why cross-write, not just expose ED rows to PAMS?** PAMS has its own queue, filter, and intake state machine. The cross-write lets PAMS treat ED admits identically to OPD or walk-in admits — same `PatientAdmissionRequest` shape, just a different `Source`. Zero special-case code in PAMS.

---

## 8. Reassessment Escalation

`ReassessmentController.Reassess(...)`:
1. INSERT `emerg_reassessments` with `OriginalEsi`, `NewEsi`, `TriggerReason`.
2. INSERT a new `TriageAssessment` (so the patient's current ESI is always the latest triage row).
3. Route by new ESI:
   - **NewEsi = 1** → activate Code Blue, redirect.
   - **NewEsi = 2 (was 3+)** → redirect BayAssignment (upgrade bay zone).
   - **Otherwise** → stay on EmergencyPatient board.

`TriggerReason` distinguishes routine reassessment (per-ESI-level cadence) from acute deterioration — important for KPI buckets and quality reviews.

---

## 9. Mass Casualty Incident (MCI)

When a mass-casualty event hits (bus crash, fire, riot):

1. Charge nurse activates `MassCasualty/Index` → INSERT `emerg_mass_casualties` (Status="Active").
2. Arriving patients are tagged with `MassCasualtyId` + `MciTag` (Red / Yellow / Green / Black using START triage).
3. Counters increment on save: `RedTags`, `YellowTags`, `GreenTags`, `BlackTags`.
4. Dashboard + reports filter by `MciCode`.
5. **Standdown** → Status="Standdown", then "Closed" when last MCI patient cleared.

**START triage tags:**
- **Red** — immediate (priority 1)
- **Yellow** — delayed (priority 2)
- **Green** — walking wounded (priority 3)
- **Black** — deceased / non-salvageable

`ChecklistJson` is the per-incident state machine (per-tag flags, evac status, staff calls). Stored as JSON to keep the entity schema stable across incident-type variants.

---

## 10. Shared Vital Master with PCARE

`TriageVital.VitalSignId` → `pcare_vital_signs`. Reason: the same BP, HR, Temp, SpO2, RR vital types are used in OPD, IPD, and ED. A single master table prevents drift ("BP" in ED, "Blood Pressure" in OPD, "BP (mmHg)" in IPD). The value column is `string(50)` — handles "120/80" (BP), "98.6" (Temp), "92%" (SpO2) uniformly.

---

## 11. Doctor Board (`EmergencyPatient`)

A **denormalized read-model**. Lazily created on first doctor open of an in-bay patient. Holds snapshots (Name, Mrn, BayCode, DoctorName, Triage, Status, EsiLevel) plus order counts.

**Why a denorm table?** The doctor board page renders 20-50 patients at a time. Joining across arrival + triage + bay + orders + doctor for each row is expensive. The denorm table refreshes on save events from each upstream entity.

If the board shows stale data: check that the source-entity save handler is calling `EmergencyPatientService.RefreshAsync(arrivalId)`.

---

## 12. Order Sets (Sepsis / ChestPain / Stroke / Trauma / Asthma)

`EdOrder.OrderSet` is a string flag. Clicking an order-set button inserts N pre-defined `EdOrder` rows in one transaction:
- **Sepsis** — CBC, Lactate, Blood Culture x2, BMP, IV NS bolus 30 mL/kg, Broad-spectrum Abx
- **ChestPain** — ECG, Troponin, CXR, ASA 325, Sublingual NTG, Beta-blocker
- **Stroke** — Stat CT head, glucose, INR, NIH stroke scale
- **Trauma** — Type & Cross 4 units, CBC, Coag, IV NS, Tetanus
- **Asthma** — Nebulized Albuterol, Steroid, SpO2 monitoring

The order-set is a convenience; the underlying rows are normal `EdOrder` records (no special schema). Free orders (no `OrderSet`) work identically.

---

## 13. LAMA (Left Against Medical Advice)

`EdDisposition.Decision = LAMA` requires:
- `RiskAcknowledged = true`
- (`RiskSignedBy` populated AND `RiskSignedAt` set) **OR** `IsAbsconded = true`

Both conditions must be met for a valid LAMA discharge. If patient absconds (left without signing), the `IsAbsconded` flag captures that — important for medico-legal documentation.

Form validation enforces this in the disposition modal.

---

## 14. Bug-Finder Tree

### 14.1 "Patient not in Triage queue"
- `Status == "AwaitingTriage"`? If `Triaged/InBay/...` they've moved on.
- Date filter / search filter / `IsDeleted`?

### 14.2 "Waiting-room board missing patients"
- `TriageAssessment.Status == "Waiting"`?
- Repository `GetWaitingListAsync()` filters by `IsActive AND NOT IsDeleted`.

### 14.3 "Bay shows Occupied but no patient"
- `emerg_bay_assignments WHERE BayId = X AND VacatedAt IS NULL` returns rows?
- If not → orphan bay state; fix `Bay.Status` manually.

### 14.4 "Code Blue didn't auto-fire on Resus"
- `EmergencyArrival.IsResus == true`?
- `Bay.ZoneType == "Resus"`?
- Auto-trigger lives in `BayAssignmentController.Assign`.

### 14.5 "ESI-1 patient routed to Waiting Room"
- Bug in `TriageAssessmentController` save logic. ESI-1 must short-circuit to BayAssignment.

### 14.6 "Disposition saved twice"
- `RecordDecision` is idempotent — replace, not append. If duplicates appear, the delete-first step regressed.

### 14.7 "ER → PAMS handoff missing"
- `EdDisposition.Decision in {AdmitWard, AdmitICU}`?
- `EmergencyAdmit` row created?
- `PatientAdmissionRequest` row inserted (Source="ED", filter by `EmergencyArrivalId`)?

### 14.8 "ArrivalNumber duplicate"
- `GenerateNextArrivalNumberAsync` uses `MAX(seq) + 1` within year. Concurrent inserts can race. Use existing UoW transaction; if seen in prod, switch to DB SEQUENCE.

### 14.9 "TriageVitals not saved on edit"
- `TriageAssessmentService.UpdateAsync` should `DeleteByAssessmentAsync` first then INSERT new. If old vitals persist, the delete step regressed.

### 14.10 "Reassessment doesn't escalate to Code Blue"
- `Reassess` action must check `newEsi == 1` and call Code Blue activation. Otherwise it only records the row.

### 14.11 "Ambulance call attached to wrong arrival"
- `AmbulanceCall.EmergencyArrivalId` is set when reception clicks the call link on `PatientArrival/Index?ambulanceCallId=…`. If missing, back-fill via Edit modal.

### 14.12 "MCI counters not updating"
- `RedTags / YellowTags / GreenTags / BlackTags` increment when an arrival is tagged. Counter logic lives in `MassCasualtyService`; verify `MciTag` was non-null at save.

### 14.13 "LAMA case discharged without consent capture"
- `RiskAcknowledged` AND (`RiskSignedBy` OR `IsAbsconded`) required. Form validation must block submit otherwise (§13).

### 14.14 "Death case missing MLC link"
- `Decision == "Expired"` + `IsMlc == true` → MLC paperwork should fire. Check workflow trigger (currently a flag only — full doc system pending).

### 14.15 "Doctor board (EmergencyPatient) blank"
- Auto-created on first detail open. If no row → `EmergencyPatientService.EnsureExists(arrivalId)` didn't fire.
- If row exists but stale → denorm copy on source-save broke.

---

## 15. Glossary

| Term | Meaning |
|---|---|
| **EMERG** | Emergency Department module |
| **ESI** | Emergency Severity Index v4 (1-5 acuity scale) |
| **Arrival** | A single ED visit; one row in `emerg_arrivals` |
| **ArrivalNumber** | `ARR-yyyy-NNNNN` unique per arrival |
| **Triage** | Acuity assessment + vitals → ESI level |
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
