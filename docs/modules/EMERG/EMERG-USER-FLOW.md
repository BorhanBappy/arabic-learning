# EMERG — সম্পূর্ণ User Flow (পদক্ষেপ অনুযায়ী)

**Module:** EMERG (Emergency Department / ER)
**Area:** `/EMERG/...`
**শেষ আপডেট:** 2026-05-12

এই ডকুমেন্টে দেখানো হয়েছে — Emergency Department (ER)-এ একজন রোগী আসা থেকে শুরু করে ER ছেড়ে যাওয়া (discharge / admit / referred / death) পর্যন্ত সম্পূর্ণ flow। প্রতি স্ক্রিনে কোন table-এ read/write হয়, এবং **PAMS-এর সাথে কোথায় কীভাবে সম্পর্ক** — সব serial-wise।

---

## 🔗 মূল নীতি — Independent Pages, Code Blue-only Auto-Linkup

**প্রতিটা EMERG page আলাদা / independent। কেউ কারও সাথে hard-link বা auto-redirect দিয়ে বাঁধা নয়।** প্রতি role নিজের screen-এ আলাদা কাজ করে — Reception arrival register করে, Triage Nurse তার নিজের queue থেকে patient টেনে নেয়, Charge Nurse bay পেইজ আলাদা চালায়, Doctor তার নিজের board থেকে কাজ করে। **কেউ কাউকে force করে না।**

**শুধু একটাই exception — Code Blue / ESI-1 (Resus)** সিচুয়েশনে system auto-linkup করে:
- Reception ESI-1 / `IsResus=true` save করলেই → Bay Assignment page auto-open (bed location পেতে)
- Bay save হলেই → Code Blue page auto-activate (CPR team বেডসাইডে event log করে)

এই dual-step (Register → Bay → Code Blue) সম্পূর্ণ automatic — কারণ লাইফ-সেভিং প্রায়োরিটিতে clicking-এর সময় নেই। অন্য সব ESI level (2/3/4/5) এ কোনো auto-redirect হবে না — প্রতিটা page আলাদা।

### দুটি Mode — Normal vs Code Blue

#### Mode 1: Normal Flow (ESI 2/3/4/5) — সব page আলাদা, কোনো auto-link না

```
[ Reception Page ]   [ Triage Page ]    [ Bay Assignment ]  [ Doctor Page ]
       │                    │                    │                  │
   Register             Pick from queue      Assign bay         Open from board
   এ save               থেকে patient        manually          নিজের সিদ্ধান্তে
       │                    │                    │                  │
       ▼                    ▼                    ▼                  ▼
   emerg_arrivals    emerg_triage_      emerg_bay_         emerg_emergency_
   INSERT            assessments         assignments         patients
   Status=           INSERT              INSERT              INSERT
   "Awaiting         Status=             Status=             (notes added)
    Triage"         "Triaged"           "InBay"
       ▲                    ▲                    ▲                  ▲
       │                    │                    │                  │
       └────────────────────┴────────────────────┴──────────────────┘
                          কেউ কাকেও redirect করে না
                  সবাই তার নিজের page থেকে নিজের queue দেখে
                       patient pick করে কাজ করে
```

**Normal flow-এ:**
- Reception save করলে patient `Status="Awaiting Triage"` হয়ে যায় — Triage Nurse-এর queue-এ দেখাবে, কিন্তু Reception **কোথাও redirect হবে না** — পরের patient register করতে পারে
- Triage Nurse তার নিজের Triage page open করে, queue থেকে যে patient ধরতে চায় সেটা click করে vitals + ESI দেয়, save করে — তারপর **নিজের page-এ ফিরে আসে**, পরের patient ধরে
- Charge Nurse Bay Assignment page-এ আলাদা — Triaged patient list দেখে, যখন free bay পায় তখন assign করে save করে — same page-এ থাকে
- Doctor তার Emergency Patient board-এ আলাদা — InBay patient list দেখে, click করে assessment / order দেয়
- **কোনো hard redirect নেই, কোনো "Open Next →" banner নেই, কোনো force navigation নেই**

#### Mode 2: Code Blue Flow (ESI-1 / Resus) — শুধু এখানে auto-link

```
[ Reception Page ]
       │
   Register with
   ESI=1 OR Resus✓ checked
       │
       ▼ (Save)
   emerg_arrivals INSERT, Status="In Treatment"
       │
       │ ⚡ AUTO-REDIRECT — system জানে CPR কোথায় হবে দরকার ⚡
       ▼
[ Bay Assignment Page ] ← auto-opened with arrivalId + resus=1
       │
   Resus zone bay pre-selected
       │
       ▼ (Save)
   emerg_bay_assignments INSERT
       │
       │ ⚡ AUTO-ACTIVATE — Code Blue page খোলে ⚡
       ▼
[ Code Blue Page ]   ← auto-opened, code header auto-created
       │
   CPR team bedside event log:
   CPR Start / Adrenaline / Shock / Intubation / ROSC
       │
       ▼ Close
   emerg_code_blues.Outcome = ROSC/Stabilised/Expired
       │
       ▼
   Normal flow-এ ফিরে যায় (ROSC → Doctor; Expired → Death)
```

**Code Blue flow-এ:**
- শুধু এই **৩টা page** চেইন করা — Reception → Bay → Code Blue
- বাকি সব flow (Doctor, Orders, Nurse Execution, Reassessment, Disposition) **সব আলাদা** — same as Normal Mode
- ESI-1 / Resus checkbox **trigger** — system নিজেই detect করে chain activate করে

### প্রতিটা Page কী করে (independent)

প্রতিটা page **নিজস্ব URL, নিজস্ব list, নিজস্ব save action** — কেউ কারো dependency না।

| Page | URL | কে use করে | কী দেখায় | কী save করে |
|------|-----|-----------|--------|----------|
| **Patient Arrival** | `/EMERG/PatientArrival` | ER Reception | আজকের সব arrival, filter-able | `emerg_arrivals` |
| **Triage Assessment** | `/EMERG/TriageAssessment` | Triage Nurse | "Awaiting Triage" patient list | `emerg_triage_assessments` + vitals |
| **Waiting Room** | `/EMERG/WaitingRoom` | ER Staff | Triaged + Waiting, ESI sorted | "Call Next" button only |
| **Bay Assignment** | `/EMERG/BayAssignment` | Charge Nurse | All bays + assignment history | `emerg_bay_assignments` |
| **Emergency Patient** | `/EMERG/EmergencyPatient` | ER Doctor | InBay patient board | `emerg_emergency_patients` (auto on view) |
| **ED Orders** | `/EMERG/EdOrders` | ER Doctor | Per-patient order list | `emerg_ed_orders` |
| **Nurse Task Board** | (within EdOrders, filter=Pending) | ER Nurse | Pending orders per bay | `emerg_ed_orders.Status=Completed` |
| **Reassessment** | `/EMERG/Reassessment` | Doctor / Nurse | Per-patient reassessment timeline | `emerg_reassessments` |
| **ED Disposition** | `/EMERG/EdDisposition` | ER Doctor | Per-patient exit decision | `emerg_dispositions` |
| **Code Blue** | `/EMERG/CodeBlue` | CPR Team | Active codes + events | `emerg_code_blues` + events |
| **Emergency Admit** | `/EMERG/EmergencyAdmit` | Admission Officer | Pending PAMS handoffs | `emerg_admits` + cross-write to `pams_admission_requests` |
| **Ambulance** | `/EMERG/Ambulance` | Dispatcher | Fleet + call lifecycle | `emerg_ambulance_calls` |
| **Mass Casualty** | `/EMERG/MassCasualty` | ER Manager | MCI activation | `emerg_mass_casualties` |
| **Dashboard / Census / Reports** | `/EMERG/EmergencyDashboard` etc. | Manager / Admin | Live + historical | read-only |

> **Note:** এই সব page **completely independent**। User কোন order-এ যাবে সেটা workflow-এর on — system বাধ্য করে না।

### কে কোন list থেকে patient pick করবে

| Role | কোন page থেকে | কোন status-এর patient | কী করবে |
|------|-------------|---------------------|--------|
| Triage Nurse | `/EMERG/TriageAssessment` | `Status="Awaiting Triage"` | Vitals + ESI দেবে |
| Charge Nurse (Bay) | `/EMERG/BayAssignment` | `Status="Triaged"` + ESI 1-3 (priority) | Free bay assign করবে |
| ER Doctor | `/EMERG/EmergencyPatient` | `Status="InBay"` | Examine + order + reassess + dispose |
| ER Nurse | `/EMERG/EdOrders` filter Pending | যেকোনো `emerg_ed_orders.Status="Pending"` | Order execute করে complete mark |
| Admission Officer | `/PAMS/EmergencyAdmissions` | Disposition=Admit / AdmitICU হয়েছে | PAMS-এ pickup |
| Billing Clerk | ACARE Invoice | Disposition=Discharge হয়েছে | Bill collect |
| CPR Team | `/EMERG/CodeBlue` | Active code | Event log + outcome |

**Patient `Status` field** হলো central state — system এই field-এ ভিত্তি করে প্রতিটা list filter করে। কেউ কারো screen-এ force-redirect করে না — সবাই নিজের list থেকে patient টেনে আনে।

### শুধু Code Blue / ESI-1 এ যা auto হয়

| Event | Auto-action | কোড |
|-------|------------|-----|
| Reception save `IsResus=true` OR `EsiLevel=1` | `RedirectToAction("Index", "BayAssignment", { arrivalId, resus=1 })` | [PatientArrivalController.cs:202-206](../../HMS.Web/Areas/EMERG/Controllers/PatientArrivalController.cs#L202-L206) |
| Bay Assignment save with `resus=1` | `RedirectToAction("Index", "CodeBlue", { arrivalId })` + code header auto-INSERT | BayAssignment save handler |
| Code Blue close (Stabilised/ROSC) | Return to ED Disposition for follow-up decision | CodeBlue Close handler |
| Code Blue close (Expired) | Auto-route to Death certificate | CodeBlue Close handler |

বাকি সব ESI level (2/3/4/5) এ Reception save করার পর **arrival page-এ stay করে** — শুধু success toast দেখায়, পরের patient register করতে পারে। কোনো auto-redirect না।

---

## 0. ব্যাকগ্রাউন্ড — কেন আলাদা EMERG module?

PAMS হলো **planned admission** management — রোগী appointment নিয়ে আসে, paperwork শেষে ভর্তি হয়।

কিন্তু ER-এ পরিস্থিতি সম্পূর্ণ আলাদা:
- রোগী **অপ্রত্যাশিত** ভাবে আসে (accident, heart attack, ambulance call)
- দ্রুত **triage** (priority) করতে হয় — Level 1 (resuscitation) থেকে Level 5 (non-urgent)
- **Bay** (ER bed) তাৎক্ষণিকভাবে assign করতে হয়
- কেউ stabilize হয়ে discharge, কেউ admit হয় (এখানেই PAMS-এর সাথে link)
- Code Blue (cardiac arrest), Mass Casualty (একসাথে অনেক রোগী) — emergency-only situation

তাই EMERG-এর আলাদা workflow, আলাদা table set, কিন্তু **admission হলে PAMS-এ যায়**।

### Roles in EMERG:

| Role | কাজ |
|------|-----|
| **Ambulance Dispatcher** | Ambulance call নেন, dispatch করেন |
| **ER Reception** | Walk-in / ambulance arrival register করেন |
| **Triage Nurse** | Priority assess করেন (1-5), vitals নেন |
| **ER Doctor** | Examine, order, reassess, disposition decide |
| **ER Nurse** | Bay-এ care, medication, monitoring |
| **Admission Officer** | ER → ward admission process করেন (PAMS-এ handoff) |
| **Emergency Admin** | Master data (Bays, Triage Categories, Ambulances) |

---

## 1. Master Data Setup (একবার)

### Step 1.1 — Triage Categories সেট করো

📍 **URL:** `/EMERG/TriageCategory/Index`
**Controller:** `TriageCategoryController`
**Role:** Emergency Admin

```
WRITE: emerg_triage_categories
```

সাধারণত ৫টা level: Level 1 (Resuscitation), Level 2 (Emergent), Level 3 (Urgent), Level 4 (Less Urgent), Level 5 (Non-urgent)।

### Step 1.2 — Bays (ER bed/cubicle) সেট করো

📍 **URL:** `/EMERG/Bay/Index` (note: এই page সম্ভবত MasterData area-এ বা separate)
**Entity:** `Bay` → `emerg_bays`

```
WRITE: emerg_bays
```

ER-এর প্রতিটা bay/cubicle/bed: number, type (resuscitation/general/observation), capacity।

### Step 1.3 — Ambulances সেট করো

📍 **URL:** `/EMERG/Ambulance/Index`
**Controller:** `AmbulanceController`

```
WRITE: emerg_ambulances
```

হাসপাতালের নিজস্ব ambulance fleet — vehicle number, type (BLS/ALS), driver, equipment।

---

## 2. Patient Entry to ER — দুটি পথ

ER-এ রোগী আসে দুই ভাবে: **Ambulance** দিয়ে, অথবা **Walk-in/Self-presented**।

### Path A: Ambulance Call (অ্যাম্বুলেন্স কল)

📍 **URL:** `/EMERG/Ambulance/Index`
**Entity:** `AmbulanceCall` → `emerg_ambulance_calls`
**Role:** Dispatcher

```
─────────── Step A1: Call নেওয়া (New Dispatch) ───────────
User input:
  - Caller name, phone
  - Pickup location (map picker দিয়ে lat/lng)
  - Patient complaint
  - Severity (perceived)
  - Ambulance unit select (Available থেকে)

WRITE:
  - emerg_ambulance_calls       INSERT (Outcome="InTransit",
                                         CallNumber=CL-yyyy-NNNN auto)
                                Assign ambulance (FK emerg_ambulances)
UPDATE:
  - emerg_ambulances            SET Status="Dispatched"
```

#### Fleet Status row → Action Menu (`⋮` কেবাব মেনু)

Ambulance row-এর ডানদিকে যে dropdown (তিন ডট) আছে — এটাই **call lifecycle controller**। প্রতিটা option কখন আসে আর কী করে:

| Action | কখন দেখায় | কী করে (server effect) |
|--------|------------|------------------------|
| **Dispatch** | Status = `Available` | New Dispatch modal খোলে এই ambulance pre-select করে। Submit করলে `emerg_ambulance_calls` INSERT + ambulance `Dispatched` হয়। |
| **Mark On-Scene** | Status = `Dispatched` (call in transit) | `MarkOnScene` controller hit → `emerg_ambulance_calls.OnSceneTime=now`, `Outcome="OnScene"`, ambulance `Status="OnScene"`। RESPONSE time হিসাব হয় (CallTime → OnScene)। |
| **Mark Transporting** | Status = `OnScene` | রোগী তুলে রওনা দিল → `Outcome="InTransit"` রিসেট হয়, ambulance `Status="Transporting"` (লাল row হয়ে যায়)। ETA এখান থেকেই কাউন্ট হয়। |
| **Mark ED Arrived** | Status = `Dispatched` / `OnScene` / `Transporting` | হাসপাতালে পৌঁছাল → `EdArrivedTime=now`, `Outcome="Delivered"`, ambulance `Status="Returning"`। এই মুহূর্তে **Path B (PatientArrival registration)** শুরু হওয়া উচিত — AmbulanceCallId দিয়ে link। |
| **Mark At Base** | Status = `Returning` | ambulance বেস-এ ফিরে এল, পরের call-এর জন্য free → ambulance `Status="Available"`। call record আর touch হয় না (already Delivered)। |
| **Notify ED** | যেকোনো active call থাকলে | ED-কে pre-alert পাঠায় (STEMI/Stroke/Trauma team activate করার জন্য)। কোনো status change করে না, শুধু notification। |
| **Track** | যেকোনো active call থাকলে | Read-only modal — map-এ pickup location, complaint, ETA, response time দেখায়। কোনো write নেই। |
| **Edit** | সবসময় | Ambulance master record edit (driver, crew, registration, base location)। `emerg_ambulances` UPDATE। |
| **Delete** | সবসময় | Soft delete — `emerg_ambulances.IsDeleted=1`। |

> **কেন options shrink/grow হয়:** Action menu ambulance-এর **effective status** দেখে decide করে কোন transitions valid। যেমন `Available` ambulance-এ "Mark On-Scene" আসবে না (কোনো call-ই নেই), আবার `Transporting` ambulance-এ "Dispatch" আসবে না (already busy)। এটা invalid state transitions আটকায়।

```
─────────── Step A2: Status transitions (lifecycle) ───────────
Dispatched ──Mark On-Scene──► OnScene ──Mark Transporting──► Transporting
                                                                  │
                                                                  Mark ED Arrived
                                                                  ▼
                                                              Returning ──Mark At Base──► Available

UPDATE per transition: emerg_ambulance_calls (timestamp + outcome)
                       emerg_ambulances      (status)
```

```
─────────── Step A3: ER-এ পৌঁছানোর পর ───────────
"Mark ED Arrived" click হলে → Path B (PatientArrival) flow শুরু হয়
(AmbulanceCallId-কে EmergencyArrival-এ link করা হয়)
```

#### Recent Calls table → Action buttons

প্রতিটা call row-এর ডানে ৩টা icon button (👁 ✏️ 🗑):

| Button | কী করে |
|--------|--------|
| 👁 **View (Track)** | Track modal খোলে — call info + pickup map (read-only)। |
| ✏️ **Edit (Dispatch)** | Dispatch modal-এ এই call-এর data load হয়, যেকোনো field update করা যায়। |
| 🗑 **Delete** | Soft delete — call cancel/wrong entry এর জন্য। |

### Path B: Patient Arrival Registration (ER reception)

📍 **URL:** `/EMERG/PatientArrival/Index`
**Controller:** `PatientArrivalController`
**Entity:** `EmergencyArrival` → `emerg_arrivals`
**Role:** ER Reception

#### Page Load — KPI + Filters + Arrival Log

```
READ:
  - emerg_arrivals (today, with filters)
  - pcare_patients (joined for name/MR#)
  - emerg_doctors (dropdown)
  - emerg_bays (dropdown)
  - emerg_triage_categories (ESI dropdown)

KPI cards:
  - Today's Arrivals (count)
  - Ambulance Arrivals (count + %)
  - Awaiting Triage (queue length)
  - SLA Breached (wait time > ESI target)
  - Avg Reg Time (door-to-registered minutes)
```

Page-এ table-এ আজকের সব arrival-এর live view, ESI অনুযায়ী row color (ESI-1 = red, ESI-2 = orange), badge-এ MLC/Resus/SLA flag।

#### "Register Arrival" Modal — Field Breakdown

Modal-এ ৪টা section আছে:

**Section 1: Smart Patient Search** — existing patient খুঁজে auto-fill

| Field | কাজ |
|-------|-----|
| Search box | ২ অক্ষর টাইপ → `/ACARE/Registration/SearchPatients` autocomplete। existing patient click → demographics auto-fill, `reg_PatientId` set হয়। |
| MR# (readonly) | matched হলে existing MR#, নতুন হলে save-এর সময় auto-generate |
| Status badge | "Not searched" → "Searching…" → "✓ MR123 — Name" বা "No match — new patient" |

**Section 2: Patient Demographics**

| Field | নিয়ম |
|-------|------|
| First Name ✱ | required (নতুন patient register করতে) |
| Last Name, Age, Gender, Mobile | optional |

existing patient select করলে এগুলো locked auto-fill (`PatientId` FK route)। blank patientId → নতুন `pcare_patients` row create।

**Section 3: Arrival Details**

| Field | মান | Effect |
|-------|------|--------|
| Arrival Mode ✱ | Walk-in / Ambulance / Transfer / Police | dashboard metrics + reports |
| ESI Level (initial) | 1-5 dropdown | save-এর পর redirect path determine করে |
| Bay | dropdown (Unassigned / bay code) | শুধু `BayCode` string store (separate `emerg_bay_assignments` row পরে BayAssignment page-এ create হবে) |
| Attending Doctor | dropdown | optional |
| Chief Complaint | free text | যেমন "Chest pain, dyspnoea" |

**Section 4: Special Flags**

| Checkbox | Effect |
|----------|--------|
| MLC / Police Case | `IsMlc=true` — accident/assault/suicide cases, পরে legal docs দরকার, badge দেখায় |
| Activate Resus (skip triage) | `IsResus=true` — triage skip → Status="In Treatment", ESI auto-1, Code Blue redirect |

#### Submit (POST `RegisterArrival`) — Save Logic

```
─────────── Step 1: Validation ───────────
  - ArrivalMode required
  - patientId null হলে FirstName required

─────────── Step 2: Patient resolve ───────────
  if existing patient (patientId provided):
    resolvedPatientId = patientId
  else:
    WRITE: pcare_patients INSERT (FirstName, LastName, Mobile,
                                  Gender, Age, Status=Active,
                                  RegistrationDate=now)
           MR# auto-generated
    resolvedPatientId = new GUID

─────────── Step 3: Build arrival ───────────
  EmergencyArrivalModel:
    PatientId, DoctorId, ArrivalMode, ChiefComplaint, EsiLevel,
    BayCode, IsMlc, IsResus, ArrivalTime=now
    ArrivalNumber = "ARR-yyyy-NNNN" auto

  if IsResus:
    Status = "In Treatment"
    EsiLevel = 1 (force if null)
  else:
    Status = "Awaiting Triage"

─────────── Step 4: Persist ───────────
  WRITE: emerg_arrivals INSERT

─────────── Step 5: Hybrid redirect ───────────
  if (IsResus || EsiLevel == 1)  → Code Blue page (CPR activation)
  if (EsiLevel == 2)             → Triage Assessment page (10-min SLA)
  else (ESI 3/4/5/null)          → Patient Arrival page (toast w/ Triage link)
```

#### Hybrid Routing Logic (severity-driven UX)

| Patient state | Redirect target | কেন |
|---------------|------------------|-----|
| Resus checked OR ESI-1 | `/EMERG/CodeBlue?arrivalId=X` | Life-threatening — click-করার সময় নেই, CPR team এখনই activate দরকার |
| ESI-2 | `/EMERG/TriageAssessment?arrivalId=X` | 10-min SLA — vitals immediately |
| ESI-3/4/5/null | Same Patient Arrival page | Stable — receptionist পরের patient register করতে পারে, banner-এ "Open Triage" link থাকে |

> **TempData mechanism** ([Controller 208-211](../../HMS.Web/Areas/EMERG/Controllers/PatientArrivalController.cs#L208-L211)): soft-redirect case-এ `TempData["NextActionUrl"]` set হয় → page reload-এর পর success banner-এ "Open Triage →" button render হয়। One-time view, refresh করলে চলে যায়।

**`emerg_arrivals` row হলো EMERG-এর central record** — পরবর্তী সব EMERG table এই row-কে FK দিয়ে link করে।

#### Arrival Log Row Actions (`⋮` dropdown)

| Action | কী করে |
|--------|--------|
| Edit | Edit modal খোলে — ESI / Mode / Status / Bay / Doctor / Complaint / Notes / MLC / Resus update |
| Mark Triaged | quick status update → "Triaged" (Triage Nurse vitals নেওয়ার পর) |
| In Treatment | quick status → "In Treatment" (Doctor examine করার পর) |
| Admit | quick status → "Admitted" (PAMS handoff শুরু হবে — separate EmergencyAdmit page) |
| Discharge | quick status → "Discharged" (stable, exit) |
| Delete | Soft delete (`IsDeleted=true`) — ভুল entry হলে |

---

## 3. Triage Assessment (প্রায়োরিটি নির্ধারণ)

এটাই ER-এর **সবচেয়ে গুরুত্বপূর্ণ ধাপ** — কে আগে treatment পাবে, কে অপেক্ষা করবে।

📍 **URL:** `/EMERG/TriageAssessment/Create?arrivalId={id}`
**Controller:** `TriageAssessmentController`
**Entity:** `TriageAssessment` → `emerg_triage_assessments`, `TriageVital` → `emerg_triage_vitals`
**Role:** Triage Nurse

```
─────────── Page Load (GET) ───────────
READ:
  - emerg_arrivals (header info)
  - pcare_patients (demographics)
  - emerg_triage_categories (Level 1-5 dropdown)

─────────── User Input ───────────
  - Chief complaint detail
  - Pain score (0-10)
  - Mental status (AVPU)
  - Vitals: BP, Pulse, RR, SpO2, Temp, Glucose
  - Triage level select (1-5)
  - Notes

─────────── Submit (POST) ───────────
WRITE:
  - emerg_triage_assessments    INSERT (FK ArrivalId, TriageCategoryId)
  - emerg_triage_vitals         INSERT (FK TriageAssessmentId)
UPDATE:
  - emerg_arrivals              SET Status="Triaged", TriageLevel=X
```

**Triage Level অনুযায়ী next action:**
- Level 1-2 → অবিলম্বে Resuscitation Bay
- Level 3 → Regular Bay assign
- Level 4-5 → Waiting Room

---

## 4. Waiting Room (অপেক্ষাকক্ষ — Level 4-5)

📍 **URL:** `/EMERG/WaitingRoom/Index`
**Controller:** `WaitingRoomController`
**Role:** ER staff (display board)

```
READ:
  - emerg_arrivals WHERE Status IN ("Triaged", "Waiting")
                     ORDER BY TriageLevel, ArrivedAt
  - JOIN emerg_triage_assessments (latest assessment per arrival)
  - JOIN pcare_patients (name)
```

লাইভ display board — কে কতক্ষণ অপেক্ষা করছে, কী triage level।

---

## 5. Bay Assignment (ER বেড বরাদ্দ)

📍 **URL:** `/EMERG/BayAssignment/Create?arrivalId={id}`
**Controller:** `BayAssignmentController`
**Entity:** `BayAssignment` → `emerg_bay_assignments`
**Role:** Charge Nurse / Doctor

```
─────────── Page Load (GET) ───────────
READ:
  - emerg_bays                  → all bays
  - emerg_bay_assignments       → currently occupied (filter out)
                                  (ReleasedAt IS NULL)
  - emerg_arrivals (patient info)

─────────── User selects free bay ───────────

─────────── Submit (POST) ───────────
WRITE:
  - emerg_bay_assignments       INSERT (FK ArrivalId, BayId,
                                         AssignedAt=now, AssignedBy)
UPDATE:
  - emerg_arrivals              SET Status="InBay"
```

---

## 6. Emergency Patient (ER patient detail record)

📍 **URL:** `/EMERG/EmergencyPatient/Details?arrivalId={id}`
**Controller:** `EmergencyPatientController`
**Entity:** `EmergencyPatient` → `emerg_emergency_patients`
**Role:** ER Doctor / Nurse

```
─────────── Auto-create on first doctor view ───────────
WRITE:
  - emerg_emergency_patients    INSERT (one row per arrival,
                                         FK ArrivalId, PatientId)
                                Status="UnderTreatment"

─────────── Page shows aggregated info ───────────
READ:
  - emerg_arrivals
  - emerg_triage_assessments + emerg_triage_vitals
  - emerg_bay_assignments
  - emerg_ed_orders (all orders)
  - emerg_reassessments (all reassessments)
  - emerg_dispositions (if decided)
```

এটা ER-এর **central patient view** — সব তথ্য একসাথে।

---

## 7. ED Orders (ER-এ ডাক্তারের অর্ডার)

📍 **URL:** `/EMERG/EdOrders/Create?arrivalId={id}`
**Controller:** `EdOrdersController`
**Entity:** `EdOrder` → `emerg_ed_orders`
**Role:** ER Doctor

```
─────────── User Input ───────────
Order type: Medication / Lab / Imaging / Procedure / IV Fluid / Consult
Order detail (free text or coded)
Priority: STAT / Urgent / Routine

─────────── Submit (POST) ───────────
WRITE:
  - emerg_ed_orders             INSERT (FK ArrivalId, OrderedBy, OrderedAt)
                                Status="Pending"

পরে nurse execute করলে:
UPDATE:
  - emerg_ed_orders             SET Status="Completed", CompletedAt=now,
                                     CompletedBy=nurseId
```

---

## 8. ED Reassessment (পুনঃমূল্যায়ন)

📍 **URL:** `/EMERG/Reassessment/Create?arrivalId={id}`
**Controller:** `ReassessmentController`
**Entity:** `EdReassessment` → `emerg_reassessments`
**Role:** ER Doctor / Nurse

```
─────────── User Input ───────────
- New vitals
- Response to treatment
- Updated pain score
- Updated mental status
- Plan change

─────────── Submit (POST) ───────────
WRITE:
  - emerg_reassessments         INSERT (multiple over time per arrival)
```

প্রতি ১-৪ ঘণ্টায় (triage level অনুযায়ী) reassessment হয়।

---

## 9. Code Blue (কার্ডিয়াক অ্যারেস্ট ইভেন্ট)

📍 **URL:** `/EMERG/CodeBlue/Create`
**Controller:** `CodeBlueController`
**Entity:** `CodeBlue` → `emerg_code_blues`, `CodeBlueEvent` → `emerg_code_blue_events`

```
─────────── Code Blue activate করলে ───────────
WRITE:
  - emerg_code_blues            INSERT (FK ArrivalId, ActivatedAt, ActivatedBy)
  - emerg_code_blue_events      INSERT timeline events:
                                  CPR Started, Adrenaline Given, ROSC,
                                  Defibrillation, Intubation, etc.
                                (একাধিক row per code)

─────────── Outcome: ROSC / Death ───────────
UPDATE:
  - emerg_code_blues            SET EndedAt, Outcome
```

Code Blue শুধু ER নয় — পুরো হাসপাতালেই হতে পারে, কিন্তু রেকর্ড এখানে।

---

## 10. Mass Casualty (বহু রোগী একসাথে — দুর্ঘটনা)

📍 **URL:** `/EMERG/MassCasualty/Create`
**Controller:** `MassCasualtyController`
**Entity:** `MassCasualty` → `emerg_mass_casualties`

```
WRITE:
  - emerg_mass_casualties       INSERT (incident info)
  - সংশ্লিষ্ট emerg_arrivals     এই incident-এ link করা হয় (FK)
```

বাস দুর্ঘটনা, fire, riot — একসাথে ২০+ রোগী এলে এই incident header-এ tag করা হয়।

---

## 11. ED Disposition (ER ছাড়ার সিদ্ধান্ত)

এটাই **চূড়ান্ত decision point** — রোগী কোথায় যাবে?

📍 **URL:** `/EMERG/EdDisposition/Create?arrivalId={id}`
**Controller:** `EdDispositionController`
**Entity:** `EdDisposition` → `emerg_dispositions`
**Role:** ER Doctor

```
─────────── User Input ───────────
Disposition: Discharged / Admitted / Referred / Transferred / Death / LAMA
                                   ↑
                          PAMS-এ যাবে যদি এটা select হয়
Discharge instructions / follow-up
Final diagnosis

─────────── Submit (POST) ───────────
WRITE:
  - emerg_dispositions          INSERT (FK ArrivalId, DispositionType,
                                         DecidedAt, DecidedBy)
UPDATE:
  - emerg_arrivals              SET Status="Dispositioned"
  - emerg_emergency_patients    SET Status="Closed"
  - emerg_bay_assignments       SET ReleasedAt=now (bay free হয়)
```

---

## 12. ER → PAMS Handoff (ভর্তি হলে)

**এটাই PAMS-এর সাথে main integration point।**

📍 **URL:** `/EMERG/EmergencyAdmit/Create?arrivalId={id}`
**Controller:** `EmergencyAdmitController`
**Entity:** `EmergencyAdmit` → `emerg_admits`
**Role:** ER Doctor / Admission Officer

```
─────────── User Input ───────────
- Admitting department
- Admitting doctor
- Provisional diagnosis
- Bed type required (ICU/General/Private)
- Urgency

─────────── Submit (POST) ───────────
WRITE:
  - emerg_admits                INSERT (FK ArrivalId, AdmittingDept,
                                         AdmittingDoctorId)

CROSS-MODULE WRITE (PAMS):
  - pams_admission_requests     INSERT new request
                                Source = "ED" (PamsAdmissionSources.ED)
                                EmergencyArrivalId = X  ← FK link
                                Status = "Approved" (auto, ER request)
                                PatientId = same
                                DoctorId = admitting doctor

UPDATE:
  - emerg_arrivals              Status="AdmittedFromED"
```

### এর পরে কী হয়?

```
PAMS module take over করে:
  1. /PAMS/EmergencyAdmissions/Index → ER-থেকে-আসা admission list
  2. Pre-admission workup (যেহেতু emergency, কিছু item skip হতে পারে)
  3. Quick financial clearance
  4. Bed allocation → admission gate
  5. patient officially admitted in inpatient ward
```

---

## 13. Emergency Dashboard & Reports

📍 **URL:** `/EMERG/EmergencyDashboard/Index`
**Controller:** `EmergencyDashboardController`

```
READ (live counts):
  - emerg_arrivals (today, by status)
  - emerg_triage_assessments (by level distribution)
  - emerg_bay_assignments (occupancy)
  - emerg_code_blues (active codes)
  - emerg_ambulance_calls (in-transit)
```

📍 **URL:** `/EMERG/EmergencyCensus/Index`
**Controller:** `EmergencyCensusController`

```
READ:
  - emerg_arrivals WHERE Status NOT IN ("Discharged","Death","Dispositioned")
  → current ER load (live census)
```

📍 **URL:** `/EMERG/EmergencyReports/...`
**Controller:** `EmergencyReportsController`

বিভিন্ন report: triage level distribution, door-to-doctor time, admission rate from ER, etc.

---

## 14. PAMS-এর সাথে Relation Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                       EMERG MODULE                                │
│                                                                  │
│  emerg_ambulance_calls                                           │
│       │ (FK AmbulanceCallId, optional)                           │
│       ▼                                                          │
│  emerg_arrivals  ←───── central EMERG record                     │
│       │                                                          │
│       ├──► emerg_triage_assessments ──► emerg_triage_vitals      │
│       ├──► emerg_bay_assignments     ──► emerg_bays              │
│       ├──► emerg_emergency_patients                              │
│       ├──► emerg_ed_orders                                       │
│       ├──► emerg_reassessments                                   │
│       ├──► emerg_code_blues          ──► emerg_code_blue_events  │
│       ├──► emerg_dispositions                                    │
│       └──► emerg_admits                                          │
│                  │                                               │
│                  │ FK: EmergencyArrivalId                        │
│                  ▼                                               │
└──────────────────┼───────────────────────────────────────────────┘
                   │
                   ▼ (handoff)
┌──────────────────┼───────────────────────────────────────────────┐
│                  │            PAMS MODULE                        │
│                  │                                               │
│                  ▼                                               │
│  pams_admission_requests                                         │
│    - Source = "ED"                                               │
│    - EmergencyArrivalId = FK to emerg_arrivals                   │
│       │                                                          │
│       ▼ (after approval + workup)                                │
│  pcare_patient_admissions (patient officially admitted)          │
│       │                                                          │
│       ├──► pams_bed_allocations                                  │
│       ├──► pams_admission_checklist_items                        │
│       ├──► pams_financial_clearances                             │
│       ├──► pams_nursing_care_plans                               │
│       └──► ...                                                   │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### দুই module-এর Shared Tables

| Table | Module মালিক | অন্য module থেকে usage |
|-------|-------------|----------------------|
| `pcare_patients` | Patient Care | EMERG arrival-এ patient register/lookup |
| `pcare_patient_admissions` | PAMS | EMERG থেকে admit হলে এই table-এ row create |
| `sys_users` (doctors) | System | EMERG/PAMS উভয়ে doctor reference |
| `sys_departments` | System | EMERG admitting dept + PAMS dept |
| `pams_admission_requests` | PAMS | EMERG → ER admit handoff এ insert |
| `emerg_arrivals` | EMERG | PAMS-এ FK হিসেবে রেফারেন্স থাকে (cross-link) |

### Field-level linking

| EMERG side | PAMS side | Purpose |
|-----------|-----------|---------|
| `emerg_arrivals.PatientId` | `pcare_patients.Id` | একই রোগী |
| `emerg_admits.EmergencyArrivalId` | `pams_admission_requests.EmergencyArrivalId` | ER → admission link |
| `emerg_admits.AdmittingDoctorId` | `pams_admission_requests.DoctorId` | একই ডাক্তার |
| (PAMS) `pams_admission_requests.Source = "ED"` | (EMERG origin marker) | source filter |

---

## 15. সম্পূর্ণ Patient Journey — ER থেকে Ward পর্যন্ত

```
┌─────────────────────────────────────────────────────────────────────┐
│ T+0min: Ambulance call আসে                                          │
│   → INSERT emerg_ambulance_calls (Status="Dispatched")              │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+15min: রোগী হাসপাতালে এল                                          │
│   → INSERT emerg_arrivals (Status="Arrived")                        │
│   → INSERT pcare_patients (যদি নতুন রোগী)                           │
│   → UPDATE emerg_ambulance_calls (ArrivedAtHospital=now)            │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+20min: Triage হলো                                                 │
│   → INSERT emerg_triage_assessments (TriageLevel=2)                 │
│   → INSERT emerg_triage_vitals                                      │
│   → UPDATE emerg_arrivals SET Status="Triaged"                      │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+25min: Bay assigned                                               │
│   → INSERT emerg_bay_assignments                                    │
│   → UPDATE emerg_arrivals SET Status="InBay"                        │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+30min: Doctor examine করল                                         │
│   → INSERT emerg_emergency_patients                                 │
│   → INSERT emerg_ed_orders (lab, imaging, IV fluid)                 │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+90min: Reassessment, results review                               │
│   → INSERT emerg_reassessments                                      │
│   → UPDATE emerg_ed_orders SET Status="Completed"                   │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ T+120min: Disposition decision = "Admit"                            │
│   → INSERT emerg_dispositions (Type="Admitted")                     │
│   → INSERT emerg_admits                                             │
│   → INSERT pams_admission_requests                                  │
│            (Source="ED", EmergencyArrivalId=X, Status="Approved")   │
│   → UPDATE emerg_arrivals SET Status="AdmittedFromED"               │
│   → UPDATE emerg_bay_assignments SET ReleasedAt=now                 │
└────────────────────────┬────────────────────────────────────────────┘
                         ▼ ═══════════ PAMS-এ HANDOFF ═══════════
┌─────────────────────────────────────────────────────────────────────┐
│ T+130min: PAMS pickup (ER-fast-track admission)                     │
│   → /PAMS/EmergencyAdmissions/Index list-এ চলে আসে                  │
│   → Quick workup (অনেক item skip-allowed for ER)                    │
│   → Financial clearance (deposit may be deferred for ER)            │
│   → Bed allocate → INSERT pams_bed_allocations                      │
│   → INSERT pcare_patient_admissions (Status="Admitted")             │
│   → রোগী ward-এ চলে গেল                                              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 16. EMERG Table-Usage Summary

| Table | Read হয় কোথায় | Write হয় কোথায় |
|-------|---------------|------------------|
| `emerg_ambulances` | Ambulance Call form, dashboard | Ambulance CRUD |
| `emerg_ambulance_calls` | Dashboard, arrival linking | Dispatcher creates call |
| `emerg_bays` | Bay Assignment, dashboard | Bay master setup |
| `emerg_bay_assignments` | Census, occupancy view | Bay assign / release |
| `emerg_arrivals` | প্রায় সব EMERG page (central) | PatientArrival create |
| `emerg_triage_categories` | Triage form (dropdown) | Master setup |
| `emerg_triage_assessments` | Emergency Patient view, reports | Triage Nurse submit |
| `emerg_triage_vitals` | Triage history | With each triage |
| `emerg_emergency_patients` | ER patient details | Auto-create on first care |
| `emerg_ed_orders` | Order list, patient view | Doctor orders, nurse complete |
| `emerg_reassessments` | Patient timeline | Periodic reassessment |
| `emerg_dispositions` | Reports, patient closure | Doctor decides exit |
| `emerg_admits` | Bridge to PAMS | When disposition=Admit |
| `emerg_code_blues` | Code list, audit | Code Blue activated |
| `emerg_code_blue_events` | Code timeline | Events during code |
| `emerg_mass_casualties` | Incident management | Major incident occur |

---

## 17. EMERG vs PAMS — তফাৎ এক নজরে

| বিষয় | EMERG | PAMS |
|------|-------|------|
| **Entry** | অপ্রত্যাশিত — ambulance/walk-in | পূর্ব-নির্ধারিত — appointment/referral |
| **Speed** | মিনিট/সেকেন্ড | ঘণ্টা/দিন |
| **Triage** | বাধ্যতামূলক (Level 1-5) | নেই (priority by booking) |
| **Bed** | ER bay (অস্থায়ী) | Ward bed (লম্বা stay) |
| **Workflow** | Triage → Bay → Treat → Dispose | Request → Workup → Financial → Admit |
| **Length** | কয়েক ঘণ্টা সাধারণত | দিন/সপ্তাহ |
| **Checklist** | নেই (rapid action) | ৫ stage × ৩৫ items |
| **Exit options** | Discharge / Admit / Refer / Death | Discharge / Transfer / Death |
| **Tables prefix** | `emerg_` | `pams_` (+ shared `pcare_`) |
| **Main module link** | → PAMS (admit হলে) | ← EMERG থেকে আসে (Source=ED) |

---

## 18. একনজরে — Serial flow

1. **Master setup** (একবার): TriageCategory → Bay → Ambulance
2. **Ambulance call** (optional) → INSERT `emerg_ambulance_calls`
3. **Patient arrival** → INSERT `emerg_arrivals` + `pcare_patients` (new)
4. **Triage** → INSERT `emerg_triage_assessments` + `emerg_triage_vitals`
5. **Waiting room** (Level 4-5) বা সরাসরি **Bay**
6. **Bay assignment** → INSERT `emerg_bay_assignments`
7. **Emergency Patient record** → INSERT `emerg_emergency_patients`
8. **ED Orders** → INSERT `emerg_ed_orders`
9. **Reassessment** → INSERT `emerg_reassessments` (multiple)
10. **Code Blue** (যদি ঘটে) → INSERT `emerg_code_blues` + events
11. **Disposition decision** → INSERT `emerg_dispositions`
12. **Exit paths:**
    - **Discharged** → UPDATE arrivals, bay released
    - **Admitted** → INSERT `emerg_admits` + cross-write `pams_admission_requests` (Source=ED)
    - **Referred / Death / LAMA** → status update
13. **(PAMS-এ চলে যায়)** → PAMS flow শুরু (step 3 onwards of PAMS-USER-FLOW.md)

---

## 19. Linked Flow — প্রতি stage-এ কে কী auto-handoff পায়

নিচের ছকে EMERG-এর প্রতিটা ধাপের জন্য — **কে action করল**, **কোথায় save হলো**, **chain-এর পরের কে automatically এই patient পেল**, এবং **পরে কী হলে exception trigger হয়** — সব এক জায়গায়।

### Stage 1: Arrival / Registration

**Entry types (যেভাবে রোগী আসে):** Walk-in / Ambulance / Referral / Police case / Accident-Trauma / Follow-up revisit / Dead on Arrival.

**Quick Arrival screen-এ buttons:** `New Patient` · `Existing Patient Search` · `Ambulance Arrival` · `Trauma Case` · `Dead on Arrival`.

**Minimum data (fast registration):**
- **Required:** Name (Unknown → `ER-yyyyMMdd-NNN` temp ID) / Mobile / Age-DOB / Gender / Arrival time / Arrival mode / Complaint
- **Optional:** NID / Address / Guardian / Blood group

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | ER Reception fills "Register Arrival" modal, clicks Save | — |
| Write | `emerg_arrivals` INSERT, `pcare_patients` INSERT (if new) | — |
| **Next role gets** | **ESI 1 / Resus** → Bay Assignment page opens immediately (hard redirect) | Charge Nurse |
| | **ESI 2** → Triage Assessment page opens immediately (hard redirect, 10-min SLA) | Triage Nurse |
| | **ESI 3/4/5/null** → Reception stays on Arrival page, "Open Triage" banner link appears (TempData soft redirect); patient also appears in Triage Nurse's queue with `Status="Awaiting Triage"` | Triage Nurse (queue) |
| Special | Unknown patient → temp MR# generated, later merge-able | — |

### Stage 2: Triage Assessment (most important stage)

বাংলাদেশের অনেক hospital-এ এই step missing থাকে, কিন্তু এটাই **লাইফ-সেভার** — কে আগে treatment পাবে, কে অপেক্ষা করবে।

**5-level ESI system:**

| Level | Meaning | Color |
|-------|---------|-------|
| 1 | Resuscitation | Red |
| 2 | Emergency | Orange |
| 3 | Urgent | Yellow |
| 4 | Less Urgent | Green |
| 5 | Non-Urgent | Blue |

**Vitals nurse enter করবেন:** BP / Pulse / Temperature / SpO2 / Respiratory rate / GCS / Pain score.

**Chief complaint templates:** Chest pain / Stroke / Fever / Trauma / Pregnancy emergency / Seizure / Poisoning.

**Auto-alerts (system warning):** SpO2 < 90, BP খুব low, GCS low, Chest pain, Stroke symptoms.

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Triage Nurse opens patient (from queue OR redirected from Reception) | Patient banner already populated, no re-entry |
| Write | `emerg_triage_assessments` INSERT, `emerg_triage_vitals` INSERT (multiple), `emerg_arrivals.Status=Triaged` | — |
| **Next role gets** | **ESI 1** → Bay Assignment (Resus mode banner) — hard redirect | Charge Nurse |
| | **ESI 2 OR ESI 3 with abnormal vitals** | Charge Nurse — Bay Assignment hard redirect |
| | **ESI 3 normal / 4 / 5** → Waiting Room board (auto-queue) | ER staff (display board) |
| Abnormal threshold | SpO2<95, HR<60 or >110, SBP<100 or >180, RR<12 or >20, Temp<35 or >39, Pain ≥7 | — |

### Stage 3: Emergency Queue / Waiting Room (auto-priority)

**Dashboard cards on Doctor view:** Waiting / Under Treatment / Observation / Pending Admission / Pending Billing / Critical.

**Queue sorting:** Red → Orange → Yellow → Green → Blue, then FIFO inside each color.

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | কেউ কিছু করে না — system নিজেই priority queue maintain করে | — |
| Read | `emerg_arrivals` JOIN `emerg_triage_assessments` ORDER BY EsiLevel, ArrivalTime | — |
| **Next role gets** | "Call Next" click → next-priority patient → Bay Assignment (hard redirect) | Charge Nurse |
| Display | Red on top, then orange, yellow, green; wait-time counter live update | — |

### Stage 4: Bay Assignment (ER bed বরাদ্দ)

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Charge Nurse / Doctor selects free bay (Resus zone top যদি IsResus=true) | — |
| Write | `emerg_bay_assignments` INSERT, `emerg_arrivals.Status=InBay`, `emerg_bays.Status=Occupied` | — |
| **Next role gets** | **Resus mode (ESI-1)** → Code Blue page **AUTO-ACTIVATE** (header INSERT immediately, CPR team timeline খুলে যায়) | CPR Team |
| | **Other** → Emergency Patient central screen (hard redirect) | ER Doctor |
| Bay-full case | Resus zone-এ free bay নেই → "No Resus bay free — using nearest available" red banner, all bays dropdown allowed | — |

### Stage 5: Doctor Assessment (ER Doctor)

**Sections in Emergency Patient view:**
- **History:** Chief complaint / HPI / Past history / Allergy / Current medication
- **Examination:** Vitals (auto from triage + reassessment) / System findings
- **Diagnosis:** Provisional diagnosis / ICD code (optional)

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor opens Emergency Patient screen, reviews triage/bay/vitals all in one view | — |
| Write | `emerg_emergency_patients` INSERT (auto on first open), assessment notes append | — |
| **Next role gets** | Doctor clicks **Orders** → ED Orders page opens with patient context | (same doctor continues) |

### Stage 6: Orders / Treatment (ER Doctor → Nurse Task Board)

**Order types:** Lab / Radiology / ECG / Procedure / Medicine / IV fluid / Bed request / Blood request.

**Common Emergency Order quick buttons (one-click panels):** Chest pain panel · Stroke protocol · Trauma panel · Dengue panel · Sepsis protocol.

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor places orders (free or order-set), priority STAT/ASAP/Routine | — |
| Write | `emerg_ed_orders` INSERT (Status=Pending) | — |
| **Next role gets** | **Nurse Task Board** — pending orders for this bay automatically appear, sorted STAT first | ER Nurse |
| | Cross-module: Lab orders → LIS queue, Imaging → RAD queue, Medicine → Pharmacy STAT queue | Respective dept |

### Stage 7: Nurse Execution / MAR (ER Nurse)

**Nurse Task Board shows:** Give medicine / Collect sample / Start IV / Oxygen / ECG / Monitor vitals.

**MAR (Medication Administration Record) tracks per dose:** Given / Missed / Delayed.

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Nurse marks task complete (administered / sample drawn / IV started) | — |
| Write | `emerg_ed_orders.Status=Completed`, `CompletedAt=now`, `CompletedByUserId` | — |
| **Next role gets** | Doctor's Emergency Patient screen badge updates ("3 results pending → 0"), Reassessment due timer resets | ER Doctor |

### Stage 8: Observation Unit (অনেক patient admission লাগে না)

**Concept:** Emergency → Observation Bed → Discharge OR Admission.

**Observation features:**
- Bed management (dedicated obs bays)
- Repeat vitals every 1-2 hours
- Repeat doctor review
- Hourly nursing notes

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor selects "Observe" in Disposition modal (intermediate state, not final) | — |
| Write | `emerg_dispositions` INSERT (Decision=Observe), `emerg_arrivals.Status=Observation` | — |
| **Next role gets** | Patient stays on Emergency Patient board with `CurrentState=OBSERVATION`, reassessment timer set | ER Doctor (recurring) |
| Exit | After observation → back to ED Disposition for final decision (Discharge/Admit) | — |

### Stage 9: Reassessment (চক্রাকার)

প্রতি ESI level অনুযায়ী reassessment interval:
- ESI 1: continuous monitoring
- ESI 2: every 1 hour
- ESI 3: every 2 hours
- ESI 4-5: every 4 hours

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor/Nurse opens Reassessment, enters new vitals + ESI judgement | — |
| Write | `emerg_reassessments` INSERT (links Original + New TriageAssessment) | — |
| **Next role gets** | **New ESI=1** → Code Blue auto-activate (chain bypass) | CPR Team |
| | **New ESI=2 (escalated from 3+)** → Bay Assignment (move to higher-acuity bay) | Charge Nurse |
| | **Same/lower** → back to Emergency Patient | ER Doctor |

### Stage 10: Disposition Decision (চূড়ান্ত exit)

**8 possible outcomes:** Discharge / AdmitWard / AdmitICU / Transfer / OR / LAMA / Expired / Observe.

**Discharge bundle includes:**
- Final diagnosis (ICD)
- Discharge medicines (auto-prescription to pharmacy)
- Home care advice
- Follow-up appointment booking
- **Emergency warning signs** (red-flag instructions — "যদি এই symptoms হয়, abilamba ফিরে আসুন")

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | ER Doctor selects decision in Disposition modal | — |
| Write | `emerg_dispositions` INSERT, `emerg_arrivals.Status=Dispositioned`, `emerg_bay_assignments.VacatedAt=now` (bay free, Status=Cleaning), `emerg_emergency_patients.CurrentState` updated | — |
| **Next role gets** | **Discharge** → ACARE Invoice / Billing page (hard redirect) | Billing Clerk |
| | **AdmitWard / AdmitICU** → EmergencyAdmit row auto-create + PAMS Emergency Admissions queue (cross-module write) | Admission Officer (PAMS) |
| | **Transfer / Referral** → Referral slip generator (auto-prefilled condition/treatment/vitals) | Referring Doctor |
| | **LAMA** → LAMA form (reason + Risk Acknowledged consent), then case closes | — |
| | **Expired** → Death certificate + MLC checkbox if applicable | Mortuary / MLC officer |

### Stage 11: Referral / Transfer (বাংলাদেশে খুব common)

**Common referral reasons:** Higher center / ICU unavailable / Specialist unavailable.

**Referral slip auto-fills:**
- Patient condition + vitals snapshot (latest from `emerg_triage_vitals` + `emerg_reassessments`)
- Treatment given (from `emerg_ed_orders` completed list)
- Transfer reason
- Receiving hospital + ambulance booking option

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor selects Transfer in Disposition → referral form opens prefilled | — |
| Write | `emerg_dispositions` INSERT (Decision=Transfer), HandoffNotes captured | — |
| **Next role gets** | Ambulance Dispatcher (if hospital transport) — call auto-created | Dispatcher |

### Stage 12: Medico-Legal / Police Case (MLC)

বাংলাদেশে very important — RTA / Assault / Poisoning / Suicide attempt / Burn / Gunshot — সবই MLC।

**MLC-specific features:**
- Police info (officer name, station, GD entry number)
- Injury diagram (body chart annotation)
- Consent forms (patient/guardian)
- Timestamp-locked event logs (tamper-evident audit)

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Reception checks `IsMlc=true` at registration, or Doctor flags later | — |
| Write | `emerg_arrivals.IsMlc=true` (badge appears on every screen) | — |
| **Next role gets** | MLC officer dashboard auto-lists this case, police notification stub (manual call, system records timestamp) | MLC Officer + Admin |

### Stage 13: Billing (Emergency-specific)

**Billing types (Bangladesh context):** Cash / Corporate / Insurance / Free / Government support.

**Charge sources auto-aggregated:**
- Bed (per-hour ER bay rate)
- Procedure (from completed `emerg_ed_orders` where OrderType=Procedure)
- Medicine (pharmacy dispensed)
- Investigation (lab + imaging completed orders)
- Consultation (doctor visit fee)

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Discharge disposition triggers billing | — |
| Write | ACARE Invoice creates line items from EMERG charges | — |
| **Next role gets** | Billing clerk reviews + collects payment, then patient exits | Billing Clerk → Patient |

### Stage 14: Pharmacy Integration (STAT flow)

ER pharmacy needs ultra-fast turnaround। Features:
- **STAT medicine** queue separate (top priority)
- **Emergency stock** at each bay (auto-replenish trigger)
- **Controlled drugs** double-signature workflow
- **Auto-deduction** from inventory when nurse marks "administered"

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Doctor STAT order → instant pharmacy queue | — |
| Write | `emerg_ed_orders` (OrderType=Med, Priority=STAT) + cross-module pharmacy dispense record | — |
| **Next role gets** | Pharmacist preps STAT, runner delivers to bay, nurse administers + MAR updates | Pharmacist → Runner → Nurse |

### Stage 15: Ambulance / Pre-Arrival (incoming alert)

**Ambulance module hooks:**
- Incoming alert (pre-arrival notification from `emerg_ambulance_calls.EdNotified`)
- ETA countdown live
- Pre-arrival notes (e.g. "STEMI suspected, activate cath lab")
- Paramedic handoff form auto-creates arrival when ambulance "Mark ED Arrived" clicked

| What | Who | Auto-handoff |
|------|-----|--------------|
| Action | Dispatcher clicks "Mark ED Arrived" on incoming call | — |
| Write | `emerg_ambulance_calls.EdArrivedTime=now`, Outcome=Delivered | — |
| **Next role gets** | Patient Arrival registration page opens with ambulance call data prefilled (link via `EmergencyArrivalId`) | ER Reception |

### Real-Time Admin Dashboard (Stage 0 — always visible)

**Live stats on Emergency Dashboard:**
- Waiting count (per ESI level)
- Avg waiting time (door-to-doctor)
- Critical patients (ESI 1-2 active)
- Bay occupancy % (per zone)
- Doctor workload (per attending)
- Active Code Blues
- In-transit ambulances

কোনো specific user-এর কাজ না — সবার জন্য visible monitoring view।

---

## 20. কেন এই chain — Bangladesh hospital reality

| Old way (manual coordination) | New way (linked chain) |
|--------------|----------|
| Reception ফোন করে nurse-কে বলে "patient এলো, triage করো" | Reception save করলেই Triage Nurse-এর screen-এ patient চলে আসে |
| Triage nurse ফোন করে doctor-কে বলে "ESI-2, urgent" | ESI-2 save করলেই Bay Assignment page nurse-এর কাছে hard-redirect হয়, doctor-এর board-এ red row |
| Doctor verbal order দেয়, lost-in-translation | Order system-এ লেখা → nurse task board → cross-dept queue, audit trail সহ |
| ER → ward admission: পেপারওয়ার্ক, phone, multiple register | Disposition=Admit → PAMS-এ auto-list, ID portable, পেপারওয়ার্ক digital |
| Critical patient miss হলে accountability blurred | Every save = timestamped row, role recorded, who-did-what queryable |

> **মূল principle (user-confirmed):** "একজন আকটা কাজ শেষ করলে অন্য জনের কাছে যাবে" — manual coordination নেই, system chain চালায়। **শুধু Code Blue exception** — সেখানে chain bypass করে directly CPR team activate হয় (লাইফ-সেভিং প্রায়োরিটি)।

---

## সম্পর্কিত ডকুমেন্ট

- [../PAMS/PAMS-USER-FLOW.md](../PAMS/PAMS-USER-FLOW.md) — PAMS-এর সম্পূর্ণ flow
- [../PAMS/PAMS-ADMISSION-SOURCES.md](../PAMS/PAMS-ADMISSION-SOURCES.md) — `"ED"` source এখানে use হয়
- [EMERG-USER-MANUAL.md](./EMERG-USER-MANUAL.md) — Role-by-role user manual (auto-redirect details)
- [EMERG-MANUAL-TEST.md](./EMERG-MANUAL-TEST.md) — Button-by-button manual test
- [BRANCH-701-DB-DESIGN.md](./BRANCH-701-DB-DESIGN.md) — Database schema design
