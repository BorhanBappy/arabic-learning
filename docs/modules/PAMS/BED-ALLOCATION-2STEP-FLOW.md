# PAMS — 2-Step Bed Allocation Flow

**Module:** Patient Admission Management System (PAMS)
**Feature:** 2-step bed allocation (Ward Reserve → Bed Assign)
**Status:** ✅ Implemented (2026-05-15)
**Page:** `/PAMS/AdmissionChecklist?admissionId=<guid>`

---

## 📌 কেন এই 2-step flow

আগে এক step-এ Admission Officer ward + bed একসাথে select করতেন — কিন্তু real-world-এ এটা wrong:
- **Officer** patient-কে দেখেন নাই, ward-এর situation জানেন না।
- **Ward Nurse** ward-এ থাকেন, কোন bed কতটা ready / কে কোন বেডের পাশে — সেটা তিনিই জানেন।

তাই dayflow আলাদা ২টা responsibility-তে split করা হয়েছে:

| Step | কে করে | কী করে | কখন |
|------|--------|--------|-----|
| 1 | **Admission Officer** | শুধু **Ward** reserve (ICU/General Ward/HDU) | Patient ward-এ পৌঁছানোর আগে |
| 2 | **Ward Nurse** | এই ward-এর available bed-গুলো থেকে specific bed assign | Patient ward-এ পৌঁছানোর পর |

---

## 🎨 UI States (3 states)

`AdmissionChecklist` page একই URL-এ — state বুঝে আলাদা card দেখায়।

### State A — কোনো allocation নাই (Officer-এর action)

```
┌─────────────────────────────────────────────────────────┐
│ 🏥 Step 1 — Reserve Ward (Admission Officer)  [Step 1/2]│
├─────────────────────────────────────────────────────────┤
│ Ward: [ ICU                ▼ ]    [ Reserve Ward ]      │
│       • ICU                                              │
│       • General Ward                                     │
│       • HDU                                              │
│       • ER                                               │
│       • Cabin                                            │
│                                                          │
│ ℹ Admission Officer picks the ward. Ward nurse will     │
│   assign the actual bed once the patient arrives.       │
└─────────────────────────────────────────────────────────┘
```
**Action:** "Reserve Ward" click → BedAllocation row create (ReservedWard='ICU', BedDefinitionId=null) → "Ward Assigned" checklist task auto-tick → page state B-তে যায়।

### State B — Ward reserved, bed pending (Nurse-এর action)

```
┌─────────────────────────────────────────────────────────┐
│ 🏥 Step 2 — Assign Bed — Ward: ICU         [Step 2/2]   │
├─────────────────────────────────────────────────────────┤
│ Bed in ICU (available):                                  │
│ [ Unit A / General / Bed-101 — Vacant (3500/day) ▼ ]    │
│       • Unit A / General / Bed-101 — Vacant (3500/day)  │
│       • Unit A / General / Bed-103 — Vacant (3500/day)  │
│                                          [ Assign Bed ] │
│                                                          │
│ ℹ Ward reserved by Admission Officer. Pick the actual   │
│   bed for this patient.                                 │
└─────────────────────────────────────────────────────────┘
```
**Action:** "Assign Bed" click → একই BedAllocation row update (BedDefinitionId set, Status=Active) → "Bed Assigned" checklist task auto-tick → state C।

### State C — Fully allocated (read-only card)

```
┌─────────────────────────────────────────────────────────┐
│ 🏥 Ward / Bed Allocation                    [Allocated] │
├─────────────────────────────────────────────────────────┤
│ Ward: ICU   Unit: Unit A   Category: General             │
│ Bed: 101    Class: Private   3500 BDT/day                │
│ Status: Occupied              Allocated 15-May 14:32     │
└─────────────────────────────────────────────────────────┘
```

---

## 🗃️ Database Schema

### `BedAllocation` table — নতুন column

| Column | Type | Notes |
|--------|------|-------|
| `ReservedWard` | `nvarchar(50)` **nullable** | Step 1-এ set (`"ICU"` etc.) — `EnumPamsWard.ToString()` মান |

### Lifecycle of one BedAllocation row

```
Step 1 (Reserve Ward):
   INSERT BedAllocation (
     PatientAdmissionId, ReservedWard='ICU',
     BedDefinitionId=NULL, Status='WardReserved',
     AllocatedAt=now
   )

Step 2 (Assign Bed):
   UPDATE BedAllocation
     SET BedDefinitionId=<bedId>, Status='Active'
   WHERE PatientAdmissionId=@id AND VacatedAt IS NULL
```

**একটাই row** দুই-time update — audit trail single-threaded।

### `BedDefinition` (existing) — উৎস of truth

| Question | Field |
|---|---|
| Bed 101 আছে কি? | `BedNumber` |
| Price কত? | `DailyCharge` |
| Vacant কিনা? | `BedStatus` ∈ {`Vacant`, `Available`, `Reserved`} |
| ICU/General? | `ServiceCenter` |

`BedDefinition.ServiceCenter` ↔ `BedAllocation.ReservedWard` ↔ `EnumPamsWard.ToString()` — সবগুলো **একই vocabulary**।

---

## 📋 Checklist (AdmissionGate stage — 9 items now)

আগে ৮টা item ছিল, এখন **৯টা** (Ward Assigned add হয়েছে):

| # | Item | Auto / Manual | কে tick করে |
|---|------|---|---|
| 10 | Patient Arrived | Manual | Receptionist |
| 20 | Documents Verified | Manual | Receptionist |
| 30 | Clinical Cleared | Manual | Doctor |
| 40 | Financial Cleared | Manual | Cashier |
| **45** | **Ward Assigned ⭐ NEW** | **Auto** | **Officer "Reserve Ward" click** |
| 50 | Bed Assigned | Auto | Nurse "Assign Bed" click |
| 60 | Orders Written | Manual | Doctor |
| 70 | Medication Reconciled | Manual | Nurse |
| 80 | Diet Plan Captured | Manual | Nurse |

Progress bar: `9` items total — সবগুলো done না হলে stage incomplete।

---

## 🔌 Endpoints

| Method | Route | Action | Who |
|--------|-------|--------|-----|
| GET | `/PAMS/AdmissionChecklist?admissionId=<g>` | `Index` — state বুঝে card | All |
| POST | `/PAMS/AdmissionChecklist/ReserveWard` | Step 1 | Officer |
| POST | `/PAMS/AdmissionChecklist/AssignBed` | Step 2 | Nurse |
| POST | `/PAMS/AdmissionChecklist/MarkCleared` | Other checklist items | Any |

Form fields:
- `ReserveWard`: `admissionId` (Guid), `ward` (string — "ICU" / "General Ward" / etc.)
- `AssignBed`: `admissionId` (Guid), `bedDefinitionId` (Guid)

---

## 🚪 Walk-through Scenarios

### Scenario 1 — Happy path (Elective Admission)

```
09:00  Officer Karim → /PAMS/AdmissionChecklist?admissionId=<Rahim>
       State A → Ward dropdown: [ICU, General Ward, HDU, ER, Cabin]
       Officer picks "General Ward" → "Reserve Ward"
       ✅ Toast: "Ward reserved (General Ward). Ward nurse can now pick a bed."
       ✅ Checklist: "Ward Assigned" ticked
       ⏳ Patient sent to General Ward...

09:30  Patient arrives at General Ward
       Nurse Salma → same URL
       State B → Bed dropdown filtered: only General Ward beds
         • Unit A / General / Bed-101 — Vacant (1500/day)
         • Unit A / General / Bed-103 — Vacant (1500/day)
       Nurse picks "Bed-101" → "Assign Bed"
       ✅ Toast: "Bed allocated."
       ✅ Checklist: "Bed Assigned" ticked
       ✅ State C card: Ward: General Ward, Bed: 101, 1500 BDT/day
```

### Scenario 2 — Officer mind change (re-pick ward)

```
09:00  Officer reserves "ICU" → State B
09:05  Officer realizes — patient stable now, General Ward enough
       Officer back on same page → "Reserve Ward" form not visible (State B)
       💡 Workaround: Cancel via WaitingList / Cancellation, OR
          directly UPDATE BedAllocation.ReservedWard='General Ward'
          via admin tool. (UI override not yet built — backlog.)
```

### Scenario 3 — No bed available in reserved ward

```
09:00  Officer reserves "ICU" → State B
       Nurse opens page → ICU dropdown empty (all ICU beds occupied)
       ⚠ "No vacant beds in ICU right now — check BedDefinition or pick
          a different ward."
       💡 Options:
          a) Wait for an ICU bed to vacate
          b) Add patient to /PAMS/WaitingList (RequiredBedClass='ICU')
          c) Cancel reservation & re-pick a ward (backlog UX)
```

### Scenario 4 — Emergency flow (1-step, unchanged)

```
Emergency Coordinator → /PAMS/EmergencyAdmissions
"Accept" with roomUnitId provided → BedAllocationService.AllocateAsync(...)
↓ Direct single-step allocation (ED life-critical path)
↓ ReservedWard left null, BedDefinitionId+RoomUnitId set together
↓ Status='Active' immediately

Note: Emergency flow uses the legacy AllocateAsync method, not the
new 2-step methods. By design — Coordinator picks bed bedside.
```

---

## 🔍 Behind the Scenes — Code Path

### State A → "Reserve Ward" click
```
AdmissionChecklistController.ReserveWard(admissionId, ward)
  → BedAllocationService.ReserveWardAsync(admissionId, ward, userId)
      ├─ Check existing open allocation
      ├─ INSERT new BedAllocation (ReservedWard=ward, BedDefinitionId=null)
      └─ Status='WardReserved'
  → ChecklistService.MarkClearedAsync(..., 'ward_assigned', ...)
  → Redirect → Index
```

### State B → "Assign Bed" click
```
AdmissionChecklistController.AssignBed(admissionId, bedDefinitionId)
  → BedAllocationService.AssignBedToReservationAsync(...)
      ├─ Get existing open BedAllocation
      ├─ UPDATE BedDefinitionId=<id>, Status='Active'
      └─ (defensive: if no reservation, fall back to AllocateAsync)
  → ChecklistService.MarkClearedAsync(..., 'bed_assigned', ...)
  → Redirect → Index
```

### Ward dropdown source (Step 1)
```
PamsBedDefinitionService.GetDistinctWardsAsync()
  → SELECT DISTINCT ServiceCenter FROM PamsBedDefinitions
    WHERE IsActive=1 AND IsDeleted=0 AND ServiceCenter IS NOT NULL
    ORDER BY ServiceCenter
```

### Bed dropdown source (Step 2)
```
PamsBedDefinitionService.GetAvailableByWardAsync(reservedWard)
  → SELECT * FROM PamsBedDefinitions
    WHERE ServiceCenter=@reservedWard
      AND BedStatus IN ('Vacant', 'Available', 'Reserved')
      AND IsActive=1 AND IsDeleted=0
      AND Id NOT IN (open BedAllocations)
    ORDER BY BedNumber
```

---

## 📁 Files Touched (Summary)

| Layer | File | Change |
|-------|------|--------|
| Enum | `HMS.Common/Enums/EnumPamsWard.cs` | ⭐ NEW — ICU/GeneralWard/HDU/ER/Cabin |
| Constants | `HMS.Common/Values/PamsChecklistItemKeys.cs` | `WardAssigned` constant + seed entry |
| Entity | `HMS.Entities/Areas/PAMS/BedAllocation.cs` | `ReservedWard` property (nullable) |
| Migration | `HMS.Repository/Migrations/*_AddReservedWardToBedAllocation.cs` | EF-generated |
| Repository | `HMS.Repository/Areas/PAMS/PamsRepositories.cs` | `GetAvailableByWardAsync`, `GetDistinctWardsAsync` |
| Repository Iface | `HMS.Repository/Areas/PAMS/Contracts/IPamsRepositories.cs` | Interface signatures |
| Service | `HMS.Services/Areas/PAMS/PamsServices.cs` | `ReserveWardAsync`, `AssignBedToReservationAsync` |
| Service Iface | `HMS.Services/Areas/PAMS/Contracts/IPamsServices.cs` | Interface signatures |
| Controller | `HMS.Web/Areas/PAMS/Controllers/AdmissionChecklistController.cs` | `Index` state logic + `ReserveWard` action |
| Model | `HMS.Web/Areas/PAMS/Models/PamsWorkflowModels.cs` | `AvailableWards` collection |
| View | `HMS.Web/Areas/PAMS/Views/AdmissionChecklist/Index.cshtml` | 3-state UI |

---

## 🎯 Design Decisions Locked

| # | Decision | Why |
|---|---|---|
| 1 | Ward = `BedDefinition.ServiceCenter` string | কোনো নতুন master table দরকার নাই — BedDefinition-এ সব আছে |
| 2 | Ward dropdown = distinct values from DB | Hardcode না — actual configured wards-ই আসবে |
| 3 | এক BedAllocation row, 2-time update | Audit trail clean; কোনো parallel reservation table নেই |
| 4 | `ReservedWard` nullable column | New columns nullable — backfill safety per CLAUDE.md |
| 5 | `EnumPamsWard` exists for vocabulary | Code-side label sanitization; DB-side string match |
| 6 | Emergency flow stays 1-step | Life-critical — Coordinator bedside পিক করেন |
| 7 | Checklist 9 items (was 8) | `Ward Assigned` SortOrder=45 (before Bed Assigned=50) |

---

## 🌱 Seed (PamsSeedModel) — কী changed

`SeedBedDefinitionData()` এখন প্রতিটা bed-এ **`ServiceCenter`** field set করে — Step-1 Ward dropdown-এর জন্য essential।

### Mapping rule
| BedType / Class | ServiceCenter | Beds (28 মোট) |
|---|---|---|
| BedType=`ICU` | `ICU` | 4 (Cardio-401, Neuro-401, ICU-401, ICU-402) |
| BedType=`Isolation` | `HDU` | 1 (Onco-501) |
| Department=`Emergency` | `ER` | 2 (EMG-101, EMG-102) |
| BedClass=`Private` | `Cabin` | 7 (orthopedic, gyn, cardio, neuro, onco private rooms) |
| Everything else | `General Ward` | 14 (general medicine, pediatrics, ENT, dermatology, nephro etc.) |

### Backfill behaviour
পুরোনো DB-তে যদি BedDefinition seed-এ ServiceCenter null থাকে — seed run করলে **automatically backfill** হয়। Toast দেখাবে:
```
Bed definition seed unchanged — N existing bed(s) backfilled with ServiceCenter
for 2-step allocation.
```

### Demo-এ যেতে
1. `/PAMS/SeedPams` → "Seed Everything" click
2. `/PAMS/AdmissionChecklist?admissionId=<g>` খুললে State A-তে Ward dropdown-এ ৫টা option আসবে: ICU, General Ward, HDU, ER, Cabin
3. কোনোটা pick করলে — শুধু সেই ward-এর bed দেখাবে dropdown-এ

---

## ⚠️ Edge Cases / Backlog

| Case | Current Behaviour | Future |
|------|---------------------|--------|
| Officer re-picks ward after Step 1 | UI doesn't show ward picker in State B | Add "Change Ward" button |
| Discharge when only ward reserved (no bed) | `BedAllocation.BedDefinitionId=null` — bed-fee calc skips | Warning + manual override |
| Ward dropdown empty | "No wards configured" toast | Seed `BedDefinition` first |
| Emergency 2-step option | Always 1-step | Allow flag if hospital prefers |

---

## 🧪 Test Plan (manual)

1. **State A check**
   - Open `/PAMS/AdmissionChecklist?admissionId=<g>` for an admission without bed allocation
   - Verify Ward dropdown shows distinct ServiceCenter values from BedDefinition
   - "Ward Assigned" checklist task unticked

2. **Step 1 click**
   - Pick "General Ward" → "Reserve Ward"
   - Toast: "Ward reserved (General Ward). ..."
   - Page reloads → State B card visible
   - Checklist: "Ward Assigned" ticked, "Bed Assigned" still unticked

3. **State B check**
   - Bed dropdown shows ONLY General Ward beds (not ICU/HDU)
   - Each option shows `Unit / Category / Bed-Number / Status / Daily Charge`

4. **Step 2 click**
   - Pick a bed → "Assign Bed"
   - Toast: "Bed allocated."
   - State C card: Ward + Bed + Price visible
   - Checklist: both "Ward Assigned" + "Bed Assigned" ticked

5. **Emergency flow regression**
   - `/PAMS/EmergencyAdmissions` → Accept → bed still allocated 1-step
   - State C card visible immediately on AdmissionChecklist for that admission

---

## 📚 Related Docs

- `docs/modules/PAMS.md` — module index
- `docs/modules/PAMS/USER-GUIDE.md` — full per-page guide
- `docs/modules/PAMS/DATABASE-DESIGN.md` — schema reference
- `docs/modules/PAMS/LOGIC-DOCUMENTATION.md` — business rules
- `docs/modules/WBM.md` — Ward & Bed Management overlay
