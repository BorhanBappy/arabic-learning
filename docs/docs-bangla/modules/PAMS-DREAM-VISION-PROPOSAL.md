# PROPOSAL — PAMS Dream Vision (PAMS.md-এর স্বপ্ন বাস্তবায়ন)

**Status:** 🔴 PROPOSAL 2026-07-06 — কোনো Part-ই approved না; sign-off প্রশ্ন ১–৫-এর উত্তরের অপেক্ষায়
**Companion:** [PAMS.md](PAMS.md) (মূল স্বপ্নের ডক — Key Features + Journey A–G)
**Touches:** `WaitingListEntry` (+4 nullable cols) · `FinancialClearance` (+5 nullable cols) · 1 new table `core_hospital_configs` · বাকি সব **no schema**

> **বাংলা TL;DR:**
> ১) **Part 1 (quick wins):** wristband ৩-কপি প্রিন্ট, bed top-3 **suggest** (জোর না), `wa.me` লিংকে ফ্রি WhatsApp handout, cancellation ≤3% KPI — **কোনো migration লাগবে না**।
> ২) **Part 2 (config ভিত):** এক টেবিল `core_hospital_configs` (key-value) — configurable-product-এর মেরুদণ্ড; Part 3–4-এর সব threshold/flag এখান থেকে পড়বে। Seed button-এ default row।
> ৩) **Part 3 (engine):** bed খালি হওয়ার flow-এর ভেতরেই (synchronous, background job না) waiting list auto-promote + ৩০ মিনিট bed reserve; ED hold time threshold পার হলে **Code Stretch** লাল ব্যানার (alert-only)।
> ৪) **Part 4 (flags):** insurance pre-auth (FinancialClearance-এই ৫টা nullable col, নতুন টেবিল না) + `HardFinancialGate` flag; WhatsApp `WaMe → Api` mode switch; hard/soft checklist gate।
> ৫) **Part 5 (capacity forecast):** ভবিষ্যৎ তারিখের ভর্তির জন্য bed **ধরা হবে না** — ward-প্রতি দিন-ভিত্তিক **projected free** গোনা হবে (মোট bed − তখনো-থাকা রোগী − আগের scheduled ভর্তি); over-run হলে PlannedAdmissions গ্রিডে লাল। **No schema** — বিদ্যমান ফিল্ড থেকেই হিসাব।
> ৬) সব নতুন column **nullable** (backfill নিয়ম), সব row-insert **Seed button-এ** (migration schema-only), সব service **full UoW pattern** (OTM-এর মতো)।

---

## Part 1 — Quick wins (no schema, no config)

### 1A. Wristband — ৩ কপি প্রিন্ট

- নতুন route: `/PAMS/RegisterPatient/Wristband?admissionId=` — print-only view (Invoice/Print-এর মতো)।
- এক পাতায় ৩টা ব্যান্ড: **Patient / Chart / Spare** লেবেলসহ; প্রতিটায় নাম, বয়স/লিঙ্গ, `AdmissionNo`, `PatientID`, ward-bed, আর QR (payload = `AdmissionNo|PatientID`)।
- Print CSS: ২৫mm উঁচু strip, কাঁচি-দাগ dashed border। থার্মাল প্রিন্টার লাগবে না — সাধারণ A4-এও কাজ চলবে।
- RegisterPatient stage checklist-এর "Wristband printed" item-টা প্রিন্ট বাটনের পাশে থাকবে (auto-tick না — অপারেটর নিজে Done চাপবে, বাকি stage-এর মতোই)।

### 1B. Bed auto-suggest — top-3, fit score

`RoomUnit`-এ কাঁচামাল **আগে থেকেই আছে** (`BedCategory`, `Gender`, `IsolationCapable`, `Status`) — শুধু scoring service লাগবে।

- Service method (bed-allocation service-এ): `SuggestBedsAsync(admissionId)` → Status == `Available` unit-দের score করে top-3।

| Criteria | Score |
|---|---|
| `BedCategory` == চাওয়া bed class | +40 |
| `Gender` match বা `Unisex` | +25 |
| Room-এর ward department == admitting department | +20 |
| Isolation দরকার && `IsolationCapable` | +15 |

- দেখানো হবে: `AdmissionChecklist`-এর AssignBed অংশে + `EmergencyAdmissions`-এ — score badge সহ ৩টা কার্ড, ক্লিক করলে বিদ্যমান `AssignBed`-ই চলে। **Suggest only — অপারেটর অন্য bed-ও বাছতে পারবে।**

### 1C. WhatsApp handout — জিরো-কস্ট `wa.me` ভার্সন

- `PatientOrientation` পেজে **"WhatsApp-এ পাঠান"** বাটন: `https://wa.me/88<mobile>?text=<encoded>` — টিক-দেওয়া topic-গুলোর বাংলা সারাংশ + হাসপাতালের নাম pre-filled।
- Meta API, খরচ, per-hospital number — **কিছুই লাগবে না**; নার্স নিজের ফোন/ডেস্কটপ WhatsApp থেকে এক ক্লিকে পাঠাবে। Part 4-এ API mode এলে এই বাটনই adapter ঘুরে যাবে।

### 1D. Cancellation KPI ≤3%

- `PamsDashboard`-এ নতুন tile: এ মাসের cancellation ÷ এ মাসের admission; >3% হলে লাল। ডেটা দুটো টেবিলেই আছে।

---

## Part 2 — Config ভিত: `core_hospital_configs` (1 new table)

Configurable-product ভিশনের মেরুদণ্ড — Part 3–5 এর সব threshold/flag এখান থেকে পড়বে।

> ⚠️ **এক টেবিল, দুই ডক:** [REAL-CASE-SCENARIOS.md](REAL-CASE-SCENARIOS.md) §5-এর **G9**-ও এই একই টেবিল — OT/EMERG flag-গুলোও (`OT.AdvanceMode`, `EMERG.TriageMode`, `PAMS.BedAllocationMode`, `PAMS.TestDueAtDischarge`...) এখানেই বসবে। আলাদা দ্বিতীয় config টেবিল **কখনোই না**। Key convention: `<MODULE uppercase>.<PascalCaseName>`।

**কোথায় কী থাকবে (layer map):**

| Layer | জায়গা |
|---|---|
| DB টেবিল | `core_hospital_configs` — সব মডিউলের flag এক টেবিলে; hospital-প্রতি আলাদা DB = আলাদা মান |
| Entity | `HMS.Entities/Areas/CONF/HospitalConfig.cs` (নতুন ছোট CONF area) |
| Repository/UoW | `HMS.Repository/Areas/CONF/` — house pattern, OTM G0-র মতো full chain |
| Service | `HMS.Services/Areas/CONF/HospitalConfigService : IHospitalConfigService` — `GetBoolAsync/GetIntAsync/GetStringAsync`, in-memory cache, Save-এ invalidate; Autofac-এ register, **model থেকে resolve** (controller-এ inject না — house rule) |
| Key constants | `HMS.Common/Values/ConfigKeys.cs` — `ConfigKeys.PAMS.TestDueAtDischarge` — string typo ঠেকাতে |
| Default rows | Seed button — WbmSeed পেজে "Seed Hospital Configs" (idempotent `WHERE NOT EXISTS` on Key); migration-এ কোনো row না |
| Admin UI | `/WBM/HospitalConfig` — group-ভিত্তিক লিস্ট + edit; Save → cache invalidate → পরের request থেকেই নতুন আচরণ, **restart লাগে না** — ✅ **user-approved 2026-07-06** (entity CONF-এ, UI WBM-এ; flag বাড়লে পরে আলাদা CONF area) |

**Entity: `HospitalConfig`** (AuditableEntity, full UoW: Model→Service→UoW→Repository)

| Column | Type | Note |
|---|---|---|
| `Key` | nvarchar(100), unique index | যেমন `PAMS.HardFinancialGate` |
| `Value` | nvarchar(400) | string হিসেবে রাখা; service-এ `GetBool/GetInt/GetString` helper |
| `Group` | nvarchar(50) | UI-তে গ্রুপিং (`PAMS`, `EMERG`, …) |
| `Description` | nvarchar(400) | admin পেজে টুলটিপ |

**Default row (Seed button-এ, idempotent `WHERE NOT EXISTS` on Key):**

| Key | Default | কাজ |
|---|---|---|
| `PAMS.HardFinancialGate` | `false` | true হলে clearance ছাড়া AssignBed ব্লক |
| `PAMS.HardChecklistGate` | `false` | true হলে stage incomplete-এ bed move ব্লক |
| `PAMS.BedReserveMinutes` | `30` | auto-promote-এ bed কতক্ষণ Reserved থাকবে |
| `PAMS.EdHoldThresholdMinutes` | `120` | Code Stretch ব্যানারের সীমা |
| `PAMS.WhatsAppMode` | `WaMe` | `None` / `WaMe` / `Api` |

- `IHospitalConfigService` — in-memory cache (app lifetime), save-এ invalidate। Admin UI: WBM বা CONF-এ ছোট একটা Index/Edit পেজ।
- **কেন key-value, typed column না:** নতুন flag মানে শুধু seed row — migration ছাড়াই প্রতি হাসপাতালে নতুন সুইচ। (Sign-off প্রশ্ন ৩)

---

## Part 3 — Engine (schema: WaitingListEntry +4 nullable cols)

### 3A. Waiting list auto-promote (synchronous v1)

**Schema — `WaitingListEntry`-তে ৪টা nullable col:**

| Column | Type | কাজ |
|---|---|---|
| `RequiredGender` | nvarchar, null | Male/Female/null=যেকোনো |
| `NeedsIsolation` | bit, null | isolation bed লাগবে কিনা |
| `ReservedRoomUnitId` | Guid, null, FK→RoomUnit | promote হলে কোন bed ধরা হলো |
| `ReservedUntil` | datetime, null | এর পরে reserve বাতিল |

`Status` মান বাড়বে (string-ই, enum migration না): `Waiting / Alerted / Promoted / Expired / Cancelled`।

**Flow:**
1. **Hook:** `CurrentInpatients` Discharge/Transfer আর `PamsCancellations` New — যেখানে bed `Available` হয়, ঠিক তার পরের লাইনে `IWaitingListService.EvaluateOnBedFreeAsync(roomUnitId)` — **synchronous, background job/event bus না** (v1)।
2. **Match:** ওই bed-এর `BedCategory`/`Gender`/`IsolationCapable` vs Waiting entry — `ClinicalPriority` ASC, তারপর `JoinedAt` ASC; প্রথম match জেতে।
3. **Action:** bed → `Reserved`, entry → `Alerted`, `ReservedUntil = now + PAMS.BedReserveMinutes`। WaitingList পেজে সবুজ ব্যানার + এক-ক্লিক **Allocate** (বিদ্যমান action)।
4. **Expiry (lazy):** WaitingList Index load-এ `ReservedUntil` পার-হওয়া entry → `Expired`, bed → `Available`, পরের match-কে আবার evaluate। টাইমার/job লাগবে না।

### 3B. Code Stretch (alert-only, no schema)

- `EmergencyAdmissions` Index-এ প্রতি pending row-র **ED hold time** = now − (disposition decision সময়; না থাকলে arrival সময়)।
- Hold > `PAMS.EdHoldThresholdMinutes` → row লাল highlight + পেজের উপরে **"CODE STRETCH — N জন রোগী ED-তে আটকে"** ব্যানার + Dashboard-এ কাউন্ট tile।
- v1-এ শুধু alert; "discharge acceleration" (রেডি রোগীদের লিস্ট ধরিয়ে দেওয়া) পরের ধাপ।

---

## Part 4 — Config-flag যুগ (schema: FinancialClearance +5 nullable cols)

### 4A. Insurance pre-auth

**নতুন টেবিল না** — `FinancialClearance`-এই ৫টা nullable col (টেবিলে এখনই `InsuranceCoverage` + `Pending-Insurance` status আছে):

| Column | Type |
|---|---|
| `InsurerName` | nvarchar, null |
| `PreAuthRef` | nvarchar, null |
| `PreAuthStatus` | nvarchar, null — `Requested / Approved / Rejected` |
| `PreAuthApprovedAmount` | decimal, null |
| `PreAuthAt` | datetime, null |

**Gate logic:** `PAMS.HardFinancialGate == true` && Status ≠ `Cleared` && PreAuth ≠ `Approved` → `AdmissionChecklist/AssignBed` ব্লক + বার্তা। Flag `false` (default) হলে শুধু হলুদ warning — আজকের নরম আচরণই থাকবে। করপোরেট হাসপাতাল flag ON করবে, সাধারণ হাসপাতাল OFF।

### 4B. WhatsApp API mode

- Adapter interface: `IWhatsAppSender` — `WaMeLinkSender` (default, Part 1C) / `MetaCloudApiSender` (পরে)। Per-hospital number+token config-এ। `PAMS.WhatsAppMode` দিয়ে বাছাই।

### 4C. Hard checklist gate

- `PAMS.HardChecklistGate == true` হলে stage incomplete অবস্থায় AssignBed/পরের ডেস্কে যাওয়া ব্লক; default `false` = আজকের নরম টিক-সিস্টেম।

---

## Part 5 — Scheduled admission: capacity forecast (no schema)

**সমস্যা:** রোগী ১০ তারিখে ভর্তি হবে, আজ ৬ — এখনকার সিস্টেমে মাঝের ৪ দিনের প্ল্যানিং মানুষের মাথায়; ১০ তারিখ সকালে গিয়ে দেখা যায় bed নেই। আবার ৬ তারিখেই bed `Reserved` করাও ভুল — ৪ দিন bed বসে থাকবে।

**নীতি:** ভবিষ্যতের জন্য **bed-level hold কখনোই না** — bed hold শুধু ভর্তির দিন (আর Part 3-এর ৩০-মিনিট reserve)। ভবিষ্যতের জন্য **capacity-level forecast**।

**PlannedAdmissions পেজে নতুন গ্রিড** — সারি = ward/bed-class, কলাম = আগামী ৭ দিন, প্রতি ঘরে:

```
projected free (দিন D) = মোট bed
                       − এখন occupied যারা D তারিখেও থাকবে   ← expected discharge = AdmissionDate + StayLength;
                                                                StayLength না জানা থাকলে PAMS.DefaultExpectedLosDays
                       − আজ থেকে D-র মধ্যে scheduled ভর্তি     ← AdmissionRequestOn (planned date হিসেবেই ব্যবহৃত), Accepted/Pending
```

- ঘরের রঙ: সবুজ (free ≥ 2) / হলুদ (1) / **লাল (0 বা ঋণাত্মক = over-run)** — লাল দেখা মাত্র অফিসার ৬ তারিখেই ফোন করে তারিখ পেছায় বা অন্য bed class অফার করে। PAMS.md-এর *"flags capacity over-runs"* লাইনের বাস্তব রূপ এটাই।
- নতুন request Add করার সময়ও একই হিসাব দেখিয়ে সতর্কবার্তা: *"১০ তারিখে General ward-এ projected free 0 — অন্য তারিখ/class ভাবুন।"* (block না, warning — নরম নীতি।)
- **Schema বদল শূন্য:** `AdmissionRequestOn`, `StayLengthValue/Type`, `PatientAdmission.AdmissionDate`, `RoomUnit.Status` — সব ফিল্ড আছে। শুধু Part 2-র config টেবিলে একটা নতুন key: `PAMS.DefaultExpectedLosDays` (default `3`)।
- ভর্তির দিন সকালে: PlannedAdmissions-এ আজকের লিস্ট ধরে ধরে ReserveWard → রোগী এলে AssignBed — আগের flow-ই।

---

## PAMS change inventory — কোন স্তরে কী বদলাবে (dream Part 1–5 + Scenario D G14–G20)

### Schema — মোট ~৩টা migration, সব column nullable

| Entity (ফাইল কোথায়) | নতুন col | কোন কাজে |
|---|---|---|
| `WaitingListEntry` (Areas/PAMS) | +4: `RequiredGender`, `NeedsIsolation`, `ReservedRoomUnitId`, `ReservedUntil` | Part 3 auto-promote |
| `FinancialClearance` (Areas/PAMS) | +5: `InsurerName`, `PreAuthRef`, `PreAuthStatus`, `PreAuthApprovedAmount`, `PreAuthAt` | Part 4 pre-auth |
| `PatientAdmission` (⚠️ **Areas/PCARE ফোল্ডারে** থাকে) | +2: `DischargeType`, `MotherAdmissionId` (self-FK); G20 নিলে +2: `AttendantName`, `AttendantMobile` | G17, G19, G20 |

**Schema লাগবে না যেগুলোতে (verified):** G14 bed billing (`BedAllocation.AllocatedAt/VacatedAt` আছে), G15 test-due (`Invoice.DueAmount` আছে), G18, Part 1 পুরোটা, Part 5 পুরোটা।

### HMS.Services/Areas/PAMS

| Service | কাজ |
|---|---|
| `PamsInvoiceService` | **G14 rewrite:** `GenerateBedChargeAtDischargeAsync` — allocation history লুপ করে segment-প্রতি Bed line (idempotent check `ChargeType=="Bed"` → per-allocation); G18 টপ-আপ; G15 gate math (মোট − unpaid Lab) |
| Bed allocation service | Part 1B `SuggestBedsAsync(admissionId)` — top-3 score |
| WaitingList service | Part 3 `EvaluateOnBedFreeAsync(roomUnitId)` + `ExpireLapsedAsync()` |
| FinancialClearance service | Part 4 pre-auth capture |
| PamsReports | Due Register + cancellation-rate query |

সব model `IHospitalConfigService` (Areas/CONF) Autofac দিয়ে resolve করবে — controller-এ inject না (house rule)।

### Controllers/Views (HMS.Web/Areas/PAMS) — ~১১টা ছোঁয়া

| Controller | বদল |
|---|---|
| `RegisterPatient` | +`Wristband` action + print view (৩ কপি, QR; G19 হলে মা-বাচ্চা match code) |
| `CurrentInpatients` | Discharge gate math (G15) · +`RecordDeath` (G16) · `DischargeType` dropdown (G17) · Discharge/Transfer-এ auto-promote hook (Part 3) |
| `PamsCancellations` | bed-free hook (Part 3) |
| `WaitingList` | Add-এ gender/isolation ফিল্ড · Index-এ lazy expiry + Alerted ব্যানার + countdown |
| `EmergencyAdmissions` | ED hold time + Code Stretch ব্যানার (3B) · suggest cards |
| `AdmissionChecklist` | top-3 bed suggest cards (1B) · hard gate config check (Part 4) |
| `PatientOrientation` | wa.me বাটন (1C) |
| `PamsDashboard` | +2 KPI tile: cancellation ≤3%, Code Stretch count |
| `PlannedAdmissions` | ৭-দিনের capacity forecast গ্রিড (Part 5) |
| `PatientAdmissionRequest` | Add-এ forecast warning (Part 5) · Newborn source-এ mother auto-link (G19) |
| `FinancialClearance` | pre-auth section (Part 4) |

**নতুন পেজ/print (PAMS):** Wristband print · DAMA bond print (G17) · Attendant pass (G20) · nurse-এর Pending Bed queue (G12, নতুন ছোট controller) · PamsReports-এ Due Register।

**PAMS-এ যা ঢুকবে না:** `HospitalConfig` entity (Areas/CONF) · config admin UI (WBM) · WhatsApp adapter (`IWhatsAppSender`, common service) — PAMS শুধু consume করবে।

---

## Migration নিয়ম (সবগুলো Part-এ)

- সব নতুন column **nullable** — backfill failure এড়াতে।
- Part-প্রতি **একটা** migration, `dotnet ef migrations add` দিয়ে (hand-roll না)।
- ⚠️ Repo-তে future-dated pending migration (20260715/20260720) আছে — bare `database update` না, target ধরে।
- Row insert (config defaults) Seed button-এ, migration-এ না।

---

## Sign-off প্রশ্ন

1. **Bed suggest weights** — class 40 / gender 25 / dept 20 / isolation 15 ঠিক আছে, নাকি বদলাবেন?
2. **Bed reserve** — default ৩০ মিনিট + lazy expiry (পেজ load-এ) v1-এর জন্য যথেষ্ট?
3. **HospitalConfig** — key-value string টেবিল (আমার প্রস্তাব) নাকি typed column-ওয়ালা এক-row settings টেবিল?
4. **Pre-auth** — `FinancialClearance` টেবিলেই ৫ col (নতুন টেবিল না) — ঠিক আছে?
5. **wa.me message template** — orientation সারাংশের বাংলা টেক্সটটা কি আমি ড্রাফট করব, নাকি হাসপাতালের ভাষা আপনি দেবেন?
6. **Capacity forecast** — avg LOS default ৩ দিন ঠিক আছে? আর forecast-এ Pending request-ও গুনব, নাকি শুধু Accepted?

**Sign-off-এর পর build order:** Part 1 → Part 2 → Part 3 → Part 4 → Part 5 (Part 1 আজই শুরু করা যায়, migration নেই; Part 5-ও schema-মুক্ত, শুধু Part 2-র config key লাগে)।
