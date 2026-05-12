# SCM — Supply Chain Management

**Module code:** `SCM`
**Area folder:** [HMS.Web/Areas/SCM/](../../HMS.Web/Areas/SCM/)
**Sidebar group:** *Supply Chain* · icon `fa fa-truck` · order `25`
**Status:** 🟡 ~10% — stub controllers; procurement workbench prototype live

---

## 1. Overview

SCM is the **procurement engine** — Purchase Request (PR) from [IMS](IMS.md) / [PHAR](PHAR.md), Letter of Indent, RFQ Comparison, Purchase Order (PO), PO Delivery Date, Goods Inspection Notes, Material/Purchase Receipt Notes (GRN), Daily Receipt, Supplier master, Tax / Billing / Procurement term structures, Bar-code generation on receipt, and return workflows (expiry, purchase return, outward gate pass).

Primary users: **InventoryManager**. Supplier invoices hand off to [ACC](ACC.md) AP / [FIN](FIN.md) AP workflows.

---

## 2. Menu & Submenu

```
Supply Chain (SCM)
├── Procurement
│   ├── Purchase Request                → /SCM/PurchaseRequest
│   ├── Letter of Indent                → /SCM/LetterOfIndent
│   ├── RFQ Comparison                  → /SCM/RFQComparison
│   ├── PR / EOQ Workbench              → /SCM/PREoqWorkbench
│   ├── Purchase                        → /SCM/Purchase
│   ├── Central Purchase Order          → /SCM/CentralPurchaseOrder
│   └── PO Delivery Date                → /SCM/PODeliveryDate
├── Receiving
│   ├── Goods Inspection Notes          → /SCM/GoodsInspectionNotes
│   ├── Material Receipt Notes          → /SCM/MaterialReceiptNotes
│   ├── Purchase Receipt                → /SCM/PurchaseReceipt
│   └── Daily Receipt                   → /SCM/DailyReceipt
├── Returns & Gate
│   ├── Expiry Item Return              → /SCM/ExpiryItemReturn
│   ├── Purchase Return                 → /SCM/PReturn
│   └── Outward Gate Pass               → /SCM/OutwardGatePass
├── Barcodes
│   └── Bar-code Generation             → /SCM/BarCodeGeneration
└── Master Data
    ├── Supplier                        → /SCM/Supplier
    ├── Billing Structures              → /SCM/BillingStructures
    ├── Tax Structures                  → /SCM/TaxStructures
    ├── Procurement Terms               → /SCM/ProcurementTerms
    └── Budget Limitation               → /SCM/BudgetLimitation
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/SCM/PurchaseRequest` | Purchase Request | PRs from IMS reorder / ad-hoc departments; multi-level approval by value. |
| `/SCM/LetterOfIndent` | Letter of Indent | Formal indent document to vendor panel. |
| `/SCM/RFQComparison` | RFQ Comparison | Side-by-side supplier quotes; price / lead-time / quality score. |
| `/SCM/PREoqWorkbench` | PR / EOQ Workbench | Economic Order Quantity + consolidation workbench. |
| `/SCM/Purchase` | Purchase Order | PO creation with terms + delivery + payment schedule. |
| `/SCM/CentralPurchaseOrder` | Central PO | Corporate-level consolidated PO for multi-branch. |
| `/SCM/PODeliveryDate` | PO Delivery Date | Supplier delivery date tracker; ageing alerts. |
| `/SCM/GoodsInspectionNotes` | Goods Inspection | QC inspection on receipt — accept / reject / conditional. |
| `/SCM/MaterialReceiptNotes` | MRN (Material GRN) | Material-type GRN with batch/expiry/lot. |
| `/SCM/PurchaseReceipt` | Purchase Receipt | Commercial receipt binding to supplier invoice. |
| `/SCM/DailyReceipt` | Daily Receipt | Daily log of all receipts for reconciliation. |
| `/SCM/ExpiryItemReturn` | Expiry Return | Return to supplier for near-expiry items (per contract). |
| `/SCM/PReturn` | Purchase Return | Return on QC reject / damaged goods. |
| `/SCM/OutwardGatePass` | Outward Gate Pass | Security gate pass for outbound items (returns, transfers). |
| `/SCM/BarCodeGeneration` | Barcode Generation | Internal SKU barcode on receipt. |
| `/SCM/Supplier` | Supplier master | Vendor registry + credentials + performance scorecard. |
| `/SCM/BillingStructures` | Billing Structures | Billing term templates. |
| `/SCM/TaxStructures` | Tax Structures | Tax rule templates (VAT / SD). |
| `/SCM/ProcurementTerms` | Procurement Terms | Contractual terms library (Incoterms / payment / warranty). |
| `/SCM/BudgetLimitation` | Budget Limitation | Department budget caps applied to PR approval. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `scm` | Module root |
| `scm.purchase-order` | Purchase Order / Central PO |
| `scm.supplier` | Supplier master |
| `scm.grn` | GRN (Material + Purchase Receipt) |

C# constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

| C# constant | Slug |
|-------------|------|
| `Permissions.PurchaseOrders.ListView` | `Permissions.PO.LV` |
| `Permissions.PurchaseOrders.AddEdit` | `Permissions.PO.C` |
| `Permissions.PurchaseOrders.Delete` | `Permissions.PO.D` |
| `Permissions.GoodsReceives.AddEdit` | `Permissions.GR.C` |
| `Permissions.Vendors.ListView` | `Permissions.Ven.LV` |
| `Permissions.Vendors.AddEdit` | `Permissions.Ven.C` |
| `Permissions.Settings.PaymentTermsConfiguration` | `Permissions.Conf.PaymentTerms` |
| `Permissions.Settings.ShippingTermsConfiguration` | `Permissions.Conf.ShippingTerms` |
| `Permissions.Reports.VendorLedgerReport` | `Permissions.RPT.VendorLedger` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — PR / PO / GRN |

Slug pattern: `scm`, `ims`.

---

## 5. Key Features

- **Multi-level PR approval** by value tier.
- **RFQ Comparison** — side-by-side quotes with weighted scoring.
- **EOQ Workbench** — consolidation across departments for better pricing.
- **3-way Matching** at invoice time — PO + GRN + Invoice must tally before AP posting.
- **Goods Inspection** — accept / reject / conditional with QC sign-off.
- **Central PO** for multi-branch consolidated orders.
- **Supplier Scorecard** with on-time delivery / quality / price competitiveness.
- **Expiry Return** per contract terms to supplier (as opposed to internal destruction).
- **Gate Pass** integration with [MC](MC.md) / security for physical outbound control.
- **Budget Limitation** caps PR against department budget.

---

## 6. User Journeys (Full Workflow)

### Journey A — PR → PO → GRN → Invoice

**Actors:** Department → Procurement → Supplier → Store · **Trigger:** Department / IMS reorder · **Outcome:** Goods received; invoice paid.

1. PR raised from [IMS](IMS.md) `/IMS/ReorderManagement` or `/SCM/PurchaseRequest/Add` → routes per value tier.
2. Procurement consolidates via `/SCM/PREoqWorkbench`; RFQs sent; `/SCM/RFQComparison` picks best quote.
3. `/SCM/Purchase/Add` PO issued with terms + delivery date; supplier confirms.
4. Delivery arrives — `/SCM/GoodsInspectionNotes` QC; pass → `/SCM/MaterialReceiptNotes` GRN; batch/expiry captured; barcodes printed.
5. Stock lands in [IMS](IMS.md) `/IMS/StockIn`.
6. Supplier invoice received — 3-way match PO/GRN/Invoice → posts to [ACC](ACC.md) AP; scheduled on [FIN](FIN.md) payment run.

### Journey B — RFQ with Multiple Vendors

**Actors:** Procurement Officer · **Trigger:** High-value / strategic item · **Outcome:** Best vendor selected.

1. Officer on `/SCM/RFQComparison` invites 3+ vendors.
2. Quotes received; captured side-by-side — price / lead-time / quality / warranty.
3. Weighted score; recommendation; final approval by Purchase Committee for >₹5L.
4. PO to winner; runners-up kept on standby list.

### Journey C — Expiry Return to Supplier

**Actors:** Store Keeper · **Trigger:** Near-expiry items per contract return clause · **Outcome:** Items returned; credit note.

1. `/SCM/ExpiryItemReturn` lists contract-eligible items near expiry.
2. Return initiated; supplier acknowledges; items scanned out via `/SCM/OutwardGatePass`.
3. Supplier issues credit note; AP offset.

### Journey D — QC Reject Purchase Return

**Actors:** QC Inspector · **Trigger:** Incoming quality fails · **Outcome:** Return or scrap per contract.

1. `/SCM/GoodsInspectionNotes` → Reject with reason.
2. `/SCM/PReturn` raised; outbound gate pass; replacement PO demanded if covered.
3. Supplier performance scorecard reflects rejection.

### Journey E — Supplier Onboarding

**Actors:** Procurement Lead · **Trigger:** New vendor approved · **Outcome:** Vendor live in master.

1. `/SCM/Supplier/Add` → captures trade licence, TIN/BIN, bank details, product categories.
2. Credentials validated; MOU signed.
3. Supplier live; first trial order placed; scorecard tracks performance.

### Journey F — Central PO for Multi-Branch

**Actors:** Central Procurement · **Trigger:** Quarterly consolidation · **Outcome:** Volume pricing.

1. Branches submit consolidated requirements to `/SCM/PREoqWorkbench`.
2. `/SCM/CentralPurchaseOrder` issued at corporate level with branch-wise delivery splits.
3. Each branch GRN against central PO; stock lands locally; billing central.

### Journey G — Gate Security + Outward

**Actors:** Store + Security · **Trigger:** Outbound item (return / transfer / disposal) · **Outcome:** Gate pass issued; security releases.

1. `/SCM/OutwardGatePass/Add` captures items + reason + destination + driver.
2. Authorised signatory approves; security scans pass at gate.
3. Event logged; [MC](MC.md) CCTV cross-link available.

---

## 7. Related Modules

- [IMS](IMS.md) — PR source + GRN destination.
- [PHAR](PHAR.md) — drug procurement path.
- [ACC](ACC.md) — AP invoice posting.
- [FIN](FIN.md) — payment run + vendor ledger.
- [AMS](AMS.md) — asset procurement flow.
- [MC](MC.md) — gate pass / security.
- [CAFE](CAFE.md) — raw material indent route.

---

## 8. Reference Docs

- Task list: [HMS.Web/docs/all/SCM_Task_List.md](../../HMS.Web/docs/all/SCM_Task_List.md)
- Prototype: [HMS.Web/docs/all/SCM_Prototype.html](../../HMS.Web/docs/all/SCM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
