# Emergency → Admission — Client Demo Presentation Script (Bangla)

**Demo scope:** ER walk-in থেকে শুরু করে IPD admission ও discharge পর্যন্ত পুরো patient journey
**Modules covered:** EMERG (Emergency) → PAMS (Admission)
**Estimated time:** 18–22 minutes live walkthrough
**Audience:** Hospital management / client decision-makers
**Login:** `admin` / `HMSapp@12345`
**Updated:** 2026-05-19

---

## 🎯 Demo এর মূল গল্প (one-liner pitch)

> *"একজন রোগী রাস্তায় accident করে ambulance-এ আসে → ER team তাকে stabilize করে → bill clear হলে doctor admit করার সিদ্ধান্ত নেয় → ward bed allocate হয় → daily care চলে → discharge হয়। পুরো journey-টা একই system-এ, একবার-ই patient info type করতে হয়।"*

এই গল্পটাই আমরা client-কে live দেখাবো। কোথাও থামতে হবে না, কোনো screen-এ ভুল field থাকলে error আসবে না — কারণ আমরা আগে seed run করে রাখবো।

---

## 👥 Multi-role Handoff — কে কোন page-এ কাজ করে (★ design rationale)

EMERG-এর প্রতিটা stage **আলাদা role-এর কাজ**। কেউ এক page-এ বসে পুরো journey চালায় না — তাই system **auto-redirect করে না**। প্রতিটা role তার নিজের page-এ login করে, top picker queue থেকে রোগী select করে, কাজ শেষ করে log-out / অন্য রোগীতে যায়।

| Stage / Page | কে handle করে (Role) | Queue-তে যে status খোঁজে | Handoff signal |
|---|---|---|---|
| **PatientArrival** | Reception clerk | (new arrivals create হয় এখানে) | Arrival row create → Triage queue-তে চলে যায় |
| **TriageAssessment** | Triage nurse | Status = "Awaiting Triage" | ESI assigned → Bay queue-তে চলে যায় |
| **BayAssignment** | Bay coordinator / charge nurse | Status = "Triaged, awaiting bay" | Bay set → Treatment queue-তে চলে যায় |
| **InitialTreatment** | Emergency doctor | Treatment badge = "Pending" | Treatment save → Invoice queue-তে চলে যায় (Doctor "Open Invoice" button click করেন if needed) |
| **EmergencyInvoice** | Billing officer | Invoice status = Draft + Due > 0 | Invoice paid → Disposition page-এ doctor কে signal |
| **EdDisposition** | Emergency doctor | Status = "In Treatment" + invoice = Paid | Decision recorded → handoff to PAMS / Discharge / Transfer |
| **EmergencyAdmissions (PAMS)** | Admission desk | Disposition decision = AdmitWard / AdmitICU | Accept → PAMS admission flow শুরু |

### কেন auto-redirect বন্ধ?

1. **Role boundary respect করতে** — Reception clerk-এর login-এ Triage Assessment menu দেখাবে না (RBAC permission control)। তাই auto-redirect করলে অন্য role-এর page-এ গিয়ে error/permission denial হবে। প্রতিটা role-কে তার নিজের menu থেকে শুরু করতে দিন।
2. **Multi-patient parallelism** — Triage nurse এক রোগী triage করে সাথে সাথে অন্য রোগীতে যাবে। Auto-redirect করলে nurse forced হয়ে অন্য screen-এ চলে যেত — workflow break হতো।
3. **Done/Pending badge handoff** — প্রতিটা page-এর top queue-তে badge দেখে next role বুঝতে পারে "এই রোগীটা আমার কাজের জন্য ready"। Manual + visual handoff, system-driven push না।

### ESI-1 exception (★)

**ESI-1 / Resus tier** = life-threatening case। এখানে seconds matter। তাই এই tier-এ system auto-jump করে:

- **PatientArrival → BayAssignment** (resus flag on) — Reception clerk register করার সাথে সাথে patient direct bay-তে চলে যায়, Triage step skip
- **TriageAssessment ESI-1 → BayAssignment** (যদি triage-এ গিয়ে ESI-1 detect হয়)
- **BayAssignment (resus) → CodeBlue** — Bay assign হলে Code Blue activation page auto-open
- **Reassessment ESI-1 escalation → CodeBlue** (deterioration detect হলে)
- **CodeBlue → EdDisposition** — Code Blue চলার সময় doctor disposition নেয়

অন্য সব ESI (2-5) তে **কোনো auto-redirect নেই**। Save করলে save toast আসে; "Next Action" link দেখায় queue-তে রোগী যায়; পরের role তার menu-এ login করে নিজে handle করে।

### Demo-তে কীভাবে দেখাবেন

প্রতি Act-এর শুরুতে বলবেন: *"এখন আমি **[role name]** হিসেবে login করছি। আমার menu-তে শুধু এই page। আমি top queue-এ দেখি কাকে handle করতে হবে — Done badge যেগুলো সেগুলো বাদ, Pending গুলো আমার কাজ।"*

---

## ⏱️ Timeline (এক নজরে)

| Phase | কী হবে | URL | সময় |
|-------|--------|-----|------|
| **Pre-demo** | Seed চালানো | /EMERG/SeedEmergency + /PAMS/SeedPams | 90 sec |
| **Act 1** | Dashboard tour (seeded data) | /EMERG/EmergencyDashboard | 1 min |
| **Act 2** | Live patient — Arrival | /EMERG/PatientArrival | 2 min |
| **Act 3** | Triage + Bay | /EMERG/TriageAssessment, /EMERG/BayAssignment | 2 min |
| **Act 4** | Initial Treatment + item use | /EMERG/InitialTreatment | 3 min |
| **Act 5** | Invoice finalize + payment | /EMERG/EmergencyInvoice → /ACARE/Invoice | 3 min |
| **Act 6** | Disposition → Admit | /EMERG/EdDisposition | 1 min |
| **Act 7** | PAMS Emergency Admit accept | /PAMS/EmergencyAdmissions | 1 min |
| **Act 8** | Checklist + Bed assign | /PAMS/AdmissionChecklist | 2 min |
| **Act 9** | Active Admission tour | /PAMS/ActiveAdmission | 2 min |
| **Act 10** | Discharge + Final Bill | /PAMS/CurrentInpatients | 2 min |
| **Wrap-up** | Dashboard recap | /PAMS/PamsDashboard | 1 min |

---

## 0. Pre-demo Setup (Demo শুরুর 90 second আগে)

> **এই step client এর সামনে দেখাবেন না — আগে থেকে করে রাখবেন।** এতে দুটো benefit:
> - Dashboard ভরা থাকবে, খালি screen দেখাতে হবে না
> - সব master data ready, কোথাও "no data found" আসবে না

**Step 0.1 — Login**
1. Browser খুলুন → application URL
2. `admin` / `HMSapp@12345`

**Step 0.2 — EMERG seed**
1. URL: `/EMERG/SeedEmergency`
2. উপরে **"Step 15 · ER Store + Fees"** button click — 15টা consumable + Bay/Doctor fee fill হবে
3. তারপর প্রতিটা step (1–14) sequentially click করুন (বা যদি "Seed Everything" button থাকে সেটা click করুন)
4. সব step-এ green badge ✓ আসা চাই

**Step 0.3 — PAMS seed**
1. URL: `/PAMS/SeedPams`
2. **"Seed Everything (PAMS)"** button click
3. Green toast: `PAMS Seed-Everything finished — 21 ok, 0 failed.`

**Step 0.4 — RBAC menu seed (নতুন menu items active করার জন্য)**
1. URL: `/RbacSeed`
2. "Seed All" click

**Step 0.5 — Sanity check (3টা screen test করুন)**

| Screen | কী দেখা উচিত |
|---|---|
| `/EMERG/EmergencyDashboard` | KPI tiles + recent arrivals list ভরা |
| `/PAMS/PamsDashboard` | 6 KPI tiles + 4-journey strip + bed occupancy |
| `/EMERG/EmergencyStore` | 15টা consumable row (Cannula, Saline, Syringe ইত্যাদি) |

✅ সব ঠিক থাকলে demo শুরু করুন। কোনো screen-এ data না দেখলে আবার seed চালান — demo-র সময় seed চালাবেন না।

---

## Act 1 — Dashboard Tour (1 min, client introduction)

**Open করুন:** `/EMERG/EmergencyDashboard`

**Client-কে যা দেখাবেন:**
- "এটা আমাদের ER Manager-এর live dashboard। এই মুহূর্তে কত রোগী আছে, কতগুলো bay free, কত ambulance বাইরে — সব এক জায়গায়।"
- KPI tiles: Active Arrivals, Triage Distribution, Bay Occupancy, Code Blue, Ambulances
- "ESI Level 1-5 হল international triage standard — Level 1 মানে life-threatening, Level 5 মানে non-urgent।"

**বলবেন না:** "এই data fake/seeded" — শুধু "demo data" বলুন।

---

## Act 2 — Patient Arrival (2 min, live entry)

**Open করুন:** `/EMERG/PatientArrival`

**Client-কে narrate করুন:**
> *"ধরুন এখন একজন রোগী এলেন। মোটরসাইকেল accident। Receptionist হিসেবে আমি প্রথম register করবো।"*

**Step-by-step click:**

1. উপরে ডানে **"Register Arrival"** button click
2. Modal খুলবে

3. **Section A: Patient Search** — খালি রাখুন (নতুন রোগী)

4. **Section B: Demographics** — নিচের sample data দিন:
   | Field | Value |
   |---|---|
   | First Name | `Karim` |
   | Last Name | `Hossain` |
   | Mobile | `01712345678` |
   | Gender | `Male` |
   | Age | `35` |

5. **Section C: Arrival Details**
   | Field | Value |
   |---|---|
   | Arrival Mode | `Ambulance` |
   | ESI Level | `2 — Emergent` |
   | Bay | *(খালি রাখুন, পরে assign হবে)* |
   | Attending Doctor | seed-এর যেকোনো doctor — যেমন `Dr. Rahman` |
   | Chief Complaint | `RTA — head injury, semi-conscious` |

6. **Section D: Special Flags**
   - **MLC / Police Case** ✓ check করুন (accident — police case)
   - **Activate Resus** — uncheck (ESI-2, ESI-1 না)

7. **Save** click

**যা হবে:**
- Toast: "Arrival registered"
- Auto-redirect → `/EMERG/TriageAssessment?arrivalId=...&open=1`
- উপরে patient banner: `ARR# / Karim Hossain / Male, 35 / RTA — head injury / ESI-2`

**Client-কে বলবেন:**
> *"দেখুন — patient info একবার-ই type করেছি। এখন থেকে যত screen যাই, এই banner-এ ওনার info auto দেখাবে। আর কোথাও type করতে হবে না।"*

---

## Act 3 — Triage + Bay Assignment (2 min)

### Act 3A — Triage

**Page:** `/EMERG/TriageAssessment?arrivalId=...&open=1` (auto-opened)

Triage modal automatically খুলবে।

**Fill করুন:**
| Field | Value |
|---|---|
| Chief Complaint | pre-filled (refine করার দরকার নেই) |
| Pain Score | `7` |
| Triaged By | `Nurse Salma` |
| **Vitals** |  |
| BP | `90/60` |
| Pulse | `110` |
| SpO2 | `94` |
| Temp | `37.5` |
| RR | `22` |

Vitals enter করার সাথে ESI auto-suggest হবে — যদি ESI-2 না দেখায়, manually `2` দিন।

**Save** click

**যা হবে:** Auto-redirect → `/EMERG/BayAssignment?arrivalId=...`

**Client-কে বলবেন:**
> *"Triage nurse vitals দিল। System দেখল SpO2 94, Pulse 110 — abnormal। তাই Waiting Room-এ না পাঠিয়ে সরাসরি Bay-তে। এটাই smart routing।"*

### Act 3B — Bay Assignment

**Page:** Auto-opened `/EMERG/BayAssignment?arrivalId=...`

Modal automatically খোলা। Page-এর উপরের অংশে **Bay Map** দেখাবেন (visual zones — Resus / Trauma / Medical / Observation)।

**Fill করুন:**
| Field | Value |
|---|---|
| Bay | যেকোনো available `Trauma` zone bay (e.g. `TR-01`) |
| ESI Level | `2` (already pre-filled) |
| Attending Doctor | pre-filled (Patient Arrival থেকে) |
| Assigned By | `Charge Nurse Rahim` |

**Save** click

**যা হবে:** Auto-redirect → `/EMERG/EmergencyPatient?arrivalId=...`

**Client-কে বলবেন:**
> *"এখন patient TR-01 bay-তে। Doctor এই screen-এ এসে সব দেখবে — vitals, complaint, previous data। এক ক্লিক-এ next action।"*

---

## Act 4 — Initial Treatment + Item Use (3 min — demo এর highlight)

**Open করুন:** Sidebar menu → **EMERG → Initial Treatment** (or URL `/EMERG/InitialTreatment`)

> **Workflow rule:** EMERG-এর প্রতিটা page-এর design এখন **two-face** — উপরে today's arrival queue (picker), নিচে selected arrival-এর form। কোনো page সাধারণত auto-redirect করবে না; user নিজে অন্য menu-তে যাবে। **শুধু ESI-1 (resuscitation) cases-এ auto-redirect** থাকে — life-threatening tier-কে fast-track করতে।

### Act 4A — Pick from the Today's Arrivals queue (উপরের half)

Page open হলে **উপরে "Today's Arrivals" table** দেখাবেন:
- কলাম: Arrival #, Patient, ESI badge, Chief Complaint, Status, **Treatment badge (Done / Pending)**, Arrived time।
- Selected row highlighted (yellow); Treatment Done রোগী-গুলো green "Done" badge পায়।

**Client-কে বলবেন:**
> *"Doctor সারাদিনে অনেক arrival handle করে। এই top table-এ যারা ইতিমধ্যে treat হয়ে গেছে তারা green Done badge পায়, বাকিরা Pending। Doctor এক page-এ বসেই queue দেখতে পারে, কাকে শেষ করেছে আর কাকে এখনো খুলেনি — কোনো dashboard-এ ঘোরাঘুরি লাগে না।"*

**"Open" button click করুন** যে arrival-এর treatment করবেন — নিচে form load হবে; URL এ `?arrivalId=...` যোগ হবে।

### Act 4B — Treatment form (নিচের half)

দুটো column — বাম দিকে treatment note, ডান দিকে item usage।

#### Treatment Note

**বাম column-এ fill করুন:**
| Field | Value |
|---|---|
| Attending Doctor | pre-filled |
| Initial Assessment | `Conscious, oriented. GCS 14. Head laceration 4cm scalp. BP low — possible blood loss.` |
| Treatment Details | `IV access secured. NS bolus 500ml. Wound cleaned, dressing applied. Awaiting CT scan.` |
| Observations | `Vitals improving after fluid. SpO2 up to 97 on O2.` |
| Procedures Performed | `IV cannulation, wound dressing, oxygen therapy` |

**Save Note** click — toast: "Note saved" (Doctor একই page-এ থাকেন; কোনো auto-jump হবে না)।

#### Item Usage (★ key moment)

**ডান column-এ "Use Store Item" form:**

**Item 1:**
| Field | Value |
|---|---|
| Item | `IV Cannula 18G` |
| Quantity | `1` |
| Used by Doctor | pre-filled |

**Record Use** click → row appears in "Items Used" list।

**Item 2:**
| Field | Value |
|---|---|
| Item | `Normal Saline 500ml` |
| Quantity | `2` |

**Record Use** click।

**Item 3:**
| Field | Value |
|---|---|
| Item | `Gauze Bandage` |
| Quantity | `3` |

**Record Use** click।

**Client-কে বলবেন (★ key talking points):**
> *"দেখুন — Doctor item use করলো, automatically তিনটা কাজ হলো:*
> *1. Store stock কমে গেল*
> *2. Draft invoice-এ line add হলো — price master থেকে locked*
> *3. পরে item price বদলালেও পুরনো usage-এ পুরানো price থাকবে*
>
> *Doctor-কে কোথাও billing চাপতে হবে না — যা use করছে সেটাই auto-bill হচ্ছে। এবং সব কাজ শেষ হলে Doctor নিজে "Open Invoice" বা sidebar menu থেকে next step-এ যাবে — system জোর করে redirect করে না।"*

---

## Act 5 — Emergency Invoice + Payment (3 min)

### Act 5A — Invoice Review

**Open করুন:** `/EMERG/EmergencyInvoice?arrivalId=...`

(InitialTreatment page-এ "Open Invoice" button আছে)

**Page open হলে যা automatic হয়:**
- Draft invoice না থাকলে create হয়
- তিনটা auto-line যোগ হয়:
  - `[ER-CONSULT]` — Emergency Consultation (Bay.ConsultationFee থেকে)
  - `[ER-BED]` — ER Bed Charge × LOS days (Bay.DailyBedFee থেকে)
  - `[ER-DOC]` — Doctor Fee – Dr. {name} (Doctor.ConsultationFee থেকে)
- তারপর Item-usage থেকে আসা 3টা item row (Act 4 এর IV Cannula, Saline ×2, Gauze ×3)

**Client-কে বলবেন:**
> *"একটাও line manually add করিনি — সব auto। Bay master, Doctor master, এবং Item usage থেকে invoice নিজেই তৈরি।"*

### Act 5B — Manual Line (optional, যদি client জিজ্ঞেস করে)

**"Add Manual Line"** form-এ:
| Field | Value |
|---|---|
| Description | `Ambulance Transport Charge` |
| Unit Price | `500` |
| Quantity | `1` |

**Add** click → invoice-এ row যোগ হবে।

**Client-কে বলবেন:**
> *"Master-এ যা নেই — যেমন ambulance surcharge — manually add করা যায়। শুধু Draft status-এ।"*

### Act 5C — Finalize

**"Confirm & Finalize"** button click → invoice status `Draft → Pending`, badge হলুদ হবে।

### Act 5D — Payment (★ payment gate demo)

**Page-এর "Pay Now" বা invoice link click করুন → `/ACARE/Invoice?patientId=...` খুলবে।**

(অথবা সরাসরি URL bar-এ: `/ACARE/Invoice` → Karim Hossain খুঁজে নিন)

**Payment process:**
1. Pending invoice select করুন (Karim Hossain-এর ER invoice)
2. **Payment Mode:** `Cash`
3. **Amount:** invoice-এর due full amount
4. **Pay** click

**যা হবে:**
- Invoice status `Pending → Paid`
- Receipt print option আসবে

**Back to:** `/EMERG/EmergencyInvoice?arrivalId=...` → এখন green **Paid** badge দেখাবে।

---

## Act 6 — ED Disposition (1 min — payment gate live demo)

**Open করুন:** `/EMERG/EdDisposition?arrivalId=...`

**Client-কে বলবেন (★ key feature):**
> *"এই page-এ doctor decision নেয় — discharge / admit / transfer / LAMA / death। কিন্তু এর আগে invoice paid হতে হবেই — system block করে দেয়।"*

**Demo-র জন্য:** আমরা Payment আগে complete করেছি, তাই এখন submit করা যাবে।

**Fill করুন:**
| Field | Value |
|---|---|
| Decision | `AdmitWard` |
| Doctor | pre-filled |
| Specialty | `Neurology` |
| Preliminary Diagnosis | `Closed head injury, requires observation` |
| Handoff Notes | `Conscious, vitals stable. CT pending. Admit for 24h observation.` |

**Submit Disposition** click।

**যা হবে:**
- EmergencyAdmit row create হয়
- Cross-write `pams_admission_requests`-এ
- Auto-redirect → `/PAMS/EmergencyAdmissions?arrivalId=...&patientId=...`

**Client-কে বলবেন:**
> *"ER-এর কাজ শেষ। এখন PAMS — Admission module — patient pickup করবে। এক ক্লিক-এ handoff।"*

---

## Act 7 — PAMS Emergency Admissions (1 min)

**Page:** Already opened `/PAMS/EmergencyAdmissions`

Karim Hossain-এর row top-এ থাকবে।

**যা দেখাবেন:**
- Row-এ patient info auto-filled
- "Accept" button দৃশ্যমান

**Accept** click।

**যা হবে:**
- `PatientAdmission` row create হয় (Journey = `Emergency`)
- AdmissionNo generate হয় (e.g. `26ADM0001`)
- Toast: "Admission created"
- Link: "Open Checklist" দেখাবে — click করুন

**Auto-redirect → `/PAMS/AdmissionChecklist?admissionId=...`**

---

## Act 8 — Admission Checklist + Bed Assignment (2 min)

**Page:** `/PAMS/AdmissionChecklist?admissionId=...`

**Page layout:**
- উপরে patient header
- বাম দিকে: Stage tasks list (Workup / Financial / Registration / AdmissionGate / Orientation)
- ডান দিকে: Ward + Bed picker

### Act 8A — Ward Reserve (Admission Officer step)

1. **Ward** dropdown → `General Ward` select
2. **"Reserve Ward"** click
3. Toast: "Ward reserved"
4. "Ward Assigned" task auto-tick ✓

### Act 8B — Bed Assign (Ward Nurse step)

1. **Bed** dropdown → এই ward-এ available bed দেখাবে (e.g. `Bed-101`)
2. Select করুন
3. **"Assign Bed"** click
4. Toast: "Bed assigned"
5. "Bed Assigned" task auto-tick ✓

### Act 8C — Manual ticks (যেগুলো demo-র জন্য complete দেখাতে চান)

- Patient Arrived ✓
- Documents Verified ✓
- Financial Clearance ✓ (seed-এ already cleared থাকতে পারে)
- Orientation Done ✓

**Client-কে বলবেন:**
> *"দুই-step bed allocation — Admission Officer আগে ward reserve করে patient-কে ward-এ পাঠায়, তারপর Ward Nurse specific bed assign করে। Real workflow।"*

---

## Act 9 — Active Admission Tour (2 min — IPD daily care)

**Open করুন:** `/PAMS/ActiveAdmission?admissionId=...`

(Checklist page থেকে link আছে, অথবা `/PAMS/CurrentInpatients` → Karim Hossain → "View")

**যা দেখাবেন (cards tour, একে একে):**

| Card | কী আছে |
|---|---|
| **Patient Header** | Name, MR#, AdmissionNo, Bed, LOS, Doctor |
| **Vitals** | Recent vitals (seed থেকে আছে, নতুন entry: "Add Vital" click করতে পারেন) |
| **Doctor Rounds** | Duty rounds + Consultant round timeline |
| **Lab Orders** | "Order Lab" button — `/PAMS/AdmissionLabOrder/Add` |
| **Medicine Administration** | Given / Skipped doses |
| **Cost Estimate** | Running total — bed + lab + drug + service |
| **Nursing Care Plan** | Risk-driven plan attached |
| **Print Discharge Summary** | Button |

**Client-কে বলবেন:**
> *"এই page-ই Doctor + Nurse-এর daily working surface। সব IPD activity এখান থেকে। প্রতিটা action audit-trail সহ save হয়।"*

> *"কোস্ট estimate real-time — patient/family যেকোনো সময় জিজ্ঞেস করলে বলতে পারবেন এখন পর্যন্ত কত খরচ।"*

---

## Act 10 — Discharge + Final Bill (2 min)

**Open করুন:** `/PAMS/CurrentInpatients`

Karim Hossain-এর row খুঁজে নিন।

**Row action menu (⋮)** → **"Discharge"** click

**Discharge modal:**
| Field | Value |
|---|---|
| Discharge Date | today (pre-filled) |
| Discharge Type | `Routine` |
| Discharge Summary | `Patient stable after 24h observation. CT normal. Discharged with advice. Follow-up in 1 week.` |
| Advice | `Painkillers PRN. Wound check in 3 days. Return if any drowsiness/vomiting.` |

**Submit** click।

**যা হবে:**
- Bed-fee charge line auto-generate (Days × DailyCharge)
- সব charge aggregate
- Auto-redirect → `/ACARE/Invoice/Admission` — final consolidated invoice
- Deposit subtract হয়, balance দেখাবে

**Payment process:** (অপশনাল — যদি time থাকে)
1. Payment mode → `Cash` বা `Card`
2. **Pay** click
3. Receipt print preview

**Client-কে বলবেন:**
> *"এক ক্লিকে discharge — bed fee, lab, drug, service — সব মিলে final invoice। Deposit আগের থেকে অ্যাডজাস্ট। Bed status automatic Dirty → Cleaned → Vacant। Waiting list-এ কেউ থাকলে auto-notify।"*

---

## Wrap-up — Dashboard Recap (1 min)

**Open করুন:** `/PAMS/PamsDashboard`

**Client-কে দেখাবেন:**
- "Total Admissions" KPI বেড়েছে
- "Discharged Today" KPI-তে Karim Hossain যোগ হয়েছে
- Bed occupancy update হয়েছে

**Closing pitch:**
> *"এক রোগী — Ambulance থেকে discharge পর্যন্ত — পুরো journey এক system-এ। কোথাও double entry নেই, কোথাও paper handoff নেই। প্রতিটা action timestamped, audit-ready। ER, IPD, Billing — একই data, একই source of truth।"*

---

## 🚨 Demo-time Safety Checklist (যেটা না করলে bug দেখাবে)

| ✓ | Item | কারণ |
|---|------|------|
| ☐ | Pre-demo seed চালানো হয়েছে (EMERG + PAMS + RBAC) | Empty dashboard / no master data এড়াতে |
| ☐ | Login active session আছে | Mid-demo re-login এড়াতে |
| ☐ | Browser cache cleared / hard reload | Stale data এড়াতে |
| ☐ | Single browser tab — demo flow only | Tab-confusion এড়াতে |
| ☐ | `/EMERG/EmergencyStore`-এ 15টা item exist করে | Initial Treatment dropdown empty এড়াতে |
| ☐ | Bay master-এ সব row-এ ConsultationFee + DailyBedFee filled | Invoice line 0 amount এড়াতে |
| ☐ | Doctor master-এ ConsultationFee filled | Doctor fee 0 amount এড়াতে |
| ☐ | PAMS BedDefinition-এ Vacant beds আছে | Bed picker empty এড়াতে |
| ☐ | Network stable | Mid-save timeout এড়াতে |

---

## 🛑 যদি ভুল হয় — recovery scripts

### "Initial Treatment-এ Item dropdown খালি"
→ `/EMERG/SeedEmergency` → "Step 15 · ER Store + Fees" click → page refresh

### "Invoice-এ amount 0 দেখাচ্ছে"
→ `/EMERG/SeedEmergency` → "Step 15" click করলে Bay + Doctor fee default fill হবে → invoice page reload

### "Disposition submit-এ 'outstanding ER invoice unpaid' error"
→ এটাই expected — feature demo করুন।
→ "Go to Invoice" link click → `/ACARE/Invoice` → settle payment → back to disposition → retry

### "PAMS-এ bed dropdown খালি"
→ `/PAMS/SeedPams` → "Seed Everything (PAMS)" → page refresh
→ অথবা `/PAMS/BedDefinition` → manually 4-5টা Vacant bed add করুন

### "Patient banner load হচ্ছে না"
→ URL-এ `arrivalId` query param ঠিক আছে কিনা চেক করুন
→ wrong arrivalId হলে Patient Arrival page থেকে আবার "Open Triage" link click করুন

### "Auto-redirect হচ্ছে না"
→ এটা **expected** — ESI-1 ছাড়া কোনো page auto-redirect করে না। উপরের "Today's Arrivals" picker থেকে arrival select করুন, অথবা sidebar menu থেকে next page-এ যান।

---

## 🎤 Client Q&A — সম্ভাব্য প্রশ্ন

**Q: "আমার ER doctor এই system জটিল মনে করলে কী হবে?"**
> *Doctor-এর জন্য মূলত দুটো screen — Emergency Patient + Initial Treatment। বাকি সব auto। Training 30 minute-এ done।*

**Q: "Existing patient data import করা যাবে?"**
> *হ্যাঁ — CSV/Excel import scripts আছে। Go-live এর সময় migration team সব patient + master data বুঝে নিয়ে import করে।*

**Q: "Internet down হলে কাজ চলবে?"**
> *Server LAN-এ থাকলে internet ছাড়াই চলবে। Internet শুধু external integration-এর জন্য (SMS, lab interface)।*

**Q: "Custom report বানাতে পারবো?"**
> *EMERG Reports + PAMS Reports module আছে — predefined reports আছে, custom reports SQL/BI tool দিয়ে যোগ করা যায়।*

**Q: "Data security কেমন?"**
> *Role-based access (RBAC), audit log প্রতিটা change-এ, encrypted password, session timeout, IP-based access list।*

**Q: "Lab/Pharmacy integration?"**
> *LIS module আছে (lab orders + results), SCM module আছে (pharmacy + inventory)। Single login দিয়ে সব access।*

**Q: "এই demo-র data কি save আছে?"**
> *হ্যাঁ — demo run করলে data থেকে যায়। আপনি চাইলে seed clear করেও demo দিতে পারি।*

---

## 📋 Post-demo follow-up

Demo শেষে client-কে দেখান (যদি জিজ্ঞেস করে):
- [EMERG User Guide](./USER-GUIDE.md) — পুরো EMERG manual
- [PAMS User Guide](../PAMS/USER-GUIDE.md) — পুরো PAMS manual
- [Full System Guide BD](../../HMS_FULL_SYSTEM_GUIDE.md) — সব module overview

---

## ✅ Demo Success Criteria

Demo end হলে client-এর মাথায় এই 5টা impression থাকা উচিত:

1. ✅ **Single patient entry** — ER reception-এ একবার type, তারপর সব auto
2. ✅ **Smart routing** — ESI/vitals অনুযায়ী system নিজে decide করে next screen
3. ✅ **Auto billing** — Doctor যা use করছে সেটাই auto invoice line — manual entry minimal
4. ✅ **Payment gate** — bill clear না হলে disposition আটকে দেয় — financial discipline
5. ✅ **Seamless ER → IPD** — এক ক্লিক handoff, no paper, no re-typing

---

**Good luck with the demo! 🎯**

*যদি কোনো step-এ আটকে যান, এই doc-এর "যদি ভুল হয় — recovery scripts" section দেখুন।*
