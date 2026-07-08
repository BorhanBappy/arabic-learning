# TRANS — Transfusion / Blood Bank

**Module code:** `TRANS`
**Area folder:** [HMS.Web/Areas/TRANS/](../../HMS.Web/Areas/TRANS/)
**Sidebar group:** *Transfusion / Blood Bank* · icon `fa fa-tint` · order `13`
**Status:** 🟡 ~15% — stub controllers; statutory তাৎপর্যসহ ৪টি screen

---

## 1. Overview

TRANS হলো **24×7 blood bank operations surface** — donor management, collection, TTI screening (SBTC বাধ্যতামূলক), component separation, cold-chain monitoring সহ inventory, cross-match, issue, এবং transfusion reaction reporting। চারটি screen statutory ভার বহন করে: **Pre-Donation Screening**, **TTI Screening**, **Cross-Match**, এবং **Transfusion Reaction Reporting** — চারটিই DGHS ও SBTC return-এ feed করে এবং blood bank-এর licence-কে anchor করে।

মূল ব্যবহারকারী: **BloodBankTechnician**, on call Medical Officer (MO), Donor Counsellor। Request আসে [EMERG](EMERG.md), [OTM](OTM.md), [PAMS](PAMS.md) ward এবং [DCARE](DCARE.md) থেকে।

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

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/TRANS/TransDashboard` | Dashboard | 24×7 operational board — ৬টি KPI (units in stock, critical group, issued today, donations, open requisitions, cold chain)। ৮-tile group inventory grid। |
| `/TRANS/Donors` | Donor Registry | ২,১৪৮+ donor — NID-validated, contact, blood group, history, eligibility, deferral reason। Tab All / Eligible / Repeat / Deferred / Recall। pre-donation screening অন্তর্ভুক্ত। |
| `/TRANS/BloodInventory` | Blood Inventory | safety threshold, cold-chain status, expiry (FEFO) সহ ৮ blood group × ৫ component-এর matrix। |
| `/TRANS/BloodRequests` | Blood Requisitions | ward / OT / ED / day-care থেকে inbound request; STAT 60-min / Routine 4-hour SLA সহ। |
| `/TRANS/Crossmatch` | Cross-Match | saline IS, 37°C/AHG, Coombs phase জুড়ে compatibility test; শুধু Compatible unit reserved (72-hour validity); dual-witness sign-off। |
| `/TRANS/TransReports` | Reports | ৯টি report — Daily Stock, Donor Activity, TTI Reactive Log (DGHS), Cross-Match Activity, Wastage, Transfusion Reactions, Cold Chain Excursion, SBTC Quarterly Return। |

> prototype-এ থাকা অতিরিক্ত surface (TTI Screening, Component Processing, Cold Chain, Expiry, Issue/Dispatch, Reactions, SBTC Compliance, Camps) আজ উপরের controller গুলোর মধ্যে tab / sub-view হিসেবে আছে এবং মডিউল পরিণত হলে আলাদা হয়ে যাবে।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `trans` | Module root |
| `trans.blood-request` | Blood Requisitions |
| `trans.crossmatch` | Cross-Match |
| `trans.donor` | Donor Registry |

কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| BloodBankTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — সম্পূর্ণ workflow |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | [PCARE](PCARE.md) / [EMERG](EMERG.md) থেকে request raise করেন |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | Bedside pre-transfusion verification |

Slug pattern: `trans`, `blood`।

---

## 5. Key Features

- **Donor Registry** — NID verification এবং deferral tracking সহ।
- **Pre-Donation Screening** — SBTC 10-question + vitals + Hb ≥12.5 g/dL।
- **TTI Panel** — HIV-1/2, HBsAg, HCV, Syphilis, Malaria + ABO/Rh confirmation; reactive হলে incinerator + counselling + DGHS report-এ route হয়।
- **Component separation** — child-bag traceability সহ PRBC, FFP, Platelets, Cryoprecipitate।
- **Cold-chain monitoring** — প্রতি ৬০ সেকেন্ডে, out-of-range alarm এবং ৭-বছর retention সহ।
- **STAT 60-min বনাম Routine 4-hour** SLA — requisition-এ।
- **Cross-match** — 3-phase compatibility এবং dual-witness sign-off; 72-hour reservation সহ।
- **Barcode scan at issue** + unused unit-এর জন্য ৩০-মিনিট return window।
- **Transfusion reaction** — 8-step workup; severe হলে ২৪ঘণ্টার মধ্যে MD + DGHS-এ escalate।
- **SBTC compliance** single-pane — one-click Audit Pack generator সহ।

---

## 6. User Journeys (Full Workflow)

### Journey A — OT Cross-Match + Issue

**Actors:** Surgeon → Ward Nurse → Blood Bank Tech · **Trigger:** [OTM](OTM.md) case-এর জন্য ২ unit PRBC দরকার · **Outcome:** OR side-এ রক্ত, compatible, সময়মতো।

1. Requesting ward / OT `/TRANS/BloodRequests`-এ patient, group, component, quantity, indication, priority সহ requisition submit করে।
2. Patient sample blood bank-এ আসে; tech `/TRANS/Crossmatch`-এ cross-match করে — ৩ phase (saline IS, 37°C/AHG, Coombs)।
3. Compatible unit ৭২ ঘণ্টা reserve হয়; dual-witness compatibility sign off করে।
4. Issue-এ nurse requisition + unit barcode scan করে → cold-box dispatch; delivery timer শুরু হয়।
5. Bedside-এ line শুরুর আগে 2-nurse pre-transfusion verification (patient ID + unit ID + group)।
6. Transfusion চলে; vitals monitored; [ACARE](ACARE.md)-এর মাধ্যমে patient bill auto-charged হয়।

### Journey B — Emergency O-Neg for ED

**Actors:** ED Doctor → Blood Bank Tech · **Trigger:** [EMERG](EMERG.md) resus-এ unstable trauma · **Outcome:** <১০ মিনিটে pre-crossmatch ২ unit O-neg issued।

1. ED doctor [EMERG](EMERG.md)-এ STAT request raise করে → `/TRANS/BloodRequests`-এ Priority = Emergency row।
2. Tech `/TRANS/BloodInventory` থেকে ২ O-neg PRBC নেয় — সঙ্গে সঙ্গে scan out (pre-crossmatch emergency release)।
3. Written justification নেওয়া হয়; record-এর জন্য post-issue crossmatch করা হয়।
4. পরে incompatibility ধরা পড়লে reaction protocol trigger হয় এবং monitored হয়।

### Journey C — Donor Drive (Camp)

**Actors:** Camp Lead + Medical Officer · **Trigger:** Scheduled corporate / community drive · **Outcome:** donation collected; TTI-processed।

1. Camp scheduled হয়; offline-capable device donor registration `/TRANS/Donors`-এ sync করে।
2. Camp-এ tablet-এ pre-donation screening — vitals + 10-Q + Hb।
3. Eligible donor-দের phlebotomise করা হয়; bag label হয়; cold transport-এ blood bank-এ ফেরে।
4. আসার পর bag গুলো TTI-এর মধ্য দিয়ে processed হয়; শুধু TTI-cleared bag component separation-এ যায়।
5. Camp report `/TRANS/TransReports` donor activity-তে summarised হয়।

### Journey D — TTI Reactive Path

**Actors:** Tech → MO → Donor Counsellor · **Trigger:** TTI-তে HIV/HBV/HCV reactive · **Outcome:** bag destroy; donor counselled; DGHS notified।

1. TTI result reactive → bag segregate হয়; NOT-RELEASED status; incinerator-এ route হয়।
2. Donor `/TRANS/Donors`-এ **Permanent Defer** flag হয়; deferral reason record হয়।
3. Counsellor donor counselling schedule করে; confirmatory testing recommend করা হয়।
4. `/TRANS/TransReports` TTI Reactive Log থেকে DGHS 24-hour notification auto-generate হয়।

### Journey E — Cold-Chain Excursion

**Actors:** On-call MO · **Trigger:** storage unit temperature 2-6°C range-এর বাইরে · **Outcome:** excursion logged; bag assessed; usable বনাম discard।

1. Sensor reading out-of-range হলে multi-channel alarm trigger হয় (SMS + app + console)।
2. MO SLA-এর মধ্যে respond করে; duration + peak excursion assess করে।
3. সেই unit-এর bag গুলো **Under Review** flag হয়; assessment শেষ না হওয়া পর্যন্ত segregate থাকে।
4. SBTC protocol অনুযায়ী সিদ্ধান্ত — bag salvageable, downgrade, বা destroy।
5. Event `/TRANS/TransReports` Cold Chain Excursion report-এ captured হয়; ৭-বছর retention।

### Journey F — Transfusion Reaction

**Actors:** Bedside Nurse → MO → Blood Bank · **Trigger:** transfusion চলাকালে রোগী react করে · **Outcome:** Stop, workup, report।

1. Nurse transfusion বন্ধ করে; bag ও line সংরক্ষণ করে; [PCARE](PCARE.md)-এ vitals + symptom নেয়।
2. `/TRANS/BloodRequests`-এ requisition **Reaction**-এ flip হয় → 8-step workup checklist চালু হয়।
3. Bag blood bank-এ ফেরত যায়; post-transfusion sample-এ re-cross-match + direct Coombs।
4. Severity I-IV classify হয়; severe → ২৪ঘণ্টার মধ্যে MD + DGHS-এ escalate।
5. Root cause documented হয়; donor / bag / process review।

### Journey G — SBTC / DGHS Quarterly Return

**Actors:** Blood Bank Manager · **Trigger:** End-of-quarter compliance return · **Outcome:** return submitted; audit pack archived।

1. Manager `/TRANS/TransReports`-এ → **SBTC Quarterly Return** donor, collection, TTI, issue, reaction, wastage data compile করে।
2. **SBTC Compliance** tile-এ cross-check — licence validity, MO credentials, last inspection।
3. One-click **Audit Pack** sealed PDF bundle generate করে।
4. SBTC portal-এ submit হয়; archive হয়; gap item closure পর্যন্ত tracked হয়।

---

## 7. Related Modules

- [EMERG](EMERG.md) — STAT emergency blood issue।
- [OTM](OTM.md) — intra-op requisition।
- [PAMS](PAMS.md) / [WBM](WBM.md) — inpatient transfusion order।
- [DCARE](DCARE.md) — scheduled transfusion session।
- [PCARE](PCARE.md) — pre-transfusion order + reaction documentation।
- [LIS](LIS.md) — TTI testing platform।
- [ACARE](ACARE.md) — billing।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/TRANS_Menu_Structure.md](../../HMS.Web/docs/all/TRANS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/TRANS_Task_List.md](../../HMS.Web/docs/all/TRANS_Task_List.md)
- Prototype: [HMS.Web/docs/all/TRANS_Prototype.html](../../HMS.Web/docs/all/TRANS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#trans--transfusion--blood-bank)
