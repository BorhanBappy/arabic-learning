# PamsChecklistItemKeys — ভর্তি চেকলিস্ট কী (Admission Checklist Keys) ফাইল ডকুমেন্টেশন

**File:** `HMS.Common/Values/PamsChecklistItemKeys.cs`
**Type:** `public static class` (nested constants + stage→items lookup)
**Module:** PAMS (Patient Admission Management System)

---

## ১. এই ফাইলের উদ্দেশ্য (Purpose)

হাসপাতালে কোনো রোগী ভর্তি হওয়ার পুরো প্রক্রিয়াটা একদিনে শেষ হয় না — অনেকগুলো **ধাপ (stage)** আছে, এবং প্রতিটা ধাপে অনেকগুলো **কাজ (checklist item)** করতে হয়। যেমন:

- ভর্তির আগে রোগীর lab test হয়েছে কিনা?
- consent form sign করা হয়েছে?
- Insurance verify হয়েছে?
- Wristband print হয়েছে?
- Bed assign হয়েছে?
- রোগীকে call bell / visiting hours সম্পর্কে orientation দেওয়া হয়েছে?

এই সব কাজের একটা **কেন্দ্রীয়, fixed তালিকা** রাখার জন্যই এই ফাইল। এটা PAMS মডিউলে **চেকলিস্ট সিস্টেমের মেরুদণ্ড (backbone)**।

### সংক্ষেপে দায়িত্ব:

1. **৫টা stage define করা** — Workup, Financial, Registration, AdmissionGate, Orientation।
2. **প্রতিটা stage-এর under-এ checklist item-এর key define করা** — যেমন `"labs_ordered"`, `"bed_assigned"`।
3. **প্রতিটা stage-এর জন্য (Key, Label, Order) tuple list দেওয়া** — যা দিয়ে স্বয়ংক্রিয়ভাবে DB-তে checklist row insert করা যায় এবং UI-তে দেখানো যায়।

---

## ২. ব্যাকগ্রাউন্ড নলেজ (Background Knowledge)

### হাসপাতালের admission workflow কেমন?

```
রোগী ভর্তির আবেদন করেন
        │
        ▼
┌─────────────────┐
│ ১. Workup       │ ← Lab, Imaging, Consultation, Consent
└────────┬────────┘   (ভর্তির আগে সব মেডিকেল preparation)
         ▼
┌─────────────────┐
│ ২. Financial    │ ← Estimate, Deposit, Insurance, Package
└────────┬────────┘   (টাকার সব ব্যবস্থা)
         ▼
┌─────────────────┐
│ ৩. Registration │ ← ID verify, Wristband, Photo, Companion
└────────┬────────┘   (কাগজপত্র ও পরিচয়পত্র)
         ▼
┌─────────────────┐
│ ৪. AdmissionGate│ ← Patient arrived, Bed assigned, Orders written
└────────┬────────┘   (চূড়ান্ত ভর্তি গেট — bed allocate হয় এখানে)
         ▼
┌─────────────────┐
│ ৫. Orientation  │ ← Visiting hours, Call bell, Fall prevention
└─────────────────┘   (ভর্তির পরে রোগীকে শিক্ষা দেওয়া)
```

প্রতিটা ধাপ পার করেই পরের ধাপে যাওয়া যায়। কোনো item miss হলে সেই stage **complete** ধরা হয় না।

### কেন স্ট্রিং কী (string key), enum নয়?

`PamsAdmissionSources`-এর মতোই কারণ:
- DB-তে human-readable value (`"bed_assigned"`) থাকে — debug, log, report সব সহজ।
- নতুন item যোগ/বাদ দিতে migration লাগে না।
- snake_case (`labs_ordered`) কেন? এই key গুলো DB row-এর `ItemKey` কলামে যায় — pcare/acare table convention অনুযায়ী snake_case রাখা।

### কেন nested class দিয়ে group করা?

```csharp
PamsChecklistItemKeys.Registration.WristbandPrinted
```
এর চেয়ে
```csharp
PamsChecklistItemKeys.RegistrationWristbandPrinted
```
পড়তে কঠিন। Nested class দিয়ে stage-অনুযায়ী group করায় IntelliSense-এ scope করে দেখানো যায় এবং কোড পড়তে সহজ।

### কেন `ItemsForStage()` method?

এই method-টা **stage name থেকে সেই stage-এর সব item-এর list ফেরত দেয়**। এর কাজ:

1. **Seeding** — কোনো admission প্রথমবার একটা stage-এ ঢুকলে, সেই stage-এর সব item DB-তে insert করা।
2. **Order maintain** — item গুলো একটা specific order-এ UI-তে দেখাতে হবে। তাই tuple-এ `Order` field আছে।

---

## ৩. ফাইলের গঠন (File Structure)

```
PamsChecklistItemKeys (static class)
│
├── ৫টা Stage constant (string)
│   ├── StageWorkup
│   ├── StageFinancial
│   ├── StageRegistration
│   ├── StageAdmissionGate
│   └── StageOrientation
│
├── ৫টা nested static class (item keys)
│   ├── Workup           → 8 items
│   ├── Financial        → 4 items
│   ├── Registration     → 4 items
│   ├── AdmissionGate    → 8 items
│   └── Orientation      → 11 items
│
└── ItemsForStage(stage) → (Key, Label, Order) tuple list ফেরত দেয়
```

মোট: **৫ stage × গড়ে ৭ item = ৩৫টা checklist key**।

---

## ৪. কোডের ভেতরে কী আছে (Code Walkthrough)

### ৪.১. Stage constants

```csharp
public const string StageWorkup        = "Workup";
public const string StageFinancial     = "Financial";
public const string StageRegistration  = "Registration";
public const string StageAdmissionGate = "AdmissionGate";
public const string StageOrientation   = "Orientation";
```

এগুলো DB-তে `Stage` কলামে যায়। PascalCase কেন? Stage name UI-তে label হিসেবেও পড়া যায়, এবং enum-এর ধাঁচে রাখা হয়েছে।

### ৪.২. Nested item keys (উদাহরণ: Workup)

```csharp
public static class Workup
{
    public const string LabsOrdered       = "labs_ordered";
    public const string LabsResulted      = "labs_resulted";
    public const string ImagingOrdered    = "imaging_ordered";
    public const string ImagingCompleted  = "imaging_completed";
    public const string ConsultObtained   = "consult_obtained";
    public const string ConsentSigned     = "consent_signed";
    public const string AnesthesiaCleared = "anesthesia_cleared";
    public const string CardiacCleared    = "cardiac_cleared";
}
```

প্রতিটা item এর জন্য:
- **কোড নাম** (C#): `Workup.LabsOrdered` — typo-safe access
- **DB value**: `"labs_ordered"` — পড়ার জন্য সহজ

### ৪.৩. `ItemsForStage()` — switch expression

```csharp
public static IList<(string Key, string Label, int Order)> ItemsForStage(string stage)
    => stage switch
    {
        StageWorkup => new[]
        {
            (Workup.LabsOrdered,       "Labs Ordered",       10),
            (Workup.LabsResulted,      "Labs Resulted",      20),
            (Workup.ImagingOrdered,    "Imaging Ordered",    30),
            // ...
        },
        StageFinancial => new[] { /* ... */ },
        // ... অন্যান্য stage
        _ => new (string, string, int)[0]   // unknown stage → empty
    };
```

### Tuple-এর তিনটা field-এর মানে:

| Field | কাজ | উদাহরণ |
|-------|------|---------|
| `Key`   | DB-তে যায়, code-এ reference করতে ব্যবহার হয় | `"labs_ordered"` |
| `Label` | UI-তে user দেখে | `"Labs Ordered"` |
| `Order` | UI-তে কোন item আগে, কোনটা পরে দেখাবে | `10`, `20`, `30` |

### Order-এ ১০-এর গ্যাপ কেন?

```csharp
(Workup.LabsOrdered,    "Labs Ordered",     10),
(Workup.LabsResulted,   "Labs Resulted",    20),
(Workup.ImagingOrdered, "Imaging Ordered",  30),
```

ভবিষ্যতে যদি `LabsOrdered` ও `LabsResulted`-এর মাঝে নতুন কোনো item ঢুকাতে হয় (যেমন `LabsAcknowledged`, order `15`), তাহলে অন্য item-এর order বদলাতে হবে না। এটা **স্ট্যান্ডার্ড ordering practice**।

---

## ৫. কোথায় কোথায় ব্যবহার হয় (Where It Is Used)

### ৫.১. Service layer — checklist seed করার সময়

📄 **`HMS.Services/Areas/PAMS/PamsServices.cs:257`**

```csharp
public async Task<bool> SeedItemsForStageAsync(int admissionId, string stage, string userId)
{
    int inserted = 0;
    foreach (var (key, label, order) in PamsChecklistItemKeys.ItemsForStage(stage))
    {
        // যদি এই admission-এর জন্য এই (stage, key) আগে থেকে না থাকে, insert করো
        var exists = await _repo.AnyAsync(x => x.AdmissionId == admissionId
                                            && x.Stage == stage
                                            && x.ItemKey == key);
        if (!exists)
        {
            await _repo.AddAsync(new AdmissionChecklistItem
            {
                AdmissionId = admissionId,
                Stage = stage,
                ItemKey = key,
                Label = label,
                SortOrder = order,
                IsCleared = false,
                // ...
            });
            inserted++;
        }
    }
    return inserted > 0;
}
```

**কী হচ্ছে:** Stage-এর সব ৮টা (Workup-এর ক্ষেত্রে) item একসাথে DB-তে insert হয় — সব initially uncleared। এই function-টা idempotent: বার বার call করলেও duplicate row বানাবে না।

### ৫.২. Controller — stage-এ ঢোকার সময় seed + render

📄 **`PreAdmissionWorkupController.cs:37-38`**

```csharp
model.Admission = await _admissionService.GetByIdAsync(admissionId.Value);
await _checklist.SeedItemsForStageAsync(admissionId.Value,
                                        PamsChecklistItemKeys.StageWorkup,
                                        _currentUser.UserId);
model.Items = await _checklist.GetItemsAsync(admissionId.Value,
                                             PamsChecklistItemKeys.StageWorkup);
```

প্রতিটা stage-এর জন্য আলাদা controller আছে:

| Controller | Stage |
|------------|-------|
| `PreAdmissionWorkupController` | `StageWorkup` |
| `RegisterPatientController` | `StageRegistration` |
| `AdmissionChecklistController` | `StageAdmissionGate` |
| `PatientOrientationController` | `StageOrientation` |
| (Financial — TBD) | `StageFinancial` |

### ৫.৩. Item mark cleared করা

📄 **`AdmissionChecklistController.cs:49`**

```csharp
public async Task<IActionResult> Clear(int admissionId, string itemKey)
{
    await _checklist.MarkClearedAsync(admissionId,
                                       PamsChecklistItemKeys.StageAdmissionGate,
                                       itemKey,
                                       _currentUser.UserId);
    var complete = await _checklist.IsStageCompleteAsync(admissionId,
                                                         PamsChecklistItemKeys.StageAdmissionGate);
    if (complete) { /* next stage-এ যাওয়া */ }
}
```

User UI-তে যখন কোনো item-এ tick দেয়, এই endpoint call হয় এবং সেই item-এর `IsCleared = true` হয়।

### ৫.৪. বিশেষ ব্যবহার — Bed allocation auto-clear

📄 **`AdmissionChecklistController.cs:62-63`**

```csharp
await _bedAllocation.AllocateAsync(admissionId, roomUnitId, bedDefinitionId, _currentUser.UserId);
await _checklist.MarkClearedAsync(admissionId,
                                   PamsChecklistItemKeys.StageAdmissionGate,
                                   PamsChecklistItemKeys.AdmissionGate.BedAssigned,
                                   _currentUser.UserId);
```

**কী হচ্ছে:** Bed allocate করলে `BedAssigned` checklist item স্বয়ংক্রিয়ভাবে cleared হয়ে যায় — user-কে আলাদা করে tick দিতে হয় না। এটা **ক্রস-সিস্টেম ইন্টিগ্রেশন**।

### ৫.৫. Seed/demo data

📄 **`HMS.Web/Areas/PAMS/Models/PamsSeedModel.cs:324-335`**

```csharp
var stages = new[] {
    PamsChecklistItemKeys.StageWorkup,
    PamsChecklistItemKeys.StageFinancial,
    PamsChecklistItemKeys.StageRegistration,
    PamsChecklistItemKeys.StageAdmissionGate,
    PamsChecklistItemKeys.StageOrientation
};

foreach (var stage in stages)
{
    var anyInserted = await _checklistService.SeedItemsForStageAsync(adm.Id, stage, _currentUser.UserId);
    if (anyInserted) total += PamsChecklistItemKeys.ItemsForStage(stage).Count;
}
```

Demo/test data বানানোর সময় সব admission-এর জন্য সব stage-এর checklist একসাথে seed করা।

---

## ৬. পুরো End-to-End ফ্লো (একটা example দিয়ে)

ধরা যাক, রোগীর admission ID = 42, এবং সে এইমাত্র Workup stage-এ ঢুকেছে।

```
১. User browser-এ যায়:
   GET /PAMS/PreAdmissionWorkup?admissionId=42
        │
        ▼
২. PreAdmissionWorkupController.Index() চালু:
        │
        ▼
৩. _checklist.SeedItemsForStageAsync(42, "Workup", userId) call হয়
        │
        ▼
৪. SeedItemsForStageAsync ভেতরে:
   PamsChecklistItemKeys.ItemsForStage("Workup") কল করে
        │
        ▼
৫. ফেরত আসে ৮টা tuple:
   [
     ("labs_ordered",        "Labs Ordered",        10),
     ("labs_resulted",       "Labs Resulted",       20),
     ("imaging_ordered",     "Imaging Ordered",     30),
     ("imaging_completed",   "Imaging Completed",   40),
     ("consult_obtained",    "Consult Obtained",    50),
     ("consent_signed",      "Consent Signed",      60),
     ("anesthesia_cleared",  "Anesthesia Cleared",  70),
     ("cardiac_cleared",     "Cardiac Cleared",     80),
   ]
        │
        ▼
৬. প্রতিটার জন্য DB-তে row insert হয়
   (যদি আগে থেকে না থাকে):

   ┌───────────────┬───────┬──────────────────┬───────────┬─────────┐
   │ AdmissionId   │ Stage │ ItemKey          │ SortOrder │ Cleared │
   ├───────────────┼───────┼──────────────────┼───────────┼─────────┤
   │ 42            │Workup │ labs_ordered     │ 10        │ false   │
   │ 42            │Workup │ labs_resulted    │ 20        │ false   │
   │ ...           │       │                  │           │         │
   └───────────────┴───────┴──────────────────┴───────────┴─────────┘
        │
        ▼
৭. UI render হয় checklist-এর ৮টা item দেখিয়ে
        │
        ▼
৮. User "Labs Ordered" item-এ tick দেয়
        │
        ▼
৯. POST /PAMS/PreAdmissionWorkup/Clear
   itemKey = "labs_ordered"
        │
        ▼
১০. MarkClearedAsync() → DB-তে IsCleared = true
        │
        ▼
১১. IsStageCompleteAsync() চেক করে — সব ৮টা cleared?
    না হলে user continue করে next item-এ
    হ্যাঁ হলে → next stage-এ অগ্রসর হওয়ার option আসে
```

---

## ৭. কেন এভাবে ডিজাইন করা হয়েছে (Design Rationale)

### ✅ Code-driven, not data-driven
যদি checklist-এর item DB table-এ রাখা হতো, তাহলে seed script বা admin UI লাগত। কোডে রাখায় deployment + version control-এ থাকে — কে কখন item যোগ করলো `git blame` দিয়ে দেখা যায়।

### ✅ Compile-time safety
`PamsChecklistItemKeys.AdmissionGate.BedAssigned` লিখলে compiler verify করে। `"bed_asigned"` (typo) লিখলে runtime error হবে, কিন্তু compile-error হবে না — তাই constants ব্যবহার করা।

### ✅ Idempotent seeding
একই admission-এর জন্য বার বার `SeedItemsForStageAsync` call করলেও duplicate insert হয় না। এটা important — controller-এ প্রতিবার page load-এ call হয়।

### ✅ Stage-wise separation
প্রতিটা stage-এর item আলাদা nested class-এ — IntelliSense দিয়ে scope করে দেখানো সহজ, এবং একটা stage-এর code অন্য stage-এ accidentally use হওয়ার ঝুঁকি কম।

### ✅ DB ও UI আলাদা
DB-তে stable snake_case (`labs_ordered`), UI-তে user-friendly label (`Labs Ordered`) — i18n এবং rename-safe।

---

## ৮. নতুন checklist item যোগ করতে চাইলে (How to Extend)

ধরা যাক, Workup stage-এ একটা নতুন item যোগ করতে চাও: **"Pre-anesthesia ECG Done"**

### ধাপ ১ — Nested class-এ constant যোগ করো:

```csharp
public static class Workup
{
    // ... আগেরগুলো
    public const string EcgDone = "ecg_done";
}
```

### ধাপ ২ — `ItemsForStage()` switch-এর Workup branch-এ tuple যোগ করো:

```csharp
StageWorkup => new[]
{
    (Workup.LabsOrdered,        "Labs Ordered",          10),
    // ...
    (Workup.CardiacCleared,     "Cardiac Cleared",       80),
    (Workup.EcgDone,            "Pre-anesthesia ECG Done", 90),  // ← নতুন
},
```

ব্যস। **কোনো DB migration লাগবে না** — কারণ checklist row তৈরি হবে automatic-ই, পরের বার যখন কোনো admission Workup stage-এ ঢুকবে।

### পুরোনো admission-এ এই item কীভাবে যোগ হবে?

`SeedItemsForStageAsync` idempotent — পুরোনো admission যদি আবার Workup page-এ load হয়, missing item-গুলো auto insert হবে।

---

## ৯. নতুন Stage যোগ করতে চাইলে

ধরা যাক, "Discharge Planning" নামে আরেকটা stage যোগ করতে চাও:

### ধাপ ১ — Stage constant:
```csharp
public const string StageDischargePlanning = "DischargePlanning";
```

### ধাপ ২ — Nested class:
```csharp
public static class DischargePlanning
{
    public const string DischargeSummaryWritten = "discharge_summary_written";
    public const string MedicationsReconciled   = "discharge_meds_reconciled";
    public const string FollowupScheduled       = "followup_scheduled";
}
```

### ধাপ ৩ — `ItemsForStage()`-এ branch:
```csharp
StageDischargePlanning => new[]
{
    (DischargePlanning.DischargeSummaryWritten, "Discharge Summary Written", 10),
    (DischargePlanning.MedicationsReconciled,   "Discharge Meds Reconciled", 20),
    (DischargePlanning.FollowupScheduled,       "Follow-up Scheduled",       30),
},
```

### ধাপ ৪ — Controller তৈরি:
নতুন `DischargePlanningController.cs` বানাও যা এই stage handle করবে (অন্য controller থেকে copy + adapt)।

---

## ১০. সম্ভাব্য প্রশ্ন (FAQ)

**Q: এক item-এ tick দিলে অন্য item auto-clear হবে — এটা কীভাবে?**
A: এটা চেকলিস্ট key-এর মাধ্যমে নয়, controller code-এর মাধ্যমে। যেমন bed allocate হলে `BedAssigned` cleared হওয়ার logic `AdmissionChecklistController`-এ আছে।

**Q: কোনো item conditionally skip করা যায়?** (যেমন: শুধু surgical patient-এর জন্য `AnesthesiaCleared`)
A: এই মুহূর্তে সব item সব patient-এর জন্য seed হয়। ভবিষ্যতে condition-based seeding লাগলে `SeedItemsForStageAsync`-এ logic যোগ করতে হবে অথবা `ItemsForStage()`-কে context-aware বানাতে হবে।

**Q: চেকলিস্ট item কি ক্লিয়ার-আনক্লিয়ার (toggle) করা যায়?**
A: Repository level-এ technically সম্ভব, কিন্তু সাধারণত checklist forward-only — একবার cleared হলে আর uncleared হয় না। অডিটের জন্য।

**Q: কোনো item-এর সাথে user-input attach করা যায়?** (যেমন wristband-এ কয়টা copy print হলো)
A: `MarkClearedAsync`-এর extra parameter আছে। দেখো `RegisterPatientController.cs:143` — wristband copy count পাঠানো হচ্ছে।

**Q: কোনো item miss করেও forward-এ যাওয়া যায়?**
A: `IsStageCompleteAsync` সব item cleared না হলে `false` দেয়, তাই UI সাধারণত forward button disable রাখে। বিশেষ permission-এ override করা যেতে পারে — সেটা business rule-এর ব্যাপার।

---

## ১১. সম্পর্কিত ফাইল (Related Files)

| ফাইল | সম্পর্ক |
|------|---------|
| `HMS.Entities/Areas/PAMS/AdmissionChecklistItem.cs` | Checklist item entity (DB row) |
| `HMS.Services/Areas/PAMS/PamsServices.cs` | Seed, MarkCleared, IsStageComplete logic |
| `HMS.Web/Areas/PAMS/Controllers/PreAdmissionWorkupController.cs` | Workup stage handler |
| `HMS.Web/Areas/PAMS/Controllers/RegisterPatientController.cs` | Registration stage handler |
| `HMS.Web/Areas/PAMS/Controllers/AdmissionChecklistController.cs` | AdmissionGate stage handler |
| `HMS.Web/Areas/PAMS/Controllers/PatientOrientationController.cs` | Orientation stage handler |
| `HMS.Web/Areas/PAMS/Models/PamsSeedModel.cs` | Demo data seeder |
| `HMS.Common/Values/PamsAdmissionSources.cs` | একই pattern-এর আরেকটা constants file |

---

## ১২. সারসংক্ষেপ (TL;DR)

- এটা PAMS admission চেকলিস্টের **single source of truth**।
- ৫টা stage × গড়ে ৭টা item = ৩৫টা checklist key define করে।
- Stage-এ ঢুকলে controller এই ফাইল থেকে list নিয়ে DB-তে row বানায়।
- Item-এ tick দিলে DB-তে `IsCleared` update হয়।
- সব item cleared হলে stage complete, পরের stage-এ যাওয়া যায়।
- নতুন item যোগ করা = ২ লাইন কোড + 0 migration।

---

**শেষ আপডেট:** 2026-05-11
