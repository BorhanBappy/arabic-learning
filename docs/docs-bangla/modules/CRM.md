# CRM — Customer Relationship Management

**Module code:** `CRM`
**Area folder:** [HMS.Web/Areas/CRM/](../../HMS.Web/Areas/CRM/)
**Sidebar group:** *CRM* · icon `fa fa-handshake-o` · order `20`
**Status:** 🟡 ~15% — stub controller; 12-pillar prototype live

---

## 1. সংক্ষিপ্ত বিবরণ

CRM হলো **হাসপাতালের customer-facing operations layer** — contact 360°, lead pipeline, opportunity management, call centre (softphone + screen-pop), SLA সহ service tickets, marketing campaigns (email / SMS / WhatsApp), sentiment NLP সহ feedback ও NPS, loyalty ও membership programs, এবং একটি knowledge base। এটি [ACARE](ACARE.md) patient data, [PCARE](PCARE.md) clinical data, এবং [HCK](HCK.md) corporate accounts জুড়ে বিস্তৃত।

প্রধান ব্যবহারকারী: **Counsellor** (call-centre agent), Marketing, Complaints Desk। SuperAdmin এবং Admin campaigns ও routing কনফিগার করে।

---

## 2. Menu ও Submenu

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

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/CRM/CrmDashboard` | Dashboard | KPIs — আজকের calls, open tickets, conversion rate, NPS, campaign performance। Live call floor + worklist। |
| `/CRM/Leads` | Leads | Lead inbox + all leads + qualification queue + my leads + lead→patient conversion wizard + lost lead analysis। |
| `/CRM/Campaigns` | Campaigns | Campaign library + builder + email / SMS / WhatsApp + audience segmentation + analytics। |
| `/CRM/PatientFeedback` | Patient Feedback | sentiment tags (positive/neutral/negative) সহ Feedback inbox; theme extraction; complaint register। |
| `/CRM/PatientSatisfaction` | Patient Satisfaction | Live NPS dashboard; promoter/detractor breakdown; trend chart; survey builder; auto-survey rules। |
| `/CRM/CrmReports` | Reports | Agent Performance, Lead Funnel, Complaint Trend, Campaign ROI, NPS, Call Centre KPIs। |

> Prototype ১২টি menu group কভার করে (Dashboard, Contacts, Leads, Opportunities, Call Centre, Tickets, Campaigns, Feedback, Loyalty, Knowledge Base, Reports, Settings)। বর্তমান build-এ এগুলো উপরের ৬টি controller-এর tabs / sub-views।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `crm` | Module root |
| `crm.contacts` | Contacts + Contact 360° |
| `crm.campaigns` | Campaigns |
| `crm.feedback` | Feedback + NPS |

কোনো ডেডিকেটেড C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — call-centre agent / marketing |

Slug pattern: `crm`, `pkgc`।

---

## 5. মূল বৈশিষ্ট্যসমূহ

- **Contact 360°** — profile + interactions + appointments + transactions + tickets + campaigns + sentiment।
- **Softphone + Screen-pop** — caller-এর profile auto-surfaced সহ click-to-dial।
- skill-based routing সহ **Inbound Queue**; **Outbound** predictive/preview dialer।
- **IVR Designer** — multi-language prompts সহ visual drag-drop।
- SLA breach watch এবং escalation rules সহ **Service Tickets**।
- **Campaign Builder** — A/B testing সহ email / SMS / WhatsApp multi-step wizard।
- sentiment NLP এবং theme extraction সহ **Feedback**।
- post-discharge / post-appointment / post-ticket-resolve auto-survey rules সহ **NPS Dashboard**।
- tiers এবং rewards catalog সহ **Loyalty Programs** (HMS Care / Family / Premier)।
- version-controlled articles এবং search analytics সহ **Knowledge Base**।

---

## 6. User Journeys (সম্পূর্ণ Workflow)

### Journey A — Inbound Call → Appointment Book

**Actors:** Patient → Agent · **Trigger:** Patient হাসপাতালের main line-এ call করে · **Outcome:** Appointment booked; ticket closed।

1. Call IVR-এ আসে → available agent-এ route হয়; `/CRM/CrmDashboard`-এ softphone বাজে।
2. Caller-এর mobile matched → `/CRM/Leads` Contact 360° screen-pops।
3. Agent Appointment Booking script ব্যবহার করে → [ACARE](ACARE.md) appointment তৈরি করে।
4. Disposition captured; SMS confirmation; call recorded।
5. Post-call feedback survey `/CRM/PatientSatisfaction`-এ trigger হয়।

### Journey B — Web Lead → Conversion

**Actors:** Prospect → Marketing Agent · **Trigger:** হাসপাতালের site-এ web form submitted · **Outcome:** Lead [ACARE](ACARE.md) patient-এ converted।

1. Lead `/CRM/Leads` inbox-এ আসে; auto-scored।
2. Agent call করে; qualify করে; qualification rubric scoring enter করে।
3. Qualified হলে, Lead→Patient conversion wizard [ACARE](ACARE.md) registration তৈরি করে।
4. Lost হলে, reason captured; re-engagement campaign optional।

### Journey C — Complaint / Service Ticket

**Actors:** Patient / Ward Staff → Agent → Manager · **Trigger:** phone / email / walk-in-এর মাধ্যমে complaint raised · **Outcome:** Resolved; lessons logged।

1. Agent `/CRM/PatientFeedback`-এ category / priority / SLA / channel সহ ticket তৈরি করে।
2. SLA timer চলে; breach হলে escalation matrix fire করে।
3. Agent সংশ্লিষ্ট বিভাগের সাথে liaise করে ([HK](HK.md) cleanliness / [ACARE](ACARE.md) billing / [PCARE](PCARE.md) clinical)।
4. Resolution captured; patient notified; satisfaction survey।
5. গুরুতর complaints regulator-এর জন্য formal complaint register-এ যায়।

### Journey D — Marketing Campaign (health-check promo)

**Actors:** Marketing Manager · **Trigger:** Quarter campaign plan · **Outcome:** Bookings campaign-এ attributed।

1. Manager `/CRM/Campaigns`-এ campaign build করে — segment (past HCK patients + due-for-renewal) → channels (email + SMS + WhatsApp)।
2. A/B creative; send schedule; promo code issued।
3. Campaign চলে; Campaign Analytics-এ opens / clicks / redemptions tracked।
4. Revenue attributed; ROI computed।

### Journey E — NPS Pulse Post-Discharge

**Actors:** System + Patient · **Trigger:** [PAMS](PAMS.md) discharge-এর 24h পর · **Outcome:** NPS captured; low scores routed।

1. Auto-survey rule NPS link সহ SMS/email fire করে।
2. Response `/CRM/PatientSatisfaction`-এ captured।
3. Detractors (0-6) স্বয়ংক্রিয়ভাবে follow-up ticket খোলে; Promoters (9-10) Google review-এর জন্য অনুরোধ পায়।
4. NPS trend প্রতি department / doctor / ward-এ দৃশ্যমান।

### Journey F — Referring Doctor Network Growth

**Actors:** CRM Manager · **Trigger:** External doctor referrals হ্রাস পাচ্ছে · **Outcome:** Outreach + tracking।

1. `/CRM/Leads` Referring Doctor Network inactive referrers শনাক্ত করে।
2. personalised touch সহ Outreach campaign।
3. প্রতি doctor-এ Referral tracking; revenue attributed।

### Journey G — Loyalty Member Redemption

**Actors:** Member → Agent · **Trigger:** Member rewards points redeem করতে চায় · **Outcome:** Reward applied।

1. Member tier + points balance সহ HMS Care / Family / Premier-এ enrolled।
2. Reward redemption (free consult / test / discount) call/portal-এর মাধ্যমে requested।
3. Agent points validate করে; [ACARE](ACARE.md) invoice-এ reward apply করে।
4. Redemption logged; points deducted।

---

## 7. সম্পর্কিত Modules

- [ACARE](ACARE.md) — patient master এবং appointments।
- [PCARE](PCARE.md) — Contact 360°-তে clinical context।
- [PKGC](PKGC.md) — counselling-package conversion।
- [HCK](HCK.md) — corporate accounts এবং health-check marketing।
- [VC](VC.md) — agent-assisted telemedicine booking।
- [EVENT](EVENT.md) — event marketing overlap।
- [HK](HK.md) — facility complaints routing।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/CRM_Menu_Structure.md](../../HMS.Web/docs/all/CRM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CRM_Task_List.md](../../HMS.Web/docs/all/CRM_Task_List.md)
- Prototype: [HMS.Web/docs/all/CRM_Prototype.html](../../HMS.Web/docs/all/CRM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#crm--customer-relationship-management)
