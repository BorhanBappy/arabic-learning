# HMS — Hospital Management System: Full System Guide

> A single, end-to-end walkthrough of the HMS codebase: every layer, every important file, every key concept — from the moment a user types their password on `/Account/Login` to the moment an ambulance is dispatched from the Emergency module.
>
> **Audience:** New developer joining the team who needs to understand the *whole* system, not just one slice.
>
> **Project root:** `d:\Encoders\HMS`
> **Branch when written:** `feat/701-emergency-module-database`

---

## Table of Contents

1. [Stack & High-Level Architecture](#1-stack--high-level-architecture)
2. [Solution Layout — The 6 Projects](#2-solution-layout--the-6-projects)
3. [Naming & Folder Conventions](#3-naming--folder-conventions)
4. [The Entity Inheritance Chain](#4-the-entity-inheritance-chain)
5. [Database Layer — ApplicationDbContext, Configurations, Migrations](#5-database-layer)
6. [The Repository → UnitOfWork → Service → Controller Pipeline](#6-repository--unitofwork--service--controller-pipeline)
7. [Dependency Injection in Startup.cs](#7-dependency-injection-in-startupcs)
8. [Authentication — Cookie + JWT + Identity](#8-authentication--cookie--jwt--identity)
9. [Authorization — `[CustomAuthorize]` and the auth pipeline](#9-authorization--customauthorize-and-the-auth-pipeline)
10. [HMS.Rbac — The dedicated Role-Based Access Control module](#10-hmsrbac--rbac-module)
11. [The Request Pipeline (end-to-end)](#11-request-pipeline-end-to-end)
12. [Views, Razor & Layout](#12-views-razor--layout)
13. [The AJAX Call Pattern (`ajax-call.js`)](#13-ajax-call-pattern)
14. [Anti-Forgery Tokens](#14-anti-forgery-tokens)
15. [The EMERG (Emergency) Module — Deep Dive](#15-emerg-emergency-module-deep-dive)
16. [Build → Migrate → Run Recipe](#16-build--migrate--run)
17. [Module Map (PCARE, ACARE, LIS, SCM, etc.)](#17-module-map)
18. [Adding a Brand-New Feature — Step by Step](#18-adding-a-brand-new-feature)
19. [Glossary](#19-glossary)

---

## 1. Stack & High-Level Architecture

| Layer | Technology |
|---|---|
| Runtime | **.NET 8** |
| Web framework | **ASP.NET Core MVC** (Razor views) |
| ORM | **Entity Framework Core 8** |
| Database | **SQL Server** |
| Identity | **ASP.NET Core Identity** with `Guid` primary keys |
| Auth schemes | **Cookie** (browser users) + **JWT Bearer** (API clients) |
| Logging | **Serilog** |
| DI container | Built-in `IServiceCollection` + **Autofac** override |
| Front-end | jQuery + Bootstrap 5 + DataTables + SweetAlert2 |
| RBAC | Custom in-house module — `HMS.Rbac` |

The application is a classic clean-architecture monolith — UI calls **Services**, Services call **UnitOfWork**, UnitOfWork exposes **Repositories**, Repositories talk to **EF Core DbContext**, DbContext talks to **SQL Server**. Every dependency flows downward.

```
┌────────────────────────┐
│  Browser / API client  │
└──────────┬─────────────┘
           │ HTTPS
┌──────────▼─────────────────────────────────────┐
│  HMS.Web (Controllers + Razor + wwwroot/js)    │
│       AccountController, EMERG/*, PCARE/* …    │
└──────────┬─────────────────────────────────────┘
           │ DI: I<Xxx>Service
┌──────────▼─────────────────────────────────────┐
│  HMS.Services (business rules, orchestration)  │
└──────────┬─────────────────────────────────────┘
           │ DI: I<Xxx>UnitOfWork
┌──────────▼─────────────────────────────────────┐
│  HMS.Repository (UoW + per-entity repositories)│
│    + ApplicationDbContext (EF Core)            │
└──────────┬─────────────────────────────────────┘
           │ SQL
┌──────────▼─────────────────────────────────────┐
│  SQL Server                                    │
└────────────────────────────────────────────────┘

         (sideways: HMS.Rbac with its own DbContext + middleware)
         (sideways: HMS.Entities — POCO models shared by all layers)
         (sideways: HMS.Common — enums, helpers, constants)
```

---

## 2. Solution Layout — The 6 Projects

The solution lives at `d:\Encoders\HMS`. The CLAUDE.md file at the project root summarises the rules; this guide expands them.

| Project | Folder | Purpose |
|---|---|---|
| `HMS.Common` | `HMS.Common/` | Cross-cutting helpers, **Enums**, value constants, shared utilities. No EF, no AspNet — anyone can reference it. |
| `HMS.Entities` | `HMS.Entities/` | **EF Core POCOs** (entities). One folder per module under `Areas/<MOD>/`. Also holds `ApplicationUser`, `ApplicationRole`, `Core/Entity.cs`, `Core/AuditableEntity.cs`. |
| `HMS.Repository` | `HMS.Repository/` | `ApplicationDbContext`, generic `Repository<T>`, generic `UnitOfWork`, and per-entity `IXxxRepository`/`XxxRepository` + `IXxxUnitOfWork`/`XxxUnitOfWork` pairs. Holds all migrations under `Migrations/`. |
| `HMS.Services` | `HMS.Services/` | Business logic. Pairs `IXxxService`/`XxxService`. Pulls in `IXxxUnitOfWork` for data access. |
| `HMS.Rbac` | `HMS.Rbac/` | Standalone RBAC module with its **own DbContext, entities, middleware, and seed services**. Plugged in via `services.AddHmsRbac(...)` + `app.UseHmsRbac()`. |
| `HMS.Web` | `HMS.Web/` | The ASP.NET Core MVC entry-point. Holds `Startup.cs`, `Program.cs`, controllers under `Areas/<MOD>/Controllers/`, view models under `Areas/<MOD>/Models/`, Razor views under `Areas/<MOD>/Views/`, plus `wwwroot/` static assets. |

### Why are Entities / Repository / Services split?

So that:

1. The **DbContext** never leaks above `HMS.Repository`. Controllers and services never see `ApplicationDbContext` directly — they only see interfaces.
2. **Entities** can be referenced by anyone (Web, Services, Repository) without dragging in EF dependencies.
3. **Services** can be unit-tested by mocking `IXxxUnitOfWork` — no real DB required.

---

## 3. Naming & Folder Conventions

These rules are repeated through the codebase and are the fastest way to know *where* a file should live.

### Tables (SQL)

| Prefix | Module |
|---|---|
| `acare_` | Ambulatory / OPD Care (Patient registry, Doctor, Appointment) |
| `pcare_` | Patient Care / Inpatient (Prescription, Vitals, Charts) |
| `lis_` | Laboratory Information System |
| `rbac_` | Role-Based Access Control (lives in `HMS.Rbac`) |
| `scm_` | Supply Chain Management |
| `sys_` | System tables (logs, fiscal year, settings) |
| `hrm_` | HR Management |
| `acc_` | Accounting |
| `geo_` | Geo / Address (City, Country) |
| `queue_` | Queue / Token system |
| `emerg_` | **Emergency Department** — the new module |
| `pams_` | Patient Admission & Management |
| `facility_` | Beds, Rooms, Wards |

Table names are **snake_case**, e.g. `emerg_ambulance`, `pcare_prescription`.

### Folders

Every module follows the same three-folder mirror:

```
HMS.Entities/Areas/EMERG/<Entity>.cs
HMS.Repository/Areas/EMERG/<Entity>Repository.cs
HMS.Repository/Areas/EMERG/<Entity>UnitOfWork.cs
HMS.Repository/Areas/EMERG/Contracts/I<Entity>Repository.cs
HMS.Repository/Areas/EMERG/Contracts/I<Entity>UnitOfWork.cs
HMS.Repository/Configurations/EMERG/<Entity>Configuration.cs
HMS.Services/Areas/EMERG/<Entity>Service.cs
HMS.Services/Areas/EMERG/Contracts/I<Entity>Service.cs
HMS.Web/Areas/EMERG/Controllers/<Entity>Controller.cs
HMS.Web/Areas/EMERG/Models/<Entity>Model.cs            (view-model)
HMS.Web/Areas/EMERG/Views/<Entity>/Index.cshtml
HMS.Web/Areas/EMERG/Views/<Entity>/Add.cshtml
HMS.Web/Areas/EMERG/Views/<Entity>/Edit.cshtml
```

If you ever can't find a file — the path is deterministic. Search for the entity name.

---

## 4. The Entity Inheritance Chain

Every persisted object inherits from `AuditableEntity`, which inherits from `Entity`.

### `Entity` (HMS.Entities/Core/Entity.cs)

```csharp
public class Entity
{
    public Guid Id { get; set; }
    public bool IsDeleted { get; set; }
    public bool IsActive { get; set; }

    public Entity()
    {
        this.Id = Guid.NewGuid();
        this.IsDeleted = false;
        this.IsActive = true;
    }
}
```

Key points:
- **Guid primary keys everywhere** — no `int Id`. New entities get a fresh GUID in the constructor.
- **Soft-delete via `IsDeleted`** — repositories filter `!x.IsDeleted` on every list query.
- **Activation via `IsActive`** — separate from deletion; lets admins disable items without losing audit trail.

### `AuditableEntity` (HMS.Entities/Core/AuditableEntity.cs)

```csharp
public class AuditableEntity : Entity
{
    public Guid? CreatedBy { get; set; }
    public DateTime Created { get; set; }
    public Guid? LastModifiedBy { get; set; }
    public DateTime? LastModified { get; set; }

    public AuditableEntity() { Created = DateTime.Now; }
}
```

So every row carries: **who created it, when, who last modified it, when.** Services are responsible for stamping `LastModifiedBy` on update — the framework does **not** do it automatically.

### Example: `Ambulance` extends `AuditableEntity`

[Ambulance.cs](HMS.Entities/Areas/EMERG/Ambulance.cs):

```csharp
public class Ambulance : AuditableEntity
{
    [Display(Name = "Ambulance Code")]
    [Required, StringLength(20)]
    public string Code { get; set; }

    [Display(Name = "Type")]
    [Required, StringLength(10)]
    public string Type { get; set; }

    [Display(Name = "Driver")]
    public Guid? DriverEmployeeId { get; set; }

    [Display(Name = "Status")]
    [Required, StringLength(20)]
    public string Status { get; set; }

    // ... lat/long, crew, etc.
}
```

That's it — no boilerplate. Inheritance gives you `Id`, audit columns, soft-delete out of the box.

---

## 5. Database Layer

### ApplicationDbContext (HMS.Repository/ApplicationDbContext.cs)

A single mega-DbContext owns `DbSet<T>` for every module. Adding a new entity means:

1. Add the POCO under `HMS.Entities/Areas/<MOD>/`.
2. Add an `IEntityTypeConfiguration<T>` under `HMS.Repository/Configurations/<MOD>/`.
3. Add `public DbSet<T> Xxxs => Set<T>();` to `ApplicationDbContext`.
4. Run `dotnet ef migrations add <Name>`.

### Configurations (Fluent API)

The codebase prefers Fluent API for table mapping. Example: `HMS.Repository/Configurations/EMERG/AmbulanceConfiguration.cs`:

```csharp
public class AmbulanceConfiguration : IEntityTypeConfiguration<Ambulance>
{
    public void Configure(EntityTypeBuilder<Ambulance> builder)
    {
        builder.ToTable("emerg_ambulance");
        builder.HasIndex(x => x.Code).IsUnique();
        builder.Property(x => x.Code).HasMaxLength(20).IsRequired();
        // ...
    }
}
```

### Migrations

```bash
dotnet ef migrations add AddEmergAmbulanceTables --project HMS.Repository --startup-project HMS.Web
dotnet ef database update                       --project HMS.Repository --startup-project HMS.Web
```

A migration recently added under the EMERG branch: `HMS.Repository/Migrations/20260716000000_AddEmergAmbulanceTables.cs`.

**Golden rule** (recorded in CLAUDE.md):
> *"New columns on existing tables → nullable (avoid backfill failures)."*

This is enforced because old rows can't supply default values for required columns and migrations otherwise abort mid-run on big tables.

---

## 6. Repository → UnitOfWork → Service → Controller Pipeline

This is the most important pattern to understand. Every CRUD flow follows it.

### 6.1 `IRepository<T>` — the generic base

[HMS.Repository/Core/IRepository.cs](HMS.Repository/Core/IRepository.cs) defines the contract every repository implements:

```csharp
public interface IRepository<TEntity> where TEntity : Entity
{
    Task<QueryResult<TEntity>> GetAllAsync(...);       // paged/filtered
    Task<TEntity>            GetByIdAsync(Guid id, bool includeRelated = false);
    Task                     AddAsync(TEntity entity);
    Task                     UpdateAsync(TEntity entity);
    Task                     DeleteAsync(Guid id);     // soft delete (sets IsDeleted = true)
    Task                     DeleteFromDBAsync(Guid id); // hard delete
    Task<bool>               IsExistsAsync(Expression<Func<TEntity, bool>> predicate);
    // ... and more
}
```

The implementation `Repository<T>` (in the same folder) wraps `DbSet<T>` with consistent paging, sorting, soft-delete, and eager-loading.

### 6.2 Per-entity repository — `IAmbulanceRepository` / `AmbulanceRepository`

Sometimes you need a query that the generic repo doesn't expose (e.g. "give me all ambulances sorted by Code"). You add a specific method:

[AmbulanceRepository.cs](HMS.Repository/Areas/EMERG/AmbulanceRepository.cs):

```csharp
public class AmbulanceRepository : Repository<Ambulance>, IAmbulanceRepository
{
    private readonly ApplicationDbContext _dbContext;

    public AmbulanceRepository(ApplicationDbContext dbContext) : base(dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IList<Ambulance>> GetAllListAsync()
    {
        return await _dbContext.Ambulances
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.Code)
            .ToListAsync();
    }
}
```

### 6.3 UnitOfWork — `IAmbulanceUnitOfWork` / `AmbulanceUnitOfWork`

A UnitOfWork **groups one or more repositories that should commit together**, plus a `CompleteAsync()` (= `SaveChangesAsync`).

[AmbulanceUnitOfWork.cs](HMS.Repository/Areas/EMERG/AmbulanceUnitOfWork.cs):

```csharp
public class AmbulanceUnitOfWork : UnitOfWork, IAmbulanceUnitOfWork
{
    private readonly ApplicationDbContext _context;

    public AmbulanceUnitOfWork(ApplicationDbContext context) : base(context)
    {
        _context = context;
    }

    private IAmbulanceRepository _ambulanceRepository;
    public IAmbulanceRepository AmbulanceRepository
        => _ambulanceRepository ??= new AmbulanceRepository(_context);

    private IAmbulanceCallRepository _ambulanceCallRepository;
    public IAmbulanceCallRepository AmbulanceCallRepository
        => _ambulanceCallRepository ??= new AmbulanceCallRepository(_context);
}
```

Notice **two repositories share one DbContext**. That's the whole point — when you save a new `AmbulanceCall` you may also want to flip the `Ambulance.Status` — both rows must commit in the same SQL transaction.

### 6.4 Service — `IAmbulanceService` / `AmbulanceService`

[AmbulanceService.cs](HMS.Services/Areas/EMERG/AmbulanceService.cs):

```csharp
public class AmbulanceService : IAmbulanceService
{
    private readonly IAmbulanceUnitOfWork _unitOfWork;

    public AmbulanceService(IAmbulanceUnitOfWork unitOfWork) { _unitOfWork = unitOfWork; }

    public async Task<Ambulance> GetByIdAsync(Guid id)
        => await _unitOfWork.AmbulanceRepository.GetByIdAsync(id);

    public async Task<Guid> AddAsync(Ambulance entity)
    {
        await _unitOfWork.AmbulanceRepository.AddAsync(entity);
        await _unitOfWork.CompleteAsync();      // <- the SaveChanges
        return entity.Id;
    }

    public async Task<Guid> UpdateAsync(Ambulance entity)
    {
        var dbEntity = await _unitOfWork.AmbulanceRepository.GetByIdAsync(entity.Id, false);
        if (dbEntity != null)
        {
            dbEntity.Code = entity.Code;
            dbEntity.Status = entity.Status;
            dbEntity.LastModified = entity.LastModified;
            dbEntity.LastModifiedBy = entity.LastModifiedBy;
            // ... copy each field explicitly (manual mapping; no AutoMapper here)

            await _unitOfWork.AmbulanceRepository.UpdateAsync(dbEntity);
            await _unitOfWork.CompleteAsync();
        }
        return entity.Id;
    }

    public async Task<bool> MarkAtBaseAsync(Guid id, Guid? userId)
    {
        var amb = await _unitOfWork.AmbulanceRepository.GetByIdAsync(id, false);
        if (amb == null) return false;
        amb.Status = "Available";
        amb.LastModified = DateTime.Now;
        amb.LastModifiedBy = userId;
        await _unitOfWork.AmbulanceRepository.UpdateAsync(amb);
        return await _unitOfWork.CompleteAsync();
    }
}
```

Notice the **load-then-update** pattern. The service does *not* call `Update(entity)` on a brand-new POCO; it loads the row, mutates fields, then saves. That keeps EF's change-tracker happy and prevents accidental overwriting of fields the form didn't post (`Created`, `CreatedBy`, etc.).

### 6.5 Controller — `AmbulanceController`

[AmbulanceController.cs](HMS.Web/Areas/EMERG/Controllers/AmbulanceController.cs):

```csharp
[CustomAuthorize]
[Area("EMERG")]
public class AmbulanceController : Controller
{
    private readonly IAmbulanceService _ambulanceService;
    private readonly IAmbulanceCallService _callService;
    private readonly ICurrentUserService _currentUser;

    public AmbulanceController(
        IAmbulanceService ambulanceService,
        IAmbulanceCallService callService,
        ICurrentUserService currentUser, ...)
    {
        _ambulanceService = ambulanceService;
        _callService      = callService;
        _currentUser      = currentUser;
    }

    public async Task<IActionResult> Index()
    {
        var model = new AmbulancePageModel
        {
            Fleet        = await _ambulanceService.GetAllListAsync(),
            RecentCalls  = await _callService.GetRecentAsync(20),
            ActiveCalls  = await _callService.GetActiveAsync()
        };
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddAmbulance(AmbulanceModel ambulanceModel)
    {
        if (!ModelState.IsValid) { /* return error */ }
        var id = await ambulanceModel.AddAsync();
        TempData["Success"] = $"Ambulance {ambulanceModel.Code} added.";
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    public async Task<JsonResult> GetAmbulanceById(Guid id)
    {
        var a = await Task.Run(() => new AmbulanceModel(id));
        return Json(new { id = a.Id, code = a.Code, /* ... */ });
    }
}
```

A couple of quirks worth knowing:

- Many controllers use **view-models that internally call services** (`new AmbulanceModel(id)` loads via DI through a static lifetime scope), not direct service calls in the controller. That keeps the controller razor-thin but makes the view-model the actual orchestration layer.
- `[CustomAuthorize]` is the project's standard auth guard — see §9.
- `[Area("EMERG")]` routes the controller under `/EMERG/Ambulance/...`.

---

## 7. Dependency Injection in Startup.cs

`HMS.Web/Startup.cs` is ~810 lines of `services.AddTransient<IXxxRepository, XxxRepository>()` triples plus the cross-cutting wiring. The bulk pattern looks like this (one block per entity):

```csharp
services.AddTransient<IAmbulanceRepository,  AmbulanceRepository>();
services.AddTransient<IAmbulanceUnitOfWork,  AmbulanceUnitOfWork>();
services.AddTransient<IAmbulanceService,     AmbulanceService>();
```

**Every new entity needs all three lines added.** Forgetting one yields a runtime `Unable to resolve service` exception when its controller is hit.

Cross-cutting registrations near the top:

```csharp
services.AddScoped<IAuthorizationHandler, PermissionAuthorizationHandler>();
services.AddScoped<ICurrentUserService, CurrentUserService>();
services.AddTransient(typeof(IRepository<>), typeof(Repository<>));   // generic repo
services.AddTransient<IUnitOfWork, UnitOfWork>();
services.AddScoped<IDateTime, DateTimeService>();
services.AddHttpContextAccessor();
services.AddControllersWithViews(options =>
{
    options.Filters.Add(new AuthorizeFilter());      // global auth filter
}).AddRazorRuntimeCompilation();
```

The RBAC module is plugged in via two calls:

```csharp
services.AddHmsRbac(options =>
{
    options.CheckRoutePermission = true;
    options.AdministratorRoleSlug = "SuperAdmin";
    options.ExemptPaths = new List<string>
    {
        "Account/Login", "Account/Logout",
        "Identity/Account/Login", "Identity/Account/Logout",
        "Identity/Account/AccessDenied"
    };
    options.OperationLog.Enable = true;
    options.OperationLog.ExceptPaths = new List<string> { /* ... */ };
});
services.AddHmsRbacDbContext(Configuration.GetConnectionString("HMSConnStr")!);
services.AddScoped<IRbacUserContext, HmsRbacUserContext>();
```

The DbContext and Identity:

```csharp
services.AddDbContext<ApplicationDbContext>(options =>
   options.UseSqlServer(Configuration.GetConnectionString("HMSConnStr"),
       b => b.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName))
       .EnableSensitiveDataLogging(false),
   ServiceLifetime.Transient, ServiceLifetime.Transient);

services.AddTransient<IApplicationDbContext, ApplicationDbContext>();

services.AddDefaultIdentity<ApplicationUser>()
   .AddRoles<ApplicationRole>()
   .AddEntityFrameworkStores<ApplicationDbContext>()
   .AddClaimsPrincipalFactory<ApplicationClaimsPrincipalFactory>();
```

---

## 8. Authentication — Cookie + JWT + Identity

### 8.1 The user model — `ApplicationUser`

[ApplicationUser.cs](HMS.Entities/ApplicationUser.cs):

```csharp
public class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; }
    public string ImageUrl { get; set; }
    public string LastPassword { get; set; }
    public DateTime? LastPassChangeDate { get; set; }
    public int PasswordChangedCount { get; set; }
    public ApplicationUserStatus Status { get; set; }

    public Guid? CreatedBy { get; set; }
    public DateTime Created { get; set; }
    public Guid? LastModifiedBy { get; set; }
    public DateTime? LastModified { get; set; }
    public bool IsActive { get; set; }
    public bool IsDeleted { get; set; }
    public IList<ApplicationUserRole> UserRoles { get; set; }
}
```

It extends `IdentityUser<Guid>` so every Identity table (`AspNetUsers`, `AspNetRoles`, `AspNetUserRoles`, …) gets a Guid PK.

### 8.2 The login flow

[AccountController.cs](HMS.Web/Controllers/AccountController.cs):

```csharp
[AllowAnonymous]
public class AccountController : Controller
{
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly UserManager<ApplicationUser> _userManager;

    [HttpGet]
    public async Task<IActionResult> Login(string returnUrl = null)
    {
        await HttpContext.SignOutAsync(IdentityConstants.ExternalScheme);
        ViewData["ReturnUrl"] = returnUrl;
        return View();
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginInputModel model, string returnUrl = null)
    {
        if (!ModelState.IsValid) return View(model);

        var result = await _signInManager.PasswordSignInAsync(
            model.UserName, model.Password, model.RememberMe, lockoutOnFailure: false);

        if (result.Succeeded)
        {
            var user = await _userManager.FindByNameAsync(model.UserName);
            if (user != null && await _userManager.IsInRoleAsync(user, "Doctor"))
            {
                var doctor = await _doctorRegistrationService.GetByApplicationUserIdAsync(user.Id);
                if (doctor != null)
                    return LocalRedirect($"/PCARE/Consultation/DoctorConsultation?DoctorId={doctor.Id}");
            }
            return LocalRedirect(returnUrl);
        }

        if (result.IsLockedOut) { /* locked-out error */ }

        ModelState.AddModelError(string.Empty, "Invalid username or password.");
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return RedirectToAction("Login");
    }
}
```

What actually happens on a successful login:

1. `SignInManager.PasswordSignInAsync` hashes the password and compares it against the `AspNetUsers.PasswordHash` row.
2. On success, Identity issues an **auth cookie** signed with the data-protection key.
3. Doctors get redirected to their consultation page; everyone else gets the configured landing page.

### 8.3 Cookie configuration

Startup.cs (lines ~711):

```csharp
services.ConfigureApplicationCookie(options =>
{
    options.LoginPath          = "/Account/Login";
    options.LogoutPath         = "/Account/Logout";
    options.AccessDeniedPath   = "/Identity/Account/AccessDenied";
    options.SlidingExpiration  = true;
    options.ExpireTimeSpan     = TimeSpan.FromHours(8);
    options.Cookie.HttpOnly    = true;
    options.Cookie.IsEssential = true;
    options.Cookie.MaxAge      = null;    // session cookie (no browser-persist)
    options.Events.OnSigningIn = ctx =>
    {
        ctx.Properties.IsPersistent = false;
        ctx.Properties.ExpiresUtc   = DateTimeOffset.UtcNow.AddHours(8);
        return Task.CompletedTask;
    };
});
```

Highlights:
- **8-hour sliding window** — the cookie refreshes as long as the user is active.
- **Session-only** — even if the user checks "Remember me", the cookie is wiped when the browser closes (`OnSigningIn` forces `IsPersistent = false`). That's a deliberate hospital policy choice.
- **HttpOnly** — JS can't read the auth cookie.

### 8.4 JWT for API clients (dual-auth)

Right after the cookie config:

```csharp
services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = IdentityConstants.ApplicationScheme;
    options.DefaultChallengeScheme    = IdentityConstants.ApplicationScheme;
    options.DefaultSignInScheme       = IdentityConstants.ApplicationScheme;
})
.AddJwtBearer(x =>
{
    x.RequireHttpsMetadata = false;
    x.SaveToken            = true;
    x.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey         = new SymmetricSecurityKey(key),
        ValidateIssuer           = false,
        ValidateAudience         = false,
    };
});
```

Two schemes live side-by-side:
- **Cookie** is the default — used by Razor pages and AJAX from the browser.
- **JWT** is available for clients that send `Authorization: Bearer <token>`.

This pattern is referred to in the codebase as **"dual authentication"** (see comment "configure dual authentication").

### 8.5 Identity password policy (Startup.cs ~732)

```csharp
services.Configure<IdentityOptions>(options =>
{
    options.Password.RequireDigit              = false;
    options.Password.RequireLowercase          = false;
    options.Password.RequireNonAlphanumeric    = false;
    options.Password.RequireUppercase          = false;
    options.Password.RequiredLength            = 5;
    options.Password.RequiredUniqueChars       = 0;
    options.SignIn.RequireConfirmedAccount     = false;
    options.SignIn.RequireConfirmedEmail       = false;
});
```

Minimal policy — defaulted for internal hospital users. Sign-in does **not** require email confirmation.

---

## 9. Authorization — `[CustomAuthorize]` and the auth pipeline

Almost every controller in the app sits above a single attribute: `[CustomAuthorize]`.

[CustomAuthorizeAttribute.cs](HMS.Web/Core/CustomAuthorizeAttribute.cs):

```csharp
public class CustomAuthorizeAttribute : AuthorizeAttribute, IAsyncAuthorizationFilter
{
    public Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var user = context.HttpContext.User;

        if (user == null || !user.Identity!.IsAuthenticated)
            context.Result = new ChallengeResult();   // bounces to /Account/Login

        return Task.CompletedTask;
    }
}
```

It does *only one thing*: requires authentication. **It does not check permissions.** That is intentional — permission checks are handled centrally by `RbacPermissionMiddleware` (§10) so individual controllers don't need to be peppered with `[Authorize(Policy = "...")]` annotations.

### Two layers of authorization

| Layer | Component | Responsibility |
|---|---|---|
| 1. **AuthN** (are you logged in?) | `[CustomAuthorize]` + cookie/JWT middleware | Reject anonymous requests |
| 2. **AuthZ** (are you allowed *this* page?) | `RbacPermissionMiddleware` | Reject requests whose route the user's role can't access |
| 3. **Slug-level AuthZ** (within an action) | `RbacAuthorizationHandler` + `[Authorize(Policy = "Rbac.xxx")]` | Optional fine-grained checks on specific permission slugs |

---

## 10. HMS.Rbac — RBAC Module

`HMS.Rbac` is a standalone library project. It plugs into HMS.Web through two extension calls (see §7).

### 10.1 Entities

Six small tables under the `rbac_*` prefix:

| Table | Purpose |
|---|---|
| `RbacPermission` | A *named* permission: `Name`, `Slug`, optional `HttpMethod`, optional `HttpPath` |
| `RbacRolePermission` | Many-to-many between Identity Roles (Guid) and permissions |
| `RbacUserPermission` | Per-user direct grant (rare — used for overrides) |
| `RbacMenu` | Sidebar menu items (links + icons) |
| `RbacMenuRole` | Which roles see which menu items |
| `RbacOperationLog` | Audit log of every non-exempt request |

[RbacPermission.cs](HMS.Rbac/Entities/RbacPermission.cs):

```csharp
public class RbacPermission
{
    public Guid Id { get; set; }
    [Required, MaxLength(50)] public string Name { get; set; } = string.Empty;
    [Required, MaxLength(50)] public string Slug { get; set; } = string.Empty;
    [MaxLength(255)]         public string? HttpMethod { get; set; }
    public string?           HttpPath { get; set; }
    public bool              IsActive { get; set; } = true;
    public DateTime          Created { get; set; } = DateTime.UtcNow;
    public DateTime?         LastModified { get; set; }
    public ICollection<RbacRolePermission> RolePermissions { get; set; } = new List<RbacRolePermission>();
}
```

A permission can carry:

- A **Slug** (logical name), e.g. `"Ambulance.Dispatch"`. Used by `[Authorize(Policy = "Rbac.Ambulance.Dispatch")]`.
- A **HttpPath** (URL pattern), e.g. `"EMERG/Ambulance*"`. Used by the middleware to gate routes.
- A **HttpMethod** filter, e.g. `"POST"`, or comma-separated `"GET,POST"`.
- The wildcard `*` in `Slug` grants everything (admin escape hatch).

### 10.2 Route-level enforcement — `RbacPermissionMiddleware`

[RbacPermissionMiddleware.cs](HMS.Rbac/Middleware/RbacPermissionMiddleware.cs):

```csharp
public async Task InvokeAsync(HttpContext context, IRbacUserContext userContext, IRbacPermissionService permissionService)
{
    if (!_options.CheckRoutePermission) { await _next(context); return; }

    var identity = context.User.Identity;
    if (identity == null || !identity.IsAuthenticated) { await _next(context); return; }

    var requestPath = context.Request.Path.Value ?? "/";

    if (IsExemptPath(requestPath)) { await _next(context); return; }

    if (await userContext.IsAdministratorAsync()) { await _next(context); return; }

    var roleIds       = await userContext.GetUserRoleIdsAsync();
    var requestMethod = context.Request.Method;
    var userId        = userContext.GetUserId();

    var hasPermission = await permissionService.HasPermissionAsync(
        roleIds, requestPath, requestMethod, userId);
    if (!hasPermission)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }

    await _next(context);
}
```

Logic:
1. If RBAC is disabled, skip.
2. If unauthenticated, skip — the auth pipeline will handle it.
3. If the path is on the exempt list (e.g. `Account/Login`), let it through.
4. If the user is in the `SuperAdmin` role, let it through.
5. Otherwise, **resolve all role IDs**, ask `RbacPermissionService.HasPermissionAsync(...)`, and either pass or return **403 Forbidden**.

### 10.3 Slug-level enforcement — Policy Provider

For actions you want to gate *individually* (beyond the URL pattern), you can write:

```csharp
[Authorize(Policy = "Rbac.Ambulance.Dispatch")]
public async Task<IActionResult> AddDispatch(...) { ... }
```

[RbacPolicyProvider.cs](HMS.Rbac/Authorization/RbacPolicyProvider.cs):

```csharp
public Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
{
    if (policyName.StartsWith("Rbac.", StringComparison.OrdinalIgnoreCase) ||
        policyName.StartsWith("Permissions", StringComparison.OrdinalIgnoreCase))
    {
        var policy = new AuthorizationPolicyBuilder();
        policy.AddRequirements(new RbacRequirement(policyName));
        return Task.FromResult<AuthorizationPolicy?>(policy.Build());
    }
    return _fallback.GetPolicyAsync(policyName);
}
```

Any policy name starting with `Rbac.` is intercepted and converted into a `RbacRequirement`. Then [RbacAuthorizationHandler.cs](HMS.Rbac/Authorization/RbacAuthorizationHandler.cs) decides:

```csharp
protected override async Task HandleRequirementAsync(
    AuthorizationHandlerContext context, RbacRequirement requirement)
{
    if (context.User?.Identity == null || !context.User.Identity.IsAuthenticated) return;

    if (await _userContext.IsAdministratorAsync())
    {
        context.Succeed(requirement);
        return;
    }

    var roleIds = await _userContext.GetUserRoleIdsAsync();

    if (await _permissionService.UserCanAsync(roleIds, requirement.Permission))
        context.Succeed(requirement);
}
```

### 10.4 The permission lookup itself

[RbacPermissionService.cs](HMS.Rbac/Services/RbacPermissionService.cs) `HasPermissionAsync`:

```csharp
public async Task<bool> HasPermissionAsync(
    IEnumerable<Guid> roleIds, string requestPath, string requestMethod, Guid? userId = null)
{
    var permissions = await GetPermissionsForRolesAsync(roleIds);

    if (userId.HasValue)
    {
        var directPermissions = await GetDirectPermissionsAsync(userId.Value);
        permissions = permissions.Union(directPermissions).Distinct().ToList();
    }

    foreach (var permission in permissions)
        if (ShouldPassThrough(permission, requestPath, requestMethod))
            return true;

    return false;
}
```

And `ShouldPassThrough` parses each permission's `HttpPath` (which may be a multi-line string of `METHOD:path*` entries), comparing each line against the inbound request. `MatchPath` supports trailing-wildcard matching:

```csharp
internal static bool MatchPath(string pattern, string path)
{
    if (pattern == "*") return true;
    if (pattern.EndsWith('*'))
    {
        var prefix = pattern.TrimEnd('*', '/');
        return path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase);
    }
    return string.Equals(pattern, path, StringComparison.OrdinalIgnoreCase);
}
```

So a permission with `HttpPath = "EMERG/Ambulance*"` and `HttpMethod = "GET,POST"` grants access to the entire Ambulance controller for both verbs.

### 10.5 Bootstrapping — `AddHmsRbac`

[RbacServiceCollectionExtensions.cs](HMS.Rbac/Extensions/RbacServiceCollectionExtensions.cs):

```csharp
public static IServiceCollection AddHmsRbac(
    this IServiceCollection services, Action<RbacOptions>? configureOptions = null)
{
    services.Configure(configureOptions ?? (_ => { }));

    services.AddScoped<IRbacPermissionService,        RbacPermissionService>();
    services.AddScoped<IRbacMenuService,              RbacMenuService>();
    services.AddScoped<IRbacOperationLogService,      RbacOperationLogService>();
    services.AddScoped<IRbacRolePermissionService,    RbacRolePermissionService>();
    services.AddScoped<IRbacUserPermissionService,    RbacUserPermissionService>();
    services.AddScoped<RbacDataMigrationService>();
    services.AddScoped<IRbacDataSeederService,        RbacDataSeederService>();

    services.AddHostedService<RbacSchemaHostedService>();
    services.AddHostedService<RbacSeederHostedService>();

    services.AddScoped   <IAuthorizationHandler,       RbacAuthorizationHandler>();
    services.AddSingleton<IAuthorizationPolicyProvider, RbacPolicyProvider>();

    return services;
}
```

And the activation:

```csharp
app.UseAuthentication();
app.UseAuthorization();
app.UseHmsRbac();        // <- inserts RbacPermissionMiddleware + OperationLogMiddleware
```

`UseHmsRbac()` plugs in **two middlewares**:
- `RbacPermissionMiddleware` — gatekeeps every request.
- `RbacOperationLogMiddleware` — writes a row to `RbacOperationLog` for non-exempt requests.

The hosted services (`RbacSchemaHostedService`, `RbacSeederHostedService`) seed the `rbac_*` tables on startup if they're empty.

---

## 11. Request Pipeline (end-to-end)

Putting §6-§10 together, here is what happens when a logged-in user clicks **"Dispatch Ambulance"**:

```
1. Browser → POST /EMERG/Ambulance/AddDispatch  (with cookie + anti-forgery token)
   │
2. Kestrel → ASP.NET Core middleware chain:
   ├── UseHttpsRedirection
   ├── UseStaticFiles (skipped — not a /lib/ path)
   ├── UseRouting
   ├── UseAuthentication           ← reads cookie, builds ClaimsPrincipal
   ├── UseAuthorization            ← runs global [AuthorizeFilter]
   ├── UseHmsRbac:
   │     ├── RbacPermissionMiddleware       ← checks user has access to "EMERG/Ambulance*"
   │     └── RbacOperationLogMiddleware     ← logs the request (after _next returns)
   └── UseEndpoints                ← matches the Areas route pattern
   │
3. MVC pipeline:
   ├── [CustomAuthorize] filter   ← ensures user.Identity.IsAuthenticated
   ├── [ValidateAntiForgeryToken] ← rejects requests missing the token
   ├── Model binding              ← AmbulanceCallModel from form fields
   ├── ClearModelStateForOptionalDispatchFields()  ← controller helper
   ├── ModelState validation
   └── Action body:
         var id = await callModel.AddAsync();
   │
4. Service / UoW chain:
   AmbulanceCallModel.AddAsync()
     → IAmbulanceCallService.AddAsync(entity)
       → IAmbulanceUnitOfWork.AmbulanceCallRepository.AddAsync(entity)
         → ApplicationDbContext.AmbulanceCalls.Add(entity)
       → IAmbulanceUnitOfWork.CompleteAsync()
         → DbContext.SaveChangesAsync()   ← INSERT INTO emerg_ambulance_call (…)
   │
5. Controller returns RedirectToAction("Index"), browser GETs /EMERG/Ambulance.
```

Every layer in this stack is **interchangeable through DI** — the only concrete class the controller knows about is `Controller` itself.

---

## 12. Views, Razor & Layout

### 12.1 The `_ViewStart` / `_ViewImports` pair

Every Area has its own:

```
HMS.Web/Areas/EMERG/Views/_ViewImports.cshtml
HMS.Web/Areas/EMERG/Views/_ViewStart.cshtml
```

`_ViewStart` sets the layout (`Layout = "~/Views/Shared/_Layout.cshtml";`), and `_ViewImports` adds default `@using` and `@addTagHelper` directives.

### 12.2 A typical Index view

[Views/TriageCategory/Index.cshtml](HMS.Web/Areas/EMERG/Views/TriageCategory/Index.cshtml):

```cshtml
@using HMS.Web.Areas.EMERG.Models
@model TriageCategoryModel
@{ ViewData["Title"] = "Triage Category"; var sl = 1; }

<div class="app-content content">
  <div class="content-wrapper">
    <div class="content-body">
      @if (TempData["SuccessNotify"] != null)
      { <div class="alert alert-success">…@TempData["SuccessNotify"]</div> }

      <div class="card">
        <div class="card-header">
          <h4><i class="fa fa-clipboard"></i> TriageCategory List</h4>
          <a href="@Url.Action("Add","TriageCategory", new { area = "EMERG" })"
             class="btn btn-sm btn-success"><i class="fa fa-plus"></i> New</a>
        </div>
        <div class="card-body">
          <table id="containerTable" class="table table-bordered">
            <thead><tr><th>Sl</th><th>Name</th><th>Color</th><th>Time</th><th>Action</th></tr></thead>
            <tbody>
            @foreach (var item in Model.TriageCategoryList) {
              <tr>
                <td>@sl</td>
                <td>@item.Name</td>
                <td><span style="background-color:@item.Color">…</span></td>
                <td>@item.TimeToTreat @item.TimeUnit</td>
                <td>
                  <a asp-action="Edit" asp-route-id="@item.Id"
                     class="text-primary"><i class="fa fa-pencil"></i></a>
                  <a href="#" onclick="deleteTriageCategory('@item.Id'); return false;"
                     class="text-danger"><i class="fa fa-trash"></i></a>
                </td>
              </tr>
              sl++;
            }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</div>

@section Styles {
    <partial name="~/Bundle/_SweetAlertScriptsPartial.cshtml" />
    <script src="~/js/ajax-call.js"></script>
    <link href="~/lib/datatables/css/dataTables.bootstrap5.min.css" rel="stylesheet" />
}

@section Scripts {
    <script src="~/lib/datatables/js/dataTables.bootstrap5.js"></script>
    <script src="~/lib/datatables/js/jquery.dataTables.min.js"></script>
    <script>
        $(document).ready(function () {
            $('#containerTable').dataTable({ paging: true, pageLength: 7 });
        });

        function deleteTriageCategory(id) {
            if (!confirm('Are you sure?')) return;
            $.post('@Url.Action("Delete", "TriageCategory", new { area = "EMERG" })',
                   { id: id })
             .done(function (ok) { if (ok) location.reload(); });
        }
    </script>
}
```

Recurring patterns to memorise:

1. **`@Url.Action(...)` builds URLs** that respect Areas. Always pass `new { area = "EMERG" }` when crossing area boundaries.
2. **DataTables is initialised in `@section Scripts`** with `paging` + small `pageLength`.
3. **TempData carries flash messages** (`SuccessNotify`, `Error`) across the post-redirect-get pattern.
4. **SweetAlert** is bundled via `_SweetAlertScriptsPartial.cshtml` — controllers can return `Json(...)` and the front-end script reads `response.ok / .message / .url` to show a popup.

### 12.3 Modal-driven CRUD (the Emergency module's choice)

The newer EMERG screens use **Bootstrap modals + AJAX** rather than separate Add/Edit pages. The `_AmbulanceModal.cshtml` partial contains a hidden Bootstrap modal that the Index view's JS opens for both "Add" and "Edit" flows.

---

## 13. AJAX Call Pattern

Two flavours of AJAX show up across the codebase.

### 13.1 The `ajaxCall()` helper

[wwwroot/js/ajax-call.js](HMS.Web/wwwroot/js/ajax-call.js):

```js
function ajaxCall(url, paramData, callback, method, obj, blockI = false) {
    method = method == null ? "POST" : method;
    if (blockI) blockUI();
    $.ajax({
        type: method,
        url: url,
        data: paramData,
        dataType: "json",
        success: function (response) {
            if      (callback == 'renderDeleteItem')              renderDeleteItem(response);
            else if (callback == 'renderActiveInactiveItem')      renderActiveInactiveItem(response);
            else if (callback == 'renderResetPassword')           renderResetPassword(response);
            else if (callback == 'renderDeleteProduct')           renderDeleteProduct(response);
            // ... ~100 more dispatch entries
        }
    });
}
```

It is a **giant switch on callback name** — controller actions return JSON (`{ ok: true, message: "..." }` etc.) and the page-specific `renderXxx()` function (defined elsewhere in `ajax-call.js`) shows a SweetAlert and reloads.

This works because the helper centralises:
- spinner display (`blockI` toggles `blockUI()`),
- consistent `dataType: "json"`,
- error handling (silent failures bubble up as no callback fire).

**When to use it:** when you have a simple "click → POST → server returns ok/message → show alert → reload" flow.

### 13.2 Inline `$.post / $.getJSON` (used in EMERG)

The newer EMERG views write inline jQuery directly — clearer when the response shape is unique to that page. Examples from [Ambulance/Index.cshtml](HMS.Web/Areas/EMERG/Views/Ambulance/Index.cshtml):

```js
// 1. Load record into edit modal
function editAmbulance(id) {
    var url = '@Url.Action("GetAmbulanceById", "Ambulance", new { area = "EMERG" })';
    $.post(url, { id: id }, function (a) {
        $('#AmbulanceForm').attr('action', '@Url.Action("EditAmbulance", "Ambulance")');
        $('#Ambulance_Id').val(a.id);
        $('#Ambulance_Code').val(a.code);
        // ...
        new bootstrap.Modal(document.getElementById('ambulanceModal')).show();
    });
}

// 2. Patient autocomplete with debounce, in-flight cancel, and cache
var timer = null, inflight = null, cache = {};
$('#Call_PatientSearch').on('input', function () {
    var term = $(this).val().trim();
    if (timer) clearTimeout(timer);
    if (inflight) { inflight.abort(); inflight = null; }
    if (term.length < 3) { $('#Call_PatientResults').hide().empty(); return; }

    if (cache[term]) { renderResults(term, cache[term]); return; }

    timer = setTimeout(function () {
        inflight = $.getJSON('/PAMS/RegisterPatient/Search', { term: term }, function (data) {
            cache[term] = data || [];
            renderResults(term, cache[term]);
        }).always(function () { inflight = null; });
    }, 200);
});

// 3. Fire-and-forget transition (Notify ED)
function notifyEd(id) {
    $.post('@Url.Action("NotifyEd", "Ambulance")', { id: id }, function (ok) {
        if (ok) {
            Swal.fire({ icon: 'success', title: 'ED notified',
                        timer: 1500, showConfirmButton: false });
            setTimeout(function () { location.reload(); }, 800);
        }
    });
}
```

Patterns worth lifting whole:

- **Debounce + abort + cache** for autocomplete. Type fast, no thundering herd.
- **`@Url.Action(...)` injected into JS strings** to keep URLs route-correct.
- **`location.reload()` after a transition** — pages stay simple, no client-side state to keep in sync.

### 13.3 Controller-side JSON contract

On the server, AJAX endpoints return one of two shapes:

```csharp
// Simple boolean
[HttpPost]
public async Task<IActionResult> Delete(Guid id)
{
    var ok = await new TriageCategoryModel().DeleteAsync(id);
    return Json(ok);
}

// Object literal
[HttpPost]
public async Task<JsonResult> GetAmbulanceById(Guid id)
{
    var a = await Task.Run(() => new AmbulanceModel(id));
    return Json(new { id = a.Id, code = a.Code, type = a.Type, /* ... */ });
}
```

`Json(...)` serialises via `System.Text.Json`. Property names are camelCased by default — that's why the JS reads `a.code` and not `a.Code`.

---

## 14. Anti-Forgery Tokens

ASP.NET Core MVC's anti-forgery system is on by default. Two pieces matter:

1. **Forms** automatically include `<input name="__RequestVerificationToken" />` (the tag helpers handle this).
2. **Controllers mark the action** with `[ValidateAntiForgeryToken]`:

```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> AddDispatch(AmbulanceCallModel callModel) { ... }
```

For **AJAX posts** that bypass `<form>`, the JS must read the token from the page and include it. The convention in this codebase: include a `@Html.AntiForgeryToken()` somewhere on the page, then in JS:

```js
var token = $('input[name="__RequestVerificationToken"]').val();
$.post(url, { id: id, __RequestVerificationToken: token }, ...);
```

Many of the simple JSON-returning endpoints (`GetAmbulanceById`, `Delete`) **omit `[ValidateAntiForgeryToken]`** — those are GETs in disguise (read-only) and the team accepted the risk. Anything that *writes* should have the attribute.

---

## 15. EMERG (Emergency) Module — Deep Dive

The Emergency Department module is the newest area (branch `feat/701-emergency-module-database`). It's the cleanest example of the full pattern in this codebase. Let's walk through it.

### 15.1 Entities

Under `HMS.Entities/Areas/EMERG/`:

| Entity | Table | Responsibility |
|---|---|---|
| `TriageCategory` | `emerg_triage_category` | Lookup (Red/Orange/Yellow/Green) with `TimeToTreat` SLA |
| `TriageVital` | `emerg_triage_vital` | Lookup for vital-sign names |
| `TriageAssessment` | `emerg_triage_assessment` | One per patient — ESI level, vitals snapshot, score |
| `Bay` | `emerg_bay` | A physical bed/cot in the ED with `Status` (Available, Occupied, Cleaning) |
| `BayAssignment` | `emerg_bay_assignment` | History of which patient was in which bay when |
| `EmergencyArrival` | `emerg_emergency_arrival` | The "arrival event" — walk-in / ambulance / referral |
| `EmergencyPatient` | `emerg_emergency_patient` | The live patient record while in the ED (state machine) |
| `Ambulance` | `emerg_ambulance` | Vehicle + driver + lat/long |
| `AmbulanceCall` | `emerg_ambulance_call` | A dispatch event with response-time metrics |
| `EmergencyAdmit` | `emerg_emergency_admit` | Hand-off to inpatient (PAMS) |
| `EdOrder` | `emerg_ed_order` | Lab / radiology / procedure orders made by the ED doctor |
| `EdReassessment` | `emerg_ed_reassessment` | Periodic patient re-assessments |
| `EdDisposition` | `emerg_ed_disposition` | Final outcome — Admit / Discharge / LAMA / Transfer |
| `CodeBlue` / `CodeBlueEvent` | `emerg_code_blue*` | Resuscitation alerts |
| `MassCasualty` | `emerg_mass_casualty` | Disaster mode tracking |

The **state machine** lives on `EmergencyPatient.CurrentState`:

```
ARRIVED → TRIAGED → WAITING → IN_BAY → UNDER_TREATMENT →
    OBSERVATION → DISPOSITION_PENDING → ADMITTED|DISCHARGED|LAMA|EXPIRED
```

[EmergencyPatient.cs](HMS.Entities/Areas/EMERG/EmergencyPatient.cs) lines 75-79 document this with a comment.

### 15.2 Ambulance.cs — annotated

```csharp
public class Ambulance : AuditableEntity
{
    [Display(Name = "Ambulance Code")]
    [Required, StringLength(20)]
    public string Code { get; set; }       // unique, e.g. "AMB-001"

    [Display(Name = "Registration #")]
    [StringLength(30)]
    public string RegistrationNumber { get; set; }   // vehicle plate

    [Display(Name = "Type")]
    [Required, StringLength(10)]
    public string Type { get; set; }       // ALS / BLS / CCT

    [Display(Name = "Driver")]
    public Guid? DriverEmployeeId { get; set; }       // optional FK to HRM Employee

    [Display(Name = "Driver")]
    [StringLength(100)] public string DriverName { get; set; }   // denormalised label

    [Display(Name = "Driver Phone")] [StringLength(20)] public string DriverPhone { get; set; }
    [Display(Name = "Driver Age")]   [Range(18,100)]    public int? DriverAge   { get; set; }
    [Display(Name = "Crew")]         [StringLength(200)] public string Crew     { get; set; }

    [Display(Name = "Status")]
    [Required, StringLength(20)]
    public string Status { get; set; }     // Available, Dispatched, Inbound, Returning, Maintenance

    [Display(Name = "Current Location")]
    [StringLength(150)] public string CurrentLocation { get; set; }

    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
}
```

Two design choices to note:

1. **Denormalised driver fields** (`DriverName`, `DriverPhone`, `DriverAge`) live on `Ambulance` so a dispatch row can be filled in without forcing the user to register the driver in HRM first. `DriverEmployeeId` is *optional* and only set when the driver *is* a registered employee.
2. **`Status` is a free-string** rather than an enum, so seed data and ad-hoc states (e.g. "Recall") don't require code changes.

### 15.3 AmbulanceCall.cs — the dispatch event

Two timeline pairs:

- `CallTime` + `OnSceneTime` + `EdArrivedTime` → real-world clocks for KPI reporting.
- `DispatchedAt` + `DispatchedByUserId` → audit trail of who pushed the button.

Two status enums:

- `Status` — call lifecycle: `Dispatched | Inbound | Arrived | Cancelled`.
- `Outcome` — final categorical: `InTransit | TransportedToED | DeadOnScene | RefusedTransport | Cancelled`.

(The comment in the file explicitly notes "Status is distinct from Outcome".)

The pre-arrival path:

```
AmbulanceCall.EdNotified = true
                 │
                 ▼
EmergencyArrival is created (linked via EmergencyArrivalId)
                 │
                 ▼
EmergencyPatient row is inserted with CurrentState = "ARRIVED"
                 │
                 ▼
… normal triage flow continues
```

### 15.4 The Controller — `AmbulanceController`

`HMS.Web/Areas/EMERG/Controllers/AmbulanceController.cs` exposes:

| Action | Verb | Purpose |
|---|---|---|
| `Index()` | GET | Render the dashboard (Fleet + Active calls + Recent calls) |
| `AddAmbulance(AmbulanceModel)` | POST | Create vehicle |
| `EditAmbulance(AmbulanceModel)` | POST | Update vehicle |
| `DeleteAmbulance(Guid)` | POST | Soft-delete vehicle |
| `GetAmbulanceById(Guid)` | POST | JSON for the edit modal |
| `IsCodeExists(string, string)` | GET | jQuery Validate remote check |
| `AddDispatch(AmbulanceCallModel)` | POST | New dispatch |
| `EditDispatch(AmbulanceCallModel)` | POST | Edit dispatch |
| `DeleteCall(Guid)` | POST | Cancel dispatch |
| `GetCallById(Guid)` | POST | JSON for the dispatch modal |
| `NotifyEd(Guid)` | POST | Set `EdNotified = true` |

Two helper methods clean up nullable form fields:

```csharp
private void ClearModelStateForOptionalDispatchFields()
{
    string[] optional = {
        nameof(AmbulanceCallModel.CallNumber),
        nameof(AmbulanceCallModel.AmbulanceId),
        nameof(AmbulanceCallModel.PatientId),
        nameof(AmbulanceCallModel.Latitude),
        nameof(AmbulanceCallModel.Longitude),
        nameof(AmbulanceCallModel.ResponseTimeMinutes),
        // ...
    };
    foreach (var f in optional) ModelState.Remove(f);
}
```

**Why this exists:** ASP.NET binds an empty `<input type="number">` as `value '' is invalid` for nullable doubles/ints/Guids — that becomes a `ModelState` error and aborts the save. Stripping those fields from `ModelState` lets the binder fall through to `null`.

### 15.5 Configuration — `AmbulanceConfiguration.cs`

```csharp
public class AmbulanceConfiguration : IEntityTypeConfiguration<Ambulance>
{
    public void Configure(EntityTypeBuilder<Ambulance> builder)
    {
        builder.ToTable("emerg_ambulance");
        builder.HasIndex(x => x.Code).IsUnique();
        builder.Property(x => x.Code).HasMaxLength(20).IsRequired();
        builder.Property(x => x.Type).HasMaxLength(10).IsRequired();
        builder.Property(x => x.Status).HasMaxLength(20).IsRequired();
        // lat/long stored as float, Type stored as nvarchar(10), etc.
    }
}
```

Every entity has one of these. The convention is to put **table mapping + indexes + max-length** here, even if data-annotations on the entity already cover some of it. Belt-and-braces.

### 15.6 EMERG-PAMS Patient Journey (cross-module)

A patient journey crosses two modules:

```
EMERG.AmbulanceCall.Dispatched      (operator picks up the phone)
        ↓
EMERG.AmbulanceCall.Arrived         (ambulance reaches the bay)
        ↓
EMERG.EmergencyArrival              (a row in emerg_emergency_arrival)
        ↓
EMERG.TriageAssessment              (ESI level recorded)
        ↓
EMERG.BayAssignment                 (patient in a bay)
        ↓
EMERG.EdOrder*                      (lab + rad orders)
        ↓
EMERG.EdReassessment*               (rounds)
        ↓
EMERG.EdDisposition                 (decision)
        ↓
EMERG.EmergencyAdmit  ──→  PAMS.PatientAdmission   (handoff to inpatient)
```

The docs under `docs/modules/EMERG-PAMS-FLOW.md` and `docs/modules/EMERG-PAMS-PATIENT-JOURNEY.md` describe this in more detail.

---

## 16. Build → Migrate → Run

From the project root (`d:\Encoders\HMS`):

```powershell
# 1. Restore + build
dotnet build

# 2. Add a migration (if you changed entities/configurations)
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web

# 3. Apply migration
dotnet ef database update --project HMS.Repository --startup-project HMS.Web

# 4. Run
dotnet run --project HMS.Web

# 5. Open https://localhost:<port>/Account/Login
#    username: admin
#    password: HMSapp@12345
```

The seed admin user `admin / HMSapp@12345` is created by `ApplicationSeederHostedService` on first run.

---

## 17. Module Map

Quick directory of where to find each module's code.

| Module | Code root | Sample controller |
|---|---|---|
| **ACARE** (Ambulatory / OPD Care) | `HMS.Web/Areas/ACARE/` | `PatientController`, `AppointmentController` |
| **PCARE** (Patient Care / Inpatient) | `HMS.Web/Areas/PCARE/` | `PrescriptionController`, `ConsultationController` |
| **LIS** (Lab) | `HMS.Web/Areas/LIS/` | `LabOrderController`, `LabTestController` |
| **EMERG** (Emergency Dept) | `HMS.Web/Areas/EMERG/` | `AmbulanceController`, `TriageCategoryController` |
| **PAMS** (Patient Admission / Mgmt) | `HMS.Web/Areas/PAMS/` | `RegisterPatientController`, `AdmissionController` |
| **QUEUE** | `HMS.Web/Areas/QUEUE/` | Token / queue mgmt |
| **SCM** | `HMS.Web/Areas/SCM/` | Inventory, PO, GRN |
| **ACC** (Accounting) | `HMS.Web/Areas/ACC/` | `ChartOfAccController`, `VoucherController` |
| **HRM** | `HMS.Web/Areas/HRM/` | Employee, Designation |
| **GEO** | `HMS.Web/Areas/GEO/` | City / Country lookup |
| **WBM** | `HMS.Web/Areas/WBM/` | Web-bookable lookups |
| **SYS** | `HMS.Web/Controllers/Sys*` | System / Operation log views |
| **RBAC** | `HMS.Rbac/` + `HMS.Web/Areas/RBAC/` | Role / Permission / Menu admin UI |
| **FACILITY** | `HMS.Entities/Areas/FACILITY/` | Bed/Room/Ward |

Each follows the *exact* same pattern documented in §6.

---

## 18. Adding a Brand-New Feature

If you have to build a new feature (say, an "AmbulanceMaintenance" log), follow this recipe:

1. **Lock the schema first** (project preference — written into CLAUDE.md):
   - What table, what columns, which FKs, nullable or not?
   - Especially: new columns on existing tables must be **nullable**, to avoid migration backfill failures.

2. **Entity** — `HMS.Entities/Areas/EMERG/AmbulanceMaintenance.cs`, extending `AuditableEntity`.

3. **Configuration** — `HMS.Repository/Configurations/EMERG/AmbulanceMaintenanceConfiguration.cs` with `ToTable("emerg_ambulance_maintenance")` + indexes.

4. **DbSet** — add `public DbSet<AmbulanceMaintenance> AmbulanceMaintenances => Set<AmbulanceMaintenance>();` to `ApplicationDbContext`.

5. **Repository pair** — `IAmbulanceMaintenanceRepository` + `AmbulanceMaintenanceRepository` under `HMS.Repository/Areas/EMERG/`. Extend `Repository<AmbulanceMaintenance>`.

6. **UnitOfWork** — either add a new `IAmbulanceMaintenanceUnitOfWork` *or* expose the new repo on the existing `IAmbulanceUnitOfWork` (preferred if they share a transaction).

7. **Service pair** — `IAmbulanceMaintenanceService` + `AmbulanceMaintenanceService` under `HMS.Services/Areas/EMERG/`.

8. **DI** — register all three in `HMS.Web/Startup.cs`:

   ```csharp
   services.AddTransient<IAmbulanceMaintenanceRepository,  AmbulanceMaintenanceRepository>();
   services.AddTransient<IAmbulanceMaintenanceUnitOfWork,  AmbulanceMaintenanceUnitOfWork>();
   services.AddTransient<IAmbulanceMaintenanceService,     AmbulanceMaintenanceService>();
   ```

9. **Migration**:

   ```bash
   dotnet ef migrations add AddEmergAmbulanceMaintenance --project HMS.Repository --startup-project HMS.Web
   ```
   Always use the EF tool — hand-rolled migration files break Designer-file consistency.

10. **Controller** — `HMS.Web/Areas/EMERG/Controllers/AmbulanceMaintenanceController.cs` with `[CustomAuthorize]` + `[Area("EMERG")]`.

11. **View-model** — `HMS.Web/Areas/EMERG/Models/AmbulanceMaintenanceModel.cs`.

12. **Views** — `Index.cshtml`, plus a modal partial if you go the EMERG style.

13. **(Optional) RBAC permission** — seed a `RbacPermission` row with `Slug = "Ambulance.Maintenance"` and `HttpPath = "EMERG/AmbulanceMaintenance*"`, then grant it to the role.

14. **Run + verify** — login as admin, hit the new page, exercise add/edit/delete.

---

## 19. Glossary

| Term | Meaning |
|---|---|
| **AuditableEntity** | Base class for every persisted POCO. Carries `CreatedBy`, `Created`, `LastModifiedBy`, `LastModified`, plus the inherited `Id` / `IsActive` / `IsDeleted`. |
| **UnitOfWork (UoW)** | Object that owns one DbContext and exposes one-or-more repositories; commits everything via `CompleteAsync()` (= `SaveChangesAsync`). |
| **Soft delete** | Setting `IsDeleted = true` instead of removing the row. The generic repository's `DeleteAsync` does this; `DeleteFromDBAsync` is the hard delete. |
| **Area** | An ASP.NET Core MVC partition (`HMS.Web/Areas/<MOD>/`). Routes look like `/EMERG/Ambulance/Index`. |
| **Slug** | A short string ID for an `RbacPermission`, e.g. `"Ambulance.Dispatch"`. Used by `[Authorize(Policy = "Rbac.Ambulance.Dispatch")]`. |
| **`CustomAuthorize`** | Project-specific `AuthorizeAttribute` — verifies the user is authenticated; defers permission checks to the RBAC middleware. |
| **Dual auth** | Cookie scheme (default, for browser) + JWT scheme (optional, for API), configured side-by-side in `Startup.cs`. |
| **ajaxCall** | The global helper in `wwwroot/js/ajax-call.js` that wraps `$.ajax` with a switch over `callback` names. |
| **TempData["SuccessNotify"]** | The standard flash-message key used across views. Other keys: `Error`, `Success`. |
| **ESI** | Emergency Severity Index (1–5). Stored on `EmergencyPatient.EsiLevel`. |
| **PAMS** | Patient Admission & Management module — receives EMERG admit hand-offs. |
| **GenerateNumberService** | The generic `IGenerateNumberService<T>` registered in `Startup.cs` — produces `PatientId`, `AdmissionNo`, etc. from a per-table sequence (e.g. format `yy + code + seq`). |

---

## TL;DR — The 30-second mental model

1. **A request hits Kestrel** → middleware chain → routing → MVC.
2. **Cookie middleware** turns the auth cookie into a `ClaimsPrincipal`.
3. **`[CustomAuthorize]`** rejects anonymous users.
4. **`RbacPermissionMiddleware`** rejects users without permission for the URL.
5. **Controller** binds form fields into a `XxxModel`, validates `ModelState`, calls into a `Service`.
6. **Service** uses an injected `IXxxUnitOfWork`, calls a `Repository<Xxx>`, then `CompleteAsync()`.
7. **Repository** is just a typed wrapper around `DbSet<T>` with paging + soft-delete + audit-friendly helpers.
8. **DbContext** writes to SQL Server.
9. **Controller** returns either `View(model)`, `RedirectToAction(...)`, or `Json(...)`.
10. **Razor view** renders, **DataTables + jQuery** make the UI interactive, **AJAX** keeps round-trips small.

Every module — RBAC, ACARE, PCARE, LIS, SCM, **EMERG** — is the same pattern. Once you've read one module end-to-end, you've read them all.

— *End of guide* —
