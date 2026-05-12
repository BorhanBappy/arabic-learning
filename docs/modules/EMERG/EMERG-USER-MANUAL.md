# Emergency Department — User Manual

**Module:** EMERG (Emergency / ER)
**Audience:** ER Reception, Triage Nurse, Charge Nurse, ER Doctor, Admission Officer
**Updated:** 2026-05-12

---

## 1. কে কী করেন (Role responsibilities)

| Role | Primary screens | Main task |
|------|-----------------|-----------|
| **ER Reception** | Patient Arrival | প্রতিটা রোগী এসেই register করেন |
| **Triage Nurse** | Triage Assessment | Vitals + ESI level দেন |
| **Charge Nurse** | Bay Assignment, Waiting Room | Bay বরাদ্দ করেন, queue দেখেন |
| **ER Doctor** | Emergency Patient, ED Orders, Reassessment, Disposition, Code Blue | Examine, order, decision |
| **Admission Officer** | Emergency Admit | Admit হলে PAMS-এ handoff |
| **Ambulance Dispatcher** | Ambulance | Call নেন, dispatch করেন |
| **Admin** | Triage Category, Ambulance, Seed Emergency | Master data setup |

---

## 2. Patient flow — এক নজরে

```
Patient Arrival (Register)
        │
        ▼
ESI কত? ────── 1 (Resus) ────► Bay Assignment ────► Code Blue (auto)
        │                          │                      │
        │                          │ bay save             │ CPR done
        │                          ▼                      ▼
        ├── 2 ────────► Triage ──► Bay Assignment       ED Disposition
        │
        ├── 3 (vitals abnormal) ──► Triage ──► Bay Assignment
        │
        └── 3 normal / 4 / 5 ────► Triage ──► Waiting Room ──► Bay Assignment
                                                                     │
                                                                     ▼
                                                              Emergency Patient
                                                                     │
                                                                     ▼
                                                          ED Orders + Reassessment
                                                                     │
                                                                     ▼
                                                              ED Disposition
                                                                     │
                                              ┌──────────┬───────────┼───────────┬──────────┐
                                              ▼          ▼           ▼           ▼          ▼
                                         Discharge   Admit       Transfer      LAMA       Death
                                                       │
                                                       ▼
                                                  PAMS handoff
```

**মূলকথা:** রোগীর তথ্য (নাম, MR#, বয়স, লিঙ্গ, complaint) **শুধু Patient Arrival-এ একবার entry হয়** — পরের সব screen-এ patient header banner হিসেবে auto দেখাবে। কোথাও আবার type করতে হবে না।

---

## 3. Master setup (একবার করতে হবে)

### 3.1 Triage Category
**URL:** `/EMERG/TriageCategory`
**কে:** Admin
**কাজ:** ESI Level 1-5 master record (Resuscitation, Emergent, Urgent, Less Urgent, Non-Urgent)

### 3.2 Bay (ER bed)
**URL:** `/EMERG/BayAssignment` → "Add Bay" button
**কে:** Admin
**কাজ:** প্রতিটা ER bay/cubicle এর Code, Zone (Resus/Trauma/Medical/Observation), Status

### 3.3 Ambulance
**URL:** `/EMERG/Ambulance`
**কে:** Admin
**কাজ:** হাসপাতালের ambulance fleet register

### 3.4 Seed Data (শুধু demo/testing)
**URL:** `/EMERG/SeedEmergency`
**কে:** Developer
**কাজ:** Test data load করার জন্য — production-এ ব্যবহার নয়

---

## 4. দৈনিক operations — step by step

### Step 1 — Patient Arrival (ER Reception)

**URL:** `/EMERG/PatientArrival`

1. উপরে ডানে **"Register Arrival"** button-এ click করুন
2. Modal খুলবে — চারটা section:

   **Section A: Smart Patient Search**
   - Existing রোগী হলে — name/mobile দিয়ে search → auto-fill হবে
   - নতুন রোগী হলে — search empty রাখুন, demographics ম্যানুয়ালি পূরণ করুন

   **Section B: Patient Demographics**
   - First Name (required)
   - Last Name, Mobile, Gender, Age/DOB

   **Section C: Arrival Details**
   - Arrival Mode (required): Walk-in / Ambulance / Transfer / Police
   - ESI Level: 1-5
   - Bay (optional, পরে assign করা যাবে)
   - Attending Doctor (পরের screen-এ pre-fill হবে)
   - Chief Complaint

   **Section D: Special Flags**
   - **MLC / Police Case** — accident/assault হলে check করুন
   - **Activate Resus** — Cardiac arrest/severe trauma হলে check করুন (status auto "In Treatment" হবে, ESI auto 1)

3. **Save** click করুন

**Save করার পর কী হবে — ESI অনুযায়ী auto-redirect:**

| ESI / Flag | Next screen | কারণ |
|-----------|-------------|------|
| Resus checked / ESI-1 | **Bay Assignment** (Resus mode) | জীবন-মরণ — bed আগে |
| ESI-2 | **Triage Assessment** | 10-min SLA |
| ESI-3 / 4 / 5 / null | **Same Patient Arrival page** + "Open Triage" link | Stable, receptionist পরের রোগী register করতে পারবেন |

**Arrival list-এ row-actions:**
- **⋮ → Open Triage** — status `Awaiting Triage` হলে দেখাবে, click করলে Triage modal-এ চলে যাবেন (patient pre-filled)
- **⋮ → Edit / Mark Triaged / In Treatment / Admit / Discharge / Delete**

---

### Step 2A — Triage Assessment (Triage Nurse)

**URL:** `/EMERG/TriageAssessment?arrivalId=...&open=1`
*(Patient Arrival থেকে redirect হলে বা "Open Triage" link click করলে এই URL আসবে)*

**Page open হলে:**
- উপরে **patient banner** — ARR# / Name / MR# / Age/Gender / Chief Complaint / ESI / Mode
- Modal automatically open হয়ে যাবে

**Modal-এ যা দিবেন (patient info **নেই** — banner-এ display হচ্ছে):**

| Field | কী দিবেন |
|-------|---------|
| Chief Complaint | Pre-filled, refine করতে পারেন |
| ESI Level | Vitals enter করার সাথে সাথে auto-suggest হবে; nurse override করতে পারেন |
| Triage Category | Optional (ESI category mapping) |
| Pain Score | 0-10 |
| Triaged By | Nurse name |
| **Vitals** | BP, Pulse, SpO2, Temp, RR — VitalSign master থেকে |

**Save করার পর routing — automatic:**

| Condition | Next screen |
|-----------|-------------|
| ESI = 1 | Bay Assignment (Resus mode) |
| ESI = 2 OR (ESI = 3 + abnormal vitals*) | Bay Assignment |
| ESI = 3 normal / 4 / 5 | Waiting Room |

***Abnormal vitals threshold:** SpO2<95, HR<60 or >110, SBP<100 or >180, RR<12 or >20, Temp<35 or >39, Pain ≥7

> **Note:** যদি কেউ সরাসরি `/EMERG/TriageAssessment` URL-এ যান (no arrivalId), "Quick Triage" button **disabled** থাকবে। Triage শুরু হবে শুধু একটা registered arrival থেকে।

---

### Step 2B — Bay Assignment (Charge Nurse / Doctor)

**URL:** `/EMERG/BayAssignment?arrivalId=...&resus=...`

**Page open হলে:**
- Patient banner উপরে
- Modal automatically open
- যদি Resus mode হয় — উপরে warning banner: "Resus mode" বা "No Resus bay free — using nearest available"

**Modal-এ যা দিবেন:**

| Field | কী দিবেন |
|-------|---------|
| **Bay** (required) | Available bay dropdown — Resus mode হলে Resus zone bay top-এ |
| **ESI Level** | Override করতে পারেন (default: arrival ESI) |
| **Attending Doctor** | Pre-filled arrival থেকে — shift change হলে edit করুন |
| **Assigned By** | Nurse name |

**Save করার পর:**
- **Resus mode (ESI-1)** → Code Blue page — code automatically activate হবে
- **Other** → Emergency Patient (central working screen)

> **Bay Map:** Page-এর উপরের অংশে visual bay map (Resus / Trauma / Medical / Observation zones)। Available bay tile-এ click করেও modal খোলা যায় (floor staff-এর জন্য)।

---

### Step 3 — Waiting Room (ER staff)

**URL:** `/EMERG/WaitingRoom`

- Triaged patients-এর live queue (ESI level ও wait time অনুযায়ী)
- **"Call Next"** click করলে queue-র প্রথম patient → Bay Assignment-এ redirect

---

### Step 4 — Code Blue (CPR team)

**URL:** `/EMERG/CodeBlue?arrivalId=...`

- Resus arrival হলে **automatically activate** হবে — কিছু click করতে হবে না
- Manual activation-ও possible (existing patient-এর জন্য `/EMERG/CodeBlue` direct)
- Events log: CPR Started / Adrenaline Given / Defibrillation / Intubation / ROSC ইত্যাদি timeline-এ record

**Close করার সময়:**
- **Outcome:** Stabilised → ED Disposition-এ redirect
- **Outcome:** Expired → list-এ ফিরে যাবে

---

### Step 5 — Emergency Patient (ER Doctor / Nurse central view)

**URL:** `/EMERG/EmergencyPatient?arrivalId=...`

- এই screen patient-এর **সব EMERG data এক জায়গায়** দেখায়:
  - Triage assessment + vitals
  - Bay assignment
  - ED Orders (lab, imaging, medication)
  - Reassessments
  - Code Blue events (যদি থাকে)
- Doctor এখান থেকে next action choose করেন

---

### Step 6 — ED Orders (ER Doctor)

**URL:** `/EMERG/EdOrders?arrivalId=...`

- Patient banner উপরে
- ডান পাশে action buttons: **Patient** (back to Emergency Patient), **Disposition** (next step)

**নতুন order দেওয়ার সময়:**
- Order Type: Medication / Lab / Imaging / Procedure / IV Fluid / Consult
- Priority: STAT / ASAP / Routine
- Order Detail: free text বা coded
- Status starts as "Pending" / "Ordered" → nurse execute করলে "Completed"

---

### Step 7 — Reassessment (Doctor / Nurse)

**URL:** `/EMERG/Reassessment?arrivalId=...`

- Patient banner উপরে
- ESI level অনুযায়ী প্রতি 1-4 ঘণ্টায় reassess হওয়া উচিত
- Form-এ: New ESI / Trigger Reason / Notes
- **Routing:**
  - New ESI = 1 → Code Blue
  - New ESI = 2 (was 3+) → Bay Assignment
  - Otherwise → same page

---

### Step 8 — ED Disposition (ER Doctor — চূড়ান্ত decision)

**URL:** `/EMERG/EdDisposition?arrivalId=...`

- Patient banner উপরে
- Decision options: **Discharge / AdmitWard / AdmitICU / Transfer / OR / LAMA / Expired / Observe**

**Submit করার পর কী হবে:**

| Decision | Next |
|----------|------|
| **Discharge** | ACARE Invoice page-এ redirect (billing) |
| **AdmitWard / AdmitICU** | Emergency Admit row create + PAMS Emergency Admissions page-এ redirect |
| **LAMA / Expired / Transfer / OR / Observe** | Status update, same page-এ থাকবেন |

**Special fields:**
- LAMA হলে: Reason + Risk Acknowledged checkbox

---

### Step 9 — Emergency Admit (PAMS Handoff)

**URL:** `/EMERG/EmergencyAdmit`

- Disposition-এ "Admit" choose করলে এই row automatically create হয়
- PAMS module patient pickup করে — bed allocation, financial clearance, ward admission

---

## 5. Ambulance Dispatch (Dispatcher)

**URL:** `/EMERG/Ambulance`

**Call lifecycle:**

| Status | Action available | কী হবে |
|--------|------------------|--------|
| Available | **Dispatch** | New call create, ambulance status → Dispatched |
| Dispatched | **Mark On-Scene** | Response time count |
| On-Scene | **Mark Transporting** | ETA count শুরু |
| Transporting | **Mark ED Arrived** | Patient ER-এ পৌঁছাল — Patient Arrival flow শুরু হবে |
| Returning | **Mark At Base** | Ambulance free, ready for next call |

**Other actions:**
- **Notify ED** — pre-alert (STEMI/Stroke team activate)
- **Track** — read-only modal, pickup map + ETA
- **Edit / Delete** — ambulance master record

---

## 6. Mass Casualty (Major incident)

**URL:** `/EMERG/MassCasualty`

- বাস দুর্ঘটনা / fire / riot — একসাথে অনেক রোগী এলে এই incident header create করুন
- Incident-এর সাথে multiple arrivals tag করা যায়

---

## 7. Monitoring screens

### 7.1 Emergency Census
**URL:** `/EMERG/EmergencyCensus`
**কে:** Charge Nurse
**কাজ:** এই মুহূর্তে ER-এ কত রোগী active (Discharged / Death বাদে) — live load

### 7.2 Emergency Dashboard
**URL:** `/EMERG/EmergencyDashboard`
**কে:** ER Manager
**কাজ:** Live KPIs — arrivals, triage distribution, bay occupancy, active codes, in-transit ambulances

### 7.3 Emergency Reports
**URL:** `/EMERG/EmergencyReports`
**কে:** Manager / Admin
**কাজ:** Historical reports — door-to-doctor time, admission rate, ESI distribution, etc.

---

## 8. Common Q&A

**Q: একই রোগীর তথ্য কি অনেক জায়গায় টাইপ করতে হয়?**
A: না। Patient Arrival-এ একবার register-ই যথেষ্ট। তারপর Triage / Bay / Orders / Reassessment / Disposition — সব screen-এ patient banner দেখাবে।

**Q: Triage page সরাসরি খুললে কেন "Quick Triage" button disabled?**
A: Patient info auto-flow-এর জন্য triage শুরু হতে হবে একটা registered arrival থেকে। Patient Arrival page → "Open Triage" link click করুন।

**Q: ESI-1 (Resus) save করলে directly Code Blue কেন আসে না?**
A: User feedback অনুযায়ী — CPR কোথায় হবে সেটা আগে জানা দরকার, তাই Bay assignment আগে। Bay save হলেই Code Blue auto-activate হয়ে page open হবে।

**Q: Resus zone-এ কোনো bay খালি নেই — কী করব?**
A: Bay dropdown তখন **সব available bay** দেখাবে (অন্য zone থেকে), এবং উপরে red warning দেখাবে "No Resus bay free"। Nearest available bay assign করুন, তারপর যত দ্রুত সম্ভব Resus bay vacate করুন।

**Q: Triage save করলাম, Vitals normal কিন্তু Bay-এ গেল কেন?**
A: ESI-2 হলে সরাসরি Bay। ESI-3 হলে যদি কোনো vital abnormal threshold cross করে (e.g. SpO2 < 95), তাহলেও Bay। Otherwise Waiting Room।

**Q: Bay Assignment-এ Doctor field-এ ভুল doctor name আছে — কেন?**
A: এটা Patient Arrival-এ যে Attending Doctor select হয়েছিল সেটা। Shift change হলে এই field edit করে নতুন doctor বসিয়ে save করুন।

**Q: Disposition-এ "Admit" select করলে কী হয়?**
A: Auto-redirect হবে PAMS module-এ (`/PAMS/EmergencyAdmissions/...`) — সেখানে bed allocation, financial clearance, formal admission process হবে। ER-এর কাজ শেষ।

---

## 9. Related documents

- [EMERG-USER-FLOW.md](./EMERG-USER-FLOW.md) — Technical flow with table read/write per step
- [EMERG-MANUAL-TEST.md](./EMERG-MANUAL-TEST.md) — QA test scenarios
- [BRANCH-701-DB-DESIGN.md](./BRANCH-701-DB-DESIGN.md) — Database schema design
- [../PAMS/PAMS-USER-FLOW.md](../PAMS/PAMS-USER-FLOW.md) — Admission handoff continuation
