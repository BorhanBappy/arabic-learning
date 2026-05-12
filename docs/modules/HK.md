# HK — Housekeeping & Environmental Services

**Module code:** `HK`
**Area folder:** [HMS.Web/Areas/HK/](../../HMS.Web/Areas/HK/)
**Sidebar group:** *Housekeeping* · icon `fa fa-home` · order `15`
**Status:** 🟡 ~15% — stub controllers; workflow prototype live

---

## 1. Overview

HK owns **environmental services across the hospital** — routine cleaning schedules, on-demand service requests (spills, terminal cleans, VIP areas), room turnover after discharge, waste segregation and vendor pickup (with cradle-to-grave manifest), pest control, quality audits (visual + ATP bioluminescence), chemical register (MSDS), and contract/bill reconciliation with outsourced vendors.

Primary users: **HousekeepingSupervisor**, Housekeeper, outsourced vendor staff. Tightly integrated with [WBM](WBM.md) for bed turnover and [CSSD](CSSD.md) for terminal cleans.

---

## 2. Menu & Submenu

```
Housekeeping (HK)
├── Dashboard                           → /HK/HkDashboard
├── Daily Schedules                     → /HK/HkSchedule
├── Room Inspection                     → /HK/RoomInspection
└── Insights
    └── Reports                         → /HK/HkReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/HK/HkDashboard` | Dashboard | KPIs — open requests, beds awaiting clean, avg turnover, SLA %, staff active. Live floor view. |
| `/HK/HkSchedule` | Daily Schedules | Today's cleaning schedule + recurring schedule builder + periodic deep-clean planner + schedule compliance. |
| `/HK/RoomInspection` | Room Inspection | Audit scoring (visual + ATP) with photo evidence, corrective-action tracking, audit score trends. |
| `/HK/HkReports` | Reports | Productivity, TAT, SLA Compliance, Contract Spend, Waste Volume, Audit Summary. |

> The prototype covers 16 menu groups (Service Requests, Room Turnover, Location Mapping, Staff & Rosters, Waste Management, Pest Control, Supplies, Contracts, Service Log Book, Bills, Incidents, Quality Audits). Today these are tabs / sub-views of the 4 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `hk` | Module root |
| `hk.schedule` | Daily Schedules |
| `hk.inspection` | Room Inspection |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HousekeepingSupervisor | ✅ | ✅ | ✅ | ⛔ | **Primary** — schedule + audit + contracts |
| Nurse | ✅ | ✅ | ⛔ | ⛔ | Raise service requests only |
| WardNurse | ✅ | ✅ | ⛔ | ⛔ | Request + ack turnover complete |

Slug pattern: `hk`.

---

## 5. Key Features

- **Live Floor View** — color-coded room status (clean/dirty/in-progress) matching [WBM](WBM.md).
- **Room turnover queue** fed directly by [WBM](WBM.md) Dirty status; Standard 25 min or Terminal 45-60 min.
- **Service request** with urgency + photo for spills, biohazard, VIP areas.
- **Frequency rules** per location type (OT 3×/day, ward 2×/day, washroom hourly).
- **Waste streams** — General / Infectious / Sharps / Chemical / Cytotoxic / Radioactive with cradle-to-grave manifest.
- **Pest control** — vendor schedule + sightings + treatment chemicals + validity.
- **Quality audits** — visual checklist + ATP RLU readings with photo evidence.
- **Chemical register (MSDS)** and PPE rules per risk zone.
- **Vendor bills** with SLA penalty auto-calculator.

---

## 6. User Journeys (Full Workflow)

### Journey A — Bed Turnover After Discharge

**Actors:** [WBM](WBM.md) → HK Housekeeper → Supervisor · **Trigger:** Patient discharge · **Outcome:** Bed ready for next admission.

1. [WBM](WBM.md) marks bed Dirty → turnover task auto-arrives on `/HK/HkSchedule` for the zone housekeeper.
2. Housekeeper accepts on mobile → performs Standard (25 min) or Terminal (45-60 min) clean.
3. Completion scan → supervisor inspects random sample → approves.
4. Bed flipped Clean on `/HK/HkDashboard` live floor view → [WBM](WBM.md) auto-syncs to Available.
5. Turnover time analytics on `/HK/HkReports` track SLA compliance.

### Journey B — Spill / Biohazard Service Request

**Actors:** Ward Nurse → Housekeeper → Supervisor · **Trigger:** Spill in corridor or bay · **Outcome:** Spill contained, cleaned, logged.

1. Nurse raises request — location, type (Biohazard), photo → priority HIGH → SLA 15 min.
2. Nearest housekeeper assigned; mobile alert; responds with spill kit + PPE.
3. Decontamination per chemical register; exposure time respected; logs completion.
4. Supervisor reviews; incident logged in near-miss / incident register.

### Journey C — Daily / Periodic Schedule

**Actors:** Supervisor · **Trigger:** Shift start · **Outcome:** Routine cleaning schedule dispatched to staff.

1. Supervisor on `/HK/HkSchedule` reviews today's scheduled tasks per zone.
2. Periodic deep-clean (OT quarterly, water tank half-yearly) included as due.
3. Staff receive task list; confirm completion on mobile; photo evidence attached.
4. Schedule compliance % feeds `/HK/HkReports`.

### Journey D — Quality Audit (ATP + visual)

**Actors:** Auditor · **Trigger:** Weekly audit schedule · **Outcome:** Audit score with corrective actions.

1. Auditor opens `/HK/RoomInspection` → picks zone → mobile checklist.
2. ATP swab readings captured — RLU values against thresholds; pass/fail per surface.
3. Visual items scored; photos attached; overall score computed.
4. Issues raised → corrective-action tracker → owner + due date → closure verified.

### Journey E — Waste Vendor Pickup with Manifest

**Actors:** Waste Tech → Vendor · **Trigger:** Scheduled pickup · **Outcome:** Waste collected with chain-of-custody manifest.

1. Central storage captured on system; vendor arrives; weights taken per stream.
2. Cradle-to-grave manifest generated — HMS signed + vendor signed + disposal-site signed.
3. Regulatory chain preserved; storage refrigeration log reviewed.
4. Event closed; volumes feed `/HK/HkReports` Waste Volume report.

### Journey F — Vendor Bill Reconciliation with SLA Penalty

**Actors:** HK Manager + [ACC](ACC.md) · **Trigger:** Monthly vendor invoice · **Outcome:** Bill adjusted for missed SLAs; paid.

1. Vendor submits monthly bill; HK Manager on contracts view validates manpower + extras.
2. System auto-calculates SLA penalty from audit + TAT + complaint metrics.
3. Net bill routed to [ACC](ACC.md) for payment; vendor performance scorecard updated.

### Journey G — Pest Sighting Escalation

**Actors:** Staff (anyone) → Pest Vendor · **Trigger:** Pest sighting reported · **Outcome:** Treatment + post-treatment inspection.

1. Any staff raises sighting on the app with location + photo + severity.
2. Pest vendor scheduled; treatment runs; chemicals logged on system.
3. Post-treatment inspection after N days; closure verified.
4. Recurrent zones escalate to preventive maintenance review.

---

## 7. Related Modules

- [WBM](WBM.md) — bed turnover pipeline.
- [CSSD](CSSD.md) — terminal cleans cross-team + infectious linen.
- [AMS](AMS.md) — cleaning equipment register.
- [IMS](IMS.md) / [SCM](SCM.md) — chemical + consumable stock.
- [HRM](HRM.md) — roster + attendance ([BDI](BDI.md) biometric feed).
- [ACC](ACC.md) — vendor invoicing.
- [CRM](CRM.md) — patient complaint routing.
- [TD](TD.md) — staff training compliance.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/HK_Menu_Structure.md](../../HMS.Web/docs/all/HK_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/HK_Task_List.md](../../HMS.Web/docs/all/HK_Task_List.md)
- Prototype: [HMS.Web/docs/all/HK_Prototype.html](../../HMS.Web/docs/all/HK_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#hk--housekeeping--environmental-services)
