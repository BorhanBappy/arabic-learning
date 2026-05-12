# PAMS — Patient Admission Page Guide (User Manual)

**Module:** PAMS (Patient Admission Management System)
**Area:** `/PAMS/...`
**Last updated:** 2026-05-11

এই ডকুমেন্টে PAMS-এর প্রতিটি admission-related page-এর **কী কাজ হয়, কীভাবে use করবেন, কেন দরকার** — সব real-world workflow সহ ব্যাখ্যা করা আছে। এই রিভাইজে dummy data বাদ দিয়ে সব page DB-aligned করা হয়েছে।

---

## প্রথমেই — Seed Data Load করুন

নতুন install বা empty DB-তে `/PAMS/SeedPams` open করে নিচের ক্রমে button press করুন:

1. **Admission Types** → bed type catalog
2. **Bed Definitions** → ward & bed numbering
3. **Referral Hospitals** → external referrers
4. **Risk Predictors** → risk scoring templates
5. **Admission Requests** → sample planned admissions
6. **Patient Admissions** → admitted patients
7. **Financial Clearances** → deposit records
8. **Admission Checklists** → 5-stage gate items
9. **Waiting List** → bed-pending queue
10. **Cancellations** → cancellation history
11. **Nursing Care Plan** → care plan templates
12. **Backfill AdmissionNo** (optional, runs once)
13. **Pre-Admission Workup** ✨ (new)
14. **Patient Orientation** ✨ (new)
15. **Admission Vitals** ✨ (new)

> Seed buttons safely idempotent — duplicate click insert করে না, skip করে।

---

## Phase 1 — Quick KPI Pages

### 🔹 Emergency Admissions
**URL:** `/PAMS/EmergencyAdmissions`
**Role:** Admission Officer / ED Coordinator

#### এই page-এ কী হয়
ER থেকে যেসব patient admit-এর জন্য PAMS-এ এসেছে — তাদের একটা single list view। KPI cards-এ:

| Card | এখন কী দেখায় (live DB) |
|------|---------------------|
| Today's ED Admits | `emerg_admits.TransferredAt.Date = today` count |
| From ED % | আজকের ED admits ÷ মোট admits × 100 |
| Direct Admissions | আজকের non-ED admits |
| Critical / ICU | active ICU bed allocations |

#### কীভাবে use করবেন
1. ED duty শুরুতে এই page খুলুন
2. টেবিলে "Pending" status row পেলে → **Accept** button click
3. Accept-এর পর system automatically:
   - `pcare_patient_admissions` INSERT করে
   - `emerg_admits.PatientAdmissionId` set করে (ED→PAMS handoff complete)
   - তাকে **AdmissionChecklist** page-এ পাঠিয়ে দেয়

#### কেন দরকার
ED patient-এর data ED module-এ আগেই captured আছে — PAMS-এ আবার demographics enter করা দরকার নেই। **One-click acceptance** ED→ward bottleneck দূর করে, JCI **ACC.1.2** (ED-to-bed 4 hr SLA) মানতে সাহায্য করে।

---

### 🔹 Current Inpatients
**URL:** `/PAMS/CurrentInpatients`
**Role:** Nursing Manager / Bed Manager

#### এই page-এ কী হয়
Live hospital census। ছবি একদম current — যে patient ward-এ আছে শুধু তারাই।

KPIs:
- **Total Inpatients** — Admitted status active
- **ICU Occupancy** — `RoomUnitType.Code` "ICU" দিয়ে শুরু হওয়া active beds
- **Ward Occupancy** — non-ICU active beds
- **Admitted Today** — আজকের নতুন admits

#### কীভাবে use করবেন
1. সকালে এই page থেকে hospital load দেখুন
2. ICU occupancy ৯০%+ হলে → escalate to bed manager
3. Row click → patient details + actions (Transfer / Discharge)

#### কেন দরকার
DGHS reporting আর accreditation-এর জন্য **monthly bed utilization rate** এই data থেকে আসে। Real-time না হলে OT scheduling + staffing-এ ভুল হয়।

---

### 🔹 PAMS Dashboard
**URL:** `/PAMS/PamsDashboard`
**Role:** Hospital Admin / DGM

#### এই page-এ কী হয়
Operational command center — সব PAMS metric এক page-এ:

| Section | Real DB Source |
|---------|----------------|
| Top banner | আজকের admits/discharges/inpatients/available beds — সব live |
| ৬টা KPI cards | total inpatients, today's admits, today's discharges, available/total bed, pending requests, ICU % |
| Today's Admission Pipeline | আজকের `pcare_patient_admissions` (top 10) |
| Bed Occupancy by Ward | `RoomUnitType.Name` group থেকে real occupancy % |
| Action Required | dynamic alerts (ICU >90%, pending requests, waiting list, today's discharges) |

#### কেন দরকার
Hospital admin-এর দৈনিক **decision input** — কোনো manual report লাগে না, এই page-এ board meeting-এর সব data ready।

---

## Phase 2 — Existing Service Wire-up

### 🔹 Planned Admissions
**URL:** `/PAMS/PlannedAdmissions`
**Role:** Booking Officer / OPD Coordinator

#### কী কাজ হয়
সব non-ED admission request (Elective, OPD, Direct, Booking) তালিকা।

| KPI | মানে |
|-----|------|
| Today | আজকের জন্য scheduled |
| Tomorrow | কালের |
| This Week | পরের ৭ দিনের |
| Pending Approval | এখনও Approved/Accepted হয়নি |

#### কীভাবে use করবেন
1. সকালে list দেখে আজকের bed plan নিন
2. Row-এ **Accept** click → patient officially admitted, AdmissionChecklist-এ চলে যাবে
3. **Reject** click → reason prompt + status update
4. Filter (Status, Search) দিয়ে নির্দিষ্ট request খুঁজুন

#### কেন দরকার
Elective surgery, dialysis, chemo — সব আগে থেকে scheduled। Forecast tool ছাড়া ward unprepared, bed shortage create হয়।

---

### 🔹 Waiting List
**URL:** `/PAMS/WaitingList`
**Role:** Bed Manager

#### কী কাজ হয়
যেসব patient admission decision হয়েছে কিন্তু bed available নেই — তাদের FIFO + priority queue।

KPIs:
- **Total Waiting** — total entries
- **Critical (P1)** — ClinicalPriority ≤ 1
- **Avg Wait** — days since `JoinedAt`
- **Escalated** — waiting > 3 days

#### কীভাবে use করবেন
1. Bed free হলে এই page → top-of-queue P1 patient খুঁজুন
2. Hidden tag-এ red row = P1 emergency, এদের first
3. **Cancel** button — patient withdraw করলে remove

#### কেন দরকার
Manual register-এ priority মনে রাখা কঠিন, FIFO break হয়। JCI **ACC.1.3** (Delay in Service): >৬ ঘণ্টা delay হলে patient inform করতে হবে — এই page সেই trail রাখে।

---

### 🔹 Financial Clearance
**URL:** `/PAMS/FinancialClearance` বা `?admissionId={id}`
**Role:** Cashier / Billing Officer

#### কী কাজ হয়
Patient admission-এর আগে deposit / insurance pre-auth collect।

KPIs:
- Pending Today — আজকের pending clearances
- Cleared Today — captured deposit count
- Total Deposit Today — সম্পূর্ণ ৳ amount
- Failed/Refunded — needs follow-up

#### কীভাবে use করবেন
1. Without admissionId → recent list দেখুন
2. একটা row "Pending" দেখলে View → admission-specific page open
3. **Capture Deposit** form fill (amount, mode, insurance) → Submit
4. System status `Cleared` করে, RegisterPatient page-এ পাঠায়

#### কেন দরকার
Patient discharge-এর পরে collection কঠিন। Estimated bill-এর ৩০% আগে deposit নেওয়া SOP। JCI **ACC.1.1.3** (Financial Counselling) — patient যেন financial obligation বোঝে।

---

### 🔹 Admission Checklist
**URL:** `/PAMS/AdmissionChecklist?admissionId={id}`
**Role:** Admission Officer / Nurse

#### কী কাজ হয়
5-stage admission gate — প্রতিটি stage-এ items, সব clear না হলে ward-এ যেতে দেয় না।

| Stage | Items (auto-seeded) |
|-------|---------------------|
| **AdmissionGate** | Consent / ID / Allergy / Med reconciliation / Bed assigned |
| **Workup** | পরের page-এ |
| **Orientation** | পরের page-এ |
| **Stay** | active care |
| **Discharge** | exit handoff |

#### কীভাবে use করবেন
1. EmergencyAdmissions / PlannedAdmissions থেকে Accept করার পর এখানে আসেন
2. প্রতিটা item-এর পাশে **Mark Cleared** button — click করলে server-এ tick
3. সব item clear হলে progress 100% → next phase (orientation)
4. কোনো item collapsible accordion-এ stage-wise grouped

#### কেন দরকার
JCI **IPSG.1** (Identify Patients Correctly) + **ACC.1.4** — checklist ছাড়া clinical activity শুরু করা যায় না। প্রতিটা cleared item-এর audit trail (কে কখন cleared) থাকে।

---

## Phase 3 — New Pages (3টা নতুন entity)

### 🔹 Pre-Admission Workup ✨ (NEW)
**URL:** `/PAMS/PreAdmissionWorkup` বা `?admissionId={id}`
**Entity:** `PreAdmissionWorkup` → table `pams_pre_admission_workups`
**Role:** Surgeon / Pre-op Nurse

#### কী কাজ হয়
Elective surgery patient-এর জন্য pre-op investigations track।

Workflow:
```
Pending → InProgress → Completed → Cleared
```

KPIs:
- Pending / In Progress / Completed / Cleared counts

#### কীভাবে use করবেন
1. Admission-specific URL খুলুন (যেমন `?admissionId=xxx`)
2. **Order Workup** form → InvestigationType (Lab/Imaging/Cardiology/Anesthesia/Other) + Notes
3. Lab/Imaging dept result আনলে → ✅ **Mark Completed** click + result summary prompt
4. Surgeon review করে ✅ **Clear** click → patient fit for surgery
5. সব workup cleared = patient ready for admission

#### কেন দরকার
Pre-op workup ছাড়া surgery-র দিন cancel — OT সময়, surgeon, equipment সব নষ্ট। JCI **ASC.3** (Pre-Anesthesia Assessment): pre-op evaluation documented থাকতে হবে।

---

### 🔹 Patient Orientation ✨ (NEW)
**URL:** `/PAMS/PatientOrientation` বা `?admissionId={id}`
**Entity:** `PatientOrientation` → table `pams_patient_orientations`
**Role:** Ward Nurse

#### কী কাজ হয়
Patient ward-এ পৌঁছানোর ১ ঘণ্টার মধ্যে orientation — ৭টা area cover করতে হয়:
- Ward layout / nurse station
- Bathroom + safety
- Emergency call button
- Visiting hours
- Fire exit / evacuation
- Mealtime / diet
- Smoking policy

#### কীভাবে use করবেন
1. `?admissionId=xxx` দিয়ে page open
2. ফর্মে প্রতিটা area tick করুন (যেগুলো explain করেছেন)
3. Notes-এ যা specific issue ছিল
4. Patient signature / verbal acknowledgement → tick
5. **Mark Complete & Continue** → ActiveAdmission page-এ চলে যাবে
6. **Save Progress** → পরে complete করার জন্য draft save

#### কেন দরকার
JCI **PFR.2** (Patient and Family Rights) — orientation compliance বাধ্যতামূলক। Patient confused environment-এ accident risk বেশি। Medico-legal-এ "orientation দেওয়া হয়নি" liability প্রমাণ হলে hospital দায়ী।

---

### 🔹 Admission Vitals ✨ (NEW)
**URL:** `/PAMS/AdmissionVitals?admissionId={id}`
**Entity:** `AdmissionVital` → table `pams_admission_vitals`
**Role:** Bedside Nurse / Doctor

#### কী কাজ হয়
Admitted patient-এর bedside vitals — প্রতি ৪ ঘণ্টায় বা order অনুযায়ী।

Fields:
- BP (Systolic/Diastolic)
- Pulse, RR, Temp °F, SpO₂
- Pain score (0-10)
- GCS (3-15)
- Notes

**Auto-highlight alert color:**
- BP ≥140 বা <90 → red bold
- SpO₂ <92 → red bold
- Temp ≥100.4 বা <95 → red bold

#### কীভাবে use করবেন
1. `?admissionId=xxx` দিয়ে patient-specific page
2. Top form-এ vitals enter → **Record** click
3. History table-এ trend দেখুন (newest first)
4. Abnormal pattern → notes-এ flag + doctor inform
5. ভুল entry হলে **Delete** button (soft delete)

#### কেন দরকার
Vitals trend দেখে clinical deterioration **early warning** detect হয় (NEWS score)। Paper chart হারায়, illegible হয়। Death audit / legal case-এ vitals history critical evidence। JCI **AOP.1** — reassessment per care plan frequency।

---

## URL Reference Quick Card

| Page | URL | List/Detail |
|------|-----|-------------|
| Emergency Admissions | `/PAMS/EmergencyAdmissions` | List, no admissionId |
| Current Inpatients | `/PAMS/CurrentInpatients` | List |
| Planned Admissions | `/PAMS/PlannedAdmissions` | List, filters via query |
| Waiting List | `/PAMS/WaitingList` | List |
| Financial Clearance | `/PAMS/FinancialClearance` | List + optional `?admissionId=` |
| Admission Checklist | `/PAMS/AdmissionChecklist?admissionId=X` | Detail-only |
| Pre-Admission Workup | `/PAMS/PreAdmissionWorkup` or `?admissionId=X` | Hybrid |
| Patient Orientation | `/PAMS/PatientOrientation?admissionId=X` | Detail-form + list |
| Admission Vitals | `/PAMS/AdmissionVitals?admissionId=X` | Detail-required |
| PAMS Dashboard | `/PAMS/PamsDashboard` | Aggregate view |
| Seed Pams | `/PAMS/SeedPams` | DEV only |

---

## End-to-End Patient Journey

```
1. Patient Admission Request created   (/PAMS/PatientAdmissionRequest)
                  │
                  ▼
2. Appears in Planned Admissions       (/PAMS/PlannedAdmissions)
                  │  [Accept clicked]
                  ▼
3. Admission row created → goto         /PAMS/AdmissionChecklist
                  │
                  ├─► Pre-Admission Workup  (/PAMS/PreAdmissionWorkup?admissionId=X)
                  ├─► Financial Clearance    (/PAMS/FinancialClearance?admissionId=X)
                  ├─► Bed allocation         (via checklist or list)
                  └─► All gate items cleared
                  │
                  ▼
4. Patient arrives at ward → orientation (/PAMS/PatientOrientation?admissionId=X)
                  │
                  ▼
5. Active Admission                     (/PAMS/ActiveAdmission)
                  │
                  ├─► Admission Vitals (every 4h)    (/PAMS/AdmissionVitals?admissionId=X)
                  ├─► Consultations
                  ├─► Nursing Care Plan
                  └─► Lab orders (LIS handoff)
                  │
                  ▼
6. Discharge → ACARE/Invoice for billing
```

**Emergency path:** ED → Accept on EmergencyAdmissions → straight to AdmissionChecklist (skip Planned/Workup-এর অনেক step).

---

## Database Tables (this branch creates 3 new)

| Table | Purpose |
|-------|---------|
| `pams_pre_admission_workups` | One row per ordered investigation; FK PatientAdmissionId/AdmissionRequestId |
| `pams_patient_orientations` | One row per admission; CSV `AreasCovered` |
| `pams_admission_vitals` | Many rows per admission (each nursing round) |

Migration: `20260511154925_AddPamsPreAdmissionWorkupOrientationVitals`

---

## Compliance References Summary

| Standard | Page | What it enforces |
|----------|------|------------------|
| JCI ACC.1.2 | EmergencyAdmissions | ED-to-bed ≤4 hr |
| JCI ACC.1.3 | WaitingList | >6h delay → inform patient |
| JCI ACC.1.4 | AdmissionChecklist | Patient information completeness |
| JCI ACC.1.1.3 | FinancialClearance | Pre-admission financial counseling |
| JCI IPSG.1 | AdmissionChecklist | Patient identity verification |
| JCI ASC.3 | PreAdmissionWorkup | Pre-anesthesia assessment |
| JCI PFR.2 | PatientOrientation | Patient & family rights orientation |
| JCI AOP.1 | AdmissionVitals | Reassessment per care plan frequency |
| DGHS | CurrentInpatients / Dashboard | Monthly bed utilization reporting |

---

## Related Docs

- [PAMS-USER-FLOW.md](PAMS-USER-FLOW.md) — Workflow-oriented walkthrough
- [PAMS-ADMISSION-SOURCES.md](PAMS-ADMISSION-SOURCES.md) — Source value convention (ED, Planned, etc.)
- [PAMS-CHECKLIST-ITEM-KEYS.md](PAMS-CHECKLIST-ITEM-KEYS.md) — Stage + item key catalogue
- [../EMERG/EMERG-USER-FLOW.md](../EMERG/EMERG-USER-FLOW.md) — Upstream ED flow that feeds PAMS
