# PAMS — User Test Guide (UAT)

**Module:** Patient Admission Management System (PAMS)
**Purpose:** Step-by-step manual test script covering the full inpatient admission pipeline.
**Audience:** Testers, QA, demo drivers, admissions staff doing acceptance testing.
**Sidebar:** *Patient Admission* (icon `fa fa-bed`)

> Tick each ☐ as you go. Every step lists the **action**, the **expected result**, and a **pass/fail** box.
> Report failures with the route, the step number, and a screenshot.

---

## 0. Before You Start — Setup & Seed Data

You need sample data before most pages show anything meaningful. PAMS ships a one-click seeder.

| # | Action | Expected |
|---|--------|----------|
| 0.1 | Log in as **SuperAdmin** (or a role with `pams` permission). | Sidebar shows **Patient Admission** group. |
| 0.2 | Go to `/PAMS/SeedPams`. | "PAMS Data Seed" card with a **Seed Everything (PAMS)** button + numbered buttons. |
| 0.3 | Click **Seed Everything (PAMS)** → confirm the dialog. | Green toast: seed succeeded. Idempotent — safe to re-run. |
| 0.4 | (If patients are missing) click **00. Bootstrap (Doctors+Patients)** first, then re-run Seed Everything. | 5 doctors + 10 patients created; requests can now be built. |
| 0.5 | (Optional, for the lab/invoice tests) click **0. Lab Catalogue** and **17. Invoice + Lab Demo**. | Lab tests + a demo invoice with lab lines created. |

**Setup pass?** ☐ Pass ☐ Fail — Notes: ___________________________

---

## 1. Dashboard — `/PAMS/PamsDashboard`

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 1.1 | Open `/PAMS/PamsDashboard`. | 6 KPI tiles render: Admissions Today, Pending, Waiting List, Beds Available, Deposits, Cancellations. | ☐ |
| 1.2 | Confirm each KPI shows a number (not blank / not error). | Numbers reflect seeded data (non-zero for most). | ☐ |
| 1.3 | Click a KPI / quick-link tile. | Navigates to the matching PAMS page. | ☐ |

**Dashboard pass?** ☐ Pass ☐ Fail

---

## 2. Admission Requests — `/PAMS/PatientAdmissionRequest`

The inbox where every admission starts (OPD / ED / Planned / Day-care / External).

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 2.1 | Open `/PAMS/PatientAdmissionRequest`. | List of seeded requests with source, patient, status. | ☐ |
| 2.2 | Click **Add / New Request**. | Add form opens; patient picker + source + department fields. | ☐ |
| 2.3 | Pick a patient, set **Source = Elective**, department, doctor → **Save**. | Saved; returns to list; new row visible. | ☐ |
| 2.4 | Open a request → **Details**. | Full request detail renders. | ☐ |
| 2.5 | **Accept** a pending request. | Status changes to accepted; an admission is created (visible downstream). | ☐ |
| 2.6 | **Reject / cancel** a request with a reason. | Status updates; reason recorded. | ☐ |

**Admission Requests pass?** ☐ Pass ☐ Fail

---

## 3. Pipeline Views

### 3a. Planned Admissions — `/PAMS/PlannedAdmissions`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 3a.1 | Open the page. | Week-grid of elective admissions by department. | ☐ |
| 3a.2 | Check capacity flags. | Over-capacity days visually flagged. | ☐ |

### 3b. Emergency Admissions — `/PAMS/EmergencyAdmissions`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 3b.1 | Open the page. | ED-to-IPD queue with ESI, diagnosis, ED hold time. | ☐ |
| 3b.2 | Confirm/accept an emergency row. | Admission proceeds; row leaves the queue. | ☐ |

### 3c. Waiting List — `/PAMS/WaitingList`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 3c.1 | Open the page. | Queue by bed type with clinical priority. | ☐ |
| 3c.2 | Add a patient to the waiting list. | New row added with required class + priority. | ☐ |

**Pipeline pass?** ☐ Pass ☐ Fail

---

## 4. Pre-Admission Stage

The stage nav appears on these pages: **Workup → Financial → Admission Gate → Orientation**. Each pill is clickable only when an `admissionId` is in context.

### 4a. Pre-Admission Workup — `/PAMS/PreAdmissionWorkup`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 4a.1 | Open the page for a seeded admission. | Two checklists: Pre-Op Investigations + Documentation & Clearance. | ☐ |
| 4a.2 | Tick items / mark complete → Save. | State persists on reload. | ☐ |
| 4a.3 | Confirm the stage nav highlights **Workup** as active. | "Workup" pill is primary-colored. | ☐ |

### 4b. Cost Estimation — `/PAMS/PatientCostEstimation`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 4b.1 | Open `/PAMS/PatientCostEstimation` → **Add**. | Itemized estimate builder. | ☐ |
| 4b.2 | Add line items → Save. | Estimate total computes correctly. | ☐ |
| 4b.3 | Open **Details**. | Line items + total render. | ☐ |

### 4c. Financial Clearance — `/PAMS/FinancialClearance`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 4c.1 | Open the page. | Estimate vs insurance vs deposit view. | ☐ |
| 4c.2 | Capture a deposit (Cash / Card / bKash / transfer). | Payment recorded; deposit balance updates. | ☐ |
| 4c.3 | Confirm clearance gate. | Cleared status set; downstream bed-move unblocked. | ☐ |

### 4d. Risk Predictor — `/PAMS/RiskPredictor`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 4d.1 | Open list → **Add**. | Risk scoring form (fall / VTE / pressure injury). | ☐ |
| 4d.2 | Enter scores → Save → **Details**. | Score persists and displays. | ☐ |
| 4d.3 | **Edit** an existing predictor. | Changes save. | ☐ |

**Pre-Admission pass?** ☐ Pass ☐ Fail

---

## 5. Day of Admission

### 5a. Register Patient — `/PAMS/RegisterPatient`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 5a.1 | Open the page. | Day-of-admission desk; identity verify. | ☐ |
| 5a.2 | Trigger wristband print. | 3 copies (patient / chart / spare) generated. | ☐ |

### 5b. Admission Checklist — `/PAMS/AdmissionChecklist`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 5b.1 | Open with an admission. | 8-stage stepper: Items Verified + Clinical Gates. | ☐ |
| 5b.2 | Clear all gates. | Bed-move becomes allowed. | ☐ |
| 5b.3 | Leave a clinical gate unchecked. | Bed-move remains **blocked** (gate enforced). | ☐ |

### 5c. Patient Orientation — `/PAMS/PatientOrientation`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 5c.1 | Open the page. | 11-topic checklist (layout, meals, rounds, meds, rights…). | ☐ |
| 5c.2 | Complete topics → Save. | Progress persists. | ☐ |

### 5d. Active Admission — `/PAMS/ActiveAdmission`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 5d.1 | Open the page for an admitted patient. | Admission snapshot + financial summary + handoff status. | ☐ |
| 5d.2 | Verify cross-module handoff tiles. | Downstream dependency statuses show. | ☐ |

**Day-of-Admission pass?** ☐ Pass ☐ Fail

---

## 6. Inpatient Daily Care

### 6a. Admission Vitals — `/PAMS/AdmissionVitals`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6a.1 | Open for an admission. | Bedside vitals readings list (append-only). | ☐ |
| 6a.2 | Add a new reading → Save. | Row appended; timestamped. | ☐ |

### 6b. Admission Lab Order — `/PAMS/AdmissionLabOrder`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6b.1 | Open **Add** for an admission. | Lab picker sourced from lab catalogue. | ☐ |
| 6b.2 | Order labs → Save. | Charge line + investigation created; **Print** requisition works. | ☐ |

### 6c. Doctor Round — `/PAMS/DoctorRound`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6c.1 | Open for an admission. | Rounds list with findings + progress note + next plan. | ☐ |
| 6c.2 | Add a round entry → Save. | Entry persists. | ☐ |

### 6d. Medicine Administration — `/PAMS/MedicineAdministration`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6d.1 | Open for an admission. | Due-dose list. | ☐ |
| 6d.2 | Mark a dose **Given**. | Status flips; surfaces in Active Admission. | ☐ |
| 6d.3 | Mark a dose **Skipped** with reason. | Reason captured. | ☐ |

### 6e. Current Inpatients — `/PAMS/CurrentInpatients`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 6e.1 | Open the page. | Live census by ward / doctor / LOS / diagnosis. | ☐ |
| 6e.2 | Open **Discharge Summary** for a patient. | Summary renders / prints. | ☐ |

**Inpatient Daily Care pass?** ☐ Pass ☐ Fail

---

## 7. Billing

### 7a. Invoice — `/PAMS/Invoice`
| # | Action | Expected | Result |
|---|--------|----------|--------|
| 7a.1 | Open the page (after Invoice+Lab demo seed). | Charge lines grouped by charge type. | ☐ |
| 7a.2 | Open **Print**. | Printable invoice renders with correct totals. | ☐ |

**Billing pass?** ☐ Pass ☐ Fail

---

## 8. Cancellations — `/PAMS/PamsCancellations`

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 8.1 | Open the page. | Cancellation list with reason codes + refund status. | ☐ |
| 8.2 | Create a cancellation → pick a request → reason (No-show / Clinical / Financial / Personal). | Saved; bed released; waiting list can auto-promote. | ☐ |
| 8.3 | Confirm cancellation-rate KPI on dashboard updates. | KPI reflects the new cancellation. | ☐ |

**Cancellations pass?** ☐ Pass ☐ Fail

---

## 9. Master Data (CRUD)

For each master below: **List loads → Add → Details → Edit → (Delete if allowed)**.

| # | Page | Route | Result |
|---|------|-------|--------|
| 9.1 | Admission Type | `/PAMS/AdmissionType` | ☐ |
| 9.2 | Nursing Care Plan | `/PAMS/NursingCarePlan` | ☐ |
| 9.3 | Drug Master | `/PAMS/Drug` | ☐ |
| 9.4 | Referral Hospital | `/PAMS/ReferralHospital` | ☐ |
| 9.5 | Sterilization | `/PAMS/Sterilization` | ☐ |

**Master Data pass?** ☐ Pass ☐ Fail

---

## 10. Reports — `/PAMS/PamsReports`

| # | Action | Expected | Result |
|---|--------|----------|--------|
| 10.1 | Open the page. | Report menu (Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis…). | ☐ |
| 10.2 | Run one report with a date range. | Data renders / exports without error. | ☐ |

**Reports pass?** ☐ Pass ☐ Fail

---

## 11. End-to-End Journey (happy path)

Run this as one continuous flow to prove the pipeline hangs together.

1. ☐ Create an **Elective** admission request → **Accept** it.
2. ☐ Complete **Pre-Admission Workup** checklists.
3. ☐ Build a **Cost Estimation**, then clear **Financial Clearance** (capture deposit).
4. ☐ **Register Patient** + print wristband.
5. ☐ Clear the **Admission Checklist** 8 stages → bed move allowed.
6. ☐ Complete **Patient Orientation**.
7. ☐ Confirm **Active Admission** opens with correct snapshot + financials.
8. ☐ Add **Vitals**, a **Doctor Round**, and a **Medicine Administration** entry.
9. ☐ Patient appears in **Current Inpatients**.
10. ☐ (Alt path) Cancel a different request → verify bed released + KPI update.

**E2E pass?** ☐ Pass ☐ Fail

---

## 12. Cross-Cutting Checks

| # | Check | Expected | Result |
|---|-------|----------|--------|
| 12.1 | **Permissions** — log in as a role WITHOUT `pams`. | PAMS menu hidden; direct URL blocked. | ☐ |
| 12.2 | **WardNurse role** (primary user). | Full admission workflow accessible; no delete on masters. | ☐ |
| 12.3 | **Stage nav** disabled state. | Pills disabled when no admission in context. | ☐ |
| 12.4 | **Empty states** (fresh DB, no seed). | Lists show friendly "no records", not errors. | ☐ |
| 12.5 | **Validation** — submit required forms blank. | Field-level validation messages; no server 500. | ☐ |
| 12.6 | **Bangla / labels** render correctly where localized. | No broken glyphs or missing labels. | ☐ |

**Cross-cutting pass?** ☐ Pass ☐ Fail

---

## Sign-off

| Field | Value |
|-------|-------|
| Tester name | |
| Build / branch | `feat/830-pams-moudle` |
| Date tested | |
| Overall result | ☐ Pass ☐ Pass w/ issues ☐ Fail |
| Blocking issues | |

### Defect log

| # | Route | Step | Severity | Description |
|---|-------|------|----------|-------------|
| | | | | |
| | | | | |
| | | | | |
