# WBM — Ward ও Bed Management

**Module code:** `WBM`
**Area folder:** [HMS.Web/Areas/WBM/](../../HMS.Web/Areas/WBM/)
**Sidebar group:** *Ward & Bed Management* · icon `fa fa-th-large` · order `7`
**Status:** 🟡 ~15% — stub controllers, bed-map prototype লাইভ

---

## 1. সংক্ষিপ্ত পরিচিতি

WBM হলো **লাইভ bed operations surface** — হাসপাতালের প্রতিটি ward, room এবং bed-এর প্রামাণিক ম্যাপ; bed-এর মধ্যে transfer-এর রেকর্ড; যে cleaning pipeline একটি bed-কে Dirty → Cleaned → Available-এ বদলে দেয়; এবং ICU/HDU/Isolation sub-surfaces যেখানে প্রতিটি অতিরিক্ত মাত্রা (vent status, precaution type, SOFA/APACHE) গুরুত্বপূর্ণ। allocation-এর সময় [PAMS](PAMS.md) এবং cleaning-এর সময় [HK](HK.md) WBM-এর কাছে জানতে চায়।

প্রধান ব্যবহারকারী: **WardNurse**, Bed Manager, Sister-in-Charge। bed availability-র জন্য [PAMS](PAMS.md), [EMERG](EMERG.md) এবং [OTM](OTM.md) দ্বারা সর্বক্ষণ দেখা হয়।

---

## 2. মেনু ও সাবমেনু

```
Ward & Bed Management (WBM)
├── Overview
│   ├── Dashboard                       → /WBM/WbmDashboard
│   └── Live Bed Map                    → /WBM/BedMap
├── Bed Operations
│   ├── Wards & Rooms                   → /WBM/WardManagement
│   └── Allocate Bed                    → /WBM/BedAllocation
└── Insights
    └── Reports                         → /WBM/WbmReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/WBM/WbmDashboard` | Dashboard | ৬টি KPI — total beds, occupied, vacant, cleaning, reserved, ALOS। Ward occupancy snapshot। |
| `/WBM/BedMap` | Live Bed Map | যেকোনো ward-এর visual floor-plan, bed-গুলো color-coded (Occupied / Vacant / Cleaning / Reserved / Isolation / Maintenance)। TV-friendly। |
| `/WBM/WardManagement` | Wards & Rooms | ১৪টি ward-এর master registry — type, floor, room count, bed count, daily tariff, specialty lock, Sister-in-Charge। |
| `/WBM/BedAllocation` | Allocate Bed | auto-match engine সহ patient-to-bed assignment যা fit score অনুযায়ী শীর্ষ ৩টি candidate bed rank করে। |
| `/WBM/WbmReports` | Reports | ১০টি report — Daily Census, Bed Occupancy, ALOS, Turnover, Readmission, Discharge Time, Waitlist, ICU Utilization। |

> প্রোটোটাইপে উল্লিখিত অতিরিক্ত surfaces (Bed Status, Reservations, Transfers, Discharges, Waitlist, ICU/HDU, Isolation, Housekeeping, Census) মডিউল পরিণত হওয়ার সাথে সাথে BedMap + BedAllocation থেকে আলাদা হওয়ার পরিকল্পনা রয়েছে। আজ এগুলো tabs / sub-views হিসেবে বিদ্যমান।

---

## 3. পারমিশন

| Slug | Scope |
|------|-------|
| `wbm` | Module root |
| `wbm.bed-map` | Live Bed Map |
| `wbm.ward` | Ward & Room master |

কোনো নির্দিষ্ট C# constant নেই; `wbm` slug pattern দিয়ে gated।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| WardNurse | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — bed ops + transfers |
| HousekeepingSupervisor | ✅ | 🟡 | ✅ | ⛔ | Cleaning queue + status flip |
| Nurse | ✅ | ⛔ | 🟡 | ⛔ | Read-only bed map + transfer prep |

Slug pattern: `wbm`, `pams`, `pcare`, `patient`, `hk`।

---

## 5. মূল ফিচার

- **Live Bed Map** — color-coded status সহ visual floor-plan, near-real-time-এ refresh হয়।
- **Auto-match allocation** — clinical fit, class, gender, isolation, companion অনুযায়ী rank করা শীর্ষ ৩টি bed।
- **Bed status machine** — Available → Reserved → Occupied → Discharged → Dirty → Cleaning → Cleaned → Available।
- patient না এলে auto-expiry সহ **Reservations**।
- **Transfer handoff** — clinical packet সহ dual sign-off (releasing + receiving nurse)।
- vent, vasopressor, SOFA/APACHE column সহ **ICU / HDU board**।
- IPC SOP এবং de-isolation criteria সহ **Isolation management**।
- **Daily census** midnight + noon snapshot; midnight-টি DGHS returns-এর জন্য ব্যবহৃত হয়।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Admission-এ Bed Allocation

**Actors:** Admissions Officer · **Trigger:** [PAMS](PAMS.md) financial clearance সম্পন্ন · **Outcome:** Bed assigned; patient moved in।

1. Officer `/WBM/BedAllocation`-এ → request select করে → care level, class preference, gender, isolation need, companion requirement দেয়।
2. Auto-match engine composite fit score সহ শীর্ষ ৩টি bed ফেরত দেয় → officer সেরাটি বেছে নেয় → ৩০ মিনিটের জন্য **Reserve**।
3. `/WBM/BedMap`-এ status Reserved-এ বদলায় — অন্য সব ব্যবহারকারীর কাছে সঙ্গে সঙ্গে দৃশ্যমান।
4. Patient [PAMS](PAMS.md)-এর মাধ্যমে আসে → Reserved → Occupied; reservation TTL clear।

### Journey B — Intra-Hospital Transfer

**Actors:** WardNurse (releasing) + WardNurse (receiving) · **Trigger:** Clinical step-up (Ward → ICU) বা step-down (ICU → Ward) · **Outcome:** Patient moved; দুটি bed-এরই status আপডেট।

1. Releasing nurse `/WBM/BedMap`-এ → patient select করে → **Transfer** → destination bed বেছে নেয়।
2. Clinical handover packet স্বয়ংক্রিয়ভাবে last vitals, active meds, allergy flags, pending orders bundle করে।
3. Receiving nurse packet রিভিউ করে → **Accept** ক্লিক করে (dual sign-off)। মূল bed → Dirty; নতুন bed → Occupied।
4. [HK](HK.md) released bed-এ cleaning task তুলে নেয়।

### Journey C — Discharge → Cleaning → Ready

**Actors:** Doctor → Discharge Desk → [HK](HK.md) Housekeeper · **Trigger:** Patient discharge-এর জন্য cleared · **Outcome:** Bed আবার Available-এ ফিরে আসে।

1. Doctor [PCARE](PCARE.md)-এ Fit for Discharge mark করে → [PAMS](PAMS.md) final bill → patient চলে যায়।
2. checkout-এ bed `/WBM/BedMap`-এ Dirty-তে বদলায়।
3. `/WBM/BedMap`-এর Dirty bed [HK](HK.md) `/HK/HkSchedule` cleaning queue-তে যায় — Standard 25 min বা Terminal 45-60 min।
4. Housekeeper Cleaned mark করে → supervisor inspect করে → bed Available-এ বদলায়; পরবর্তী waiting-list patient auto-promote হয়।

### Journey D — Emergency Bed Hunt

**Actors:** Bed Manager · **Trigger:** ED critical patient পাঠায়; কোনো ICU bed নেই · **Outcome:** Step-down ত্বরান্বিত বা overflow activated।

1. Bed Manager `/WBM/BedMap`-এ → ICU tab সব ভর্তি → ICU/HDU step-down recommender খোলে।
2. Engine step-down-এর উপযুক্ত ICU patient তালিকাভুক্ত করে (score/vitals-based) → Bed Manager primary doctor-কে ping করে।
3. Doctor অনুমোদন করে → patient transfer workflow-এর মাধ্যমে ICU → HDU সরানো হয় → ICU bed খালি হয় → critical ED patient সেটি নেয়।
4. কোনো step-down candidate না থাকলে, `/WBM/BedAllocation` overflow protocol HDU বা recovery bay-কে temporary ICU হিসেবে activate করে।

### Journey E — Isolation Admission

**Actors:** IPC Nurse · **Trigger:** Infectious disease সন্দেহ · **Outcome:** Patient negative-pressure bed-এ; PPE protocol active।

1. isolation need টিক করা `/WBM/BedAllocation` → auto-match ৬টি isolation bed-এ সীমাবদ্ধ করে।
2. admission-এ isolation view খোলে → indication, precaution type (Contact / Droplet / Airborne), pending tests capture করে।
3. room-এ প্রতিটি প্রবেশে PPE doffing/donning log প্রয়োজন।
4. De-isolation criteria tracked — ২টি consecutive negative culture, fever-free 48h ইত্যাদি — স্বয়ংক্রিয়ভাবে isolation flag release করে।

### Journey F — Ward Configuration (admin one-time)

**Actors:** Admin · **Trigger:** নতুন ward চালু বা re-zoning · **Outcome:** Ward beds, tariff, specialty rules সহ registered।

1. Admin `/WBM/WardManagement/Add`-এ → ward name, floor, type (General / ICU / Cabin / ICCU / Nursery), Sister-in-Charge দেয়।
2. Room যোগ করে; bed type ([PCARE BedType](PCARE.md)), gender restriction, amenities সহ প্রতি room-এ bed যোগ করে।
3. daily tariff সেট করে → স্বয়ংক্রিয়ভাবে [ACARE](ACARE.md) medical service master-এ sync হয়।
4. specialty lock rules সেট করে (যেমন, Cardiac Cabin কেবল Cardiology-র জন্য সংরক্ষিত)।
5. Ward সঙ্গে সঙ্গে `/WBM/BedMap`-এ দেখা যায়।

### Journey G — DGHS Return-এর জন্য Daily Census

**Actors:** Nursing Supervisor · **Trigger:** Midnight snapshot due · **Outcome:** Census locked; official return তৈরি।

1. সিস্টেম 00:00 এবং 12:00-এ auto-snapshot নেয় → rows locked, tamper-evident।
2. Nursing Supervisor `/WBM/WbmReports`-এ → Daily Census report → midnight row → PDF export।
3. running-average-এর বিপরীতে per-ward ALOS এবং occupancy % গণনা হয় — variance flag হয়।
4. DGHS portal-এ submit; ৭ বছরের জন্য archive।

---

## 7. সম্পর্কিত মডিউল

- [PAMS](PAMS.md) — admission pipeline WBM allocation ব্যবহার করে।
- [PCARE](PCARE.md) — inpatient chart bed-এর সাথে anchored।
- [EMERG](EMERG.md) — inbound critical-এর জন্য bed reserve করে।
- [OTM](OTM.md) — PACU থেকে post-op bed transfers।
- [HK](HK.md) — cleaning queue WBM bed status দ্বারা চালিত।
- [ACARE](ACARE.md) — tariff sync।

---

## 8. রেফারেন্স ডক

- Menu structure: [HMS.Web/docs/all/WBM_Menu_Structure.md](../../HMS.Web/docs/all/WBM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/WBM_Task_List.md](../../HMS.Web/docs/all/WBM_Task_List.md)
- Prototype: [HMS.Web/docs/all/WBM_Prototype.html](../../HMS.Web/docs/all/WBM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#wbm--ward--bed-management)
