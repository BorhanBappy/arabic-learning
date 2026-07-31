# PAMS ↔ IMS — Ward Consumable Requisition & Patient Charging (Design)

Status: **Slice 1 + Slice 2 built (build green), migration pending.** Written 2026-07-30.
Decision owner: user. Shelf model chosen: **IMS-native (Warehouse + ItemStock)**.
Extra constraint from the user: **no change inside IMS** — Slice 3 (filling IMS's empty
IssueVoucher / DepartmentConsumption pages) is therefore dropped, and nothing under
`*/Areas/IMS/` was touched. PAMS only calls IMS's existing services.

---

## 0. যে scenario টা চাওয়া হয়েছে (user's words)

> "একটা request button থাকবে, যে জায়গা থেকে request করব বিভিন্ন item আর ওই item টা add হবে।
> এখন PAMS-এ আমি ওই ward-এর রোগীদের জন্য item used করব আর ওটা খরচ হিসাবে উঠবে।"

তিন ধাপ:

1. **Ward → Store-এ requisition** ("request button") — ward একটা item চায়।
2. **Item ward-এর shelf-এ add হয়** — approve/transfer হলে ward-এর স্টকে ঢোকে।
3. **Ward-এ রোগীর গায়ে item used হয় → admission-এর running bill-এ খরচ ওঠে।**

ধাপ ১ পুরোপুরি built (IMS), ধাপ ৩-এর প্যাটার্ন built কিন্তু অন্য module-এ (EMERG/DCARE),
ধাপ ২→৩ জোড়া PAMS-এ **নেই**। এই doc ওই দুইটা জোড়া লাগানোর design।

---

## 1. What already exists (verified in code)

| Piece | Where | State |
|---|---|---|
| Requisition document flow | `InventoryRequest` → `InventoryTransfer` → `InventoryReceipt` (`HMS.Entities/Areas/IMS/`, services in `HMS.Services/Areas/IMS/`) | **Real.** Draft → Submitted → Approved (accept only) → Transfer Dispatched (source decrements) → Receipt Received (destination increments). Revision, ShortClose, reservation, RowVersion invariant all in. |
| The only legal stock mutator | `IStockLedgerService.IncreaseStockAsync` / `DecreaseStockAsync` | **Real.** Atomic `QuantityStock ±= qty` with the insufficient-stock guard inside the same SQL; always writes one `StockMovement`. Caller supplies its own UoW + `IItemStockRepository` + `IStockMovementRepository`. |
| Inventory location = any place | `Warehouse` (`HMS.Entities/Warehouse.cs`), master CRUD at [WarehouseController.cs](../HMS.Web/Controllers/WarehouseController.cs) | **Real.** The ledger never branches on warehouse name/type — Pharmacy/Ward/ICU/OT all work with zero code change, only master data. |
| Stock per location | `ItemStock` (Product × Warehouse × BatchNo, `QuantityStock`, `SalePrice`, `Exp`) | **Real.** Visible at IMS → Stock Levels. |
| "item used on patient → invoice line" | `DcareStoreService.RecordUsageAsync` ([DcareBillingStoreServices.cs:435](../HMS.Services/Areas/DCARE/DcareBillingStoreServices.cs#L435)), and its parent `EmergencyItemUsageService` | **Real, but for ER/DCU only.** Price frozen from `MedicalService.ServiceFee`, stock decremented, invoice line written, back-ref kept, delete restores stock. |
| PAMS running bill | `PatientChargeLine` (ChargeType = Bed / Lab / Drug / Procedure / Dialysis / Emergency) | **Real.** `AdmissionInvoiceModel` already groups by ChargeType, so a new type shows up with no page rewrite. |
| Marker-protected auto lines | `PamsInvoiceService.SyncDrugChargesAsync`, marker `[ADM-DRUG]` | **Real.** Idempotent re-sync, reversal when the clinical row goes away. Direct template for this work. |

## 2. What is missing (the actual gap)

1. **PAMS-এ কোনো ward shelf বা item-usage concept নেই.** `HMS.Web/Areas/PAMS` + `HMS.Services/Areas/PAMS`
   জুড়ে `StoreItem` / `ItemUsage` / `Consumable` শব্দের একটাও reference নেই। gauze, syringe, saline,
   catheter, O2 — ward-এ ব্যবহার হলে charge করার কোনো পথ নেই। শুধু ঔষধ যায়, তাও MAR
   (`MedicineAdministration`) থেকে।
2. **দুই stock-জগত মেলে না.** IMS নাড়ে `ItemStock` (Product × Warehouse); ER/DCU shelf আলাদা
   island (`EmergencyStoreItem.StockQty`) — DCARE-র নিজের comment: *"received goods reach the DCU
   shelf via manual Restock for now"*। তাই IMS request করলে unit-এর shelf বাড়ে না।
3. **IMS-এর ঠিক এই দুটো page খালি shell** (১৩ লাইন, শুধু `View()`):
   [IssueVoucherController.cs](../HMS.Web/Areas/IMS/Controllers/IssueVoucherController.cs),
   [DepartmentConsumptionController.cs](../HMS.Web/Areas/IMS/Controllers/DepartmentConsumptionController.cs).
4. **Product-এর কোনো sell-price link নেই MedicalService-এ.** HMS-এর নিয়ম: প্রতিটা বিক্রয়মূল্য
   `MedicalService` থেকে আসে (`EmergencyStoreItem.MedicalServiceId`, `DrugBrand.MedicalServiceId` —
   দুটোই সেই নিয়মের উদাহরণ)। `Product`-এ সেই link নেই, আছে শুধু legacy `UnitPrice` (float)।

---

## 3. Locked decisions

**D1 — Ward-এর shelf = একটা `Warehouse` row, স্টক = `ItemStock`. নতুন কোনো stock table না।**
ER/DCU-র `EmergencyStoreItem` island বাড়ানো হবে না। ওই island-টা কোডেই লেখা আছে "SCM module live
না থাকলেও ER চলবে" — এখানে IMS/SCM live, তাই আসল engine-ই ব্যবহার হবে।

**D2 — "Request button" = existing `InventoryRequest`, নতুন requisition document না।**
PAMS-এর Ward Store page শুধু একটা caller: Source = central/pharmacy warehouse,
Destination = ward warehouse। Approve → Transfer → Receipt পুরোটা IMS-এর নিজের হাতে থাকে,
PAMS ওখানে এক লাইন কোডও যোগ করে না।

**D3 — Ward → shelf mapping = `Ward`-এ একটা nullable `WarehouseId`.**
Admission-এর ward আসে live `BedAllocation` থেকে (PAMS-এ যেভাবে lab order-এর ward/bed context আসে,
হুবহু সেই পথ) → `Ward.WarehouseId` → ওই ward-এর shelf। Ward-এর shelf না থাকলে (`null`) item-usage
page বলবে "এই ward-এর store configure করা হয়নি" — চুপচাপ central store থেকে কাটবে না।

**D4 (কঠোর সংস্করণ, user-এর নিয়ম 2026-07-30) — দাম **একমাত্র** service থেকে, ladder নেই।**
> "যেটা hospital-এ used করব তার সব service থেকে আসবে — saline হোক, gloves হোক, medicine হোক।
> ওই item service-এ থাকতেই হবে, তাহলে request দিতে পারব।"

`Product.MedicalServiceId → MedicalService.ServiceFee` — শেষ। `ItemStock.SalePrice` /
`Product.UnitPrice` fallback **সরিয়ে দেওয়া হয়েছে** (কেউ ওগুলো maintain করে না, আর তাতে একই জিনিসের
দাম দুই জায়গায় দু'রকম হয়ে যেত)। ফলাফল:
- service না থাকলে item **issue-ই করা যাবে না** (charted-free-ও না) — shelf-এ "Not catalogued" badge।
- service আছে কিন্তু fee ০ → "Fee not set", issue blocked।
- Request picker-এও শুধু service-linked item দেখাবে — যা issue করা যাবে না তা ward চাইতেই পারবে না।
- Post হওয়া line-এর দাম পরে fee revision-এ বদলাবে না (price frozen at post); নতুন issue নতুন দাম পাবে।

**D5 (সংশোধিত 2026-07-30 — user-এর নিয়ম) — টাকার row = `BillingItem`, দাম = `ServicePrice`।**
> "সব জায়গায় BillingItem বসবে, ServicePrice বসবে, আর final invoice-এর সময় দাম BillingItem থেকেই
> আসবে — MedicalService টেবিল থেকে না।"

Ward item issue করলে admission-এর নিজের `Invoice`-এ একটা `BillingItem` বসে:
`ServicePrice` = issue-র মুহূর্তের fee (frozen), `Quantity`, `Total`, `Remarks = "[ADM-ITEM]<item নাম>"`,
আর `MedicalServiceId`। `PatientItemUsage.BillingItemId` ওই line-এ back-ref রাখে।
- **Invoice total, settle, print — তিনটাই ওই BillingItem row পড়ে**, service catalog আর পড়া হয় না।
- শুধু `[ADM-ITEM]` marker-ওয়ালা BillingItem গোনা হয়: ER-carryover invoice-এ ED-র নিজের
  BillingItem-ও থাকে আর সেগুলো ইতিমধ্যে "Emergency" charge line-এ mirror হয়ে গেছে — সব গুনলে ED
  দুবার bill হতো।
- একটাই জায়গায় হিসাব: `IPamsInvoiceService.SyncAdmissionInvoiceHeaderAsync` (= charge lines +
  consumable invoice lines), যেটা invoice page, ward item screen আর settle — তিনজনই ব্যবহার করে।
- Reverse করলে BillingItem soft-delete + stock ফেরত, দুটো এক transaction-এ; header সাথে সাথে সংশোধিত।

বাকি PAMS charge (Bed / Lab / Drug / Procedure / Dialysis / Emergency) এখনো `PatientChargeLine`-এ —
ওগুলোকেও BillingItem-এ সরানো আলাদা কাজ (§10)।

**D6 — Supply source PAMS-এ ঔষধের মতোই।** পরিবার নিজে কিনে আনা item (বা sample) charted হবে,
bill-এ যাবে না — `MedicineSupplySources.IsBillable()` reuse ([MedicineSupplySources.cs](../HMS.Common/Values/MedicineSupplySources.cs))।
নতুন enum না।

**D7 — Feature flag।** `HospitalConfigKeys.PamsItemAutoCharge = "Pams.ItemAutoCharge"`।
যে হাসপাতাল consumable বেড-চার্জের ভিতরে ধরে, তার ward line আলাদা করে উঠবে না
(`PamsDrugAutoCharge`-এর মিরর)।

**D8 — Reversal window = invoice `Paid` হওয়ার আগে পর্যন্ত।** Usage delete করলে
`IncreaseStockAsync` দিয়ে stock ফেরত + charge line soft-delete। Bill settle হয়ে গেলে আর কিছু
বদলাবে না — supplementary charge billing-এর কাজ (drug sync-এ একই নিয়ম)।

---

## 4. Data model

### 4.1 New entity — `PatientItemUsage` (PAMS, table `pams_patient_item_usages`)

এক row = ward-এ এক রোগীর গায়ে এক item ব্যবহার। clinical event + stock event + money event-এর
একমাত্র জোড়া-বিন্দু।

| Field | Type | Note |
|---|---|---|
| `PatientAdmissionId` | `Guid` | কোন admission-এর খরচ |
| `PatientId` | `Guid?` | denormalized, charge line-এর মতো |
| `WarehouseId` | `Guid` | কোন ward shelf থেকে কাটা হলো (audit-এর জন্য নিজের কলামে, `Ward` থেকে re-derive করা হবে না) |
| `WardId` | `Guid?` | reporting-এর জন্য (ward-wise consumption) |
| `ProductId` | `Guid` | IMS item |
| `BatchNo` | `string` | ledger-এর merge key-এর অংশ, তাই বাধ্যতামূলকভাবে ধরা থাকে |
| `Quantity` | `double` | `ItemStock.QuantityStock`-এর সাথে একই type |
| `UnitPrice` / `LineTotal` | `decimal` | post-এর সময় frozen |
| `MedicalServiceId` | `Guid?` | যে service থেকে দাম এসেছে |
| `SupplySource` | `string` | `MedicineSupplySources` মান; `null` = Hospital = billable |
| `UsedAt` | `DateTime` | |
| `UsedByUserId` | `Guid?` | কে চার্ট করল |
| `PatientChargeLineId` | `Guid?` | back-ref, `DcareItemUsage.InvoiceLineId`-এর মিরর |
| `Notes` | `string` | |

### 4.2 New columns (দুটোই nullable — existing table-এ নতুন কলামের নিয়ম)

- `Product.MedicalServiceId` (`Guid?` + FK) — sell-price source। `EmergencyStoreItem` /
  `DrugBrand`-এর একই field, একই কারণে। legacy rows `null` → পুরনো `UnitPrice` fallback-এ চলবে।
- `Ward.WarehouseId` (`Guid?` + FK) — ward-এর shelf। `null` = ওই ward-এ store নেই।

### 4.3 New enum values (append-only, কোনো নম্বর renumber না)

- `EnumStockMovementType.ConsumptionOut = 9`
- `EnumStockReferenceType.PatientConsumption = 7` → `referenceId` = `PatientItemUsage.Id`

এতে `StockMovement` ledger-এ প্রতিটা রোগীর consumption আলাদা করে চেনা যাবে, আর IMS-এর
DepartmentConsumption report ওই এক ledger থেকেই বানানো যাবে।

### 4.4 নতুন কী **নয়**

- নতুন requisition/indent table নয় (D2)।
- নতুন stock table নয় (D1)।
- `PatientPharmacyCharge` / `PatientDrugCharge`-এর মতো নতুন charge table নয় — `PatientChargeLine`-এই
  সব (ওই দুটো entity আজ শুধু `builder.Ignore`-এ পড়ে আছে, নতুন করে জাগানো হবে না)।

---

## 5. Flow

```
STEP 1 — Ward চায় (built, শুধু caller লাগবে)
  PAMS ▸ Ward Store ▸ [Request Items]
     → InventoryRequest { Source = Central Store, Destination = ward warehouse }
     → IMS ▸ Inventory Request ▸ Approve  (accept only, stock নড়ে না)
     → InventoryTransfer Dispatch  → Central ItemStock ↓  (StockLedgerService)
     → InventoryReceipt  Received  → Ward   ItemStock ↑  (StockLedgerService)

STEP 2 — Ward shelf-এ item আছে (built)
  IMS ▸ Stock Levels (warehouse = ward) — অথবা PAMS ▸ Ward Store-এর একই read

STEP 3 — রোগীর গায়ে ব্যবহার → খরচ (NEW)
  PAMS ▸ Active Admission ▸ Items tab   [Add Item]
     item picker = ওই ward warehouse-এর ItemStock rows, QuantityStock > 0, FEFO order
     Save → এক transaction-এ:
        DecreaseStockAsync(wardWarehouseId, productId, batchNo, qty,
                           ConsumptionOut, PatientConsumption, usageId)
        + PatientItemUsage row
        + PatientChargeLine { ChargeType="Consumable", Notes="[ADM-ITEM]<usageId>" }
     → PAMS ▸ Admission Invoice-এ "Consumable" group হয়ে দেখাবে (page বদলাতে হবে না)

REVERSAL (invoice Paid না হওয়া পর্যন্ত)
  Delete usage → IncreaseStockAsync(... AdjustmentIn ...) + charge line soft-delete
```

মূল কথা: **stock-এর সত্যটা একটাই জায়গায় থাকে** (`ItemStock`, একমাত্র `StockLedgerService`-এর হাতে),
আর **টাকার সত্যটা একটাই জায়গায়** (`PatientChargeLine`)। PAMS নতুন কোনো সংখ্যা নিজে রাখে না।

---

## 5b. যা তৈরি হয়েছে (2026-07-30, build green)

| Layer | File |
|---|---|
| Enums | `EnumStockMovementType.ConsumptionOut = 9`, `EnumStockReferenceType.PatientConsumption = 7` |
| Flag | `HospitalConfigKeys.PamsItemAutoCharge` |
| Entity | `HMS.Entities/Areas/PAMS/PatientItemUsage.cs` |
| Columns | `Product.MedicalServiceId`, `Ward.WarehouseId` (দুটোই nullable) |
| EF | `Configurations/PAMS/PatientItemUsageConfiguration.cs`, `Configurations/ProductConfiguration.cs`, `WardConfiguration` (Warehouse FK), DbSet + `pams_patient_item_usages` |
| Repo/UoW | `IPatientItemUsageRepository`, `IPatientItemUsageUnitOfWork` (ItemStock + StockMovement repo bundled — ledger contract) |
| Service | `IPamsItemUsageService` / `PamsItemUsageService` — shelf read, price ladder, RecordUsage, reversal, requisition |
| Pages | `PAMS ▸ WardStore` (shelf + Request Items), `PAMS ▸ AdmissionItemUsage` (two-face: ward roster + issue form), ActiveAdmission-এ "Ward Items" বাটন |
| Mapping UI | WBM ▸ Wards-এর Add/Edit modal-এ "Ward Store" select (+ `WardService.UpdateAsync` copies it) |
| Invoice | `AdmissionInvoice` view-এ "Consumable" section + icon; `[ADM-ITEM]` marker system-line হিসেবে protected |
| RBAC | `pams.ward-store`, `pams.item-usage` slugs + menu title/icon |
| Seed | `Areas/PAMS/Services/PamsWardStoreSeederService.cs` + SeedPams-এ "20. Ward Store & Consumables" বাটন (10 items, service+product+central store+প্রতি ward shelf, stock ledger দিয়ে opening balance) |

## 6. Build plan (৩ slice, প্রতিটা আলাদা করে demo-able)

### Slice 1 — Charge path (মূল জিনিস)
- Entity `PatientItemUsage` + Fluent config + `ApplicationDbContext` wiring।
- `Product.MedicalServiceId`, `Ward.WarehouseId`, দুটো enum value।
- Repository + UoW: `IPatientItemUsageRepository`, আর একটা `IPamsItemUsageUnitOfWork` যেটা
  `IItemStockRepository` + `IStockMovementRepository`-ও expose করে — `IStockLedgerService`-এর
  contract অনুযায়ী caller-এর নিজের transaction থেকেই ওই দুটো repo দিতে হয়
  (`InventoryTransferUnitOfWork` হুবহু এই কাজটা করে, ওটাই template)।
- `IPamsItemUsageService`: `GetWardShelfAsync`, `RecordUsageAsync`, `GetUsageByAdmissionAsync`,
  `DeleteUsageAsync` + price ladder (D4) + `PamsItemAutoCharge` flag (D7)।
- PAMS ▸ Active Admission-এ "Items" tab (thin controller, logic model-এ — controller-এ service
  inject নয়, model Autofac দিয়ে resolve)।

### Slice 2 — Ward Store page + Request button
- PAMS ▸ Ward Store: ward-এর shelf (`ItemStock` read) + reorder-নিচে item highlight +
  **[Request Items]** → `IInventoryRequestService.CreateAsync` (Draft/Submitted)।
- Ward-এর নিজের request-গুলোর status list (Approved / partially transferred / awaiting receipt)।
- Warehouse master-এ ward shelf বানানো: `Ward.WarehouseId` set করার UI (WBM Ward edit) + demo-র
  জন্য seed button (row insert seeder-এ, migration-এ নয়)।

### Slice 3 — IMS-এর খালি page দুটো ভরা
- `IssueVoucherController` → ward-এ dispatch করা transfer-গুলোর voucher print।
- `DepartmentConsumptionController` → `StockMovement` (`PatientConsumption`) থেকে
  ward-wise / item-wise consumption report।

---

## 7. Migration (user নিজে run করবেন)

Slice 1 শেষে দরকার হবে একটা migration — নাম প্রস্তাব:

```
dotnet ef migrations add AddPamsPatientItemUsage
```

যা ধরবে: `pams_patient_item_usages` table, `Product.MedicalServiceId` (nullable FK),
`Ward.WarehouseId` (nullable FK)। Enum দুটো `int` column-এ যায়, আলাদা schema change নেই।
কোনো data row migration-এ যাবে না — ward shelf/warehouse seed button-এ।

## 8. Open questions (এখনই লাগবে না, তবে জেনে রাখা ভালো)

1. **Shelf granularity** — প্রতি ward-এ একটা shelf, নাকি প্রতি floor/nurse-station-এ একটা?
   এই design ward-per-shelf ধরে নিয়েছে, কারণ mapping `Ward.WarehouseId`; floor-level চাইলে
   একই কলাম অন্য level-এ বসাতে হবে।
2. **Batch পছন্দ** — FEFO suggest করা হবে (nearest expiry default), override-এর কারণ লাগবে কি না
   ward-level-এ? IMS transfer-এ ওই নিয়ম locked, ward consumption-এ এখনো ঠিক হয়নি।
3. **Ward → central-এ ফেরত** — অব্যবহৃত item ফেরত দেওয়া (reverse transfer) এই scope-এ নেই।
4. **Ward stock-take** — ward shelf-এর physical count / discrepancy adjustment এই scope-এ নেই
   (IMS-এর `CycleCount`/`StockAdjustments` page দিয়ে চলবে)।
5. **ঔষধ কোন পথে? — সমাধান হয়ে গেছে (D9)।** নিচে দেখুন; আর open প্রশ্ন নেই।

## 9. D9 — ঔষধ ward shelf-এ: double-bill guard

ঔষধও service থেকেই দাম পায়, তাই ward shelf-এ Napa রাখা সম্পূর্ণ বৈধ — শর্ত একটাই: ওই Product আর
ওই DrugBrand **একই `MedicalService`**-এ পয়েন্ট করবে, তাহলে দাম এক পয়সাও আলাদা হবে না।

কিন্তু একই ঔষধ দুই পথে bill হতে পারত (MAR → `[ADM-DRUG]`, shelf → `[ADM-ITEM]`)। guard-টা
নতুন কোনো flag ছাড়াই, existing `Pams.DrugAutoCharge`-এর উপর:

| `Pams.DrugAutoCharge` | MAR-এ dose চার্ট | Ward shelf থেকে issue |
|---|---|---|
| **on** (default) | টাকা এখানে ওঠে (Drug line) | stock কমে, **টাকা ওঠে না** — "Medicine — already billed on the MAR" |
| **off** | শুধু clinical chart | stock কমে **আর** Consumable line ওঠে |

"এটা ঔষধ কি না" ঠিক হয় ডেটা থেকে — ওই `MedicalServiceId`-তে কোনো `DrugBrand` পয়েন্ট করে কি না
(`IsMedicineServiceAsync`) — category-র নাম মিলিয়ে নয়, তাই category rename করলে guard চুপচাপ বন্ধ
হয়ে যাবে না। দুই পথে দুবার bill কোনো config-এই সম্ভব না।

## 10. খোলা সিদ্ধান্ত — বাকি charge type গুলোও BillingItem-এ সরাবে?

User-এর নিয়ম "সব জায়গায় BillingItem" — এই feature-এ (ward consumables) কার্যকর হয়েছে। কিন্তু PAMS-এর
পুরনো ৬টা charge type (Bed / Lab / Drug / Procedure / Dialysis / Emergency-mirror) এখনো
`PatientChargeLine`-এ, কারণ ওগুলো সরাতে একসাথে বদলাতে হবে: invoice page-এর manual line add/remove,
system-line sync (bed/doctor/drug/dialysis), discharge settle, advance application, ER mirror,
discharge test-gate, print, আর PAMS reports — এক-দুই জায়গা নয়। এটা আলাদা slice হিসেবে করা উচিত, আর
তখন ER mirror-টাই তুলে দেওয়া যাবে (ED-র BillingItem সরাসরি গোনা হবে)।

সিদ্ধান্ত নেওয়ার আগে চালু রাখলে ঝুঁকি নেই: দুই টেবিলের যোগফলই একটাই invoice header ও settle total
বানায় (`SyncAdmissionInvoiceHeaderAsync`), তাই আজকের bill সব টাকা ধরে।

---

*এই doc untracked রাখা হচ্ছে (.md commit করা হয় না)।*
