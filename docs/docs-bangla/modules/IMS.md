# IMS — Inventory Management

**Module code:** `IMS`
**Area folder:** [HMS.Web/Areas/IMS/](../../HMS.Web/Areas/IMS/)
**Sidebar group:** *Inventory Management* · icon `fa fa-cubes` · order `26`
**Status:** 🟡 ~10% — stub কন্ট্রোলার; inventory dashboard prototype লাইভ

---

## 1. সংক্ষিপ্ত বিবরণ

IMS হাসপাতালের **non-pharmacy inventory** নিয়ন্ত্রণ করে (pharmacy হলো [PHAR](PHAR.md), café হলো [CAFE](CAFE.md)) — pharma + surgical + consumables + lab reagents + linen + dietary + housekeeping + BME spares + stationery। bin-level tracking সহ ১২টি physical store (Central, OT, ICU, Pharmacy, Lab, Linen, Cold Storage); আগামীকালের OT case-এর জন্য reservation; ABC/VED analysis সহ cycle counting; budget vs actual সহ department consumption।

প্রধান ব্যবহারকারী: **InventoryManager**। PR→PO→GRN lifecycle-এর জন্য [SCM](SCM.md) এবং stock-adjustment posting-এর জন্য [ACC](ACC.md)-এর সাথে ব্যাপকভাবে interface করে।

---

## 2. মেনু ও সাবমেনু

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

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/IMS/ImsDashboard` | Dashboard | ৬টি KPI — total SKUs, inventory value, below reorder, near-expiry, daily movements, cycle-count accuracy। |
| `/IMS/Item` | Item | Item master — 8,427+ SKU। |
| `/IMS/ItemCategory` | Item Category | ৩-স্তর category (14 → 84 → ~280)। |
| `/IMS/ItemType` | Item Type | Item type master। |
| `/IMS/CategoriesUom` | Categories + UoM combined | Combined admin surface। |
| `/IMS/UOM` | UOM master | multi-step conversion সহ ৩৮টি UoM। |
| `/IMS/UOMType` | UOM Type | UoM grouping। |
| `/IMS/Barcodes` | Barcodes & QR | GS1-128 / QR (batch+expiry) / EAN-13; Avery print sheet। |
| `/IMS/Store` | Store | Store master। |
| `/IMS/StoresLocations` | Stores & Locations | bin-level + custodian সহ ১২টি physical store। |
| `/IMS/StockLevels` | Stock Levels | min / ROP / max + colour-coded status সহ cross-store matrix। |
| `/IMS/ReorderManagement` | Reorder Management | Auto-generated reorder list; [SCM](SCM.md)-তে one-click batch push। |
| `/IMS/StockIn` | Stock In | Inbound receipt — [SCM](SCM.md) GRN, inter-store, vendor return, patient return, manual। |
| `/IMS/IssueVoucher` | Issue Voucher | department / OT / ward / patient-এ dispatch; auto-FEFO batch selection। |
| `/IMS/InterStoreTransfer` | Inter-Store Transfer | 4h dispatch-to-receive SLA সহ Send/receive। |
| `/IMS/StockAdjustments` | Adjustments | Damage / expiry / theft / found / QC reject; value-tier approval; GL posting। |
| `/IMS/StockReservations` | Reservations | আগামীকালের [OTM](OTM.md) case-এর জন্য pre-allocate; 2h post-scheduled auto-expiry। |
| `/IMS/CycleCount` | Cycle Count | ABC-driven rotational count; dual-blind counter + auditor; mobile PWA। |
| `/IMS/DepartmentConsumption` | Department Consumption | প্রতি-department actual vs budget vs PY same period। |
| `/IMS/InventoryConfiguration` | Inventory Configuration | Global config (methods, thresholds)। |
| `/IMS/AbcVedAnalysis` | ABC / VED | Dual-axis 9-quadrant matrix; stock policy auto-apply করে। |
| `/IMS/ImsReports` | Reports | ৮টি রিপোর্ট — Stock Status, Reorder, Expiry, Dept Consumption, Slow/Dead, Variance, GL Recon, DGDA Pharma Audit। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ims` | Module root |
| `ims.stock` | Stock Levels / Reorder / Reservations |
| `ims.issue` | Issue Voucher |
| `ims.transfer` | Inter-Store Transfer |
| `ims.cycle-count` | Cycle Count |

C# constants ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে):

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

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — সম্পূর্ণ IMS workflow |

Slug pattern: `ims`, `scm`, `ams`।

---

## 5. মূল বৈশিষ্ট্য

- per-custodian accountability সহ **১২টি bin-tracked store**।
- issue voucher-এ **Auto-FEFO batch selection**।
- **Reorder engine** — projected days-to-stockout দেখায়; [SCM](SCM.md)-তে one-click push।
- [OTM](OTM.md) next-day schedule থেকে auto-pull করা **Reservations**।
- **Inter-Store Transfer** 4h SLA; 24h পরে auto-lost।
- QR scan সহ mobile PWA-এর মাধ্যমে **Cycle Count**; dual-blind counter + auditor।
- **ABC × VED 9-quadrant matrix** stock policy auto-apply করে।
- value-tier approval এবং [ACC](ACC.md) GL posting সহ **Stock adjustment**।
- regulator-এর জন্য **DGDA Pharma Audit** রিপোর্ট।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — OT Case-এ Item Issue

**Actors:** Store Keeper → OT Coordinator · **Trigger:** [OTM](OTM.md) case reservation · **Outcome:** Item dispatched; stock deducted।

1. Nightly job [OTM](OTM.md) `/OTM/OTSchedule` পড়ে → `/IMS/StockReservations`-এ reservation তৈরি করে।
2. Case-এর সকালে, store keeper `/IMS/IssueVoucher` খোলে → reservation বাছাই করে → FEFO batch auto-selected।
3. issue-তে Barcode scan; chain-of-custody capture; OT-তে dispatched।
4. 2h post-scheduled অব্যবহৃত অংশ auto-return হয় stock-এ।

### Journey B — Reorder → SCM Push

**Actors:** Inventory Manager · **Trigger:** ROP alert · **Outcome:** [SCM](SCM.md)-তে PR তৈরি।

1. `/IMS/ReorderManagement` days-to-stockout সহ ROP-এর নিচের item তালিকাবদ্ধ করে।
2. Manager রিভিউ করে; bulk-select করে; **Push to SCM** → PR তৈরি।
3. SCM PO-তে রূপান্তরিত করে; supplier delivery দেয় → `/IMS/StockIn`-এ GRN।
4. Stock পুনঃপূরণ; reorder list auto-refresh হয়।

### Journey C — Inter-Store Transfer

**Actors:** Sending Store + Receiving Store · **Trigger:** Urgent need / balancing · **Outcome:** Transfer সম্পূর্ণ; SLA ট্র্যাক।

1. Send store items + qty + destination সহ `/IMS/InterStoreTransfer` তৈরি করে।
2. Dispatch scanned; in-transit flag; 4h SLA timer।
3. Receive store scan করে; reconcile করে; accept করে — stock ownership স্থানান্তরিত হয়।
4. >4h overdue → escalation; >24h → audit entry সহ auto-lost।

### Journey D — Cycle Count (ABC rotation)

**Actors:** Counter + Auditor · **Trigger:** Rotational schedule · **Outcome:** Variance reconciled; stock সঠিক।

1. `/IMS/CycleCount` ABC rotation অনুযায়ী item বাছাই করে (A items monthly, B quarterly, C annually)।
2. Counter mobile PWA-তে count করে; auditor স্বাধীনভাবে count করে; dual-blind।
3. system-এর বিপরীতে Variance গণনা; auto-tolerance rule high variance flag করে।
4. Accepted adjustment [ACC](ACC.md) JV সহ `/IMS/StockAdjustments`-এর মাধ্যমে পোস্ট হয়।

### Journey E — Stock Adjustment (damaged goods)

**Actors:** Store Keeper → Store Manager · **Trigger:** Damaged stock পাওয়া গেল · **Outcome:** approval + GL সহ write off।

1. Keeper `/IMS/StockAdjustments`-এ → damage → photo evidence + quantity।
2. Value-tier approver-এ রুট করে (Manager / Department Head / CFO)।
3. Approved → stock decremented; [ACC](ACC.md) JV পোস্ট; root cause capture।

### Journey F — Expiry Exposure Management

**Actors:** Inventory Manager · **Trigger:** Weekly expiry review · **Outcome:** Use-first / transfer / discard।

1. `/IMS/ImsReports` Expiry report — <30 / <60 / <90 day bucket-এ item।
2. Manager অগ্রাধিকার দেয় — FEFO consumption, sister-hospital transfer, near-expiry discount।
3. মেয়াদোত্তীর্ণ item auto adjustment workflow তৈরি করে।

### Journey G — Department Consumption Review

**Actors:** Department Head + Manager · **Trigger:** Monthly review · **Outcome:** Budget variance actioned।

1. `/IMS/DepartmentConsumption` প্রতি-department actual vs budget vs PY দেখায়।
2. Over-budget department তদন্ত করা হয় — clinical need vs wastage।
3. Finding পরবর্তী-period budget tuning-এ ফিড করে।

---

## 7. সম্পর্কিত মডিউল

- [SCM](SCM.md) — PR → PO → GRN lifecycle।
- [ACC](ACC.md) — stock movement + adjustment-এর জন্য GL posting।
- [PHAR](PHAR.md) — আলাদা কিন্তু synchronised master।
- [OTM](OTM.md) — OR reservation source।
- [LIS](LIS.md) — reagent stock।
- [AMS](AMS.md) — capital items vs consumables boundary।
- [FIN](FIN.md) — balance sheet-এ inventory value।

---

## 8. রেফারেন্স ডকুমেন্ট

- Menu structure: [HMS.Web/docs/all/IMS_Menu_Structure.md](../../HMS.Web/docs/all/IMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/IMS_Task_List.md](../../HMS.Web/docs/all/IMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/IMS_Prototype.html](../../HMS.Web/docs/all/IMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ims--inventory-management-system)
