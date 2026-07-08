# CSSD — CSSD ও লন্ড্রি

**Module code:** `CSSD`
**Area folder:** [HMS.Web/Areas/CSSD/](../../HMS.Web/Areas/CSSD/)
**Sidebar group:** *CSSD & Laundry* · icon `fa fa-recycle` · order `14`
**Status:** 🟡 ~15% — stub controllers; workflow prototype লাইভ

---

## 1. সংক্ষিপ্ত পরিচিতি

CSSD-এর দায়িত্বে থাকে **central sterile services (instrument reprocessing)** এবং **হাসপাতালের লন্ড্রি** — পাশাপাশি চলা দুটি অপারেশন যারা যন্ত্রপাতি, স্টাফ এবং কোয়ালিটি সিস্টেম ভাগ করে নেয়। Sterile workflow: Request → Receive soiled → Decontaminate → Pack → Sterilize → Store → Issue → (শেষ পর্যন্ত) Return। Laundry workflow: Soiled receipt → Wash → Dry → Fold → Issue। Patient-pack traceability মেডিকো-লিগ্যাল বিষয় — প্রতিটি surgical pack রেকর্ড করে রাখে কোন patient/case-এ এটি ব্যবহৃত হয়েছে।

প্রধান ব্যবহারকারী: **CssdTechnician**। কমপ্লায়েন্স-নির্ভর — DGHS, JCI, ISO 13485 নিয়মিত audit pack তৈরি করে।

---

## 2. মেনু ও সাবমেনু

```
CSSD & Laundry (CSSD)
├── Dashboard                           → /CSSD/CssdDashboard
├── Sterile Workflow
│   ├── Sterilization Log               → /CSSD/SterilizationLog
│   └── Equipment Tracking              → /CSSD/EquipmentTracking
├── Laundry
│   └── Laundry Management              → /CSSD/LaundryManagement
└── Insights
    └── Reports                         → /CSSD/CssdReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/CSSD/CssdDashboard` | Dashboard | KPI — pending requests, cycles in progress, fail rate, linen in circulation, urgent recalls। Live sterilizer monitor। |
| `/CSSD/SterilizationLog` | Sterilization Log | parameters + indicators + BD test + operator সহ cycle records; failed-cycle investigation workflow। |
| `/CSSD/EquipmentTracking` | Equipment Tracking | Sterilizers / washers registry + PM schedule + validation reports + downtime log। |
| `/CSSD/LaundryManagement` | Laundry Management | Soiled receipt + wash cycles + drying/folding + clean issue + par-level replenishment; linen inventory ও loss tracking। |
| `/CSSD/CssdReports` | Reports | Productivity / TAT / Cycle Pass Rate / Linen Loss / Operating Cost / Patient-Pack Traceability। |

> প্রোটোটাইপটি ১৮টি মেনু গ্রুপ কভার করে (Sterile Requests, Receiving, Decontamination, Packing, Sterilization, Storage, Issue, Returns, Laundry Receipt/Wash/Issue, Linen Inventory, Instrument Master, Equipment, Quality, Reports, Settings)। বর্তমান বিল্ডে এগুলো উপরের ৫টি controller-এর tabs / sub-views হিসেবে আছে এবং মডিউল পরিণত হওয়ার সাথে সাথে আলাদা হয়ে যাবে।

---

## 3. পারমিশন

| Slug | Scope |
|------|-------|
| `cssd` | Module root |
| `cssd.sterilization` | Sterilization Log |
| `cssd.laundry` | Laundry Management |

কোনো নির্দিষ্ট C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| CssdTechnician | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — সম্পূর্ণ CSSD + laundry workflow |
| Nurse | ✅ | ⛔ | ⛔ | ⛔ | ward-এ Request + receive |

Slug pattern: `cssd`।

---

## 5. মূল ফিচার

- প্রতিটি স্তরে (Receive / Pack / Sterilize / Issue) barcode scan-in-এর মাধ্যমে **Chain-of-custody**।
- প্রথম load ছাড়পত্র দিতে **Bowie-Dick daily air-removal test** এবং **Weekly BI Spore test** আবশ্যক।
- **Indicator tracking** — lot tracking সহ প্রতি pack-এ Class 1-6 chemical + biological।
- **Failed-cycle recall** — failed cycle থেকে pack পাওয়া সব destination-কে স্বয়ংক্রিয়ভাবে notify করে।
- **Patient-pack traceability** — মেডিকো-লিগ্যাল রেকর্ডের জন্য কোন pack কোন patient/case-এ ব্যবহৃত হয়েছে।
- ward-প্রতি auto-replenishment সহ **Laundry par-levels**।
- **Cycle validation** — thermocouple + BI বার্ষিক validation reports ৭ বছর সংরক্ষিত।
- [OTM](OTM.md) schedule থেকে পরের দিনের surgical case-এর জন্য **OTM auto-request**।
- **Compliance packs** — DGHS, JCI, ISO 13485 auto-generators।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Surgical Set Reprocessing

**Actors:** OT Scrub → CSSD Porter → CSSD Tech · **Trigger:** [OTM](OTM.md) case-এর শেষ · **Outcome:** Set sterilized, stored, পরবর্তী case-এর জন্য প্রস্তুত।

1. OT scrub ব্যবহৃত instruments tray-তে রাখে → set barcode scan করে → status = Soiled; porter সংগ্রহ করে।
2. CSSD-এ Receive — `/CSSD/SterilizationLog` scan-in রেকর্ড করে; chain-of-custody সংরক্ষিত।
3. Decontamination — ultrasonic + washer-disinfector; thermal-disinfection A0 value লগ করা হয়।
4. Visual inspection; damaged items বাদ; tray-এর pack list অনুযায়ী set packed।
5. Chemical indicator (Class 5) + BI strip লাগানো হয়; date / expiry / operator / lot সহ label প্রিন্ট।
6. `/CSSD/SterilizationLog` start cycle; load নিশ্চিত; cycle চলে; parameters + indicators capture হয়।
7. Cycle pass → sterile store-এ transfer; FEFO shelf; পরবর্তী issue-এর জন্য available।

### Journey B — Failed Cycle Recall

**Actors:** CSSD Tech + Quality Officer · **Trigger:** incubation-এর পর BI spore test positive পড়ে · **Outcome:** cycle-এর সব pack recall করা হয়।

1. BI positive → `/CSSD/SterilizationLog` failed-cycle investigation খোলে।
2. সিস্টেম ওই cycle থেকে pack পাওয়া প্রতিটি destination তালিকাভুক্ত করে।
3. সবার কাছে recall notice যায় — OT / wards / clinics-কে affected pack quarantine করতে বলা হয়।
4. Pack ফেরত আসে; root cause (machine / chemical / human) তদন্ত করা হয়; remediation নথিভুক্ত হয়।
5. clinical exposure ঘটে থাকলে regulatory notification তৈরি হয়।

### Journey C — OTM Auto-Request (পরদিনের surgical schedule)

**Actors:** System + CSSD Tech · **Trigger:** [OTM](OTM.md) schedule T-24h-এ locked · **Outcome:** প্রয়োজনীয় set আগেভাগে assembled, sterilized, প্রস্তুত।

1. Nightly job `/OTM/OTSchedule` পড়ে → প্রয়োজনীয় set সহ প্রতি case-এ CSSD request তৈরি করে।
2. `/CSSD/CssdDashboard` আগামীকালের workload দেখায়; tech assembly + sterilization অগ্রাধিকার দেয়।
3. Pack প্রতি OT-এর জন্য trolley-তে staged; সকালে scan-out করে issue করা হয়।

### Journey D — Laundry Ward Par-Level Replenishment

**Actors:** Laundry Tech → Ward Supervisor · **Trigger:** Ward linen count par-এর নিচে · **Outcome:** Ward replenished, loss KPI-এর বিপরীতে tracked।

1. `/CSSD/LaundryManagement` ward-প্রতি par-level alert দেখে।
2. Tech sterile-folded store থেকে item নেয়; ওজন / গণনা করে; ward-এ scan-out করে।
3. Receiving nurse ward-এ scan করে; sign-off loop সম্পূর্ণ করে।
4. Losses (issued কিন্তু N দিনে ফেরত না আসা) `/CSSD/CssdReports`-এ ward-এর বিপরীতে tracked।

### Journey E — Patient-Pack Traceability Audit

**Actors:** Compliance Officer · **Trigger:** মেডিকো-লিগ্যাল প্রশ্ন "patient X-এ কোন pack ব্যবহৃত হয়েছিল" · **Outcome:** Report সরবরাহ।

1. Officer `/CSSD/CssdReports`-এ → Patient → Pack traceability → patient MRN + case date দেয়।
2. Report ওই case-এ issue করা প্রতিটি pack তালিকাভুক্ত করে — cycle ID, BI result, expiry, operator।
3. প্রমাণের জন্য PDF export sealed।

### Journey F — Equipment Validation (বার্ষিক)

**Actors:** Biomedical + CSSD Tech · **Trigger:** বার্ষিক validation due · **Outcome:** Validation report ৭ বছরের জন্য archived।

1. `/CSSD/EquipmentTracking` validation due flag দেখায়।
2. Thermocouple study + BI placement + record parameters; summary report তৈরি হয়।
3. BMET + Quality Officer কর্তৃক signed; equipment record-এ সংরক্ষিত; পরবর্তী বছরের date trigger করে।

### Journey G — Terminal Cleaning (post-isolation)

**Actors:** CSSD / [HK](HK.md) cross-team · **Trigger:** Isolation room discharged · **Outcome:** Deep-clean, infectious protocol অনুযায়ী linen processed।

1. [WBM](WBM.md) isolation discharge flag দেয়; linen Infectious ট্যাগ পায়।
2. Infectious linen wash cycle (উচ্চতর temp + দীর্ঘতর + designated machine); cycle log capture হয়।
3. [HK](HK.md) room-এ terminal clean চালায়; CSSD যেকোনো re-usable instrument dedicated path-এ process করে।
4. Room পরবর্তী admission-এর জন্য clear।

---

## 7. সম্পর্কিত মডিউল

- [OTM](OTM.md) — sterile set-এর প্রধান consumer।
- [WBM](WBM.md) / [PAMS](PAMS.md) — ward linen par levels।
- [HK](HK.md) — terminal cleaning cross-team।
- [IMS](IMS.md) / [SCM](SCM.md) — indicator + chemical stock।
- [AMS](AMS.md) — equipment master (sterilizers/washers)।
- [HRM](HRM.md) — tech roster + training compliance।

---

## 8. রেফারেন্স ডক

- Menu structure: [HMS.Web/docs/all/CSSD_Menu_Structure.md](../../HMS.Web/docs/all/CSSD_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CSSD_Task_List.md](../../HMS.Web/docs/all/CSSD_Task_List.md)
- Prototype: [HMS.Web/docs/all/CSSD_Prototype.html](../../HMS.Web/docs/all/CSSD_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#cssd--cssd--laundry)
