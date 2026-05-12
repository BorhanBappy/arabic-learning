# CRM — Customer Relationship Management

**Module code:** `CRM`
**Area folder:** [HMS.Web/Areas/CRM/](../../HMS.Web/Areas/CRM/)
**Sidebar group:** *CRM* · icon `fa fa-handshake-o` · order `20`
**Status:** 🟡 ~15% — stub controllers; 12-pillar prototype live

---

## 1. Overview

CRM is the **hospital's customer-facing operations layer** — contact 360°, lead pipeline, opportunity management, call centre (softphone + screen-pop), service tickets with SLA, marketing campaigns (email / SMS / WhatsApp), feedback & NPS with sentiment NLP, loyalty & membership programs, and a knowledge base. It sits across [ACARE](ACARE.md) patient data, [PCARE](PCARE.md) clinical data, and [HCK](HCK.md) corporate accounts.

Primary users: **Counsellor** (call-centre agent), Marketing, Complaints Desk. SuperAdmin and Admin configure campaigns and routing.

---

## 2. Menu & Submenu

```
CRM
├── Dashboard                           → /CRM/CrmDashboard
├── Leads                               → /CRM/Leads
├── Campaigns                           → /CRM/Campaigns
├── Feedback
│   ├── Patient Feedback                → /CRM/PatientFeedback
│   └── Patient Satisfaction (NPS)      → /CRM/PatientSatisfaction
└── Insights
    └── Reports                         → /CRM/CrmReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/CRM/CrmDashboard` | Dashboard | KPIs — calls today, open tickets, conversion rate, NPS, campaign performance. Live call floor + worklist. |
| `/CRM/Leads` | Leads | Lead inbox + all leads + qualification queue + my leads + lead→patient conversion wizard + lost lead analysis. |
| `/CRM/Campaigns` | Campaigns | Campaign library + builder + email / SMS / WhatsApp + audience segmentation + analytics. |
| `/CRM/PatientFeedback` | Patient Feedback | Feedback inbox with sentiment tags (positive/neutral/negative); theme extraction; complaint register. |
| `/CRM/PatientSatisfaction` | Patient Satisfaction | Live NPS dashboard; promoter/detractor breakdown; trend chart; survey builder; auto-survey rules. |
| `/CRM/CrmReports` | Reports | Agent Performance, Lead Funnel, Complaint Trend, Campaign ROI, NPS, Call Centre KPIs. |

> The prototype covers 12 menu groups (Dashboard, Contacts, Leads, Opportunities, Call Centre, Tickets, Campaigns, Feedback, Loyalty, Knowledge Base, Reports, Settings). In the current build they are tabs / sub-views of the 6 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `crm` | Module root |
| `crm.contacts` | Contacts + Contact 360° |
| `crm.campaigns` | Campaigns |
| `crm.feedback` | Feedback + NPS |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — call-centre agent / marketing |

Slug pattern: `crm`, `pkgc`.

---

## 5. Key Features

- **Contact 360°** — profile + interactions + appointments + transactions + tickets + campaigns + sentiment.
- **Softphone + Screen-pop** — click-to-dial with caller's profile auto-surfaced.
- **Inbound Queue** with skill-based routing; **Outbound** predictive/preview dialer.
- **IVR Designer** — visual drag-drop with multi-language prompts.
- **Service Tickets** with SLA breach watch and escalation rules.
- **Campaign Builder** — email / SMS / WhatsApp multi-step wizard with A/B testing.
- **Feedback** with sentiment NLP and theme extraction.
- **NPS Dashboard** with auto-survey rules post-discharge / post-appointment / post-ticket-resolve.
- **Loyalty Programs** (HMS Care / Family / Premier) with tiers and rewards catalog.
- **Knowledge Base** with version-controlled articles and search analytics.

---

## 6. User Journeys (Full Workflow)

### Journey A — Inbound Call → Appointment Book

**Actors:** Patient → Agent · **Trigger:** Patient calls hospital main line · **Outcome:** Appointment booked; ticket closed.

1. Call lands on IVR → routes to available agent; softphone rings on `/CRM/CrmDashboard`.
2. Caller's mobile matched → `/CRM/Leads` Contact 360° screen-pops.
3. Agent uses Appointment Booking script → creates [ACARE](ACARE.md) appointment.
4. Disposition captured; SMS confirmation; call recorded.
5. Post-call feedback survey triggers on `/CRM/PatientSatisfaction`.

### Journey B — Web Lead → Conversion

**Actors:** Prospect → Marketing Agent · **Trigger:** Web form submitted on hospital site · **Outcome:** Lead converted to [ACARE](ACARE.md) patient.

1. Lead lands in `/CRM/Leads` inbox; auto-scored.
2. Agent calls; qualifies; enters qualification rubric scoring.
3. If qualified, Lead→Patient conversion wizard creates [ACARE](ACARE.md) registration.
4. If lost, reason captured; re-engagement campaign optional.

### Journey C — Complaint / Service Ticket

**Actors:** Patient / Ward Staff → Agent → Manager · **Trigger:** Complaint raised via phone / email / walk-in · **Outcome:** Resolved; lessons logged.

1. Agent creates ticket on `/CRM/PatientFeedback` with category / priority / SLA / channel.
2. SLA timer runs; escalation matrix fires if breaching.
3. Agent liaises with relevant department ([HK](HK.md) cleanliness / [ACARE](ACARE.md) billing / [PCARE](PCARE.md) clinical).
4. Resolution captured; patient notified; satisfaction survey.
5. Serious complaints flow to formal complaint register for regulator.

### Journey D — Marketing Campaign (health-check promo)

**Actors:** Marketing Manager · **Trigger:** Quarter campaign plan · **Outcome:** Bookings attributed to campaign.

1. Manager on `/CRM/Campaigns` builds campaign — segment (past HCK patients + due-for-renewal) → channels (email + SMS + WhatsApp).
2. A/B creative; send schedule; promo code issued.
3. Campaign runs; opens / clicks / redemptions tracked on Campaign Analytics.
4. Revenue attributed; ROI computed.

### Journey E — NPS Pulse Post-Discharge

**Actors:** System + Patient · **Trigger:** 24h post [PAMS](PAMS.md) discharge · **Outcome:** NPS captured; low scores routed.

1. Auto-survey rule fires SMS/email with NPS link.
2. Response captured on `/CRM/PatientSatisfaction`.
3. Detractors (0-6) auto-open follow-up ticket; Promoters (9-10) asked for Google review.
4. NPS trend visible per department / doctor / ward.

### Journey F — Referring Doctor Network Growth

**Actors:** CRM Manager · **Trigger:** External doctor referrals declining · **Outcome:** Outreach + tracking.

1. `/CRM/Leads` Referring Doctor Network identifies inactive referrers.
2. Outreach campaign with personalised touch.
3. Referral tracking per doctor; revenue attributed.

### Journey G — Loyalty Member Redemption

**Actors:** Member → Agent · **Trigger:** Member wants to redeem rewards points · **Outcome:** Reward applied.

1. Member enrolled in HMS Care / Family / Premier with tier + points balance.
2. Reward redemption (free consult / test / discount) requested via call/portal.
3. Agent validates points; applies reward to [ACARE](ACARE.md) invoice.
4. Redemption logged; points deducted.

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient master and appointments.
- [PCARE](PCARE.md) — clinical context in Contact 360°.
- [PKGC](PKGC.md) — counselling-package conversion.
- [HCK](HCK.md) — corporate accounts and health-check marketing.
- [VC](VC.md) — agent-assisted telemedicine booking.
- [EVENT](EVENT.md) — event marketing overlap.
- [HK](HK.md) — facility complaints routing.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/CRM_Menu_Structure.md](../../HMS.Web/docs/all/CRM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CRM_Task_List.md](../../HMS.Web/docs/all/CRM_Task_List.md)
- Prototype: [HMS.Web/docs/all/CRM_Prototype.html](../../HMS.Web/docs/all/CRM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#crm--customer-relationship-management)
