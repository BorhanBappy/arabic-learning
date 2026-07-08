# PKGC — Treatment Package Counselling

**Module code:** `PKGC`
**Area folder:** [HMS.Web/Areas/PKGC/](../../HMS.Web/Areas/PKGC/)
**Sidebar group:** *Package Counselling* · icon `fa fa-briefcase` · order `18`
**Status:** 🟡 ~15% — stub controllers; 6-stage funnel প্রোটোটাইপ চালু

---

## 1. Overview

PKGC হলো **ফিনান্সিয়াল কাউন্সেলিং ও সার্জিক্যাল কনভার্সন ডেস্ক** — যেখানে একজন রেফারিং ডাক্তারের সুপারিশকৃত প্রসিডিউর একটি প্রাইসড, কনসেন্টেড, ইন্স্যুরেন্স-ক্লিয়ার্ড, EMI-প্ল্যান করা অ্যাডমিশনে পরিণত হয়। এটি ৮০+ সার্জিক্যাল/থেরাপিউটিক প্যাকেজ (Cardiac, Oncology, Ortho, OB-GYN, IVF, Dialysis, General Surgery) ক্যাটালগ করে, কাস্টম রোগী-নির্দিষ্ট বিল্ডার সাপোর্ট করে, কাউন্সেলর প্রোডাক্টিভিটি ট্র্যাক করে এবং কনভার্সন বনাম লস্ট-কেস ফানেল পরিমাপ করে।

প্রাইমারি ইউজার: **Counsellor**। গৃহীত কেসগুলো [PAMS](PAMS.md) অ্যাডমিশন পাইপলাইনে পুশ করে এবং ৬-স্টেজ ফানেলের (Referral → Counselled → Estimate → Insurance/EMI → Consent → Admitted) মাধ্যমে আপস্ট্রিম রেভিনিউ চালিত করে।

---

## 2. Menu & Submenu

```
Package Counselling (PKGC)
├── Dashboard                           → /PKGC/PkgcDashboard
├── Package Catalog                     → /PKGC/PackageList
├── Counselling                         → /PKGC/PackageCounselling
└── Insights
    └── Reports                         → /PKGC/PkgcReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/PKGC/PkgcDashboard` | Dashboard | ৬টি KPI — new referrals, sessions, awaiting decision, converted, lost, revenue booked। আজকের সেশন + কনভার্সন চার্ট। |
| `/PKGC/PackageList` | Package Catalog | ৮-ক্যাটাগরি ক্যাটালগ (Cardiac / Ortho / OB-GYN / Oncology / Dialysis / IVF / General Surgery / Specialty); ৮৪+ প্যাকেজ। কাস্টম রোগী প্ল্যানের জন্য প্যাকেজ ডিটেইল + বিল্ডার। |
| `/PKGC/PackageCounselling` | Counselling Workflow | Referrals inbox + session schedule + active counselling + follow-up tracker + estimate generator + insurance / EMI / consent + conversion funnel + lost cases। |
| `/PKGC/PkgcReports` | Reports | ৯টি রিপোর্ট — Pipeline, Conversion Funnel, Lost Cases, Counsellor Scorecard, Package Performance, Insurance TAT, Referral Pattern, Revenue Forecast, Charity Audit। |

> প্রোটোটাইপটি ৬টি মেনু গ্রুপ কভার করে (Treatment Packages, Counselling, Estimates & Approvals, Conversion, Insights)। বর্তমান বিল্ডে এগুলো উপরের ৪টি কন্ট্রোলারের ট্যাব / সাব-ভিউ।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `pkgc` | Module root |
| `pkgc.package` | Package Catalog |
| `pkgc.counselling` | Counselling workflow |

কোনো ডেডিকেটেড C# পারমিশন কনস্ট্যান্ট নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — সম্পূর্ণ counselling workflow |
| Doctor | ✅ | ✅ | ⛔ | ⛔ | Referrer — PKGC-তে রেফারাল তৈরি করে |

Slug প্যাটার্ন: `pkgc`, `crm`।

---

## 5. Key Features

- **৮৪+ প্যাকেজ** ৮টি ক্যাটাগরিতে, Standard বনাম Premium tier প্রাইসিংসহ।
- **Package Detail** — সম্পূর্ণ কম্পোনেন্ট লিস্ট (Pre-Op, Surgery, OT Consumables, ICU, Ward, Blood, Investigations, Meds, Post-Op) এবং NOT Included লিস্টসহ।
- **Custom Package Builder** — রোগী ডিসকাউন্ট (diabetic, repeat, corporate, charity) সহ লাইভ-রিক্যালকুলেট করে।
- **Session Schedule** — অটো-ব্যালান্সড লোডসহ কাউন্সেলর-ডে ক্যালেন্ডার।
- **Multi-touch Follow-Up** — Day 2 SMS, Day 5 call, Day 10 email, Lost হওয়ার আগে Day 14 final call।
- **Estimate** — আইটেমাইজড PDF; >₹5L হলে Director approval প্রয়োজন; ইমেইল/হোয়াটসঅ্যাপ করা হয়।
- **Insurance pre-auth** ট্র্যাকার, প্রতি-ইন্স্যুরার SLA সহ।
- **৩টি Financing অপশন** — Bank EMI (৬টি পার্টনার ব্যাংক, 0%), In-House (৮% p.a., ৩০% down), Charity/Hardship (৫০% পর্যন্ত subsidy)।
- **৮-ডকুমেন্ট Consent চেকলিস্ট**, ডিজিটাল e-signature + audit trail সহ।
- **৬-স্টেজ Conversion Funnel**, drop-off বিশ্লেষণসহ।
- **Lost Cases** reason কোডসহ (Cost 56%, 2nd Opinion 20%, Conservative 16%)।

---

## 6. User Journeys (Full Workflow)

### Journey A — OPD Referral → Conversion

**Actors:** Doctor → Counsellor → Patient's Family · **Trigger:** OPD-এর পরে ডাক্তার সার্জারি সুপারিশ করেন · **Outcome:** Signed consent + PAMS admission।

1. [PCARE](PCARE.md) কনসাল্টেশনে ডাক্তার রেফারাল পাঠান → `/PKGC/PackageCounselling` referrals inbox-এ একটি রো।
2. সিস্টেম লোড + specialty অনুযায়ী অটো কাউন্সেলর অ্যাসাইন করে; সেশন একই দিনে বা পরদিন শিডিউল হয়।
3. Counsellor `/PKGC/PackageList` খোলেন → সুপারিশকৃত প্যাকেজ সিলেক্ট করেন → রোগীর সাথে ডিটেইল শেয়ার করেন।
4. রোগী কাস্টমাইজেশন চান (premium room যোগ, X বাদ) → Package Builder লাইভ টোটালসহ রিবিল্ড করে।
5. `/PKGC/PackageCounselling` Estimate Generator → PDF → রোগীকে ইমেইল / হোয়াটসঅ্যাপ করা হয়।
6. Insurance pre-auth জমা; অনুরোধ থাকলে EMI quote; ৮-ডকুমেন্ট Consent চেকলিস্ট e-signed।
7. Converted → [PAMS](PAMS.md) `/PAMS/PatientAdmissionRequest`-এ অটো রিকোয়েস্ট তৈরি (Source = Elective)।

### Journey B — Insurance-Driven Case

**Actors:** Counsellor + Insurance Desk · **Trigger:** রোগীর ইন্স্যুরেন্স আছে · **Outcome:** Pre-auth অনুমোদিত + co-pay ক্যাপচার্ড।

1. Estimate তৈরি → ক্লিনিক্যাল সামারিসহ insurance pre-auth সাবমিশন ফর্ম কম্পাইল হয়।
2. ইন্স্যুরারে জমা; SLA টাইমার শুরু; স্ট্যাটাস `/PKGC/PackageCounselling`-এ ট্র্যাক হয়।
3. Approval পাওয়া গেলে → coverage লাইন আপডেট; co-pay গণনা।
4. অ্যাডমিশন এগোয় শুধু [PAMS](PAMS.md) financial clearance-এ co-pay deposit দিয়ে।

### Journey C — Charity / Hardship Case

**Actors:** Counsellor + Medical Director · **Trigger:** রোগী দরিদ্র · **Outcome:** Subsidised প্যাকেজ।

1. Counsellor Charity অ্যাপ্লিকেশন খোলেন; রোগীর আর্থিক ডকুমেন্ট যাচাই।
2. ৫০% পর্যন্ত subsidy অফার; Director approval ক্যাপচার্ড।
3. পরিশোধের ব্যালেন্স কমে; অ্যাডমিশন এগোয়।
4. Charity pool drawdown-এর জন্য audit রো।

### Journey D — Multi-Touch Follow-Up (দ্বিধাগ্রস্ত পরিবার)

**Actors:** Counsellor · **Trigger:** রোগী বলেন "পরিবারের সাথে আলোচনা করতে হবে" · **Outcome:** Follow-up cadence; Won বা Lost সিদ্ধান্ত।

1. `/PKGC/PackageCounselling`-এ Status = Awaiting Family।
2. Day 2 SMS অটো-ফায়ার; Day 5 counsellor call; Day 10 email; Day 14 final call।
3. পরিবার Yes সিদ্ধান্ত নিলে → Consent ও admission; No হলে → reason কোডসহ Lost মার্ক।
4. Lost cases ডেটাসেট ট্রেনিং ও প্রাইসিং রিভিউ চালিত করে।

### Journey E — Director Approval Gate

**Actors:** Counsellor + Director · **Trigger:** Estimate >₹5L · **Outcome:** Discount / waiver অনুমোদিত (বা নয়)।

1. `/PKGC/PackageCounselling` Estimate Generator >₹5L শনাক্ত করে → Director approval queue-এ রুট করে।
2. Director রিভিউ করেন; % cap সহ approve করেন বা reason সহ ডিক্লাইন।
3. Estimate রোগীকে রিলিজ; audit trail সংরক্ষিত।

### Journey F — Lost Case Win-Back

**Actors:** Counsellor · **Trigger:** Lost cases পুনরুজ্জীবিত করার ক্যাম্পেইন · **Outcome:** কিছু reconvert হয়।

1. `/PKGC/PackageCounselling`-এ reason = Cost Concern দিয়ে Lost Cases ফিল্টার।
2. Counsellor সীমিত-সময়ের অফার / charity bridge দিয়ে যোগাযোগ করেন।
3. Reconverted কেস লগ হয়; win-back রেট ট্র্যাক হয়।

### Journey G — Counsellor Productivity Review

**Actors:** Counselling Head · **Trigger:** মাসিক রিভিউ · **Outcome:** Performance scorecards।

1. `/PKGC/PkgcReports` Counsellor Scorecard sessions, conversions, conversion %, pipeline value, revenue booked, avg cycle time দেখায়।
2. Outlier-দের লক্ষ্য করে কোচিং; টপ পারফর্মারদের পুরস্কৃত করা হয়; high drop-off প্যাকেজগুলোর প্রাইসিং রিভিউ হয়।

---

## 7. Related Modules

- [PCARE](PCARE.md) — আপস্ট্রিম রেফারাল সোর্স।
- [PAMS](PAMS.md) — converted কেস অ্যাডমিশন পাইপলাইনে পৌঁছায়।
- [ACARE](ACARE.md) — advance deposit + invoicing।
- [OTM](OTM.md) — কনফার্মড প্যাকেজের জন্য সার্জিক্যাল কেস বুকিং।
- [ACC](ACC.md) — payment posting, refunds।
- [CRM](CRM.md) — multi-touch outreach + feedback।
- [FIN](FIN.md) — revenue forecasting।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/PKGC_Menu_Structure.md](../../HMS.Web/docs/all/PKGC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/PKGC_Task_List.md](../../HMS.Web/docs/all/PKGC_Task_List.md)
- Prototype: [HMS.Web/docs/all/PKGC_Prototype.html](../../HMS.Web/docs/all/PKGC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pkgc--treatment-package-counselling)
