# HMS Authentication & Authorization System – সম্পূর্ণ টেকনিক্যাল ব্রেকডাউন

> **যাদের জন্য:** HMS কোডবেসে নতুন যোগ দেওয়া junior→mid ইঞ্জিনিয়ার, অথবা যে কেউ "কেন আমাকে login-এ redirect করা হচ্ছে / কেন আমি একটা ফাঁকা 403 পাচ্ছি" সমস্যা debug করছেন।
> **পরিধি:** ডাটাবেস টেবিল আর EF entity থেকে শুরু করে Razor Page login handler, cookie middleware, দুটি policy provider, এবং custom RBAC route-gate middleware পর্যন্ত সবকিছু — সাধারণ কথার ভিত্তিতে নয়, বরং আসল source-এর বিপরীতে trace করা।

---

## 0. Executive Summary (এটা আগে পড়ুন)

HMS **দুটি সহযোগী subsystem** চালায়, এবং আপনাকে একসাথে দুটোই মাথায় রাখতে হবে:

| Layer | Assembly | দায়িত্ব | Storage |
|-------|----------|----------------|---------|
| **Identity** (authentication) | `HMS.Web` + `HMS.Entities` + `HMS.Repository` | *আপনি কে?* — credentials, password hashing, sign-in cookie, claims | `rbac_users`, `rbac_roles`, `rbac_user_roles`, `AspNet*` claim tables |
| **HMS.Rbac** (authorization) | `HMS.Rbac` (standalone project) | *আপনি কী কী hit করার অনুমতি পাবেন?* — route→permission matching, role/permission data, menu visibility, audit log | `rbac_permissions`, `rbac_role_permissions`, `rbac_user_permissions`, `rbac_menus`, `rbac_menu_roles`, `rbac_operation_logs` |

দুটি DbContext-ই (`ApplicationDbContext` এবং `RbacDbContext`) **একই physical database**-এ point করে (connection string `HMSConnStr`)। RBAC টেবিলগুলো Identity-র `rbac_roles.Id` / `rbac_users.Id`-কে সাধারণ `Guid` হিসেবে reference করে — এখানে **কোনো cross-context foreign key নেই**, শুধু একটা logical link আছে।

এছাড়াও একটা **তৃতীয়, বেশিরভাগ অংশে মৃত legacy layer** আছে (`ApplicationPermission` / `ApplicationRolePermission` / `MenuPermission` টেবিল, এবং সাথে `PermissionAuthorizationHandler` / `PermissionPolicyProvider`)। এটা শুধু RBAC টেবিলে এককালীন migration-এর জন্য data source হিসেবে রাখা হয়েছে এবং [§9](#9-the-legacy-layer-and-why-most-of-it-is-dead)-এ ব্যাখ্যা করা হয়েছে।

**সবচেয়ে গুরুত্বপূর্ণ runtime সত্যটা:** প্রতিটি controller ডিফল্টভাবে authenticated (একটা global `AuthorizeFilter`), এবং *আসল* per-route permission সিদ্ধান্তটা নেয় **`RbacPermissionMiddleware`**, যা `UseAuthorization()`-এর পরে চলে এবং যখন কোনো role অনুরোধকৃত `path` + `method`-এর জন্য permission না রাখে তখন একটা খালি **HTTP 403** return করে।

---

## Table of Contents

- [A. Identity & Authentication Core](#a-identity--authentication-core)
- [B. Authentication Flow (Low Level)](#b-authentication-flow-low-level)
- [C. Authorization System](#c-authorization-system)
- [D. API / Route Protection Flow](#d-api--route-protection-flow)
- [E. Middleware & Infrastructure](#e-middleware--infrastructure)
- [F. Permission Evaluation Logic (Deep Dive)](#f-permission-evaluation-logic-deep-dive)
- [G. Security Edge Cases](#g-security-edge-cases)
- [8. Startup / Seeding Sequence](#8-startup--seeding-sequence)
- [9. The Legacy Layer](#9-the-legacy-layer-and-why-most-of-it-is-dead)
- [Appendix: Database ER Diagram](#appendix-database-relationship-diagram)

---

## System Architecture Diagram

```mermaid
graph TD
    subgraph Browser
        U[User / Browser]
    end

    subgraph "HMS.Web (ASP.NET Core 8, MVC + Razor Pages)"
        LP[Login Razor Page<br/>Areas/Identity/Pages/Account/Login]
        SIM[SignInManager&lt;ApplicationUser&gt;]
        UM[UserManager&lt;ApplicationUser&gt;]
        CF[ApplicationClaimsPrincipalFactory]
        COOKIE[Identity Application Cookie<br/>8h sliding, session-only]

        subgraph "Middleware pipeline (order matters)"
            MW1[UseAuthentication]
            MW2[UseAuthorization<br/>global AuthorizeFilter + policies]
            MW3[RbacOperationLogMiddleware]
            MW4[RbacPermissionMiddleware<br/>THE route gate]
        end

        CTRL[Area / Root Controllers]
        MENU[RbacMenuService<br/>sidebar filtering]
    end

    subgraph "HMS.Rbac module"
        UCX[IRbacUserContext<br/>HmsRbacUserContext]
        PSVC[IRbacPermissionService<br/>RbacPermissionService]
        RH[RbacAuthorizationHandler]
        RPP[RbacPolicyProvider]
    end

    subgraph "SQL Server — HMSDb (single database)"
        IDT[(rbac_users / rbac_roles /<br/>rbac_user_roles)]
        RBT[(rbac_permissions /<br/>rbac_role_permissions /<br/>rbac_user_permissions)]
        MNT[(rbac_menus / rbac_menu_roles)]
        LOG[(rbac_operation_logs)]
    end

    U -->|1. POST credentials| LP
    LP --> SIM
    SIM --> UM --> IDT
    SIM --> CF --> COOKIE
    COOKIE -->|Set-Cookie| U

    U -->|2. Authenticated request + cookie| MW1
    MW1 --> MW2 --> MW3 --> MW4
    MW4 --> UCX
    MW4 --> PSVC
    UCX --> IDT
    PSVC --> RBT
    MW4 -->|permitted| CTRL
    MW4 -->|denied| U
    MW3 --> LOG
    CTRL --> MENU --> MNT
    MW2 -.policy checks.-> RPP --> RH --> PSVC
```

---

# A. Identity & Authentication Core

## A.1 User model — `ApplicationUser`

Identity একটা **`Guid`** primary key-এর উপর কাস্টমাইজ করা (ডিফল্ট `string` নয়)। Source: [ApplicationUser.cs](HMS.Entities/ApplicationUser.cs)।

```csharp
public class ApplicationUser : IdentityUser<Guid>
{
    [Display(Name = "Full Name")]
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

    public ApplicationUser() : base()
    {
        this.IsActive = true;
        this.IsDeleted = false;
        this.UserRoles = new List<ApplicationUserRole>();
    }
}
```

`IdentityUser<Guid>` inherit করার মাধ্যমে entity-টা framework column-গুলোও বহন করে যেগুলো এখানে declare করা দেখা যায় না: `UserName`, `NormalizedUserName`, `Email`, `NormalizedEmail`, `EmailConfirmed`, **`PasswordHash`**, `SecurityStamp`, `ConcurrencyStamp`, `PhoneNumber`, `TwoFactorEnabled`, `LockoutEnd`, `LockoutEnabled`, `AccessFailedCount`। `PasswordHash` column-টাই যেখানে PBKDF2 hash থাকে (দেখুন [§B.2](#b2-password-verification-pbkdf2))।

> ⚠️ **খেয়াল রাখুন:** `IsActive`, `IsDeleted`, এবং `Status` হলো *application-level* flag। sign-in path (§B.1) **এগুলো দেখেই না** — একটা soft-deleted বা inactive user-ও এখনো login করতে পারে। দেখুন [§G.6](#g6-inactive--soft-deleted-users-can-still-sign-in)।

## A.2 Role model — `ApplicationRole`

Source: [ApplicationRole.cs](HMS.Entities/ApplicationRole.cs)।

```csharp
public class ApplicationRole : IdentityRole<Guid>
{
    public ApplicationRoleStatus Status { get; set; }
    public Guid? CreatedBy { get; set; }
    public DateTime Created { get; set; }
    public Guid? LastModifiedBy { get; set; }
    public DateTime? LastModified { get; set; }
    public bool IsActive { get; set; }
    public bool IsDeleted { get; set; }
    public IList<ApplicationUserRole> UserRoles { get; set; }
    // ... two constructors (parameterless + roleName) ...
}
```

Inherit করা framework column: `Id (Guid)`, `Name`, `NormalizedName`, `ConcurrencyStamp`।

## A.3 User↔Role join — `ApplicationUserRole`

Source: [ApplicationUserRole.cs](HMS.Entities/ApplicationUserRole.cs)। এখানে একটা row insert করে একজন user-কে একটা role-এ assign করা হয়।

```csharp
public class ApplicationUserRole : IdentityUserRole<Guid>
{
    public ApplicationUser User { get; set; }
    public ApplicationRole Role { get; set; }
}
```

## A.4 Permission model

permission model-এর **দুটি প্রজন্ম** আছে। **সক্রিয়**টা `HMS.Rbac` project-এ থাকে।

### সক্রিয় — `RbacPermission` (যেটা গুরুত্বপূর্ণ)

Source: [RbacPermission.cs](HMS.Rbac/Entities/RbacPermission.cs)।

```csharp
public class RbacPermission
{
    public Guid Id { get; set; }
    [Required, MaxLength(50)] public string Name { get; set; } = string.Empty;
    [Required, MaxLength(50)] public string Slug { get; set; } = string.Empty; // e.g. "acare", "wbm.bed-map", "*"
    [MaxLength(255)] public string? HttpMethod { get; set; }                   // e.g. "GET,POST,PUT,DELETE"
    public string? HttpPath { get; set; }                                      // e.g. "/acare/*"  (glob)
    public bool IsActive { get; set; } = true;
    public DateTime Created { get; set; } = DateTime.UtcNow;
    public DateTime? LastModified { get; set; }
    public ICollection<RbacRolePermission> RolePermissions { get; set; } = new List<RbacRolePermission>();
}
```

গুরুত্বপূর্ণ field-গুলো হলো **`Slug`**, **`HttpMethod`**, এবং **`HttpPath`**। একটা permission মূলত মানে *"যে কোনো request যার path `HttpPath`-এর সাথে match করে এবং যার verb `HttpMethod`-এ আছে সেটা অনুমোদিত।"* `HttpPath` একটা trailing-`*` glob এবং বিশেষ whole-line `*` সাপোর্ট করে।

### সক্রিয় — role↔permission এবং user↔permission join

```csharp
// RbacRolePermission.cs  → table rbac_role_permissions
public class RbacRolePermission
{
    public Guid RoleId { get; set; }        // logical link to rbac_roles.Id (Identity)
    public Guid PermissionId { get; set; }
    public RbacPermission Permission { get; set; } = null!;
}

// RbacUserPermission.cs  → table rbac_user_permissions (direct per-user grant, overrides/augments roles)
public class RbacUserPermission
{
    public Guid UserId { get; set; }        // logical link to rbac_users.Id (Identity)
    public Guid PermissionId { get; set; }
    public RbacPermission Permission { get; set; } = null!;
}
```

Sources: [RbacRolePermission.cs](HMS.Rbac/Entities/RbacRolePermission.cs), [RbacUserPermission.cs](HMS.Rbac/Entities/RbacUserPermission.cs)।

### Legacy — `ApplicationPermission` (রাখা আছে কিন্তু কার্যত মৃত)

Source: [ApplicationPermission.cs](HMS.Entities/ApplicationPermission.cs)। শুধু এজন্য রাখা যাতে [§9](#9-the-legacy-layer-and-why-most-of-it-is-dead)-এর migration row-গুলো `rbac_permissions`-এ copy করতে পারে।

```csharp
public class ApplicationPermission : AuditableEntity
{
    public string Slug { get; set; }
    public string Name { get; set; }
    public string UrlPath { get; set; }
    public string HttpMethod { get; set; }
}
```

## A.5 Users, Roles, এবং Permissions-এর মধ্যে সম্পর্ক

```
rbac_users ──< rbac_user_roles >── rbac_roles ──< rbac_role_permissions >── rbac_permissions
     │                                                                              │
     └────────────────────────< rbac_user_permissions >───────────────────────────┘
                                    (direct grant)
```

- একজন **user**-এর 0..N টা **role** থাকে (`rbac_user_roles`)।
- একটা **role**-এর 0..N টা **permission** থাকে (`rbac_role_permissions`)।
- একজন **user**-এর *অতিরিক্তভাবে* direct permission থাকতে পারে (`rbac_user_permissions`) যা role bypass করে।
- Menu-গুলোর নিজস্ব role mapping আছে (`rbac_menu_roles`) যা শুধু sidebar visibility নিয়ন্ত্রণ করে।

## A.6 Physical table mapping (naming-এর কৌশল)

Identity entity-গুলো `rbac_*` table নামের উপর **remap** করা হয় যাতে দুটি subsystem-ই একটা unified schema উপস্থাপন করে। Sources: [ApplicationUserConfiguration.cs](HMS.Repository/Configurations/ApplicationUserConfiguration.cs), [ApplicationRoleConfiguration.cs](HMS.Repository/Configurations/ApplicationRoleConfiguration.cs), [ApplicationUserRoleConfiguration.cs](HMS.Repository/Configurations/ApplicationUserRoleConfiguration.cs)।

```csharp
public class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
        => builder.ToTable("rbac_users");
}

public class ApplicationUserRoleConfiguration : IEntityTypeConfiguration<ApplicationUserRole>
{
    public void Configure(EntityTypeBuilder<ApplicationUserRole> builder)
    {
        builder.ToTable("rbac_user_roles");
        builder.HasKey(ur => new { ur.UserId, ur.RoleId });
        builder.HasOne(ur => ur.Role).WithMany(r => r.UserRoles).HasForeignKey(ur => ur.RoleId).IsRequired();
        builder.HasOne(ur => ur.User).WithMany(r => r.UserRoles).HasForeignKey(ur => ur.UserId).IsRequired();
    }
}
```

যেহেতু `ApplicationRole` `rbac_roles`-এ map করে, RBAC seeder Identity role-গুলো **raw SQL** দিয়ে পড়তে পারে, যেমন `SELECT Id FROM rbac_roles WHERE Name IN ('SuperAdmin','Admin')`, যদিও তার কাছে শুধু `RbacDbContext`-এর একটা handle আছে ([§8.4](#84-administrator--every-staff-mappings))।

`ApplicationDbContext` একটা সম্পূর্ণ-typed Identity context:

```csharp
// ApplicationDbContext.cs:29
public class ApplicationDbContext : IdentityDbContext<ApplicationUser, ApplicationRole, Guid,
    IdentityUserClaim<Guid>, ApplicationUserRole, IdentityUserLogin<Guid>,
    IdentityRoleClaim<Guid>, IdentityUserToken<Guid>>, IApplicationDbContext
```

> শুধু `ApplicationUser` / `ApplicationRole` / `ApplicationUserRole` rename করা হয়েছে। claim/login/token side-table-গুলো তাদের ডিফল্ট framework নাম রাখে (`AspNetUserClaims`, `AspNetRoleClaims`, `AspNetUserLogins`, `AspNetUserTokens`)।

## A.7 কীভাবে user তৈরি হয় (bootstrap)

staff-দের জন্য কোনো public "register" flow নেই — account-গুলো **seed** করা হয়। Source: [ApplicationDataSeederService.cs](HMS.Web/Services/ApplicationDataSeederService.cs)।

```csharp
private async Task SeedDefaultUserAsync()
{
    var existingAdmin = await _userManager.FindByEmailAsync("admin@hms.local");
    if (existingAdmin != null) return;

    var superAdminUser = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = "admin",
        Email = "admin@hms.local",
        EmailConfirmed = true,
        NormalizedUserName = "ADMIN",
        NormalizedEmail = "ADMIN@HMS.LOCAL",
        FullName = "System Administrator",
        IsActive = true, IsDeleted = false,
        Status = ApplicationUserStatus.SuperAdmin,
        Created = DateTime.UtcNow
    };

    var result = await _userManager.CreateAsync(superAdminUser, "HMSapp@12345");  // ← hashes password
    if (result.Succeeded)
    {
        var superAdminRole = await _roleManager.FindByNameAsync("SuperAdmin");
        if (superAdminRole?.Name != null)
            await _userManager.AddToRoleAsync(superAdminUser, superAdminRole.Name);
    }
}
```

- **Default super-admin:** username `admin`, password `HMSapp@12345`, role `SuperAdmin`।
- **Demo users:** প্রতি role-এ একটা করে (username = role-এর মতো, password `HMSdemo@12345`), যেমন `doctor`, `nurse`, `labtech`, `accountant`, … (দেখুন `SeedDemoUsersAsync`)।
- **Roles seeded** (~40): `SuperAdmin`, `Admin`, `User`, `Doctor`, `Nurse`, `WardNurse`, `EmergencyStaff`, `LabTechnician`, `Pharmacist`, `Receptionist`, `Accountant`, `Patient`, … প্রতিটার জন্য `_roleManager.CreateAsync(role)`।

`UserManager.CreateAsync(user, password)` হলো যেটা password hashing এবং `rbac_users`-এ insert সম্পন্ন করে।

---

# B. Authentication Flow (Low Level)

Authentication **cookie-based**, যা চালায় [Login.cshtml.cs](HMS.Web/Areas/Identity/Pages/Account/Login.cshtml.cs)-এর scaffold করা Identity Razor Page।

## B.1 Login request lifecycle

```csharp
[AllowAnonymous]
public class LoginModel : PageModel
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    // ...

    public async Task<IActionResult> OnPostAsync(string returnUrl = null)
    {
        returnUrl = "/" + _appSettings.SubDomain;   // always land on the app root

        if (ModelState.IsValid)
        {
            var result = await _signInManager.PasswordSignInAsync(
                Input.Email, Input.Password, Input.RememberMe, lockoutOnFailure: false);

            if (result.Succeeded)
            {
                var user = await _userManager.FindByNameAsync(Input.Email);
                if (user != null && await _userManager.IsInRoleAsync(user, "Doctor"))
                {
                    var doctor = await _doctorRegistrationService.GetByApplicationUserIdAsync(user.Id);
                    if (doctor != null)
                        return LocalRedirect($"/PCARE/Consultation/DoctorConsultation?DoctorId={doctor.Id}");
                }
                return LocalRedirect(returnUrl);
            }
            if (result.RequiresTwoFactor) return RedirectToPage("./LoginWith2fa", /* ... */);
            if (result.IsLockedOut)      return RedirectToPage("./Lockout");
            ModelState.AddModelError(string.Empty, "Invalid login attempt.");
            return Page();
        }
        return Page();
    }
}
```

ধাপে ধাপে:

1. page model-এর উপর **`[AllowAnonymous]`** এটাকে global `AuthorizeFilter` থেকে ছাড় দেয় যাতে একজন unauthenticated user এটাতে পৌঁছাতে পারে।
2. bound `InputModel`-এর জন্য `Email` (আসলে **username** — `[EmailAddress]` validator টা comment করা, তাই যে কোনো string কাজ করে) এবং `Password` প্রয়োজন।
3. `PasswordSignInAsync(userName, password, isPersistent, lockoutOnFailure: false)`:
   - normalized username দিয়ে user load করে।
   - password verify করে (দেখুন §B.2)।
   - সফল হলে claims factory (§B.3)-এর মাধ্যমে একটা `ClaimsPrincipal` তৈরি করে এবং auth cookie লেখে।
4. `lockoutOnFailure: false` → **ব্যর্থ চেষ্টা কখনো `AccessFailedCount` বাড়ায় না**; কোনো brute-force lockout নেই (দেখুন [§G.5](#g5-no-account-lockout))।
5. **Post-login routing:** একটা linked `DoctorRegistration` সহ একজন `Doctor`-কে তার consultation screen-এ deep-link করা হয়; বাকি সবাই `"/" + SubDomain`-এ (সাধারণত `/`) পৌঁছায়।

## B.2 Password verification (PBKDF2)

Password hashing/verification **সম্পূর্ণভাবে delegate** করা হয় ASP.NET Core Identity-র `IPasswordHasher<ApplicationUser>`-এর কাছে (ডিফল্ট `PasswordHasher`), যা **PBKDF2 (HMAC-SHA256, 100k+ iterations, per-hash random salt)** ব্যবহার করে। সংরক্ষিত মানটা `rbac_users`-এর `PasswordHash` column। HMS-এ কিছুই এই hasher-কে override করে না।

Password **policy** ইচ্ছাকৃতভাবে শিথিল করা হয়েছে [Startup.cs](HMS.Web/Startup.cs#L887)-এ:

```csharp
services.Configure<IdentityOptions>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequiredLength = 5;
    options.Password.RequiredUniqueChars = 0;
    options.SignIn.RequireConfirmedAccount = false;
    options.SignIn.RequireConfirmedEmail = false;
});
```

`RequireConfirmedAccount/Email = false` এজন্যই seed করা user (এবং হাতে-তৈরি করা user) একটা email round-trip ছাড়াই sign in করতে পারে।

## B.3 Claims generation — `ApplicationClaimsPrincipalFactory`

Identity-কে বলা হয় একটা **custom claims factory** ব্যবহার করতে [Startup.cs](HMS.Web/Startup.cs#L860)-এ:

```csharp
services.AddDefaultIdentity<ApplicationUser>()
    .AddRoles<ApplicationRole>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddClaimsPrincipalFactory<ApplicationClaimsPrincipalFactory>();
```

Source: [ApplicationClaimsPrincipalFactory.cs](HMS.Web/Models/IdentityModels/ApplicationClaimsPrincipalFactory.cs)।

```csharp
public class ApplicationClaimsPrincipalFactory
    : UserClaimsPrincipalFactory<ApplicationUser, ApplicationRole>
{
    public async override Task<ClaimsPrincipal> CreateAsync(ApplicationUser user)
    {
        var principal = await base.CreateAsync(user);      // base adds NameIdentifier, Name, SecurityStamp, roles
        ((ClaimsIdentity)principal.Identity).AddClaims(new[] {
            new Claim("FullName", user.FullName ?? string.Empty),
            new Claim("ImageUrl", user.ImageUrl ?? string.Empty)
        });
        return principal;
    }
}
```

ফলস্বরূপ `ClaimsPrincipal` তাই বহন করে:

| Claim type | Value | কে ব্যবহার করে |
|-----------|-------|---------|
| `ClaimTypes.NameIdentifier` | user `Id` (Guid string) | `IRbacUserContext.GetUserId()` |
| `ClaimTypes.Name` | `UserName` | `GetUserName()` |
| `ClaimTypes.Role` (প্রতি role-এ একটা) | role **name** | `.AddRoles<>()` যোগ করে |
| `FullName`, `ImageUrl` | profile display | `_Layout` header |
| `AspNet.Identity.SecurityStamp` | security stamp | cookie re-validation |

> নোট: role **permission গুলো cookie-তে bake করা হয় *না***। এগুলো প্রতি request-এ RBAC layer (§F) দ্বারা database থেকে look up করা হয়। এটা permission পরিবর্তনকে re-login ছাড়াই সাথে সাথে কার্যকর করে।

## B.4 Token / session তৈরি (cookie)

প্রাথমিক token হলো **Identity application cookie**, configure করা [Startup.cs](HMS.Web/Startup.cs#L865)-এ:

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
    options.Cookie.MaxAge      = null;                     // session cookie (dies with browser)
    options.Events.OnSigningIn = ctx =>
    {
        ctx.Properties.IsPersistent = false;               // never persist, even if "Remember me" checked
        ctx.Properties.ExpiresUtc   = DateTimeOffset.UtcNow.AddHours(8);
        return Task.CompletedTask;
    };
});
```

মূল properties:
- **8-ঘণ্টার sliding window** — 8h-এর বেশি নিষ্ক্রিয়তা invalidate করে; কার্যকলাপ এটাকে সামনে slide করে।
- **Session-only** — `MaxAge = null` এবং `IsPersistent = false` জোর করে সেট করা, তাই "Remember me" checkbox নির্বিশেষে browser বন্ধ হলে cookie বাদ পড়ে যায়।
- **`HttpOnly`** — JS দিয়ে পড়া যায় না (XSS-hardening)।

## B.5 Dual authentication scheme (cookie + JWT bearer)

[Startup.cs](HMS.Web/Startup.cs#L906) সম্ভাব্য API/token consumer-দের জন্য একটা **দ্বিতীয়** scheme register করে, কিন্তু **default** cookie-ই থাকে:

```csharp
services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = IdentityConstants.ApplicationScheme; // ← cookie is default
    options.DefaultChallengeScheme    = IdentityConstants.ApplicationScheme;
    options.DefaultSignInScheme       = IdentityConstants.ApplicationScheme;
})
.AddJwtBearer(x =>
{
    x.RequireHttpsMetadata = false;
    x.SaveToken = true;
    x.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),  // key = ASCII bytes of AppSettings:TokenSecretKey
        ValidateIssuer = false,
        ValidateAudience = false,
    };
});
```

- `key` আসে `AppSettings.TokenSecretKey` (`appsettings.json` → `"tokentokentoken12345"`) থেকে।
- JWT validation শুধু **signature** চেক করে — issuer/audience validate করা হয় না।
- যেহেতু default authenticate/challenge scheme হলো cookie, browser traffic JWT registration দ্বারা প্রভাবিত হয় না; bearer scheme শুধু তখনই সক্রিয় হয় যখন একটা endpoint সুস্পষ্টভাবে এটা চায়। বর্তমান tree-তে কোনো controller JWT-তে opt in করে না, তাই এটা কার্যত **latent infrastructure**।

## Authentication Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant LP as LoginModel (Razor Page)
    participant SIM as SignInManager
    participant UM as UserManager
    participant PH as PasswordHasher (PBKDF2)
    participant CF as ApplicationClaimsPrincipalFactory
    participant CK as Cookie Auth Handler
    participant DB as rbac_users (SQL)

    B->>LP: POST /Identity/Account/Login (Email, Password)
    LP->>SIM: PasswordSignInAsync(user, pwd, false, lockoutOnFailure:false)
    SIM->>UM: FindByNameAsync(normalized)
    UM->>DB: SELECT * FROM rbac_users WHERE NormalizedUserName=@u
    DB-->>UM: ApplicationUser (with PasswordHash)
    UM-->>SIM: user
    SIM->>PH: VerifyHashedPassword(user.PasswordHash, pwd)
    PH-->>SIM: Success / Failed
    alt password valid
        SIM->>CF: CreateAsync(user)
        CF-->>SIM: ClaimsPrincipal (NameId, Name, Roles, FullName, ImageUrl)
        SIM->>CK: SignInAsync(principal) — OnSigningIn forces session cookie, 8h expiry
        CK-->>B: Set-Cookie: .AspNetCore.Identity.Application (HttpOnly)
        LP-->>B: 302 → "/" (or Doctor deep-link)
    else invalid
        SIM-->>LP: Failed
        LP-->>B: 200 re-render "Invalid login attempt."
    end
```

---

# C. Authorization System

HMS **দুটি স্বাধীন জায়গায়** authorization enforce করে যেগুলো *দুটোই* pass হতে হবে:

1. **Declarative** — MVC/Identity authorization filter + policy provider (`UseAuthorization()` দ্বারা মূল্যায়িত)।
2. **Imperative middleware** — `RbacPermissionMiddleware`, route→permission gate (`UseAuthorization()`-এর *পরে* মূল্যায়িত)।

## C.1 Global authorize filter (ডিফল্টভাবে authenticated)

প্রতিটা MVC action একটা global filter দিয়ে gate করা, তাই আপনাকে প্রতি controller-এ `[Authorize]` লাগানোর দরকার নেই। [Startup.cs](HMS.Web/Startup.cs#L96):

```csharp
services.AddControllersWithViews(options =>
{
    options.Filters.Add(new Microsoft.AspNetCore.Mvc.Authorization.AuthorizeFilter());
}).AddRazorRuntimeCompilation();
```

policy ছাড়া `new AuthorizeFilter()` **default policy = `RequireAuthenticatedUser`** apply করে। ফলাফল:
- `[AllowAnonymous]` ছাড়া কোনো controller/action-এর যে কোনো request-এর জন্য একটা authenticated cookie প্রয়োজন।
- Unauthenticated → cookie handler একটা **challenge → 302 redirect to `/Account/Login`** ইস্যু করে।
- `Areas/Identity/Pages/Account`-এর অধীনে Razor Pages (Login, Logout, AccessDenied) reachable থাকার জন্য `[AllowAnonymous]` বহন করে।

## C.2 কীভাবে role assign করা হয়

Role গুলো Identity-র `UserManager.AddToRoleAsync(user, roleName)` দিয়ে assign করা হয় (seeding, অথবা `User` admin screen)। প্রতিটা assignment `rbac_user_roles`-এ একটা row। request-এর সময় user-এর role গুলো নাম দিয়ে পড়া হয় এবং `HmsRbacUserContext` (§C.5) দ্বারা role **Id**-এ resolve করা হয়।

## C.3 Policy-based authorization — `RbacPolicyProvider` + `RbacAuthorizationHandler`

RBAC module একটা **custom policy provider** পাঠায় যা `Rbac.` বা `Permissions` দিয়ে শুরু হওয়া যে কোনো policy name-এর জন্য on-the-fly একটা policy তৈরি করে। [Startup.cs](HMS.Web/Startup.cs#L110)-এ `AddHmsRbac()` → [RbacServiceCollectionExtensions.cs](HMS.Rbac/Extensions/RbacServiceCollectionExtensions.cs) দিয়ে register করা:

```csharp
services.AddScoped<IAuthorizationHandler, RbacAuthorizationHandler>();
services.AddSingleton<IAuthorizationPolicyProvider, RbacPolicyProvider>();
```

[RbacPolicyProvider.cs](HMS.Rbac/Authorization/RbacPolicyProvider.cs):

```csharp
public Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
{
    if (policyName.StartsWith("Rbac.", StringComparison.OrdinalIgnoreCase) ||
        policyName.StartsWith("Permissions", StringComparison.OrdinalIgnoreCase))
    {
        var policy = new AuthorizationPolicyBuilder();
        policy.AddRequirements(new RbacRequirement(policyName));   // policy name == required permission slug
        return Task.FromResult<AuthorizationPolicy?>(policy.Build());
    }
    return _fallback.GetPolicyAsync(policyName);   // anything else → default provider
}
```

requirement-টা একটা তুচ্ছ carrier ([RbacRequirement.cs](HMS.Rbac/Authorization/RbacRequirement.cs)):

```csharp
public class RbacRequirement : IAuthorizationRequirement
{
    public string Permission { get; }
    public RbacRequirement(string permission) => Permission = permission;
}
```

এবং handler ([RbacAuthorizationHandler.cs](HMS.Rbac/Authorization/RbacAuthorizationHandler.cs)) এটাকে database-এর বিপরীতে resolve করে:

```csharp
protected override async Task HandleRequirementAsync(
    AuthorizationHandlerContext context, RbacRequirement requirement)
{
    if (context.User?.Identity == null || !context.User.Identity.IsAuthenticated) return;

    if (await _userContext.IsAdministratorAsync())     // SuperAdmin / Admin → always pass
    {
        context.Succeed(requirement);
        return;
    }

    var roleIds = await _userContext.GetUserRoleIdsAsync();
    if (await _permissionService.UserCanAsync(roleIds, requirement.Permission))
        context.Succeed(requirement);
}
```

সুতরাং `[Authorize(Policy = "Rbac.acare")]` (অথবা যে কোনো `[Authorize("acare")]`-স্টাইল slug) সফল হয় যদি user একজন admin হয়, অথবা যদি তার কোনো role এমন একটা permission রাখে যার `Slug == "acare"` (বা `"*"`)।

## C.4 Custom authorization attribute — `[CustomAuthorize]`

কিছু admin controller (যেমন [RbacSeedController.cs](HMS.Web/Controllers/RbacSeedController.cs)) একটা পাতলা custom attribute ব্যবহার করে যা শুধু authentication assert করে এবং fine-grained চেক middleware-এ delegate করে। Source: [CustomAuthorizeAttribute.cs](HMS.Web/Core/CustomAuthorizeAttribute.cs)।

```csharp
public class CustomAuthorizeAttribute : AuthorizeAttribute, IAsyncAuthorizationFilter
{
    public Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var user = context.HttpContext.User;
        if (user == null || !user.Identity!.IsAuthenticated)
            context.Result = new ChallengeResult();   // → cookie handler redirects to login
        return Task.CompletedTask;
    }
}
```

## C.5 Claims-based চেক ও user context — `HmsRbacUserContext`

Identity `ClaimsPrincipal` এবং RBAC service-গুলোর মধ্যে সেতু হলো `IRbacUserContext`, যা [HmsRbacUserContext.cs](HMS.Web/Core/HmsRbacUserContext.cs)-এ implement করা এবং [Startup.cs](HMS.Web/Startup.cs#L146)-এ register করা (`services.AddScoped<IRbacUserContext, HmsRbacUserContext>()`)।

```csharp
public Guid? GetUserId()
{
    var userId = _httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);
    return string.IsNullOrEmpty(userId) ? null : Guid.Parse(userId);
}

public async Task<IList<Guid>> GetUserRoleIdsAsync()
{
    var userId = GetUserId();
    if (!userId.HasValue) return Array.Empty<Guid>();
    var user = await _userManager.FindByIdAsync(userId.Value.ToString());
    if (user == null) return Array.Empty<Guid>();
    var roleNames = await _userManager.GetRolesAsync(user);              // role NAMES from claims/DB
    return await _roleManager.Roles
        .Where(r => roleNames.Contains(r.Name!))
        .Select(r => r.Id).ToListAsync();                               // → role IDs
}

public async Task<bool> IsAdministratorAsync()
{
    var roleSlugs = await GetUserRoleSlugsAsync();                       // role names
    return roleSlugs.Any(r =>
        string.Equals(r, ConstValue.UserRoleName.SuperAdmin, StringComparison.OrdinalIgnoreCase) ||  // "SuperAdmin"
        string.Equals(r, ConstValue.UserRoleName.Admin,      StringComparison.OrdinalIgnoreCase));   // "Admin"
}
```

admin short-circuit-টা **role name** দিয়ে (`SuperAdmin` / `Admin`, [ConstValue.cs](HMS.Common/Values/ConstValue.cs) থেকে) — এটা কোনো permission row থাকার উপর নির্ভর করে **না**। এজন্যই একটা নতুন super-admin permission seeding চলার আগেও কাজ করে।

## C.6 Imperative guard helper — `RbacPermissionGuard`

যেসব call-site attribute-এর পরিবর্তে code-এ permission assert করতে চায়, তাদের জন্য module একটা static helper প্রকাশ করে ([RbacPermissionGuard.cs](HMS.Rbac/Services/RbacPermissionGuard.cs)):

```csharp
public static async Task Check(IRbacUserContext userContext,
    IRbacPermissionService permissionService, params string[] slugs)
{
    if (await userContext.IsAdministratorAsync()) return;
    var roleIds = await userContext.GetUserRoleIdsAsync();
    foreach (var slug in slugs)
        if (await permissionService.UserCanAsync(roleIds, slug)) return;
    throw new UnauthorizedAccessException("Permission denied.");
}
// plus Allow(roleSlugs) / Deny(roleSlugs) / Free()
```

## Authorization Decision Flow

```mermaid
flowchart TD
    A[Incoming authenticated request] --> B{RbacPermissionMiddleware:<br/>CheckRoutePermission enabled?}
    B -- no --> PASS[next: allow]
    B -- yes --> C{User authenticated?}
    C -- no --> PASS
    C -- yes --> D{Path in ExemptPaths?<br/>Login/Logout/AccessDenied}
    D -- yes --> PASS
    D -- no --> E{IsAdministratorAsync?<br/>role == SuperAdmin or Admin}
    E -- yes --> PASS
    E -- no --> F[Load roleIds + userId]
    F --> G[permissionService.HasPermissionAsync<br/>roleIds, path, method, userId]
    G --> H[Union role-permissions + direct user-permissions<br/>where IsActive]
    H --> I{Any permission ShouldPassThrough<br/>path+method?}
    I -- yes --> PASS
    I -- no --> DENY[Response.StatusCode = 403<br/>short-circuit — no body]
    PASS --> Z[Controller action executes]
```

---

# D. API / Route Protection Flow

## D.1 Middleware pipeline (সঠিক ক্রম)

[Startup.cs `Configure`](HMS.Web/Startup.cs#L931) থেকে:

```csharp
app.UseHttpsRedirection();
app.UseStaticFiles(/* DICOM content types */);
app.UseRouting();

app.UseAuthentication();   // populates HttpContext.User from the cookie
app.UseAuthorization();    // enforces global AuthorizeFilter + [Authorize] policies
app.UseHmsRbac();          // → RbacOperationLogMiddleware THEN RbacPermissionMiddleware

app.UseEndpoints(endpoints =>
{
    endpoints.MapRazorPages();
    endpoints.MapControllerRoute("areaRoute",
        "{area:exists}/{controller=Home}/{action=Index}/{id?}");
    endpoints.MapControllerRoute("default",
        "{controller=Home}/{action=Index}/{id?}");
});
```

`UseHmsRbac()` এই ক্রমে দুটি middleware registration-এ বিস্তৃত হয় ([RbacApplicationBuilderExtensions.cs](HMS.Rbac/Extensions/RbacApplicationBuilderExtensions.cs)):

```csharp
public static IApplicationBuilder UseHmsRbac(this IApplicationBuilder app)
{
    app.UseMiddleware<RbacOperationLogMiddleware>();   // audit first
    app.UseMiddleware<RbacPermissionMiddleware>();     // then the permission gate
    return app;
}
```

## D.2 সম্পূর্ণ request pipeline (ASCII)

```
        ┌─────────────────────── HTTP request ───────────────────────┐
        ▼
[UseHttpsRedirection] → [UseStaticFiles] → [UseRouting]
        ▼
[UseAuthentication]  ── reads cookie, builds HttpContext.User (ClaimsPrincipal)
        ▼
[UseAuthorization]   ── global AuthorizeFilter (RequireAuthenticatedUser)
        │                + any [Authorize(policy)] via RbacPolicyProvider → RbacAuthorizationHandler
        │  unauthenticated → 302 /Account/Login       policy fail → 302 /Identity/Account/AccessDenied
        ▼
[RbacOperationLogMiddleware] ── if authenticated & method allowed → INSERT rbac_operation_logs
        ▼
[RbacPermissionMiddleware]   ── route → permission match
        │  no matching permission → 403 (bare, short-circuits here)
        ▼
[UseEndpoints] → MVC action / Razor Page executes
```

## D.3 কীভাবে একটা controller protection declare করে (আসল উদাহরণ)

**বেশিরভাগ area controller** কিছুই বহন করে না (বা একটা খালি `[Authorize]`) এবং global filter + RBAC middleware-এর উপর নির্ভর করে। উদাহরণ — [CatHLabController.cs](HMS.Web/Controllers/CatHLabController.cs):

```csharp
[Authorize]
public class CatHLabController : Controller { /* ... */ }
```

**Legacy root controller** এখনো policy-স্টাইল attribute বহন করে। উদাহরণ — [WarehouseController.cs](HMS.Web/Controllers/WarehouseController.cs):

```csharp
[Authorize]
public class WarehouseController : Controller
{
    [Authorize(Permissions.Settings.WarehouseConfiguration)]   // policy name = "Permissions.Conf.Warehouse"
    public IActionResult Index() { /* ... */ }

    [Authorize(Permissions.Settings.WarehouseConfiguration)]
    public IActionResult Add() { /* ... */ }
    // ...
}
```

এখানে `Permissions.Settings.WarehouseConfiguration` একটা constant string `"Permissions.Conf.Warehouse"` ([Permissions.cs](HMS.Common/Values/Permissions.cs) থেকে)। যেহেতু এটা `"Permissions"` দিয়ে শুরু হয়, `RbacPolicyProvider` এটাকে একটা `RbacRequirement("Permissions.Conf.Warehouse")`-এ পরিণত করে।

> ⚠️ **পরিণতি:** RBAC seeder **route-style slug** ইস্যু করে (`acare`, `wbm.bed-map`, …), `Permissions.Conf.*` slug **নয়**। তাই `UserCanAsync(roleIds, "Permissions.Conf.Warehouse")` প্রতিটা non-admin-এর জন্য `false` return করে। নিট ফলাফল: এই legacy `[Authorize(Permissions.*)]` action-গুলো কার্যত **admin-only**, কারণ শুধু `IsAdministratorAsync()` সাফল্যে short-circuit করে। এটা transition-এর একটা বাস্তব behavioural quirk, আপনার তৈরি করা কোনো bug নয় — দেখুন [§9](#9-the-legacy-layer-and-why-most-of-it-is-dead)।

## D.4 access denied হলে কী হয়

| পরিস্থিতি | কোথায় শনাক্ত হয় | ফলাফল |
|-----------|----------------|--------|
| কোনো cookie নেই / authenticated নয় | `UseAuthorization` (global filter) → cookie challenge | **302 → `/Account/Login?ReturnUrl=…`** |
| Authenticated কিন্তু policy `[Authorize(policy)]` fail | `RbacAuthorizationHandler` `Succeed` ছাড়াই return করে | **302 → `/Identity/Account/AccessDenied`** |
| Authenticated, policy pass, কিন্তু কোনো route permission নেই | `RbacPermissionMiddleware` | **403 Forbidden, empty body** (`context.Response.StatusCode = 403; return;`) |

**body ছাড়া খালি 403**-টা হলো ক্লাসিক "আমি একটা menu item ক্লিক করলাম আর একটা ফাঁকা/forbidden page পেলাম" লক্ষণ — এর মানে user-এর role-গুলোর সেই `path`+`method` cover করা কোনো `rbac_permission` নেই।

---

# E. Middleware & Infrastructure

## E.1 Authentication middleware setup

§B.4–B.5-এ আলোচনা করা হয়েছে। Registration = `AddDefaultIdentity<ApplicationUser>().AddRoles<ApplicationRole>().AddEntityFrameworkStores<ApplicationDbContext>().AddClaimsPrincipalFactory<…>()`, `ConfigureApplicationCookie`-এর মাধ্যমে cookie, এবং সাথে একটা latent `AddJwtBearer`। Pipeline hook = `app.UseAuthentication()`।

## E.2 Authorization middleware setup

- `app.UseAuthorization()` — registered `IAuthorizationPolicyProvider` (**`RbacPolicyProvider`**, singleton) এবং সমস্ত `IAuthorizationHandler` ব্যবহার করে global `AuthorizeFilter` ও যে কোনো endpoint `[Authorize]` metadata মূল্যায়ন করে।
- `app.UseHmsRbac()` — authorization-এর *পরে* দুটি RBAC middleware যোগ করে।

## E.3 auth service-দের জন্য dependency-injection registration

[Startup.cs](HMS.Web/Startup.cs) এবং [RbacServiceCollectionExtensions.cs](HMS.Rbac/Extensions/RbacServiceCollectionExtensions.cs) থেকে:

```csharp
// Startup.ConfigureServices
services.AddScoped<IAuthorizationHandler, PermissionAuthorizationHandler>();   // legacy, retained
// services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>(); // ← DISABLED (replaced by RBAC)
services.AddScoped<ICurrentUserService, CurrentUserService>();
services.AddHttpContextAccessor();

services.AddHmsRbac(options => {
    options.CheckRoutePermission     = true;
    options.AdministratorRoleSlug    = "SuperAdmin";
    options.ExemptPaths              = new List<string> { "Account/Login", "Account/Logout",
        "Identity/Account/Login", "Identity/Account/Logout", "Identity/Account/AccessDenied" };
    options.OperationLog.Enable      = true;
    options.OperationLog.ExceptPaths = new List<string> { /* login/logout, static assets, health, RbacSeed*, OperationLog* */ };
});
services.AddHmsRbacDbContext(Configuration.GetConnectionString("HMSConnStr")!);
services.AddScoped<IRbacUserContext, HmsRbacUserContext>();
```

`AddHmsRbac()` অভ্যন্তরীণভাবে register করে (উল্লেখ না থাকলে সব **scoped**):

```csharp
services.AddScoped<IRbacPermissionService, RbacPermissionService>();
services.AddScoped<IRbacMenuService, RbacMenuService>();
services.AddScoped<IRbacOperationLogService, RbacOperationLogService>();
services.AddScoped<IRbacRolePermissionService, RbacRolePermissionService>();
services.AddScoped<IRbacUserPermissionService, RbacUserPermissionService>();
services.AddScoped<RbacDataMigrationService>();
services.AddScoped<IRbacDataSeederService, RbacDataSeederService>();
services.AddHostedService<RbacSchemaHostedService>();      // create rbac_* tables
services.AddHostedService<RbacSeederHostedService>();      // seed permissions/menus/mappings
services.AddScoped<IAuthorizationHandler, RbacAuthorizationHandler>();
services.AddSingleton<IAuthorizationPolicyProvider, RbacPolicyProvider>();
```

`AddHmsRbacDbContext(connString)` **একই** `HMSConnStr` database-এর বিপরীতে `RbacDbContext` (transient) register করে।

## E.4 Custom middleware — operation log

`RbacOperationLogMiddleware` একটা **audit** middleware (gate নয়)। Source: [RbacOperationLogMiddleware.cs](HMS.Rbac/Middleware/RbacOperationLogMiddleware.cs)।

```csharp
public async Task InvokeAsync(HttpContext context, IRbacUserContext userContext, IRbacOperationLogService logService)
{
    if (!_options.OperationLog.Enable) { await _next(context); return; }

    var identity = context.User.Identity;
    if (identity == null || !identity.IsAuthenticated) { await _next(context); return; }

    var userId = userContext.GetUserId();
    if (!userId.HasValue) { await _next(context); return; }

    var path = context.Request.Path.Value ?? "/";
    var method = context.Request.Method;
    var ip = GetClientIp(context);          // honours X-Forwarded-For

    string input = string.Empty;
    if (context.Request.HasFormContentType)
    {
        var form = await context.Request.ReadFormAsync();
        input = JsonSerializer.Serialize(form.ToDictionary(f => f.Key, f => f.Value.ToString()));
    }

    await logService.LogAsync(userId.Value, path, method, ip, input);   // INSERT rbac_operation_logs
    await _next(context);
}
```

একজন resolvable user-এর প্রতিটা authenticated request path, method, IP, এবং serialize করা form body সহ `rbac_operation_logs`-এ লেখা হয়। `OperationLog.ExceptPaths` (Startup-এ configure করা) login/logout, static asset, health probe, এবং কোলাহলপূর্ণ read-only dashboard skip করে। `OperationLog.FilterFields` সংবেদনশীল key-গুলোর তালিকা করে (`password`, `token`, `__RequestVerificationToken`) যা captured input থেকে মুছে ফেলার উদ্দেশ্যে।

## E.5 `RbacOptions` (config object)

Source: [RbacOptions.cs](HMS.Rbac/Configuration/RbacOptions.cs)।

```csharp
public class RbacOptions
{
    public bool CheckRoutePermission { get; set; } = true;   // master switch for the gate
    public bool CheckMenuRoles { get; set; } = true;
    public bool MenuBindPermission { get; set; } = true;
    public string AdministratorRoleSlug { get; set; } = "SuperAdmin";
    public string RoutePrefix { get; set; } = string.Empty;
    public IList<string> ExemptPaths { get; set; } = /* Login/Logout defaults */;
    public OperationLogOptions OperationLog { get; set; } = new();
}
```

---

# F. Permission Evaluation Logic (Deep Dive)

এটা "এই user কি এই URL hit করতে পারে?"-এর হৃদয়। প্রবেশপথ হলো **`RbacPermissionMiddleware.InvokeAsync`**, এবং সিদ্ধান্ত engine হলো **`RbacPermissionService`**।

## F.1 Gate middleware

Source: [RbacPermissionMiddleware.cs](HMS.Rbac/Middleware/RbacPermissionMiddleware.cs)।

```csharp
public async Task InvokeAsync(HttpContext context,
    IRbacUserContext userContext, IRbacPermissionService permissionService)
{
    if (!_options.CheckRoutePermission) { await _next(context); return; }

    var identity = context.User.Identity;
    if (identity == null || !identity.IsAuthenticated) { await _next(context); return; }  // anon handled upstream

    var requestPath = context.Request.Path.Value ?? "/";
    if (IsExemptPath(requestPath)) { await _next(context); return; }                       // Login/Logout/etc.

    if (await userContext.IsAdministratorAsync()) { await _next(context); return; }        // SuperAdmin/Admin bypass

    var roleIds       = await userContext.GetUserRoleIdsAsync();
    var requestMethod = context.Request.Method;
    var userId        = userContext.GetUserId();

    var hasPermission = await permissionService.HasPermissionAsync(roleIds, requestPath, requestMethod, userId);
    if (!hasPermission)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;   // ← bare 403, short-circuit
        return;
    }
    await _next(context);
}
```

`IsExemptPath` slash normalize করে এবং permission-এর মতো একই glob matcher (`RbacPermissionService.MatchPath`) ব্যবহার করে প্রতিটা configure করা `ExemptPaths` entry-র সাথে match করে।

## F.2 Permission resolution — `HasPermissionAsync`

Source: [RbacPermissionService.cs](HMS.Rbac/Services/RbacPermissionService.cs)।

```csharp
public async Task<bool> HasPermissionAsync(IEnumerable<Guid> roleIds,
    string requestPath, string requestMethod, Guid? userId = null)
{
    var permissions = await GetPermissionsForRolesAsync(roleIds);        // role → permissions (active only)

    if (userId.HasValue)
    {
        var directPermissions = await GetDirectPermissionsAsync(userId.Value);   // user → permissions
        permissions = permissions.Union(directPermissions).Distinct().ToList();  // role ∪ direct
    }

    foreach (var permission in permissions)
        if (ShouldPassThrough(permission, requestPath, requestMethod))
            return true;

    return false;
}
```

Role এবং direct-grant query:

```csharp
public async Task<IList<RbacPermission>> GetPermissionsForRolesAsync(IEnumerable<Guid> roleIds)
{
    var roleIdList = roleIds.ToList();
    return await _db.RbacRolePermissions
        .Where(rp => roleIdList.Contains(rp.RoleId))
        .Select(rp => rp.Permission)
        .Where(p => p.IsActive)
        .Distinct().ToListAsync();
}

public async Task<IList<RbacPermission>> GetDirectPermissionsAsync(Guid userId)
    => await _db.RbacUserPermissions
        .Where(up => up.UserId == userId)
        .Select(up => up.Permission)
        .Where(p => p.IsActive)
        .Distinct().ToListAsync();
```

user-এর **কার্যকর permission set = (সমস্ত role permission-এর union) ∪ (direct user permission)**, `IsActive`-এ ফিল্টার করা।

## F.3 Route matching — `ShouldPassThrough` এবং `MatchPath`

এটাই সেই সঠিক glob algorithm যা সিদ্ধান্ত নেয় একটা permission request-কে cover করে কিনা:

```csharp
internal static bool ShouldPassThrough(RbacPermission permission, string requestPath, string requestMethod)
{
    if (string.IsNullOrEmpty(permission.HttpMethod) && string.IsNullOrEmpty(permission.HttpPath))
        return true;                                   // permission with no constraints = global allow

    if (permission.Slug == "*") return true;           // wildcard super-permission

    if (string.IsNullOrEmpty(permission.HttpPath)) return false;

    var pathLines = permission.HttpPath.Split('\n', StringSplitOptions.RemoveEmptyEntries);
    foreach (var pathLine in pathLines)
    {
        var line = pathLine.Trim();
        if (string.IsNullOrEmpty(line)) continue;

        string[] methods; string path;
        if (line.Contains(':'))                        // inline "GET,POST:/acare/*"
        {
            var colonIndex = line.IndexOf(':');
            methods = line[..colonIndex].Split(',', StringSplitOptions.RemoveEmptyEntries)
                         .Select(m => m.Trim().ToUpperInvariant()).ToArray();
            path = line[(colonIndex + 1)..];
        }
        else                                           // path only → use permission.HttpMethod column
        {
            path = line;
            methods = string.IsNullOrEmpty(permission.HttpMethod)
                ? Array.Empty<string>()
                : permission.HttpMethod.Split(',', StringSplitOptions.RemoveEmptyEntries)
                     .Select(m => m.Trim().ToUpperInvariant()).ToArray();
        }

        if (MatchPath(path.Trim('/'), requestPath.Trim('/')))
        {
            if (methods.Length == 0) return true;                              // no method restriction
            if (methods.Contains(requestMethod.ToUpperInvariant())) return true;
        }
    }
    return false;
}

internal static bool MatchPath(string pattern, string path)
{
    if (pattern == "*") return true;
    if (pattern.EndsWith('*'))                                                 // prefix glob e.g. "acare*"
    {
        var prefix = pattern.TrimEnd('*', '/');
        return path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase);
    }
    return string.Equals(pattern, path, StringComparison.OrdinalIgnoreCase);   // exact (case-insensitive)
}
```

**সহজ ভাষায় matching নিয়ম:**
- খালি method **এবং** খালি path সহ একটা permission = *সবকিছু allow*।
- `Slug == "*"` = *সবকিছু allow*।
- `HttpPath`-এ একাধিক newline দিয়ে আলাদা করা line থাকতে পারে; প্রতিটা line হয় `METHOD,METHOD:/path/*` অথবা শুধু `/path/*` (সেক্ষেত্রে row-এর `HttpMethod` column verb-গুলো সরবরাহ করে)।
- Path গুলো leading/trailing `/` trim করার পর **case-insensitive**ভাবে তুলনা করা হয়।
- `*` সবকিছু match করে; `foo*` `foo` দিয়ে শুরু হওয়া যে কোনো path match করে; অন্যথায় exact match।
- Verb list খালি ⇒ যে কোনো verb; অন্যথায় request method অবশ্যই উপস্থিত থাকতে হবে।

**কার্যকরী উদাহরণ** — seed করা `acare` permission:

```
Slug = "acare", HttpMethod = "GET,POST,PUT,DELETE", HttpPath = "/acare/*"
```

Request `POST /ACARE/Registration/Add` → `MatchPath("acare/*"→prefix "acare", "acare/registration/add")` = true; method `POST` ∈ {GET,POST,PUT,DELETE} → **allowed**। একটা single wildcard permission এভাবে একটা role-এর জন্য পুরো ACARE area আনলক করে।

## F.4 Slug-based চেক — `UserCanAsync`

declarative handler (§C.3), imperative guard (§C.6), এবং menu visibility (§F.5) দ্বারা ব্যবহৃত। এটা **slug** দিয়ে চেক করে, route দিয়ে নয়:

```csharp
public async Task<bool> UserCanAsync(IEnumerable<Guid> roleIds, string permissionSlug, Guid? userId = null)
{
    if (string.IsNullOrEmpty(permissionSlug)) return true;    // no slug required = allowed

    var roleIdList = roleIds.ToList();
    var hasRolePermission = await _db.RbacRolePermissions
        .Where(rp => roleIdList.Contains(rp.RoleId))
        .AnyAsync(rp => rp.Permission.IsActive &&
            (rp.Permission.Slug == permissionSlug || rp.Permission.Slug == "*"));
    if (hasRolePermission) return true;

    if (userId.HasValue)
        return await _db.RbacUserPermissions
            .Where(up => up.UserId == userId.Value)
            .AnyAsync(up => up.Permission.IsActive &&
                (up.Permission.Slug == permissionSlug || up.Permission.Slug == "*"));
    return false;
}
```

একটা `"*"` permission ধারণকারী role যে কোনো slug চেক pass করে।

## F.5 Menu / sidebar authorization — `RbacMenuService`

Menu visibility একই permission data-র একটা *তৃতীয়* প্রয়োগ (এটা access-এ প্রভাব ফেলে না — একটা লুকানো menu route এখনো URL দিয়ে reachable যদি না middleware-ও এটা block করে)। Source: [RbacMenuService.cs](HMS.Rbac/Services/RbacMenuService.cs)।

```csharp
public async Task<IList<RbacMenuNode>> GetVisibleMenuTreeAsync(IRbacUserContext userContext)
{
    if (await userContext.IsAdministratorAsync()) return await GetMenuTreeAsync();   // admins see all
    var roleIds = await userContext.GetUserRoleIdsAsync();
    var tree = await GetMenuTreeAsync();
    return await FilterVisibleAsync(tree, roleIds, isAdmin: false);
}

private async Task<bool> IsMenuItemVisibleAsync(RbacMenuNode node, IList<Guid> userRoleIds, bool isAdmin)
{
    if (isAdmin) return true;

    // 1) explicit permission slug on the menu (e.g. "dashboard")
    if (!string.IsNullOrEmpty(node.Permission))
        if (await _permissionService.UserCanAsync(userRoleIds, node.Permission)) return true;

    // 2) fallback: does any role-permission cover this menu's URI as a GET?
    if (!string.IsNullOrWhiteSpace(node.Uri))
    {
        var normalizedUri = NormalizeMenuUri(node.Uri);   // "/acare/registration" → "/ACARE/Registration"
        return await _permissionService.HasPermissionAsync(userRoleIds, normalizedUri, "GET");
    }
    return false;
}
```

একটা **parent/folder** node শুধু তখনই দেখানো হয় যদি এর ≥1 টা visible child থাকে (`FilterVisibleAsync`)। একটা **leaf** দেখানো হয় যদি এর `Permission` slug pass করে, অথবা এর URI একটা role permission দ্বারা `GET`-এর জন্য cover করা থাকে। এটা sidebar-কে middleware আসলে যা allow করবে তার সাথে lock-step রাখে।

## F.6 Permission row কোথা থেকে আসে (route → permission generation)

Permission গুলো **seed** করা হয়, per-controller লেখা হয় না। `RbacDataSeederService.SeedPermissionsAsync()` একটা fixed catalogue insert করে (slug দিয়ে upsert করা যাতে re-run নতুন entry ধরে)। Source: [RbacDataSeederService.cs](HMS.Rbac/Services/RbacDataSeederService.cs)।

```csharp
new() { Name = "ACARE Module",       Slug = "acare",               HttpMethod = "GET,POST,PUT,DELETE", HttpPath = "/acare/*" },
new() { Name = "Registration",       Slug = "acare.registration",  HttpMethod = "GET,POST,PUT,DELETE", HttpPath = "/acare/registration*" },
new() { Name = "WBM Module",         Slug = "wbm",                 HttpMethod = "GET,POST,PUT,DELETE", HttpPath = "/wbm/*" },
new() { Name = "Bed Map",            Slug = "wbm.bed-map",         HttpMethod = "GET",                 HttpPath = "/wbm/bedmap*" },
new() { Name = "Dashboard Access",   Slug = "dashboard",           HttpMethod = "GET",                 HttpPath = "/" },
// ... one coarse module permission ("/area/*") plus finer per-feature permissions, per module ...
```

**menu tree**-টা `HMS.Web` assembly-র উপর **reflection** দিয়ে (`DiscoverControllerMenus`) derive করা হয়: প্রতিটা public non-abstract `Controller` একটা menu item হয় (URI `/{Area}/{Controller}`), যদি না এটা `ExcludedControllers`-এ থাকে। এটা শুধু sidebar/menu row-এর জন্য — route permission নিজেরা উপরের হাতে-লেখা `SeedPermissionsAsync` list থেকে আসে।

---

# G. Security Edge Cases

## G.1 Token / cookie expiration handling

- **Cookie:** 8-ঘণ্টার sliding expiration, session-only (§B.4)। 8h নিষ্ক্রিয়তার পর cookie reject হয় → পরবর্তী request anonymous হিসেবে বিবেচিত হয় → 302 to login।
- **JWT (latent):** `AppSettings.TokenExpiresHours = 24`; validation শুধু signing key চেক করে (কোনো issuer/audience নেই, ডিফল্টের বাইরে কোনো clock-skew override নেই)।

## G.2 Refresh token flow

**নেই।** কোনো refresh-token mechanism নেই। Session ধারাবাহিকতা সম্পূর্ণভাবে sliding cookie-র উপর নির্ভর করে; এটা expire হলে user-কে আবার login করতে হয়।

## G.3 Logout mechanism

Source: [Logout.cshtml.cs](HMS.Web/Areas/Identity/Pages/Account/Logout.cshtml.cs)।

```csharp
[AllowAnonymous]
public class LogoutModel : PageModel
{
    public async Task<IActionResult> OnPost(string returnUrl = null)
    {
        await _signInManager.SignOutAsync();       // clears the Identity application cookie
        _logger.LogInformation("User logged out.");
        return returnUrl != null ? LocalRedirect(returnUrl) : RedirectToPage();
    }
}
```

`SignOutAsync()` auth cookie মুছে দেয়। Logout path গুলো RBAC `ExemptPaths` এবং operation-log `ExceptPaths` উভয়েই আছে, তাই logging out কখনো নিজে gate বা audit করা হয় না।

## G.4 Unauthorized (401) vs Forbidden (403)

| ধারণা | Trigger | HMS behaviour |
|---------|---------|---------------|
| **Unauthenticated (401→redirect)** | একটা non-anonymous endpoint-এ cookie নেই/expire হয়েছে | cookie handler → **302 `/Account/Login`** |
| **Forbidden by policy (403→redirect)** | authenticated, `[Authorize(policy)]` requirement পূরণ হয়নি | cookie handler → **302 `/Identity/Account/AccessDenied`** (`AccessDeniedPath`) |
| **Forbidden by route gate (raw 403)** | authenticated, policy pass, কিন্তু কোনো `rbac_permission` route cover করে না | `RbacPermissionMiddleware` → **খালি HTTP 403, empty body**, request short-circuit |

debug করার সময় এই পার্থক্য গুরুত্বপূর্ণ: **AccessDenied-এ redirect** = একটা declarative policy fail করেছে; একটা **ফাঁকা 403** = RBAC middleware কোনো covering permission পায়নি।

## G.5 কোনো account lockout নেই

`PasswordSignInAsync(..., lockoutOnFailure: false)` — ব্যর্থ password `AccessFailedCount` বাড়ায় **না** এবং কখনো `LockoutEnd` trigger করে না। application layer-এ কোনো brute-force throttling নেই।

## G.6 Inactive / soft-deleted user এখনো sign in করতে পারে

`ApplicationUser.IsActive`, `IsDeleted`, এবং `Status` বিদ্যমান কিন্তু login handler সরাসরি `PasswordSignInAsync` call করে, যা শুধু password চেক করে (এবং, `SignIn.RequireConfirmed* = false` হওয়ায়, email confirmation-ও নয়)। **sign-in-এ কোনো filter `IsDeleted`/`!IsActive` user বাদ দেয় না।** নিষ্ক্রিয় করা staff block করতে হলে সেই চেক যোগ করতে হবে (যেমন একটা custom `SignInManager`-এ বা একটা `OnValidatePrincipal` cookie event-এ) — এটা আজ বিদ্যমান নেই।

## G.7 Admin escape hatch role name দিয়ে

middleware এবং declarative handler উভয়েই `SuperAdmin` বা `Admin` role-এ থাকা যে কারো জন্য সমস্ত permission চেক bypass করে (`IsAdministratorAsync`, `ConstValue.UserRoleName`-এর সাথে match করে)। এই role-গুলোর নাম পরিবর্তন করা, বা একজন user-কে সেগুলো থেকে সরানো, সাথে সাথে bypass পরিবর্তন করে। Permission/menu row গুলোও seeder দ্বারা সেই role-গুলোতে সম্পূর্ণ map করা ([§8.4](#84-administrator--every-staff-mappings)) যাতে bypass এটাকে অপ্রয়োজনীয় করলেও data সামঞ্জস্যপূর্ণ থাকে।

## G.8 Security validation সারাংশ

- **CSRF:** Razor Pages + MVC anti-forgery token (`__RequestVerificationToken`) — `OperationLog.FilterFields`-এ তালিকাভুক্ত তাই এগুলো audit log-এ persist করা হয় না।
- **XSS:** auth cookie `HttpOnly`।
- **Transport:** `UseHttpsRedirection()` + `UseHsts()` (non-dev)।
- **Secrets:** `TokenSecretKey` বর্তমানে `appsettings.json`-এ placeholder `"tokentokentoken12345"` — যে কোনো বাস্তব deployment-এর জন্য অবশ্যই প্রতিস্থাপন করতে হবে।

---

# 8. Startup / Seeding Sequence

boot-এ তিনটা `IHostedService` চলে। এগুলো এই ক্রমে register (এবং তাই start) করা হয়:

1. `RbacSchemaHostedService`  ← প্রথমে register করা, `AddHmsRbac()`-এর ভেতরে
2. `RbacSeederHostedService`  ← এটাও `AddHmsRbac()`-এর ভেতরে
3. `ApplicationSeederHostedService` ← পরে register করা [Startup.cs:858](HMS.Web/Startup.cs#L858)-এ

```mermaid
sequenceDiagram
    autonumber
    participant Host as Generic Host
    participant Schema as RbacSchemaHostedService
    participant RbacSeed as RbacSeederHostedService
    participant AppSeed as ApplicationSeederHostedService
    participant DB as SQL Server (HMSDb)

    Host->>Schema: StartAsync()
    Schema->>DB: CREATE TABLE IF NOT EXISTS rbac_* (raw SQL, idempotent)
    Host->>RbacSeed: StartAsync()
    RbacSeed->>DB: SeedPermissionsAsync (upsert by slug)
    RbacSeed->>DB: SyncMenusAsync (reflect controllers → rbac_menus)
    RbacSeed->>DB: SeedAdministratorMappingsAsync (map ALL perms+menus to SuperAdmin/Admin)
    RbacSeed->>DB: SeedEveryStaffPermissionsAsync (hrm.my-duty → all non-Patient roles)
    Host->>AppSeed: StartAsync()
    AppSeed->>DB: ApplicationDbContext.MigrateAsync (EF migrations → rbac_users/roles/...)
    AppSeed->>DB: RbacDbContext.EnsureCreatedAsync
    AppSeed->>DB: Seed roles + admin/demo users (UserManager/RoleManager)
```

## 8.1 Schema bootstrap

`RbacSchemaHostedService` raw `IF OBJECT_ID(...) IS NULL CREATE TABLE ...` SQL চালিয়ে সমস্ত ছয়টা `rbac_*` টেবিল এবং তাদের index/constraint তৈরি করে। এটা try/catch-এ wrap করা এবং ব্যর্থতায় warning হিসেবে log করা হয় ("tables may already exist")। Source: [RbacSchemaHostedService.cs](HMS.Rbac/Services/RbacSchemaHostedService.cs)।

## 8.2 Permission seeding

`SeedPermissionsAsync` permission catalogue **slug দিয়ে** upsert করে, তাই একটা নতুন `new() { Slug = "…" }` entry যোগ করলে পরবর্তী restart-এ বিদ্যমান data মুছে না ফেলেই সেটা ধরা পড়ে।

## 8.3 Menu sync

`SyncMenusAsync` `HMS.Web`-এর প্রতিটা `Controller`-এর উপর reflect করে, এটাকে একটা group (area দিয়ে) ও একটা URI-তে map করে, `ExcludedControllers` / icon / title / sort override প্রয়োগ করে, এবং `rbac_menus` upsert করে।

## 8.4 Administrator ও every-staff mapping

`SeedAdministratorMappingsAsync` `SuperAdmin`/`Admin` role Id গুলো **`rbac_roles`-এর বিপরীতে raw SQL** দিয়ে খুঁজে বের করে (মনে রাখুন Identity role গুলো সেখানে থাকে), তারপর **প্রতিটা** active permission/menu-এর জন্য অনুপস্থিত `(roleId, permissionId)` `rbac_role_permissions`-এ এবং `(roleId, menuId)` `rbac_menu_roles`-এ insert করে:

```csharp
command.CommandText = "SELECT [Id] FROM [rbac_roles] WHERE [Name] IN ('SuperAdmin', 'Admin')";
// ... then map every active permission + menu to those roles ...
```

`SeedEveryStaffPermissionsAsync` এমন প্রতিটা role-কে `hrm.my-duty` grant করে যার নামে `Patient` **থাকে না**:

```csharp
private static readonly string[] EveryStaffPermissionSlugs = { "hrm.my-duty" };
command.CommandText = "SELECT [Id] FROM [rbac_roles] WHERE [Name] NOT LIKE '%Patient%'";
```

> **First-run ordering caveat:** যেহেতু `RbacSeederHostedService` `ApplicationSeederHostedService` role তৈরি করার *আগে* চলে, `SeedAdministratorMappingsAsync` একটা একদম নতুন database-এ **শূন্য** admin role পায় এবং কিছুই map করে না। Admin-রা এখনো কাজ করে (middleware role name দিয়ে bypass করে)। **পরবর্তী** startup-এ role গুলো বিদ্যমান থাকে এবং mapping backfill হয়। সব seed method idempotent, তাই এটা নিজে নিজে ঠিক হয়ে যায়।

---

# 9. Legacy Layer (এবং কেন এর বেশিরভাগ মৃত)

repository-তে এখনো একটা **first-generation** permission system আছে। কোনটা live আর কোনটা dead তা বোঝা অহেতুক খোঁজাখুঁজি প্রতিরোধ করে।

| Component | Status | নোট |
|-----------|--------|-------|
| `ApplicationPermission`, `ApplicationRolePermission`, `MenuPermission` টেবিল | **Data-only** | `ApplicationDbContext`-এ উপস্থিত; migration দ্বারা পড়া হয়, runtime gate দ্বারা নয় |
| `PermissionAuthorizationHandler` | **Registered but never invoked** | `PermissionRequirement` handle করে, যা আর কিছুই তৈরি করে না |
| `PermissionPolicyProvider` | **Disabled** | এর registration Startup-এ comment করা — `RbacPolicyProvider` দ্বারা প্রতিস্থাপিত |
| `PermissionRequirement` | **Orphaned** | শুধু `PermissionPolicyProvider` এটা তৈরি করত |
| `Permissions.*` constant slug (`Permissions.Conf.Warehouse`, …) | **Effectively admin-only** | এখনো legacy controller-এ; `RbacRequirement`-এ route করা, কিন্তু কোনো matching `rbac_permission` slug নেই, তাই শুধু admin-রা pass করে |

কেন legacy `[Authorize(Permissions.X)]` এখনো "যথেষ্ট কাজ করে": `RbacPolicyProvider.GetPolicyAsync` `"Permissions"` prefix match করে এবং একটা `RbacRequirement` তৈরি করে। `RbacAuthorizationHandler` admin-দের জন্য নিঃশর্ত সফল হয় এবং অন্যদের জন্য শুধু তখনই যদি একটা permission `Slug` আক্ষরিকভাবে `"Permissions.Conf.Warehouse"`-এর সমান হয়। যেহেতু seeder route-style slug নির্গত করে (`acare`, `wbm`, …), non-admin-রা policy fail করে এবং AccessDenied-এ redirect হয়। legacy `PermissionAuthorizationHandler` — যা সেই constant গুলো role **claim**-এর মাধ্যমে *বুঝত* — আর reachable নয় কারণ কোনো policy provider এর `PermissionRequirement` type নির্গত করে না।

**এককালীন data migration** — `RbacDataMigrationService.MigrateAsync` idempotent `NOT EXISTS`-guarded SQL দিয়ে legacy row গুলো RBAC টেবিলে copy করে। Source: [RbacDataMigrationService.cs](HMS.Rbac/Services/RbacDataMigrationService.cs)।

```sql
-- ApplicationPermissions → rbac_permissions
INSERT INTO rbac_permissions (Id, Name, Slug, HttpMethod, HttpPath, IsActive, Created)
SELECT ap.Id, LEFT(COALESCE(ap.Name,''),50), LEFT(COALESCE(ap.Slug,''),50), ap.HttpMethod, ap.UrlPath, 1, ap.Created
FROM ApplicationPermissions ap
WHERE ap.IsDeleted = 0 AND NOT EXISTS (SELECT 1 FROM rbac_permissions rp WHERE rp.Id = ap.Id);
-- (plus ApplicationRolePermissions → rbac_role_permissions, Menu → rbac_menus, MenuPermissions → rbac_menu_roles)
```

---

# Appendix: Database Relationship Diagram

```mermaid
erDiagram
    rbac_users ||--o{ rbac_user_roles : "has"
    rbac_roles ||--o{ rbac_user_roles : "assigned to"
    rbac_roles ||--o{ rbac_role_permissions : "granted"
    rbac_permissions ||--o{ rbac_role_permissions : "in"
    rbac_users ||--o{ rbac_user_permissions : "directly granted"
    rbac_permissions ||--o{ rbac_user_permissions : "in"
    rbac_roles ||--o{ rbac_menu_roles : "sees"
    rbac_menus ||--o{ rbac_menu_roles : "visible to"
    rbac_menus ||--o{ rbac_menus : "parent of"
    rbac_users ||--o{ rbac_operation_logs : "audited"

    rbac_users {
        Guid Id PK
        string UserName
        string NormalizedUserName
        string Email
        string PasswordHash "PBKDF2"
        string SecurityStamp
        string FullName
        string ImageUrl
        int Status
        bool IsActive
        bool IsDeleted
        datetime Created
    }
    rbac_roles {
        Guid Id PK
        string Name "SuperAdmin/Admin/Doctor/..."
        string NormalizedName
        int Status
        bool IsActive
    }
    rbac_user_roles {
        Guid UserId PK-FK
        Guid RoleId PK-FK
    }
    rbac_permissions {
        Guid Id PK
        string Name UK
        string Slug UK "acare / wbm.bed-map / *"
        string HttpMethod "GET,POST,PUT,DELETE"
        string HttpPath "/acare/* (glob)"
        bool IsActive
    }
    rbac_role_permissions {
        Guid RoleId PK "logical → rbac_roles.Id"
        Guid PermissionId PK-FK
    }
    rbac_user_permissions {
        Guid UserId PK "logical → rbac_users.Id"
        Guid PermissionId PK-FK
    }
    rbac_menus {
        Guid Id PK
        Guid ParentId FK "self"
        int Order
        string Title
        string Icon
        string Uri
        string Permission "slug"
        bool IsActive
    }
    rbac_menu_roles {
        Guid RoleId PK "logical → rbac_roles.Id"
        Guid MenuId PK-FK
    }
    rbac_operation_logs {
        Guid Id PK
        Guid UserId
        string Path
        string Method
        string Ip
        string Input "form JSON"
        datetime Created
    }
```

> **FK reality check:** `rbac_role_permissions`, `rbac_user_permissions`, এবং `rbac_menu_roles` থেকে `rbac_roles`/`rbac_users`-এ FK edge গুলো **শুধু logical** — সেই টেবিলগুলো `RbacDbContext`-এর, যেখানে `rbac_roles`/`rbac_users` `ApplicationDbContext`-এর। EF `PermissionId`/`MenuId` FK গুলো (একই context) enforce করে কিন্তু `RoleId`/`UserId` link গুলো (cross-context) করে না। এগুলো সামঞ্জস্যপূর্ণ কারণ উভয় context একটা database এবং একই Guid share করে।

---

## Quick Reference — "কখন কোথায় দেখব…"

| লক্ষণ | মূল কারণ ফাইল |
|---------|-----------------|
| অপ্রত্যাশিতভাবে `/Account/Login`-এ redirect | global `AuthorizeFilter` ([Startup.cs:98](HMS.Web/Startup.cs#L98)) — request anonymous |
| `/Identity/Account/AccessDenied`-এ redirect | একটা `[Authorize(policy)]` fail করেছে → [RbacAuthorizationHandler.cs](HMS.Rbac/Authorization/RbacAuthorizationHandler.cs) |
| একটা link ক্লিক করার পর ফাঁকা **403** page | [RbacPermissionMiddleware.cs](HMS.Rbac/Middleware/RbacPermissionMiddleware.cs) — user-এর role-গুলোর জন্য কোনো `rbac_permission` route cover করে না |
| sidebar থেকে একটা menu item অনুপস্থিত | [RbacMenuService.cs](HMS.Rbac/Services/RbacMenuService.cs) `IsMenuItemVisibleAsync` |
| একটা role-কে একটা area-তে access দিতে হবে | area-র `rbac_permission`-এর সাথে role-কে link করে একটা `rbac_role_permissions` row insert করুন (যেমন `/RbacSeed` বা `PermissionMatrix`-এর মাধ্যমে) |
| একটা একদম নতুন protected route যোগ করা | `SeedPermissionsAsync`-এ একটা `new RbacPermission{ Slug, HttpMethod, HttpPath }` যোগ করুন এবং এটাকে role-এ map করুন |
| session length / cookie behaviour পরিবর্তন | `ConfigureApplicationCookie` ([Startup.cs:866](HMS.Web/Startup.cs#L866)) |

*Document generated from source at branch `feat/777-pams-module`. All code excerpts are verbatim from the repository.*
