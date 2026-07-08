# SCM — Supply Chain Management

**Module code:** `SCM`
**Area folder:** [HMS.Web/Areas/SCM/](../../HMS.Web/Areas/SCM/)
**Sidebar group:** *Supply Chain* · icon `fa fa-truck` · order `25`
**Status:** 🟡 ~10% — stub controller; procurement workbench prototype চালু আছে

---

## 1. সংক্ষিপ্ত পরিচিতি

SCM হলো **procurement engine** — [IMS](IMS.md) / [PHAR](PHAR.md) থেকে Purchase Request (PR), Letter of Indent, RFQ Comparison, Purchase Order (PO), PO Delivery Date, Goods Inspection Notes, Material/Purchase Receipt Notes (GRN), Daily Receipt, Supplier master, Tax / Billing / Procurement term structures, receipt-এ bar-code generation, এবং return workflows (expiry, purchase return, outward gate pass)।

প্রধান ব্যবহারকারী: **InventoryManager**। Supplier invoices [ACC](ACC.md) AP / [FIN](FIN.md) AP workflows-এ হ্যান্ড অফ করে।

---

## 2. মেনু ও সাবমেনু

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

| Route | Page | কী কাজের জন্য |
|-------|------|---------------|
| `/SCM/PurchaseRequest` | Purchase Request | IMS reorder / ad-hoc departments থেকে PRs; value অনুযায়ী multi-level approval। |
| `/SCM/LetterOfIndent` | Letter of Indent | Vendor panel-এ formal indent document। |
| `/SCM/RFQComparison` | RFQ Comparison | পাশাপাশি supplier quotes; price / lead-time / quality score। |
| `/SCM/PREoqWorkbench` | PR / EOQ Workbench | Economic Order Quantity + consolidation workbench। |
| `/SCM/Purchase` | Purchase Order | terms + delivery + payment schedule সহ PO creation। |
| `/SCM/CentralPurchaseOrder` | Central PO | Multi-branch-এর জন্য corporate-level consolidated PO। |
| `/SCM/PODeliveryDate` | PO Delivery Date | Supplier delivery date tracker; ageing alerts। |
| `/SCM/GoodsInspectionNotes` | Goods Inspection | receipt-এ QC inspection — accept / reject / conditional। |
| `/SCM/MaterialReceiptNotes` | MRN (Material GRN) | batch/expiry/lot সহ Material-type GRN। |
| `/SCM/PurchaseReceipt` | Purchase Receipt | Supplier invoice-এ binding commercial receipt। |
| `/SCM/DailyReceipt` | Daily Receipt | reconciliation-এর জন্য সব receipt-এর দৈনিক লগ। |
| `/SCM/ExpiryItemReturn` | Expiry Return | near-expiry items-এর জন্য supplier-কে return (contract অনুযায়ী)। |
| `/SCM/PReturn` | Purchase Return | QC reject / damaged goods-এ return। |
| `/SCM/OutwardGatePass` | Outward Gate Pass | outbound items-এর (returns, transfers) জন্য security gate pass। |
| `/SCM/BarCodeGeneration` | Barcode Generation | receipt-এ internal SKU barcode। |
| `/SCM/Supplier` | Supplier master | Vendor registry + credentials + performance scorecard। |
| `/SCM/BillingStructures` | Billing Structures | Billing term templates। |
| `/SCM/TaxStructures` | Tax Structures | Tax rule templates (VAT / SD)। |
| `/SCM/ProcurementTerms` | Procurement Terms | Contractual terms library (Incoterms / payment / warranty)। |
| `/SCM/BudgetLimitation` | Budget Limitation | PR approval-এ প্রযোজ্য department budget caps। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `scm` | Module root |
| `scm.purchase-order` | Purchase Order / Central PO |
| `scm.supplier` | Supplier master |
| `scm.grn` | GRN (Material + Purchase Receipt) |

C# constants ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে):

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

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — PR / PO / GRN |

Slug প্যাটার্ন: `scm`, `ims`।

---

## 5. মূল ফিচার

- value tier অনুযায়ী **Multi-level PR approval**।
- **RFQ Comparison** — weighted scoring সহ পাশাপাশি quotes।
- **EOQ Workbench** — ভালো pricing-এর জন্য departments জুড়ে consolidation।
- invoice-এর সময় **3-way Matching** — AP posting-এর আগে PO + GRN + Invoice অবশ্যই মিলতে হবে।
- **Goods Inspection** — QC sign-off সহ accept / reject / conditional।
- multi-branch consolidated order-এর জন্য **Central PO**।
- on-time delivery / quality / price competitiveness সহ **Supplier Scorecard**।
- contract terms অনুযায়ী supplier-কে **Expiry Return** (internal destruction-এর বিপরীতে)।
- ফিজিক্যাল outbound control-এর জন্য [MC](MC.md) / security-এর সাথে **Gate Pass** integration।
- **Budget Limitation** department budget-এর বিপরীতে PR cap করে।

---

## 6. ব্যবহারকারীর যাত্রা (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — PR → PO → GRN → Invoice

**Actors:** Department → Procurement → Supplier → Store · **Trigger:** Department / IMS reorder · **Outcome:** Goods received; invoice paid।

1. [IMS](IMS.md) `/IMS/ReorderManagement` বা `/SCM/PurchaseRequest/Add` থেকে PR raised → value tier অনুযায়ী রুট করে।
2. `/SCM/PREoqWorkbench`-এর মাধ্যমে Procurement consolidate করে; RFQ পাঠানো হয়; `/SCM/RFQComparison` সেরা quote বাছাই করে।
3. `/SCM/Purchase/Add` terms + delivery date সহ PO issued; supplier নিশ্চিত করে।
4. Delivery আসে — `/SCM/GoodsInspectionNotes` QC; pass → `/SCM/MaterialReceiptNotes` GRN; batch/expiry ক্যাপচার; barcodes প্রিন্ট।
5. Stock [IMS](IMS.md) `/IMS/StockIn`-এ নামে।
6. Supplier invoice প্রাপ্ত — 3-way match PO/GRN/Invoice → [ACC](ACC.md) AP-তে post; [FIN](FIN.md) payment run-এ scheduled।

### Journey B — একাধিক Vendor সহ RFQ

**Actors:** Procurement Officer · **Trigger:** High-value / strategic item · **Outcome:** সেরা vendor নির্বাচিত।

1. `/SCM/RFQComparison`-এ Officer ৩+ vendor আমন্ত্রণ করেন।
2. Quotes প্রাপ্ত; পাশাপাশি ক্যাপচার করা — price / lead-time / quality / warranty।
3. Weighted score; recommendation; >₹5L-এর জন্য Purchase Committee-এর চূড়ান্ত approval।
4. বিজয়ীকে PO; runners-up standby list-এ রাখা হয়।

### Journey C — Supplier-এর কাছে Expiry Return

**Actors:** Store Keeper · **Trigger:** contract return clause অনুযায়ী near-expiry items · **Outcome:** Items returned; credit note।

1. `/SCM/ExpiryItemReturn` near expiry-তে contract-eligible items তালিকাভুক্ত করে।
2. Return শুরু হয়; supplier acknowledge করে; `/SCM/OutwardGatePass`-এর মাধ্যমে items স্ক্যান আউট।
3. Supplier credit note ইস্যু করে; AP offset।

### Journey D — QC Reject Purchase Return

**Actors:** QC Inspector · **Trigger:** আগত quality ব্যর্থ · **Outcome:** contract অনুযায়ী return বা scrap।

1. `/SCM/GoodsInspectionNotes` → reason সহ Reject।
2. `/SCM/PReturn` raised; outbound gate pass; covered হলে replacement PO demanded।
3. Supplier performance scorecard-এ rejection প্রতিফলিত হয়।

### Journey E — Supplier Onboarding

**Actors:** Procurement Lead · **Trigger:** নতুন vendor approved · **Outcome:** Vendor master-এ লাইভ।

1. `/SCM/Supplier/Add` → trade licence, TIN/BIN, bank details, product categories ক্যাপচার করে।
2. Credentials validated; MOU signed।
3. Supplier লাইভ; প্রথম trial order placed; scorecard performance ট্র্যাক করে।

### Journey F — Multi-Branch-এর জন্য Central PO

**Actors:** Central Procurement · **Trigger:** ত্রৈমাসিক consolidation · **Outcome:** Volume pricing।

1. Branches `/SCM/PREoqWorkbench`-এ consolidated requirements জমা দেয়।
2. `/SCM/CentralPurchaseOrder` branch-wise delivery split সহ corporate level-এ issued।
3. Central PO-এর বিপরীতে প্রতিটি branch GRN; stock স্থানীয়ভাবে নামে; billing central।

### Journey G — Gate Security + Outward

**Actors:** Store + Security · **Trigger:** Outbound item (return / transfer / disposal) · **Outcome:** Gate pass issued; security release করে।

1. `/SCM/OutwardGatePass/Add` items + reason + destination + driver ক্যাপচার করে।
2. Authorised signatory approve করেন; security gate-এ pass স্ক্যান করে।
3. ইভেন্ট লগ করা হয়; [MC](MC.md) CCTV cross-link উপলব্ধ।

---

## 7. সম্পর্কিত মডিউল

- [IMS](IMS.md) — PR source + GRN destination।
- [PHAR](PHAR.md) — drug procurement path।
- [ACC](ACC.md) — AP invoice posting।
- [FIN](FIN.md) — payment run + vendor ledger।
- [AMS](AMS.md) — asset procurement flow।
- [MC](MC.md) — gate pass / security।
- [CAFE](CAFE.md) — raw material indent route।

---

## 8. রেফারেন্স ডকুমেন্ট

- Task list: [HMS.Web/docs/all/SCM_Task_List.md](../../HMS.Web/docs/all/SCM_Task_List.md)
- Prototype: [HMS.Web/docs/all/SCM_Prototype.html](../../HMS.Web/docs/all/SCM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
