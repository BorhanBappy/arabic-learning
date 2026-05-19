# WBM — Doctor & Nurse Ward Assignment Plan (Locked Schema)

> Locked: 2026-05-19 — কোনো implementation এই lock এর আগে শুরু করা হবে না। কোড লেখা শুরু হবে পরের chat-এ।

---

## 1. কী problem solve করছি

আজ WBM module এর state:

- [Ward](../../../HMS.Entities/Areas/FACILITY/Ward.cs) entity আছে — কিন্তু কোনো **Department FK নাই**। Ward add modal এর Department dropdown সম্পূর্ণ hardcoded string list।
- [Room](../../../HMS.Entities/Areas/FACILITY/Room.cs) → [RoomUnit](../../../HMS.Entities/Areas/FACILITY/RoomUnit.cs) (bed = unit) আছে; status enum আছে।
- কোনো **Doctor↔Ward↔Bed assignment** বা **Nurse↔Ward↔Bed assignment** entity DB তে নাই। শুধু `Ward` এ একটা mock "In-Charge Nurse" column UI তে আছে — DB-backed না।
- [BedAllocationController](../../../HMS.Web/Areas/WBM/Controllers/BedAllocationController.cs) এ কোনো logic নাই — শুধু `View()` return করে।
- [WardManagement/Index.cshtml](../../../HMS.Web/Areas/WBM/Views/WardManagement/Index.cshtml) এর ১৪টা ward row সব hardcoded mock।

User ask (verbatim translation):

> "ward A তে আজকের doctor list থেকে একজন select করব → bed 101-110 assign করব। আবার সেই ward A তেই আরেক doctor → bed 111-120 assign করব। nurse এর জন্যও same — ward + bed range assign। দুটো আলাদা UI button (Doctor assign, Nurse assign)।"

**Department FK on Ward → deferred (2026-05-19 update):** user বলেছেন এখন দরকার নাই। Hardcoded Department dropdown যেমন আছে তেমনই থাকবে। ভবিষ্যতে আলাদা lock এ আসবে।

Admission/Emergency module-এর সাথে alignment **out of scope** — user বলেছেন "future"।

---

## 2. Locked schema decisions

| Question | Decision | Why |
|---|---|---|
| Doctor → আলাদা table | `WbmDoctorWardAssignment.DoctorId` FK → [`Doctor`](../../../HMS.Entities/Areas/ACARE/Doctor.cs) | Doctor entity আলাদা (Employee না), তাই assignment table-ও আলাদা; DB-level FK integrity থাকছে। |
| Non-doctor staff list (Nurse, Cleaner, Security, ...) | `Employee` + nullable `StaffType` enum | এক generic table `WbmEmployeeWardAssignment` দিয়ে যেকোনো Employee staff (nurse, ward cleaner, ward security guard, future-WardBoy/Helper) assign হবে। User চয়েস 2026-05-19: "StaffType barle input field barbe" — enum বাড়ালে UI-তে auto নতুন section আসবে। |
| Bed range কিভাবে store হবে? | `BedFromLabel` / `BedToLabel` (string) | Bed label `101-A`, `ICU-1` ইত্যাদি হতে পারে — integer range ভেঙে যাবে; explicit RoomUnit join row বেশি বানাবে। |
| Assignment scope | `AssignmentDate` (date) + `ShiftId` (FK → existing [Shift](../../../HMS.Entities/Shift.cs)) | একই দিনে morning/evening/night আলাদা doctor; existing Shift table reuse হবে। |
| Overlap check | DB তে নাই, UI warning only | Demo phase-এ flexibility; constraint পরে যোগ হতে পারে। |
| New columns | সব nullable | Existing-table rule per [feedback_new_columns_nullable](../../../C:/Users/Bappy/.claude/projects/d--Encoders-HMS/memory/feedback_new_columns_nullable.md). |
| Table prefix | `wbm_` | Per CLAUDE.md convention। |
| Mock ward rows | সব delete, real DB rows show করব | User চয়েস: "Remove all, show real DB rows"। DB খালি থাকলে seed button দিব। |
| ~~`Ward.DepartmentId`~~ | **Deferred 2026-05-19** | User বলেছেন এখন দরকার নাই — হার্ডকোডেড dropdown থাকবে। |

---

## 3. Entity definitions

### 3.1 ~~`Ward` — Department FK~~ **DEFERRED**

User বলেছেন এই lock-এ Department FK দরকার নাই (2026-05-19)। [Ward.cs](../../../HMS.Entities/Areas/FACILITY/Ward.cs) untouched থাকবে। AddWard modal-এর hardcoded Department dropdown তেমনই থাকবে।

### 3.2 New enum `EnumEmployeeStaffType`

`HMS.Common/Enums/EnumEmployeeStaffType.cs`:

```csharp
namespace HMS.Common.Enums
{
    public enum EnumEmployeeStaffType
    {
        Nurse = 1,
        WardCleaner = 2,
        WardSecurityGuard = 3,
        Other = 4
        // future: WardBoy = 5, Helper = 6, Pharmacist = 7, ...
    }
}
```

`HMS.Entities/Employee.cs` — add:

```csharp
public EnumEmployeeStaffType? StaffType { get; set; }
```

> Doctor `EnumEmployeeStaffType`-এ নাই কারণ Doctor entity আলাদা ([Doctor.cs](../../../HMS.Entities/Areas/ACARE/Doctor.cs)) — Employee table-এ doctor থাকে না। এই enum শুধু Employee staff (nurse, ward cleaner, ward security guard, ...) classification-এর জন্য।
>
> **Extensibility:** enum-এ নতুন value (e.g. `WardBoy`) add করলেই WardManagement UI auto সেটার জন্য নতুন assignment section render করবে — কোনো schema migration লাগবে না। শুধু enum-এ value add + (optional) seed data।

### 3.3 `WbmDoctorWardAssignment`

`HMS.Entities/Areas/WBM/WbmDoctorWardAssignment.cs` (new folder):

```csharp
using HMS.Entities.Core;
using HMS.Entities.Areas.ACARE;        // Doctor
using HMS.Entities.Areas.FACILITY;     // Ward
using System;
using System.ComponentModel.DataAnnotations;

namespace HMS.Entities.Areas.WBM
{
    public class WbmDoctorWardAssignment : AuditableEntity
    {
        public Guid WardId { get; set; }
        public Ward Ward { get; set; }

        public Guid DoctorId { get; set; }
        public Doctor Doctor { get; set; }

        [Display(Name = "Assignment Date")]
        public DateTime AssignmentDate { get; set; }   // date only — time = 00:00

        public Guid? ShiftId { get; set; }
        public Shift Shift { get; set; }

        [Display(Name = "Bed From")]
        public string BedFromLabel { get; set; }       // e.g. "101"

        [Display(Name = "Bed To")]
        public string BedToLabel { get; set; }         // e.g. "110"

        [Display(Name = "Notes")]
        public string Notes { get; set; }
    }
}
```

Table name (Fluent config in ApplicationDbContext): `wbm_doctor_ward_assignment`.

### 3.4 `WbmEmployeeWardAssignment` (generic — covers Nurse, Cleaner, Security, future-types)

```csharp
public class WbmEmployeeWardAssignment : AuditableEntity
{
    public Guid WardId { get; set; }
    public Ward Ward { get; set; }

    public Guid EmployeeId { get; set; }
    public Employee Employee { get; set; }

    [Display(Name = "Staff Type")]
    public EnumEmployeeStaffType StaffType { get; set; }   // denormalized from Employee.StaffType
                                                            // for fast per-section query

    [Display(Name = "Assignment Date")]
    public DateTime AssignmentDate { get; set; }

    public Guid? ShiftId { get; set; }
    public Shift Shift { get; set; }

    [Display(Name = "Bed From")]
    public string BedFromLabel { get; set; }

    [Display(Name = "Bed To")]
    public string BedToLabel { get; set; }

    [Display(Name = "Notes")]
    public string Notes { get; set; }
}
```

Table: `wbm_employee_ward_assignment`.

> **Why one Employee table instead of one-per-type:** enum-এ নতুন StaffType (e.g. `WardBoy`) add করলে কোনো নতুন table/migration লাগবে না — শুধু enum-এ value add + UI section iteration ই যথেষ্ট। `StaffType` column row-এ store করায় section filter (`WHERE StaffType = Nurse`) fast থাকবে।
>
> Doctor আলাদাই — `WbmDoctorWardAssignment` table এ DoctorId direct FK to [Doctor](../../../HMS.Entities/Areas/ACARE/Doctor.cs)। কোনো polymorphic merge নাই।

---

## 4. ApplicationDbContext additions

[`HMS.Repository/ApplicationDbContext.cs`](../../../HMS.Repository/ApplicationDbContext.cs) — add DbSets:

```csharp
public DbSet<WbmDoctorWardAssignment> WbmDoctorWardAssignments { get; set; }
public DbSet<WbmEmployeeWardAssignment> WbmEmployeeWardAssignments { get; set; }
```

`OnModelCreating` Fluent:

```csharp
modelBuilder.Entity<WbmDoctorWardAssignment>().ToTable("wbm_doctor_ward_assignment");
modelBuilder.Entity<WbmEmployeeWardAssignment>().ToTable("wbm_employee_ward_assignment");

modelBuilder.Entity<WbmDoctorWardAssignment>()
    .HasOne(x => x.Ward).WithMany().HasForeignKey(x => x.WardId).OnDelete(DeleteBehavior.Restrict);
modelBuilder.Entity<WbmDoctorWardAssignment>()
    .HasOne(x => x.Doctor).WithMany().HasForeignKey(x => x.DoctorId).OnDelete(DeleteBehavior.Restrict);
modelBuilder.Entity<WbmDoctorWardAssignment>()
    .HasOne(x => x.Shift).WithMany().HasForeignKey(x => x.ShiftId).OnDelete(DeleteBehavior.SetNull);

modelBuilder.Entity<WbmEmployeeWardAssignment>()
    .HasOne(x => x.Ward).WithMany().HasForeignKey(x => x.WardId).OnDelete(DeleteBehavior.Restrict);
modelBuilder.Entity<WbmEmployeeWardAssignment>()
    .HasOne(x => x.Employee).WithMany().HasForeignKey(x => x.EmployeeId).OnDelete(DeleteBehavior.Restrict);
modelBuilder.Entity<WbmEmployeeWardAssignment>()
    .HasOne(x => x.Shift).WithMany().HasForeignKey(x => x.ShiftId).OnDelete(DeleteBehavior.SetNull);
modelBuilder.Entity<WbmEmployeeWardAssignment>()
    .HasIndex(x => new { x.WardId, x.AssignmentDate, x.StaffType });   // for fast per-section query
```

> Ward Fluent untouched — DepartmentId এই lock-এ যোগ হচ্ছে না।

---

## 5. Migration

```pwsh
dotnet ef migrations add AddWbmWardAssignments --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

> Migration name থেকে `Department` শব্দ বাদ — এখন এই migration শুধু Employee.StaffType + 2টা assignment table আনবে।

Per `feedback_dotnet_ef_migrations` — কখনোই hand-roll করব না, EF tool ব্যবহার করব।

---

## 6. UI plan

### 6.1 [WardManagement/Index.cshtml](../../../HMS.Web/Areas/WBM/Views/WardManagement/Index.cshtml)

- সব hardcoded mock row delete। Model already `IList<Ward>` accept করে — `@foreach` দিয়ে real rows render।
- প্রতিটা ward row-এ একটাই button: `<button class="btn btn-sm btn-outline-primary"><i class="fas fa-users"></i> Assignments</button>` → `/WBM/WardManagement/Assignments?wardId=...` open করবে (full page, modal না — অনেক section হবে তাই)।
- AddWard modal-এর Department dropdown hardcoded **যেমন আছে তেমনই থাকবে** (এই lock-এ FK যোগ হচ্ছে না)।
- Floor dropdown hardcoded থাকতে পারে (out of scope)।

### 6.2 Assignments page layout — `Views/WardManagement/Assignments.cshtml`

Page header: Ward name, Assignment date picker (default today), Shift dropdown filter (optional)।

তারপর একটার পর একটা **section** — প্রতি section = এক staff "kind":

1. **Doctor section** (always first, hardcoded কারণ Doctor entity আলাদা):
   - Today's doctor assignments table (Shift, Doctor name, Bed range, Notes, Delete)
   - Add form: WardId(hidden), AssignmentDate, ShiftId, DoctorId (`<select>` from all active `Doctors`), BedFromLabel, BedToLabel, Notes, Save → POST `/WBM/WardManagement/AssignDoctor`

2. **Per-StaffType sections** (auto-generated by iterating `EnumEmployeeStaffType` values):

   ```razor
   @foreach (var st in Enum.GetValues<EnumEmployeeStaffType>())
   {
       <section>
           <h5>@st.ToString() Assignments</h5>
           @* today's rows for this StaffType *@
           @* add form: EmployeeId dropdown filtered by StaffType == @st, save → AssignEmployee *@
       </section>
   }
   ```

   Form (POST `/WBM/WardManagement/AssignEmployee`):
   - WardId (hidden)
   - StaffType (hidden — bound to section's enum value)
   - AssignmentDate, ShiftId
   - EmployeeId (`<select>` filtered server-side by `Employee.StaffType == @st`)
   - BedFromLabel, BedToLabel, Notes
   - Save

**Key property:** `EnumEmployeeStaffType`-এ value add করলে এই page-এ auto নতুন section আসবে; controller-এ matching Employee list এমনিতেই filter হবে (no code change)। This is what user asked for: "StaffType barle input field barbe"।

### 6.3 ~~Department dropdown source~~ **DEFERRED**

Hardcoded `<option>` list এই lock-এ untouched।

---

## 7. Controller actions to add

[`WardManagementController.cs`](../../../HMS.Web/Areas/WBM/Controllers/WardManagementController.cs) — add (after existing actions):

```csharp
[HttpGet]
public async Task<IActionResult> Assignments(Guid wardId, DateTime? date)
{
    var d = (date ?? DateTime.Today).Date;
    var ward = await _db.Wards.FirstOrDefaultAsync(w => w.Id == wardId);
    if (ward == null) return NotFound();

    ViewBag.Ward = ward;
    ViewBag.Date = d;
    ViewBag.Shifts = await _db.Shifts.Where(s => s.IsActive && !s.IsDeleted).ToListAsync();
    ViewBag.Doctors = await _db.Doctors
        .Where(x => !x.IsDeleted && x.IsActive)
        .OrderBy(x => x.FirstName).ToListAsync();

    // EmployeesByStaffType: Dictionary<EnumEmployeeStaffType, List<Employee>>
    var allStaffEmployees = await _db.Employees
        .Where(x => !x.IsDeleted && x.IsActive && x.StaffType.HasValue)
        .OrderBy(x => x.EmployeeName).ToListAsync();
    ViewBag.EmployeesByStaffType = allStaffEmployees
        .GroupBy(x => x.StaffType.Value)
        .ToDictionary(g => g.Key, g => g.ToList());

    var doctorRows = await _db.WbmDoctorWardAssignments
        .Include(x => x.Doctor).Include(x => x.Shift)
        .Where(x => x.WardId == wardId && x.AssignmentDate == d)
        .ToListAsync();
    var employeeRows = await _db.WbmEmployeeWardAssignments
        .Include(x => x.Employee).Include(x => x.Shift)
        .Where(x => x.WardId == wardId && x.AssignmentDate == d)
        .ToListAsync();

    ViewBag.DoctorAssignments = doctorRows;
    // EmployeeAssignmentsByType: Dictionary<EnumEmployeeStaffType, List<WbmEmployeeWardAssignment>>
    ViewBag.EmployeeAssignmentsByType = employeeRows
        .GroupBy(x => x.StaffType)
        .ToDictionary(g => g.Key, g => g.ToList());
    return View();   // Views/WardManagement/Assignments.cshtml
}

[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> AssignDoctor(WbmDoctorWardAssignment model) { /* validate + save + redirect */ }

[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> AssignEmployee(WbmEmployeeWardAssignment model)
{
    // server-side check: model.StaffType must equal _db.Employees.Find(model.EmployeeId).StaffType
    // (prevents tampering hidden field)
    /* validate + save + redirect */
}

[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> DeleteDoctorAssignment(Guid id, Guid wardId) { /* soft delete */ }

[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> DeleteEmployeeAssignment(Guid id, Guid wardId) { /* soft delete */ }
```

Per [feedback_no_service_in_controller](../../../C:/Users/Bappy/.claude/projects/d--Encoders-HMS/memory/feedback_no_service_in_controller.md) — কোনো service inject করা হবে না, সব `_db` দিয়ে।

---

## 8. Implementation checklist (next chat)

পরের chat-এ এই order এ কাজ হবে:

1. `HMS.Common/Enums/EnumEmployeeStaffType.cs` — new enum (Nurse, WardCleaner, WardSecurityGuard, Other)
2. `HMS.Entities/Employee.cs` — `StaffType` nullable column
3. `HMS.Entities/Areas/WBM/WbmDoctorWardAssignment.cs` — new entity (FK to Doctor)
4. `HMS.Entities/Areas/WBM/WbmEmployeeWardAssignment.cs` — new entity (FK to Employee, generic for all StaffTypes)
5. `HMS.Repository/ApplicationDbContext.cs` — DbSets + Fluent (Ward Fluent untouched)
6. `dotnet ef migrations add AddWbmWardAssignments` → review the generated `*_AddWbmWardAssignments.cs` before `database update`
7. `WardManagementController.cs` — Assignments action + 4 POST actions (AssignDoctor / AssignEmployee / DeleteDoctorAssignment / DeleteEmployeeAssignment)
8. `Views/WardManagement/Index.cshtml` — remove mock, real foreach, 1 "Assignments" button per row
9. `Views/WardManagement/Assignments.cshtml` — new view: Doctor section + per-StaffType section loop (auto from enum)
10. Manual smoke test: create ward → assign 2 doctors (overlapping bed ranges allowed) → assign 1 nurse + 1 cleaner + 1 security → add new enum value `WardBoy` in code → reload → confirm new section appears with empty list (proves extensibility)

---

## 9. Out of scope (explicitly deferred)

- **`Ward.DepartmentId` FK** — 2026-05-19 deferred per user। AddWard modal এর hardcoded Department dropdown যেমন আছে তেমনই থাকবে। আলাদা future lock-এ আসবে।
- **Admission/Emergency module integration** — user বলেছেন future। যখন admission এ patient bed pick করবে, তখন সেই bed-এর ward + shift অনুযায়ী on-duty doctor/nurse auto-suggest হবে — সেটা পরের iteration।
- **Overlap blocking** — same ward + date + shift এ bed range overlap DB level এ block নাই। শুধু UI warning হতে পারে (this iteration optional)।
- **BedAllocation page** — খালি placeholder থাকবে; এই plan-এ touch করা হবে না।
- **Real bed picker** — RoomUnit থেকে dropdown করে `BedFromLabel`/`BedToLabel` populate করা enhancement; এই lock-এ string text input রাখা হলো।
