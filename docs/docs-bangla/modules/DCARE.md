# DCARE — Day Care Management

**Module code:** `DCARE`
**Area folder:** [HMS.Web/Areas/DCARE/](../../HMS.Web/Areas/DCARE/)
**Sidebar group:** *Day Care* · icon `fa fa-clock-o` · order `8`
**Status:** 🟡 ~15% — stub controller; service-line prototypes live

---

## 1. সংক্ষিপ্ত বিবরণ

DCARE **same-day discharge** procedures পরিচালনা করে — Hemodialysis, Chemotherapy, Endoscopy, Infusion/Transfusion, এবং Minor Procedures — যেখানে patient আসে, একটি chair/bay-তে সংজ্ঞায়িত treatment গ্রহণ করে, recover করে, এবং একই দিনে চলে যায়। এটি [PAMS](PAMS.md) inpatient admissions থেকে আলাদা: bed নেই, chair আছে; দিনে LOS নেই, ঘণ্টায় session duration আছে।

প্রধান ব্যবহারকারী: **Nurse**, **Doctor**, **Receptionist** (check-in)। কঠোর discharge gating (Aldrete ≥9, stable vitals × 2, PO tolerance, escort) day-care patients-কে unplanned overnight admissions হয়ে যাওয়া থেকে বিরত রাখে।

---

## 2. Menu ও Submenu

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

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/DCARE/DcareDashboard` | Dashboard + Floor Board | ৭টি service line জুড়ে ৬টি KPI; Dialysis / Chemo / Endoscopy / Infusion / Minor Procedures zones জুড়ে real-time chair/bay census। |
| `/DCARE/DcareRegistration` | Day Care Registration | Session book করা — service line, procedure, referring doctor, duration, chair নির্বাচন; 15-min tentative reservation। |
| `/DCARE/DcareOrders` | Day Care Orders | প্রতি session-এ orders এবং treatment records — pre-treatment workup, active treatment log, recovery gate। |
| `/DCARE/DcareBilling` | Day Care Billing | Session billing — package বনাম item rate, insurance coverage, co-pay; discharge-এর আগে settlement। |
| `/DCARE/DcareReports` | Reports | ১২টি report — Daily Census, Service Line Mix, Chair Utilization, Dialysis Kt/V, Chemo Adherence, Transfusion Reactions, Same-Day Discharge Rate। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `dcare` | Module root |
| `dcare.registration` | Day Care Registration |
| `dcare.billing` | Day Care Billing |

কোনো ডেডিকেটেড C# constant নেই — `dcare` slug pattern দ্বারা gated।

---

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Nurse | ✅ | ✅ | ✅ | ⛔ | **Primary** — full session workflow |
| Receptionist | ✅ | ✅ | 🟡 | ⛔ | Check-in desk only |
| Doctor | ✅ | ⛔ | 🟡 | ⛔ | Order entry + discharge sign-off |

Slug pattern: `dcare`, `pcare`, `patient`।

---

## 5. মূল বৈশিষ্ট্যসমূহ

- **৫টি service line** — Dialysis, Chemo, Endoscopy, Infusion/Transfusion, Minor Procedures।
- chair-by-chair status সহ **Floor Board** TV display।
- **Recurring patients** tracking (Dialysis MWF/TTS, Chemo cycles, Monthly transfusion, IVIG)।
- pre-treatment area-তে routing gating করা **Pre-Treatment Checklist** (৯টি item)।
- **Service-line-aware workflows** — dialysis-এ Kt/V tiles, chemo-তে 2-nurse verification, endoscopy-তে 7-step stepper, infusion-এ 30-min post-observation।
- **Same-day discharge gates** — Aldrete ≥9, stable vitals ×2, PO sips, escort, transport।
- slot-release এবং waitlist auto-fill সহ **Cancellation tracking**; target ≤6%।

---

## 6. User Journeys (সম্পূর্ণ Workflow)

### Journey A — Hemodialysis Session (MWF recurring patient)

**Actors:** Receptionist → Nurse → Doctor · **Trigger:** Scheduled recurring dialysis day · **Outcome:** Treatment delivered, patient বাড়িতে discharged।

1. Patient আসে; receptionist `/DCARE/DcareRegistration`-এ recurring booking খুঁজে পায় → check in করে → wristband।
2. Pre-treatment workup: weight, BP, access inspection `/DCARE/DcareOrders`-এ captured।
3. Patient chair-এ routed; dialysis শুরু হয়; nurse প্রতি ঘণ্টায় vitals + UF rate + interventions log করে।
4. Session শেষে, post-weight + post-BP captured; Kt/V computed।
5. `/DCARE/DcareOrders`-এ Aldrete + discharge criteria clear → `/DCARE/DcareBilling` session charge করে → patient released।

### Journey B — Chemotherapy Cycle

**Actors:** Oncology Nurse × 2 + Doctor · **Trigger:** chemo protocol-এর পরবর্তী cycle · **Outcome:** Drugs infused, monitored, discharged।

1. Patient `/DCARE/DcareRegistration`-এ check in করে; oncology nurse session খোলে।
2. ৮-item pre-chemo safety checklist (labs current, allergies, BSA, CrCl dose recalc, consent, anti-emetics, IV access, spill kit) — সব clear হতে হবে।
3. প্রতিটি bag connect হওয়ার আগে drug + dose + patient ID-র 2-nurse independent verification।
4. protocol অনুযায়ী sequential infusion; প্রতি 15 min-এ vitals; extravasation watch।
5. Post-chemo observation window; home-care instructions + next cycle booking সহ discharge।

### Journey C — Endoscopy (7-step stepper)

**Actors:** Endoscopist + Nurse + Anaesthetist · **Trigger:** Scheduled GI endoscopy · **Outcome:** Procedure done, biopsies logged, patient Aldrete-cleared discharged।

1. `/DCARE/DcareRegistration`-এ check-in; NPO status + consent verified।
2. Pre-procedure: IV access, sedation plan, 2-staff time-out।
3. `/DCARE/DcareOrders` endoscopy stepper Indication → Scope ID → Duration → Findings → Biopsies → Recovery-এর মধ্য দিয়ে চলে।
4. Recovery bay: ≥9 না হওয়া পর্যন্ত প্রতি 15 min-এ Aldrete score।
5. Discharge: instructions, biopsy follow-up appointment, `/DCARE/DcareBilling` settlement।

### Journey D — Infusion / Blood Transfusion

**Actors:** Nurse + Doctor on call · **Trigger:** IVIG / Iron / antibiotics / PRBC order · **Outcome:** Infusion delivered, কোনো reaction নেই, patient discharged।

1. Check-in; pre-infusion vitals; transfusion হলে [TRANS](TRANS.md) থেকে blood-এর জন্য crossmatch verified।
2. Anaphylaxis precautions সেট — bedside-এ epi-pen, infusion pump rate সেট।
3. protocol অনুযায়ী প্রতি 15-30 min-এ vitals; 30-min post-infusion observation।
4. কোনো reaction নেই → discharge; যেকোনো reaction → infusion বন্ধ করুন, doctor notify করুন, [EMERG](EMERG.md) standby।

### Journey E — Minor Procedure Day Care

**Actors:** Doctor + Nurse · **Trigger:** Local-anaesthesia procedure (biopsy, laceration repair, injection, cardiac day care) · **Outcome:** Procedure একই দিনে completed।

1. Registration + consent + pre-procedure check।
2. Procedure day-care bay-তে local বা light sedation-এর অধীনে performed।
3. Short recovery → wound care + follow-up সহ discharge।
4. overnight stay প্রয়োজন এমন complication হলে, transfer workflow-এর মাধ্যমে [PAMS](PAMS.md) admission-এ রূপান্তরিত হয়।

### Journey F — Cancellation / No-Show

**Actors:** Coordinator · **Trigger:** Patient cancel করে বা no-show · **Outcome:** Chair freed, waitlist promoted।

1. Coordinator `/DCARE/DcareDashboard`-এ → session নির্বাচন করে → **Cancel** → reason code।
2. Slot released; recurring patients-এর জন্য multi-touch outreach auto-fire হয় (Day 2 SMS, Day 5 call ইত্যাদি)।
3. Cancellation rate `/DCARE/DcareReports`-এ ≤6% target-এর বিপরীতে tracked।

### Journey G — Adverse Event During Treatment

**Actors:** Nurse → Doctor on call · **Trigger:** Transfusion reaction / chemo extravasation / hypotension · **Outcome:** Escalation; [EMERG](EMERG.md) / [PAMS](PAMS.md)-এ সম্ভাব্য transfer।

1. Nurse অবিলম্বে infusion বন্ধ করে; `/DCARE/DcareOrders`-এ vitals + symptoms captures করে।
2. Doctor on call আসে; route নির্ধারণ করে — day care-এ manage, ED-তে transfer, বা admit।
3. Admit হলে, day care session Adverse Event flag সহ close হয়; [PAMS](PAMS.md) emergency admission flow engage হয়।
4. Root cause review scheduled; reactions count `/DCARE/DcareReports`-এ feed করে।

---

## 7. সম্পর্কিত Modules

- [ACARE](ACARE.md) — patient এখানে প্রথমে registered।
- [PCARE](PCARE.md) — clinical orders এবং notes।
- [TRANS](TRANS.md) — transfusion sessions-এর জন্য blood products।
- [PHAR](PHAR.md) — chemo এবং infusion drugs Pharmacy থেকে dispensed।
- [LIS](LIS.md) — pre-treatment labs।
- [EMERG](EMERG.md) / [PAMS](PAMS.md) — adverse events-এর জন্য escalation path।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/DCARE_Menu_Structure.md](../../HMS.Web/docs/all/DCARE_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/DCARE_Task_List.md](../../HMS.Web/docs/all/DCARE_Task_List.md)
- Prototype: [HMS.Web/docs/all/DCARE_Prototype.html](../../HMS.Web/docs/all/DCARE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#dcare--day-care-management)
