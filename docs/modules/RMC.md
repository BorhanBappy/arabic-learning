# RMC — Referral Management & Consultation

**Module code:** `RMC`
**Area folder:** [HMS.Web/Areas/RMC/](../../HMS.Web/Areas/RMC/)
**Sidebar group:** *Referral Management* · icon `fa fa-exchange` · order `31`
**Status:** 🟡 ~15% — stub controllers; referral-lifecycle prototype live

---

## 1. Overview

RMC manages **referrals** in three directions — **Internal Cross-Consult** (one HMS doctor asks another specialist), **Outbound** (HMS refers patient to external hospital — Apollo, Square, Evercare, Labaid), and **Inbound** (external clinic refers patient to HMS). Each referral carries structured reason, ICD-10 diagnosis, attachments, consent, priority (STAT 2h / Urgent 24h / Routine 5d), financial estimate, and approval workflow.

Primary users: **Counsellor** (call-centre inbound), referring doctors (all). Heavy integration with [PCARE](PCARE.md) as the anchor encounter and [ACARE](ACARE.md) for invoicing.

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/RMC/RmcDashboard` | Dashboard | KPIs — open referrals, SLA breach risk, conversion %, revenue. Kanban pipeline + ageing. |
| `/RMC/ReferralIn` | Referral In | Inbound referrals from external clinics; intake form, pre-registration, slot suggestion, closing letter back to referrer. |
| `/RMC/ReferralOut` | Referral Out | Outbound referrals — partner hospital master, refer-out form, auto-packaged clinical summary, DICOM / LIS share links, external closing report upload. |
| `/RMC/RmcReports` | Reports | Referral volume by direction / department, SLA compliance, conversion, referrer-wise revenue, external-referral fee tracking. |

> The prototype (90-feature doc) covers 8 groups — Referral Recording, Tracking Status, Authorization, Financial, Cross-Consultation, Outbound, Inbound, Master Data. In the current build they are tabs / sub-views of the 4 controllers above; internal Cross-Consult lives in [PCARE](PCARE.md) with a linked row here.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `rmc` | Module root |
| `rmc.referral-in` | Inbound |
| `rmc.referral-out` | Outbound |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — inbound + coordination |
| Doctor | ✅ | ✅ | ✅ | ⛔ | Referrer + receiving consultant |

Slug pattern: `rmc`, `crm`, `pkgc`.

---

## 5. Key Features

- **3-direction Referral** — Internal Cross-Consult / Outbound / Inbound.
- **8 Status Lifecycle** — Drafted / Submitted / Pending-Approval / Approved / Rejected / Scheduled / Completed / Closed / Cancelled.
- **SLA Tracking** — STAT 2h / Urgent 24h / Routine 5d with breach alerts.
- **Auto-pull Clinical Summary** from [PCARE](PCARE.md) encounter.
- **DICOM Share Link** for external doctor to view imaging securely.
- **HOD Approval Workflow** for expensive / specialist-only receiving departments.
- **Insurance Pre-auth** document upload for cashless / TPA patients.
- **External Hospital + Doctor Master** with MOU status.
- **Referral Revenue Split** with external referrer (finder's fee / revenue share).
- **Closing Letter** back to referrer after consultation.

---

## 6. User Journeys (Full Workflow)

### Journey A — Internal Cross-Consult (Cardiology → Nephrology)

**Actors:** Cardiologist → Nephrologist · **Trigger:** Kidney involvement in cardiac patient · **Outcome:** Specialist opinion; same or new encounter.

1. Cardiologist on [PCARE](PCARE.md) chart → **Cross-Consult** → referral created on `/RMC/ReferralOut` as Internal.
2. Reason + ICD-10 + provisional diagnosis + priority chosen; auto-packaged summary attached.
3. Nephrologist inbox notified; schedules bedside / OPD visit.
4. Specialist opinion written in own [PCARE](PCARE.md) note; visible in original doctor's timeline.
5. Referral closed; billing if separate encounter.

### Journey B — Outbound to Partner Hospital

**Actors:** HMS Doctor + Patient + External Hospital · **Trigger:** Procedure not offered at HMS · **Outcome:** Patient referred with packet.

1. Doctor on [PCARE](PCARE.md) → **Refer Out** → `/RMC/ReferralOut` picks partner hospital + external doctor + date.
2. Patient consent for PHI sharing captured; clinical summary auto-packaged as PDF; DICOM + LIS share links generated.
3. Hospital / doctor notified via email; appointment confirmed.
4. External doctor uploads closing report back via share link.
5. Closing report archived in HMS chart; referrer reviews.

### Journey C — Inbound from External Clinic

**Actors:** External Clinic → HMS Counsellor → HMS Doctor · **Trigger:** External clinic refers patient · **Outcome:** Appointment + patient visit + closing letter.

1. Counsellor on `/RMC/ReferralIn` intake form captures referrer + patient + reason + priority.
2. Partial registration created in [ACARE](ACARE.md) Pre-Registration; slot suggested.
3. Confirmation SMS to patient + referrer; appointment booked on [ACARE](ACARE.md).
4. Patient visits; consultation completed in [PCARE](PCARE.md).
5. Closing letter auto-compiled + emailed to original referrer; thank-you template.

### Journey D — HOD Approval (expensive MRI)

**Actors:** Referring Doctor + HOD Radiology · **Trigger:** Rule-based approval required · **Outcome:** Approved or rejected.

1. Referral for MRI submitted → rule engine routes to HOD queue on `/RMC/ReferralOut`.
2. HOD reviews clinical rationale; approves with noted pre-conditions OR rejects with reason.
3. If approved, scheduling proceeds; if rejected, referring doctor notified + alternatives suggested.

### Journey E — Insurance Pre-Auth Cashless

**Actors:** Counsellor · **Trigger:** Insured patient referred · **Outcome:** Pre-auth secured; cashless processed.

1. `/RMC/ReferralIn` picks payer class = Insurance; Pre-Auth status Required.
2. Estimate + clinical docs bundled; submitted to insurer; SLA timer.
3. Approval letter uploaded; cashless invoice flows through [ACARE](ACARE.md) → [ACC](ACC.md).

### Journey F — SLA Breach Escalation

**Actors:** Referral Coordinator · **Trigger:** STAT referral untouched >2h · **Outcome:** Escalation to HOD/CMO.

1. `/RMC/RmcDashboard` flags breach; alert to coordinator.
2. Coordinator calls receiving consultant; if no response, escalates to HOD / CMO.
3. Action taken; SLA breach logged on `/RMC/RmcReports` for review.

### Journey G — External Referrer Revenue Share

**Actors:** CFO + Referrer · **Trigger:** Monthly reconciliation · **Outcome:** Payout disbursed.

1. `/RMC/RmcReports` External Referrer Revenue report compiles patients sourced per referrer.
2. Revenue-share % per MOU applied; TDS handled.
3. Payout posted to [ACC](ACC.md) → [FIN](FIN.md); referrer scorecard updated.

---

## 7. Related Modules

- [PCARE](PCARE.md) — clinical summary + cross-consult anchor.
- [ACARE](ACARE.md) — appointment + pre-registration for inbound.
- [RIS](RIS.md) / [LIS](LIS.md) — share links for imaging + results.
- [CRM](CRM.md) — referring doctor network.
- [PKGC](PKGC.md) — package referral conversion.
- [ACC](ACC.md) / [FIN](FIN.md) — revenue share + AR.
- [VC](VC.md) — tele-referral channel.

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/RMC_Feature_List.md](../../HMS.Web/docs/all/RMC_Feature_List.md)
- Task list: [HMS.Web/docs/all/RMC_Task_List.md](../../HMS.Web/docs/all/RMC_Task_List.md)
- Prototype: [HMS.Web/docs/all/RMC_Prototype.html](../../HMS.Web/docs/all/RMC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#rmc--referral-management--consultation)
