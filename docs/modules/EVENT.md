# EVENT — Events & Webinars

**Module code:** `EVENT`
**Area folder:** [HMS.Web/Areas/EVENT/](../../HMS.Web/Areas/EVENT/)
**Sidebar group:** *Events & Webinars* · icon `fa fa-calendar-check-o` · order `21`
**Status:** 🟡 ~15% — stub controllers; end-to-end event prototype live

---

## 1. Overview

EVENT runs the hospital's **conferences, CME courses, seminars, workshops, health camps, and webinars** — from registration and ticketing to live broadcast, audience engagement (polls, Q&A, chat), sponsors/exhibitors, and post-event CME/CPD certificate generation. Integrates with [CRM](CRM.md) for marketing and [FIN](FIN.md) for revenue.

Primary users: Event Manager, Coordinator, Moderator. No dedicated RBAC role — Admin + custom roles.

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/EVENT/EventDashboard` | Dashboard | KPIs — upcoming events, live now, total registrations, revenue MTD. Event timeline + live webinar status. |
| `/EVENT/EventList` | Events | Calendar + list + create wizard + categories + venue booking + speaker directory + session/agenda builder. |
| `/EVENT/Webinars` | Webinars | Library + schedule + live host console + recording archive + series. |
| `/EVENT/EventRegistration` | Registration | Attendee registrations + ticket types + promo codes + payment reconciliation + on-site QR check-in + badge designer. |
| `/EVENT/EventReports` | Reports | Attendance / Engagement / Revenue / Post-Event Summary / Data Export. |

> The prototype covers 9 menu groups (Dashboard, Event Management, Webinar Management, Registration & Ticketing, Marketing, Engagement, Sponsors, Analytics, Settings). In the current build they are tabs / sub-views of the 5 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `event` | Module root |
| `event.list` | Event management |
| `event.registration` | Registration + ticketing |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Event Manager (custom) | ✅ | ✅ | ✅ | ⛔ | **Primary** — event lifecycle |
| Moderator (custom) | ✅ | ⛔ | 🟡 | ⛔ | Live webinar moderation only |

Slug pattern: `event`.

---

## 5. Key Features

- **Multi-step Event Wizard** — type → details → venue → schedule → tickets → speakers → review & publish.
- **Ticket Tiers** — Early Bird / Regular / VIP / Student / Doctor / Group with pricing + quotas.
- **Promo Codes** with usage limits + validity windows + audience targeting.
- **QR Check-in** — kiosk or mobile mode; auto-print badges.
- **Webinar Live Console** — host controls, screen share, panelists, chat moderation, polls.
- **Recording Archive** with auto-transcripts + captions + access controls.
- **Live Polls & Q&A** — real-time display to audience + moderator approval queue.
- **Sponsor Tiers** — Platinum/Gold/Silver with logo placement + booth + speaker slots.
- **Lead Capture** — QR-scan at sponsor booths; delivered via CSV.
- **CME/CPD Certificates** — auto-generated and emailed based on attendance.
- **Email/SMS/Landing Page** marketing toolkits integrated with [CRM](CRM.md).

---

## 6. User Journeys (Full Workflow)

### Journey A — Plan + Run a CME Conference

**Actors:** Event Manager · **Trigger:** Quarterly CME planning · **Outcome:** Conference held; attendees certified; revenue reconciled.

1. Manager on `/EVENT/EventList` → Create New Event wizard → type = CME Conference → details → venue booking → schedule agenda with speakers.
2. Ticket tiers configured on `/EVENT/EventRegistration`; promo codes issued to partner clinics.
3. Marketing: `/EVENT/EventList` landing page generator + [CRM](CRM.md) email/SMS/WhatsApp blast.
4. Registrations flow in; payment reconciliation.
5. Event day: `/EVENT/EventRegistration` QR check-in; badges printed; sponsor lead-capture active.
6. Live engagement — polls and Q&A via `/EVENT/EventList` session tool.
7. Post-event: CME certificates auto-emailed; NPS feedback collected; `/EVENT/EventReports` post-event summary.

### Journey B — Schedule + Host a Webinar

**Actors:** Host Doctor + Coordinator · **Trigger:** Disease-awareness webinar planned · **Outcome:** Webinar runs; recording archived.

1. `/EVENT/Webinars` Schedule → configure title, host, panelists, date, platform (Zoom/Teams/Webex), registration form, reminder schedule.
2. Reminders fire at T-24h, T-1h, T-10min via [CRM](CRM.md).
3. Host goes live on `/EVENT/Webinars` Live Console; moderates chat; pushes polls.
4. Recording auto-archives; transcripts generated; added to on-demand library.

### Journey C — On-Site QR Check-In

**Actors:** Gate Staff → Attendee · **Trigger:** Attendee arrives at venue · **Outcome:** Badge issued; entry recorded.

1. Attendee presents QR from email on phone.
2. Gate staff scans on `/EVENT/EventRegistration` kiosk or mobile → attendee record verified → badge prints.
3. Attendance counter ticks; walk-in same-day registration supported too.

### Journey D — Sponsor Lead Capture

**Actors:** Sponsor Rep · **Trigger:** Attendee visits booth · **Outcome:** Lead captured, delivered to sponsor.

1. Rep scans attendee badge QR on sponsor device.
2. Lead row added to sponsor account with interest tags.
3. Post-event CSV delivered via sponsor dashboard; feeds sponsor's own CRM.

### Journey E — Refund for Cancellation

**Actors:** Event Support · **Trigger:** Attendee cancels · **Outcome:** Refund per policy.

1. Support on `/EVENT/EventRegistration` opens registration → Cancel.
2. Policy engine computes refund (full / partial / none based on T-N days).
3. Refund posted to [FIN](FIN.md) / gateway; attendee notified.

### Journey F — CME Certificate Issuance

**Actors:** Event Manager · **Trigger:** Event closed · **Outcome:** Certificates emailed to eligible attendees.

1. Attendance records compiled from check-in data.
2. Manager on `/EVENT/EventList` Engagement → CME Certificates bulk-generates branded PDFs.
3. Emailed to eligible attendees with CME credit hours; portal-visible under attendee profile.

### Journey G — Event Cancellation (force majeure)

**Actors:** Manager · **Trigger:** Event cancelled last-minute · **Outcome:** Refunds + communication.

1. Event flipped to Cancelled status; all bookings flagged for refund.
2. Auto-communication via [CRM](CRM.md) email/SMS/WhatsApp.
3. Refunds bulk-posted to [FIN](FIN.md); sponsor deliverables renegotiated.

---

## 7. Related Modules

- [CRM](CRM.md) — marketing channels + feedback + segments.
- [FIN](FIN.md) / [ACC](ACC.md) — revenue + refunds + sponsor invoicing.
- [HRM](HRM.md) — speaker (employee) honorarium.
- [TD](TD.md) — internal training courses overlap.
- [ACARE](ACARE.md) — attendee data for past-patients cross-link.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/EVENT_Menu_Structure.md](../../HMS.Web/docs/all/EVENT_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/EVENT_Task_List.md](../../HMS.Web/docs/all/EVENT_Task_List.md)
- Prototype: [HMS.Web/docs/all/EVENT_Prototype.html](../../HMS.Web/docs/all/EVENT_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#event--events--webinar-management)
