# IMS — Inventory Management

**Module code:** `IMS`
**Area folder:** [HMS.Web/Areas/IMS/](../../HMS.Web/Areas/IMS/)
**Sidebar group:** *Inventory Management* · icon `fa fa-cubes` · order `26`
**Status:** 🟡 ~10% — stub controllers; inventory dashboard prototype live

---

## 1. Overview

IMS owns the hospital's **non-pharmacy inventory** (pharmacy is [PHAR](PHAR.md), café is [CAFE](CAFE.md)) — pharma + surgical + consumables + lab reagents + linen + dietary + housekeeping + BME spares + stationery. 12 physical stores (Central, OT, ICU, Pharmacy, Lab, Linen, Cold Storage) with bin-level tracking; reservations for tomorrow's OT cases; cycle counting with ABC/VED analysis; department consumption with budget vs actual.

Primary users: **InventoryManager**. Interfaces heavily with [SCM](SCM.md) for PR→PO→GRN lifecycle and [ACC](ACC.md) for stock-adjustment postings.

---

## 2. Menu & Submenu

```
Inventory Management (IMS)
├── Dashboard                           → /IMS/ImsDashboard
├── Item Master
│   ├── Item                            → /IMS/Item
│   ├── Item Category                   → /IMS/ItemCategory
│   ├── Item Type                       → /IMS/ItemType
│   ├── Categories & UoM                → /IMS/CategoriesUom
│   ├── UOM                             → /IMS/UOM
│   ├── UOM Type                        → /IMS/UOMType
│   └── Barcodes                        → /IMS/Barcodes
├── Stores
│   ├── Store                           → /IMS/Store
│   ├── Stores & Locations              → /IMS/StoresLocations
│   ├── Stock Levels                    → /IMS/StockLevels
│   └── Reorder Management              → /IMS/ReorderManagement
├── Movements
│   ├── Stock In                        → /IMS/StockIn
│   ├── Issue Voucher                   → /IMS/IssueVoucher
│   ├── Inter-Store Transfer            → /IMS/InterStoreTransfer
│   └── Stock Adjustments               → /IMS/StockAdjustments
├── Operations
│   ├── Stock Reservations              → /IMS/StockReservations
│   ├── Cycle Count                     → /IMS/CycleCount
│   └── Department Consumption          → /IMS/DepartmentConsumption
├── Config
│   └── Inventory Configuration         → /IMS/InventoryConfiguration
└── Insights
    ├── ABC / VED Analysis              → /IMS/AbcVedAnalysis
    └── Reports                         → /IMS/ImsReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/IMS/ImsDashboard` | Dashboard | 6 KPIs — total SKUs, inventory value, below reorder, near-expiry, daily movements, cycle-count accuracy. |
| `/IMS/Item` | Item | Item master — 8,427+ SKUs. |
| `/IMS/ItemCategory` | Item Category | 3-level category (14 → 84 → ~280). |
| `/IMS/ItemType` | Item Type | Item type master. |
| `/IMS/CategoriesUom` | Categories + UoM combined | Combined admin surface. |
| `/IMS/UOM` | UOM master | 38 UoMs with multi-step conversions. |
| `/IMS/UOMType` | UOM Type | UoM grouping. |
| `/IMS/Barcodes` | Barcodes & QR | GS1-128 / QR (batch+expiry) / EAN-13; Avery print sheets. |
| `/IMS/Store` | Store | Store master. |
| `/IMS/StoresLocations` | Stores & Locations | 12 physical stores with bin-level + custodian. |
| `/IMS/StockLevels` | Stock Levels | Cross-store matrix with min / ROP / max + colour-coded status. |
| `/IMS/ReorderManagement` | Reorder Management | Auto-generated reorder list; one-click batch push to [SCM](SCM.md). |
| `/IMS/StockIn` | Stock In | Inbound receipts — [SCM](SCM.md) GRN, inter-store, vendor returns, patient returns, manual. |
| `/IMS/IssueVoucher` | Issue Voucher | Dispatch to department / OT / ward / patient; auto-FEFO batch selection. |
| `/IMS/InterStoreTransfer` | Inter-Store Transfer | Send/receive with 4h dispatch-to-receive SLA. |
| `/IMS/StockAdjustments` | Adjustments | Damage / expiry / theft / found / QC reject; value-tier approval; GL posting. |
| `/IMS/StockReservations` | Reservations | Pre-allocate for tomorrow's [OTM](OTM.md) cases; 2h post-scheduled auto-expiry. |
| `/IMS/CycleCount` | Cycle Count | ABC-driven rotational count; dual-blind counter + auditor; mobile PWA. |
| `/IMS/DepartmentConsumption` | Department Consumption | Per-department actual vs budget vs PY same period. |
| `/IMS/InventoryConfiguration` | Inventory Configuration | Global config (methods, thresholds). |
| `/IMS/AbcVedAnalysis` | ABC / VED | Dual-axis 9-quadrant matrix; auto-applies stock policy. |
| `/IMS/ImsReports` | Reports | 8 reports — Stock Status, Reorder, Expiry, Dept Consumption, Slow/Dead, Variance, GL Recon, DGDA Pharma Audit. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ims` | Module root |
| `ims.stock` | Stock Levels / Reorder / Reservations |
| `ims.issue` | Issue Voucher |
| `ims.transfer` | Inter-Store Transfer |
| `ims.cycle-count` | Cycle Count |

C# constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

| C# constant | Slug |
|-------------|------|
| `Permissions.Settings.MaterialConfiguration` | `Permissions.Conf.Material` |
| `Permissions.Settings.MaterialCategoryConfiguration` | `Permissions.Conf.MaterialCat` |
| `Permissions.Settings.WarehouseConfiguration` | `Permissions.Conf.Warehouse` |
| `Permissions.Settings.MeasurementUnitConfiguration` | `Permissions.Conf.MeasurementUnit` |
| `Permissions.GoodsIssues.AddEdit` | `Permissions.GI.C` |
| `Permissions.StoreRequisitions.AddEdit` | `Permissions.SR.C` |
| `Permissions.Reports.MaterialStockReport` | `Permissions.RPT.MaterialStock` |
| `Permissions.Reports.StoreInventoryReport` | `Permissions.RPT.StoreInventory` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — full IMS workflow |

Slug pattern: `ims`, `scm`, `ams`.

---

## 5. Key Features

- **12 bin-tracked stores** with per-custodian accountability.
- **Auto-FEFO batch selection** on issue voucher.
- **Reorder engine** — shows projected days-to-stockout; one-click push to [SCM](SCM.md).
- **Reservations** auto-pulled from [OTM](OTM.md) next-day schedule.
- **Inter-Store Transfer** 4h SLA; auto-lost after 24h.
- **Cycle Count** via mobile PWA with QR scan; dual-blind counter + auditor.
- **ABC × VED 9-quadrant matrix** auto-applies stock policy.
- **Stock adjustments** with value-tier approval and [ACC](ACC.md) GL posting.
- **DGDA Pharma Audit** report for regulator.

---

## 6. User Journeys (Full Workflow)

### Journey A — Item Issue to OT Case

**Actors:** Store Keeper → OT Coordinator · **Trigger:** [OTM](OTM.md) case reservation · **Outcome:** Items dispatched; stock deducted.

1. Nightly job reads [OTM](OTM.md) `/OTM/OTSchedule` → creates reservation on `/IMS/StockReservations`.
2. Morning of case, store keeper opens `/IMS/IssueVoucher` → picks reservation → FEFO batch auto-selected.
3. Barcode scan at issue; chain-of-custody captured; dispatched to OT.
4. Unconsumed 2h post-scheduled auto-returns to stock.

### Journey B — Reorder → SCM Push

**Actors:** Inventory Manager · **Trigger:** ROP alert · **Outcome:** PR created in [SCM](SCM.md).

1. `/IMS/ReorderManagement` lists items below ROP with days-to-stockout.
2. Manager reviews; bulk-selects; **Push to SCM** → PR created.
3. SCM converts to PO; supplier delivers → GRN on `/IMS/StockIn`.
4. Stock replenished; reorder list auto-refreshes.

### Journey C — Inter-Store Transfer

**Actors:** Sending Store + Receiving Store · **Trigger:** Urgent need / balancing · **Outcome:** Transfer complete; SLA tracked.

1. Send store creates `/IMS/InterStoreTransfer` with items + qty + destination.
2. Dispatch scanned; in-transit flag; 4h SLA timer.
3. Receive store scans; reconciles; accepts — stock transitions ownership.
4. >4h overdue → escalation; >24h → auto-lost with audit entry.

### Journey D — Cycle Count (ABC rotation)

**Actors:** Counter + Auditor · **Trigger:** Rotational schedule · **Outcome:** Variance reconciled; stock accurate.

1. `/IMS/CycleCount` picks items per ABC rotation (A items monthly, B quarterly, C annually).
2. Counter counts on mobile PWA; auditor independently counts; dual-blind.
3. Variance computed vs system; auto-tolerance rules flag high variance.
4. Accepted adjustments post via `/IMS/StockAdjustments` with [ACC](ACC.md) JV.

### Journey E — Stock Adjustment (damaged goods)

**Actors:** Store Keeper → Store Manager · **Trigger:** Damaged stock found · **Outcome:** Written off with approval + GL.

1. Keeper on `/IMS/StockAdjustments` → damage → photo evidence + quantity.
2. Value-tier routes to approver (Manager / Department Head / CFO).
3. Approved → stock decremented; [ACC](ACC.md) JV posted; root cause captured.

### Journey F — Expiry Exposure Management

**Actors:** Inventory Manager · **Trigger:** Weekly expiry review · **Outcome:** Use-first / transfer / discard.

1. `/IMS/ImsReports` Expiry report — items in <30 / <60 / <90 day buckets.
2. Manager prioritises — FEFO consumption, sister-hospital transfer, near-expiry discount.
3. Items expired auto-create adjustment workflow.

### Journey G — Department Consumption Review

**Actors:** Department Head + Manager · **Trigger:** Monthly review · **Outcome:** Budget variance actioned.

1. `/IMS/DepartmentConsumption` shows per-department actual vs budget vs PY.
2. Over-budget departments investigated — clinical need vs wastage.
3. Findings feed next-period budget tuning.

---

## 7. Related Modules

- [SCM](SCM.md) — PR → PO → GRN lifecycle.
- [ACC](ACC.md) — GL postings for stock movements + adjustments.
- [PHAR](PHAR.md) — separate but synchronised master.
- [OTM](OTM.md) — OR reservation source.
- [LIS](LIS.md) — reagent stock.
- [AMS](AMS.md) — capital items vs consumables boundary.
- [FIN](FIN.md) — inventory value in balance sheet.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/IMS_Menu_Structure.md](../../HMS.Web/docs/all/IMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/IMS_Task_List.md](../../HMS.Web/docs/all/IMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/IMS_Prototype.html](../../HMS.Web/docs/all/IMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ims--inventory-management-system)
