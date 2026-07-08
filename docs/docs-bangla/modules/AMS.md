# AMS — Assets Management

**Module code:** `AMS`
**Area folder:** [HMS.Web/Areas/AMS/](../../HMS.Web/Areas/AMS/)
**Sidebar group:** *Assets Management* · icon `fa fa-desktop` · order `27`
**Status:** 🟡 ~15% — stub controller; asset operations prototype live

---

## 1. সংক্ষিপ্ত বিবরণ

AMS হলো **ফিক্সড-অ্যাসেট রেজিস্টার + লাইফসাইকেল ম্যানেজমেন্ট** — ১০টি জোন জুড়ে ৮,২৪৭+ অ্যাসেট, যার মধ্যে রয়েছে BME (biomedical equipment), IT, আসবাবপত্র, যানবাহন, ইউটিলিটি। এটি ধারণ করে procurement → tagging → deployment → inter-department transfer → maintenance (PM / CM) → AMC ও warranty → audit → depreciation → disposal। sterilizer PM-এর জন্য [CSSD](CSSD.md), IT monitoring-এর জন্য [MC](MC.md), এবং consumables বনাম capital সীমানার জন্য [IMS](IMS.md)-এর সাথে দৃঢ়ভাবে ইন্টিগ্রেটেড।

প্রধান ব্যবহারকারী: **InventoryManager**, **ITAdmin**। Depreciation প্রতি মাসে [FIN](FIN.md) GL-এ পোস্ট হয়।

---

## 2. Menu ও Submenu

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

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/AMS/AssetDashboard` | Dashboard | ৬টি KPI — Total Assets, BME/IT share, PM Due, AMC Expiring, Audit Coverage। সম্প্রতি আপডেট হওয়া + distribution chart। |
| `/AMS/AssetRegister` | Asset Register | মাস্টার রেজিস্টার — tag #, category, location, acquisition, NBV, condition, status সহ ৮,২৪৭টি অ্যাসেট। |
| `/AMS/AssetProcurement` | Asset Procurement | Capital procurement workflow — [SCM](SCM.md) consumables থেকে আলাদা। |
| `/AMS/AssetAllocation` | Deployment & Allocation | Central Store থেকে issue + inter-dept transfer + return; custodian sign-off + chain-of-custody। |
| `/AMS/AssetMaintenance` | Maintenance | PM (preventive) + CM (corrective) job board — ৪টি KPI (PM Due, Overdue, CM Open, Done MTD)। AMC ও Warranty view। |
| `/AMS/AssetDepreciation` | Depreciation | মাসিক depreciation posting — ৪টি KPI (Gross Block, Acc Dep, NBV, FY Annual Dep)। Run [FIN](FIN.md)-এ JV পোস্ট করে। |
| `/AMS/AssetAudit` | Physical Audit | বার্ষিক verification cycle; per-department passes; QR সহ auditor mobile PWA। |
| `/AMS/AssetDisposal` | Disposal | ৬-ধাপের multi-level approval সহ retirement workflow; scrap value capture; BMET + Director + COO sign। |
| `/AMS/AssetReports` | Reports | ১২টি report — Register, Fixed Asset Schedule II, Depreciation Posting, Movement, PM Compliance, Breakdown / Downtime, AMC Spend, Warranty Forecast, Audit Discrepancy, Utilization, Disposal Register, Tagging Coverage। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `ams` | Module root |
| `ams.register` | Asset Register |
| `ams.maintenance` | Maintenance + AMC |
| `ams.depreciation` | Depreciation posting |

IMS-এর সাথে শেয়ার করা বাদে কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| InventoryManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — asset lifecycle |
| ITAdmin | ✅ | ✅ | ✅ | ⛔ | IT asset subset + [MC](MC.md) integration |

Slug pattern: `ams`।

---

## 5. মূল বৈশিষ্ট্যসমূহ

- onboarding-এ QR + barcode auto-print সহ **Asset register**।
- ১০টি জোন জুড়ে location অনুযায়ী **Asset Map**, NBV roll-up সহ।
- **Tagging Coverage** metrics + bulk Zebra label print।
- dual sign-off সহ **Deployment / Transfer / Return**।
- প্রতি অ্যাসেটের PM frequency দ্বারা চালিত **PM Schedule**; AMC ও Warranty pipeline।
- **Shortages / Failures** স্বয়ংক্রিয়ভাবে BME workshop বা disposal-এ route হয়।
- **Monthly Depreciation Run** [FIN](FIN.md) GL-এ JV পোস্ট করে।
- QR scan সহ **Physical Audit PWA**; per-dept coverage tracking।
- **Disposal** ৬-ধাপের workflow — BMET clearance + Director + COO approval + scrap value।

---

## 6. User Journeys (সম্পূর্ণ Workflow)

### Journey A — New Asset Onboarding

**Actors:** Procurement → BMET · **Trigger:** Capital asset ডেলিভারি হলো · **Outcome:** Asset tagged এবং registered।

1. `/AMS/AssetProcurement` [SCM](SCM.md) GRN-এর পরে capital asset গ্রহণ করে।
2. `/AMS/AssetRegister/Add` — classification + financial + lifecycle + depreciation method + PM frequency।
3. save-এ, Zebra-তে QR + barcode label auto-print হয় → শারীরিকভাবে অ্যাসেটে লাগানো হয়।
4. Asset এখন register + map-এ দৃশ্যমান; PM schedule শুরু হয়।

### Journey B — Inter-Department Transfer

**Actors:** Sending Dept + Receiving Dept · **Trigger:** Asset বিভাগ জুড়ে সরানো হলো · **Outcome:** Custody হস্তান্তরিত।

1. `/AMS/AssetAllocation` → Transfer tab → asset + destination + reason নির্বাচন।
2. Out-side custodian sign off করে; transit flag।
3. In-side custodian QR scan করে; receipt-এ sign করে; asset location আপডেট হয়।

### Journey C — Preventive Maintenance Cycle

**Actors:** BMET Technician · **Trigger:** PM due · **Outcome:** PM সম্পন্ন, logged, asset certified।

1. `/AMS/AssetMaintenance` asset + type + due date সহ PM due list দেখায়।
2. Tech PM সম্পাদন করে; measurements রেকর্ড করে; ছবি সংযুক্ত করে; status আপডেট করে।
3. সমস্যা পাওয়া গেলে Corrective (CM) job-এ রূপান্তরিত হয়।
4. `/AMS/AssetReports`-এ PM compliance % দৃশ্যমান।

### Journey D — Corrective Maintenance (breakdown)

**Actors:** User → BMET → Vendor · **Trigger:** Asset ব্যর্থতা · **Outcome:** মেরামত বা disposal-এ escalate।

1. User `/AMS/AssetMaintenance`-এর মাধ্যমে job তোলে → priority + photo।
2. BMET triage করে; সম্ভব হলে in-house repair, অন্যথায় AMC / warranty-এর অধীনে vendor।
3. Downtime hours + cost captured; breakdown report-এ যোগ হয়।
4. অলাভজনক হলে, `/AMS/AssetDisposal` workflow চালু হয়।

### Journey E — Annual Physical Audit

**Actors:** Auditor · **Trigger:** বার্ষিক verification cycle · **Outcome:** Discrepancies reconciled।

1. `/AMS/AssetAudit` mobile PWA — auditor প্রতিটি অ্যাসেটে QR scan করে।
2. Scan উপস্থিতি নিশ্চিত করে; missing assets discrepancy হিসেবে flagged হয়।
3. Per-dept pass %; open discrepancies closure পর্যন্ত tracked হয়।

### Journey F — Monthly Depreciation Run

**Actors:** Finance Accountant · **Trigger:** Month-end · **Outcome:** Depreciation JV posted।

1. `/AMS/AssetDepreciation` method অনুযায়ী (SLM / WDV) per-asset মাসিক dep গণনা করে।
2. Run per-category totals পর্যালোচনা করে; CFO অনুমোদন করে।
3. একটি consolidated JV [FIN](FIN.md) / [ACC](ACC.md) GL-এ পোস্ট হয়।

### Journey G — Disposal Approval (৬-ধাপ)

**Actors:** BMET → Director → COO · **Trigger:** End-of-life বা অলাভজনক · **Outcome:** Asset written off + scrap value posted।

1. `/AMS/AssetDisposal/Add` → asset + reason + condition + disposal method (Scrap / Sale / Donation)।
2. BMET clearance — কোনো চলমান data নেই + de-identification সম্পন্ন।
3. Director approval + high-value-এর জন্য COO approval।
4. Scrap value রেকর্ড করা হয়; asset Disposed হিসেবে চিহ্নিত হয়; gain/loss [FIN](FIN.md)-এ পোস্ট হয়।
5. audit requirement অনুযায়ী রেকর্ড ৭ বছর সংরক্ষিত থাকে।

---

## 7. সম্পর্কিত Modules

- [SCM](SCM.md) — capital procurement উৎস।
- [FIN](FIN.md) — depreciation + disposal GL।
- [MC](MC.md) — IT asset health monitoring integration।
- [CSSD](CSSD.md) — sterilizer PM + validation।
- [BDI](BDI.md) — biometric devices অ্যাসেট।
- [HRM](HRM.md) — কর্মচারীদের বরাদ্দকৃত অ্যাসেট।
- [IMS](IMS.md) — consumables বনাম capital asset সীমানা।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/AMS_Menu_Structure.md](../../HMS.Web/docs/all/AMS_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/AMS_Task_List.md](../../HMS.Web/docs/all/AMS_Task_List.md)
- Prototype: [HMS.Web/docs/all/AMS_Prototype.html](../../HMS.Web/docs/all/AMS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#ams--assets-management-system)
