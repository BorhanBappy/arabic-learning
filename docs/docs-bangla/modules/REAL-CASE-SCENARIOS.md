# Real Case Scenarios — EMERG → OTM → PAMS/WBM (Client Demo + Configurability)

**Companion to:** [EMERG-OT-ADMISSION-EPISODE.md](EMERG-OT-ADMISSION-EPISODE.md) (G1–G6 locked there)
**Status:** 📝 DRAFT 2026-07-02 — scenario + role map + config flags. **Awaiting user lock before any code.**
**Product goal:** এই প্রজেক্ট বানিয়ে বিভিন্ন client (হাসপাতাল)-কে দেখানো হবে — "আমাদের এই এই feature আছে, আপনারা ব্যবহার করবেন কি?" তাই feature গুলো **configurable** হতে হবে, যেন **ছোট ক্লিনিক থেকে বড় হাসপাতাল** — সবাই একই সিস্টেম চালাতে পারে।

> **বাংলা TL;DR:** মাথা-ফাটা রোগী সোজা ER → ডাক্তার আগে দেখে → সরাসরি OT pass → slip-এ **দুইটা room: Cash Counter + OT** → (hospital চাইলে) advance → অপারেশন → PAMS desk **শুধু WARD** ঠিক করে (Ortho case = Ortho ward) → ward-এর **Nurse Station BED** দেয় → vitals/ওষুধ/দুই ধরনের ডাক্তার রাউন্ড → discharge-এ এক বিল। 
> সুখবর: desk-ward/nurse-bed ভাগ, দুই-type রাউন্ড, multi-step QR slip — **কোডে আগেই আছে**। যা নেই: ER→OT bridge, OT টিম alignment, OT billing, configurable advance।
> **মূল নিয়ম (§1.5):** এক কাজ শেষ = পরের কাজ পরের role-এর **queue-তে task** হিসেবে পড়ে — কোনো redirect chain না; ভিন্ন role ভিন্ন কাজ।

---

## 1. Scenario A (PRIMARY) — Head-bleeding trauma, direct to OT

> রোগী মাথায় রক্তপাত নিয়ে এলো। কেউ একজন তাকে সরাসরি Emergency-তে নিয়ে এলো।
> ডাক্তার **আগে রোগী দেখে** (কাগজপত্র পরে) — সিদ্ধান্ত: এখনই অপারেশন লাগবে।
> রোগী সরাসরি OT-তে যাবে। অপারেশন শেষে ORTHOPEDIC ward-এ ভর্তি (Medicine ward-এ না)।

### Step-by-step: real event → staff → system → today's status

| # | বাস্তবে যা ঘটে | কে করে (Staff) | System-এ যা হওয়ার কথা | আজকের অবস্থা |
|---|---|---|---|---|
| 1 | রোগী রক্তাক্ত অবস্থায় ER-এ ঢুকলো, ডাক্তার **আগে দেখলো** | ER Duty Doctor | চিকিৎসা আগে, কাগজ পরে — **Quick Entry** দিয়ে ১ মিনিটে register+triage এক save-এ (identity anchor `EmergencyArrival` তৈরি হয়) | ✅ আছে (EMERG Quick Entry, 2026-06-17) |
| 2 | ডাক্তার বললো: এখনই OT | ER Doctor | `EdDisposition.Decision="OR"` → **auto `OTRequest` তৈরি** (PatientId + ArrivalId + DispositionId সহ) | ❌ **G2** — এখন dead-end |
| 3 | ER-এ টাকা বাকি থাকলেও OT আটকাবে না | — | In-house decision-এ payment gate skip | ❌ **G5** |
| 4 | **OT টিম জোগাড়** — সার্জন, anaesthetist, OT nurse কে available? | OT In-charge | OTRequest-এ team assignment; on-duty staff আসবে WBM-এর `StaffSchedule`+`Shift` roster থেকে | ❌ **G7 (নতুন)** — OTM-এ team ধারণাই নেই |
| 5 | Pass slip-এ **দুইটা room number: ① Cash Counter ② OT-1** | System (print) | `PatientRouteSlip` + ২টা `RouteStep` (QR সহ, floor/room label snapshot) — ROUTING module-এ **base আগেই আছে** (`ManualIssue` type) | ⚠️ **G8 (নতুন)** — infra ✅, OT-র সাথে wiring ❌ |
| 6 | রোগীর লোক Cash Counter-এ **advance** দেয় — *কিন্তু কোনো hospital চায়, কোনোটা চায় না* | Cash Counter Staff | Advance = episode `Invoice.PaidAmount += X` (G6); hospital config: **Required / Optional / Off** | ❌ **G6 + G9 (নতুন config)** |
| 7 | অপারেশন চললো — সেলাই, anaesthesia, implant খরচ হলো | OT Nurse (записи), Surgeon, Anaesthetist | প্রতিটা item → `PatientChargeLine("OT")` — `AddOtChargeAsync` | ❌ **G3** |
| 8 | OT শেষ → রোগীর bed লাগবে, **Orthopedic ward-এ** | OT Staff / রোগীর লোক PAMS desk-এ জানায় | OT থেকে **Admission Request** তৈরি (Source="OT") যেন PAMS desk এ Patient ID দিয়ে **search করে পায়** | ❌ **G4** |
| 9 | PAMS desk: Patient ID দিয়ে খুঁজলো → Accept → **WARD ঠিক করলো** (Ortho) | PAMS Admission Officer | Admission Request tab → search → Accept → `ReserveWardAsync` (শুধু ward, bed না) — surgery-র department দেখে ward **suggest** হবে | ✅ Accept+2-step আছে; ⚠️ **G10** dept→ward suggest নেই |
| 10 | ছোট **receipt**: floor + room number লেখা | PAMS Officer | Ward-assign slip print (available bed count-ও দেখা যায়) | ⚠️ **G11 (নতুন, ছোট)** — bed map ✅, slip print ❌ |
| 11 | Ward-এ পৌঁছালো → **Nurse Station BED দিলো** | Ward Nurse | `AssignBedToReservationAsync` — nurse station থেকে bed pick (NURSESTATION RoomUnit আছে) | ✅ আছে (2-step allocation step-2) |
| 12 | রুটিন কাজ: vitals, ওষুধ, nurse round | Ward Nurse | `AdmissionVitals` (BP/HR/SpO2/GCS ~৪ ঘণ্টা পরপর), `MedicineAdministration` dose log | ✅ আছে |
| 13 | **দুই ধরনের ডাক্তার ভিজিট** — duty doctor + main doctor (consultant) — *hospital চাইলে* | Duty Doctor, Consultant | `DoctorRound` — Duty/Consultant **দুই type আগেই আছে**; কোনটা চালু থাকবে → config | ✅ আছে; ⚠️ config flag শুধু (G9) |
| 14 | Discharge — ER+OT+Bed+ওষুধ **এক বিল, একবার settle** | PAMS Officer + Cash Counter | `RecordAdmissionPaymentAsync` = Σ ChargeLines − advances | ✅ আছে (OT lines এলে自 ধরবে) |

**মোট চিত্র:** ধাপ ১৪টার মধ্যে ৬টা পুরো ✅, ৩টা ⚠️ (ছোট কাজ), ৫টা ❌ — এবং ❌ গুলোর সবই EMERG-OT-ADMISSION-EPISODE-এর G1–G6 + এই ডকের নতুন G7–G9।

---

## 1.5 🔑 Core principle — Task-queue handoff, NO redirect chain (LOCKED direction)

> **এক কাজ শেষ হলে পরের কাজ পরের role-এর queue-তে TASK হিসেবে পড়বে।
> ভিন্ন role ভিন্ন কাজ করবে — কেউ route/redirect করে একজনকে দিয়ে
> একটার পর একটা করাবে না।** *(User decision 2026-07-02.)*

এটা house pattern-এরই সম্প্রসারণ (EMERG two-face pages: never auto-redirect;
PAMS stage pages: task panel, no cross-controller redirect) — এখন **cross-module
handoff-এও একই নিয়ম**। যে কাজ শেষ করলো তার screen ওখানেই শেষ; পরের কাজটা
পরের role-এর নিজের worklist-এ নিজে থেকে হাজির হবে।

### Handoff-queue map — কে শেষ করলে কার queue-তে কী পড়ে

| যে কাজ শেষ হলো (role) | যে task তৈরি হয় | কার queue-তে পড়ে | কোন পাতা | অবস্থা |
|---|---|---|---|---|
| ER doctor: Decision="OR" | নতুন OT case (Pending) | **OT In-charge** | OTM OTRequest Index = OT-র inbox | ❌ G2 (+G0) |
| Slip print হলো | advance collection (config হলে) | **Cash Counter** | slip-এর QR → invoice lookup | ❌ G8+G6 |
| OT In-charge: টিম assign | surgery task | **Surgeon/Anaesthetist** | OT case board | ❌ G7 |
| Surgery + PACU done | admission request (Source="OT") | **PAMS desk** | PAMS AdmissionRequest inbox — ED→PAMS এভাবেই কাজ করে ✅, OT-র জন্য একই pattern | ❌ G4 |
| PAMS desk: Accept + ward reserve | pending-bed task | **Ward Nurse** (সেই ward-এর nurse station) | ❌ **নেই — G12 (নতুন):** এখন bed assign হয় desk-এর AdmissionChecklist-এর ভেতরে; nurse-এর নিজের queue পাতা লাগবে (`BedAllocation.Status="WardReserved"` filter by ward) | ❌ G12 |
| Nurse: bed দিলো | রুটিন care task (vitals due, ওষুধ due, round) | **Ward Nurse / Duty Doctor / Consultant** | AdmissionVitals, MedicineAdministration, DoctorRound | ✅ আছে |
| Discharge শুরু | final settle | **Cash Counter / PAMS desk** | RecordAdmissionPayment | ✅ আছে |

**নিয়ম তিনটা:**
1. প্রতিটা role-এর একটা **নিজস্ব inbox/queue** থাকবে — সে শুধু নিজের queue দেখে কাজ করে
2. কাজ শেষ = পরের queue-তে row insert (status-driven), **redirect না**
3. একটা task-এর মালিক একটাই role — কে করলো তা `PerformedBy`/audit-এ থাকবে

---

## 2. Scenario B — একই রোগী, ছোট হাসপাতাল/ক্লিনিক (config-এর পার্থক্য)

ছোট হাসপাতালে আলাদা triage nurse নেই, PAMS desk-ও ছোট, advance-এর কড়াকড়ি নেই:

| ধাপ | বড় হাসপাতাল | ছোট হাসপাতাল (config বদলে) |
|---|---|---|
| Registration+Triage | Triage nurse ESI দেয়, তারপর ডাক্তার | ডাক্তার নিজেই Quick Entry (triage skip) |
| Advance | Required (cash counter step slip-এ থাকে) | Off — slip-এ শুধু OT room |
| Ward→Bed | ২ ধাপ: desk ward দেয়, nurse bed দেয় | ১ ধাপ: desk-ই bed দিয়ে দেয় |
| ডাক্তার রাউন্ড | Duty + Consultant দুটোই | শুধু একজন ডাক্তার |

**একই কোড, শুধু flag আলাদা** — এটাই sell-point: "আপনার হাসপাতাল যেমন, সিস্টেম তেমন চলবে।"

---

## 3. Scenario C — Planned/elective surgery (demo scope-এ ঢুকলো)

> **User decision 2026-07-02:** সব OT case emergency থেকে আসে না — client-এর হাসপাতালে
> OT Management **standalone** চলতে হবে। তাই complete demo-তে **দুই দরজাই** লাগবে।

**দুই দরজা, এক inbox:**

```
দরজা ১ (Emergency):  EdDisposition "OR" → auto OTRequest   (EmergencyArrivalId set)
দরজা ২ (Planned):    OPD/consultant → OTRequest/Add manual  (EmergencyArrivalId = null)
                              │
                 দুটোই একই OT inbox (OTRequest Index)
        একই team assign (G7) → PACU → একই ChargeLine("OT") (G3) → এক বিল
```

### Elective ধাপগুলো (বড় হাসপাতাল)

| # | বাস্তবে | System-এ | Extra কাজ? |
|---|---|---|---|
| 1 | OPD-তে ডাক্তার বললো: অপারেশন লাগবে, তারিখ X | **OTRequest/Add** — Patient master থেকে রোগী pick, catalog থেকে Procedure, `ScheduledFromDate/ToDate` (entity-তে আগেই আছে) | ❌ না — এটা G0-র Add form-ই |
| 2 | আগে admission (Planned journey) | PAMS Planned Accept — **আগেই কাজ করে**; `OTRequest.PatientAdmissionId` তখনই set | ❌ না |
| 3 | Advance (config অনুযায়ী) | G6 endpoint — anchor = admission-এর invoice, যেটা Accept-এই তৈরি হয়ে যায় | ✅ anchor আগেই আছে (G13 ✅) — বাকি শুধু G6 endpoint |
| 4 | Team, অপারেশন, PACU | Emergency case-এর মতোই — G7, G3 | ❌ না |
| 5 | Ward-এ ফেরত | Admission আগেই আছে — **G4-এর handoff লাগে না**, রোগী নিজের bed-এ ফেরে | ❌ না |
| 6 | Discharge — এক বিল | `RecordAdmissionPaymentAsync` — একই | ❌ না |

**Day-case surgery (OT → admission ছাড়াই discharge):** এখনো **deferred** —
invoice-এর anchor প্রশ্নটা (admission-ও নেই, arrival-ও নেই) client-এর দরকার হলে design হবে।

| # | Gap | কাজ | অবস্থা |
|---|---|---|---|
| **G13** | Elective advance anchor | admission invoice find-or-create | ✅ **আগেই আছে** (2026-07-02 verify): `PamsInvoiceService.EnsureAdmissionInvoiceAsync` — Planned Accept, generic request Accept আর Emergency Accept তিন path-এই wired; emergency-তে Link আগে চলে বলে duplicate হয় না |

**⚠️ G6-এর জন্য নোট:** advance এখন `Invoice.PaidAmount`-এ জমা হবে, কিন্তু
`RecordAdmissionPaymentAsync` আজ শুধু `FinancialClearance.DepositAmount` net করে —
G6 বানানোর সময় discharge math-এ `Invoice.PaidAmount`-ও net করতে হবে (double-count ছাড়া,
episode ডক §7 অনুযায়ী)।

---

## 3.5 Scenario D — ভর্তি-জীবনের বাস্তব কেস (PAMS) — নতুন gap G14–G20

> 📝 যোগ 2026-07-06 — PAMS admission-জীবনের real case sweep; সব দাবি কোড পড়ে verify করা।

### Case D1 — ward বদল: ৩ দিন General + ২ দিন ICU

> রোগীর অবস্থা খারাপ হলো — General ward (৳1,000/দিন) থেকে ICU-তে (৳5,000/দিন) transfer।
> সঠিক বিল: 3×1,000 + 2×5,000 = **৳13,000**।

**আজকের কোড:** `Transfer` action আছে ✅, কিন্তু `GenerateBedChargeAtDischargeAsync` **একটাই** allocation ধরে (সর্বশেষ Active) আর `days = ceil(now − AdmissionDate)` × সেই bed-এর rate — অর্থাৎ **৫ দিন × ৳5,000 = ৳25,000** (রোগী ঠকে); উল্টো দিকে ICU→General নামলে ৫×1,000 = ৳5,000 (**হাসপাতাল ঠকে**)। তার উপর `ChargeType=="Bed"` line একটাই হতে পারে (idempotent check), তাই segment-ভাগ বিলই অসম্ভব। ❌ **G14 — টাকার বাগ, সবচেয়ে জরুরি।** ঠিক করা: allocation history ধরে প্রতি segment-এ (AllocatedAt→VacatedAt) আলাদা Bed line।

### Case D2 — discharge-এ বাকি: শুধু টেস্টের টাকা

> **User rule (2026-07-06, LOCKED):** discharge রোগীর ক্ষেত্রে সাধারণ বাকি **থাকে না** — আজকের hard gate ঠিকই আছে।
> ব্যতিক্রম একটাই: **টেস্টের টাকা** বাকি রাখা যায়, *হাসপাতাল চাইলে* — কারণ রিপোর্ট প্রায়ই discharge-এর ২–৩ দিন পরে আসে; রোগী রিপোর্ট নিতে এসে টাকা দেয়।

**আজকের কোড:** gate সব line-কে সমান চোখে দেখে — টেস্টের ৳2,000-র জন্যও পুরো discharge আটকে যায়। আর **Refer-এ কোনো gate-ই নেই** — referred রোগীর বাকি বিল স্রেফ হারিয়ে যায়, কোনো খাতা নেই।

❌ **G15 (সংশোধিত) — টেস্ট-only due:**
- Gate math বদল: দিতে হবে = মোট বিল − unpaid **`ChargeType=="Lab"`** lines; এটুকু Paid হলেই discharge; Lab-এর অপরিশোধিত অংশ → `Invoice.DueAmount` (**ফিল্ড আগেই আছে**, schema বদল না)।
- Config: `PAMS.TestDueAtDischarge = On/Off` — Off হলে আজকের মতোই সব দিতে হবে।
- আদায়: রোগী রিপোর্ট নিতে এলে — LIS report-delivery পয়েন্টে due দেখাবে + **Due Register** report (test due + Refer/Death-এর বিলও এই খাতায়)।
- টাকা কম পড়লে (৫০k বিল, হাতে ৩০k): due **না** — ম্যানেজার `DiscountAmount` দিয়ে বিল কমায় (ফিল্ড আগেই আছে), নয়তো full settle। সিদ্ধান্তটা সিস্টেমের বাইরে, হিসাবটা ভেতরে।

### Case D3 — রোগী ward-এ মারা গেলেন

> Death certificate, লাশ mortuary-তে, বিল পরে মিটবে — এটাই নিয়ম।

**আজকের কোড:** `EnumAdmissionStatus.Deceased` **আছে**, report গোনে, badge রং-ও আছে — কিন্তু **কোনো action কোথাও Status=Deceased সেট করে না** (পুরো codebase grep করা)। অপারেটর বাধ্য হয়ে "Discharge" চাপবে — আর সেখানে gate বলবে *আগে বিল দাও*। মৃত রোগীর পরিবারকে ক্যাশ কাউন্টারে আটকানো — ডেমোতে এটা দেখালে client উঠে চলে যাবে। ❌ **G16 — Death path:** CurrentInpatients-এ "Record Death" action → bed vacate + Deceased + mortuary note + বিল Due Register-এ (G15-এর উপর দাঁড়ায়)।

### Case D4 — "আমরা বন্ড সই দিয়ে চলে যাব" (DAMA) / রোগী পালিয়ে গেল

**আজকের কোড:** `DischargeReason` free-text ছাড়া কিছু নেই — Normal/DAMA/Absconded আলাদা করার উপায় নেই; অথচ DAMA-তে বন্ড print লাগে, Absconded-এ bed খালি করা + বিল due-তে পাঠানো লাগে। ❌ **G17 — `DischargeType`** (nullable col: Normal/DAMA/Absconded/Death) + DAMA বন্ড print। G15/G16-এর সাথেই বানানো সস্তা।

### Case D5 — cashier settle করল সন্ধ্যায়, রোগী গেল পরদিন সকালে

**আজকের কোড:** Bed line জেনারেট হয় cashier settle-screen খোলার মুহূর্তে (`ACARE InvoiceController:65`) — idempotent, আর কখনো আপডেট হয় না। মাঝের রাতটা ফ্রি। ⚠️ **G18 (ছোট):** discharge-এ দিন re-count করে টপ-আপ line।

### Case D6 — মা-নবজাতক জোড়া ভর্তি (PAMS.md Journey F)

**আজকের কোড:** `PatientAdmission`-এ mother-baby link-এর কোনো ফিল্ড নেই — Journey F বানানোই অসম্ভব; অথচ BD-র maternity clinic-এ এটাই সবচেয়ে কমন ভর্তি। ❌ **G19:** nullable `MotherAdmissionId` (self-FK) + Newborn source-এ auto-link + দুই wristband-এ match code (dream Part 1-এর wristband-এর সাথে জোড়া)।

### Case D7 — "রোগীর লোকের কার্ড দেখান"

**আজকের কোড:** attendant/companion pass-এর কোনো অস্তিত্ব নেই; BD হাসপাতালে গেট-নিয়ন্ত্রণের মূল অস্ত্র এটা। ⚠️ **G20 (ছোট):** admission-এর সাথে attendant নাম+মোবাইল (nullable ২ col বা শুধু print) + printable pass — wristband slip-এর ভাই।

### Scenario D gap delta

| # | Gap | আকার | নির্ভরতা |
|---|---|---|---|
| **G14** | Transfer-aware bed billing (segment-প্রতি line) | মাঝারি | নেই — **আগে করা উচিত, টাকার বাগ** |
| **G15** | টেস্ট-only due: gate math-এ Lab lines বাদ + `Invoice.DueAmount` (আছে) + Due Register + Refer gate | ছোট-মাঝারি | config flag (G9/Part 2) |
| **G16** | Death path (Record Death action) | ছোট | G15 |
| **G17** | DischargeType + DAMA বন্ড | ছোট | G15/G16-এর সাথে |
| **G18** | Bed-fee টপ-আপ at discharge | ছোট | G14 |
| **G19** | Mother–newborn link (`MotherAdmissionId` nullable) | ছোট | নেই |
| **G20** | Attendant pass print | ছোট | নেই |

---

## 4. Staff role matrix — কোন কাজ কার

| Role | কাজ | System পাতা |
|---|---|---|
| **ER Duty Doctor** | রোগী দেখা, Quick Entry, চিকিৎসা, OR pass দেওয়া | EMERG InitialTreatment, EdDisposition |
| **ER Nurse** | vitals, item ব্যবহার লেখা | EMERG Triage/InitialTreatment |
| **Cash Counter Staff** | advance নেওয়া (config অনুযায়ী), discharge-এ final settle | ACARE Invoice / advance endpoint (G6) |
| **OT In-charge** | emergency case-এ টিম alignment — কে on-duty দেখে assign | OTM OTRequest + WBM roster (G7) |
| **Surgeon / Anaesthetist** | অপারেশন, anaesthesia নোট | OTM (পরে) |
| **OT Nurse** | consumable/implant ব্যবহার entry → OT bill lines | OTM → `AddOtChargeAsync` (G3) |
| **PAMS Admission Officer** | request search (Patient ID), Accept, **WARD** ঠিক করা, receipt print | PAMS AdmissionRequest, ReserveWard (G10, G11) |
| **Ward Nurse (Nurse Station)** | **BED** assign, vitals, ওষুধ দেওয়া | PAMS AssignBed, AdmissionVitals, MedicineAdministration |
| **Duty Doctor** | দৈনিক রাউন্ড | PAMS DoctorRound (type=Duty) |
| **Consultant (main doctor)** | consultant রাউন্ড (config-এ চালু থাকলে) | PAMS DoctorRound (type=Consultant) |

---

## 5. Configurability — নতুন requirement (G9)

**আজ কোনো hospital-level setting/config entity কোডে নেই** (2026-07-02 verify করা)। ছোট/বড় hospital-এ একই সিস্টেম চালাতে **minimal** একটা config লাগবে:

**প্রস্তাব:** একটা ছোট key-value টেবিল `HospitalConfig (Key nvarchar, Value nvarchar)` — seed via button (house rule)। **মাত্র ৫টা flag দিয়ে শুরু** — বেশি বানানো যাবে না:

> ⚠️ **এক টেবিল, দুই ডক:** এটাই [PAMS-DREAM-VISION-PROPOSAL.md](PAMS-DREAM-VISION-PROPOSAL.md) Part 2-এর `core_hospital_configs` — layer map (entity/service/seed/admin UI কোথায়) ওখানে বিস্তারিত। PAMS dream-এর key-গুলো (`PAMS.HardFinancialGate`, `PAMS.TestDueAtDischarge`...) আর নিচের ৫টা একই টেবিলে।

| Key | Values | Default | কোথায় প্রভাব |
|---|---|---|---|
| `OT.AdvanceMode` | `Required` / `Optional` / `Off` | `Optional` | OR pass-এর slip-এ Cash Counter step থাকবে কিনা; OT শুরুর gate |
| `PAMS.BedAllocationMode` | `TwoStep` / `OneStep` | `TwoStep` | desk শুধু ward দেবে নাকি bed-ও দেবে |
| `PAMS.RoundTypes` | `DutyOnly` / `DutyPlusConsultant` | `DutyPlusConsultant` | DoctorRound-এ কোন type দেখাবে |
| `EMERG.TriageMode` | `Full` / `Quick` | `Full` | আলাদা triage ধাপ নাকি Quick Entry-ই যথেষ্ট |
| `OT.RouteSlipEnabled` | `true` / `false` | `true` | OR pass-এ QR slip auto-print হবে কিনা |

নিয়ম: **নতুন flag তখনই আসবে যখন কোনো client-এর সত্যিকার দরকার হবে** — আগে থেকে ২০টা flag বানানো না।

---

## 6. Gap delta — G1–G6-এর উপরে নতুন যা লাগবে

| # | Gap | কাজ | আকার |
|---|---|---|---|
| **G7** | OT টিম alignment | `OTRequest`-এ team fields (SurgeonId?, AnaesthetistId?, OtNurseId? — nullable); on-duty দেখাতে WBM `StaffSchedule`+`Shift` query | মাঝারি |
| **G8** | দুই-room route slip | OR pass → `PatientRouteSlip` (`ManualIssue`) + ২ step: Cash Counter (config হলে) + OT room। ROUTING infra ✅ আগেই আছে | ছোট |
| **G9** | `HospitalConfig` টেবিল + ৫ flag | নতুন key-value entity + seed button + flag-চেক helper | ছোট |
| **G10** | Dept→Ward suggest | PAMS Accept-এ surgery-র department দেখে ward dropdown-এ suggest/filter (`Ward.DepartmentId` আছে) | ছোট |
| **G11** | Ward-assign receipt | Ward assign-এর পর ছোট printable slip: রোগী + ward + floor + room | ছোট |
| **G12** | Ward nurse-এর **Pending Bed queue** | Nurse station-এর নিজস্ব পাতা: নিজের ward-এর `Status="WardReserved"` রোগীর তালিকা → সেখান থেকেই bed assign। (এখন এটা desk-এর AdmissionChecklist-এর ভেতরে — role ভাগ হয় না) | ছোট |

**⚠️ পূর্বশর্ত (scan-এ ধরা পড়েছে):** OTM-এর controller গুলো এখনো **in-memory dummy list**-এ চলে — `OTRequest`-এর কোনো service/repository নেই। G1-এর আগে OTRequest-কে DB-backed CRUD-এ আনতে হবে (**G0** বলা যায়)।

### সংশোধিত build order (প্রস্তাব)

0. **R1–R3 আগে** — HRM Duty Roster (room assign সহ) + WBM RoomStaff unify + সময়-সচেতন `GetOnDutyAsync` — বিস্তারিত [HRM-ROSTER-ROOM-UNIFY.md](HRM-ROSTER-ROOM-UNIFY.md)। G7 এর on-duty lookup এটার উপর দাঁড়াবে। *(User decision 2026-07-02: roster কাজ OT build-এর আগে।)*
1. **G0** ✅ (2026-07-02) — OTRequest DB-backed: Model→Service→UoW→Repository চেইন (`IOtmUnitOfWork`), thin controller, dummy list controller-এ commented রাখা
2. **G1** ✅ (2026-07-02) — migration `20260702095219_AddOtmOtRequestTable`: টেবিল + ৪ episode FK + ৩ team FK (G7-এর কলামও একসাথে, সব nullable/Restrict) — **এখনো apply হয়নি**
3. **G9** — HospitalConfig টেবিল (পরের ধাপগুলো flag পড়বে)
4. **G5** — disposition gate শিথিল (in-house decision)
5. **G2 + G7 + G8** — OR pass → OTRequest তৈরি + টিম assign + দুই-room slip print
6. **G6** — advance endpoint (episode Invoice-এ), `OT.AdvanceMode` flag মেনে — invoice anchor আগেই আছে (G13 ✅ `EnsureAdmissionInvoiceAsync`); discharge math-এ `Invoice.PaidAmount` net করা এই ধাপেই
7. **G4 + G10 + G11 + G12** — OT→admission handoff + dept→ward suggest + ward receipt + nurse-এর Pending Bed queue
8. **G3** — `AddOtChargeAsync` + OT charge entry UI
9. Verify: **দুই দরজাই** end-to-end — Scenario A (emergency) + Scenario C (planned) — এক বিল, advance net, একবার settle

---

## 7. Client demo-তে যেভাবে বলা হবে (sell-points)

1. **"রোগী আগে, কাগজ পরে"** — Quick Entry: এক মিনিটে ভর্তি, জরুরি রোগী আটকায় না
2. **"Slip-ই পথ দেখায়"** — QR slip-এ কোথায় টাকা, কোথায় OT — রোগীর লোক হারায় না
3. **"আপনার নিয়মে টাকা"** — advance চান? Required করুন। চান না? Off — এক ক্লিক
4. **"ঠিক ward, ঠিক bed"** — Ortho রোগী Ortho ward-এ; desk ward দেয়, nurse bed দেয় — দায়িত্ব ভাগ করা
5. **"এক রোগী, এক বিল"** — ER+OT+Bed+ওষুধ সব এক invoice-এ, discharge-এ একবার settle
6. **ছোট-বড় সব হাসপাতাল** — একই সফটওয়্যার, config আলাদা
