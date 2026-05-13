# ASP.NET Permissions Mastery (Bangla)

> এই একটা doc পড়লে তুমি ASP.NET এর permission/security system পুরো বুঝে যাবা।
> HMS project এর real code দিয়ে example দেওয়া আছে। তাই কোনো কিছু abstract লাগবে না।

---

## সূচিপত্র

1. [Authentication vs Authorization — পার্থক্য](#1-auth-vs-authz)
2. [Cookie Authentication কীভাবে কাজ করে](#2-cookie-authentication)
3. [JWT Authentication কীভাবে কাজ করে](#3-jwt-authentication)
4. [HMS এ Cookie + JWT একসাথে কেন](#4-cookie--jwt-একসাথে)
5. [ASP.NET Identity — User, Role, Claim](#5-aspnet-identity)
6. [Claims — সবচেয়ে গুরুত্বপূর্ণ concept](#6-claims)
7. [Authorization 3 ধরনের — Role, Policy, Claim](#7-three-types-of-authz)
8. [Policy-based Authorization deep dive](#8-policy-based)
9. [RBAC কী এবং কেন](#9-rbac)
10. [HMS এর custom RBAC system](#10-hms-rbac)
11. [Permission middleware কীভাবে কাজ করে](#11-permission-middleware)
12. [Controller এ permission apply করা](#12-controller-permission)
13. [View এ permission check](#13-view-permission)
14. [সাধারণ ভুল এবং সমাধান](#14-common-mistakes)
15. [Cheat sheet](#15-cheat-sheet)

---

## 1. Auth vs Authz

দুইটা শব্দ একসাথে আসে কিন্তু আলাদা কাজ:

| শব্দ | বাংলা | প্রশ্ন | উদাহরণ |
|---|---|---|---|
| **Authentication** | "তুমি কে?" | User কি login করা? | username + password check |
| **Authorization** | "তুমি কী করতে পারো?" | এই user কি এই page দেখতে পারবে? | Admin only page |

**মনে রাখার trick:**
- Authe**nt**ication → ide**nt**ity (পরিচয়)
- Autho**riz**ation → **riz**ulna (permission)

HMS এ:
```
Login করলে → Authentication
Lab Order create button দেখানো না দেখানো → Authorization
```

---

## 2. Cookie Authentication

### কীভাবে কাজ করে (step by step)

1. User browser এ username + password দেয়
2. Server check করে — ঠিক হলে একটা **cookie** তৈরি করে
3. Cookie তে user এর identity (encrypted) থাকে
4. প্রতিটা request এ browser নিজে cookie পাঠায়
5. Server cookie decrypt করে — user কে চিনে

### HMS এর code

`HMS.Web/Startup.cs` এ:

```csharp
services.AddAuthentication(options => {
    options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
})
.AddCookie(options => {
    options.LoginPath = "/Account/Login";
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
});
```

### Cookie এর সমস্যা

- শুধু browser এ কাজ করে — mobile app এ না
- CSRF attack এ vulnerable (anti-forgery token লাগে)
- Cross-domain হলে ঝামেলা

---

## 3. JWT Authentication

JWT = **J**SON **W**eb **T**oken

### কীভাবে কাজ করে

1. User login করে — server একটা **token** return করে (একটা long string)
2. Client সেই token store করে (localStorage / app memory)
3. প্রতিটা request এ header এ পাঠায়:
   ```
   Authorization: Bearer eyJhbGc...
   ```
4. Server token signature verify করে — ঠিক হলে user identify করে

### JWT এর গঠন

তিনটা অংশ — dot দিয়ে separate:
```
header.payload.signature
```

- **header**: কোন algorithm (HS256 ইত্যাদি)
- **payload**: user info (claims) — base64 encoded, encrypted না!
- **signature**: server এর secret key দিয়ে sign করা

**গুরুত্বপূর্ণ:** payload encrypted না — just encoded। তাই password রাখা যাবে না।

### Token verify কীভাবে হয়

Server এর কাছে secret key আছে। সে signature recalculate করে — match করলে token genuine।

---

## 4. Cookie + JWT একসাথে

HMS দুইটাই use করে কেন?

- **Cookie**: MVC web pages (browser থেকে) — automatic, simple
- **JWT**: API endpoints (mobile app, JS fetch) — flexible, stateless

`Startup.cs` এ দুইটা scheme add করা থাকে:

```csharp
services.AddAuthentication()
    .AddCookie("Cookies", options => { ... })
    .AddJwtBearer("Bearer", options => { ... });
```

Controller এ specify করা যায় কোনটা use করবে:

```csharp
[Authorize(AuthenticationSchemes = "Bearer")]
public class ApiController : ControllerBase { }
```

---

## 5. ASP.NET Identity

Identity হলো built-in user management system। তিনটা main table:

- **AspNetUsers** — user info (id, username, email, password hash)
- **AspNetRoles** — role list (Admin, Doctor, Nurse, Receptionist)
- **AspNetUserRoles** — কোন user কোন role এ (many-to-many)

### Password কীভাবে store হয়

Plain password **কখনো store করা হয় না**। Hash করে রাখা হয়:

```
HMSapp@12345  →  AQAAAAEAACcQAAAAEN8...
```

Hash algorithm: PBKDF2 (default), salt + iterations সহ। Brute-force প্রায় অসম্ভব।

### Login কীভাবে কাজ করে

```csharp
var result = await _signInManager.PasswordSignInAsync(username, password, ...);
```

Behind the scene:
1. Username দিয়ে user find
2. Password hash + stored hash compare
3. Match হলে cookie set করে

---

## 6. Claims

Claim = user সম্পর্কে একটা **statement** ("দাবি")।

Example:
```
ClaimType: "name",          ClaimValue: "Bappy"
ClaimType: "email",         ClaimValue: "szahid@gmail.com"
ClaimType: "role",          ClaimValue: "Admin"
ClaimType: "DepartmentId",  ClaimValue: "5"
```

### Claims কোথায় থাকে

- **Cookie auth এ**: cookie এর ভিতরে encrypted
- **JWT এ**: token এর payload অংশে

### Code এ access

```csharp
var name = User.Identity.Name;
var email = User.FindFirst(ClaimTypes.Email)?.Value;
var deptId = User.FindFirst("DepartmentId")?.Value;
```

### কেন important

Authorization decision গুলো claims দেখে নেওয়া হয়। Role-ও আসলে একটা claim (`ClaimTypes.Role`)।

---

## 7. Three Types of Authz

ASP.NET এ তিনভাবে authorize করা যায়:

### a) Role-based (পুরানো way)

```csharp
[Authorize(Roles = "Admin")]
public IActionResult Settings() { ... }

[Authorize(Roles = "Admin,Doctor")]
public IActionResult Patients() { ... }
```

**সমস্যা:** Hard-coded role name। নতুন role add করলে code change লাগে।

### b) Policy-based (modern way)

```csharp
[Authorize(Policy = "CanEditPatient")]
public IActionResult Edit(int id) { ... }
```

Policy define করা থাকে startup এ:

```csharp
services.AddAuthorization(options => {
    options.AddPolicy("CanEditPatient", policy =>
        policy.RequireClaim("Permission", "patient.edit"));
});
```

### c) Claim-based

```csharp
[Authorize(Policy = "MustBeDoctor")]
// policy: RequireClaim(ClaimTypes.Role, "Doctor")
```

**Winner: Policy-based** — flexible, testable, extendable।

---

## 8. Policy-based Deep Dive

Policy = একটা **rule** + একটা **handler**।

### 3 components

1. **Requirement** — কী লাগবে (data class)
2. **Handler** — কীভাবে check করবে (logic)
3. **Policy** — কোন requirement দরকার (registration)

### HMS এর example

`HMS.Rbac/Authorization/RbacRequirement.cs`:
```csharp
public class RbacRequirement : IAuthorizationRequirement
{
    public string Permission { get; }
    public RbacRequirement(string permission) => Permission = permission;
}
```

`HMS.Rbac/Authorization/RbacAuthorizationHandler.cs`:
```csharp
public class RbacAuthorizationHandler : AuthorizationHandler<RbacRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context, RbacRequirement requirement)
    {
        if (await _userContext.IsAdministratorAsync()) {
            context.Succeed(requirement);  // admin সব পারে
            return;
        }
        var roleIds = await _userContext.GetUserRoleIdsAsync();
        if (await _permissionService.UserCanAsync(roleIds, requirement.Permission))
            context.Succeed(requirement);
    }
}
```

### Dynamic policy — `RbacPolicyProvider`

HMS এ policy name যেকোনো permission হতে পারে। তাই প্রতিটা manually register না করে একটা **PolicyProvider** আছে যেটা runtime এ policy বানায়।

```csharp
services.AddSingleton<IAuthorizationPolicyProvider, RbacPolicyProvider>();
services.AddScoped<IAuthorizationHandler, RbacAuthorizationHandler>();
```

ফলে যেকোনো permission string সরাসরি use করা যায়:
```csharp
[Authorize(Policy = "lab.order.create")]
```

কোনো manual `AddPolicy` লাগে না।

---

## 9. RBAC

RBAC = **R**ole **B**ased **A**ccess **C**ontrol

### মূল ধারণা

User → Role → Permission

- User কে directly permission না দিয়ে **Role** এ assign করো
- Role এ permissions থাকে
- User যেই role এ, সেই permissions পায়

### কেন ভালো

- নতুন user add — শুধু role assign
- Permission change — শুধু role এ change, সব user automatic update
- Audit সহজ — "Doctor role এর কী কী আছে?" একটা query

### সীমাবদ্ধতা

Pure RBAC এ "Dr. Karim শুধু তার নিজের ward এর patient দেখবে" — এই rule express করা কঠিন। তখন **ABAC** (attribute-based) বা **resource-based** authorization লাগে।

---

## 10. HMS RBAC

HMS এ Microsoft built-in RBAC use না করে **custom RBAC** বানানো। কারণ:

- Permission gulo database driven (admin UI থেকে change করা যায়)
- Menu visibility পর্যন্ত permission দিয়ে control
- Operation log — কে কখন কী করল track

### Tables (HMS.Rbac/Entities)

| Entity | কাজ |
|---|---|
| `RbacPermission` | সব available permission (e.g. "lab.order.create") |
| `RbacRolePermission` | Role ↔ Permission mapping |
| `RbacUserPermission` | User কে direct permission দেওয়া (override) |
| `RbacMenu` | Sidebar menu items |
| `RbacMenuRole` | কোন role কোন menu দেখবে |
| `RbacOperationLog` | কে কোন action করল |

### Services

| Service | কাজ |
|---|---|
| `IRbacPermissionService` | Permission check + CRUD |
| `IRbacRolePermissionService` | Role এ permission attach/detach |
| `IRbacUserContext` | Current user info (roles, isAdmin) |
| `IRbacMenuService` | Menu filter by user permission |
| `IRbacOperationLogService` | Log save |

---

## 11. Permission Middleware

`HMS.Rbac/Middleware/RbacPermissionMiddleware.cs` — প্রতিটা request এ:

1. Route + HTTP method থেকে required permission detect করে
2. User এর permission list এর সাথে match করে
3. Match না হলে 403 Forbidden return

`RbacOperationLogMiddleware` — successful request এর পর log table এ entry insert।

### Pipeline order (Startup.cs)

```
UseRouting()
UseAuthentication()      // তুমি কে?
UseAuthorization()       // তুমি allowed কি?
UseRbacPermission()      // custom permission check
UseRbacOperationLog()    // log
UseEndpoints()
```

**Order important** — Authentication আগে, তারপর Authorization, তারপর custom middleware।

---

## 12. Controller Permission

### সহজ way — Attribute

```csharp
[Authorize(Policy = "patient.view")]
public class PatientController : Controller { ... }
```

### Action-level

```csharp
public class PatientController : Controller
{
    [Authorize(Policy = "patient.view")]
    public IActionResult Index() { ... }

    [Authorize(Policy = "patient.edit")]
    public IActionResult Edit(int id) { ... }

    [Authorize(Policy = "patient.delete")]
    public IActionResult Delete(int id) { ... }
}
```

### Programmatic check (within action)

```csharp
if (!await _permissionGuard.UserCanAsync("patient.delete"))
    return Forbid();
```

HMS এ `RbacPermissionGuard` service আছে এই কাজের জন্য।

---

## 13. View Permission

Razor view এ button hide/show:

```cshtml
@inject HMS.Rbac.Services.IRbacUserContext UserContext
@inject HMS.Rbac.Services.IRbacPermissionService PermissionService

@if (await PermissionService.UserCanAsync(
        await UserContext.GetUserRoleIdsAsync(), "patient.delete"))
{
    <button class="btn btn-danger">Delete</button>
}
```

বা tag helper বানানো যায়:

```cshtml
<button hms-permission="patient.delete">Delete</button>
```

(custom tag helper এ check করে render বা skip)

---

## 14. Common Mistakes

### ভুল 1: Authentication আর Authorization গুলিয়ে ফেলা

```csharp
// ভুল ভাবা: [Authorize] মানে login চেক করছি
[Authorize]  // আসলে: শুধু login + ANY role যথেষ্ট
```

`[Authorize]` শুধু = "logged in হতে হবে"। Permission alada চেক করো।

### ভুল 2: Permission শুধু UI তে check

UI তে button hide করা **enough না**। API call directly করে যে কেউ access নিতে পারে। **Server side এ অবশ্যই check** করতে হবে।

### ভুল 3: Hard-coded role check

```csharp
if (User.IsInRole("Admin"))  // bad
```

ভবিষ্যতে "SuperAdmin" add করলে সব জায়গায় change করতে হবে। Policy use করো।

### ভুল 4: Password log/expose করা

Exception log এ password চলে যেতে পারে। Always log filter use করো।

### ভুল 5: JWT token long-lived রাখা

JWT revoke করা যায় না easily। তাই short-lived (15 min) + refresh token pattern use করো।

### ভুল 6: HTTPS ছাড়া cookie

Cookie http এ যাবে → MITM attack → session hijack।

```csharp
options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
```

---

## 15. Cheat Sheet

### Authorize attribute

```csharp
[Authorize]                              // logged in user
[Authorize(Roles = "Admin")]             // specific role
[Authorize(Roles = "Admin,Doctor")]      // any of these roles
[Authorize(Policy = "patient.edit")]     // policy/permission
[AllowAnonymous]                         // public, even inside [Authorize] controller
```

### Current user info

```csharp
User.Identity.IsAuthenticated
User.Identity.Name
User.IsInRole("Admin")
User.FindFirst(ClaimTypes.Email)?.Value
User.HasClaim("Permission", "patient.edit")
```

### Manual sign in / out

```csharp
await _signInManager.PasswordSignInAsync(user, password, isPersistent, lockoutOnFailure);
await _signInManager.SignOutAsync();
```

### Add a claim at login

```csharp
var claims = new List<Claim> {
    new Claim("DepartmentId", "5"),
    new Claim("Permission", "patient.view")
};
await _signInManager.SignInWithClaimsAsync(user, isPersistent: false, claims);
```

### Policy registration (static)

```csharp
services.AddAuthorization(options => {
    options.AddPolicy("CanEditPatient",
        p => p.RequireClaim("Permission", "patient.edit"));
});
```

### Policy registration (dynamic — like HMS)

```csharp
services.AddSingleton<IAuthorizationPolicyProvider, MyPolicyProvider>();
services.AddScoped<IAuthorizationHandler, MyHandler>();
```

---

## শেখার ৩ দিনের plan

| দিন | কাজ |
|---|---|
| Day 1 | Section 1-6 পড়ো। HMS এ login → cookie inspect (DevTools → Application → Cookies) |
| Day 2 | Section 7-11 পড়ো। `HMS.Rbac/` folder এর সব file পড়ে দেখো |
| Day 3 | Section 12-15 + একটা নতুন permission add করে test করো |

---

**সম্পর্কিত doc:**
- [docs/modules/RBAC_BANGLA.md](../modules/RBAC_BANGLA.md) — HMS RBAC এর module-level guide
- [ASPNET-MIDDLEWARE-BANGLA.md](ASPNET-MIDDLEWARE-BANGLA.md) — middleware কীভাবে কাজ করে
