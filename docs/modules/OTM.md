# OTM — Operating Theatre Management

**Module code:** `OTM`
**Area folder:** [HMS.Web/Areas/OTM/](../../HMS.Web/Areas/OTM/)
**Sidebar group:** *OT Management* · icon `fa fa-hospital-o` · order `9`
**Status:** 🟡 ~25% — stub controllers, prototype live with 2 patient-safety hard gates

---

## 1. Overview

OTM owns the full surgical journey — from **case booking** to **pre-op workup**, **intra-op WHO Safety Checklist**, **live anaesthesia record**, **implant tracking (UDI)**, and **PACU recovery**. Two screens are **patient-safety hard gates** — no OR case can proceed past them without completion: the **Pre-Op Checklist** (18 items, ward-side) and the **WHO Surgical Safety Checklist** (19 items across 3 phases). Override requires Medical Director sign-off.

Primary users: **Doctor** (surgeon), **Nurse** (scrub/circulator), Anaesthetist. Downstream dependencies: [TRANS](TRANS.md) for blood, [IMS](IMS.md) for kits, [PHAR](PHAR.md) for implant dispensing, [LIS](LIS.md) for specimens.

---

## 2. Menu & Submenu

```
OT Management (OTM)
├── Overview
│   ├── OT Dashboard                    → /OTM/OtDashboard
│   └── OT Live Status                  → /OTM/OtLiveStatus
├── Scheduling
│   ├── OT Request                      → /OTM/OTRequest
│   ├── OT Schedule                     → /OTM/OTSchedule
│   ├── Case Booking                    → /OTM/CaseBooking
│   └── Cancellations                   → /OTM/OtCancellations
├── Pre-Op
│   ├── Pre-Op Checklist                → /OTM/PreOpChecklist
│   ├── Anesthesia Clearance            → /OTM/AnesthesiaClearance
│   └── Surgical Kits                   → /OTM/SurgicalKits
├── Intra-Op
│   ├── WHO Safety Checklist            → /OTM/WhoChecklist
│   ├── Live Case                       → /OTM/LiveCase
│   ├── Anesthesia Record               → /OTM/AnesthesiaRecord
│   └── Implant Tracking                → /OTM/ImplantTracking
├── Post-Op
│   ├── PACU / Recovery                 → /OTM/Pacu
│   └── Specimen Tracking               → /OTM/SpecimenTracking
├── Pain Service
│   ├── Acute Pain Service              → /OTM/AccutePainService
│   └── Chronic Pain Service            → /OTM/ChronicPainService
├── Master Data
│   ├── Procedure                       → /OTM/Procedure
│   ├── Dossier Definition              → /OTM/DossierDefination
│   ├── Dossier Unit                    → /OTM/DossierUnit
│   └── Surgery Billing Policy          → /OTM/SurgeryBillingPolicy
└── Insights
    └── Reports                         → /OTM/OtReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/OTM/OtDashboard` | OT Dashboard | 6 KPIs — cases today, utilization, on-time start, turnover time, cancellation rate, WHO compliance. |
| `/OTM/OtLiveStatus` | OT Live Status | Real-time board of all 5 OTs — patient, procedure, surgeon, anaesthetist, scheduled vs actual, intra-op phase. TV mode. |
| `/OTM/OTRequest` | OT Request | Clinical request for OR slot (awaiting booking). |
| `/OTM/OTSchedule` | OT Master Schedule | Calendar grid — OTs × time-slots, drag-drop reschedule, conflict detection, block rules. |
| `/OTM/CaseBooking` | Case Booking | Book a case — patient, procedure, duration, priority, team, indication; 8 pre-flight checks. |
| `/OTM/OtCancellations` | Cancellations | Reason codes, lost OT time, RCA; target <5%. |
| `/OTM/PreOpChecklist` | Pre-Op Checklist | 18-item ward-side checklist — identity, consents, NPO, site marking, bath, jewellery, IV, antibiotic. **Hard gate.** |
| `/OTM/AnesthesiaClearance` | Anesthesia Clearance | ASA / Mallampati / technique / allergies / meds / RCRI; valid 7 days. |
| `/OTM/SurgicalKits` | Surgical Kits | Day-view of kit reservations from [IMS](IMS.md); shortage triggers sister-hospital transfers. |
| `/OTM/WhoChecklist` | WHO Safety Checklist | 3-phase 19-item — Sign In / Time Out / Sign Out. **Hard gate — override requires Medical Director.** |
| `/OTM/LiveCase` | Live Case | Real-time case detail with intra-op phase stepper and live vitals from anaesthesia machine. |
| `/OTM/AnesthesiaRecord` | Anesthesia Record | Auto-captured chart — vitals every 5 min, drug log, fluid balance, ventilator settings. |
| `/OTM/ImplantTracking` | Implant Tracking | UDI-tracked registry — manufacturer, lot, FDA UDI, expiry; nightly recall feed check; patient implant card. |
| `/OTM/Pacu` | PACU / Recovery | 8-bed PACU board with Aldrete score; Aldrete-driven auto-evaluation for ward transfer. |
| `/OTM/SpecimenTracking` | Specimen Tracking | Chain-of-custody to [LIS](LIS.md) Pathology; frozen sections STAT 20-min SLA. |
| `/OTM/AccutePainService` | Acute Pain Service | Post-op pain management rounds. |
| `/OTM/ChronicPainService` | Chronic Pain Service | Outpatient chronic pain clinic. |
| `/OTM/Procedure` | Procedure master | Surgical procedure catalog with duration, fees, kit template. |
| `/OTM/DossierDefination` | Dossier Definition | Case dossier template definition. |
| `/OTM/DossierUnit` | Dossier Unit | Dossier unit categories. |
| `/OTM/SurgeryBillingPolicy` | Surgery Billing Policy | Billing rules per procedure + payor. |
| `/OTM/OtReports` | Reports | 8 reports — Daily Case, OT Utilization, First-Case On-Time, WHO Compliance, Implant Usage. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `otm` | Module root |
| `otm.schedule` | OT Schedule + Case Booking |
| `otm.case-booking` | Case Booking |
| `otm.anesthesia` | Anesthesia Clearance + Record |

No dedicated C# constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **Primary** — surgeon / anaesthetist |
| Nurse | ✅ | ✅ | ✅ | ⛔ | Scrub / circulator / PACU |

Slug pattern: `otm`, `pcare`.

---

## 5. Key Features

- **8 pre-flight checks** at case booking — slot, surgeon, anaesthetist, kit, implant, blood, clearance, pre-op.
- **Two hard gates** — 18-item Pre-Op Checklist and 19-item WHO Safety Checklist.
- **Live anaesthesia record** — auto-captured vitals every 5 min from machine.
- **UDI implant tracking** with nightly FDA/DGDA recall feed check.
- **Aldrete-driven PACU** with auto-evaluation for ward transfer.
- **Specimen chain-of-custody** with STAT frozen-section 20-min SLA.
- **Drag-drop schedule** with conflict detection and block scheduling rules.
- **OT Utilization, First-Case On-Time, Turnover Time** KPIs.

---

## 6. User Journeys (Full Workflow)

### Journey A — Elective Case: Booking → Theatre → PACU → Ward

**Actors:** Surgeon → Anaesthetist → Scrub Nurse → PACU Nurse · **Trigger:** Confirmed elective package · **Outcome:** Case completed; patient to ward.

1. Surgeon books on `/OTM/CaseBooking` → patient, procedure, duration, team, date → 8 pre-flight checks run.
2. Slot confirmed on `/OTM/OTSchedule` → [IMS](IMS.md) kit reserved via `/OTM/SurgicalKits`; [TRANS](TRANS.md) blood requested if needed.
3. Day before: anaesthetist completes `/OTM/AnesthesiaClearance` — ASA / Mallampati / RCRI — signs off.
4. Morning of: ward nurse completes `/OTM/PreOpChecklist` 18 items on tablet — NPO, site marking, consents, antibiotic.
5. Patient wheeled to OR holding → **WHO Sign In** on `/OTM/WhoChecklist` (7 items, anaesthetist-led).
6. Induction → **Time Out** (7 items, surgeon-led) → incision.
7. `/OTM/AnesthesiaRecord` auto-captures vitals; `/OTM/LiveCase` shows intra-op phase on the board.
8. Implant placed → `/OTM/ImplantTracking` scans UDI barcode, records lot + expiry.
9. Specimen → `/OTM/SpecimenTracking` — container, label, chain-of-custody to [LIS](LIS.md).
10. **Sign Out** (5 items, sister-led) → patient to `/OTM/Pacu` → Aldrete ≥9 → transfer to ward via [WBM](WBM.md).
11. Post-op: `/OTM/AccutePainService` round.

### Journey B — Emergency Case from ED

**Actors:** ED Doctor → On-call Surgeon → OT Team · **Trigger:** [EMERG](EMERG.md) trauma requiring immediate OR · **Outcome:** Case added, theatre prepped, patient operated.

1. ED doctor on [EMERG](EMERG.md) requests OT → row on `/OTM/OTRequest`.
2. OT coordinator opens `/OTM/OTSchedule` → bumps next elective or uses reserved emergency slot.
3. `/OTM/CaseBooking` expedited booking with Priority = Emergency; 8 checks run but clearance can be bypassed with attestation.
4. WHO Sign In proceeds with available info; site marking captured even under time pressure.
5. Post-op path same as Journey A; document every deviation on the case dossier.

### Journey C — WHO Checklist Hard-Gate Override

**Actors:** Surgeon + Medical Director · **Trigger:** Checklist cannot be completed (e.g., imaging not available) · **Outcome:** Override logged, case proceeds with full audit.

1. Surgeon on `/OTM/WhoChecklist` tries to pass Time Out with item unchecked → system blocks.
2. Clicks **Request Override** → captures justification → routes to Medical Director.
3. MD approves (or declines) with reason → override logged in audit trail.
4. Case proceeds; override flagged for M&M review.

### Journey D — Case Cancellation

**Actors:** Surgeon / Anaesthetist · **Trigger:** Clinical deterioration, resource unavailable, patient decision · **Outcome:** Slot freed, lost time tracked.

1. On `/OTM/OtCancellations` → selects case → mandatory reason code (Clinical / Resource / Patient / Administrative).
2. Slot freed; emergency waitlist auto-promotes.
3. Kit returned to [IMS](IMS.md); blood returned to [TRANS](TRANS.md) if un-crossed.
4. Monthly cancellation rate tracked against <5% target.

### Journey E — Implant Recall

**Actors:** Biomedical / Compliance · **Trigger:** Nightly FDA/DGDA recall feed matches a patient implant · **Outcome:** Patient contacted; action plan.

1. Nightly job parses recall feed → cross-references `/OTM/ImplantTracking` registry.
2. Match triggers alert to compliance officer; patient contact details retrieved.
3. Patient contacted, explant / surveillance scheduled; event logged.
4. Regulator report generated from `/OTM/OtReports`.

### Journey F — Specimen STAT (Frozen Section)

**Actors:** Scrub Nurse → Pathologist · **Trigger:** Intra-op surgical decision needs frozen section · **Outcome:** Result in <20 min.

1. `/OTM/SpecimenTracking` → captures specimen → **STAT** flag triggers 20-min SLA countdown.
2. Porter collects → [LIS](LIS.md) Pathology picks up → frozen section processed.
3. Result called back to OR; surgeon decides margin / resection.
4. Turnaround logged; breaches reported on `/OTM/OtReports`.

### Journey G — PACU Aldrete Transfer

**Actors:** PACU Nurse → Ward Nurse · **Trigger:** Patient ready for ward transfer · **Outcome:** Patient moved with handoff.

1. PACU nurse scores Aldrete every 15 min on `/OTM/Pacu`.
2. Aldrete ≥9 + stable vitals → system flags **Ready for Transfer**.
3. Ward called; [WBM](WBM.md) transfer workflow engages; dual sign-off at handoff.
4. PACU bed freed for next case.

---

## 7. Related Modules

- [PAMS](PAMS.md) — pre-op admission; post-op inpatient stay.
- [PCARE](PCARE.md) — consent, allergy, clinical orders.
- [TRANS](TRANS.md) — blood products for intra-op.
- [IMS](IMS.md) — surgical kit inventory and reservation.
- [LIS](LIS.md) — specimen processing.
- [PHAR](PHAR.md) — anaesthesia drug dispensing.
- [EMERG](EMERG.md) — emergency case routing.
- [WBM](WBM.md) — post-PACU bed transfer.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/OTM_Menu_Structure.md](../../HMS.Web/docs/all/OTM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/OTM_Task_List.md](../../HMS.Web/docs/all/OTM_Task_List.md)
- Prototype: [HMS.Web/docs/all/OTM_Prototype.html](../../HMS.Web/docs/all/OTM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#otm--operating-theatre-management)
