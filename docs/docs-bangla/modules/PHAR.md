# PHAR — Pharmacy

**Module code:** `PHAR`
**Area folder:** [HMS.Web/Areas/PHAR/](../../HMS.Web/Areas/PHAR/)
**Sidebar group:** *Pharmacy* · icon `fa fa-medkit` · order `12`
**Status:** 🟡 ~10% — stub controller; core data model in place

---

## 1. সংক্ষিপ্ত বিবরণ

PHAR **pharmacy dispensing এবং stock workflow**-এর মালিক — [PCARE](PCARE.md) থেকে prescription গ্রহণ, inventory-এর বিপরীতে সেগুলো fulfil করা, pharmacy sub-stores-এ stock পরিচালনা, [SCM](SCM.md)-এর মাধ্যমে purchase orders হ্যান্ডল করা, এবং allergy / interaction / controlled-drug guards প্রয়োগ করা। Stock levels [IMS](IMS.md)-এর সাথে synchronize হয় তবে pharmacy তার নিজস্ব dispensing counter operation চালায়।

প্রধান ব্যবহারকারী: **Pharmacist**। OPD patients, inpatients (ward-level), OT, ED, day-care-এ dispense করে। dispense-এ auto-decrement; reorder-point দ্বারা চালিত re-order alerts।

---

## 2. Menu ও Submenu

```
Pharmacy (PHAR)
├── Dashboard                           → /PHAR/PharDashboard
├── Prescription Fulfilment             → /PHAR/PharPrescriptionFulfillment
├── Stock
│   └── Pharmacy Stock                  → /PHAR/PharStock
├── Purchase
│   └── Purchase Medicine               → /PHAR/PurchaseMedicine
├── Master Data
│   ├── Drug                            → /PHAR/Drug
│   └── Drug Generic                    → /PHAR/DrugGeneric
└── Insights
    └── Reports                         → /PHAR/PharReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/PHAR/PharDashboard` | Dashboard | KPIs — আজকের dispensed value, pending Rx, stock value, near-expiry units, reorder items। |
| `/PHAR/PharPrescriptionFulfillment` | Prescription Fulfilment | Dispensing counter — PCARE থেকে pending Rx তালিকাভুক্ত করে; scan + pick + dispense; allergy/interaction/controlled-drug guards। |
| `/PHAR/PharStock` | Pharmacy Stock | FEFO ordering সহ drug × pack × batch × expiry অনুযায়ী stock levels। |
| `/PHAR/PurchaseMedicine` | Purchase Medicine | Drug-এর জন্য purchase orders (SCM supplier master-এর সাথে integrate করে)। |
| `/PHAR/Drug` | Drug master | Drug catalog — brand, generic, strength, route, pack size, manufacturer। |
| `/PHAR/DrugGeneric` | Drug Generic master | ATC / therapeutic class সহ Generic drug master। |
| `/PHAR/PharReports` | Reports | Dispensing Summary, Drug Movement, Expiry, Controlled Drug Register (DGDA-format), Top Drugs, Stock Turn। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `phar` | Module root |
| `phar.dispensing` | Prescription Fulfilment |
| `phar.stock` | Pharmacy Stock |
| `phar.purchase` | Purchase Medicine |

কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Pharmacist | ✅ | ✅ | ✅ | ⛔ | **Primary** — dispensing + stock + PO |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | Read — order করার সময় stock verify করা |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | Ward-level view only |

Slug pattern: `phar`।

---

## 5. মূল বৈশিষ্ট্যসমূহ

- **[PCARE](PCARE.md) থেকে Rx** doctor sign-off-এ dispensing queue-তে স্বয়ংক্রিয়ভাবে আসে।
- dispense-এ **Allergy check** — override + reason ছাড়া matching drug প্রত্যাখ্যান করে।
- patient-এর active Rx list-এর বিপরীতে **Drug-drug interaction** warning।
- **Controlled drug register** (DGDA Form) — serial-numbered, counter-signed, safe-kept audit।
- **FEFO dispensing** — oldest-expiry stock প্রথমে picked হয়।
- recall traceability-এর জন্য dispense-এ **Batch + expiry capture**।
- [ACARE](ACARE.md)-এর মাধ্যমে patient invoice-এ **Auto-charge**।
- **Reorder-point alerts** → [SCM](SCM.md)-এর মাধ্যমে purchase workflow।
- **Ward stock** — pre-stocked medication carts সাপ্তাহিকভাবে reconciled।
- **Return to Pharmacy** — অব্যবহৃত inpatient meds ফেরত credited (integrity check সাপেক্ষে)।

---

## 6. User Journeys (সম্পূর্ণ Workflow)

### Journey A — OPD Rx Dispensing

**Actors:** Pharmacist · **Trigger:** Patient counter-এ Rx উপস্থাপন করে · **Outcome:** Drugs dispensed, invoice charged।

1. Patient Rx [PCARE](PCARE.md) consultation থেকে `/PHAR/PharPrescriptionFulfillment`-এ স্বয়ংক্রিয়ভাবে আসে।
2. Pharmacist patient wristband বা Rx barcode scan করে → drug lines + dosage + duration সহ order খোলে।
3. Allergy check [PCARE](PCARE.md) `Allergy` master-এর বিপরীতে চলে → যেকোনো match block করে যতক্ষণ না override + reason captured হয়।
4. patient-এর active Rx history-এর বিপরীতে Drug-drug interaction check → warning pop-up।
5. প্রতিটি line-এর জন্য, pharmacist `/PHAR/PharStock` থেকে **FEFO** batch পিক করে → pack barcode scan করে → quantity confirmed।
6. Dispense → stock auto-decrements → [ACARE](ACARE.md) invoice-এ invoice line যোগ হয়।
7. Patient counselling — dose, timing, food interaction, side effects — sign-off captured।

### Journey B — Controlled Drug Dispensing (DGDA)

**Actors:** Pharmacist + Witness Pharmacist · **Trigger:** Rx-এ controlled drug · **Outcome:** Dual-signed register entry; কঠোর stock control।

1. Rx খোলায়, controlled drug flagged → dispensing-এর জন্য **২টি pharmacist credentials** প্রয়োজন (dispense + witness)।
2. Controlled register entry তৈরি — serial no, drug, quantity, patient, doctor, date, ২টি signature।
3. Safe count live আপডেট হয়; physical count-এর বিপরীতে সাপ্তাহিক reconciliation।
4. `/PHAR/PharReports` Controlled Drug Register থেকে DGDA return মাসিক জেনারেট হয়।

### Journey C — Inpatient Medication Round

**Actors:** Ward Pharmacist → Ward Nurse · **Trigger:** Medication administration schedule · **Outcome:** Ward cart replenished; meds administered এবং charted।

1. Ward pharmacist `/PHAR/PharPrescriptionFulfillment`-এ ward অনুযায়ী filter করে → pending inpatient Rx।
2. Ward cart পিক করে; patient-wise compartments সহ cart-এ dispense করে।
3. Cart ward-এ delivered; nurse administer করে এবং [PCARE](PCARE.md) MAR (med admin record)-এ chart করে।
4. অব্যবহৃত doses pharmacy-তে ফেরত; integrity check; অক্ষত হলে stock-এ credited back।

### Journey D — Emergency STAT Dispensing

**Actors:** ED Nurse / Pharmacist · **Trigger:** Critical resus drug অবিলম্বে প্রয়োজন · **Outcome:** সম্পূর্ণ workflow ছাড়াই drug issued; backfilled।

1. ED bedside PHAR cart (pre-stocked emergency drugs) অবিলম্বে ব্যবহৃত; ব্যবহারে barcode scanned।
2. Event `/PHAR/PharPrescriptionFulfillment`-এ ED STAT হিসেবে captured → patient-এর বিপরীতে retrospectively order auto-created।
3. Cart end-of-shift-এ main pharmacy থেকে replenished; stock reconciled।

### Journey E — Purchase Order + GRN

**Actors:** Chief Pharmacist → [SCM](SCM.md) Purchase → Supplier · **Trigger:** Reorder-point hit · **Outcome:** Stock replenished, GL updated।

1. `/PHAR/PharStock` dashboard-এ reorder point-এর নিচের items flag করে।
2. Chief pharmacist `/PHAR/PurchaseMedicine` খোলে → PR জেনারেট করে → [SCM](SCM.md)-এ route করে।
3. SCM supplier-এ PO তোলে; supplier deliver করে → [SCM](SCM.md)-এ GRN captured।
4. Stock `/PHAR/PharStock`-এ batch + expiry + cost সহ যোগ হয়; [ACC](ACC.md) vendor ledger updated।

### Journey F — Near-Expiry / Recall

**Actors:** Chief Pharmacist · **Trigger:** Items expiry-র কাছাকাছি বা supplier recall · **Outcome:** Use first / return / destroy।

1. `/PHAR/PharReports` Expiry report items-কে <30d / <60d / <90d buckets-এ তালিকাভুক্ত করে।
2. Chief use-first prioritise করে (promotional dispensing / sister-hospital transfer)।
3. Supplier recall issue করলে, `/PHAR/Drug` master affected batches flag করে → dispensing blocked।
4. Recall returns documented; DGDA protocol অনুযায়ী destruction witnessed।

### Journey G — Stock Take / Reconciliation

**Actors:** Pharmacy Team · **Trigger:** Monthly stock count · **Outcome:** Physical বনাম system variance reconciled; adjustments logged।

1. প্রতি shelf-এ physical count; counters `/PHAR/PharStock` count sheet-এ actual quantities enter করে।
2. System প্রতি SKU-তে variance গণনা করে; high variance review-এর জন্য flagged।
3. Accepted adjustments stock-adjust voucher-এর মাধ্যমে [ACC](ACC.md)-এ পোস্ট হয়; root causes captured।

---

## 7. সম্পর্কিত Modules

- [PCARE](PCARE.md) — Rx consultation থেকে আসে।
- [ACARE](ACARE.md) — dispense-এ invoice auto-charged।
- [SCM](SCM.md) — purchase orders এবং supplier management।
- [IMS](IMS.md) — stock sync + master drug catalog।
- [ACC](ACC.md) — vendor ledger + stock adjustment postings।
- [EMERG](EMERG.md) — ED STAT dispensing।
- [OTM](OTM.md) — OR drug pack।

---

## 8. Reference Docs

- Task list: [HMS.Web/docs/all/PHAR_Task_List.md](../../HMS.Web/docs/all/PHAR_Task_List.md)
- Prototype: [HMS.Web/docs/all/PHAR_Prototype.html](../../HMS.Web/docs/all/PHAR_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
