# EVENT — Events & Webinars

**Module code:** `EVENT`
**Area folder:** [HMS.Web/Areas/EVENT/](../../HMS.Web/Areas/EVENT/)
**Sidebar group:** *Events & Webinars* · icon `fa fa-calendar-check-o` · order `21`
**Status:** 🟡 ~15% — stub controllers; end-to-end event প্রোটোটাইপ চালু

---

## 1. Overview

EVENT হাসপাতালের **কনফারেন্স, CME কোর্স, সেমিনার, ওয়ার্কশপ, হেলথ ক্যাম্প ও ওয়েবিনার** পরিচালনা করে — রেজিস্ট্রেশন ও টিকেটিং থেকে শুরু করে লাইভ ব্রডকাস্ট, অডিয়েন্স এনগেজমেন্ট (polls, Q&A, chat), sponsors/exhibitors, এবং ইভেন্ট-পরবর্তী CME/CPD সার্টিফিকেট জেনারেশন পর্যন্ত। মার্কেটিংয়ের জন্য [CRM](CRM.md) এবং রেভিনিউয়ের জন্য [FIN](FIN.md)-এর সাথে ইন্টিগ্রেটেড।

প্রাইমারি ইউজার: Event Manager, Coordinator, Moderator। কোনো ডেডিকেটেড RBAC role নেই — Admin + custom roles।

---

## 2. Menu & Submenu

```
Events & Webinars (EVENT)
├── Dashboard                           → /EVENT/EventDashboard
├── Events                              → /EVENT/EventList
├── Webinars                            → /EVENT/Webinars
├── Registration                        → /EVENT/EventRegistration
└── Insights
    └── Reports                         → /EVENT/EventReports
```

### URL Reference

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/EVENT/EventDashboard` | Dashboard | KPIs — upcoming events, live now, total registrations, revenue MTD। Event timeline + live webinar status। |
| `/EVENT/EventList` | Events | Calendar + list + create wizard + categories + venue booking + speaker directory + session/agenda builder। |
| `/EVENT/Webinars` | Webinars | Library + schedule + live host console + recording archive + series। |
| `/EVENT/EventRegistration` | Registration | Attendee registrations + ticket types + promo codes + payment reconciliation + on-site QR check-in + badge designer। |
| `/EVENT/EventReports` | Reports | Attendance / Engagement / Revenue / Post-Event Summary / Data Export। |

> প্রোটোটাইপটি ৯টি মেনু গ্রুপ কভার করে (Dashboard, Event Management, Webinar Management, Registration & Ticketing, Marketing, Engagement, Sponsors, Analytics, Settings)। বর্তমান বিল্ডে এগুলো উপরের ৫টি কন্ট্রোলারের ট্যাব / সাব-ভিউ।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `event` | Module root |
| `event.list` | Event management |
| `event.registration` | Registration + ticketing |

কোনো ডেডিকেটেড C# পারমিশন কনস্ট্যান্ট নেই।

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Event Manager (custom) | ✅ | ✅ | ✅ | ⛔ | **Primary** — event lifecycle |
| Moderator (custom) | ✅ | ⛔ | 🟡 | ⛔ | শুধু live webinar moderation |

Slug প্যাটার্ন: `event`।

---

## 5. Key Features

- **Multi-step Event Wizard** — type → details → venue → schedule → tickets → speakers → review & publish।
- **Ticket Tiers** — Early Bird / Regular / VIP / Student / Doctor / Group, প্রাইসিং + quota সহ।
- **Promo Codes** — usage limit + validity window + audience targeting সহ।
- **QR Check-in** — kiosk বা mobile মোড; অটো-প্রিন্ট badge।
- **Webinar Live Console** — host controls, screen share, panelists, chat moderation, polls।
- **Recording Archive** — অটো-transcript + captions + access control সহ।
- **Live Polls & Q&A** — অডিয়েন্সে রিয়েল-টাইম ডিসপ্লে + moderator approval queue।
- **Sponsor Tiers** — Platinum/Gold/Silver, logo placement + booth + speaker slot সহ।
- **Lead Capture** — sponsor booth-এ QR-scan; CSV-তে ডেলিভার হয়।
- **CME/CPD Certificates** — attendance-এর ভিত্তিতে অটো-জেনারেটেড ও ইমেইল করা হয়।
- **Email/SMS/Landing Page** মার্কেটিং টুলকিট [CRM](CRM.md)-এর সাথে ইন্টিগ্রেটেড।

---

## 6. User Journeys (Full Workflow)

### Journey A — একটি CME কনফারেন্স Plan + Run

**Actors:** Event Manager · **Trigger:** Quarterly CME পরিকল্পনা · **Outcome:** Conference অনুষ্ঠিত; attendee certified; revenue reconciled।

1. Manager `/EVENT/EventList`-এ → Create New Event wizard → type = CME Conference → details → venue booking → speaker সহ schedule agenda।
2. `/EVENT/EventRegistration`-এ ticket tier কনফিগার; partner clinic-এ promo code ইস্যু।
3. Marketing: `/EVENT/EventList` landing page generator + [CRM](CRM.md) email/SMS/WhatsApp blast।
4. Registration আসতে থাকে; payment reconciliation।
5. Event day: `/EVENT/EventRegistration` QR check-in; badge প্রিন্ট; sponsor lead-capture সক্রিয়।
6. Live engagement — `/EVENT/EventList` session tool দিয়ে polls ও Q&A।
7. ইভেন্ট-পরবর্তী: CME certificate অটো-ইমেইল; NPS feedback সংগৃহীত; `/EVENT/EventReports` post-event summary।

### Journey B — একটি Webinar Schedule + Host

**Actors:** Host Doctor + Coordinator · **Trigger:** Disease-awareness webinar পরিকল্পিত · **Outcome:** Webinar চলে; recording archived।

1. `/EVENT/Webinars` Schedule → title, host, panelists, date, platform (Zoom/Teams/Webex), registration form, reminder schedule কনফিগার।
2. Reminder ফায়ার হয় T-24h, T-1h, T-10min-এ [CRM](CRM.md) দিয়ে।
3. Host `/EVENT/Webinars` Live Console-এ লাইভ যান; chat moderate করেন; polls পুশ করেন।
4. Recording অটো-archive; transcript জেনারেট; on-demand library-তে যুক্ত।

### Journey C — On-Site QR Check-In

**Actors:** Gate Staff → Attendee · **Trigger:** Attendee venue-এ পৌঁছান · **Outcome:** Badge ইস্যু; entry রেকর্ডেড।

1. Attendee ফোনে ইমেইল থেকে QR উপস্থাপন করেন।
2. Gate staff `/EVENT/EventRegistration` kiosk বা mobile-এ স্ক্যান করেন → attendee record যাচাই → badge প্রিন্ট।
3. Attendance counter বাড়ে; একই দিনে walk-in registration-ও সাপোর্টেড।

### Journey D — Sponsor Lead Capture

**Actors:** Sponsor Rep · **Trigger:** Attendee booth-এ যান · **Outcome:** Lead captured, sponsor-এ ডেলিভার্ড।

1. Rep sponsor ডিভাইসে attendee badge QR স্ক্যান করেন।
2. Interest tag সহ sponsor account-এ Lead রো যুক্ত।
3. ইভেন্ট-পরবর্তী CSV sponsor dashboard দিয়ে ডেলিভার্ড; sponsor-এর নিজস্ব CRM-এ ফিড করে।

### Journey E — Cancellation-এর জন্য Refund

**Actors:** Event Support · **Trigger:** Attendee cancel করেন · **Outcome:** Policy অনুযায়ী refund।

1. Support `/EVENT/EventRegistration`-এ registration খোলেন → Cancel।
2. Policy engine refund গণনা করে (full / partial / none, T-N days-এর ভিত্তিতে)।
3. Refund [FIN](FIN.md) / gateway-এ posted; attendee notified।

### Journey F — CME Certificate Issuance

**Actors:** Event Manager · **Trigger:** Event closed · **Outcome:** Eligible attendee-দের certificate ইমেইল করা।

1. Check-in ডেটা থেকে attendance রেকর্ড কম্পাইল করা হয়।
2. Manager `/EVENT/EventList` Engagement → CME Certificates branded PDF বাল্ক-জেনারেট করে।
3. CME credit hour সহ eligible attendee-দের ইমেইল করা হয়; attendee প্রোফাইলের অধীনে portal-visible।

### Journey G — Event Cancellation (force majeure)

**Actors:** Manager · **Trigger:** Event শেষ মুহূর্তে cancelled · **Outcome:** Refunds + communication।

1. Event Cancelled স্ট্যাটাসে ফ্লিপ; সব booking refund-এর জন্য ফ্ল্যাগড।
2. [CRM](CRM.md) email/SMS/WhatsApp দিয়ে অটো-communication।
3. Refund [FIN](FIN.md)-এ বাল্ক-posted; sponsor deliverable পুনরায় negotiate করা হয়।

---

## 7. Related Modules

- [CRM](CRM.md) — marketing channels + feedback + segments।
- [FIN](FIN.md) / [ACC](ACC.md) — revenue + refunds + sponsor invoicing।
- [HRM](HRM.md) — speaker (employee) honorarium।
- [TD](TD.md) — internal training course-এর সাথে ওভারল্যাপ।
- [ACARE](ACARE.md) — past-patients cross-link-এর জন্য attendee ডেটা।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/EVENT_Menu_Structure.md](../../HMS.Web/docs/all/EVENT_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/EVENT_Task_List.md](../../HMS.Web/docs/all/EVENT_Task_List.md)
- Prototype: [HMS.Web/docs/all/EVENT_Prototype.html](../../HMS.Web/docs/all/EVENT_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#event--events--webinar-management)
