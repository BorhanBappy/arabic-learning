# EMERG → PAMS — Manual Test Checklist (Button-by-Button)

**Module:** EMERG (Emergency) → PAMS (Admission handoff)
**Branch:** `feat/705-emergency-and-admission-l2`
**Last updated:** 2026-05-11 (revised — post-seed flow with DB-driven ESI + SLA tracking)
**Login:** `admin` / `HMSapp@12345`
**Run:** `dotnet run --project HMS.Web`

> **What changed in this revision:**
> - ESI dropdown shob jaygai DB theke aashe (`emerg_triage_categories.Level` 1-5)
> - Migration `20260511102138_AddLevelToTriageCategory` apply hoyeche
> - Seed cleanup: 20 ta extra "chief-complaint" row delete hoyeche, shudhu 5 ta ESI row thakbe
> - SLA breach tracking: Patient Arrival page-e new KPI card + row badge

---

## How to use this document

প্রতিটা step এ আছে:
- **Action** — কোন button/link click করতে হবে
- **Expected** — কী হওয়ার কথা (UI + DB)
- **DB check** — কোন table এ row পড়ার কথা (SQL দেওয়া আছে)
- **Pass / Fail** — checkbox

প্রথম থেকে শেষ পর্যন্ত একটানা চললে এক রোগী ER-এ এসে PAMS ward-এ admit হওয়া পর্যন্ত পুরো flow test হবে।

---

## Part 0 — Pre-test setup

### 0.1 Migration apply আছে কিনা check

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 0.1.1 | SQL: `SELECT TOP 5 * FROM __EFMigrationsHistory ORDER BY MigrationId DESC` | `20260511102138_AddLevelToTriageCategory` shobcheye upore | ☐ |
| 0.1.2 | SQL: `SELECT name FROM sys.tables WHERE name LIKE 'emerg_%'` | কমপক্ষে `emerg_arrivals`, `emerg_bays`, `emerg_triage_assessments`, `emerg_bay_assignments`, `emerg_admits`, `emerg_ambulances`, `emerg_ambulance_calls`, `emerg_triage_categories` table থাকবে | ☐ |
| 0.1.3 | SQL: `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='emerg_triage_categories'` | `Level` column থাকবে (int, nullable) | ☐ |

### 0.2 App login

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 0.2.1 | Browser → `https://localhost:xxxx/` | Login page | ☐ |
| 0.2.2 | `admin` / `HMSapp@12345` → **Login** click | Dashboard load | ☐ |
| 0.2.3 | Sidebar → **EMERG** module visible | EMERG menu খুলবে | ☐ |

---

## Part 1 — Seed Master Data (একবার, sequence wise)

📍 URL: `/EMERG/SeedEmergency/Index`

Seed page-এ 13 ta button সিরিয়ালে click করতে হবে — প্রতিটা step আগেরটার উপর depend করে।

| # | Button | Expected Toast | DB check |
|---|--------|----------------|----------|
| 1.0.1 | **1. Seed Ambulance** | "Ambulance seed complete — N inserted" | `SELECT COUNT(*) FROM emerg_ambulances` ≥ 3 |
| 1.0.2 | **2. Seed Bays** | "Bay seed complete — N inserted" | `SELECT COUNT(*) FROM emerg_bays` ≥ 10 |
| 1.0.3 | **3. Seed Triage Categories** | "Triage Category seed complete — 5 inserted" *(or "5 updated with ESI Level" if rerun after migration)* | নিচে 1.1 দেখো |
| 1.0.4 | **4. Seed Patient Arrivals** | "Patient Arrival seed complete — N inserted" | `SELECT COUNT(*) FROM emerg_arrivals` ≥ 10 |
| 1.0.5 | **5. Seed Triage Assessments** | "Triage Assessment seed complete — N inserted" | `SELECT COUNT(*) FROM emerg_triage_assessments` ≥ 10 |
| 1.0.6 | **6. Seed Emergency Patients** | success toast | `SELECT COUNT(*) FROM emerg_patients` ≥ 5 |
| 1.0.7 | **7. Seed ED Orders** | success toast | `SELECT COUNT(*) FROM emerg_ed_orders` ≥ 10 |
| 1.0.8 | **8. Seed Reassessment** | success toast | `SELECT COUNT(*) FROM emerg_reassessments` ≥ 5 |
| 1.0.9 | **9. Seed Disposition** | success toast | `SELECT COUNT(*) FROM emerg_dispositions` ≥ 5 |
| 1.0.10 | **10. Seed Emergency Admit** | success toast | `SELECT COUNT(*) FROM emerg_admits` ≥ 3 |
| 1.0.11 | **11. Seed Code Blue** | success toast | `SELECT COUNT(*) FROM emerg_code_blues` ≥ 2 |
| 1.0.12 | **12. Seed Ambulance Dispatch** | success toast | `SELECT COUNT(*) FROM emerg_ambulance_calls` ≥ 3 |
| 1.0.13 | **13. Seed Mass Casualty** | success toast | `SELECT COUNT(*) FROM emerg_mass_casualties` ≥ 1 |

### 1.1 Triage Categories — post-seed verification (CRITICAL)

📍 URL: `/EMERG/TriageCategory/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 1.1.1 | Page open | **শুধু 5 ta row** দেখাবে: Immediate, Emergent, Urgent, Less Urgent, Non-Urgent | ☐ |
| 1.1.2 | SQL: `SELECT Name, Level, TimeToTreat FROM emerg_triage_categories WHERE IsDeleted=0 ORDER BY Level` | নিচের table-এর match | ☐ |

**Expected SQL result (exact):**

| Name | Level | TimeToTreat |
|---|---|---|
| Immediate | 1 | 0 |
| Emergent | 2 | 10 |
| Urgent | 3 | 30 |
| Less Urgent | 4 | 60 |
| Non-Urgent | 5 | 120 |

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 1.1.3 | SQL: `SELECT COUNT(*) FROM emerg_triage_categories WHERE Name IN ('Critical Trauma','Severe Bleeding','Cardiac Arrest','Fractures','Minor Injuries')` | **0** (migration delete করেছে) | ☐ |
| 1.1.4 | SQL: `SELECT COUNT(*) FROM emerg_triage_categories WHERE Level IS NULL` | **0** (সব row-এ Level set) | ☐ |
| 1.1.5 | কোনো row → **Edit** → Name change ("Immediate" → "Resuscitation") → **Save** | row update হবে; Level=1 untouched থাকবে | ☐ |
| 1.1.6 | Edit করা row সব ESI dropdown-এ "ESI-1 Resuscitation" দেখা যাবে (Patient Arrival, Triage, Bay Assignment, Reassessment) | DB-driven verification | ☐ |
| 1.1.7 | Edit করা row revert ("Resuscitation" → "Immediate") → **Save** | normal state-এ ফিরবে | ☐ |

### 1.2 Bays — post-seed verification

📍 URL: `/EMERG/BayAssignment/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 1.2.1 | Page open | Bay grid + KPI cards (Total/Occupied/Available/Cleaning) | ☐ |
| 1.2.2 | SQL: `SELECT Code, ZoneType, Status FROM emerg_bays WHERE IsDeleted=0 ORDER BY SortOrder` | Resus-1/2, Trauma-1/2, Med-1..6, OBS-1/2 দেখা যাবে | ☐ |
| 1.2.3 | কোনো available bay → **Edit Bay** → ZoneType change → **Save** | toast, list update | ☐ |
| 1.2.4 | Duplicate Code add try (1.2.2-এর কোনো code reuse) | "Code already exists" error | ☐ |

### 1.3 Ambulances — post-seed verification

📍 URL: `/EMERG/Ambulance/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 1.3.1 | Page open | 3+ ambulance row, vehicle/driver/phone visible | ☐ |
| 1.3.2 | SQL: `SELECT VehicleNo, Type, Status FROM emerg_ambulances WHERE IsDeleted=0` | seed-এ added all rows | ☐ |
| 1.3.3 | কোনো row → **Edit** → Status change | toast, update | ☐ |

---

## Part 2 — Patient Arrival (ER reception)

### 2.0 DB-driven ESI dropdown verification (NEW)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.0.1 | Patient Arrival page open → top **Triage filter** dropdown inspect | "All ESI Levels" + 5 ta option: "ESI-1 Immediate", "ESI-2 Emergent", "ESI-3 Urgent", "ESI-4 Less Urgent", "ESI-5 Non-Urgent" | ☐ |
| 2.0.2 | DevTools (F12) → Network → "PatientArrival/Index" response inspect → `<select name="esi">` block | Source: looped from DB; **hard-coded option নেই** | ☐ |
| 2.0.3 | DB-এ একটা label change: `UPDATE emerg_triage_categories SET Name='URGENT-X' WHERE Level=3` | অপেক্ষা না করে browser refresh → dropdown-এ "ESI-3 URGENT-X" দেখা যাবে (সব 4 page-এ) | ☐ |
| 2.0.4 | Revert: `UPDATE emerg_triage_categories SET Name='Urgent' WHERE Level=3` | normal হবে | ☐ |

### 2.1 New patient arrival (walk-in)

📍 URL: `/EMERG/PatientArrival/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.1.1 | EMERG → **Patient Arrival** open | Today's arrivals list + 4 KPI cards (Arrivals/Ambulance/Awaiting/**SLA Breached**/Avg Reg) | ☐ |
| 2.1.2 | **+ Register Arrival** button click | Register modal open | ☐ |
| 2.1.3 | Mobile field-এ unknown number `01911111111` লেখো → tab out | "Not found" message, name field clear থাকবে | ☐ |
| 2.1.4 | ESI Level dropdown click | 5 ta DB-driven option, "—" placeholder | ☐ |
| 2.1.5 | FirstName=`Rahim`, LastName=`Uddin`, Mobile=`01911111111`, Gender=`Male`, Age=`45`, ArrivalMode=`Walk-in`, Complaint=`Chest pain`, ESI=`ESI-2 Emergent`, IsMlc=off, IsResus=off | Form filled | ☐ |
| 2.1.6 | **Save / Register** click | Success toast → redirect to **Triage Assessment** page (ESI≠1 and isResus=false) | ☐ |
| 2.1.7 | **DB check 1:** `SELECT TOP 1 * FROM pcare_patients ORDER BY Created DESC` | নতুন Rahim row, PatientID auto-generated | ☐ |
| 2.1.8 | **DB check 2:** `SELECT TOP 1 ArrivalNumber, Status, EsiLevel, ChiefComplaint, IsResus FROM emerg_arrivals ORDER BY Created DESC` | Status=`Awaiting Triage`, **EsiLevel=2** | ☐ |

### 2.2 Existing patient lookup by mobile

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.2.1 | Patient Arrival → **+ Register Arrival** আবার click | Modal open | ☐ |
| 2.2.2 | Mobile field-এ আগের নম্বর `01911111111` → tab out | Name auto-fill হবে (Rahim Uddin), age fill হবে | ☐ |
| 2.2.3 | ArrivalMode=`Ambulance`, Complaint=`Follow-up dizziness`, ESI=`ESI-3 Urgent` → **Save** | Toast, redirect to Triage page | ☐ |
| 2.2.4 | **DB check:** `SELECT COUNT(*) FROM emerg_arrivals WHERE PatientId=(SELECT Id FROM pcare_patients WHERE Mobile='01911111111')` | 2 (একই patient-এর ২টা arrival) | ☐ |

### 2.3 Resus flow (ESI 1)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.3.1 | **+ Register Arrival** | Modal open | ☐ |
| 2.3.2 | নতুন patient `Karim Ali`, ArrivalMode=`Ambulance`, IsResus=**ON** → **Save** | Redirect হবে **CodeBlue** page-এ (resus shortcut) | ☐ |
| 2.3.3 | **DB check:** `SELECT Status, EsiLevel, IsResus FROM emerg_arrivals WHERE PatientId=(SELECT Id FROM pcare_patients WHERE FirstName='Karim' AND LastName='Ali')` | Status=`In Treatment`, ESI auto-set=1, IsResus=1 | ☐ |

### 2.4 Edit existing arrival via modal

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.4.1 | Arrival list-এ Rahim-এর row → **Edit** action | Edit modal open, ESI dropdown **DB-driven** (5 option) | ☐ |
| 2.4.2 | ESI change ESI-2 → ESI-3, Notes লেখো → **Save** | toast, row update | ☐ |
| 2.4.3 | DB check: `SELECT EsiLevel FROM emerg_arrivals WHERE ArrivalNumber='<Rahim_an>'` | 3 | ☐ |
| 2.4.4 | আবার Edit → ESI ফিরিয়ে নাও ESI-2 → Save | row revert | ☐ |

### 2.5 SLA breach detection (NEW)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 2.5.1 | Manually backdate একটা ESI-2 arrival: `UPDATE emerg_arrivals SET ArrivalTime=DATEADD(MINUTE,-15,GETDATE()) WHERE ArrivalNumber='<Rahim_an>' AND Status='Awaiting Triage'` | (ESI-2 SLA = 10 min, এখন 15 min wait) | ☐ |
| 2.5.2 | Patient Arrival page refresh | **SLA Breached** KPI card-এর count বাড়বে; card-এর border red হবে | ☐ |
| 2.5.3 | Rahim-এর row-এ ArrivalNumber-এর পাশে **লাল "SLA" badge** দেখা যাবে | row-level alert | ☐ |
| 2.5.4 | Triage সম্পন্ন করো (Part 3) → Status="In Treatment" করো | SLA badge চলে যাবে (status condition met) | ☐ |
| 2.5.5 | SLA Breached count আবার 0-এ ফিরে যাবে (যদি অন্য breach না থাকে) | KPI green | ☐ |

---

## Part 3 — Triage Assessment

📍 URL: `/EMERG/TriageAssessment/Index?arrivalId={id}`

(Part 2.1-এর Rahim arrival ব্যবহার করো)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 3.1 | Patient Arrival list-এ Rahim-এর row-এ **Triage** action click (অথবা auto-redirect) | Triage page load, arrival info pre-filled | ☐ |
| 3.2 | Top filter strip-এ **ESI Level** dropdown click | "All Levels" + 5 ta DB-driven option | ☐ |
| 3.3 | KPI cards দেখাবে: "ESI-1 Today", "ESI-2 Today" etc. | counts populated from DB | ☐ |
| 3.4 | **+ New Triage** modal-এ ESI Level dropdown click | 5 ta DB-driven option | ☐ |
| 3.5 | Patient Name=`Rahim Uddin`, Complaint=`Chest pain`, ESI=`ESI-2 Emergent`, TriageCategory=`Emergent`, Pain=`8`, TriagedBy=`Nurse Sumi` | Form filled | ☐ |
| 3.6 | Vitals input — BP=`160/100`, Pulse=`110`, SpO2=`94`, Temp=`98.6`, RR=`22` | Vitals enter হবে | ☐ |
| 3.7 | **Save Triage** click | Toast: "Triage {token} saved", redirect হবে **BayAssignment** page-এ (ESI=2 → Bay) | ☐ |
| 3.8 | **DB check 1:** `SELECT TOP 1 TokenNumber, EsiLevel, PainScore, Status FROM emerg_triage_assessments ORDER BY Created DESC` | TokenNumber generated, ESI=2 | ☐ |
| 3.9 | **DB check 2:** vitals saved (table name — check via `SELECT name FROM sys.tables WHERE name LIKE '%triage%vital%' OR name LIKE '%triage%signs%'`) → ৫ row per assessment | ৫ row | ☐ |
| 3.10 | Top filter dropdown-এ "ESI-2 Emergent" select → **Filter** | শুধু ESI=2 row দেখাবে | ☐ |

---

## Part 4 — Bay Assignment

📍 URL: `/EMERG/BayAssignment/Index?arrivalId={id}`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 4.1 | BayAssignment page-এ available bay list দেখাও | seed-এর bay সবগুলো দেখা যাবে, Status badge সহ | ☐ |
| 4.2 | কোনো available bay (যেমন `MED-2`) → **Assign** click | Assign modal খুলবে, arrival info pre-filled | ☐ |
| 4.3 | Assign modal-এ **ESI Level** dropdown click | 5 ta DB-driven option ("ESI-1 — Immediate" format) | ☐ |
| 4.4 | Doctor=কোনো একজন select, ESI=ESI-2 → **Assign** click | Toast, redirect to **Emergency Patient** central screen | ☐ |
| 4.5 | **DB check:** `SELECT TOP 1 BayId, EmergencyArrivalId, EsiLevel, AssignedAt, VacatedAt FROM emerg_bay_assignments ORDER BY Created DESC` | VacatedAt=NULL (active), EsiLevel=2 | ☐ |
| 4.6 | Bay grid-এ ফিরে যাও — `MED-2` এখন **Occupied** দেখাবে | Color/badge change | ☐ |

### 4.x Bay actions

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 4.x.1 | অন্য available bay → **Set Out of Service**, reason=`Cleaning` | Bay status=Out of Service | ☐ |
| 4.x.2 | একই bay → **Restore** | Bay Available-এ ফিরবে | ☐ |
| 4.x.3 | Occupied bay (`MED-2`) → **Edit Assignment** click → ESI dropdown verify | 5 ta DB-driven option দেখা যাবে | ☐ |
| 4.x.4 | Occupied bay (`MED-2`) → **Vacate** click | Bay free, assignment-এ VacatedAt fill হবে | ☐ |

(নোট: Vacate test-এর পরে আবার Bay assign করে নাও পরবর্তী step-এর জন্য, না হলে EmergencyPatient screen orphan হবে)

---

## Part 5 — Emergency Patient (central treatment screen)

📍 URL: `/EMERG/EmergencyPatient/Index?arrivalId={id}` (auto-redirect পরে)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 5.1 | Page load — patient name, MRN, ESI, bay, complaint header-এ দেখাবে | All info aggregated | ☐ |
| 5.2 | Triage vitals section visible | Part 3-এর vitals দেখা যাবে | ☐ |

---

## Part 6 — ED Orders

📍 URL: `/EMERG/EdOrders/Index?arrivalId={id}`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 6.1 | Sidebar EMERG → **ED Orders** | Order list page | ☐ |
| 6.2 | **+ Add Order** | Modal open | ☐ |
| 6.3 | Type=`Medication`, Detail=`Aspirin 300mg PO`, Priority=`STAT` → **Save** | Order list-এ Pending status-এ row | ☐ |
| 6.4 | আরও add: Type=`Lab` (CBC), Type=`Imaging` (Chest X-ray) | ৩টা order pending | ☐ |
| 6.5 | প্রথম order → **Mark Completed** | Status=Completed, CompletedAt fill | ☐ |
| 6.6 | **DB check:** ed_orders table (`SELECT name FROM sys.tables WHERE name LIKE 'emerg_ed_orders%' OR name LIKE 'emerg_orders%'`) → ৩ row, একটা Completed | OK | ☐ |

---

## Part 7 — Reassessment

📍 URL: `/EMERG/Reassessment/Index?arrivalId={id}`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 7.1 | **New ESI Level** dropdown click | 5 ta DB-driven option ("1 — Immediate" format) | ☐ |
| 7.2 | DB-driven verify: dropdown options table-এর `Name` ব্যবহার করছে কিনা | "1 — Immediate", "2 — Emergent" ... দেখা যাবে | ☐ |
| 7.3 | New ESI=`3`, TriggerReason=`Routine`, Notes=`Pain reducing` → **Save** | Toast, row added | ☐ |
| 7.4 | আরও ১টা reassessment add — New ESI=`2` (escalation) | timeline-এ ২টা entry; **redirect to BayAssignment** (escalation logic) | ☐ |
| 7.5 | DB check: `SELECT OriginalEsi, NewEsi, TriggerReason FROM emerg_reassessments ORDER BY Created DESC` | proper ESI mapping | ☐ |
| 7.6 | New ESI=`1` reassessment add | redirect to **CodeBlue** page (acuity escalation logic) | ☐ |

---

## Part 8 — Code Blue (যদি ঘটে)

📍 URL: `/EMERG/CodeBlue/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 8.1 | EMERG → **Code Blue** | Active codes list page | ☐ |
| 8.2 | **+ Activate Code Blue** | Modal open, arrival select | ☐ |
| 8.3 | Activate → event timeline open | Code row created | ☐ |
| 8.4 | Event add: `CPR Started` → Save | timeline-এ event দেখাবে | ☐ |
| 8.5 | Event add: `ROSC` → **End Code** | Code closed, EndedAt set | ☐ |

---

## Part 9 — ED Disposition (ER exit decision)

📍 URL: `/EMERG/EdDisposition/Index?arrivalId={id}`

এটাই decision point — Discharge / Admit / Refer / Death।

### 9.1 Discharge path (Rahim case) — যদি stable হয়

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 9.1.1 | **+ Add Disposition** click | Modal open | ☐ |
| 9.1.2 | Type=`Discharged`, Instructions=`Bed rest, follow-up 3 days`, Diagnosis=`Hypertensive urgency` → **Save** | Toast, arrival status=`Dispositioned`, bay auto-released | ☐ |
| 9.1.3 | **DB check 1:** `SELECT TOP 1 DispositionType, DecidedAt FROM emerg_dispositions ORDER BY Created DESC` | Discharged | ☐ |
| 9.1.4 | **DB check 2:** `SELECT VacatedAt FROM emerg_bay_assignments WHERE EmergencyArrivalId=X` | NOT NULL | ☐ |

### 9.2 Admit path (নতুন test patient দিয়ে — Part 2 থেকে নতুন arrival চালু করো)

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 9.2.1 | নতুন patient `Salma Akhter`, ESI=2 register → triage → bay assign করো (Part 2-4 follow করো) | EmergencyPatient screen-এ আসবে | ☐ |
| 9.2.2 | Disposition page → Type=**Admitted**, Diagnosis=`Acute MI` → **Save** | Toast, redirect হবে **EmergencyAdmit** page-এ (বা handoff trigger) | ☐ |
| 9.2.3 | **DB check:** `SELECT DispositionType FROM emerg_dispositions WHERE EmergencyArrivalId=X` | Admitted | ☐ |

---

## Part 10 — ER → PAMS Handoff (Emergency Admit)

📍 URL: `/EMERG/EmergencyAdmit/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 10.1 | EMERG → **Emergency Admit** | Pending list-এ Salma-এর arrival দেখাবে | ☐ |
| 10.2 | Salma-এর row → **Create Admit** button → form fill | AdmittingDept=`Cardiology`, AdmittingDoctor=select, ProvisionalDx=`Acute MI`, BedType=`ICU`, Urgency=`STAT` | ☐ |
| 10.3 | **Save** click | Toast, row Recent list-এ চলে যাবে | ☐ |
| 10.4 | **DB check 1:** `SELECT TOP 1 EmergencyArrivalId, AdmittingDoctorId FROM emerg_admits ORDER BY Created DESC` | row আসবে | ☐ |
| 10.5 | **DB check 2 (PAMS cross-write):** `SELECT TOP 1 Source, EmergencyArrivalId, Status, PatientId FROM pams_admission_requests ORDER BY Created DESC` | Source=`ED`, EmergencyArrivalId same, Status=`Approved`, PatientId=Salma | ☐ |
| 10.6 | Recent list-এ Salma-এর row → **Open in PAMS** button click | Redirect to `/PAMS/EmergencyAdmissions/Index?arrivalId=...` | ☐ |

---

## Part 11 — PAMS Pickup (ward-এ admit)

📍 URL: `/PAMS/EmergencyAdmissions/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 11.1 | PAMS → **Emergency Admissions** | List-এ Salma-এর row দেখাবে (Source=ED) | ☐ |
| 11.2 | Salma-এর row → **Process / Admit** click | Admission workup page open | ☐ |
| 11.3 | Bed allocation → ICU bed select → **Allocate** | Bed allocated, toast | ☐ |
| 11.4 | Checklist items skip/complete (ER fast-track) → **Finalize Admission** | Patient admitted, status=Admitted | ☐ |
| 11.5 | **DB check 1:** `SELECT TOP 1 AdmissionNo, Status FROM pcare_patient_admissions ORDER BY Created DESC` | নতুন admission row, AdmissionNo generated | ☐ |
| 11.6 | **DB check 2:** `SELECT * FROM pams_bed_allocations WHERE AdmissionId=X` | bed allocation row | ☐ |
| 11.7 | **DB check 3:** `SELECT Status FROM emerg_arrivals WHERE Id=X` | Status=`AdmittedFromED` (অথবা closed-equivalent) | ☐ |

---

## Part 12 — Dashboard / Census / Reports

### 12.1 Dashboard

📍 URL: `/EMERG/EmergencyDashboard/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 12.1.1 | EMERG → **Dashboard** | live counts দেখাবে — today's arrivals, triage by level, bay occupancy, active codes | ☐ |
| 12.1.2 | Numbers reasonable কিনা manual gun ের সাথে cross-check করো | ✓ | ☐ |

### 12.2 Census (live ER load)

📍 URL: `/EMERG/EmergencyCensus/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 12.2.1 | EMERG → **Census** | Current ER patients (not yet discharged/admitted) | ☐ |
| 12.2.2 | Salma admit হয়ে যাওয়ার পর census-এ আর নেই, কিন্তু Rahim discharged-ও নেই (যদি active থাকে) | ✓ | ☐ |

### 12.3 Reports

📍 URL: `/EMERG/EmergencyReports/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 12.3.1 | Reports page open | Filter UI + report list | ☐ |
| 12.3.2 | Today's triage distribution report run | ESI 1-5 breakdown bar/pie | ☐ |

---

## Part 13 — Negative / Edge cases

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 13.1 | Patient Arrival modal-এ ArrivalMode খালি রেখে **Save** | Error toast: "Arrival mode is required" | ☐ |
| 13.2 | নতুন patient হিসেবে FirstName খালি রেখে save | Error: "Patient first name is required" | ☐ |
| 13.3 | Triage modal-এ Patient name খালি → save | Error: "Patient name is required" | ☐ |
| 13.4 | একই Bay code দিয়ে দ্বিতীয়বার Bay add | Duplicate-check error (IsCodeExists) | ☐ |
| 13.5 | Occupied bay-কে নতুন patient-এ আবার assign | Block হবে / Active assignment-এ filter-out | ☐ |
| 13.6 | Disposition=Admitted করার পরে আবার Disposition add | Block / warning | ☐ |
| 13.7 | EmergencyAdmit row পড়ার পরে PAMS-এ Source filter `ED` করে list | শুধু ER-এ-আসা admission দেখা যাবে | ☐ |
| 13.8 | একটা ESI category soft-delete: `UPDATE emerg_triage_categories SET IsDeleted=1 WHERE Level=4` | Patient Arrival dropdown-এ ESI-4 আর দেখাবে না (filter `IsActive && !IsDeleted`) | ☐ |
| 13.9 | Revert: `UPDATE emerg_triage_categories SET IsDeleted=0 WHERE Level=4` | dropdown-এ ESI-4 আবার আসবে | ☐ |
| 13.10 | একটা ESI category IsActive=0: `UPDATE emerg_triage_categories SET IsActive=0 WHERE Level=5` | ESI-5 dropdown-এ hide হবে | ☐ |
| 13.11 | Revert: `UPDATE emerg_triage_categories SET IsActive=1 WHERE Level=5` | ESI-5 আবার আসবে | ☐ |

---

## Part 14 — Final integrity check

| # | Query | Expected | Pass |
|---|-------|----------|------|
| 14.1 | `SELECT COUNT(*) FROM emerg_arrivals WHERE IsDeleted=0` | Test-এ যতগুলো arrival বানিয়েছ, ততগুলো | ☐ |
| 14.2 | `SELECT a.ArrivalNumber, p.FirstName, a.Status FROM emerg_arrivals a JOIN pcare_patients p ON a.PatientId=p.Id WHERE a.IsDeleted=0 ORDER BY a.Created DESC` | প্রতি arrival-এর সাথে patient correctly linked | ☐ |
| 14.3 | `SELECT ad.Id, ar.ArrivalNumber, pr.Status AS PamsStatus FROM emerg_admits ad JOIN emerg_arrivals ar ON ad.EmergencyArrivalId=ar.Id LEFT JOIN pams_admission_requests pr ON pr.EmergencyArrivalId=ar.Id WHERE ad.IsDeleted=0` | প্রতি emerg_admit-এর জন্য pams_admission_requests row পাওয়া যাবে (Source=ED) | ☐ |
| 14.4 | `SELECT COUNT(*) FROM emerg_bay_assignments WHERE VacatedAt IS NULL AND IsDeleted=0` | শুধু currently occupied bay-গুলো count | ☐ |
| 14.5 | App log-এ কোনো unhandled exception নেই (Serilog file/console check) | clean | ☐ |

---

## Part 15 — DB-driven ESI dropdown coverage (NEW)

8 ta dropdown-এ একই DB source আছে কিনা single test।

| # | Page / URL | Dropdown location | Expected option count | Pass |
|---|---|---|---|---|
| 15.1 | `/EMERG/PatientArrival/Index` | Top filter "Triage" | 5 + "All ESI Levels" | ☐ |
| 15.2 | `/EMERG/PatientArrival/Index` | Register modal "ESI Level (initial)" | 5 + "—" | ☐ |
| 15.3 | `/EMERG/PatientArrival/Index` | Edit modal "ESI Level" | 5 + "—" | ☐ |
| 15.4 | `/EMERG/TriageAssessment/Index` | Top filter "ESI Level" | 5 + "All Levels" | ☐ |
| 15.5 | `/EMERG/TriageAssessment/Index` | New Triage modal "ESI Level" | 5 + "—" | ☐ |
| 15.6 | `/EMERG/BayAssignment/Index` | Assign modal "ESI Level" | 5 + "— Select —" | ☐ |
| 15.7 | `/EMERG/BayAssignment/Index` | Edit modal "ESI Level" | 5 + "—" | ☐ |
| 15.8 | `/EMERG/Reassessment/Index?arrivalId=<id>` | New Reassessment "New ESI Level *" | 5 + "—" | ☐ |

**Single-source test:**

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 15.9 | DB-এ ESI-3 name change: `UPDATE emerg_triage_categories SET Name='URGENT-TEST' WHERE Level=3` | কোনো deploy/rebuild ছাড়াই, browser refresh → **সব 8টা dropdown** "ESI-3 URGENT-TEST" দেখাবে | ☐ |
| 15.10 | Revert: `UPDATE emerg_triage_categories SET Name='Urgent' WHERE Level=3` | সব dropdown normal-এ ফিরে যাবে | ☐ |
| 15.11 | Browser DevTools (F12) → View Source → কোনো page-এ search `>ESI-1 Immediate<` | hard-coded option **0 places** পাওয়া যাবে; সব loop থেকে | ☐ |

---

## Part 16 — SLA Breach Tracking (NEW)

📍 URL: `/EMERG/PatientArrival/Index`

| # | Action | Expected | Pass |
|---|--------|----------|------|
| 16.1 | Page open — KPI strip-এ **SLA Breached** card visible | Total 5 KPI cards (Arrivals, Ambulance, Awaiting, SLA Breached, Avg Reg Time) | ☐ |
| 16.2 | Initial state — সব patient fresh, no breach | SLA Breached = 0, card border **green**, icon ✓ "on time" | ☐ |
| 16.3 | Manually backdate an ESI-2 arrival: `UPDATE emerg_arrivals SET ArrivalTime=DATEADD(MINUTE,-15,GETDATE()) WHERE Status='Awaiting Triage' AND EsiLevel=2 AND IsDeleted=0` (1 row affected) | (ESI-2 SLA = 10 min) | ☐ |
| 16.4 | Browser refresh | SLA Breached count = 1, card border **red**, icon ⚠ "wait > target" | ☐ |
| 16.5 | Same arrival's row-এ ArrivalNumber-এর পাশে red **"SLA" badge** দেখা যাবে | row-level warning | ☐ |
| 16.6 | Triage সম্পন্ন করো → Status=`In Treatment` | SLA badge চলে যাবে; KPI count কমবে | ☐ |
| 16.7 | Backdate ESI-3 arrival 35 min: `UPDATE emerg_arrivals SET ArrivalTime=DATEADD(MINUTE,-35,GETDATE()) WHERE Status='Awaiting Triage' AND EsiLevel=3 AND IsDeleted=0` (ESI-3 SLA=30 min) | breach detected | ☐ |
| 16.8 | Backdate ESI-5 arrival 100 min (ESI-5 SLA=120 min) | NOT breach (still within SLA) | ☐ |
| 16.9 | TimeToTreat alter: `UPDATE emerg_triage_categories SET TimeToTreat='5' WHERE Level=3` (now ESI-3 SLA=5 min) | Refresh → এমন সব ESI-3 patient যাদের wait > 5 min ছিল, এখন breach হিসাবে দেখাবে | ☐ |
| 16.10 | Revert: `UPDATE emerg_triage_categories SET TimeToTreat='30' WHERE Level=3` | normal-এ ফিরবে | ☐ |

---

## Bug report template

Step fail হলে নিচের format-এ note করো:

```
Step: 4.3 (BayAssignment → Assign click)
Expected: Redirect to EmergencyPatient page
Actual: 500 error / Toast: "Bay already assigned"
Browser: Chrome 120
Time: 2026-05-11 14:23
Screenshot/log: <attach>
SQL state at time of failure:
  SELECT ... FROM emerg_bay_assignments WHERE EmergencyArrivalId='...'
```

---

## Related docs

- [EMERG-USER-FLOW.md](EMERG-USER-FLOW.md) — full module flow (Bangla)
- [BRANCH-701-DB-DESIGN.md](BRANCH-701-DB-DESIGN.md) — DB schema design
- [../PAMS/PAMS-USER-FLOW.md](../PAMS/PAMS-USER-FLOW.md) — PAMS pickup side
- [../PAMS/PAMS-ADMISSION-SOURCES.md](../PAMS/PAMS-ADMISSION-SOURCES.md) — `Source=ED` reference
