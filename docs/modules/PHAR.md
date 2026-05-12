# PHAR — Pharmacy

**Module code:** `PHAR`
**Area folder:** [HMS.Web/Areas/PHAR/](../../HMS.Web/Areas/PHAR/)
**Sidebar group:** *Pharmacy* · icon `fa fa-medkit` · order `12`
**Status:** 🟡 ~10% — stub controllers; core data model in place

---

## 1. Overview

PHAR owns the **pharmacy dispensing and stock workflow** — receiving prescriptions from [PCARE](PCARE.md), fulfilling them against inventory, managing stock in pharmacy sub-stores, handling purchase orders via [SCM](SCM.md), and enforcing allergy / interaction / controlled-drug guards. Stock levels synchronize with [IMS](IMS.md) but pharmacy runs its own dispensing counter operation.

Primary users: **Pharmacist**. Dispenses to OPD patients, inpatients (ward-level), OT, ED, day-care. Auto-decrement on dispense; re-order alerts driven by reorder-point.

---

## 2. Menu & Submenu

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/PHAR/PharDashboard` | Dashboard | KPIs — today's dispensed value, pending Rx, stock value, near-expiry units, reorder items. |
| `/PHAR/PharPrescriptionFulfillment` | Prescription Fulfilment | Dispensing counter — lists pending Rx from PCARE; scan + pick + dispense; allergy/interaction/controlled-drug guards. |
| `/PHAR/PharStock` | Pharmacy Stock | Stock levels by drug × pack × batch × expiry with FEFO ordering. |
| `/PHAR/PurchaseMedicine` | Purchase Medicine | Purchase orders for drugs (integrates with SCM supplier master). |
| `/PHAR/Drug` | Drug master | Drug catalog — brand, generic, strength, route, pack size, manufacturer. |
| `/PHAR/DrugGeneric` | Drug Generic master | Generic drug master with ATC / therapeutic class. |
| `/PHAR/PharReports` | Reports | Dispensing Summary, Drug Movement, Expiry, Controlled Drug Register (DGDA-format), Top Drugs, Stock Turn. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `phar` | Module root |
| `phar.dispensing` | Prescription Fulfilment |
| `phar.stock` | Pharmacy Stock |
| `phar.purchase` | Purchase Medicine |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Pharmacist | ✅ | ✅ | ✅ | ⛔ | **Primary** — dispensing + stock + PO |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | Read — verify stock while ordering |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | Ward-level view only |

Slug pattern: `phar`.

---

## 5. Key Features

- **Rx from [PCARE](PCARE.md)** auto-arrives in the dispensing queue on doctor sign-off.
- **Allergy check** at dispense — refuses matching drug without override + reason.
- **Drug-drug interaction** warning against patient's active Rx list.
- **Controlled drug register** (DGDA Form) — serial-numbered, counter-signed, safe-kept audit.
- **FEFO dispensing** — oldest-expiry stock picked first.
- **Batch + expiry capture** on dispense — for recall traceability.
- **Auto-charge** to patient invoice via [ACARE](ACARE.md).
- **Reorder-point alerts** → purchase workflow via [SCM](SCM.md).
- **Ward stock** — pre-stocked medication carts reconciled weekly.
- **Return to Pharmacy** — unused inpatient meds credited back (subject to integrity check).

---

## 6. User Journeys (Full Workflow)

### Journey A — OPD Rx Dispensing

**Actors:** Pharmacist · **Trigger:** Patient presents Rx at counter · **Outcome:** Drugs dispensed, invoice charged.

1. Patient Rx auto-arrives on `/PHAR/PharPrescriptionFulfillment` from [PCARE](PCARE.md) consultation.
2. Pharmacist scans patient wristband or Rx barcode → order opens with drug lines + dosage + duration.
3. Allergy check runs against [PCARE](PCARE.md) `Allergy` master → any match blocks until override + reason captured.
4. Drug-drug interaction check against patient's active Rx history → warning pop-up.
5. For each line, pharmacist picks **FEFO** batch from `/PHAR/PharStock` → scans pack barcode → quantity confirmed.
6. Dispense → stock auto-decrements → invoice line added to [ACARE](ACARE.md) invoice.
7. Patient counselling — dose, timing, food interaction, side effects — sign-off captured.

### Journey B — Controlled Drug Dispensing (DGDA)

**Actors:** Pharmacist + Witness Pharmacist · **Trigger:** Controlled drug on Rx · **Outcome:** Dual-signed register entry; tight stock control.

1. On Rx open, controlled drug flagged → dispensing requires **2 pharmacist credentials** (dispense + witness).
2. Controlled register entry created — serial no, drug, quantity, patient, doctor, date, 2 signatures.
3. Safe count updates live; weekly reconciliation against physical count.
4. DGDA return generated monthly from `/PHAR/PharReports` Controlled Drug Register.

### Journey C — Inpatient Medication Round

**Actors:** Ward Pharmacist → Ward Nurse · **Trigger:** Medication administration schedule · **Outcome:** Ward cart replenished; meds administered and charted.

1. Ward pharmacist on `/PHAR/PharPrescriptionFulfillment` filters by ward → pending inpatient Rx.
2. Picks ward cart; dispenses to cart with patient-wise compartments.
3. Cart delivered to ward; nurse administers and charts in [PCARE](PCARE.md) MAR (med admin record).
4. Unused doses returned to pharmacy; integrity check; credited back to stock if intact.

### Journey D — Emergency STAT Dispensing

**Actors:** ED Nurse / Pharmacist · **Trigger:** Critical resus drug needed immediately · **Outcome:** Drug issued without full workflow; backfilled.

1. ED bedside PHAR cart (pre-stocked emergency drugs) used immediately; barcode scanned on use.
2. Event captured on `/PHAR/PharPrescriptionFulfillment` as ED STAT → order auto-created retrospectively against patient.
3. Cart replenished end-of-shift from main pharmacy; stock reconciled.

### Journey E — Purchase Order + GRN

**Actors:** Chief Pharmacist → [SCM](SCM.md) Purchase → Supplier · **Trigger:** Reorder-point hit · **Outcome:** Stock replenished, GL updated.

1. `/PHAR/PharStock` flags items below reorder point on dashboard.
2. Chief pharmacist opens `/PHAR/PurchaseMedicine` → generates PR → routes to [SCM](SCM.md).
3. SCM raises PO to supplier; supplier delivers → GRN captured in [SCM](SCM.md).
4. Stock adds to `/PHAR/PharStock` with batch + expiry + cost; [ACC](ACC.md) vendor ledger updated.

### Journey F — Near-Expiry / Recall

**Actors:** Chief Pharmacist · **Trigger:** Items nearing expiry or supplier recall · **Outcome:** Use first / return / destroy.

1. `/PHAR/PharReports` Expiry report lists items in <30d / <60d / <90d buckets.
2. Chief prioritises use-first (promotional dispensing / sister-hospital transfer).
3. If supplier issues recall, `/PHAR/Drug` master flags affected batches → dispensing blocked.
4. Recall returns documented; destruction witnessed per DGDA protocol.

### Journey G — Stock Take / Reconciliation

**Actors:** Pharmacy Team · **Trigger:** Monthly stock count · **Outcome:** Physical vs system variance reconciled; adjustments logged.

1. Physical count per shelf; counters enter actual quantities on `/PHAR/PharStock` count sheet.
2. System computes variance per SKU; high variance flagged for review.
3. Accepted adjustments post to [ACC](ACC.md) via stock-adjust voucher; root causes captured.

---

## 7. Related Modules

- [PCARE](PCARE.md) — Rx comes from consultation.
- [ACARE](ACARE.md) — invoice auto-charged on dispense.
- [SCM](SCM.md) — purchase orders and supplier management.
- [IMS](IMS.md) — stock sync + master drug catalog.
- [ACC](ACC.md) — vendor ledger + stock adjustment postings.
- [EMERG](EMERG.md) — ED STAT dispensing.
- [OTM](OTM.md) — OR drug pack.

---

## 8. Reference Docs

- Task list: [HMS.Web/docs/all/PHAR_Task_List.md](../../HMS.Web/docs/all/PHAR_Task_List.md)
- Prototype: [HMS.Web/docs/all/PHAR_Prototype.html](../../HMS.Web/docs/all/PHAR_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
