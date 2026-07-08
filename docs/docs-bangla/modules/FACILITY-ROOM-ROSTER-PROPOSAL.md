# PROPOSAL — Room Seeding + Scope-based Roster + Auto-Cover

**Status:** 🟡 PARTIAL 2026-07-05 — **Part A approved + seeded** (`FacilitySeederService.SeedLookupsAsync`: +3 ward type, +13 room type); Part B–D এখনো proposal, sign-off প্রশ্ন ১–৪-এর উত্তরের অপেক্ষায়
**Companion:** [FACILITY-ROOM-MODEL.md](FACILITY-ROOM-MODEL.md) (room-type rules, branch design)
**Touches:** `FacilitySeederService` (data only) · `hrm_duty_rosters` (+3 nullable cols) · 1 new table `hrm_duty_patterns` · `DutyChangeRequest` (no schema change)

> **বাংলা TL;DR:**
> ১) Room seed = শুধু নতুন lookup row (১৩টা RoomType + CCU/HDU/NICU ward type), কোনো migration না।
> ২) সবাই room-এ assign হয় না — cleaner পুরো **floor**, security পুরো **building**, on-call ডাক্তার **কোথাও না**। সমাধান: `DutyRoster`-এ ৩টা nullable কলাম (WardId, FloorId, BuildingId) — cleaner-এর ৩০টা row-এর জায়গায় ১টা।
> ৩) রোজ রোজ duty বদলানো অসম্ভব — তাই **weekly pattern**: প্রতি staff-এর সপ্তাহের ছক একবার সেট, "Generate Week" বাটনে পুরো সপ্তাহের roster তৈরি।
> ৪) কেউ না এলে system নিজেই **বদলি suggest** করে — supervisor এক ক্লিকে confirm; চাইলে config flag-এ পুরো auto।

---

## Part A — Room seeder (data only, no schema)

`SeedLookupsAsync`-এর VALUES লিস্টে নতুন row। Idempotent (`WHERE NOT EXISTS` on Code), Seed button-এ চলে, existing row ছোঁয় না।

**Ward types +3:** `CCU` (Coronary Care Unit), `HDU` (High Dependency Unit), `NICU` (Neonatal ICU / SCANU — BD-তে maternity-ওয়ালা hospital-এ অবশ্যম্ভাবী; incubator unit = BED)

**Room types +13:**

| Code | Stay | Covers |
|---|---|---|
| `RECOVERY` | 1 | post-op recovery / PACU |
| `LABOR_ROOM` | 1 | labor / delivery |
| `MULTI_PURPOSE` | 1 | small-hospital consult+observation room |
| `DIALYSIS` | 0 | dialysis stations (MACHINE_SLOT) |
| `PHYSIO` | 0 | physiotherapy |
| `BLOOD_BANK` | 0 | blood bank |
| `PHARMACY` | 0 | pharmacy |
| `OFFICE` | 0 | HR, billing **back office**, admin, records, meeting, IT — identity = DisplayName + DepartmentId |
| `STORE` | 0 | general store |
| `UTILITY` | 0 | linen, waste, cleaner room, maintenance, changing, pantry, CSSD/sterilization, kitchen/canteen |
| `STAFF_ROOM` | 0 | duty/rest room, security room |
| `WAITING` | 0 | waiting hall, prayer room (public areas) |
| `MORTUARY` | 0 | mortuary |

**বিদ্যমান ৯ type-এ covers স্পষ্টীকরণ (কোড অপরিবর্তিত):** `RECEPTION` covers **cash/billing counter**-ও — **সিদ্ধান্ত:** Cash Counter = RECEPTION type-এর room, DisplayName "Cash Counter" (G8 two-room slip + ServiceLocationMap এটাই target করবে; OFFICE-এর "billing" মানে শুধু back office)।

**ফাইনাল সংখ্যা:** ward type ৮+৩=**১১** · room type ৯+১৩=**২২** · unit type অপরিবর্তিত (BED/DESK/CHAIR/SLOT/MACHINE_SLOT/NURSESTATION)।

Isolation = `RoomUnit.IsolationCapable` flag, আলাদা type না। Ambulance bay/parking/toilet = রুম না, বাদ।

---

## Part B — Assignment scope: room-এর বাইরেও (schema: +3 nullable columns)

### সমস্যা

| Staff | বাস্তবে দায়িত্ব | এখনকার মডেলে |
|---|---|---|
| Nurse | নির্দিষ্ট room/bed | ✅ `RoomId`/`RoomUnitId` |
| Cleaner | পুরো floor (৩০ room) | ❌ ৩০টা row বানাতে হয় |
| Security | পুরো building | ❌ সম্ভবই না |
| On-call doctor | কোনো জায়গা না | ✅ আসলে এখনই হয় — `RoomId` nullable |
| Ward in-charge nurse | পুরো ward | ❌ room ধরে ধরে |

### প্রস্তাব — `hrm_duty_rosters`-এ ৩টা nullable FK

```
DutyRoster (existing)                DutyRoster (proposed additions)
  RoomUnitId  Guid?  ← bed/desk       WardId      Guid?  ← পুরো ward
  RoomId      Guid?  ← একটা room      FloorId     Guid?  ← পুরো floor
                                      BuildingId  Guid?  ← পুরো building
```

**নিয়ম ১ — এক row-তে সর্বোচ্চ একটা scope:** RoomUnit / Room / Ward / Floor / Building-এর যেকোনো **একটা** সেট, অথবা **সবগুলো null = on-call / office pool** (এখনকার আচরণ, অপরিবর্তিত)।

**নিয়ম ২ — resolve করার সময় ছোট থেকে বড়:** "room 101 এখন কে cover করছে?"

```mermaid
flowchart LR
    Q["room 101-এর duty staff কে?"] --> A{"RoomUnit/Room-level<br/>row আছে?"}
    A -- হ্যাঁ --> R1[সেই staff]
    A -- না --> B{"Ward-level row?<br/>(101 যে ward-এ)"}
    B -- হ্যাঁ --> R2[ward staff]
    B -- না --> C{"Floor-level row?<br/>(101 যে floor-এ)"}
    C -- হ্যাঁ --> R3[floor staff]
    C -- না --> D{"Building-level row?"}
    D -- হ্যাঁ --> R4[building staff]
    D -- না --> R5[কেউ না — coverage gap alert]
```

- Cleaner রহিমা → ১টা row: `FloorId = 3rd floor, Shift = Morning` — ৩০টা room automatically covered।
- Security করিম → ১টা row: `BuildingId = MAIN, Shift = Night`।
- On-call Dr. সালাম → ১টা row: সব scope null, `Shift = Night`।

**নিয়ম ৩ — resolver একটাই:** এই precedence লজিক শুধু `GetOnDutyAsync`-এ থাকবে (leave-exclusion যেখানে আছে)। কোনো পাতা নিজে scope-join লিখবে না।

`DutyChangeRequest`-এ **কোনো কলাম লাগবে না** — cover row তৈরি হয় absent জনের row কপি করে, scope সহ inherit হয়।

---

## Part C — Weekly roster: pattern → generate (schema: 1 new table)

### সমস্যা
প্রতিদিন/প্রতি শিফটে হাতে assign করা অবাস্তব। বাস্তব হাসপাতালে duty **সাপ্তাহিক ছকে** চলে — ছক একবার বানানো হয়, ব্যতিক্রম (ছুটি, absent) আলাদা করে সামলানো হয়।

### প্রস্তাব — নতুন টেবিল `hrm_duty_patterns` (DutyPattern)

| Column | Type | মানে |
|---|---|---|
| StaffType / StaffId | enum + Guid | কে (DutyRoster-এর মতোই polymorphic) |
| DayOfWeek | int (0=রবি…6=শনি) | সপ্তাহের কোন দিন |
| ShiftId | Guid? | সেই দিনের shift; **null = সেদিন off** |
| RoomUnitId / RoomId / WardId / FloorId / BuildingId | Guid? | Part B-র scope, হুবহু একই নিয়ম |
| IsActive | bit | পুরনো pattern বন্ধ করা যায় |

**"Generate Week" button** (`/HRM/DutyRoster`-এ):
1. Week start date বাছুন → প্রতিটা active pattern row থেকে সেই সপ্তাহের **এক দিন = এক DutyRoster row** তৈরি (`StartDate = EndDate = সেই তারিখ`)।
2. Idempotent: `StaffId + তারিখ + ShiftId` আগেই থাকলে skip — **generate আবার চালালে হাতের edit মুছবে না।**
3. Generate-এর পরে হাতে single-day edit চলবে (আজকের মতোই)।

দুই ধরনের row পাশাপাশি বৈধ থাকবে:
- **Ongoing row** (`EndDate = null`) — permanent posting: office staff, ward in-charge। Pattern লাগে না।
- **Daily row** (generate-করা) — shift-rotation staff: nurse, cleaner, security।

Resolver দুটোই একসাথে পড়ে — এখনকার date-range লজিকই যথেষ্ট।

---

## Part D — Absent হলে auto-cover (schema: শূন্য — সব reuse)

`DutyChangeRequest`-এ mechanism **আগে থেকেই আছে** (Off request → CoverStaffId → ResultRosterId-এ cover roster row)। যা নেই: absent ধরা + বদলি **খুঁজে দেওয়া**। প্রস্তাব:

```mermaid
sequenceDiagram
    participant S as Supervisor (CoverMaster)
    participant Sys as System
    participant R as hrm_duty_rosters

    Note over S: সকাল — নার্স X আসেনি
    S->>Sys: X-কে Absent mark (আজ, Morning shift)
    Sys->>Sys: DutyChangeRequest তৈরি (Type=Off, auto)
    Sys->>R: candidate খোঁজা —<br/>same StaffType + আজ off + leave নেই<br/>+ এ মাসে সবচেয়ে কম extra duty
    Sys-->>S: Top-3 substitute suggest (fairness-ranked)
    S->>Sys: এক ক্লিকে confirm (বা অন্য কাউকে বাছাই)
    Sys->>R: Cover row তৈরি — X-এর row-এর scope/shift কপি,<br/>ResultRosterId-এ link (existing path)
    Sys-->>S: X-এর দিনের row Status = Absent (history অক্ষত)
```

**Substitute ranking (fairness):**
1. একই StaffType/Designation
2. ওই shift-এ আজ duty নেই + approved leave নেই
3. এই মাসে সবচেয়ে কম cover/extra duty করেছে → আগে suggest (রোটেশন ন্যায্য থাকে)

**কতটা "auto"?** Config flag (configurable-product ভিশন): `AutoCoverMode`
- `SuggestOnly` (**default**) — system suggest করে, মানুষ confirm করে। *কারণ: পুরো silent-auto হলে বদলি লোকটা নিজেই জানবে না তার duty পড়েছে।*
- `AutoConfirm` — #1 candidate-কে system নিজেই assign + notification; ছোট hospital চাইলে on করবে।

**History নিয়ম (অপরিবর্তিত):** কোনো row overwrite না — absent row থাকে Absent status-এ, cover আলাদা row। "১৫ তারিখ রাতে কে duty-তে ছিল" চিরকাল উত্তরযোগ্য।

---

## Phasing (প্রতিটা আলাদাভাবে ship-able)

| Phase | কাজ | Schema impact |
|---|---|---|
| 1 | Part A seed rows | নেই (data only) |
| 2 | Part B scope columns + resolver update | ১টা migration — ৩টা nullable FK |
| 3 | Part C DutyPattern + Generate Week | ১টা migration — ১টা নতুন টেবিল |
| 4 | Part D absent mark + suggest + config flag | নেই (enum value `Absent` যদি না থাকে, শুধু সেটা) |

## যা ইচ্ছা করেই করছি না

- `DutyRoster`-কে ভাঙা/নতুন roster টেবিল — বিদ্যমানটাই যথেষ্ট, শুধু scope বাড়ছে
- Dummy DutyRoaster design-reference পাতাগুলো — অক্ষত থাকবে (আগের সিদ্ধান্ত)
- Monthly rotation pattern (সপ্তাহ-১ morning, সপ্তাহ-২ evening) — আগে weekly চালু হোক, rotation পরে pattern টেবিলেই `WeekCycle` কলাম যোগ করলে হবে
- Attendance device integration — Absent mark আপাতত supervisor-এর হাতে; device এলে একই flow-এ ঢুকবে
- BranchId কিছুই — Branch design আলাদা ডকে locked, আলাদা effort

## Sign-off প্রশ্ন (এগুলোতে হ্যাঁ/না দিলেই কোড শুরু)

1. Scope-এর precedence ছোট→বড় (RoomUnit > Room > Ward > Floor > Building) — ঠিক?
2. Generate Week = এক দিন এক row (ongoing row-ও বৈধ থাকবে) — ঠিক?
3. `AutoCoverMode` default = SuggestOnly — ঠিক, নাকি শুরু থেকেই AutoConfirm?
4. Phase order 1→4, নাকি আগে Phase 2 (cleaner/security-র ব্যথাটা আগে)?
