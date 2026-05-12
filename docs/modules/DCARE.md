# DCARE — Day Care Management

**Module code:** `DCARE`
**Area folder:** [HMS.Web/Areas/DCARE/](../../HMS.Web/Areas/DCARE/)
**Sidebar group:** *Day Care* · icon `fa fa-clock-o` · order `8`
**Status:** 🟡 ~15% — stub controllers; service-line prototypes live

---

## 1. Overview

DCARE manages **same-day discharge** procedures — Hemodialysis, Chemotherapy, Endoscopy, Infusion/Transfusion, and Minor Procedures — where the patient arrives, receives a defined treatment in a chair/bay, recovers, and leaves the same day. It is distinct from [PAMS](PAMS.md) inpatient admissions: there is no bed, there is a chair; there is no LOS in days, there is session duration in hours.

Primary users: **Nurse**, **Doctor**, **Receptionist** (check-in). Strict discharge gating (Aldrete ≥9, stable vitals × 2, PO tolerance, escort) keeps day-care patients from becoming unplanned overnight admissions.

---

## 2. Menu & Submenu

```
Day Care (DCARE)
├── Overview
│   ├── Dashboard                       → /DCARE/DcareDashboard
│   └── Floor Board                     → /DCARE/DcareDashboard (Live)
├── Booking & Scheduling
│   └── Day Care Registration           → /DCARE/DcareRegistration
├── Service Delivery
│   └── Day Care Orders                 → /DCARE/DcareOrders
├── Billing
│   └── Day Care Billing                → /DCARE/DcareBilling
└── Insights
    └── Reports                         → /DCARE/DcareReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/DCARE/DcareDashboard` | Dashboard + Floor Board | 6 KPIs across 7 service lines; real-time chair/bay census across Dialysis / Chemo / Endoscopy / Infusion / Minor Procedures zones. |
| `/DCARE/DcareRegistration` | Day Care Registration | Book session — select service line, procedure, referring doctor, duration, chair; 15-min tentative reservation. |
| `/DCARE/DcareOrders` | Day Care Orders | Orders and treatment records per session — pre-treatment workup, active treatment log, recovery gate. |
| `/DCARE/DcareBilling` | Day Care Billing | Session billing — package vs item rate, insurance coverage, co-pay; settlement before discharge. |
| `/DCARE/DcareReports` | Reports | 12 reports — Daily Census, Service Line Mix, Chair Utilization, Dialysis Kt/V, Chemo Adherence, Transfusion Reactions, Same-Day Discharge Rate. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `dcare` | Module root |
| `dcare.registration` | Day Care Registration |
| `dcare.billing` | Day Care Billing |

No dedicated C# constants — gated by `dcare` slug pattern.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Nurse | ✅ | ✅ | ✅ | ⛔ | **Primary** — full session workflow |
| Receptionist | ✅ | ✅ | 🟡 | ⛔ | Check-in desk only |
| Doctor | ✅ | ⛔ | 🟡 | ⛔ | Order entry + discharge sign-off |

Slug pattern: `dcare`, `pcare`, `patient`.

---

## 5. Key Features

- **5 service lines** — Dialysis, Chemo, Endoscopy, Infusion/Transfusion, Minor Procedures.
- **Floor Board** TV display with chair-by-chair status.
- **Recurring patients** tracking (Dialysis MWF/TTS, Chemo cycles, Monthly transfusion, IVIG).
- **Pre-Treatment Checklist** (9 items) gating routing to pre-treatment area.
- **Service-line-aware workflows** — dialysis has Kt/V tiles, chemo has 2-nurse verification, endoscopy has 7-step stepper, infusion has 30-min post-observation.
- **Same-day discharge gates** — Aldrete ≥9, stable vitals ×2, PO sips, escort, transport.
- **Cancellation tracking** with slot-release and waitlist auto-fill; target ≤6%.

---

## 6. User Journeys (Full Workflow)

### Journey A — Hemodialysis Session (MWF recurring patient)

**Actors:** Receptionist → Nurse → Doctor · **Trigger:** Scheduled recurring dialysis day · **Outcome:** Treatment delivered, patient discharged home.

1. Patient arrives; receptionist on `/DCARE/DcareRegistration` finds the recurring booking → checks in → wristband.
2. Pre-treatment workup: weight, BP, access inspection captured on `/DCARE/DcareOrders`.
3. Patient routed to chair; dialysis started; nurse logs hourly vitals + UF rate + interventions.
4. At session end, post-weight + post-BP captured; Kt/V computed.
5. Aldrete + discharge criteria on `/DCARE/DcareOrders` clear → `/DCARE/DcareBilling` charges session → patient released.

### Journey B — Chemotherapy Cycle

**Actors:** Oncology Nurse × 2 + Doctor · **Trigger:** Next cycle of chemo protocol · **Outcome:** Drugs infused, monitored, discharged.

1. Patient checks in on `/DCARE/DcareRegistration`; oncology nurse opens session.
2. 8-item pre-chemo safety checklist (labs current, allergies, BSA, CrCl dose recalc, consent, anti-emetics, IV access, spill kit) — all must clear.
3. 2-nurse independent verification of drug + dose + patient ID before each bag connects.
4. Sequential infusion as per protocol; vitals every 15 min; extravasation watch.
5. Post-chemo observation window; discharge with home-care instructions + next cycle booking.

### Journey C — Endoscopy (7-step stepper)

**Actors:** Endoscopist + Nurse + Anaesthetist · **Trigger:** Scheduled GI endoscopy · **Outcome:** Procedure done, biopsies logged, patient discharged Aldrete-cleared.

1. Check-in on `/DCARE/DcareRegistration`; NPO status + consent verified.
2. Pre-procedure: IV access, sedation plan, 2-staff time-out.
3. `/DCARE/DcareOrders` endoscopy stepper runs through Indication → Scope ID → Duration → Findings → Biopsies → Recovery.
4. Recovery bay: Aldrete score every 15 min until ≥9.
5. Discharge: instructions, biopsy follow-up appointment, `/DCARE/DcareBilling` settlement.

### Journey D — Infusion / Blood Transfusion

**Actors:** Nurse + Doctor on call · **Trigger:** IVIG / Iron / antibiotics / PRBC order · **Outcome:** Infusion delivered, no reaction, patient discharged.

1. Check-in; pre-infusion vitals; crossmatch verified for blood from [TRANS](TRANS.md) if transfusion.
2. Anaphylaxis precautions set — epi-pen at bedside, infusion pump rate set.
3. Vitals every 15-30 min per protocol; 30-min post-infusion observation.
4. No reaction → discharge; any reaction → stop infusion, notify doctor, [EMERG](EMERG.md) standby.

### Journey E — Minor Procedure Day Care

**Actors:** Doctor + Nurse · **Trigger:** Local-anaesthesia procedure (biopsy, laceration repair, injection, cardiac day care) · **Outcome:** Procedure completed same day.

1. Registration + consent + pre-procedure check.
2. Procedure performed in day-care bay under local or light sedation.
3. Short recovery → discharge with wound care + follow-up.
4. If complication requiring overnight stay, converts to [PAMS](PAMS.md) admission via transfer workflow.

### Journey F — Cancellation / No-Show

**Actors:** Coordinator · **Trigger:** Patient cancels or no-show · **Outcome:** Chair freed, waitlist promoted.

1. Coordinator on `/DCARE/DcareDashboard` → selects session → **Cancel** → reason code.
2. Slot released; multi-touch outreach auto-fires for recurring patients (Day 2 SMS, Day 5 call etc.).
3. Cancellation rate tracked against ≤6% target on `/DCARE/DcareReports`.

### Journey G — Adverse Event During Treatment

**Actors:** Nurse → Doctor on call · **Trigger:** Transfusion reaction / chemo extravasation / hypotension · **Outcome:** Escalation; possible transfer to [EMERG](EMERG.md) / [PAMS](PAMS.md).

1. Nurse stops infusion immediately; captures vitals + symptoms on `/DCARE/DcareOrders`.
2. Doctor on call arrives; decides route — manage in day care, transfer to ED, or admit.
3. If admit, day care session closes with Adverse Event flag; [PAMS](PAMS.md) emergency admission flow engages.
4. Root cause review scheduled; reactions count feeds `/DCARE/DcareReports`.

---

## 7. Related Modules

- [ACARE](ACARE.md) — patient registered here first.
- [PCARE](PCARE.md) — clinical orders and notes.
- [TRANS](TRANS.md) — blood products for transfusion sessions.
- [PHAR](PHAR.md) — chemo and infusion drugs dispensed from Pharmacy.
- [LIS](LIS.md) — pre-treatment labs.
- [EMERG](EMERG.md) / [PAMS](PAMS.md) — escalation path for adverse events.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/DCARE_Menu_Structure.md](../../HMS.Web/docs/all/DCARE_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/DCARE_Task_List.md](../../HMS.Web/docs/all/DCARE_Task_List.md)
- Prototype: [HMS.Web/docs/all/DCARE_Prototype.html](../../HMS.Web/docs/all/DCARE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#dcare--day-care-management)
