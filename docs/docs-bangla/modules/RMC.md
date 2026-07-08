# RMC — Referral Management & Consultation

**Module code:** `RMC`
**Area folder:** [HMS.Web/Areas/RMC/](../../HMS.Web/Areas/RMC/)
**Sidebar group:** *Referral Management* · icon `fa fa-exchange` · order `31`
**Status:** 🟡 ~15% — stub controllers; referral-lifecycle প্রোটোটাইপ চালু

---

## 1. Overview

RMC তিন দিকে **রেফারাল** পরিচালনা করে — **Internal Cross-Consult** (একজন HMS ডাক্তার অন্য একজন specialist-কে জিজ্ঞাসা করেন), **Outbound** (HMS রোগীকে বাইরের হাসপাতালে রেফার করে — Apollo, Square, Evercare, Labaid), এবং **Inbound** (বাইরের ক্লিনিক রোগীকে HMS-এ রেফার করে)। প্রতিটি রেফারাল বহন করে structured reason, ICD-10 diagnosis, attachments, consent, priority (STAT 2h / Urgent 24h / Routine 5d), financial estimate, এবং approval workflow।

প্রাইমারি ইউজার: **Counsellor** (call-centre inbound), রেফারিং ডাক্তার (সবাই)। anchor encounter হিসেবে [PCARE](PCARE.md) এবং invoicing-এর জন্য [ACARE](ACARE.md)-এর সাথে গভীর ইন্টিগ্রেশন।

---

## 2. Menu & Submenu

```
Referral Management (RMC)
├── Dashboard                           → /RMC/RmcDashboard
├── Referral In (Inbound)               → /RMC/ReferralIn
├── Referral Out (Outbound)             → /RMC/ReferralOut
└── Insights
    └── Reports                         → /RMC/RmcReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/RMC/RmcDashboard` | Dashboard | KPIs — open referrals, SLA breach risk, conversion %, revenue। Kanban pipeline + ageing। |
| `/RMC/ReferralIn` | Referral In | বাইরের ক্লিনিক থেকে inbound রেফারাল; intake form, pre-registration, slot suggestion, referrer-এর কাছে closing letter। |
| `/RMC/ReferralOut` | Referral Out | Outbound রেফারাল — partner hospital master, refer-out form, অটো-প্যাকেজড clinical summary, DICOM / LIS share link, external closing report upload। |
| `/RMC/RmcReports` | Reports | direction / department অনুযায়ী referral volume, SLA compliance, conversion, referrer-wise revenue, external-referral fee tracking। |

> প্রোটোটাইপটি (৯০-ফিচার ডক) ৮টি গ্রুপ কভার করে — Referral Recording, Tracking Status, Authorization, Financial, Cross-Consultation, Outbound, Inbound, Master Data। বর্তমান বিল্ডে এগুলো উপরের ৪টি কন্ট্রোলারের ট্যাব / সাব-ভিউ; internal Cross-Consult [PCARE](PCARE.md)-এ থাকে, এখানে একটি linked রো সহ।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `rmc` | Module root |
| `rmc.referral-in` | Inbound |
| `rmc.referral-out` | Outbound |

কোনো ডেডিকেটেড C# পারমিশন কনস্ট্যান্ট নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — inbound + coordination |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Referrer + receiving consultant |

Slug প্যাটার্ন: `rmc`, `crm`, `pkgc`।

---

## 5. Key Features

- **3-direction Referral** — Internal Cross-Consult / Outbound / Inbound।
- **8 Status Lifecycle** — Drafted / Submitted / Pending-Approval / Approved / Rejected / Scheduled / Completed / Closed / Cancelled।
- **SLA Tracking** — STAT 2h / Urgent 24h / Routine 5d, breach alert সহ।
- **Auto-pull Clinical Summary** [PCARE](PCARE.md) encounter থেকে।
- **DICOM Share Link** — বাইরের ডাক্তার নিরাপদে imaging দেখতে পারেন।
- **HOD Approval Workflow** — expensive / specialist-only receiving department-এর জন্য।
- **Insurance Pre-auth** — cashless / TPA রোগীদের জন্য document upload।
- **External Hospital + Doctor Master** — MOU status সহ।
- **Referral Revenue Split** — external referrer-এর সাথে (finder's fee / revenue share)।
- **Closing Letter** — কনসাল্টেশনের পরে referrer-এর কাছে ফেরত।

---

## 6. User Journeys (Full Workflow)

### Journey A — Internal Cross-Consult (Cardiology → Nephrology)

**Actors:** Cardiologist → Nephrologist · **Trigger:** cardiac রোগীর kidney involvement · **Outcome:** Specialist opinion; একই বা নতুন encounter।

1. Cardiologist [PCARE](PCARE.md) chart-এ → **Cross-Consult** → `/RMC/ReferralOut`-এ Internal হিসেবে রেফারাল তৈরি।
2. Reason + ICD-10 + provisional diagnosis + priority বেছে নেওয়া; অটো-প্যাকেজড summary attach।
3. Nephrologist inbox notified; bedside / OPD visit শিডিউল করেন।
4. Specialist opinion নিজের [PCARE](PCARE.md) note-এ লেখা হয়; মূল ডাক্তারের timeline-এ দৃশ্যমান।
5. Referral closed; আলাদা encounter হলে billing।

### Journey B — Outbound to Partner Hospital

**Actors:** HMS Doctor + Patient + External Hospital · **Trigger:** HMS-এ প্রসিডিউর নেই · **Outcome:** রোগী packet সহ রেফার্ড।

1. Doctor [PCARE](PCARE.md)-এ → **Refer Out** → `/RMC/ReferralOut` partner hospital + external doctor + date বেছে নেয়।
2. PHI sharing-এর জন্য patient consent ক্যাপচার্ড; clinical summary অটো-প্যাকেজড PDF হিসেবে; DICOM + LIS share link জেনারেটেড।
3. Hospital / doctor ইমেইলে notified; appointment কনফার্মড।
4. External doctor share link দিয়ে closing report আপলোড করেন।
5. Closing report HMS chart-এ archived; referrer রিভিউ করেন।

### Journey C — Inbound from External Clinic

**Actors:** External Clinic → HMS Counsellor → HMS Doctor · **Trigger:** বাইরের ক্লিনিক রোগী রেফার করে · **Outcome:** Appointment + patient visit + closing letter।

1. Counsellor `/RMC/ReferralIn` intake form-এ referrer + patient + reason + priority ক্যাপচার করেন।
2. [ACARE](ACARE.md) Pre-Registration-এ partial registration তৈরি; slot suggested।
3. রোগী + referrer-এ Confirmation SMS; [ACARE](ACARE.md)-এ appointment booked।
4. রোগী visit করেন; কনসাল্টেশন [PCARE](PCARE.md)-এ সম্পন্ন।
5. Closing letter অটো-কম্পাইল + মূল referrer-কে ইমেইল; thank-you template।

### Journey D — HOD Approval (expensive MRI)

**Actors:** Referring Doctor + HOD Radiology · **Trigger:** Rule-based approval প্রয়োজন · **Outcome:** Approved বা rejected।

1. MRI-এর জন্য রেফারাল সাবমিট → rule engine `/RMC/ReferralOut`-এ HOD queue-তে রুট করে।
2. HOD clinical rationale রিভিউ করেন; noted pre-condition সহ approve করেন অথবা reason সহ reject।
3. Approved হলে scheduling এগোয়; rejected হলে referring doctor notified + বিকল্প সুপারিশ।

### Journey E — Insurance Pre-Auth Cashless

**Actors:** Counsellor · **Trigger:** Insured রোগী রেফার্ড · **Outcome:** Pre-auth secured; cashless processed।

1. `/RMC/ReferralIn` payer class = Insurance বেছে নেয়; Pre-Auth status Required।
2. Estimate + clinical docs bundled; ইন্স্যুরারে জমা; SLA timer।
3. Approval letter আপলোড; cashless invoice [ACARE](ACARE.md) → [ACC](ACC.md) দিয়ে প্রবাহিত হয়।

### Journey F — SLA Breach Escalation

**Actors:** Referral Coordinator · **Trigger:** STAT রেফারাল >2h অস্পর্শিত · **Outcome:** HOD/CMO-তে escalation।

1. `/RMC/RmcDashboard` breach ফ্ল্যাগ করে; coordinator-কে alert।
2. Coordinator receiving consultant-কে কল করেন; সাড়া না মিললে HOD / CMO-তে escalate করেন।
3. Action নেওয়া হয়; SLA breach রিভিউয়ের জন্য `/RMC/RmcReports`-এ লগ হয়।

### Journey G — External Referrer Revenue Share

**Actors:** CFO + Referrer · **Trigger:** মাসিক reconciliation · **Outcome:** Payout disbursed।

1. `/RMC/RmcReports` External Referrer Revenue রিপোর্ট প্রতি referrer অনুযায়ী sourced রোগী কম্পাইল করে।
2. MOU অনুযায়ী revenue-share % প্রয়োগ; TDS হ্যান্ডেল করা হয়।
3. Payout [ACC](ACC.md) → [FIN](FIN.md)-এ posted; referrer scorecard আপডেট।

---

## 7. Related Modules

- [PCARE](PCARE.md) — clinical summary + cross-consult anchor।
- [ACARE](ACARE.md) — inbound-এর জন্য appointment + pre-registration।
- [RIS](RIS.md) / [LIS](LIS.md) — imaging + result-এর জন্য share link।
- [CRM](CRM.md) — রেফারিং ডাক্তার নেটওয়ার্ক।
- [PKGC](PKGC.md) — package referral conversion।
- [ACC](ACC.md) / [FIN](FIN.md) — revenue share + AR।
- [VC](VC.md) — tele-referral চ্যানেল।

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/RMC_Feature_List.md](../../HMS.Web/docs/all/RMC_Feature_List.md)
- Task list: [HMS.Web/docs/all/RMC_Task_List.md](../../HMS.Web/docs/all/RMC_Task_List.md)
- Prototype: [HMS.Web/docs/all/RMC_Prototype.html](../../HMS.Web/docs/all/RMC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#rmc--referral-management--consultation)
