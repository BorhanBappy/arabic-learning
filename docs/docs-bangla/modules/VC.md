# VC — Video Consultation / Telemedicine

**Module code:** `VC`
**Area folder:** [HMS.Web/Areas/VC/](../../HMS.Web/Areas/VC/)
**Sidebar group:** *Video Consultation* · icon `fa fa-video-camera` · order `19`
**Status:** 🟡 ~15% — stub controllers; live console প্রোটোটাইপ চালু

---

## 1. Overview

VC হলো **টেলিমেডিসিন সার্ফেস** — pre-call waiting room + WebRTC video + in-call chart sidebar + e-prescription + follow-up pipeline + recordings + NPS। এটি বিদ্যমান HMS রোগীদের ([ACARE](ACARE.md)-এর মাধ্যমে) এবং একটি out-house self-registration flow সাপোর্ট করে যা নতুন ভিজিটরকে পূর্ণ HMS রোগীতে পরিণত করে।

প্রাইমারি ইউজার: **Doctor**। Agent ([CRM](CRM.md) call-centre) রোগীর পক্ষে বুক করতে পারেন; রোগীরা portal/app দিয়ে নিজে বুক করেন।

---

## 2. Menu & Submenu

```
Video Consultation (VC)
├── Dashboard                           → /VC/VcDashboard
├── Schedule                            → /VC/VcSchedule
├── Live Session                        → /VC/VcSession
└── Insights
    └── Reports                         → /VC/VcReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/VC/VcDashboard` | Dashboard | KPIs — today's consults, in-progress, waiting, doctors online, MTD revenue, NPS। Live consultation floor। |
| `/VC/VcSchedule` | Schedule | ডাক্তার ও specialty জুড়ে day/week/month calendar; doctor personal schedule; slot management; holiday / leave block; bulk update। |
| `/VC/VcSession` | Live Session | In-call view — video + patient chart sidebar + vitals + prescription pad + file share + quick notes। এছাড়াও waiting room + pre-call tests। |
| `/VC/VcReports` | Reports | Volume, Revenue, No-show, Doctor Utilization, Avg Duration, Conversion to In-Person, Custom Builder। |

> প্রোটোটাইপটি ১৬টি মেনু গ্রুপ কভার করে (Dashboard, Live Console, Schedule, Bookings, Waiting Room, Doctor Roster, Consult Detail, History, Chat, Prescriptions, Out-House, Payments, Recordings, Feedback, Reports, Settings)। বর্তমান বিল্ডে এগুলো উপরের ৪টি কন্ট্রোলারের ট্যাব / সাব-ভিউ।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `vc` | Module root |
| `vc.schedule` | Schedule |
| `vc.session` | Live Session |

কোনো ডেডিকেটেড C# পারমিশন কনস্ট্যান্ট নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **Primary** — নিজের consults + chat + Rx |
| Counsellor | ✅ | ✅ | 🟡 | ⛔ | [CRM](CRM.md) দিয়ে Agent booking |

Slug প্যাটার্ন: `vc`।

---

## 5. Key Features

- **WebRTC video** (Twilio / Agora / Vonage / in-house), in-call chart sidebar সহ।
- **Pre-call connection test** — join-এর আগে camera / mic / bandwidth check।
- **Pre-consult document upload** — রোগী কল-এর আগে সাম্প্রতিক রিপোর্ট শেয়ার করেন।
- **e-Prescription pad** — digital signature সহ; ডেলিভারির জন্য [PHAR](PHAR.md)-এ পুশ।
- **Quick Reply Templates** এবং প্রতি-ডাক্তার Prescription Templates।
- **Agent Quick Book** — [CRM](CRM.md) agent রোগীর পক্ষে বুক করেন।
- **Out-House Self-Registration** — নতুন রোগীর OTP/ID verification; conversion-এ অটো-MRN।
- **Free Follow-Up Window** (যেমন, ৭ দিন) প্রতি-ডাক্তার কনফিগারযোগ্য।
- **Recording** — স্পষ্ট patient consent ও privacy audit trail সহ।
- **Doctor Settlement** — প্রতি consult-এ revenue share সহ; [FIN](FIN.md)-এ reconciled।
- **NPS** — প্রতি ডাক্তার / specialty অনুযায়ী, sentiment trend সহ।

---

## 6. User Journeys (Full Workflow)

### Journey A — Patient Books + Video Consult-এ Join করেন

**Actors:** Patient → Doctor · **Trigger:** রোগী portal/app-এ slot বুক করেন · **Outcome:** Consult সম্পন্ন; Rx পাঠানো; follow-up free window armed।

1. রোগী `/VC/VcSchedule`-এ doctor + slot সিলেক্ট করেন → PGW দিয়ে payment ক্যাপচার্ড।
2. join link সহ Booking কনফার্মড SMS/email।
3. ১৫ মিনিট আগে: `/VC/VcSession`-এ pre-call connection test; রোগী সাম্প্রতিক রিপোর্ট আপলোড করেন।
4. Slot time-এ ডাক্তার `/VC/VcSession` live console-এ **Start** ক্লিক করেন → call যুক্ত হয়।
5. কল চলাকালে ডাক্তার patient chart sidebar খোলেন; clinical note লেখেন; Prescription Pad ব্যবহার করেন।
6. Rx ডিজিটালি signed; ডেলিভারির জন্য [PHAR](PHAR.md)-এ পুশ বা রোগী লোকালি প্রিন্ট করেন।
7. Follow-up booking অফার করা হয় (eligible হলে free window); কল-পরবর্তী NPS survey ফায়ার করে।

### Journey B — Out-House New Patient (self-register)

**Actors:** Non-HMS Patient · **Trigger:** portal-এ প্রথমবার ইউজার · **Outcome:** Temp ID booking; consult-পরবর্তী অটো-MRN।

1. রোগী `/VC/VcSession` Public Self-Registration-এ → mobile OTP + NID upload।
2. Temp patient ID + booking তৈরি; payment ক্যাপচার্ড।
3. Consult-পরবর্তী অটো-MRN allocation স্থায়ী [ACARE](ACARE.md) MRN তৈরি করে; সব রেকর্ড migrate হয়।
4. ভবিষ্যতের in-person visit-এর জন্য রোগী [ACARE](ACARE.md)-এ দৃশ্যমান।

### Journey C — Agent Quick Book

**Actors:** [CRM](CRM.md) Agent → Doctor · **Trigger:** রোগী call centre-এ কল করেন; telemedicine চান · **Outcome:** Slot booked; রোগীকে message পাঠানো।

1. Agent `/VC/VcSession` Agent Quick Book-এ → রোগী সার্চ করেন (existing) বা temp entry তৈরি করেন।
2. Doctor + slot বেছে নেন; agent-assisted link দিয়ে payment।
3. রোগীকে join link message করা হয়; standard consult flow চলতে থাকে।

### Journey D — Missed / No-Show Handling

**Actors:** Doctor / Agent · **Trigger:** রোগী grace window-এর মধ্যে join করেন না · **Outcome:** Policy অনুযায়ী reschedule বা refund।

1. Join ছাড়াই slot অতিবাহিত → Missed Consults-এ রো।
2. Policy engine refund eligibility গণনা করে (time + cause-based)।
3. Agent রোগীর সাথে যোগাযোগ করেন; reschedule করেন বা refund প্রসেস করেন।

### Journey E — Recording with Consent (sensitive কেসের জন্য)

**Actors:** Doctor · **Trigger:** High-stakes consult (যেমন, oncology second opinion) · **Outcome:** Consent সহ Recording archived।

1. ডাক্তার recording অনুরোধ করেন; `/VC/VcSession`-এ patient e-consent ক্যাপচার্ড।
2. Recording শুরু হয়; call শেষে থামে।
3. Retention policy অনুযায়ী Storage; প্রতি view-তে access audit logged।

### Journey F — Doctor Settlement (মাসিক)

**Actors:** [FIN](FIN.md) + VC Manager · **Trigger:** Month-end · **Outcome:** ডাক্তাররা নিজ share পান।

1. `/VC/VcReports` Revenue Report প্রতি-ডাক্তার consult + revenue share একত্র করে।
2. Refund netted; tax প্রয়োগ; `/VC/VcSession` Doctor Settlement view payable দেখায়।
3. Payout batch [FIN](FIN.md) → [ACC](ACC.md) disbursement-এ posted।

### Journey G — Quality & Complaint Handling

**Actors:** VC Supervisor · **Trigger:** Low rating / complaint · **Outcome:** Resolution + training।

1. NPS / feedback `/VC/VcReports`-এ low-rated consult শনাক্ত করে।
2. Supervisor recording রিভিউ করেন (consent থাকলে) বা transcript; ডাক্তারের সাথে আলোচনা করেন।
3. Policy breach হলে [HRM](HRM.md) দিয়ে formal action; patient-facing issue হলে refund।

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient registry; out-house-এর জন্য অটো-MRN allocation।
- [PCARE](PCARE.md) — call sidebar-এ clinical chart; orders; Rx।
- [PHAR](PHAR.md) — Rx delivery।
- [CRM](CRM.md) — agent quick-book + chat + feedback।
- [FIN](FIN.md) / [ACC](ACC.md) — revenue + settlements + refunds।
- [HRM](HRM.md) — doctor onboarding।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/VC_Menu_Structure.md](../../HMS.Web/docs/all/VC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/VC_Task_List.md](../../HMS.Web/docs/all/VC_Task_List.md)
- Prototype: [HMS.Web/docs/all/VC_Prototype.html](../../HMS.Web/docs/all/VC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#vc--video-consultation--telemedicine)
