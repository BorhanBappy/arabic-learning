# WBM — Ward & Bed Management

**Module code:** `WBM`
**Area folder:** [HMS.Web/Areas/WBM/](../../HMS.Web/Areas/WBM/)
**Sidebar group:** *Ward & Bed Management* · icon `fa fa-th-large` · order `7`
**Status:** 🟡 ~15% — stub controllers, bed-map prototype live

---

## 1. Overview

WBM is the **live bed operations surface** — the authoritative map of every ward, room and bed in the hospital; the record of transfers between beds; the cleaning pipeline that flips a bed from Dirty → Cleaned → Available; and the ICU/HDU/Isolation sub-surfaces where every extra dimension (vent status, precaution type, SOFA/APACHE) matters. WBM is consulted by [PAMS](PAMS.md) at allocation time and by [HK](HK.md) at cleaning time.

Primary users: **WardNurse**, Bed Manager, Sister-in-Charge. Viewed constantly by [PAMS](PAMS.md), [EMERG](EMERG.md), and [OTM](OTM.md) for bed availability.

---

## 2. Menu & Submenu

```
Ward & Bed Management (WBM)
├── Overview
│   ├── Dashboard                       → /WBM/WbmDashboard
│   └── Live Bed Map                    → /WBM/BedMap
├── Bed Operations
│   ├── Wards & Rooms                   → /WBM/WardManagement
│   └── Allocate Bed                    → /WBM/BedAllocation
└── Insights
    └── Reports                         → /WBM/WbmReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/WBM/WbmDashboard` | Dashboard | 6 KPIs — total beds, occupied, vacant, cleaning, reserved, ALOS. Ward occupancy snapshot. |
| `/WBM/BedMap` | Live Bed Map | Visual floor-plan of any ward, beds color-coded (Occupied / Vacant / Cleaning / Reserved / Isolation / Maintenance). TV-friendly. |
| `/WBM/WardManagement` | Wards & Rooms | Master registry of 14 wards — type, floor, room count, bed count, daily tariff, specialty lock, Sister-in-Charge. |
| `/WBM/BedAllocation` | Allocate Bed | Patient-to-bed assignment with auto-match engine ranking top 3 candidate beds by fit score. |
| `/WBM/WbmReports` | Reports | 10 reports — Daily Census, Bed Occupancy, ALOS, Turnover, Readmission, Discharge Time, Waitlist, ICU Utilization. |

> Additional surfaces referenced in the prototype (Bed Status, Reservations, Transfers, Discharges, Waitlist, ICU/HDU, Isolation, Housekeeping, Census) are slated to split out from BedMap + BedAllocation as the module matures. They exist as tabs / sub-views today.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `wbm` | Module root |
| `wbm.bed-map` | Live Bed Map |
| `wbm.ward` | Ward & Room master |

No dedicated C# constants; gated by `wbm` slug pattern.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | **Primary** — bed ops + transfers |
| HousekeepingSupervisor | ✅ | 🟡 | ✅ | ⛔ | Cleaning queue + status flip |
| Nurse | ✅ | ⛔ | 🟡 | ⛔ | Read-only bed map + transfer prep |

Slug pattern: `wbm`, `pams`, `pcare`, `patient`, `hk`.

---

## 5. Key Features

- **Live Bed Map** — visual floor-plan with color-coded status, refreshed in near-real-time.
- **Auto-match allocation** — top 3 beds ranked by clinical fit, class, gender, isolation, companion.
- **Bed status machine** — Available → Reserved → Occupied → Discharged → Dirty → Cleaning → Cleaned → Available.
- **Reservations** with auto-expiry when patient doesn't arrive.
- **Transfer handoff** — dual sign-off (releasing + receiving nurse) with clinical packet.
- **ICU / HDU board** with vent, vasopressor, SOFA/APACHE columns.
- **Isolation management** with IPC SOPs and de-isolation criteria.
- **Daily census** midnight + noon snapshot; midnight used for DGHS returns.

---

## 6. User Journeys (Full Workflow)

### Journey A — Bed Allocation on Admission

**Actors:** Admissions Officer · **Trigger:** [PAMS](PAMS.md) financial clearance done · **Outcome:** Bed assigned; patient moved in.

1. Officer on `/WBM/BedAllocation` → selects request → enters care level, class preference, gender, isolation need, companion requirement.
2. Auto-match engine returns top 3 beds with composite fit score → officer picks best → **Reserve** for 30 min.
3. Status flips Reserved on `/WBM/BedMap` — visible to all other users immediately.
4. Patient arrives via [PAMS](PAMS.md) → Reserved → Occupied; reservation TTL cleared.

### Journey B — Intra-Hospital Transfer

**Actors:** WardNurse (releasing) + WardNurse (receiving) · **Trigger:** Clinical step-up (Ward → ICU) or step-down (ICU → Ward) · **Outcome:** Patient moved; both beds statuses updated.

1. Releasing nurse on `/WBM/BedMap` → selects patient → **Transfer** → picks destination bed.
2. Clinical handover packet auto-bundles last vitals, active meds, allergy flags, pending orders.
3. Receiving nurse reviews packet → clicks **Accept** (dual sign-off). Original bed → Dirty; new bed → Occupied.
4. [HK](HK.md) picks up cleaning task on released bed.

### Journey C — Discharge → Cleaning → Ready

**Actors:** Doctor → Discharge Desk → [HK](HK.md) Housekeeper · **Trigger:** Patient cleared for discharge · **Outcome:** Bed cycles back to Available.

1. Doctor on [PCARE](PCARE.md) marks Fit for Discharge → [PAMS](PAMS.md) final bill → patient leaves.
2. On checkout, bed flips to Dirty on `/WBM/BedMap`.
3. `/WBM/BedMap` Dirty beds feed [HK](HK.md) `/HK/HkSchedule` cleaning queue — Standard 25 min or Terminal 45-60 min.
4. Housekeeper marks Cleaned → supervisor inspects → bed flips to Available; next waiting-list patient auto-promotes.

### Journey D — Emergency Bed Hunt

**Actors:** Bed Manager · **Trigger:** ED sends critical patient; no ICU bed · **Outcome:** Step-down accelerated or overflow activated.

1. Bed Manager on `/WBM/BedMap` → ICU tab all full → opens ICU/HDU step-down recommender.
2. Engine lists ICU patients fit for step-down (score/vitals-based) → Bed Manager pings primary doctor.
3. Doctor approves → patient moved ICU → HDU via transfer workflow → ICU bed frees → critical ED patient takes it.
4. If no step-down candidates, `/WBM/BedAllocation` overflow protocol activates HDU or recovery bay as temporary ICU.

### Journey E — Isolation Admission

**Actors:** IPC Nurse · **Trigger:** Infectious disease suspected · **Outcome:** Patient in negative-pressure bed; PPE protocol active.

1. `/WBM/BedAllocation` with isolation need ticked → auto-match restricts to 6 isolation beds.
2. On admission, isolation view opens → captures indication, precaution type (Contact / Droplet / Airborne), pending tests.
3. All entries into the room require PPE doffing/donning log.
4. De-isolation criteria tracked — 2 consecutive negative cultures, fever-free 48h etc. — auto-releases isolation flag.

### Journey F — Ward Configuration (admin one-time)

**Actors:** Admin · **Trigger:** New ward opening or re-zoning · **Outcome:** Ward registered with beds, tariff, specialty rules.

1. Admin on `/WBM/WardManagement/Add` → enters ward name, floor, type (General / ICU / Cabin / ICCU / Nursery), Sister-in-Charge.
2. Adds rooms; adds beds per room with bed type ([PCARE BedType](PCARE.md)), gender restriction, amenities.
3. Sets daily tariff → auto-syncs to [ACARE](ACARE.md) medical service master.
4. Sets specialty lock rules (e.g., Cardiac Cabin reserved for Cardiology).
5. Ward appears on `/WBM/BedMap` immediately.

### Journey G — Daily Census for DGHS Return

**Actors:** Nursing Supervisor · **Trigger:** Midnight snapshot due · **Outcome:** Census locked; official return generated.

1. System auto-snapshots at 00:00 and 12:00 → rows locked, tamper-evident.
2. Nursing Supervisor on `/WBM/WbmReports` → Daily Census report → midnight row → exports PDF.
3. Per-ward ALOS and occupancy % computed vs running-average — variance flagged.
4. Submit to DGHS portal; archive for 7 years.

---

## 7. Related Modules

- [PAMS](PAMS.md) — admission pipeline consumes WBM allocation.
- [PCARE](PCARE.md) — inpatient chart anchored to bed.
- [EMERG](EMERG.md) — reserves beds for inbound criticals.
- [OTM](OTM.md) — post-op bed transfers from PACU.
- [HK](HK.md) — cleaning queue driven by WBM bed status.
- [ACARE](ACARE.md) — tariff sync.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/WBM_Menu_Structure.md](../../HMS.Web/docs/all/WBM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/WBM_Task_List.md](../../HMS.Web/docs/all/WBM_Task_List.md)
- Prototype: [HMS.Web/docs/all/WBM_Prototype.html](../../HMS.Web/docs/all/WBM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#wbm--ward--bed-management)
