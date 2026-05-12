# AMS — Assets Management

**Module code:** `AMS`
**Area folder:** [HMS.Web/Areas/AMS/](../../HMS.Web/Areas/AMS/)
**Sidebar group:** *Assets Management* · icon `fa fa-desktop` · order `27`
**Status:** 🟡 ~15% — stub controllers; asset operations prototype live

---

## 1. Overview

AMS is the **fixed-asset register + lifecycle management** — 8,247+ assets across 10 zones covering BME (biomedical equipment), IT, furniture, vehicles, utilities. Captures procurement → tagging → deployment → inter-department transfer → maintenance (PM / CM) → AMC & warranty → audit → depreciation → disposal. Tightly integrated with [CSSD](CSSD.md) for sterilizer PM, [MC](MC.md) for IT monitoring, [IMS](IMS.md) for consumables vs capital boundary.

Primary users: **InventoryManager**, **ITAdmin**. Depreciation posts monthly to [FIN](FIN.md) GL.

---

## 2. Menu & Submenu

```
Assets Management (AMS)
├── Overview
│   ├── Asset Dashboard                 → /AMS/AssetDashboard
│   └── Asset Reports                   → /AMS/AssetReports
├── Asset Lifecycle
│   ├── Asset Register                  → /AMS/AssetRegister
│   ├── Asset Procurement               → /AMS/AssetProcurement
│   └── Asset Allocation                → /AMS/AssetAllocation
├── Maintenance
│   └── Asset Maintenance               → /AMS/AssetMaintenance
├── Finance & Compliance
│   ├── Asset Depreciation              → /AMS/AssetDepreciation
│   ├── Asset Audit                     → /AMS/AssetAudit
│   └── Asset Disposal                  → /AMS/AssetDisposal
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/AMS/AssetDashboard` | Dashboard | 6 KPIs — Total Assets, BME/IT share, PM Due, AMC Expiring, Audit Coverage. Recently updated + distribution chart. |
| `/AMS/AssetRegister` | Asset Register | Master register — 8,247 assets with tag #, category, location, acquisition, NBV, condition, status. |
| `/AMS/AssetProcurement` | Asset Procurement | Capital procurement workflow — distinct from [SCM](SCM.md) consumables. |
| `/AMS/AssetAllocation` | Deployment & Allocation | Issue from Central Store + inter-dept transfer + return; custodian sign-off + chain-of-custody. |
| `/AMS/AssetMaintenance` | Maintenance | PM (preventive) + CM (corrective) job board — 4 KPIs (PM Due, Overdue, CM Open, Done MTD). AMC & Warranty view. |
| `/AMS/AssetDepreciation` | Depreciation | Monthly depreciation posting — 4 KPIs (Gross Block, Acc Dep, NBV, FY Annual Dep). Run posts JV to [FIN](FIN.md). |
| `/AMS/AssetAudit` | Physical Audit | Annual verification cycle; per-department passes; auditor mobile PWA with QR. |
| `/AMS/AssetDisposal` | Disposal | Retirement workflow with 6-step multi-level approval; scrap value capture; BMET + Director + COO sign. |
| `/AMS/AssetReports` | Reports | 12 reports — Register, Fixed Asset Schedule II, Depreciation Posting, Movement, PM Compliance, Breakdown / Downtime, AMC Spend, Warranty Forecast, Audit Discrepancy, Utilization, Disposal Register, Tagging Coverage. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ams` | Module root |
| `ams.register` | Asset Register |
| `ams.maintenance` | Maintenance + AMC |
| `ams.depreciation` | Depreciation posting |

No dedicated C# permission constants beyond those shared with IMS.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — asset lifecycle |
| ITAdmin | ✅ | ✅ | ✅ | ⛔ | IT asset subset + [MC](MC.md) integration |

Slug pattern: `ams`.

---

## 5. Key Features

- **Asset register** with QR + barcode auto-print at onboarding.
- **Asset Map** by location across 10 zones with NBV roll-up.
- **Tagging Coverage** metrics + bulk Zebra label print.
- **Deployment / Transfer / Return** with dual sign-off.
- **PM Schedule** driven by PM frequency per asset; AMC & Warranty pipeline.
- **Shortages / Failures** auto-route to BME workshop or disposal.
- **Monthly Depreciation Run** posts JV to [FIN](FIN.md) GL.
- **Physical Audit PWA** with QR scan; per-dept coverage tracking.
- **Disposal** 6-step workflow — BMET clearance + Director + COO approval + scrap value.

---

## 6. User Journeys (Full Workflow)

### Journey A — New Asset Onboarding

**Actors:** Procurement → BMET · **Trigger:** Capital asset delivered · **Outcome:** Asset tagged and registered.

1. `/AMS/AssetProcurement` receives capital asset post-[SCM](SCM.md) GRN.
2. `/AMS/AssetRegister/Add` — classification + financial + lifecycle + depreciation method + PM frequency.
3. On save, QR + barcode label auto-print on Zebra → physically affixed to asset.
4. Asset now visible in register + map; PM schedule starts.

### Journey B — Inter-Department Transfer

**Actors:** Sending Dept + Receiving Dept · **Trigger:** Asset moved across departments · **Outcome:** Custody transferred.

1. `/AMS/AssetAllocation` → Transfer tab → select asset + destination + reason.
2. Out-side custodian signs off; transit flag.
3. In-side custodian scans QR; signs on receipt; asset location updates.

### Journey C — Preventive Maintenance Cycle

**Actors:** BMET Technician · **Trigger:** PM due · **Outcome:** PM done, logged, asset certified.

1. `/AMS/AssetMaintenance` shows PM due list with asset + type + due date.
2. Tech performs PM; records measurements; attaches photos; updates status.
3. If issue found, converts to Corrective (CM) job.
4. PM compliance % visible on `/AMS/AssetReports`.

### Journey D — Corrective Maintenance (breakdown)

**Actors:** User → BMET → Vendor · **Trigger:** Asset failure · **Outcome:** Repaired or escalated to disposal.

1. User raises job via `/AMS/AssetMaintenance` → priority + photo.
2. BMET triages; in-house repair if possible, else vendor under AMC / warranty.
3. Downtime hours + cost captured; feeds breakdown report.
4. If uneconomical, `/AMS/AssetDisposal` workflow launched.

### Journey E — Annual Physical Audit

**Actors:** Auditor · **Trigger:** Annual verification cycle · **Outcome:** Discrepancies reconciled.

1. `/AMS/AssetAudit` mobile PWA — auditor scans QR at each asset.
2. Scan confirms presence; missing assets flagged as discrepancy.
3. Per-dept pass %; open discrepancies tracked to closure.

### Journey F — Monthly Depreciation Run

**Actors:** Finance Accountant · **Trigger:** Month-end · **Outcome:** Depreciation JV posted.

1. `/AMS/AssetDepreciation` computes per-asset monthly dep per method (SLM / WDV).
2. Run reviews per-category totals; CFO approves.
3. Single consolidated JV posts to [FIN](FIN.md) / [ACC](ACC.md) GL.

### Journey G — Disposal Approval (6-step)

**Actors:** BMET → Director → COO · **Trigger:** End-of-life or uneconomical · **Outcome:** Asset written off + scrap value posted.

1. `/AMS/AssetDisposal/Add` → asset + reason + condition + disposal method (Scrap / Sale / Donation).
2. BMET clearance — no ongoing data + de-identification done.
3. Director approval + COO approval for high-value.
4. Scrap value recorded; asset marked Disposed; gain/loss posted to [FIN](FIN.md).
5. Record retained 7 years per audit requirement.

---

## 7. Related Modules

- [SCM](SCM.md) — capital procurement source.
- [FIN](FIN.md) — depreciation + disposal GL.
- [MC](MC.md) — IT asset health monitoring integration.
- [CSSD](CSSD.md) — sterilizer PM + validation.
- [BDI](BDI.md) — biometric devices are assets.
- [HRM](HRM.md) — assets assigned to employees.
- [IMS](IMS.md) — consumables vs capital asset boundary.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/AMS_Menu_Structure.md](../../HMS.Web/docs/all/AMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/AMS_Task_List.md](../../HMS.Web/docs/all/AMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/AMS_Prototype.html](../../HMS.Web/docs/all/AMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ams--assets-management-system)
