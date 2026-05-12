# PKGC — Treatment Package Counselling

**Module code:** `PKGC`
**Area folder:** [HMS.Web/Areas/PKGC/](../../HMS.Web/Areas/PKGC/)
**Sidebar group:** *Package Counselling* · icon `fa fa-briefcase` · order `18`
**Status:** 🟡 ~15% — stub controllers; 6-stage funnel prototype live

---

## 1. Overview

PKGC is the **financial counselling and surgical conversion desk** — where a referring doctor's recommended procedure becomes a priced, consented, insurance-cleared, EMI-planned admission. It catalogs 80+ surgical/therapeutic packages (Cardiac, Oncology, Ortho, OB-GYN, IVF, Dialysis, General Surgery), supports custom patient-specific builders, tracks counsellor productivity, and measures conversion vs lost-case funnels.

Primary users: **Counsellor**. Pushes accepted cases to [PAMS](PAMS.md) admissions pipeline and drives upstream revenue through the 6-stage funnel (Referral → Counselled → Estimate → Insurance/EMI → Consent → Admitted).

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

| Route | Page | What it's for |
|-------|------|---------------|
| `/PKGC/PkgcDashboard` | Dashboard | 6 KPIs — new referrals, sessions, awaiting decision, converted, lost, revenue booked. Today's sessions + conversion chart. |
| `/PKGC/PackageList` | Package Catalog | 8-category catalog (Cardiac / Ortho / OB-GYN / Oncology / Dialysis / IVF / General Surgery / Specialty); 84+ packages. Package detail + builder for custom patient plans. |
| `/PKGC/PackageCounselling` | Counselling Workflow | Referrals inbox + session schedule + active counselling + follow-up tracker + estimate generator + insurance / EMI / consent + conversion funnel + lost cases. |
| `/PKGC/PkgcReports` | Reports | 9 reports — Pipeline, Conversion Funnel, Lost Cases, Counsellor Scorecard, Package Performance, Insurance TAT, Referral Pattern, Revenue Forecast, Charity Audit. |

> The prototype covers 6 menu groups (Treatment Packages, Counselling, Estimates & Approvals, Conversion, Insights). In the current build they are tabs / sub-views of the 4 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `pkgc` | Module root |
| `pkgc.package` | Package Catalog |
| `pkgc.counselling` | Counselling workflow |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Counsellor | ✅ | ✅ | ✅ | ⛔ | **Primary** — full counselling workflow |
| Doctor | ✅ | ✅ | ⛔ | ⛔ | Referrer — creates referrals to PKGC |

Slug pattern: `pkgc`, `crm`.

---

## 5. Key Features

- **84+ packages** across 8 categories with Standard vs Premium tier pricing.
- **Package Detail** — full component list (Pre-Op, Surgery, OT Consumables, ICU, Ward, Blood, Investigations, Meds, Post-Op) with NOT Included list.
- **Custom Package Builder** — live-recalculates with patient discounts (diabetic, repeat, corporate, charity).
- **Session Schedule** — counsellor-day calendar with auto-balanced load.
- **Multi-touch Follow-Up** — Day 2 SMS, Day 5 call, Day 10 email, Day 14 final call before Lost.
- **Estimate** — itemized PDF; >₹5L requires Director approval; emailed/WhatsApped.
- **Insurance pre-auth** tracker with per-insurer SLA.
- **3 Financing options** — Bank EMI (6 partner banks, 0%), In-House (8% p.a., 30% down), Charity/Hardship (up to 50% subsidy).
- **8-document Consent checklist** with digital e-signature + audit trail.
- **6-stage Conversion Funnel** with drop-off analysis.
- **Lost Cases** with reason codes (Cost 56%, 2nd Opinion 20%, Conservative 16%).

---

## 6. User Journeys (Full Workflow)

### Journey A — OPD Referral → Conversion

**Actors:** Doctor → Counsellor → Patient's Family · **Trigger:** Doctor recommends surgery post-OPD · **Outcome:** Signed consent + PAMS admission.

1. Doctor on [PCARE](PCARE.md) consultation sends referral → row on `/PKGC/PackageCounselling` referrals inbox.
2. System auto-assigns counsellor by load + specialty; session scheduled same day or next.
3. Counsellor opens `/PKGC/PackageList` → selects recommended package → shares detail with patient.
4. Patient requests customisation (add premium room, exclude X) → Package Builder rebuilds with live total.
5. `/PKGC/PackageCounselling` Estimate Generator → PDF → emailed / WhatsApped to patient.
6. Insurance pre-auth submitted; EMI quote if requested; 8-document Consent checklist e-signed.
7. Converted → request auto-created in [PAMS](PAMS.md) `/PAMS/PatientAdmissionRequest` (Source = Elective).

### Journey B — Insurance-Driven Case

**Actors:** Counsellor + Insurance Desk · **Trigger:** Patient has insurance · **Outcome:** Pre-auth approved + co-pay captured.

1. Estimate generated → insurance pre-auth submission form compiled with clinical summary.
2. Submitted to insurer; SLA timer starts; status tracked on `/PKGC/PackageCounselling`.
3. Approval received → coverage line updated; co-pay computed.
4. Admission proceeds with only co-pay deposit at [PAMS](PAMS.md) financial clearance.

### Journey C — Charity / Hardship Case

**Actors:** Counsellor + Medical Director · **Trigger:** Patient indigent · **Outcome:** Subsidised package.

1. Counsellor opens Charity application; patient financial docs verified.
2. Up to 50% subsidy offered; Director approval captured.
3. Balance to pay reduced; admission proceeds.
4. Audit row for charity pool drawdown.

### Journey D — Multi-Touch Follow-Up (hesitating family)

**Actors:** Counsellor · **Trigger:** Patient says "need to discuss with family" · **Outcome:** Follow-up cadence; Won or Lost determination.

1. Status = Awaiting Family on `/PKGC/PackageCounselling`.
2. Day 2 SMS auto-fires; Day 5 counsellor call; Day 10 email; Day 14 final call.
3. Family decides Yes → Consent & admission; No → marked Lost with reason code.
4. Lost cases dataset drives training and pricing review.

### Journey E — Director Approval Gate

**Actors:** Counsellor + Director · **Trigger:** Estimate >₹5L · **Outcome:** Discount / waiver approved (or not).

1. `/PKGC/PackageCounselling` Estimate Generator detects >₹5L → routes to Director approval queue.
2. Director reviews; approves with % cap or declines with reason.
3. Estimate released to patient; audit trail preserved.

### Journey F — Lost Case Win-Back

**Actors:** Counsellor · **Trigger:** Campaign to revive lost cases · **Outcome:** Some reconvert.

1. Filter Lost Cases by reason = Cost Concern on `/PKGC/PackageCounselling`.
2. Counsellor contacts with limited-period offer / charity bridge.
3. Reconverted cases logged; win-back rate tracked.

### Journey G — Counsellor Productivity Review

**Actors:** Counselling Head · **Trigger:** Monthly review · **Outcome:** Performance scorecards.

1. `/PKGC/PkgcReports` Counsellor Scorecard shows sessions, conversions, conversion %, pipeline value, revenue booked, avg cycle time.
2. Coaching targeted at outliers; top performers rewarded; pricing reviewed for high drop-off packages.

---

## 7. Related Modules

- [PCARE](PCARE.md) — upstream referral source.
- [PAMS](PAMS.md) — converted cases land in admission pipeline.
- [ACARE](ACARE.md) — advance deposit + invoicing.
- [OTM](OTM.md) — surgical case booking for confirmed packages.
- [ACC](ACC.md) — payment posting, refunds.
- [CRM](CRM.md) — multi-touch outreach + feedback.
- [FIN](FIN.md) — revenue forecasting.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/PKGC_Menu_Structure.md](../../HMS.Web/docs/all/PKGC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/PKGC_Task_List.md](../../HMS.Web/docs/all/PKGC_Task_List.md)
- Prototype: [HMS.Web/docs/all/PKGC_Prototype.html](../../HMS.Web/docs/all/PKGC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#pkgc--treatment-package-counselling)
