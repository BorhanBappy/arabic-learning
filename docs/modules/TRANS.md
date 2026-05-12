# TRANS — Transfusion / Blood Bank

**Module code:** `TRANS`
**Area folder:** [HMS.Web/Areas/TRANS/](../../HMS.Web/Areas/TRANS/)
**Sidebar group:** *Transfusion / Blood Bank* · icon `fa fa-tint` · order `13`
**Status:** 🟡 ~15% — stub controllers; 4 screens with statutory significance

---

## 1. Overview

TRANS is the **24×7 blood bank operations surface** — donor management, collection, TTI screening (SBTC mandatory), component separation, inventory with cold-chain monitoring, cross-match, issue, and transfusion reaction reporting. Four screens carry statutory weight: **Pre-Donation Screening**, **TTI Screening**, **Cross-Match**, and **Transfusion Reaction Reporting** — all four feed DGHS and SBTC returns and anchor the blood bank's licence.

Primary users: **BloodBankTechnician**, Medical Officer (MO) on call, Donor Counsellor. Request-in from [EMERG](EMERG.md), [OTM](OTM.md), [PAMS](PAMS.md) wards, and [DCARE](DCARE.md).

---

## 2. Menu & Submenu

```
Transfusion / Blood Bank (TRANS)
├── Overview
│   └── Dashboard                       → /TRANS/TransDashboard
├── Donors
│   └── Donor Registry                  → /TRANS/Donors
├── Inventory
│   └── Blood Inventory                 → /TRANS/BloodInventory
├── Clinical Workflow
│   ├── Blood Requests                  → /TRANS/BloodRequests
│   └── Cross-Match                     → /TRANS/Crossmatch
└── Insights
    └── Reports                         → /TRANS/TransReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/TRANS/TransDashboard` | Dashboard | 24×7 operational board — 6 KPIs (units in stock, critical groups, issued today, donations, open requisitions, cold chain). 8-tile group inventory grid. |
| `/TRANS/Donors` | Donor Registry | 2,148+ donors — NID-validated, contact, blood group, history, eligibility, deferral reasons. Tabs All / Eligible / Repeat / Deferred / Recall. Includes pre-donation screening. |
| `/TRANS/BloodInventory` | Blood Inventory | Matrix of 8 blood groups × 5 components with safety thresholds, cold-chain status, expiry (FEFO). |
| `/TRANS/BloodRequests` | Blood Requisitions | Inbound requests from wards / OT / ED / day-care with STAT 60-min / Routine 4-hour SLA. |
| `/TRANS/Crossmatch` | Cross-Match | Compatibility test across saline IS, 37°C/AHG, Coombs phases; only Compatible units reserved (72-hour validity); dual-witness sign-off. |
| `/TRANS/TransReports` | Reports | 9 reports — Daily Stock, Donor Activity, TTI Reactive Log (DGHS), Cross-Match Activity, Wastage, Transfusion Reactions, Cold Chain Excursion, SBTC Quarterly Return. |

> Additional surfaces in the prototype (TTI Screening, Component Processing, Cold Chain, Expiry, Issue/Dispatch, Reactions, SBTC Compliance, Camps) are tabs / sub-views within the above controllers today and will split out as the module matures.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `trans` | Module root |
| `trans.blood-request` | Blood Requisitions |
| `trans.crossmatch` | Cross-Match |
| `trans.donor` | Donor Registry |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| BloodBankTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — full workflow |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | Raises requests from [PCARE](PCARE.md) / [EMERG](EMERG.md) |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | Bedside pre-transfusion verification |

Slug pattern: `trans`, `blood`.

---

## 5. Key Features

- **Donor Registry** with NID verification and deferral tracking.
- **Pre-Donation Screening** — SBTC 10-question + vitals + Hb ≥12.5 g/dL.
- **TTI Panel** — HIV-1/2, HBsAg, HCV, Syphilis, Malaria + ABO/Rh confirmation; reactive routes to incinerator + counselling + DGHS report.
- **Component separation** — PRBC, FFP, Platelets, Cryoprecipitate with child-bag traceability.
- **Cold-chain monitoring** every 60 seconds with out-of-range alarms and 7-year retention.
- **STAT 60-min vs Routine 4-hour** SLA on requisitions.
- **Cross-match** with 3-phase compatibility and dual-witness sign-off; 72-hour reservation.
- **Barcode scan at issue** + 30-min return window for unused units.
- **Transfusion reaction** 8-step workup; severe escalates to MD + DGHS within 24h.
- **SBTC compliance** single-pane with one-click Audit Pack generator.

---

## 6. User Journeys (Full Workflow)

### Journey A — OT Cross-Match + Issue

**Actors:** Surgeon → Ward Nurse → Blood Bank Tech · **Trigger:** 2 units PRBC needed for [OTM](OTM.md) case · **Outcome:** Blood at OR side, compatible, on time.

1. Requesting ward / OT submits requisition on `/TRANS/BloodRequests` with patient, group, component, quantity, indication, priority.
2. Patient sample arrives at blood bank; tech performs cross-match on `/TRANS/Crossmatch` — 3 phases (saline IS, 37°C/AHG, Coombs).
3. Compatible units reserved 72 hours; dual-witness signs off compatibility.
4. At issue, nurse scans requisition + unit barcode → cold-box dispatch; delivery timer starts.
5. At bedside, 2-nurse pre-transfusion verification (patient ID + unit ID + group) before line start.
6. Transfusion proceeds; vitals monitored; patient bill auto-charged via [ACARE](ACARE.md).

### Journey B — Emergency O-Neg for ED

**Actors:** ED Doctor → Blood Bank Tech · **Trigger:** Unstable trauma in [EMERG](EMERG.md) resus · **Outcome:** 2 units O-neg issued <10 min pre-crossmatch.

1. ED doctor on [EMERG](EMERG.md) raises STAT request → row on `/TRANS/BloodRequests` with Priority = Emergency.
2. Tech picks 2 O-neg PRBC from `/TRANS/BloodInventory` — scans out immediately (pre-crossmatch emergency release).
3. Written justification captured; post-issue crossmatch performed for the record.
4. If incompatibility discovered later, reaction protocol triggered and monitored.

### Journey C — Donor Drive (Camp)

**Actors:** Camp Lead + Medical Officer · **Trigger:** Scheduled corporate / community drive · **Outcome:** Donations collected; TTI-processed.

1. Camp scheduled; offline-capable device syncs donor registrations back to `/TRANS/Donors`.
2. At camp, pre-donation screening on tablet — vitals + 10-Q + Hb.
3. Eligible donors phlebotomised; bags labelled; cold transport back to blood bank.
4. On arrival, bags processed through TTI; only TTI-cleared bags proceed to component separation.
5. Camp report summarised in `/TRANS/TransReports` donor activity.

### Journey D — TTI Reactive Path

**Actors:** Tech → MO → Donor Counsellor · **Trigger:** HIV/HBV/HCV reactive on TTI · **Outcome:** Bags destroyed; donor counselled; DGHS notified.

1. TTI result reactive → bag segregated; NOT-RELEASED status; routed to incinerator.
2. Donor flagged as **Permanent Defer** on `/TRANS/Donors`; deferral reason recorded.
3. Counsellor schedules donor counselling; confirmatory testing recommended.
4. DGHS 24-hour notification auto-generated from `/TRANS/TransReports` TTI Reactive Log.

### Journey E — Cold-Chain Excursion

**Actors:** On-call MO · **Trigger:** Storage unit temperature out of 2-6°C range · **Outcome:** Excursion logged; bags assessed; usable vs discard.

1. Sensor reading out-of-range triggers multi-channel alarm (SMS + app + console).
2. MO responds within SLA; assesses duration + peak excursion.
3. Bags in that unit flagged **Under Review**; segregated until assessment complete.
4. Decision per SBTC protocol — bags salvageable, downgrade, or destroy.
5. Event captured on `/TRANS/TransReports` Cold Chain Excursion report; 7-year retention.

### Journey F — Transfusion Reaction

**Actors:** Bedside Nurse → MO → Blood Bank · **Trigger:** Patient reacts during transfusion · **Outcome:** Stop, workup, report.

1. Nurse stops transfusion; preserves bag and line; captures vitals + symptoms in [PCARE](PCARE.md).
2. Requisition flipped to **Reaction** on `/TRANS/BloodRequests` → 8-step workup checklist launches.
3. Bag returned to blood bank; re-cross-match + direct Coombs on post-transfusion sample.
4. Severity I-IV classified; severe → escalate to MD + DGHS within 24h.
5. Root cause documented; donor / bag / process review.

### Journey G — SBTC / DGHS Quarterly Return

**Actors:** Blood Bank Manager · **Trigger:** End-of-quarter compliance return · **Outcome:** Return submitted; audit pack archived.

1. Manager on `/TRANS/TransReports` → **SBTC Quarterly Return** compiles donor, collection, TTI, issue, reaction, wastage data.
2. Cross-check on **SBTC Compliance** tile — licence validity, MO credentials, last inspection.
3. One-click **Audit Pack** generates sealed PDF bundle.
4. Submitted to SBTC portal; archived; gap items tracked to closure.

---

## 7. Related Modules

- [EMERG](EMERG.md) — STAT emergency blood issue.
- [OTM](OTM.md) — intra-op requisitions.
- [PAMS](PAMS.md) / [WBM](WBM.md) — inpatient transfusion orders.
- [DCARE](DCARE.md) — scheduled transfusion sessions.
- [PCARE](PCARE.md) — pre-transfusion orders + reaction documentation.
- [LIS](LIS.md) — TTI testing platform.
- [ACARE](ACARE.md) — billing.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/TRANS_Menu_Structure.md](../../HMS.Web/docs/all/TRANS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/TRANS_Task_List.md](../../HMS.Web/docs/all/TRANS_Task_List.md)
- Prototype: [HMS.Web/docs/all/TRANS_Prototype.html](../../HMS.Web/docs/all/TRANS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#trans--transfusion--blood-bank)
