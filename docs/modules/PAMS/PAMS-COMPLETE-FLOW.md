# PAMS — ২৫টা Feature-এর Complete Flow (Bangla)

**Module:** PAMS (Patient Admission Management System)
**Updated:** 2026-05-11
**Flow status:** ✅ All 4 entry-point pages verified against code — auto-redirects match this doc.

এই ডকুমেন্টে PAMS sidebar-এর সব ২৫টা page-এর কাজ, কখন use হয়, কোথা থেকে কোথায় যাবে — সব এক জায়গায়।

---

## 🎯 ২৫টা Page এক নজরে — Category ভিত্তিক

### 📚 Master Data (একবার setup, পরে rarely change) — ৬টা

| # | Page | Purpose |
|---|------|---------|
| 1 | Admission Type | Admission category catalog (Elective, Emergency, Day Care, Direct) |
| 2 | Bed Definition | Bed master (Ward, type, sort order) |
| 3 | Referral Hospital | External hospital directory (referrer list) |
| 4 | Risk Predictor | Clinical risk scoring templates (Falls, Pressure ulcer, etc.) |
| 5 | Drug | Drug master (linked to PHAR) |
| 6 | Sterilization | Sterilization protocol items |

### 🚪 Entry Point Pages (admission শুরু) — ৪টা

| # | Page | Purpose |
|---|------|---------|
| 7 | Register Patient | New patient demographic registration |
| 8 | Patient Admission Request | Create admission request (planned/elective) |
| 9 | Planned Admissions | Approved/Pending request list — Accept here |
| 10 | Emergency Admissions | ED-forwarded list — Accept ED handoff here |

### 🚧 Gate-keeping Pages (admit হওয়ার আগে clearance) — ৪টা

| # | Page | Purpose |
|---|------|---------|
| 11 | Pre-Admission Workup ✨ | Pre-op investigations (ECG, X-ray, anesthesia) |
| 12 | Financial Clearance | Deposit + insurance pre-auth |
| 13 | Admission Checklist | 5-stage gate items (consent, ID, allergy, etc.) |
| 14 | Waiting List | Bed-unavailable queue |

### 🏥 Inside Ward (admitted patient care) — ৫টা

| # | Page | Purpose |
|---|------|---------|
| 15 | Patient Orientation ✨ | Ward orientation (JCI PFR.2) |
| 16 | Admission Vitals ✨ | Bedside vitals (Q4H rounds) |
| 17 | Consultations | Cross-specialty consult requests |
| 18 | Nursing Care Plan | Nursing intervention plan |
| 19 | Active Admission | Live patient detail page |

### 👁 Monitoring & Exit — ৪টা

| # | Page | Purpose |
|---|------|---------|
| 20 | Current Inpatients | Live ward census + transfer/discharge |
| 21 | Patient Cost Estimation | Bill estimate for patient |
| 22 | Pams Cancellations | Cancellation history |
| 23 | Pams Reports | Reports & analytics |

### 🎛 Admin Tools — ২টা

| # | Page | Purpose |
|---|------|---------|
| 24 | Pams Dashboard | Operational overview (admin) |
| 25 | Seed Pams | DEV — sample data loader |

✨ = এই session-এ নতুন যোগ হয়েছে

---

## 🗺 Master Flow Diagram — Patient Journey

```
                ┌─────────────────────────────────────┐
                │  Master Data Setup (once)           │
                │  → Admission Type, Bed Definition,  │
                │    Referral, Risk Predictor, Drug   │
                │    Sterilization                    │
                └────────────────┬────────────────────┘
                                 │ Ready
                                 ▼
        ┌────────────────────────┴────────────────────────┐
        │                                                  │
        ▼ Planned path                                    ▼ Emergency path
┌────────────────────┐                          ┌────────────────────┐
│ Register Patient   │                          │ EMERG module       │
│ /PAMS/Register-    │                          │ creates EdDisp +   │
│ Patient            │                          │ EmergencyAdmit row │
└──────────┬─────────┘                          └──────────┬─────────┘
           │                                               │
           ▼                                               ▼
┌─────────────────────────┐                    ┌──────────────────────────┐
│ Patient Admission       │                    │ Emergency Admissions     │
│ Request                 │                    │ /PAMS/EmergencyAdmissions│
│ /PAMS/Patient-          │                    │                          │
│ AdmissionRequest        │                    │ Status: Pending          │
│ (Doctor fills request)  │                    │ Click [Accept] →         │
└──────────┬──────────────┘                    └──────────┬───────────────┘
           │                                              │
           ▼                                              │
┌─────────────────────────┐                              │
│ Planned Admissions      │                              │
│ /PAMS/PlannedAdmissions │                              │
│                         │                              │
│ Click [Accept] →        │                              │
└──────────┬──────────────┘                              │
           │                                              │
           └───────────────┬──────────────────────────────┘
                           │ Admission row created in
                           │ pcare_patient_admissions
                           ▼
              ┌────────────────────────────┐
              │   Admission Checklist      │
              │   /PAMS/AdmissionChecklist │
              │   ?admissionId=X           │
              │                            │
              │ 5 stages auto-seeded:      │
              │   • Pre-admission gate     │
              │   • Financial              │
              │   • Workup                 │
              │   • Orientation            │
              │   • Discharge              │
              └────────────┬───────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
   ┌──────────────────────┐  ┌──────────────────────┐
   │ Pre-Admission        │  │ Financial Clearance  │
   │ Workup ✨            │  │ /PAMS/Financial-     │
   │ /PAMS/PreAdmission-  │  │ Clearance            │
   │ Workup               │  │ ?admissionId=X       │
   │                      │  │                      │
   │ Order Lab/Imaging/   │  │ Capture deposit,     │
   │ ECG/Anesthesia       │  │ insurance pre-auth   │
   │ Mark Completed →     │  │                      │
   │ Clear                │  │                      │
   └──────────┬───────────┘  └──────────┬───────────┘
              │                         │
              │  Bed not ready?         │
              │  → Waiting List         │
              │  /PAMS/WaitingList      │
              │                         │
              └────────────┬────────────┘
                           │  All cleared
                           ▼
              ┌────────────────────────────┐
              │   Patient arrives ward     │
              │   ↓                        │
              │   Patient Orientation ✨   │
              │   /PAMS/PatientOrientation │
              │   ?admissionId=X           │
              │                            │
              │  Tick 7 areas, get        │
              │  patient acknowledgement   │
              │  → Mark Complete          │
              └────────────┬───────────────┘
                           │
                           ▼
              ┌────────────────────────────┐
              │    Active Admission        │
              │    /PAMS/ActiveAdmission   │
              │                            │
              │  Live patient page         │
              └─┬──────┬──────┬──────┬─────┘
                │      │      │      │
                ▼      ▼      ▼      ▼
       ┌─────────┐ ┌────────┐ ┌──────┐ ┌──────────┐
       │Admission│ │Consult-│ │Nurs- │ │Patient   │
       │Vitals ✨│ │ations  │ │ing   │ │Cost      │
       │Q4H      │ │        │ │Care  │ │Estimation│
       │         │ │        │ │Plan  │ │          │
       └─────────┘ └────────┘ └──────┘ └──────────┘
                           │
                           ▼ Discharge decision
              ┌────────────────────────────┐
              │   Current Inpatients       │
              │   /PAMS/CurrentInpatients  │
              │                            │
              │  Click [Discharge] →       │
              │  Redirects to              │
              │  /ACARE/Invoice for        │
              │  billing & settlement      │
              └────────────────────────────┘

  ⚠ Cancellation possible any time:
  /PAMS/PamsCancellations records reason + audit trail
```

---

## 🔁 প্রতিটি Page — কাজ, কখন, কোথায় যাবে

---

### Group A: Master Data (Setup)

#### 1. **Admission Type**
- **URL:** `/PAMS/AdmissionType`
- **কখন:** initial setup; নতুন admission category যোগ করতে হলে
- **কী হয়:** Elective, Emergency, Day Care, Direct — types CRUD
- **পরে কোথায়:** Patient Admission Request-এ dropdown হিসেবে আসে

#### 2. **Bed Definition**
- **URL:** `/PAMS/BedDefinition`
- **কখন:** hospital expansion / new ward
- **কী হয়:** Ward # + Bed # + zone type CRUD
- **পরে কোথায়:** Bed allocation-এ available list-এ আসে

#### 3. **Referral Hospital**
- **URL:** `/PAMS/ReferralHospital`
- **কখন:** নতুন hospital থেকে referral আসা শুরু হলে
- **কী হয়:** External hospital master
- **পরে কোথায়:** Admission Request-এ referrer dropdown

#### 4. **Risk Predictor**
- **URL:** `/PAMS/RiskPredictor`
- **কখন:** risk scoring scheme decide করার পর
- **কী হয়:** Fall risk, Pressure ulcer scoring templates
- **পরে কোথায়:** Nursing Care Plan তৈরিতে use হয়

#### 5. **Drug**
- **URL:** `/PAMS/Drug`
- **কখন:** PHAR module-এর সাথে sync
- **কী হয়:** Drug master maintenance
- **পরে কোথায়:** Prescription / charge line

#### 6. **Sterilization**
- **URL:** `/PAMS/Sterilization`
- **কখন:** infection control SOP define
- **কী হয়:** Sterilization protocol items
- **পরে কোথায়:** patient sterilization record-এ link

---

### Group B: Entry Point (Admission শুরু)

#### 7. **Register Patient** ✓ (code wired)
- **URL:** `/PAMS/RegisterPatient`
- **কখন:** নতুন patient first-time আসলে, বা existing patient খুঁজতে
- **কী হয়:** Patient demographics search/create + MR# auto-generate
- **পরে কোথায়:** Selected/Created → ✓ **"Continue to Admission Request"** button → `/PAMS/PatientAdmissionRequest/Add?patientId={guid}` (patient pre-filled)

#### 8. **Patient Admission Request** ✓ (code wired)
- **URL:** `/PAMS/PatientAdmissionRequest/Add` (অথবা `?patientId={guid}` দিয়ে pre-filled)
- **কখন:** OPD doctor admission decision নিলে
- **কী হয়:** Request row create — patient, doctor, dept, bed type, priority
- **পরে কোথায়:** Save → ✓ **Planned Admissions** এ auto-redirect (booking officer-এর queue-তে)

#### 9. **Planned Admissions** ✓ (code wired)
- **URL:** `/PAMS/PlannedAdmissions`
- **কখন:** Booking officer-এর daily routine
- **কী হয়:** All non-ED requests list + KPI (Today/Tomorrow/Week/Pending)
- **Actions:** Accept / Reject
- **পরে কোথায়:**
  - Accept → ✓ **Admission Checklist** (`?admissionId=X`)
  - Reject → স্থিত status, audit
  > Note: PatientAdmissionRequest detail page থেকে Accept করলেও **same destination** (Admission Checklist) — consistent।

#### 10. **Emergency Admissions** ✓ (code wired)
- **URL:** `/PAMS/EmergencyAdmissions`
- **কখন:** ED থেকে patient PAMS-এ চলে আসছে
- **কী হয়:** ED-forwarded pending list + 4 KPIs
- **Action:** Accept (creates `pcare_patient_admissions` + closes `emerg_admits`)
- **পরে কোথায়:** ✓ **Admission Checklist**

---

### Group C: Gate-keeping (admit হওয়ার আগে)

#### 11. **Pre-Admission Workup** ✨ (Phase 3 new)
- **URL:** `/PAMS/PreAdmissionWorkup` বা `?admissionId=X`
- **কখন:** elective surgery patient-এর admission আগে
- **কী হয়:** Lab/Imaging/Cardiology/Anesthesia investigations track
- **Workflow:** Order → InProgress → Completed → Cleared
- **পরে কোথায়:** সব cleared হলে Financial Clearance বা Admission Checklist-এ continue

#### 12. **Financial Clearance** (Phase 2 wired)
- **URL:** `/PAMS/FinancialClearance` বা `?admissionId=X`
- **কখন:** Workup pass হলে / emergency-তে fast-track
- **কী হয়:** Deposit collect + Insurance pre-auth
- **পরে কোথায়:** Capture deposit → Register Patient page (continue admission)

#### 13. **Admission Checklist** (Phase 2 wired)
- **URL:** `/PAMS/AdmissionChecklist?admissionId=X`
- **কখন:** Accept-এর পরই (auto redirect)
- **কী হয়:** 5-stage items — Pre-Admission, Financial, Workup, Orientation, Discharge
- **Action:** Mark Cleared each item
- **পরে কোথায়:** All stage 1 cleared → Patient Orientation

#### 14. **Waiting List** (Phase 2 wired)
- **URL:** `/PAMS/WaitingList`
- **কখন:** Bed unavailable — queue join
- **কী হয়:** FIFO + Priority (P1/P2/P3) queue
- **Action:** Cancel (patient withdraw)
- **পরে কোথায়:** Bed free হলে Bed Manager promote করে → Admission Checklist

---

### Group D: Inside Ward (admitted patient care)

#### 15. **Patient Orientation** ✨ (Phase 3 new)
- **URL:** `/PAMS/PatientOrientation?admissionId=X`
- **কখন:** Patient ward-এ আসার ১ ঘণ্টার মধ্যে
- **কী হয়:** 7-area orientation (ward layout, bathroom, fire exit, etc.) tick + acknowledge
- **পরে কোথায়:** Mark Complete → **Active Admission** page

#### 16. **Admission Vitals** ✨ (Phase 3 new)
- **URL:** `/PAMS/AdmissionVitals?admissionId=X`
- **কখন:** প্রতি ৪ ঘণ্টায় nursing round
- **কী হয়:** BP, Pulse, RR, Temp, SpO2, Pain, GCS record
- **Auto-alert:** Abnormal value → red bold
- **পরে কোথায়:** Trend দেখে doctor decision

#### 17. **Consultations**
- **URL:** `/PAMS/Consultations?admissionId=X`
- **কখন:** Cross-specialty opinion লাগলে
- **কী হয়:** Consultation request (consulting doctor + reason)
- **Action:** Complete (findings + recommendation)
- **পরে কোথায়:** Active Admission-এ history-তে দেখা যায়

#### 18. **Nursing Care Plan**
- **URL:** `/PAMS/NursingCarePlan`
- **কখন:** Patient admit-এর পর nurse plan তৈরি
- **কী হয়:** Diagnosis-based care plan + intervention items
- **পরে কোথায়:** Bedside care reference

#### 19. **Active Admission**
- **URL:** `/PAMS/ActiveAdmission` বা `?admissionId=X`
- **কখন:** Patient ward-এ থাকা অবস্থায়
- **কী হয়:** All-in-one detail page — vitals, consultations, care plan, labs (LIS), bed allocation
- **Hub page:** এখান থেকে সব other page-এ navigate

---

### Group E: Monitoring & Exit

#### 20. **Current Inpatients** (Phase 1 wired)
- **URL:** `/PAMS/CurrentInpatients`
- **কখন:** Bed manager / nursing supervisor live monitoring
- **কী হয়:** All admitted patient list + KPIs (Total, ICU, Ward, Today)
- **Actions:** Transfer (bed change) / Discharge
- **পরে কোথায়:**
  - Transfer → updated row
  - Discharge → **/ACARE/Invoice** (billing handoff)

#### 21. **Patient Cost Estimation**
- **URL:** `/PAMS/PatientCostEstimation`
- **কখন:** Patient admission-এর আগে cost preview
- **কী হয়:** Itemized estimate (bed days × rate + procedures + drugs)
- **পরে কোথায়:** Financial Clearance-এ amount auto-fill

#### 22. **PAMS Cancellations**
- **URL:** `/PAMS/PamsCancellations`
- **কখন:** Admission cancelled হলে reason লগ
- **কী হয়:** Cancellation reason + audit
- **পরে কোথায়:** Reports-এ analytics

#### 23. **PAMS Reports**
- **URL:** `/PAMS/PamsReports`
- **কখন:** Monthly / weekly review
- **কী হয়:** Admissions in range, cancellations, deposits, source mix
- **পরে কোথায়:** Hospital admin board report

---

### Group F: Admin Tools

#### 24. **PAMS Dashboard** (Phase 4 wired)
- **URL:** `/PAMS/PamsDashboard`
- **কখন:** Admin daily 9am review
- **কী হয়:** 6 KPIs + Today's Pipeline + Ward Occupancy + Dynamic Alerts
- **পরে কোথায়:** Quick links to each operational page

#### 25. **Seed Pams**
- **URL:** `/PAMS/SeedPams`
- **কখন:** DEV / fresh install
- **কী হয়:** 15 seed buttons (admission types → vitals)
- **পরে কোথায়:** Data populated; navigate normally

---

## ⏱ Workflow Timeline — Real Patient Example

### Example: Elective Surgery (Mr. X, gallbladder removal)

```
Day -3
  09:00  OPD doctor records admission decision
         → /PAMS/PatientAdmissionRequest
         → Status: Pending

  10:00  Surgeon orders pre-op workup
         → /PAMS/PreAdmissionWorkup?admissionId=X (created next day)
         → Orders: CBC, Chest X-ray, ECG, Anesthesia review

Day -2
  All workup done, surgeon reviews + Clear each
         → /PAMS/PreAdmissionWorkup → all cleared ✓

Day -1
  Booking officer reviews
         → /PAMS/PlannedAdmissions → row "Pending"
         → Calls patient: "Tomorrow 7am"

Day 0 (admission day)
  07:00  Patient arrives, booking officer clicks Accept
         → Admission row created + auto redirect
         → /PAMS/AdmissionChecklist?admissionId=X

  07:15  Officer checks Stage 1 items:
         ✓ Consent signed
         ✓ ID verified (NID)
         ✓ Allergy screening done

  07:30  Cashier captures deposit
         → /PAMS/FinancialClearance?admissionId=X
         → ৳50,000 deposit captured

  07:45  Bed allocated (Pvt-302)
         → /PAMS/AdmissionChecklist updates "Bed Assigned" ✓

  08:00  Patient reaches ward
         → /PAMS/PatientOrientation?admissionId=X
         → Nurse ticks 7 areas + patient acknowledgement
         → Mark Complete

  08:30  First vitals reading
         → /PAMS/AdmissionVitals?admissionId=X
         → BP 130/85, Pulse 88, Temp 98.6°F, SpO2 98%

  10:00  Surgeon requests cardiology consult
         → /PAMS/Consultations
         → Cardiologist clears patient

  12:00  Q4H vitals round
         → New AdmissionVital row

Day 1 (surgery + recovery)
  Multiple vitals readings + nursing notes

Day 3 (discharge)
  09:00  Doctor decides discharge
         → /PAMS/CurrentInpatients → row Discharge
         → Redirect: /ACARE/Invoice
         → Final bill generated; patient leaves

  Throughout: /PAMS/PamsDashboard shows real-time updates
```

---

## 🔑 Key Decision Points

| Question | Page | Action |
|----------|------|--------|
| New patient registration? | Register Patient | Save → MR# generated |
| Doctor wants to admit? | Patient Admission Request | Save → Planned list |
| Reviewer accepts request? | Planned Admissions | Accept → Checklist |
| ED forwards patient? | Emergency Admissions | Accept → Checklist |
| Pre-op required? | Pre-Admission Workup | Order → Result → Clear |
| Deposit needed? | Financial Clearance | Capture |
| All gates cleared? | Admission Checklist | Auto progress to Orientation |
| Bed not ready? | Waiting List | Auto-join; promote later |
| Patient in ward? | Patient Orientation → Vitals | Routine care |
| Cross-consult? | Consultations | Request → Complete |
| Bedside vitals? | Admission Vitals | Every 4 hours |
| Discharge ready? | Current Inpatients | Click Discharge → Invoice |
| Admin overview? | PAMS Dashboard | Live KPIs |
| Monthly review? | PAMS Reports | Range filter |

---

## 🚨 Special Routes (Shortcuts)

```
ER patient (emergency):
  EMERG/EdDisposition (admit decision)
    → emerg_admits row
    → /PAMS/EmergencyAdmissions → Accept
    → /PAMS/AdmissionChecklist (skip workup if life-threatening)
    → /PAMS/PatientOrientation
    → /PAMS/ActiveAdmission

Day-care patient (short stay):
  /PAMS/PatientAdmissionRequest (type=Day Care)
    → /PAMS/PlannedAdmissions → Accept
    → Simplified checklist (skip Orientation if <6h stay)
    → Same day discharge

Transfer-in patient (from another hospital):
  Direct admission from Referral Hospital
    → /PAMS/PatientAdmissionRequest (source=Referral)
    → /PAMS/EmergencyAdmissions (if urgent) OR /PAMS/PlannedAdmissions
    → Continue normal flow
```

---

## 📋 কে কোন Page Use করবে

| Role | Primary Pages |
|------|---------------|
| **Admin / System Admin** | Master data (6), Seed Pams, Pams Dashboard |
| **OPD Doctor** | Patient Admission Request, Patient Cost Estimation, Pre-Admission Workup |
| **Booking Officer** | Planned Admissions, Waiting List |
| **ED Coordinator** | Emergency Admissions |
| **Admission Officer** | Admission Checklist |
| **Cashier** | Financial Clearance |
| **Ward Nurse** | Patient Orientation, Admission Vitals, Active Admission |
| **Bedside Nurse** | Admission Vitals (Q4H) |
| **Bed Manager** | Current Inpatients, Waiting List |
| **Consulting Doctor** | Consultations |
| **Nursing Manager** | Nursing Care Plan, Risk Predictor |
| **Reports / Audit** | PAMS Reports, PAMS Cancellations |

---

## 🎓 Compliance Anchor

| Standard | Pages Affected |
|----------|----------------|
| JCI ACC.1 (Admission to Care) | Patient Admission Request, Planned Admissions |
| JCI ACC.1.1.3 (Financial Counselling) | Financial Clearance |
| JCI ACC.1.2 (Emergency Care) | Emergency Admissions |
| JCI ACC.1.3 (Delay in Service) | Waiting List |
| JCI ACC.1.4 (Patient Information) | Admission Checklist |
| JCI IPSG.1 (Patient Identification) | Admission Checklist |
| JCI ASC.3 (Pre-Anesthesia) | Pre-Admission Workup |
| JCI PFR.2 (Patient Rights) | Patient Orientation |
| JCI AOP.1 (Patient Assessment) | Admission Vitals |
| DGHS Reporting | Current Inpatients, PAMS Reports, Dashboard |

---

## 🔗 Related Documents

- [PAMS-PAGE-GUIDE.md](PAMS-PAGE-GUIDE.md) — Detailed per-page user manual
- [PAMS-USER-FLOW.md](PAMS-USER-FLOW.md) — Workflow walkthrough
- [PAMS-ADMISSION-SOURCES.md](PAMS-ADMISSION-SOURCES.md) — Source value convention
- [PAMS-CHECKLIST-ITEM-KEYS.md](PAMS-CHECKLIST-ITEM-KEYS.md) — Checklist item keys
- [../EMERG/EMERG-USER-FLOW.md](../EMERG/EMERG-USER-FLOW.md) — Upstream ED flow
