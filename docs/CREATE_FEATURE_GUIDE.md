# HMS Developer Guide — Creating a New Feature

This guide walks through the full flow for adding a new feature to HMS — from entity design to DB migration, repository, controller, views, sidebar menu, permissions, and seeding. It follows the conventions established on the `table-rename-with-module` branch.

Use [docs/modules/_TEMPLATE.md](modules/_TEMPLATE.md) as the module-documentation template once your feature is shipped.

---

## 0. Pick the module

Every feature lives inside one of the 27 functional modules (see [docs/modules/README.md](modules/README.md)). Pick by code:

| Example feature | Module code |
|-----------------|-------------|
| New lab test type | `LIS` |
| Patient discharge summary | `PCARE` |
| Employee leave request | `HRM` |
| Purchase order approval | `SCM` |
| Appointment reminder | `ACARE` |

If no existing module fits, discuss before inventing one. Adding a module touches seed data, menus, permissions, and Area routing.

---

## 1. Create the entity

**Location:** `HMS.Entities/Areas/<MODULE>/<Entity>.cs`

**Base class:** inherit `AuditableEntity` (from `HMS.Entities.Core`) — it provides `Id`, `Created`, `CreatedBy`, `LastModified`, `LastModifiedBy`, `IsActive`, `IsDeleted`.

```csharp
using HMS.Entities.Core;

namespace HMS.Entities.Areas.LIS
{
    public class LabPanel : AuditableEntity
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public ICollection<LabTest> Tests { get; set; } = new List<LabTest>();
    }
}
```

**Rules:**
- Do NOT override `Id`, `IsActive`, etc. — `AuditableEntity` owns them. (The `CS0108` warnings scattered across PAMS/PCARE today are legacy mistakes; don't add more.)
- Use `ICollection<T>` for navigation collections, `T?` for nullable references, `string.Empty` default for non-nullable strings.
- Store enums as `int` — the DbContext already handles persistence without explicit `HasConversion`.

---

## 2. Register the entity in `ApplicationDbContext`

**File:** [HMS.Repository/ApplicationDbContext.cs](../HMS.Repository/ApplicationDbContext.cs)

Two places to edit:

### 2a. Add `DbSet<>` near the other module entities

```csharp
// LIS (Laboratory Information System)
public DbSet<LIS.LabPanel> LabPanels { get; set; }
```

### 2b. Add `ToTable("<module>_<snake_case>")` inside `OnModelCreating`

```csharp
// LIS section
builder.Entity<LIS.LabPanel>().ToTable("lis_lab_panels");
```

**Naming rule:** `<module_lowercase>_<entity_plural_snake_case>`. Examples:
- `LabPanel` → `lis_lab_panels`
- `OTRequest` → `otm_ot_requests`
- `PatientBedCharge` → `pams_patient_bed_charges`

This keeps all module tables clustered in SSMS and matches the rest of the schema (see [project_table_rename_with_module.md](../memory/project_table_rename_with_module.md) convention).

---

## 3. Create the EF migration

### If you have `dotnet ef` tools

```bash
dotnet ef migrations add Add<FeatureName> \
  --project HMS.Repository/HMS.Repository.csproj \
  --startup-project HMS.Web/HMS.Web.csproj \
  --context ApplicationDbContext
```

### If you need to write it manually (existing pattern in this repo)

Create `HMS.Repository/Migrations/<UTC_yyyyMMddHHmmss>_Add<FeatureName>.cs` following [20260420000000_RenameLisTablesWithModulePrefix.cs](../HMS.Repository/Migrations/20260420000000_RenameLisTablesWithModulePrefix.cs) as a template — use `migrationBuilder.CreateTable(...)` / `DropTable(...)`.

**Then update the snapshot:** `HMS.Repository/Migrations/ApplicationDbContextModelSnapshot.cs` MUST reflect the new table/columns/indexes, otherwise EF prints "pending model changes" warnings on startup.

### Apply to your dev DB

```bash
dotnet ef database update \
  --project HMS.Repository/HMS.Repository.csproj \
  --startup-project HMS.Web/HMS.Web.csproj \
  --context ApplicationDbContext
```

**Reversibility:** always implement `Down()`. Future-you will thank you.

---

## 4. Repository layer

**Location:** `HMS.Repository/Areas/<MODULE>/<Entity>Repository.cs`

Inherit from `Repository<T>` (generic CRUD) and add feature-specific queries.

```csharp
public interface ILabPanelRepository : IRepository<LabPanel>
{
    Task<LabPanel?> GetByCodeAsync(string code);
}

public class LabPanelRepository : Repository<LabPanel>, ILabPanelRepository
{
    public LabPanelRepository(ApplicationDbContext ctx) : base(ctx) { }

    public Task<LabPanel?> GetByCodeAsync(string code) =>
        _dbContext.Set<LabPanel>().FirstOrDefaultAsync(p => p.Code == code);
}
```

Register DI in [HMS.Web/Startup.cs](../HMS.Web/Startup.cs) or the relevant `AddServices` extension next to other `ILabRepository`-style registrations.

---

## 5. Service layer (optional but preferred)

**Location:** `HMS.Services/Areas/<MODULE>/<Entity>Service.cs`

Put business logic (validation, orchestration across repos, workflow) here. Controllers should be thin.

---

## 6. Controller

**Location:** `HMS.Web/Areas/<MODULE>/Controllers/<Entity>Controller.cs`

```csharp
[Area("LIS")]
[CustomAuthorize("lis.lab_panel.view")]
public class LabPanelController : Controller
{
    private readonly ILabPanelService _service;
    public LabPanelController(ILabPanelService s) => _service = s;

    public async Task<IActionResult> Index() => View(await _service.ListAsync());

    [HttpPost]
    [CustomAuthorize("lis.lab_panel.create")]
    public async Task<IActionResult> Create(LabPanelVm vm) { /* ... */ }
}
```

**Permission slug convention:** `<module>.<entity>.<action>` (lowercase, snake_case). Examples: `lis.lab_panel.view`, `lis.lab_panel.create`, `lis.lab_panel.edit`, `lis.lab_panel.delete`. `CustomAuthorize` reads from the RBAC tables and enforces.

---

## 7. Views

**Location:** `HMS.Web/Areas/<MODULE>/Views/<Entity>/`

Required:
- `Index.cshtml` — list
- `Create.cshtml`, `Edit.cshtml` — forms (often one shared `_Form.cshtml` partial)
- `Details.cshtml` — read-only view (optional)
- `_Delete.cshtml` — modal partial (optional)

**Layout rules** (see [feedback_design.md](../memory/feedback_design.md)):
- Use CSS classes, not inline styles.
- No `blockUI` — use the project's CSS overlay instead.
- Every page needs a breadcrumb and back button (see the 178 stub views added on 2026-04-16).

---

## 8. Register the sidebar menu

**File:** [HMS.Rbac/Services/RbacDataSeederService.cs](../HMS.Rbac/Services/RbacDataSeederService.cs)

Add your menu entry inside the matching module group so it appears in the sidebar.

```csharp
new RbacMenu {
  Title = "Lab Panels", Icon = "fa-flask",
  Uri = "/LIS/LabPanel", Permission = "lis.lab_panel.view",
  ParentId = lisGroupId, Order = 30
}
```

The menu, permissions, and role mappings are idempotent — seeder can be rerun safely.

---

## 9. Seed permissions & role assignments

Same seeder file. Add the four standard permissions (`.view`, `.create`, `.edit`, `.delete`) and grant them to the relevant roles:

```csharp
new RbacPermission { Slug = "lis.lab_panel.view",   Name = "View Lab Panels" },
new RbacPermission { Slug = "lis.lab_panel.create", Name = "Create Lab Panels" },
// ...
```

Then map to roles (usually `LabManager`, `LabTechnician`, `Admin`).

---

## 10. Module documentation

Update the per-module doc at `docs/modules/<MODULE>.md`:
- Add the new submenu to the menu tree
- List the new permission slugs
- Briefly describe the feature in "Key features & typical workflow"

If the feature spans modules, cross-link from both doc pages.

---

## 11. Tests

- **Unit:** `HMS.Tests/` — test the service layer. No DB.
- **Integration:** `HMS.Tests/Integration/` — use `RbacTestDbContext` or a real `ApplicationDbContext` against an isolated DB. Do **not** mock the database in integration tests — that's the default in this project and we've been burned before (see [feedback_design.md](../memory/feedback_design.md)).
- **E2E:** `HMS.E2ETests/` — UI happy path via Playwright when the feature has non-trivial UX.

---

## 12. Local verification before PR

```bash
# Build all projects
dotnet build HMS.sln

# Run the web app
dotnet run --project HMS.Web/HMS.Web.csproj

# In a browser:
# - Hit the new URL, confirm the breadcrumb is right
# - Create, edit, delete one record
# - Confirm the sidebar menu shows for the correct role only
# - Confirm a user WITHOUT permission gets a 403 / redirect
```

For UI changes, always verify in a browser before claiming done — type-checks and tests verify code correctness, not feature correctness.

---

## 13. Checklist before opening the PR

- [ ] Entity inherits `AuditableEntity`; no property name clashes with base class
- [ ] `ApplicationDbContext` has the `DbSet<>` AND the `ToTable("<module>_<snake>")`
- [ ] Migration created, `Up`/`Down` both implemented, `ApplicationDbContextModelSnapshot.cs` updated
- [ ] `dotnet ef database update` applied cleanly on a fresh DB and an existing DB
- [ ] Repository + service + controller registered in DI
- [ ] Views exist with breadcrumbs, no inline styles, no `blockUI`
- [ ] Permissions + menu + role grants seeded (idempotent)
- [ ] `docs/modules/<MODULE>.md` updated
- [ ] Unit & integration tests pass; browser-tested golden path
- [ ] PR body mentions: what changed, new permissions, any data migration notes

---

## Reference — table naming quick map

| Module code | Table prefix | What lives here |
|-------------|--------------|-----------------|
| ACARE       | `acare_`     | Appointments, doctors, patient registration, billing |
| ACC         | `acc_`       | Accounting (GL, journal, chart of accounts, currency) |
| GEO         | `geo_`       | BD geography (division/district/upazila/union/city) |
| HRM         | `hrm_`       | Employees, shifts, roster, branch, company |
| LIS         | `lis_`       | Lab tests, results, orders, specimens, equipment |
| PCARE       | `pcare_`     | Clinical — admissions, meds, charts, vitals, procedures |
| QUEUE       | `queue_`     | Counter queue management |
| RBAC        | `rbac_`      | Users, roles, permissions, login/password records |
| SCM         | `scm_`       | Products, warehouses, purchasing, materials |
| SYS         | `sys_`       | Audit log, attachments, notifications, menus, workflow |

Always prefix. Always snake_case. Always plural.
