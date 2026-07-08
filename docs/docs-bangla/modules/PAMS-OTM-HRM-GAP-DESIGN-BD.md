# PAMS + OTM + HRM — Gap Design & Real-World Scenario (Bangladesh)

> তৈরি: 2026-07-07 · Branch: `feat/786-wbm_hrm_pams-allignment`
> **Status: PROPOSAL** — নিয়ম অনুযায়ী schema sign-off এর আগে কোনো implementation শুরু হবে না।
> Review base: docs/modules/PAMS.md, OTM.md, HRM.md + full code survey (৪টি parallel review)।

---

## ১. এক নজরে (Executive Summary)

| Module | Doc বলছে | কোড আসলে যেখানে আছে | সবচেয়ে বড় gap |
|--------|----------|---------------------|----------------|
| **PAMS** | 🟡 ~25% stub | **~70% বাস্তব** — request→workup→clearance→checklist→bed→active→discharge পুরো pipeline DB-backed | Waiting-list auto-promote নেই, cancellation এ bed release/refund নেই, master-data page গুলো dummy |
| **OTM** | 🟡 ~25% stub | **~10% বাস্তব** — শুধু OTRequest slice (elective door) | EMERG "OR" disposition **dead-end**, scheduling নেই, OT billing একদমই নেই, safety checklist নেই |
| **HRM** | 🟡 ~10% stub | Duty Roster subsystem **সম্পূর্ণ বাস্তব** (কিন্তু doc এ নেই!) | Leave/Attendance/Holiday/Payroll — **কোনো mapped entity-ই নেই** |

**সবচেয়ে গুরুত্বপূর্ণ সিদ্ধান্ত:** ২০২৬-০৭-০১ এ আমরা lock করেছি — *"EMERG→OT→Admission = এক এপিসোড, এক বিল"*। ER→Admission carryover (`LinkEmergencyInvoiceToAdmissionAsync`) আগেই বানানো। **একমাত্র OT hop টাই বাকি** — সেটাই এই design এর ১ নম্বর slice।

**পণ্যের লক্ষ্য (locked vision):** এই HMS **এক হাসপাতালের জন্য নয়** — এভারকেয়ার-মানের কর্পোরেট হাসপাতাল থেকে গ্রামের ১০-শয্যার ক্লিনিক পর্যন্ত, একই কোডবেস, **per-hospital config flag** দিয়ে। তাই প্রতিটা gap-design এ দুই স্তরের কথা ভাবা হয়েছে — §৫ এ config flag তালিকা, §৬ এ দুই স্তরের দৃশ্যপট (দৃশ্য ১–৩ = কর্পোরেট, দৃশ্য ৪ = গ্রামীণ ক্লিনিক), §৭ এর ফরমগুলোও দুই স্তরেই চলে।

---

## ২. Code Review — feat/786 working tree (আজকের uncommitted কাজ)

### ২.১ যা ঠিক আছে ✅

- **Architecture (WBM অংশ):** `DailyCensusController`, `WbmDashboardController`, `BedMapController` — সব thin controller, `new XxxModel()`, Model→Service→UoW→Repository পুরো মানা হয়েছে।
- **Migration hygiene:** `20260706102407_AddWbmCensusAndDutyRosterWardInCharge` — নতুন column সব nullable বা default-সহ (`WardId` nullable, `IsInCharge` default false), migration এ কোনো data seed নেই, Designer + snapshot ঠিক আছে।
- **DI সম্পূর্ণ:** `IBedStatusService`, census repo/UoW/service সব `Startup.cs:528-533` এ registered।
- **RBAC seeding:** `wbm.census` permission (GET,POST), BedMap GET→GET,POST, menu icon, HousekeepingSupervisor grant — কোনো ফাঁক নেই।
- `GetLastCensusDateAsync` এ `(DateTime?)` cast — খালি টেবিলে crash করবে না (আগের SqlNullValueException শিক্ষা মানা হয়েছে)।

### ২.২ Findings (ঠিক করা দরকার)

| # | Severity | File | সমস্যা |
|---|----------|------|--------|
| F1 | **High (নিয়ম ভঙ্গ)** | `HMS.Web/Areas/PAMS/Controllers/ActiveAdmissionController.cs:25,35,42,104-114` | Controller এ ৯টা service inject করা (নতুন `ICurrentUserService` সহ); নতুন `ShiftBed` action সরাসরি `_bedAllocation.TransferAsync` ডাকে — mandatory thin-controller নিয়মের বিরুদ্ধে। ঠিক করা: `ActiveAdmissionModel.ShiftBedAsync(...)` এ সরানো। (পুরনো PAMS style ও এমন — কিন্তু একই PR এর WBM controller গুলো নিয়ম মানছে, inconsistent।) |
| F2 | **Medium** | `HMS.Services/Areas/WBM/WardCensusService.cs:19-43` | `TakeSnapshotAsync` এ same-day idempotency guard নেই — একদিনে দুইবার click করলে দ্বিতীয় snapshot এ movement ~0 আসবে। guard: আজকের locked snapshot থাকলে block/confirm। |
| F3 | **Medium** | `WardCensusSnapshotRepository.ComputeAsync:33` | প্রথম snapshot এ `windowStart = DateTime.MinValue` — পুরো ইতিহাসের admission/discharge/death "আজকের movement" হিসেবে গোনা হবে। প্রথমবারে movement 0 বা আজকের 00:00 থেকে ধরা উচিত। |
| F4 | **Low** | `WbmDashboardModel.cs:75` vs census | Dashboard এ Occupied = Status + active allocation overlay; census এ শুধু `Status==Occupied` — দুই সংখ্যা আলাদা হতে পারে। semantics এক করা ভালো। |
| F5 | **Low** | `IBedStatusService.cs:22`, `BedStatusService.cs:28` | `ReleaseAsync` dead code — কেউ ডাকে না। হয় reservation-cancel এ ব্যবহার, নয় বাদ। |
| F6 | **Info** | Migration `20260706102407` | ServiceLocationMap এর অসম্পর্কিত schema change (আগের commit 9ba119d8 এর pending model) এই migration এ ঢুকে গেছে। Bug না, কিন্তু নাম misleading — জেনে রাখা। |

---

## ৩. Doc আসলে কী চায়, কেন দরকার, আর duplicate হবে কি না

### ৩.১ PAMS.md — ভর্তি pipeline

**ডক কী চায়:** OPD/ED/elective/referral — সব উৎস থেকে ভর্তির অনুরোধ এক inbox এ; pre-admission workup; টাকার clearance ছাড়া bed নয় (Financial Clearance gate); ৮-ধাপ checklist; bed auto-match + waiting list auto-promote; ভর্তি-পরবর্তী active admission; cancellation ও discharge।

**কেন দরকার (বাংলাদেশ বাস্তবতা):** বাংলাদেশের প্রাইভেট হাসপাতালে ভর্তির সবচেয়ে বড় দুই সমস্যা — (১) **advance/deposit ছাড়া ভর্তি হয়ে বিল আদায় না হওয়া**, (২) **কোন bed খালি তা কেউ নিশ্চিত জানে না** (রেজিস্টার খাতায় চলে)। Financial Clearance gate প্রথমটা ঠেকায়, WBM-linked bed allocation দ্বিতীয়টা।

**কোড কী বলছে:** এই module টা doc এর দাবির চেয়ে অনেক এগিয়ে — ২২ route এর মধ্যে ~১৩টা fully DB-backed। বাকি gap:
- Waiting list আছে, কিন্তু **auto-promote engine নেই** (`WaitingListService.PromoteAsync` শুধু manual click)।
- **Cancellation** record হয়, কিন্তু bed release হয় না, waiting list promote হয় না, refund ACC-তে যায় না।
- `ActiveAdmission` এর Lab Orders/Samples tile **dummy** (LIS branch এর অপেক্ষায় — এটা ইচ্ছাকৃত, swap doc আছে)।
- `AdmissionType`/`NursingCarePlan`/`Sterilization` page dummy অথচ **বাস্তব entity+service বসে আছে** — শুধু wire করা বাকি।
- PatientAdmission এ **Fit-for-Discharge flag নেই** (ডাক্তার mark করবে, ডেস্ক দেখবে)।

**Duplicate check (গুরুত্বপূর্ণ):**
- ❗ **PAMS `BedDefinition` vs FACILITY `RoomUnit`** — দুই জায়গায় bed master, optional FK দিয়ে জোড়া। এটা সত্যিকারের dual-master ঝুঁকি; ভবিষ্যতে RoomUnit-ই একমাত্র সত্য হওয়া উচিত, BedDefinition শুধু class/rate catalog।
- ❗ **`/PAMS/Drug` বাদ দেওয়া উচিত** — আসল ওষুধ master PHAR এর `MedicineInformation` (এবং `PatientChargeLine.MedicineInformationId` ঠিকই সেটাই ধরে)। নতুন কিছু বানানো যাবে না।
- ✅ Billing এ duplicate **নেই** — PAMS নিজের invoice টেবিল বানায়নি, ACARE `Invoice` + `PatientChargeLine` reuse করে (আমাদের locked design)। শুধু খেয়াল: `FinancialClearance.DepositAmount` settle এর আগ পর্যন্ত ACC transaction এর বাইরে একটা parallel খাতা।
- 🗑️ Legacy `PatientBedCharge`/`PatientDrugCharge`/... টেবিলগুলো মৃত — `PatientChargeLine` এ superseded।

### ৩.২ OTM.md — অস্ত্রোপচার journey

**ডক কী চায়:** booking → pre-op → WHO checklist → live case → implant/specimen → PACU → ward। দুইটা **patient-safety hard gate**: ১৮-item Pre-Op Checklist (ward-side) আর ১৯-item WHO Surgical Safety Checklist (Sign In / Time Out / Sign Out) — শেষ না হলে case আগায় না।

**কেন দরকার:** WHO checklist বিশ্বব্যাপী surgical mortality/complication উল্লেখযোগ্যভাবে কমায় — বাংলাদেশে ভুল রোগী/ভুল সাইড অপারেশনের ঘটনা পত্রিকায় নিয়মিত আসে; hospital accreditation ও কর্পোরেট client (insurance) এখন এটা চায়। আর ব্যবসার দিক: **OT-ই হাসপাতালের সবচেয়ে বড় revenue center** — OT charge invoice এ না উঠলে discharge bill এ surgery টাকা হাতে-লেখা হয়, leakage হয়।

**কোড কী বলছে:** ২২ controller এর মধ্যে শুধু `OTRequest` বাস্তব (elective door, full CRUD, Model→Service→UoW→Repo — G0/G1 done)। বাকি ১৭টা `View()` stub, ৪টা master dummy (DbSet-ই নেই)।
- ❌ **EMERG dead-end:** `EdDispositionModel.cs:212` — Decision="OR" হলে শুধু `arrival.Status = "Sent to OR"`, **OTRequest তৈরি হয় না**। অথচ entity তে `EmergencyArrivalId`, `EdDispositionId` column + index আগেই বানানো আছে — শুধু wiring বাকি।
- ❌ **Billing শূন্য:** OTM থেকে কোনো charge কোথাও যায় না। `EnsureAdmissionInvoiceAsync` আছে, PAMS এর ৩ জায়গা থেকে call হয় — OTM থেকে হয় না।
- ❌ **Scheduling entity নেই**, কিন্তু FACILITY তে **OT-1, OT-2 room seeded আছে** (`FacilitySeederService.cs:191-192`, RoomType `OT`) — নতুন theatre master বানানোর দরকার নেই, reuse করব।

**Duplicate check:**
- ✅ Theatre = FACILITY Room (OT RoomType) — নতুন টেবিল **নয়**।
- ✅ OT checklist = PAMS এর `AdmissionChecklistItem` pattern এর কপি (আলাদা টেবিল, একই আকৃতি) — নতুন framework নয়।
- ✅ OT charge = বিদ্যমান `PatientChargeLine` (ChargeType="Procedure", `MedicalServiceId` দিয়ে rate) — নতুন billing টেবিল **নয়**।

### ৩.৩ HRM.md — কর্মী lifecycle + payroll

**ডক কী চায়:** hiring→attendance (biometric)→roster→leave→payroll (১০-ধাপ)→honoraria→PF/TDS→license compliance→appraisal। যুক্তিটা একটা chain: **attendance → roster → payroll → GL**।

**কেন দরকার:** হাসপাতাল ২৪/৭ চলে — nurse কে কোন shift এ, কে ward in-charge, কে ছুটিতে — এটা রোগীর নিরাপত্তার প্রশ্ন (আমাদের DutyRoster এটা already করে ✅)। Payroll/TDS (u/s 52A), PF — এগুলো NBR/শ্রম আইন compliance; BMDC license expiry check রোগী-নিরাপত্তা + আইনি বাধ্যবাধকতা।

**কোড কী বলছে:** ২০টা doc route এর **০টা** বাস্তব। অথচ ২০২৬-০৭-০২ এ বানানো আসল Duty Roster subsystem (`/HRM/DutyRoster`, `MyDuty`, `ShiftOff`, `ShiftOn`, `CoverMaster`, `Shift` master — সব DB-backed, guard-সহ) **doc এ নেই-ই**। Doc এখনো পুরনো dummy `DutyRoaster` কে দেখাচ্ছে।
- ❌ Leave: `LeaveMaster` entity আছে কিন্তু **unmapped** (DbSet নেই), তারিখ string — ব্যবহার-অযোগ্য। "Approved leave" বলতে এখন শুধু `hrm_duty_requests` এর Off request — ওটা roster-coverage, HR leave-খাতা নয়।
- ❌ Attendance: `Punch` entity unmapped (EmployeeId `int`!), `/HRM/Attendance` in-memory dummy। `Employee.FingerId` field আছে — biometric এর ভিত্তি রাখা আছে।
- ❌ Holiday: permission constant আছে (`Permissions.Conf.Holiday`), **entity/page নেই** — orphaned।
- ❌ Payroll: solution এ Payroll/Salary/Payslip নামে **কিছুই নেই**; Employee entity তে salary field-ই নেই।
- ⚠️ আসল Employee CRUD `/HRM/Employee` না — root `/Employee` (Settings permission দিয়ে গেটেড)। `/HRM/Employee` একটা in-memory dummy — বিভ্রান্তিকর।
- ⚠️ Doctor আলাদা entity (ACARE), `ConsultationFee` সেখানেই আছে; `/HRM/DoctorFee` dummy টা ওটার সাথে যুক্ত না।

**Duplicate check:**
- ❗ `/HRM/Employee` dummy আর root `/Employee` আসল — দুইটা Employee page। নতুন কিছু না বানিয়ে HRM menu কে আসলটায় point করানো/সরানো উচিত।
- ✅ Leave আর duty-Off **আলাদা জিনিস** রাখা ঠিক হবে — Off = "এই shift এ নেই" (roster), Leave = "এই দিনগুলো সবেতন/অবেতন ছুটি" (HR খাতা, payroll এ যাবে)। Approve হলে leave → duty exclusion এও প্রভাব ফেলবে (GetOnDutyAsync এ)।

---

## ৪. Gap তালিকা (priority ক্রমে)

### OTM (এক এপিসোড, এক বিল — locked vision এর শেষ টুকরো)

| # | Gap | কেন লাগবে | Design (minimal) |
|---|-----|-----------|------------------|
| O1 | EMERG "OR" → OTRequest wiring | Journey B step 1; এখন dead-end | `EdDispositionModel.RecordDecisionAsync` এ "OR" branch এ `IOTRequestService.AddAsync` — `EmergencyArrivalId`+`EdDispositionId`+`PatientId` set করে। **কোনো schema লাগবে না।** |
| O2 | OT charge → admission invoice | Surgery টাকা bill এ না উঠলে leakage | OTRequest complete হলে `PatientChargeLine` (ChargeType="Procedure") পোস্ট — rate `MedicalService.ServiceFee` থেকে। OTRequest এ nullable `ProcedureServiceId` FK লাগবে। |
| O3 | OT scheduling (হালকা) | কোন OT তে কখন, double-booking ঠেকানো | **নতুন টেবিল নয়** — OTRequest এ nullable `RoomId` FK→facility_rooms (OT-1/OT-2) + বিদ্যমান `ScheduledFromDate/ToDate` ব্যবহার; OTSchedule page = OTRequest গুলোর calendar read + overlap warning। |
| O4 | Pre-Op + WHO checklist (hard gate) | রোগী-নিরাপত্তা; doc এর মূল দাবি | নতুন ছোট টেবিল `otm_ot_checklist_items` (PAMS `AdmissionChecklistItem` এর আদলে)। Gate: PreOp+SignIn+TimeOut শেষ না হলে `SurgeryStatus` → InProgress করা যাবে না। |
| O5 | Master pages আসল করা | Procedure/SurgeryBillingPolicy dummy | পরের ধাপ — O2 এর জন্য আপাতত MedicalService-ই procedure catalog। |

### PAMS (শেষ ঘষামাজা)

| # | Gap | কেন লাগবে | Design (minimal) |
|---|-----|-----------|------------------|
| P1 | Cancellation side-effects | Doc Journey D; এখন শুধু খাতায় লেখা হয় | Cancel এ: active `BedAllocation` vacate (bed→Cleaning), waiting list manual-promote prompt, deposit থাকলে refund-note। wiring only। |
| P2 | Fit-for-Discharge flag | ডাক্তার mark করবে, ডেস্ক bill শুরু করবে | `PatientAdmission` এ nullable `FitForDischargeAt (DateTime?)` + `FitForDischargeByUserId (Guid?)`। |
| P3 | Waiting-list auto-promote | Doc Journey C এর engine | Bed `MarkCleanedAsync`/Available হলে `WaitingListService` কে জানানো — matching top entry কে "Promote suggest" flag। (পুরো auto-allocate নয় — coordinator confirm করবে, minimal।) |
| P4 | Dummy master page → আসল service এ wire | Entity+service বসে আছে, page dummy | `AdmissionType`, `NursingCarePlan`, `Sterilization` page গুলোকে বিদ্যমান service এ যুক্ত করা; `/PAMS/Drug` menu থেকে PHAR এ redirect/বাদ। কোনো schema নেই। |
| P5 | Lab tiles dummy | LIS branch এর অপেক্ষা | **এখন নয়** — ইচ্ছাকৃত dummy, swap doc আছে (ADMISSION-LABTEST-LINK.md)। |
| P6 | RiskScore entity অব্যবহৃত | ডক চায় per-admission risk | পরে — page wiring only, schema আছে। |

### HRM (ভিত্তি — Leave/Attendance/Holiday)

| # | Gap | কেন লাগবে | Design (minimal) |
|---|-----|-----------|------------------|
| H1 | Leave (আসল) | Payroll ও roster দুটোরই ভিত্তি | নতুন `hrm_leave_types` + `hrm_leave_applications` (নিচে schema)। Approve হলে `GetOnDutyAsync` এ exclusion। |
| H2 | Attendance (আসল) | Payroll এর কাঁচামাল; এখন খাতা/dummy | নতুন `hrm_attendance` — আপাতত manual entry, `Employee.FingerId` থাকায় biometric পরে যোগ হবে। |
| H3 | Holiday master | Orphaned permission; attendance/payroll এ লাগবে | নতুন `hrm_holidays` (ছোট)। |
| H4 | HRM.md doc ঠিক করা | Doc পুরনো dummy দেখায়, আসল pages নেই | DutyRoster/MyDuty/ShiftOff/ShiftOn/CoverMaster/Shift doc এ যোগ; DutyRoaster কে "design reference (kept)" মার্ক। |
| H5 | `/HRM/Employee` বিভ্রান্তি | দুই Employee page | HRM menu → আসল Employee CRUD; dummy টা reference হিসেবে থাকবে (আপনার kept-রীতি অনুযায়ী)। |
| H6 | Payroll/Honoraria/PF/TDS/License | বড় compliance chain | **আলাদা phase** — Employee এ salary structure লাগবে; H1+H2 ছাড়া payroll অর্থহীন, তাই আগে ভিত্তি। |

---

## ৫. Locked-Schema Proposal (sign-off চাই)

> নিয়ম: নতুন column সব **nullable/default**; seed data seeder-service + Seed button দিয়ে; migration `dotnet ef migrations add` দিয়ে।

### Slice 1 — OT Episode (O1+O2+O3+O4) ⭐ recommended first

**Schema (মোট: বিদ্যমান টেবিলে ৩টা nullable column + ১টা নতুন ছোট টেবিল):**

```
otm_ot_requests (বিদ্যমান) — ৩টা nullable column যোগ:
  RoomId              Guid?  FK→facility_rooms   (OT-1/OT-2 scheduling)
  ProcedureServiceId  Guid?  FK→MedicalServices  (billing rate উৎস)
  CompletedAt         DateTime?                  (SurgeryStatus=Completed timestamp)

otm_ot_checklist_items (নতুন):
  Id              Guid PK
  OTRequestId     Guid  FK→otm_ot_requests (Restrict)
  Phase           int   enum EnumOtChecklistPhase { PreOp=1, SignIn=2, TimeOut=3, SignOut=4 }
  ItemKey         string(64)     -- e.g. "npo-confirmed", "site-marked"
  ItemLabel       string(256)
  IsChecked       bool  default false
  CheckedByUserId Guid?
  CheckedAt       DateTime?
  Notes           string(512)?
  + index (OTRequestId, Phase)
  -- item সেট seed হবে checklist খোলার সময় service থেকে (PAMS checklist এর মতো), migration এ নয়
```

**Wiring (schema ছাড়া):**
1. `EdDispositionModel.RecordDecisionAsync` — "OR" branch এ OTRequest তৈরি (এক এপিসোড link সহ)। Elective door অপরিবর্তিত (two-door নিয়ম)।
2. OT complete → `IPamsInvoiceService` দিয়ে `PatientChargeLine`(Procedure) পোস্ট admission invoice এ; admission না থাকলে (pure ER day-case) ER invoice এ `BillingItem` — বিদ্যমান pattern।
3. Hard gate: `SurgeryStatus` transition guard service এ — PreOp+SignIn+TimeOut অসম্পূর্ণ থাকলে InProgress block; Completed এর আগে SignOut লাগবে।
4. `/OTM/OTSchedule` page: দিন-ভিত্তিক OT-1/OT-2 কলামে scheduled OTRequest, overlap হলে লাল warning।

### Slice 2 — PAMS finishing (P1+P2+P3+P4)

**Schema (শুধু ২টা nullable column):**

```
pcare_patient_admissions (বিদ্যমান):
  FitForDischargeAt       DateTime?
  FitForDischargeByUserId Guid?
```

বাকি সব wiring (cancellation side-effects, promote-suggest, dummy page→আসল service)।

### Slice 3 — HRM ভিত্তি (H1+H2+H3)

**Schema (৩টা নতুন টেবিল, বিদ্যমান টেবিলে হাত নেই):**

```
hrm_leave_types:
  Id Guid PK · Name string(128) · Code string(16)  -- CL/SL/EL/ML/PL/LWOP/CO
  AnnualQuota decimal(5,1)? · IsPaid bool default true

hrm_leave_applications:
  Id Guid PK
  StaffType int (EnumDutyStaffType — roster এর মতোই polymorphic: Doctor+Employee দুই-ই)
  StaffId Guid
  LeaveTypeId Guid FK→hrm_leave_types
  StartDate date · EndDate date · Reason string(512)?
  Status int (Pending/Approved/Rejected — EnumDutyRequestStatus reuse)
  DecidedByUserId Guid? · DecidedAt DateTime?
  + index (StaffType, StaffId, StartDate)

hrm_holidays:
  Id Guid PK · Name string(128) · HolidayDate date · Notes string(256)?
```

**Wiring:** `GetOnDutyAsync` এ approved leave exclusion (duty-Off এর পাশে); LeaveManagement page (thin controller + model, নিয়মমাফিক); Holiday page + orphaned permission জোড়া লাগানো। Leave আর duty-Off এর সম্পর্ক: leave approve হলে ওই তারিখের roster row গুলোতে সতর্কতা দেখাবে (auto-delete নয়)।

### Per-hospital config flags — এভারকেয়ার-মান বনাম গ্রামীণ ক্লিনিক

> একই feature, দুই স্তরে দুই আচরণ। Flag গুলো এখন **design-only** (নাম lock করছি); রাখার জায়গা পরে ঠিক হবে (GeneralConfig বা hospital settings টেবিল) — সেটা আলাদা সিদ্ধান্ত, এই slice গুলোর blocker নয়। Slice 1–3 এর কোড লেখা হবে যেন default = কর্পোরেট আচরণ, আর flag দিয়ে শিথিল করা যায়।

| Flag (প্রস্তাবিত নাম) | এভারকেয়ার-মান (default) | গ্রামীণ ক্লিনিক | কোন slice এ লাগে |
|---|---|---|---|
| `Otm.HardGate` | **on** — PreOp+WHO checklist শেষ না হলে case আগায় না | off/soft — checklist দেখাবে, কিন্তু শুধু warning; এক ডাক্তারের ক্লিনিকে MD-override বলে কেউ নেই | Slice 1 (O4) |
| `Otm.TheatreCount` | ২+ (OT-1, OT-2 … FACILITY room) | ১ — schedule page এক কলামে নামবে, overlap-warning তবু কাজ করবে | Slice 1 (O3) |
| `Otm.AutoChargeOnComplete` | on — Complete করলেই Procedure charge | on (দুই স্তরেই!) — গ্রামের ক্লিনিকেই হাতে-লেখা slip এ leakage সবচেয়ে বেশি | Slice 1 (O2) |
| `Pams.FinancialClearanceGate` | **on** — deposit/pre-auth ছাড়া bed নয় | soft — অঙ্গীকারনামায় (under-taking) ভর্তি চলে; গ্রামে অগ্রিম চাইলে রোগী পাশের ক্লিনিকে চলে যায় | বিদ্যমান gate এ flag বসবে |
| `Pams.WaitingListEngine` | on — promote-suggest চালু | off — ১০ শয্যার ক্লিনিকে waiting list খাতাই যথেষ্ট | Slice 2 (P3) |
| `Hrm.LeaveApproval` | দুই ধাপ — supervisor→HR | এক ধাপ — মালিক/ইনচার্জ সরাসরি approve | Slice 3 (H1) |
| `Hrm.AttendanceSource` | Biometric (BDI sync, `Employee.FingerId`) | Manual — খাতা থেকে দিনে একবার entry | Slice 3 (H2) |
| `Wbm.CensusRequired` | on — রাত ১২টার snapshot বাধ্যতামূলক (DGHS মাসিক রিটার্নের ভিত্তি) | on — **দুই স্তরেই লাগবে**; সরকারি রিটার্ন সবাইকে দিতে হয়, গ্রামের ক্লিনিকে এটাই সবচেয়ে দরকারি রিপোর্ট | এই branch (census) |

মূল কথা: **কোনো feature দুইবার বানানো হবে না** — এক টেবিল, এক service; শুধু gate/step গুলো flag এ শিথিল হয়।

### খোলা সিদ্ধান্ত (আপনার সিলমোহর লাগবে)

1. **Leave/Attendance polymorphic নাকি Employee-only?** — প্রস্তাব: Leave = polymorphic (ডাক্তারও ছুটি নেয়, roster ও polymorphic); Attendance = **Employee-only** আপাতত (ডাক্তার punch করে না, honoraria-ভিত্তিক)।
2. **OT checklist item সেট** — PreOp ১৮ + WHO ১৯ item এর তালিকা §৭.৩–৭.৪ এ দিয়েছি; কম/বেশি করবেন কি না।
3. **Slice ক্রম** — প্রস্তাব ১→২→৩; আপনি বদলাতে পারেন।

---

## ৬. বাস্তব দৃশ্যপট (Real-World Scenario)

### দৃশ্য ১ — সড়ক দুর্ঘটনা: ER → OT → ভর্তি → ছাড়পত্র (এক এপিসোড, এক বিল)

> রাত ১১টা। ঢাকা-চট্টগ্রাম মহাসড়কে মোটরসাইকেল দুর্ঘটনা। ৩২ বছরের **রফিক** কে ambulance এ আনা হলো — ডান পায়ে open fracture, রক্তক্ষরণ।

1. **ER triage** — EMERG Quick Entry তে registration + triage (ESI-2), ER bed এ। ✅ *সিস্টেমে আছে* — ER invoice auto-create, bed per-minute billing চালু।
2. **Doctor consultation** — X-ray order, ব্যথার ওষুধ store থেকে। ✅ *আছে* — সব charge ER invoice এ জমছে।
3. **সিদ্ধান্ত: জরুরি অপারেশন** — ডাক্তার disposition এ **"OR"** দিলেন। ❌ **এখানেই gap O1:** এখন শুধু status বদলায়, OT কেউ জানতেই পারে না — রাতের OT nurse কে **ফোনে** বলতে হয়, কাগজে slip পাঠাতে হয়। *Slice 1 এর পর:* disposition দিলেই OTRequest তৈরি — OT board এ রফিকের নাম, procedure, surgeon উঠে যাবে।
4. **OT তে** — ভুল পা কাটা ঠেকানোর পাহারা: ward-side PreOp checklist (সম্মতিপত্র সই? NPO? site mark?) তারপর WHO Sign In / Time Out। ❌ **gap O4:** এখন এসব কাগজের খাতায়, কেউ যাচাই করে না। *Slice 1 এর পর:* checklist অসম্পূর্ণ থাকলে case "In Progress" করাই যাবে না — hard gate।
5. **অপারেশন শেষ** — ORIF with implant। ❌ **gap O2:** surgery র ৪৫,০০০ টাকা এখন হাতে-লেখা slip এ — discharge এর দিন খুঁজে না পেলে হাসপাতালের লস। *Slice 1 এর পর:* Complete করার মুহূর্তে `PatientChargeLine` এ Procedure charge পোস্ট।
6. **Ward এ ভর্তি** — EMERG→PAMS handoff। ✅ *আছে* — admission তৈরি, ER invoice এর সব item admission invoice এ carryover (`LinkEmergencyInvoiceToAdmissionAsync`), bed Occupied।
7. **৭ দিন পর ছাড়পত্র** — ✅ *আছে* — bill Paid না হলে discharge block; bed-day গুলো segment ধরে auto-bill; bed → Cleaning। ❌ **gap P2:** ডাক্তারের "fit for discharge" বলার কোনো জায়গা নেই — এখন মুখে মুখে।

**ফলাফল Slice 1+2 এর পর:** ER-এর স্যালাইন থেকে OT-র implant হয়ে ward-এর bed ভাড়া — **এক বিলের এক কাগজে**, রফিকের পরিবার একবারই টাকা দেবে, হাসপাতালের এক টাকাও leak হবে না।

### দৃশ্য ২ — নির্ধারিত (elective) অপারেশন: গলব্লাডার স্টোন

> **সালমা বেগম**, ৪৮ — OPD তে surgeon দেখে lap chole র সিদ্ধান্ত। 

1. Admission request (Elective) → planned grid → pre-admission workup এ pre-op lab → cost estimate → deposit নিয়ে financial clearance। ✅ *পুরোটা সিস্টেমে আছে, বাস্তব DB।*
2. Surgeon elective door দিয়ে `/OTM/OTRequest/Add` এ case তুলবেন। ✅ *আছে (G1)।* ❌ কিন্তু কোন OT, কোন সময় — **gap O3**; আজ দুইটা surgeon একই OT-1 চাইলে ধরা পড়বে না।
3. অপারেশন + বিল + ছাড়পত্র — দৃশ্য ১ এর মতো।

### দৃশ্য ৩ — নার্স রোস্টার, ছুটি আর সেন্সাস (HRM+WBM)

> মহিলা মেডিসিন ward — Sister-in-Charge **নাসরিন**। মাসের রোস্টার `/HRM/DutyRoster` এ, তিনি ward in-charge হিসেবে marked। ✅ *এই branch এই বানানো হয়েছে।*

1. নার্স **শিমু** র মেয়ের অসুখ — `/HRM/MyDuty` থেকে Off request, supervisor approve করলে cover-সহ roster এ উঠল। ✅ *আছে।*
2. কিন্তু শিমু চাইছে ৫ দিনের **অর্জিত ছুটি (EL)** — ❌ **gap H1:** এটা duty-Off না, HR leave — যার কোনো খাতা-ই সিস্টেমে নেই; এখনো কাগজের দরখাস্ত, মাস শেষে হিসাব মেলে না।
3. মাস শেষে বেতন — কে কদিন এসেছে? ❌ **gap H2:** attendance dummy; বেতন এখনো Excel এ।
4. রাত ১২টায় নাসরিন **দৈনিক শয্যা বিবরণী** নেবেন — ✅ *এই branch এর নতুন census feature* — তবে F2/F3 guard গুলো লাগবে যেন double-click বা প্রথম snapshot এ হিসাব না ঘেঁটে যায়।

### দৃশ্য ৪ — গ্রামের ক্লিনিক: "আল-শেফা জেনারেল হাসপাতাল", ১০ শয্যা, উপজেলা সদর

> মালিক-ডাক্তার **ডাঃ মজুমদার**, একজন ভিজিটিং surgeon সপ্তাহে দুই দিন আসেন। একটাই OT, রিসেপশনে একজন, নার্স চারজন, ওয়ার্ডবয় দুইজন। কম্পিউটার একটা — রিসেপশনেই।

1. **ভর্তি** — গর্ভবতী **আয়েশা** কে রাতে আনা হলো, সিজার লাগবে। রিসেপশনে ভর্তি ফরম (§৭.১) — কিন্তু অগ্রিম চাওয়ার সুযোগ নেই, স্বামী বলল "ধান বেচে দেব"। `Pams.FinancialClearanceGate=soft` — অঙ্গীকারনামা টিক দিয়ে ভর্তি এগোয়, deposit ঘরে ০ লেখা থাকে। *একই pipeline, gate টা শুধু নরম।*
2. **OT** — একটাই theatre; `Otm.TheatreCount=1` এ schedule page এক কলাম। ভিজিটিং surgeon এর দিন অনুযায়ী OTRequest এর `ScheduledFromDate` — দুইটা সিজার ঘেঁষাঘেঁষি পড়লে overlap-warning এখানেও বাঁচায়। WHO checklist `Otm.HardGate=soft` — screen এ ১৯ item দেখাবে, নার্স টিক দেবে, কিন্তু আটকাবে না (দল ছোট, তবু কাগজটা সিস্টেমে থাকল — পরে DGHS/ভোক্তা-অধিকার তদন্তে এটাই প্রমাণ)।
3. **বিল** — গ্রামের ক্লিনিকেই surgery-র টাকা হাতে-লেখা slip এ সবচেয়ে বেশি হারায়; `Otm.AutoChargeOnComplete` দুই স্তরেই on — সিজার শেষ মানেই ৳১৫,০০০ charge line। ছাড়ের দিন এক কাগজে bed ভাড়া + ওষুধ + OT — মোট থেকে ধান-বেচা টাকা জমা।
4. **স্টাফ** — চার নার্সের রোস্টার সেই একই `/HRM/DutyRoster` — শুধু ward একটাই। ছুটির দরখাস্ত `Hrm.LeaveApproval=এক ধাপ` — ডাঃ মজুমদার নিজেই approve। হাজিরা খাতা থেকে দিনে একবার manual entry (`Hrm.AttendanceSource=Manual`)।
5. **সরকারি রিটার্ন** — মাস শেষে উপজেলা স্বাস্থ্য কর্মকর্তার অফিসে শয্যা-বিবরণী জমা দিতে হয় — census snapshot থেকে প্রিন্ট (§৭.৬), হাতে খাতা টানা বন্ধ।

**শিক্ষা:** এভারকেয়ার আর আল-শেফা — **একই টেবিল, একই service, একই ফরম**; পার্থক্য শুধু flag এ। এ জন্যই কোনো slice এ "ছোট হাসপাতালের আলাদা সরল টেবিল" বানানো হবে না।

---

## ৭. হাসপাতালের ছাপানো ডকুমেন্ট (Prescribed Forms — বাংলা)

> বাংলাদেশের হাসপাতালে রোগী-মুখী ছাপানো কাগজ বাংলায় হওয়া বাধ্যতামূলক-প্রায় — রোগীর সই মানে *বুঝে* সই। প্রতিটা ফরমের ক্ষেত্র (field) সরাসরি আমাদের entity তে map করা, যেন print page বানালে dummy না হয়।
>
> **দুই স্তরেই একই ফরম:** এভারকেয়ার-মানের হাসপাতাল হেডারে নিজের লোগো/ইংরেজি সাব-টাইটেল ছাপবে, গ্রামের ক্লিনিক শুধু বাংলা — layout এক, hospital-profile থেকে হেডার আসবে। আলাদা "সরল সংস্করণ" ফরম বানানো হবে না; খালি ঘর খালিই ছাপা হবে (যেমন insurance ঘর গ্রামের ক্লিনিকে ফাঁকা যায়)।

### ৭.১ রোগী ভর্তি ফরম (Admission Form) — backs: `PatientAdmission` + `PatientAdmissionRequest`

```
[হাসপাতালের নাম ও লোগো]                     ভর্তি নং: ______ (AdmissionNo)
                    রোগী ভর্তি ফরম
রোগীর নাম: ____________________  বয়স: ____  লিঙ্গ: ____  (Patient)
অভিভাবক/স্বামী/পিতা: ____________________
ঠিকানা: ____________________  মোবাইল: ____________
ভর্তির তারিখ ও সময়: ____________ (AdmissionDate)
ভর্তির ধরন: □ পরিকল্পিত  □ জরুরি  □ রেফার্ড  (Journey)
বিভাগ: __________ ডাক্তার: __________ (DoctorId)
সম্ভাব্য রোগ নির্ণয়: ____________________ (ProbableDiagnosis)
ওয়ার্ড/কেবিন: ______ শয্যা নং: ______ (BedAllocation→RoomUnit)
অগ্রিম জমা: ________ টাকা  (FinancialClearance.DepositAmount)
অঙ্গীকারনামা: আমি হাসপাতালের নিয়মকানুন মানিয়া চলিতে সম্মত আছি...
রোগী/অভিভাবকের স্বাক্ষর: ________  ভর্তি কর্মকর্তার স্বাক্ষর: ________
```

### ৭.২ অস্ত্রোপচারের সম্মতিপত্র (Informed Consent) — backs: `OTRequest` (+ checklist item "consent-signed")

```
                অস্ত্রোপচার ও অবেদন (অ্যানেসথেসিয়া) সম্মতিপত্র
আমি/আমরা নিম্নস্বাক্ষরকারী, রোগী ____________ (ভর্তি নং ______) এর
নিজে/আইনানুগ অভিভাবক হিসাবে ঘোষণা করিতেছি যে —
১। ডাঃ ____________ আমাকে রোগ ও প্রস্তাবিত অস্ত্রোপচার
   "____________________" (ProcedureName) সম্পর্কে বাংলায় বুঝাইয়া বলিয়াছেন।
২। অস্ত্রোপচারের সম্ভাব্য ঝুঁকি — রক্তক্ষরণ, সংক্রমণ, অবেদনজনিত জটিলতা,
   প্রয়োজনে রক্ত সঞ্চালন — সম্পর্কে আমি অবগত আছি।
৩। অস্ত্রোপচার চলাকালে জীবন রক্ষার্থে প্রয়োজনীয় অতিরিক্ত ব্যবস্থা গ্রহণে
   আমার সম্মতি রহিল।
৪। আমি স্বেচ্ছায়, সুস্থ মস্তিষ্কে এই সম্মতি প্রদান করিলাম।
রোগী/অভিভাবকের স্বাক্ষর ও তারিখ: ____________  সম্পর্ক: ______
সাক্ষীর স্বাক্ষর: ____________   চিকিৎসকের স্বাক্ষর: ____________
```

### ৭.৩ প্রি-অপারেটিভ চেকলিস্ট — ওয়ার্ড (১৮ item) — backs: `otm_ot_checklist_items` Phase=PreOp

| # | ItemKey | বাংলা লেবেল |
|---|---------|-------------|
| ১ | identity-verified | রোগীর পরিচয় ও wristband যাচাই |
| ২ | consent-signed | অস্ত্রোপচারের সম্মতিপত্র স্বাক্ষরিত |
| ৩ | anesthesia-consent | অবেদন সম্মতিপত্র স্বাক্ষরিত |
| ৪ | npo-confirmed | নির্ধারিত সময় হইতে অভুক্ত (NPO) |
| ৫ | site-marked | অস্ত্রোপচারের স্থান চিহ্নিত |
| ৬ | pre-op-bath | অপারেশনপূর্ব গোসল সম্পন্ন |
| ৭ | jewellery-removed | গহনা/দাঁতের পাটি/নেইলপলিশ অপসারিত |
| ৮ | iv-access | IV ক্যানুলা স্থাপিত |
| ৯ | antibiotic-given | প্রফাইল্যাকটিক অ্যান্টিবায়োটিক প্রদত্ত |
| ১০ | blood-arranged | রক্ত সংগ্রহ/ক্রসম্যাচ সম্পন্ন |
| ১১ | labs-attached | পরীক্ষার রিপোর্ট ফাইলে সংযুক্ত |
| ১২ | imaging-attached | এক্স-রে/সিটি/এমআরআই ফিল্ম সঙ্গে |
| ১৩ | allergy-checked | অ্যালার্জির তথ্য যাচাই ও ব্যান্ড |
| ১৪ | vitals-recorded | সর্বশেষ ভাইটাল লিপিবদ্ধ |
| ১৫ | dentures-glasses | চশমা/শ্রবণযন্ত্র হেফাজতে |
| ১৬ | bladder-empty | মূত্রথলি খালি/ক্যাথেটার |
| ১৭ | ot-dress | OT পোশাক ও ক্যাপ পরানো |
| ১৮ | file-complete | রোগীর ফাইল ও ওষুধপত্র সম্পূর্ণ |

### ৭.৪ WHO সার্জিক্যাল সেফটি চেকলিস্ট (১৯ item, ৩ ধাপ) — backs: Phase=SignIn/TimeOut/SignOut

**সাইন ইন (অবেদনের পূর্বে — ৭):** রোগীর পরিচয়/স্থান/প্রক্রিয়া/সম্মতি নিশ্চিত · অস্ত্রোপচারের স্থান চিহ্নিত · অবেদন যন্ত্র ও ওষুধ পরীক্ষিত · পালস অক্সিমিটার সচল · অ্যালার্জি জানা আছে কি · শ্বাসনালি/অ্যাসপিরেশন ঝুঁকি · ৫০০ মি.লি.+ রক্তক্ষরণের আশঙ্কা ও রক্ত প্রস্তুতি।

**টাইম আউট (চামড়া কাটার পূর্বে — ৭):** দলের সকলের নাম ও ভূমিকা ঘোষণা · রোগী-স্থান-প্রক্রিয়া সরবে নিশ্চিত · অ্যান্টিবায়োটিক গত ৬০ মিনিটে · সার্জনের সংকটময় ধাপ/সময়/রক্তক্ষরণ পূর্বাভাস · অবেদনবিদের রোগী-বিষয়ক উদ্বেগ · নার্সিং দলের যন্ত্রপাতি-জীবাণুমুক্তি নিশ্চিতকরণ · প্রয়োজনীয় ইমেজিং প্রদর্শিত।

**সাইন আউট (রোগী OT ত্যাগের পূর্বে — ৫):** প্রক্রিয়ার নাম লিপিবদ্ধ · যন্ত্র-গজ-সূচ গণনা সম্পূর্ণ · নমুনার লেবেল (রোগীর নামসহ) পঠিত · যন্ত্রপাতির কোনো সমস্যা ছিল কি · পুনরুদ্ধার (recovery) বিষয়ে মূল নির্দেশনা।

### ৭.৫ ছাড়পত্র / ডিসচার্জ সার্টিফিকেট — backs: `PatientAdmission` discharge fields + `DischargeSummary.cshtml` (✅ print page আছে)

```
                          ছাড়পত্র
রোগীর নাম: ______ ভর্তি নং: ______ ওয়ার্ড/শয্যা: ______
ভর্তির তারিখ: ______ ছাড়ের তারিখ: ______ (DischargeDate)
রোগ নির্ণয়: ____________________ (DischargeDiagnosis)
চিকিৎসা/অস্ত্রোপচার: ____________________
ছাড়ের সময় অবস্থা: □ সুস্থ □ উন্নত □ রেফার্ড □ স্বেচ্ছায় (DAMA)
পরামর্শ: ____________________ (DischargeAdvice)
বাড়ির ওষুধ: (DischargePrescriptionId → prescription print)
পুনরায় দেখা: ______ তারিখে, ______ বিভাগে
চিকিৎসকের স্বাক্ষর ও সিল: ____________
```

### ৭.৬ দৈনিক শয্যা বিবরণী (Daily Bed Census) — backs: `WardCensusSnapshot` (✅ এই branch এ বানানো)

```
তারিখ: ______            দৈনিক শয্যা বিবরণী            প্রস্তুতকারী: ______
ওয়ার্ড | মোট শয্যা | ভর্তি | খালি | পরিচ্ছন্নতাধীন | অচল | নতুন ভর্তি | ছাড় | রেফার্ড | মৃত্যু
(প্রতি ward এক সারি — TotalBeds/Occupied/Vacant/Cleaning/OutOfService/Admissions/Discharges/Referred/Deaths)
নার্সিং সুপারভাইজারের স্বাক্ষর: ________ (PreparedBy, IsLocked=true)
```

### ৭.৭ মাসিক ডিউটি রোস্টার শিট — backs: `hrm_duty_rosters` + `Shift` (✅ আছে; print view বানানো বাকি)

```
মাস: ______ ওয়ার্ড: ______ ইনচার্জ: ______ (IsInCharge)
নাম / পদবি | ১ | ২ | ৩ | ... | ৩১   (ঘরে: স (সকাল)/বি (বিকাল)/র (রাত)/ছু (ছুটি))
শিফট সময়: সকাল ৭টা–২টা, বিকাল ২টা–৯টা, রাত ৯টা–সকাল ৭টা (Shift.StartTime/EndTime)
```

---

## ৮. Sign-off চেকলিস্ট

- [ ] **F1–F5 branch fix** — ActiveAdmission model refactor + census guards (schema নেই, আজই করা যায়)
- [ ] **Slice 1 — OT Episode** schema: OTRequest ৩ nullable column + `otm_ot_checklist_items` টেবিল
- [ ] **Slice 2 — PAMS finishing** schema: PatientAdmission ২ nullable column
- [ ] **Slice 3 — HRM ভিত্তি** schema: `hrm_leave_types` + `hrm_leave_applications` + `hrm_holidays`
- [ ] খোলা সিদ্ধান্ত ১–৩ (§৫) — polymorphic leave? Employee-only attendance? slice ক্রম?
- [ ] Config flag তালিকা (§৫) — নাম ও default আচরণ ঠিক আছে কি; flag রাখার জায়গা (GeneralConfig নাকি নতুন hospital-settings) পরের আলোচনা
- [ ] Doc আপডেট: HRM.md এ আসল roster pages; PAMS.md/OTM.md status সংশোধন

> সই হওয়ার পর প্রতিটা slice: entity → configuration → `dotnet ef migrations add` → repository/UoW → service → thin controller + model → view → RBAC seeding → Seed button data।
