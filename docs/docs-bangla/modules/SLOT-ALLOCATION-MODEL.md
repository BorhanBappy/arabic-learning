# Slot Allocation Model — LOCKED

**Locked:** 2026-07-08 · **Scope:** EMERG · OTM · PAMS · DCARE কীভাবে একটা physical slot allocate করে
**Companion:** [REAL-CASE-SCENARIOS.md](REAL-CASE-SCENARIOS.md) · [EMERG-DATA-MODEL-RULES.md](EMERG-DATA-MODEL-RULES.md) · [WBM.md](WBM.md)

---

## 1. এই ডক যে সমস্যা lock করে

চারটা module প্রত্যেকে রোগীকে একটা **physical slot** দেয় — কিন্তু billing, subject আর lifecycle আলাদা:

| Module | slot | billing | subject |
|--------|------|---------|---------|
| PAMS | bed | per-day | admission |
| EMERG | bay | per-minute | arrival |
| DCARE | chair | per-session | session |
| OTM | OT table / recovery | per-case | case |

এটা model করার দুইটা ভুল উপায়:
- ❌ **Duplicate** — আলাদা আলাদা `BedAllocation` / `BayAssignment` / `ChairAssignment` / … প্রত্যেকটা আবার "assign a slot" implement করছে → entity sprawl, আর "এই slot টা কি খালি?" এর কোনো একক উত্তর নেই।
- ❌ **God-table** — একটা mega-table সব module এর জন্য reservation + occupancy + isolation + transfer + billing বহন করছে → একই টেবিল অনেক কাজে, nullable-field এর জগাখিচুড়ি।

## 2. Locked design — ৩ স্তর

```
LAYER 1 — SLOT (WBM-owned, module-agnostic)              ← unify HERE
  RoomUnit         : the physical slot (bed/bay/chair/OT-table via RoomUnitType)
  RoomUnit.Status  : Available·Reserved·Occupied·PendingVacate·Cleaning·OutOfService·…
  BedStatusService : the ONE writer of Status (every module goes through it)
  BedReservation   : a time-boxed HOLD (SubjectType + SubjectId — any module), auto-expiry

LAYER 2 — OCCUPANCY + BILLING (each module owns its OWN record)   ← keep SEPARATE
  PAMS BedAllocation (per-day) · EMERG BayAssignment (per-min)
  DCARE Session (per-session) · OTM Booking (per-case)

LAYER 3 — TRUTH: "is the slot free?" = RoomUnit.Status  (read/written only via BedStatusService)
```

## 3. Decision rule (নতুন যেকোনো কিছু কীভাবে classify করবেন)

| এটা যদি হয়… | যাবে… | উদাহরণ |
|--------|----------|---------|
| একটা স্বতন্ত্র জিনিস যার **নিজস্ব lifecycle** আছে (তৈরি → state বদলায় → শেষ) | তার **নিজের focused টেবিলে** | reservation, occupancy segment, transfer-request |
| একটা বিদ্যমান জিনিসের **description/attribute** | ওই entity তে একটা **field** | isolation precaution, ICU vent/SOFA |
| slot এর একটা **state** | **RoomUnitStatus enum** | PendingVacate |

**Duplicate = একই fact/responsibility দুইবার store করা।** দুইটা টেবিল যদি দুইটাই একই `RoomUnit` reference করে, তবু সেগুলো duplicate নয় যদি ভিন্ন fact ধরে (একটা *future hold* ≠ একটা *occupancy segment*)। Reservation → occupancy একটা **pipeline**, clone নয়।

## 4. Gap গুলোতে প্রয়োগ (reservation ছাড়া কোনো নতুন module টেবিল নেই)

| Gap | কোথায় থাকে | কেন |
|-----|----------------|-----|
| Reservation + expiry (Gap 3) | **BedReservation** (Layer 1, module-agnostic) | নিজস্ব lifecycle; প্রতিটা module reserve করে; bill করা যাবে না |
| Ghost-bed (Gap 1) | `RoomUnitStatus.PendingVacate` (enum) | একটা slot state |
| Double-booking (N2) | `BedStatusService.OccupyAsync` একটা Occupied slot প্রত্যাখ্যান করে | সব module এর জন্য এক shared guard |
| Isolation (Gap 4) | **PatientAdmission এ fields** (precaution + dates) | stay এর attribute; transfer জুড়ে রোগীকে অনুসরণ করে |
| ICU vent/SOFA (Gap 8 board) | **AdmissionVital এ fields** | এটা একটা vitals reading, নতুন কোনো ধারণা নয় |
| Transfer-follows-billing (Gap 6) | **BedAllocation per-segment** (আগেই বানানো) | occupancy record আগেই per-segment rate বহন করে |
| Transfer handshake (Gap 5) | নিজস্ব ছোট event টেবিল **শুধু যদি** approval দরকার হয় | নিজস্ব approval lifecycle |

## 5. REAL-CASE-SCENARIOS.md এর সাথে cross-check — সবকিছু মেলে

| Real scenario (doc) | slot/bed touchpoint | locked design কি এটা cover করে? |
|---------------------|---------------------|--------------------------|
| **A2** ER → OT (trauma) | ER bay + OT table = RoomUnits; status BedStatusService দিয়ে | ✅ Layer 1 |
| **A** OT থেকে post-op ICU hold (admission এর আগে) | `SubjectType=OtCase`, `SubjectId=OTRequestId` দিয়ে ICU bed reserve | ✅ module-agnostic BedReservation |
| **A8–11** OT → Ortho ward → nurse bed | Admission → BedAllocation (2-step ward→bed) | ✅ Layer 2 (PAMS), অপরিবর্তিত |
| **A** দুই nurse একটা bed ধরে | `OccupyAsync` দ্বিতীয়টা প্রত্যাখ্যান করে | ✅ shared guard |
| **B** clinic: OneStep vs TwoStep bed | BedAllocation দুটোই support করে; reservation optional | ✅ config-compatible (G9) |
| **C** elective: OT post-op bed reserve করে | BedReservation (`OtCase`) → admission সেটা পূরণ করে | ✅ pipeline reservation→allocation |
| **D1 / G14** 3d General + 2d ICU bill | BedAllocation per-segment rate | ✅ `GenerateBedChargeAtDischargeAsync` এ আগেই fixed |
| **D3 / G16** রোগী ward এ মারা যায় | BedStatusService দিয়ে bed vacate | ✅ slot layer (Deceased status = PAMS action) |
| চিরকাল ghost reserved bed | expiry তে `AutoReleaseExpiredAsync` | ✅ Layer 1 |

## 6. Build এর status

**Done (এই branch):** `BedReservation` module-agnostic slice (entity/repo/UoW/service/model/controller/view + DI + DbSet), `RoomUnitStatus.PendingVacate`, `BedStatusService.SetReserved/MarkPendingVacate`, module-agnostic `OccupyAsync` guard, PAMS `AllocateAsync` pre-check।
**Pending:** EF migration (`dotnet ef migrations add`), `/WBM/BedReservation` এর জন্য RBAC slug, PatientAdmission এ isolation fields, AdmissionVital এ ICU fields + board view, census KPIs, আর **per-module wiring** (OTM/EMERG/DCARE যেখানে scenario তে hold দরকার সেখানে `BedReservation` call করা)। Housekeeping queue (Gap 2) = HK module, Phase-2।

**Config dependency:** slot behaviour (OneStep/TwoStep bed, advance mode) ভবিষ্যতের `HospitalConfig` (G9) দিয়ে gated — দেখুন [REAL-CASE-SCENARIOS.md §5](REAL-CASE-SCENARIOS.md)।
