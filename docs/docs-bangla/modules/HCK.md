# HCK — Health Check / Preventive Packages

**Module code:** `HCK`
**Area folder:** [HMS.Web/Areas/HCK/](../../HMS.Web/Areas/HCK/)
**Sidebar group:** *Health Check* · icon `fa fa-stethoscope` · order `17`
**Status:** 🟡 ~15% — stub controllers; flow board prototype লাইভ

---

## 1. সংক্ষিপ্ত পরিচিতি

HCK-এর দায়িত্বে থাকে **preventive health packages** — Basic, Executive, Premium, Cardiac Premium, Women's Wellness, Diabetic Care, Pre-Marital, Pre-Employment, Senior Citizen। ব্যক্তি বা corporate booking করে; patient একটি station-based journey-র মধ্য দিয়ে চলে (vitals → phlebotomy → ECG → Echo → USG → X-ray → Eye → doctor) এবং একটি consolidated health report পায়। Corporate account HR action-এর জন্য de-identified aggregate snapshot পায়।

প্রধান ব্যবহারকারী: **Doctor**, **Nurse**, **Counsellor** (booking + corporate)। নিয়মিত consultation যেভাবে করে, HCK একইভাবে [LIS](LIS.md) এবং [RIS](RIS.md)-এ order টেনে আনে।

---

## 2. মেনু ও সাবমেনু

```
Health Check (HCK)
├── Dashboard                           → /HCK/HckDashboard
├── Health Screening
│   └── Screening Journey               → /HCK/HealthScreening
├── Vaccination
│   └── Vaccination Drive               → /HCK/VaccinationDrive
└── Insights
    └── Reports                         → /HCK/HckReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/HCK/HckDashboard` | Dashboard | ৬টি KPI — bookings today, in-progress, awaiting doctor review, reports issued MTD, corporate bookings, revenue MTD। |
| `/HCK/HealthScreening` | Health Screening Journey | Combined booking + check-in + live patient flow board + station queues + results aggregation + doctor review + final report generation। |
| `/HCK/VaccinationDrive` | Vaccination Drive | Vaccine drive management — schedule, inventory, dose tracking, certificate generation। |
| `/HCK/HckReports` | Reports | ৯টি report — Daily Throughput, Package Mix, Station Bottleneck, Corporate Revenue, Critical Findings, Follow-Up Compliance। |

> প্রোটোটাইপটি ৭টি মেনু গ্রুপ কভার করে (Catalog, Bookings, Patient Journey, Results, Corporate, Insights)। বর্তমান বিল্ডে এগুলো উপরের ৪টি controller-এর tabs / sub-views।

---

## 3. পারমিশন

| Slug | Scope |
|------|-------|
| `hck` | Module root |
| `hck.screening` | Health Screening Journey |
| `hck.vaccination` | Vaccination Drive |

কোনো নির্দিষ্ট C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — doctor review + final report |
| Nurse | ✅ | ✅ | ✅ | ⛔ | Vitals + phlebotomy station work |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | Bookings + corporate accounts |

Slug pattern: `hck`, `pcare`।

---

## 5. মূল ফিচার

- price + duration + stations + inclusions সহ **১২টি active package** card catalog।
- live total / cycle time computation সহ custom corporate package-এর জন্য **Package Builder**।
- **৩টি booking mode** — Individual, Corporate Single, Corporate Batch।
- **Live Flow Board** — 9-11 station জুড়ে per-patient horizontal stepper; TV-friendly।
- bottleneck তৈরি হলে backup station খোলা **Station queue** auto-suggestion engine।
- age/gender-aware range সহ color-coded (Normal / Borderline / Abnormal) **Results aggregation**।
- **Critical findings auto-route** specialist-দের কাছে এবং doctor review queue-এর শীর্ষে চলে যায়।
- patient + corporate HR-কে email করা **8-page consolidated PDF**।
- **Corporate Snapshot** — HR-এর জন্য de-identified aggregate (privacy-protected) with quarterly PDF।
- SMS reminder সহ doctor-recommended test auto-schedule করা **Follow-up tracker**।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Individual Executive Package

**Actors:** Patient → Receptionist → Nurse → Doctor · **Trigger:** Patient online বা walk-in booking করে · **Outcome:** Consolidated health report email করা হয়।

1. `/HCK/HealthScreening`-এ Booking তৈরি (Individual mode) → fasting + prep instruction সহ pre-visit SMS।
2. Patient আসে → check-in NID + booking যাচাই করে → wristband + personalised station map প্রিন্ট।
3. Patient station-গুলোর মধ্য দিয়ে চলে (Vitals → Phlebotomy → ECG → Echo → USG → Eye → Doctor); প্রতিটি station scan `/HCK/HealthScreening` flow board আপডেট করে।
4. Lab [LIS](LIS.md)-এ, image [RIS](RIS.md)-এ যায়; result `/HCK/HealthScreening` patient page-এ aggregate হয়।
5. Doctor review queue — doctor patient খোলে → result পড়ে → opinion + recommendation লেখে।
6. 8-page PDF তৈরি; patient-কে email; tracker-এ follow-up auto-schedule।

### Journey B — Corporate Batch (100 কর্মচারী)

**Actors:** Corporate HR → Counsellor → Hospital Team · **Trigger:** বার্ষিক corporate drive · **Outcome:** ১০০ জনেরই screening; HR snapshot সরবরাহ।

1. Counsellor `/HCK/HealthScreening`-এ (Corporate Batch) — ১০০ কর্মচারী + package-এর CSV upload করে।
2. সিস্টেম N দিন ধরে slot বরাদ্দ করে; SMS invite + schedule পাঠানো হয়; calendar-invite ঐচ্ছিক।
3. প্রতিটি কর্মচারী individual হিসেবে চলে; report কর্মচারী + corporate HR-কে email করা হয়।
4. Drive-এর শেষে, `/HCK/HealthScreening` Corporate Snapshot de-identified aggregate সংকলন করে।
5. HR quarterly PDF পায়; privacy-protected — কোনো individual data নেই।

### Journey C — Critical Finding Escalation

**Actors:** Doctor + Specialist · **Trigger:** গুরুতর abnormal result (যেমন, HbA1c 13, cardiac ischaemia) · **Outcome:** তাৎক্ষণিক specialist referral।

1. `/HCK/HealthScreening` aggregation-এ result স্বয়ংক্রিয়ভাবে critical flag হয়।
2. Priority Review button doctor review queue-এর শীর্ষে push করে।
3. Doctor কয়েক মিনিটের মধ্যে review করে → specialist referral লেখে; on-site না থাকলে patient-কে ডাকা হয়।
4. Referral [ACARE](ACARE.md) specialist appointment তৈরি করে; follow-up tracked।

### Journey D — Station Bottleneck Handling

**Actors:** HCK Coordinator · **Trigger:** কোনো station-এ queue depth threshold ছাড়িয়ে যায় · **Outcome:** Backup station খোলা; flow পুনরুদ্ধার।

1. `/HCK/HealthScreening` flow board Echo queue > 6 patient দেখায় → auto-alert।
2. Auto-suggestion engine backup Echo station B খোলার recommend করে।
3. Coordinator নিশ্চিত করে; staff পুনর্বণ্টন; queue drain হয়।
4. Bottleneck event `/HCK/HckReports` Station Bottleneck analytics-এ যায়।

### Journey E — Package Builder (নতুন offering)

**Actors:** Counsellor + Medical Director · **Trigger:** নতুন package offering-এর অনুরোধ · **Outcome:** Package catalog-এ প্রকাশিত।

1. Counsellor `/HCK/HealthScreening` Package Builder-এ → service catalog থেকে component বেছে নেয়।
2. Live total price + cycle time + stations গণনা।
3. Medical Director অনুমোদন করে; version pinned; package catalog-এ লাইভ হয়।

### Journey F — Vaccination Drive

**Actors:** Vaccination Nurse · **Trigger:** নির্ধারিত corporate / community drive · **Outcome:** Dose প্রয়োগ + certificate ইস্যু।

1. `/HCK/VaccinationDrive` — drive schedule, vial বরাদ্দ, registration খোলা।
2. Attendee check in করে; eligibility যাচাই; dose প্রয়োগ; batch + lot capture।
3. Certificate auto-email; next-dose schedule সেট; adverse event 30 min on-site monitored।

### Journey G — Follow-Up Reminder Cycle

**Actors:** System + Counsellor · **Trigger:** ৭ দিনে follow-up test due · **Outcome:** Patient reminded, scheduled, compliant।

1. `/HCK/HealthScreening` Follow-Up tracker due date-এর ৭ দিন আগে SMS পাঠায়।
2. Day-0 email reminder; overdue-তে Day +3 phone-call attempt।
3. [ACARE](ACARE.md)-এ Appointment booked; `/HCK/HckReports`-এ compliance tracked।

---

## 7. সম্পর্কিত মডিউল

- [ACARE](ACARE.md) — patient registration + billing + follow-up appointments।
- [LIS](LIS.md) — health-check package থেকে lab।
- [RIS](RIS.md) — package থেকে imaging।
- [PCARE](PCARE.md) — doctor review environment।
- [CRM](CRM.md) — corporate account management।
- [PHAR](PHAR.md) — drive-এর জন্য vaccine dispensing।

---

## 8. রেফারেন্স ডক

- Menu structure: [HMS.Web/docs/all/HCK_Menu_Structure.md](../../HMS.Web/docs/all/HCK_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/HCK_Task_List.md](../../HMS.Web/docs/all/HCK_Task_List.md)
- Prototype: [HMS.Web/docs/all/HCK_Prototype.html](../../HMS.Web/docs/all/HCK_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#hck--health-check--preventive-packages)
