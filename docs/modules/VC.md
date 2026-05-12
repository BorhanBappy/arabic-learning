# VC — Video Consultation / Telemedicine

**Module code:** `VC`
**Area folder:** [HMS.Web/Areas/VC/](../../HMS.Web/Areas/VC/)
**Sidebar group:** *Video Consultation* · icon `fa fa-video-camera` · order `19`
**Status:** 🟡 ~15% — stub controllers; live console prototype live

---

## 1. Overview

VC is the **telemedicine surface** — pre-call waiting room + WebRTC video + in-call chart sidebar + e-prescription + follow-up pipeline + recordings + NPS. It supports existing HMS patients (via [ACARE](ACARE.md)) and an out-house self-registration flow that converts new visitors into full HMS patients.

Primary users: **Doctor**. Agents ([CRM](CRM.md) call-centre) can book on a patient's behalf; patients self-book via portal/app.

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/VC/VcDashboard` | Dashboard | KPIs — today's consults, in-progress, waiting, doctors online, MTD revenue, NPS. Live consultation floor. |
| `/VC/VcSchedule` | Schedule | Day/week/month calendar across doctors and specialties; doctor personal schedule; slot management; holiday / leave blocks; bulk update. |
| `/VC/VcSession` | Live Session | In-call view — video + patient chart sidebar + vitals + prescription pad + file share + quick notes. Also waiting room + pre-call tests. |
| `/VC/VcReports` | Reports | Volume, Revenue, No-show, Doctor Utilization, Avg Duration, Conversion to In-Person, Custom Builder. |

> The prototype covers 16 menu groups (Dashboard, Live Console, Schedule, Bookings, Waiting Room, Doctor Roster, Consult Detail, History, Chat, Prescriptions, Out-House, Payments, Recordings, Feedback, Reports, Settings). In the current build they are tabs / sub-views of the 4 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `vc` | Module root |
| `vc.schedule` | Schedule |
| `vc.session` | Live Session |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Doctor | ✅ | ✅ | ✅ | ⛔ | **Primary** — own consults + chat + Rx |
| Counsellor | ✅ | ✅ | 🟡 | ⛔ | Agent booking via [CRM](CRM.md) |

Slug pattern: `vc`.

---

## 5. Key Features

- **WebRTC video** (Twilio / Agora / Vonage / in-house) with in-call chart sidebar.
- **Pre-call connection test** — camera / mic / bandwidth check before join.
- **Pre-consult document upload** — patient shares recent reports before call.
- **e-Prescription pad** with digital signature; push to [PHAR](PHAR.md) for delivery.
- **Quick Reply Templates** and Prescription Templates per doctor.
- **Agent Quick Book** — [CRM](CRM.md) agent books on patient's behalf.
- **Out-House Self-Registration** — new patient OTP/ID verification; auto-MRN on conversion.
- **Free Follow-Up Window** (e.g., 7 days) configurable per doctor.
- **Recording** with explicit patient consent and privacy audit trail.
- **Doctor Settlement** per consult with revenue share; reconciled to [FIN](FIN.md).
- **NPS** per doctor / specialty with sentiment trends.

---

## 6. User Journeys (Full Workflow)

### Journey A — Patient Books + Joins Video Consult

**Actors:** Patient → Doctor · **Trigger:** Patient books a slot on portal/app · **Outcome:** Consult completed; Rx sent; follow-up free window armed.

1. Patient selects doctor + slot on `/VC/VcSchedule` → payment captured via PGW.
2. Booking confirmed SMS/email with join link.
3. 15 min before: pre-call connection test on `/VC/VcSession`; patient uploads recent reports.
4. At slot time, doctor clicks **Start** on `/VC/VcSession` live console → call joins.
5. During call, doctor opens patient chart sidebar; writes clinical note; uses Prescription Pad.
6. Rx digitally signed; push to [PHAR](PHAR.md) for delivery or patient prints locally.
7. Follow-up booking offered (free window if eligible); NPS survey fires post-call.

### Journey B — Out-House New Patient (self-register)

**Actors:** Non-HMS Patient · **Trigger:** First-time user on portal · **Outcome:** Temp ID booking; auto-MRN post-consult.

1. Patient on `/VC/VcSession` Public Self-Registration → mobile OTP + NID upload.
2. Temp patient ID + booking created; payment captured.
3. Post-consult, auto-MRN allocation creates permanent [ACARE](ACARE.md) MRN; all records migrate.
4. Patient visible in [ACARE](ACARE.md) for future in-person visits.

### Journey C — Agent Quick Book

**Actors:** [CRM](CRM.md) Agent → Doctor · **Trigger:** Patient calls call centre; wants telemedicine · **Outcome:** Slot booked; patient messaged.

1. Agent on `/VC/VcSession` Agent Quick Book → searches patient (existing) or creates temp entry.
2. Picks doctor + slot; payment via agent-assisted link.
3. Patient messaged join link; standard consult flow continues.

### Journey D — Missed / No-Show Handling

**Actors:** Doctor / Agent · **Trigger:** Patient doesn't join within grace window · **Outcome:** Reschedule or refund per policy.

1. Slot elapses without join → row on Missed Consults.
2. Policy engine computes refund eligibility (time + cause-based).
3. Agent contacts patient; reschedules or processes refund.

### Journey E — Recording with Consent (for sensitive cases)

**Actors:** Doctor · **Trigger:** High-stakes consult (e.g., oncology second opinion) · **Outcome:** Recording archived with consent.

1. Doctor requests recording; patient e-consent captured on `/VC/VcSession`.
2. Recording starts; stops at call end.
3. Storage per retention policy; access audit logged on every view.

### Journey F — Doctor Settlement (monthly)

**Actors:** [FIN](FIN.md) + VC Manager · **Trigger:** Month-end · **Outcome:** Doctors paid their share.

1. `/VC/VcReports` Revenue Report consolidates per-doctor consults + revenue share.
2. Refunds netted; taxes applied; `/VC/VcSession` Doctor Settlement view shows payable.
3. Payout batch posted to [FIN](FIN.md) → [ACC](ACC.md) disbursement.

### Journey G — Quality & Complaint Handling

**Actors:** VC Supervisor · **Trigger:** Low rating / complaint · **Outcome:** Resolution + training.

1. NPS / feedback identifies low-rated consults on `/VC/VcReports`.
2. Supervisor reviews recording (if consented) or transcript; discusses with doctor.
3. If policy breach, formal action via [HRM](HRM.md); refund if patient-facing issue.

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient registry; auto-MRN allocation for out-house.
- [PCARE](PCARE.md) — clinical chart in call sidebar; orders; Rx.
- [PHAR](PHAR.md) — Rx delivery.
- [CRM](CRM.md) — agent quick-book + chat + feedback.
- [FIN](FIN.md) / [ACC](ACC.md) — revenue + settlements + refunds.
- [HRM](HRM.md) — doctor onboarding.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/VC_Menu_Structure.md](../../HMS.Web/docs/all/VC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/VC_Task_List.md](../../HMS.Web/docs/all/VC_Task_List.md)
- Prototype: [HMS.Web/docs/all/VC_Prototype.html](../../HMS.Web/docs/all/VC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#vc--video-consultation--telemedicine)
