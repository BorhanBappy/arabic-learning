# PamsAdmissionSources — ভর্তির উৎস (Admission Source) ফাইল ডকুমেন্টেশন

**File:** `HMS.Common/Values/PamsAdmissionSources.cs`
**Type:** `public static class` (constant + lookup list)
**Module:** PAMS (Patient Admission Management System)

---

## ১. এই ফাইলের উদ্দেশ্য (Purpose)

যখন কোনো রোগীকে হাসপাতালে ভর্তি করা হয়, তখন সেই ভর্তিটি **কোথা থেকে এসেছে** সেটা রেকর্ড করতে হয় — যেমন: ডাক্তারের রেফারেল, ইমার্জেন্সি বিভাগ থেকে, OPD থেকে, ওয়াক-ইন রোগী, বা কর্পোরেট/ইনস্যুরেন্স ক্লায়েন্ট ইত্যাদি।

এই ফাইলটি সেই **ভর্তির উৎসগুলোর (admission sources) একটা কেন্দ্রীয় তালিকা** ধরে রাখে। অর্থাৎ — পুরো PAMS মডিউলে যত জায়গায় "ভর্তির উৎস" দরকার হয়, সব জায়গায় এই একটাই ফাইল থেকে কোড ও লেবেল আসে।

### সংক্ষেপে দায়িত্ব:

1. **Source codes ডিফাইন করা** — যেমন `"DoctorReferral"`, `"ED"`, `"OPD"` ইত্যাদি স্ট্রিং কনস্ট্যান্ট হিসেবে।
2. **Display label সরবরাহ করা** — যেমন `"DoctorReferral"` কোডের জন্য UI-তে দেখাবে `"Doctor Referral"`।
3. **Validation-এর জন্য master list সরবরাহ করা** — ফর্ম সাবমিট হলে চেক করা যাবে যে user যে value পাঠিয়েছে সেটা valid কিনা।

---

## ২. ব্যাকগ্রাউন্ড নলেজ (Background Knowledge)

### কেন এনাম (`enum`) ব্যবহার না করে স্ট্রিং কনস্ট্যান্ট?

C#-এ সাধারণত fixed list-এর জন্য `enum` ব্যবহার করা হয়। কিন্তু এখানে স্ট্রিং কনস্ট্যান্ট বেছে নেওয়ার কারণ:

- **Database-এ পঠনযোগ্য (readable) value থাকে** — `PatientAdmissionRequest.Source` কলামে `"ED"` লেখা থাকে, `2` নয়। ফলে SQL query, report, log — সব জায়গায় বোঝা সহজ।
- **Migration-safe** — enum-এর integer value বদলে গেলে পুরোনো ডেটা ভাঙতে পারে; স্ট্রিং বদলায় না।
- **API/JSON-friendly** — frontend বা external system-এর সাথে এক্সচেঞ্জ করতে সমস্যা হয় না।

### কেন লুকআপ টেবিল (lookup table) নয়?

ছোট, **stable** (খুব কম পরিবর্তন হয়) তালিকার জন্য database table বানানো overkill। এই তালিকা ডেভেলপার পর্যায়ে fix — এটা admin UI থেকে edit করার মতো কিছু না। তাই কোডে রেখে দেওয়াটাই সহজ ও দ্রুত।

### কেন `HMS.Common`-এ রাখা?

`HMS.Common` হলো এমন একটা প্রজেক্ট যেটা প্রায় সব লেয়ার (Entities, Services, Web) reference করতে পারে। ভর্তির উৎস কোড controller-এ (validation-এ) এবং potentially service layer/seeder-এ — দুই জায়গাতেই লাগে, তাই common layer-এ রাখা হয়েছে যাতে circular dependency না হয়।

---

## ৩. ফাইলের ভেতরে কী আছে (Code Walkthrough)

```csharp
namespace HMS.Common.Values
{
    public static class PamsAdmissionSources
    {
        // (১) স্ট্রিং কনস্ট্যান্টগুলো — কোডে strongly-typed access
        public const string DoctorReferral   = "DoctorReferral";
        public const string ED               = "ED";
        public const string HospitalReferral = "HospitalReferral";
        public const string OPD              = "OPD";
        public const string Direct           = "Direct";
        public const string Scheduled        = "Scheduled";
        public const string Corporate        = "Corporate";
        public const string InternalTransfer = "InternalTransfer";
        public const string Maternity        = "Maternity";
        public const string DayCare          = "DayCare";

        // (২) পুরো তালিকা — UI dropdown এবং validation-এর জন্য
        public static readonly IReadOnlyList<(string Code, string Label)> All =
            new (string, string)[]
            {
                (DoctorReferral,   "Doctor Referral"),
                (ED,               "Emergency Admission"),
                (HospitalReferral, "Hospital Referral"),
                (OPD,              "OPD / Consultation Referral"),
                (Direct,           "Direct / Walk-in"),
                (Scheduled,        "Scheduled Admission"),
                (Corporate,        "Corporate / Insurance"),
                (InternalTransfer, "Transfer from Another Unit"),
                (Maternity,        "Maternity Admission"),
                (DayCare,          "Day Care Admission"),
            };
    }
}
```

### দুটো অংশ আলাদা কেন?

| অংশ | কাজ |
|------|------|
| `const string` (১০টা) | কোডের ভেতরে compile-time-checked reference — যেমন `if (source == PamsAdmissionSources.ED)`। টাইপো হলে compile error দিবে। |
| `All` (tuple list) | Runtime-এ iterate করার জন্য — dropdown render, validation loop, ইত্যাদি। |

---

## ৪. কোথায় কোথায় ব্যবহার হয় (Where It Is Used)

বর্তমানে এই ফাইল ব্যবহার হয় এক জায়গায়:

📄 **`HMS.Web/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs`**

### ৪.১. Dropdown render-এর জন্য (Line 63)

```csharp
private async Task PopulateLookups()
{
    ViewBag.BedDefinitions    = await _bedDefService.GetAllListAsync();
    ViewBag.ReferralHospitals = await _referralService.GetAllListAsync();
    ViewBag.Sources           = PamsAdmissionSources.All;   // ← এখানে
}
```

**কী হচ্ছে:** Create/Edit ফর্ম খোলার সময় `PamsAdmissionSources.All`-কে `ViewBag.Sources`-এ পাঠিয়ে দেওয়া হয়। View ফাইল (.cshtml) এই list দিয়ে `<select>` dropdown তৈরি করে:

```html
<select asp-for="Source">
    @foreach (var s in (IReadOnlyList<(string Code, string Label)>)ViewBag.Sources)
    {
        <option value="@s.Code">@s.Label</option>
    }
</select>
```

User UI-তে দেখে **"Doctor Referral"**, কিন্তু form submit হলে DB-তে সেভ হয় **"DoctorReferral"**।

### ৪.২. Server-side validation-এর জন্য (Line 146-148)

```csharp
if (string.IsNullOrWhiteSpace(entity.Source)
    || !PamsAdmissionSources.All.Any(s => s.Code == entity.Source))
{
    TempData["FailNotify"] = "Please select a valid admission source.";
    // ... ফর্ম আবার দেখাও, save করো না
}
```

**কী হচ্ছে:** কেউ যদি browser DevTools বা Postman দিয়ে invalid value (যেমন `"Hacker"`) পাঠায়, server সেটা reject করে। এটা security layer — শুধু UI-তে dropdown limit করা যথেষ্ট না।

---

## ৫. পুরো ফ্লো (End-to-End Flow)

```
┌─────────────────────────────────────────────────────────────┐
│  ১. User "New Admission Request" বাটনে ক্লিক করে            │
└──────────────────────┬──────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  ২. Controller.Create() → PopulateLookups() কল হয়          │
│     ViewBag.Sources = PamsAdmissionSources.All              │
└──────────────────────┬──────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  ৩. View ফর্ম render হয়, dropdown-এ ১০টা option আসে        │
│     User select করে "Emergency Admission"                   │
│     (browser-এ value="ED" সেট হয়)                          │
└──────────────────────┬──────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  ৪. Form submit → POST /PAMS/PatientAdmissionRequest/Create │
│     entity.Source = "ED"                                    │
└──────────────────────┬──────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  ৫. Validation check:                                       │
│     PamsAdmissionSources.All.Any(s => s.Code == "ED") ✓     │
└──────────────────────┬──────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  ৬. Database-এ save: pcare_admission_request.Source = "ED"  │
└─────────────────────────────────────────────────────────────┘
```

---

## ৬. কেন এভাবে ডিজাইন করা হয়েছে (Design Rationale)

### ✅ Single source of truth
যদি ১০টা জায়গায় hard-coded `"DoctorReferral"` লেখা থাকত, একটা rename করতে গেলে ১০ জায়গায় খুঁজতে হতো। এখন একটাই ফাইলে সব কোড।

### ✅ Typo-safe
`entity.Source = PamsAdmissionSources.ED;` — compiler check করবে। কিন্তু `entity.Source = "Ed";` (lowercase d) লিখলে compiler ধরবে না, পরে bug হবে।

### ✅ UI ও storage আলাদা
DB-তে stable, short, English code (`"ED"`) → ভবিষ্যতে multi-language support, report grouping সহজ। UI-তে user-friendly label (`"Emergency Admission"`) → বোঝা সহজ।

### ✅ Validation centralized
নতুন source যোগ করলে শুধু এই ফাইলে যোগ করলেই হবে — controller-এর validation কোড একই থাকে।

---

## ৭. নতুন Source যোগ করতে চাইলে (How to Extend)

ধাপ ১ — নতুন কনস্ট্যান্ট যোগ করো:
```csharp
public const string Telemedicine = "Telemedicine";
```

ধাপ ২ — `All` list-এ যোগ করো (label সহ):
```csharp
(Telemedicine, "Telemedicine Consultation Admission"),
```

ব্যস। UI dropdown-এ অটো নতুন option আসবে, validation-ও অটো allow করবে। **কোনো database migration লাগবে না** — কারণ `Source` কলাম এমনিতেই `string`।

---

## ৮. সম্ভাব্য প্রশ্ন (FAQ)

**Q: ভবিষ্যতে যদি এই তালিকা admin UI থেকে edit করতে চাই?**
A: তখন এই static class বাদ দিয়ে `pams_admission_source` নামে একটা lookup table বানাতে হবে এবং repository pattern follow করতে হবে। কিন্তু এখন overkill।

**Q: Multi-language support কীভাবে হবে?**
A: `All` list-এর `Label`-গুলোকে localization resource key বানিয়ে `Localizer[label]` দিয়ে translate করা যাবে। Code (`"ED"`) translate হবে না, Label হবে।

**Q: কোনো old record যদি invalid source নিয়ে DB-তে থাকে?**
A: এই validation শুধু নতুন save-এর সময় কাজ করে। পুরোনো invalid data থাকলে আলাদা data-cleanup script চালাতে হবে।

---

## ৯. সম্পর্কিত ফাইল (Related Files)

| ফাইল | সম্পর্ক |
|------|---------|
| `HMS.Entities/Areas/PAMS/PatientAdmissionRequest.cs` | `Source` কলাম এখানেই define করা |
| `HMS.Web/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | একমাত্র consumer |
| `HMS.Web/Areas/PAMS/Views/PatientAdmissionRequest/*.cshtml` | Dropdown render হয় এখানে |
| `HMS.Common/Values/PamsChecklistItemKeys.cs` | একই pattern-এর আরেকটা constants file |

---

**শেষ আপডেট:** 2026-05-11
