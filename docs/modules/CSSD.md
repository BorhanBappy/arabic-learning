# CSSD — CSSD & Laundry

**Module code:** `CSSD`
**Area folder:** [HMS.Web/Areas/CSSD/](../../HMS.Web/Areas/CSSD/)
**Sidebar group:** *CSSD & Laundry* · icon `fa fa-recycle` · order `14`
**Status:** 🟡 ~15% — stub controllers; workflow prototype live

---

## 1. Overview

CSSD owns **central sterile services (instrument reprocessing)** and **hospital laundry** — two adjacent operations that share equipment, staff, and quality systems. Sterile workflow: Request → Receive soiled → Decontaminate → Pack → Sterilize → Store → Issue → (eventual) Return. Laundry workflow: Soiled receipt → Wash → Dry → Fold → Issue. Patient-pack traceability is medico-legal — every surgical pack records which patient/case it was used on.

Primary users: **CssdTechnician**. Compliance-heavy — DGHS, JCI, ISO 13485 generate regular audit packs.

---

## 2. Menu & Submenu

```
CSSD & Laundry (CSSD)
├── Dashboard                           → /CSSD/CssdDashboard
├── Sterile Workflow
│   ├── Sterilization Log               → /CSSD/SterilizationLog
│   └── Equipment Tracking              → /CSSD/EquipmentTracking
├── Laundry
│   └── Laundry Management              → /CSSD/LaundryManagement
└── Insights
    └── Reports                         → /CSSD/CssdReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/CSSD/CssdDashboard` | Dashboard | KPIs — pending requests, cycles in progress, fail rate, linen in circulation, urgent recalls. Live sterilizer monitor. |
| `/CSSD/SterilizationLog` | Sterilization Log | Cycle records with parameters + indicators + BD test + operator; failed-cycle investigation workflow. |
| `/CSSD/EquipmentTracking` | Equipment Tracking | Sterilizers / washers registry + PM schedule + validation reports + downtime log. |
| `/CSSD/LaundryManagement` | Laundry Management | Soiled receipt + wash cycles + drying/folding + clean issue + par-level replenishment; linen inventory & loss tracking. |
| `/CSSD/CssdReports` | Reports | Productivity / TAT / Cycle Pass Rate / Linen Loss / Operating Cost / Patient-Pack Traceability. |

> The prototype covers 18 menu groups (Sterile Requests, Receiving, Decontamination, Packing, Sterilization, Storage, Issue, Returns, Laundry Receipt/Wash/Issue, Linen Inventory, Instrument Master, Equipment, Quality, Reports, Settings). In the current build they are tabs / sub-views of the 5 controllers above and will split out as the module matures.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `cssd` | Module root |
| `cssd.sterilization` | Sterilization Log |
| `cssd.laundry` | Laundry Management |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| CssdTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — full CSSD + laundry workflow |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | Request + receive at ward |

Slug pattern: `cssd`.

---

## 5. Key Features

- **Chain-of-custody** via barcode scan-in at every stage (Receive / Pack / Sterilize / Issue).
- **Bowie-Dick daily air-removal test** and **Weekly BI Spore test** required to clear first load.
- **Indicator tracking** — Class 1-6 chemical + biological per pack with lot tracking.
- **Failed-cycle recall** — auto-notifies all destinations receiving packs from the failed cycle.
- **Patient-pack traceability** — which pack used on which patient/case for medico-legal record.
- **Laundry par-levels** per ward with auto-replenishment.
- **Cycle validation** — thermocouple + BI annual validation reports kept 7 years.
- **OTM auto-request** for next day's surgical cases from [OTM](OTM.md) schedule.
- **Compliance packs** — DGHS, JCI, ISO 13485 auto-generators.

---

## 6. User Journeys (Full Workflow)

### Journey A — Surgical Set Reprocessing

**Actors:** OT Scrub → CSSD Porter → CSSD Tech · **Trigger:** End of [OTM](OTM.md) case · **Outcome:** Set sterilized, stored, ready for next case.

1. OT scrub places used instruments in tray → scans set barcode → status = Soiled; porter collects.
2. Receive at CSSD — `/CSSD/SterilizationLog` records scan-in; chain-of-custody preserved.
3. Decontamination — ultrasonic + washer-disinfector; thermal-disinfection A0 value logged.
4. Visual inspection; damaged items rejected; set packed per pack list on tray.
5. Chemical indicator (Class 5) + BI strip applied; label printed with date / expiry / operator / lot.
6. `/CSSD/SterilizationLog` start cycle; load confirmed; cycle runs; parameters + indicators captured.
7. Cycle passes → transfer to sterile store; FEFO shelf; available for next issue.

### Journey B — Failed Cycle Recall

**Actors:** CSSD Tech + Quality Officer · **Trigger:** BI spore test reads positive after incubation · **Outcome:** All packs from cycle recalled.

1. BI positive → `/CSSD/SterilizationLog` failed-cycle investigation opens.
2. System lists every destination that received packs from that cycle.
3. Recall notice fires to all — OT / wards / clinics asked to quarantine affected packs.
4. Packs returned; root cause (machine / chemical / human) investigated; remediation documented.
5. Regulatory notification generated if clinical exposure occurred.

### Journey C — OTM Auto-Request (next-day surgical schedule)

**Actors:** System + CSSD Tech · **Trigger:** [OTM](OTM.md) schedule locked at T-24h · **Outcome:** Required sets pre-assembled, sterilized, ready.

1. Nightly job reads `/OTM/OTSchedule` → generates CSSD request per case with required set.
2. `/CSSD/CssdDashboard` shows tomorrow's workload; tech prioritises assembly + sterilization.
3. Packs staged on trolleys per OT; issued at morning with scan-out.

### Journey D — Laundry Ward Par-Level Replenishment

**Actors:** Laundry Tech → Ward Supervisor · **Trigger:** Ward linen count below par · **Outcome:** Ward replenished, tracked against loss KPI.

1. `/CSSD/LaundryManagement` sees par-level alerts per ward.
2. Tech picks items from sterile-folded store; weighs / counts; scan-out to ward.
3. Receiving nurse scans at ward; sign-off completes loop.
4. Losses (issued but not returned over N days) tracked against ward on `/CSSD/CssdReports`.

### Journey E — Patient-Pack Traceability Audit

**Actors:** Compliance Officer · **Trigger:** Medico-legal query "which pack was used on patient X" · **Outcome:** Report delivered.

1. Officer on `/CSSD/CssdReports` → Patient → Pack traceability → enters patient MRN + case date.
2. Report lists every pack issued to that case — cycle ID, BI result, expiry, operator.
3. PDF export sealed for evidence.

### Journey F — Equipment Validation (annual)

**Actors:** Biomedical + CSSD Tech · **Trigger:** Annual validation due · **Outcome:** Validation report archived for 7 years.

1. `/CSSD/EquipmentTracking` flags validation due.
2. Thermocouple study + BI placement + record parameters; summary report generated.
3. Signed by BMET + Quality Officer; stored in equipment record; triggers next-year date.

### Journey G — Terminal Cleaning (post-isolation)

**Actors:** CSSD / [HK](HK.md) cross-team · **Trigger:** Isolation room discharged · **Outcome:** Deep-clean, linen processed per infectious protocol.

1. [WBM](WBM.md) flags isolation discharge; linen tagged Infectious.
2. Infectious linen wash cycle (higher temp + longer + designated machine); cycle log captured.
3. [HK](HK.md) runs terminal clean on room; CSSD processes any re-usable instruments on dedicated path.
4. Room cleared for next admission.

---

## 7. Related Modules

- [OTM](OTM.md) — primary consumer of sterile sets.
- [WBM](WBM.md) / [PAMS](PAMS.md) — ward linen par levels.
- [HK](HK.md) — terminal cleaning cross-team.
- [IMS](IMS.md) / [SCM](SCM.md) — indicator + chemical stock.
- [AMS](AMS.md) — equipment master (sterilizers/washers).
- [HRM](HRM.md) — tech roster + training compliance.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/CSSD_Menu_Structure.md](../../HMS.Web/docs/all/CSSD_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CSSD_Task_List.md](../../HMS.Web/docs/all/CSSD_Task_List.md)
- Prototype: [HMS.Web/docs/all/CSSD_Prototype.html](../../HMS.Web/docs/all/CSSD_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#cssd--cssd--laundry)
