# RBAC শেখার গাইড — বাংলায় Step-by-step

> এই doc-টা **শুধু "অ্যাপ্লিকেশন কীভাবে চালাবে"** না।
> **"ভিতরে কী হচ্ছে"** — কোন ক্লাস কাকে call করে, প্রতিটা variable-এর মান কী হয়, কেন এভাবে design করা — সব line by line বুঝিয়ে দেওয়া হয়েছে।
>
> পড়ার পরে আপনি নিজের project-এ একই system লিখতে পারবেন। এবং HMS-এর code আরো সহজে read করতে পারবেন।
>
> **লাগবে:** Visual Studio (অথবা VS Code), HMS project clone করা, একটু C# পড়তে পারা।

---

## সূচিপত্র

- [Chapter 1 — Concept: RBAC কী আর কেন](#chapter-1--concept)
- [Chapter 2 — একটা Request ভিতরে ভিতরে কী যাত্রা করে](#chapter-2--request-journey)
- [Chapter 3 — Permission Match লজিক হাতে-কলমে](#chapter-3--permission-match)
- [Chapter 4 — Menu Filter — সাইডবার কীভাবে বানে](#chapter-4--menu-filter)
- [Chapter 5 — Seeder — App start হলে কী কী হয়](#chapter-5--seeder)
- [Chapter 6 — তিন পদ্ধতি check (Middleware/Attribute/Guard) — কোনটা কখন](#chapter-6--three-methods)
- [Chapter 7 — Operation Log — Audit Trail-এর জাদু](#chapter-7--operation-log)
- [Chapter 8 — Common Mistake + ফিক্স](#chapter-8--mistakes)
- [Chapter 9 — Cheat Sheet (এক পাতায় সব)](#chapter-9--cheatsheet)
- [Chapter 10 — Final Project: নিজে একটা module-এ permission যোগ করুন](#chapter-10--final-project)

---

## Chapter 1 — Concept

### ১.১ সমস্যাটা কী?

ধরা যাক আপনি একটা hospital management system বানাচ্ছেন। ২০ ধরনের user থাকবে — Doctor, Nurse, Receptionist, Lab Technician, Pharmacist, Accountant, HR Manager, ITAdmin...

প্রতি user-এর আলাদা **অধিকার (privileges)**:

| User | কী করতে পারবে? | কী পারবে না? |
|------|----------------|----------------|
| Doctor | Prescription লিখবে, Patient profile দেখবে | Payroll edit করতে পারবে না |
| Receptionist | Patient register করবে, Bill তৈরি করবে | Lab Test cancel করতে পারবে না |
| Lab Tech | Lab order receive করবে, result entry দেবে | Discharge করতে পারবে না |
| Accountant | সব Invoice দেখবে, payment entry দেবে | Doctor schedule change করতে পারবে না |

**সমস্যা:** যদি code-এ এভাবে লেখেন —
```csharp
if (user.Role == "Doctor") { /* show prescription */ }
else if (user.Role == "Nurse") { /* hide button */ }
// ... ২০টা role × ১০০টা page = ২০০০ if-else 🤯
```
— তাহলে maintenance impossible হয়ে যাবে। নতুন role যোগ করলে সব file খুঁজে edit করতে হবে।

### ১.২ সমাধান: RBAC

**RBAC = Role-Based Access Control**

```
User ─owns→ Role ─owns→ Permissions ─protect→ Pages/APIs
```

- Code-এ লেখা থাকে শুধু "এই page-এর জন্য `pcare.prescription` permission দরকার"।
- Database-এ row আছে: Doctor role-এর কাছে `pcare.prescription` permission আছে।
- Code change করতে হয় না — DB row add/remove করলেই access বদলায়।

### ১.৩ পাঁচটা মূল entity (এগুলো মুখস্থ করুন)

| Entity | কী | বাস্তব উদাহরণ |
|--------|------|----------------|
| **User** | যিনি login করেন | Dr. Rahim, Receptionist Aysha |
| **Role** | পদ / জব title | "Doctor", "Receptionist" |
| **Permission** | একটা specific কাজ | "Prescription লেখা", slug = `pcare.prescription` |
| **Menu** | Sidebar-এ visible link | "Prescription" → `/PCARE/Prescription` |
| **Operation Log** | কে কখন কী URL hit করেছে — audit | (history table) |

### ১.৪ HMS-এ structure

HMS-এ এই system-টা একটা **আলাদা C# project**-এ আছে: `HMS.Rbac/`। কেন আলাদা?

**কারণ:** Reusability। কাল যদি আপনি ভিন্ন একটা app বানান (Pharmacy POS, School Management), তাহলে `HMS.Rbac.dll` reference করেই RBAC সিস্টেম পাবেন। অন্য project থেকে কিছু import করে না — pure standalone।

> 🎯 **Try yourself #1:** Visual Studio-তে `HMS.Rbac` project-এর references দেখুন। শুধু `EntityFrameworkCore` আর `Microsoft.AspNetCore.Authorization` reference আছে। `HMS.Entities` বা `HMS.Repository` reference **নাই** — এই decoupling-এর কারণে এটা library হিসেবে কাজ করে।

---

## Chapter 2 — Request Journey

এবার আমরা একটা actual request follow করব — শুরু থেকে শেষ পর্যন্ত। ধরা যাক:

> Receptionist Aysha login করা আছে। সে browser-এ ক্লিক করল `Prescription` মেনু। Browser থেকে যাচ্ছে: `GET /pcare/prescription`।

কী কী হবে? আসুন দেখি।

### ২.১ যাত্রার মানচিত্র

```
[Browser] ─→ Kestrel ─→ UseAuthentication ─→ UseAuthorization
                              │                    │
                              ▼                    ▼
                       ClaimsPrincipal      [Authorize(...)]
                       (User identified)    handler runs
                              │                    │
                              └────────┬───────────┘
                                       ▼
                          RbacOperationLogMiddleware (log)
                                       │
                                       ▼
                          RbacPermissionMiddleware (gate)
                                       │
                                       ▼
                               Controller Action
                                       │
                                       ▼
                                  View Render
                                       │
                                       ▼
                                  [Browser]
```

### ২.২ Stop #1 — Authentication (তুমি কে?)

ব্রাউজার cookie পাঠায়:
```
GET /pcare/prescription HTTP/1.1
Cookie: .AspNetCore.Identity=CfDJ8...encrypted...
```

`UseAuthentication()` middleware:
1. Cookie decrypt করে।
2. Inside আছে claims — যেমন `sub=aysha-guid`, `role=Receptionist`।
3. একটা **`ClaimsPrincipal`** object বানিয়ে `HttpContext.User`-এ বসায়।

**Important:** এই middleware decide করে না user "কী পারবে" — শুধু "কে" সেটা।

```csharp
// HMS.Web/Startup.cs (simplified)
app.UseAuthentication();   // ← এই stop
app.UseAuthorization();
app.UseHmsRbac();
```

> 🎯 **Try yourself #2:** Login করার পর F12 → Application → Cookies দেখুন। `.AspNetCore.Identity.Application` cookie-টা open করুন — একটা long encrypted string। Server এটা decrypt করেই আপনার identity পায়।

### ২.৩ Stop #2 — Authorization Handler (controller-এ Authorize attribute থাকলে)

ধরা যাক controller-এ লেখা:
```csharp
[Authorize(Policy = "pcare.prescription")]
public class PrescriptionController : Controller { ... }
```

এখন `UseAuthorization()` middleware জিজ্ঞেস করবে: "এই `pcare.prescription` policy-টা কী?" বিল্ট-ইন ASP.NET-এ এই policy নেই — তাহলে?

এখানে **জাদু হয়**: `RbacPolicyProvider` সব unknown policy ধরে ফেলে।

```csharp
// HMS.Rbac/Authorization/RbacPolicyProvider.cs
public Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
{
    // যেকোনো policy → automatically RbacRequirement-এ wrap কর
    var policy = new AuthorizationPolicyBuilder();
    policy.AddRequirements(new RbacRequirement(policyName));
    return Task.FromResult<AuthorizationPolicy?>(policy.Build());
}
```

মানে: code-এ `[Authorize(Policy="X")]` লিখলে X একটা slug হিসেবে treat হবে।

তারপর `RbacAuthorizationHandler` সেই requirement check করে:

```csharp
protected override async Task HandleRequirementAsync(
    AuthorizationHandlerContext context, RbacRequirement requirement)
{
    // 1. login করা নাই? skip
    if (!context.User.Identity.IsAuthenticated) return;

    // 2. SuperAdmin? সব পাস
    if (await _userContext.IsAdministratorAsync())
    { context.Succeed(requirement); return; }

    // 3. user-এর role-এ সেই slug আছে কি?
    var roleIds = await _userContext.GetUserRoleIdsAsync();
    if (await _permissionService.UserCanAsync(roleIds, requirement.Permission))
        context.Succeed(requirement);  // পাস
    // ← Succeed না করলে authorization fail → 403
}
```

**শেখার পয়েন্ট:** Policy-provider + handler মিলিয়ে যেকোনো string-কে permission slug বানিয়ে treat করা যায়। এটা ASP.NET Core-এর extensibility-র সুন্দর example।

> 🎯 **Try yourself #3:** `HMS.Web/Areas/PCARE/Controllers/` folder-এ যান। কোন controller-গুলোতে `[Authorize(Policy=...)]` আছে দেখুন। অনেক controller-এ এটা নেই — মানে শুধু middleware-ভিত্তিক protection।

### ২.৪ Stop #3 — Operation Log Middleware (log লিখে)

```csharp
// HMS.Rbac/Middleware/RbacOperationLogMiddleware.cs (simplified)
public async Task InvokeAsync(HttpContext context, ...)
{
    if (!_options.OperationLog.Enable) { await _next(context); return; }
    if (!context.User.Identity.IsAuthenticated) { await _next(context); return; }

    var userId = userContext.GetUserId();
    var path   = context.Request.Path.Value;
    var method = context.Request.Method;
    var ip     = GetClientIp(context);

    string input = "";
    if (context.Request.HasFormContentType)
    {
        var form = await context.Request.ReadFormAsync();
        var dict = form.ToDictionary(f => f.Key, f => f.Value.ToString());
        input = JsonSerializer.Serialize(dict);
        // password, token-এর মত field filter হয়ে যাবে
    }

    await logService.LogAsync(userId.Value, path, method, ip, input);
    await _next(context);
}
```

DB-তে এক row বসে — যেমন:
```
UserId: aysha-guid
Path:   /pcare/prescription/save
Method: POST
Ip:     192.168.1.5
Input:  {"PatientId":"...","Drug":"Napa","Dose":"500mg"}
```

**শেখার পয়েন্ট:** Cross-cutting concern (যেমন logging) middleware-এ রাখলে controller-এ লিখতে হয় না। এটা DRY principle।

> 🎯 **Try yourself #4:** SQL Server Management Studio খুলে `SELECT TOP 10 * FROM rbac_operation_logs ORDER BY Created DESC` চালান। নিজে login করে কোনো page open করুন — refresh করে log row দেখুন।

### ২.৫ Stop #4 — Permission Middleware (route-ভিত্তিক gate)

এটা RBAC-এর **মূল security gate**। কোড:

```csharp
public async Task InvokeAsync(HttpContext context, ...)
{
    if (!_options.CheckRoutePermission) { await _next(context); return; }       // disabled

    if (!context.User.Identity.IsAuthenticated) { await _next(context); return; }// not logged in

    if (IsExemptPath(requestPath)) { await _next(context); return; }            // /Login etc.

    if (await userContext.IsAdministratorAsync()) { await _next(context); return; } // admin bypass

    var roleIds = await userContext.GetUserRoleIdsAsync();
    var hasPermission = await permissionService.HasPermissionAsync(
        roleIds, requestPath, requestMethod, userId);

    if (!hasPermission)
    {
        context.Response.StatusCode = 403;
        return;        // ← stop, controller-এ পৌঁছাবে না
    }

    await _next(context);   // ← পাস হলে controller-এ যাবে
}
```

`HasPermissionAsync` কী করে? পরের chapter-এ বিস্তারিত। আপাতত মনে রাখুন:

> "User-এর সব role-এর সব active permission DB থেকে load কর। প্রতিটায় check কর — request-এর URL+method-এর সাথে match করে কি না। একটা match হলেই পাস।"

### ২.৬ Stop #5 — Controller Action

পাস হলে এতক্ষণে controller method run হয়:
```csharp
public IActionResult Index()
{
    var model = new PrescriptionModel();
    return View(model);
}
```

View render হয়ে browser-এ গিয়ে user দেখে। মোট সময়: ৫-৫০ মিলিসেকেন্ড।

### ২.৭ এই যাত্রার সারমর্ম

| Stop | কাজ | যদি fail করে |
|------|------|----------------|
| 1. Authentication | User-কে identify | 401 (login redirect) |
| 2. Authorization handler | Attribute-এর policy check | 403 |
| 3. OperationLog middleware | Log লিখে (কখনো fail হয় না, শুধু log) | Request continue করে |
| 4. Permission middleware | Route-এর জন্য permission আছে কি | 403 |
| 5. Controller | আসল কাজ | Exception → 500 |

> 🎯 **Exercise #1:** নিজের ভাষায় ব্যাখ্যা করুন — যদি Stop 4 না থাকত আর শুধু Stop 2 থাকত (অর্থাৎ শুধু `[Authorize(Policy=...)]`), তাহলে কী সমস্যা হতো?
> **হিন্ট:** কত হাজার controller-এ attribute লিখতে হবে? নতুন developer ভুলে attribute না দিলে?

---

## Chapter 3 — Permission Match

এটা RBAC-এর হার্ট। একটু কঠিন তাই ধৈর্য রাখুন।

### ৩.১ Permission row-তে কী থাকে?

```csharp
public class RbacPermission
{
    public Guid    Id          { get; set; }
    public string  Name        { get; set; }  // "Prescription"
    public string  Slug        { get; set; }  // "pcare.prescription"
    public string? HttpMethod  { get; set; }  // "GET,POST,PUT,DELETE"
    public string? HttpPath    { get; set; }  // "/pcare/prescription*"
    public bool    IsActive    { get; set; }
}
```

দুইটা use:
- **Slug** = কোডে identify করার জন্য (`[Authorize(Policy="pcare.prescription")]`-এ ব্যবহার হয়)।
- **HttpMethod/HttpPath** = middleware যখন URL match করবে তখন।

### ৩.২ `HasPermissionAsync` — দুই step

```csharp
public async Task<bool> HasPermissionAsync(
    IEnumerable<Guid> roleIds, string requestPath, string requestMethod, Guid? userId = null)
{
    // Step A — user-এর সব permission load
    var permissions = await GetPermissionsForRolesAsync(roleIds);
    if (userId.HasValue)
    {
        var direct = await GetDirectPermissionsAsync(userId.Value);
        permissions = permissions.Union(direct).Distinct().ToList();
    }

    // Step B — প্রতিটা permission-এ check
    foreach (var p in permissions)
        if (ShouldPassThrough(p, requestPath, requestMethod))
            return true;

    return false;
}
```

**Step A** SQL-এ হয় এভাবে (EF generate করে):
```sql
SELECT DISTINCT p.*
FROM rbac_role_permissions rp
JOIN rbac_permissions p ON rp.PermissionId = p.Id
WHERE rp.RoleId IN (@p0, @p1, ...)
  AND p.IsActive = 1
```

**Step B** হলো `ShouldPassThrough` — নিচে বিস্তারিত।

### ৩.৩ `ShouldPassThrough` — হাতে-কলমে চালানো

ধরা যাক এই permission row DB-তে আছে:
```
Slug:       pcare.prescription
HttpMethod: GET,POST,PUT,DELETE
HttpPath:   /pcare/prescription*
```

আর request আসল: `POST /pcare/prescription/save`

**কোড** (simplified):
```csharp
internal static bool ShouldPassThrough(RbacPermission p, string requestPath, string requestMethod)
{
    if (string.IsNullOrEmpty(p.HttpMethod) && string.IsNullOrEmpty(p.HttpPath))
        return true;                          // universal permission

    if (p.Slug == "*") return true;           // super-permission

    if (string.IsNullOrEmpty(p.HttpPath)) return false;

    var lines = p.HttpPath.Split('\n', StringSplitOptions.RemoveEmptyEntries);
    foreach (var line in lines)
    {
        // "GET:/foo"  বা  "/foo" (তখন p.HttpMethod থেকে method নেয়)
        string path; string[] methods;
        if (line.Contains(':')) { /* parse */ }
        else { path = line; methods = p.HttpMethod.Split(','); }

        if (MatchPath(path, requestPath))     // wildcard support
        {
            if (methods.Length == 0) return true;
            if (methods.Contains(requestMethod.ToUpper())) return true;
        }
    }
    return false;
}

internal static bool MatchPath(string pattern, string path)
{
    if (pattern == "*") return true;
    if (pattern.EndsWith('*'))
        return path.StartsWith(pattern.TrimEnd('*', '/'), StringComparison.OrdinalIgnoreCase);
    return string.Equals(pattern, path, StringComparison.OrdinalIgnoreCase);
}
```

### ৩.৪ হাতে চালান (paper exercise)

আপনি নিজে কাগজে variable values লিখুন:

**Input:**
- `p.HttpPath` = `/pcare/prescription*`
- `p.HttpMethod` = `GET,POST,PUT,DELETE`
- `p.Slug` = `pcare.prescription`
- `requestPath` = `/pcare/prescription/save`
- `requestMethod` = `POST`

**Trace করুন:**
1. Both HttpMethod+HttpPath empty? — না।
2. Slug == "*"? — না।
3. HttpPath empty? — না।
4. lines = `["/pcare/prescription*"]` (একটাই line)।
5. line-এ ':' আছে? — না। তাহলে: `path = "/pcare/prescription*"`, `methods = ["GET","POST","PUT","DELETE"]`।
6. `MatchPath("/pcare/prescription*", "/pcare/prescription/save")`:
   - pattern endsWith '*' — হ্যাঁ।
   - prefix = `/pcare/prescription` (`*` ও trailing `/` trim করে)।
   - `"/pcare/prescription/save".StartsWith("/pcare/prescription", ignoreCase)` — **true**।
7. methods empty? — না।
8. methods.Contains("POST")? — হ্যাঁ।
9. **`return true`** → request পাস।

### ৩.৫ ৪টা special case (এগুলো বুঝতেই বেশি confusion হয়)

**Case 1 — Universal permission**
```
HttpMethod: (empty)
HttpPath:   (empty)
```
যেকোনো request পাস। সাধারণত এটা ব্যবহার হয় না — তবে কোডে valid case।

**Case 2 — Super-permission**
```
Slug:       *
HttpMethod: (anything)
HttpPath:   (anything)
```
Slug `*` মানেই সব পাস। SuperAdmin role-এ এই permission থাকতে পারে।

**Case 3 — Multi-line path**
```
HttpPath:
GET:/pcare/prescription
POST,PUT:/pcare/prescription/*
DELETE:/pcare/prescription/cancel/*
```
তিনটা আলাদা rule। প্রতিটা চেক করে — একটা match হলেই পাস।

**Case 4 — Wildcard suffix**
```
HttpPath: /lis/*
```
`/lis/labtest`, `/lis/labtest/edit/123`, `/lis/result/upload` — সব match করবে।

> 🎯 **Exercise #2:** এই permission row-গুলো হাতে check করুন। নিচের request-গুলো পাস হবে কি না বলুন:
>
> **Permission:** Slug=`cafe.menu`, HttpMethod=`GET`, HttpPath=`/cafe/menu*`
>
> | Request | পাস? কেন? |
> |---------|------------|
> | GET /cafe/menu | ? |
> | POST /cafe/menu | ? |
> | GET /cafe/menu/item/123 | ? |
> | GET /cafe | ? |
> | DELETE /cafe/menu/item/5 | ? |
>
> *(উত্তর: পাস, ✗ (method mismatch), পাস (wildcard), ✗ (prefix mismatch), ✗ (method))*

---

## Chapter 4 — Menu Filter

Sidebar-এ যা দেখান হয় — সেটা auto-filter হয় user-এর role অনুযায়ী।

### ৪.১ Tree structure

DB-তে `rbac_menus` table-এ এভাবে data:

```
Id  | ParentId | Title           | Uri                | Permission
----|----------|-----------------|---------------------|----------------------
M1  | NULL     | Patient Care    | NULL                | NULL          ← group
M2  | M1       | Prescription    | /PCARE/Prescription | pcare.prescription
M3  | M1       | Consultation    | /PCARE/Consultation | pcare.consultation
M4  | NULL     | Lab             | NULL                | NULL          ← group
M5  | M4       | Lab Order       | /LIS/LabOrder       | lis.laborder
```

In-memory এ tree বানায়:
```
Patient Care
├── Prescription
└── Consultation
Lab
└── Lab Order
```

### ৪.২ ফিল্টার লজিক

```csharp
public async Task<IList<RbacMenuNode>> GetVisibleMenuTreeAsync(IRbacUserContext userContext)
{
    if (await userContext.IsAdministratorAsync())
        return await GetMenuTreeAsync();      // admin → সব দেখাবে

    var roleIds = await userContext.GetUserRoleIdsAsync();
    var tree = await GetMenuTreeAsync();
    return await FilterVisibleAsync(tree, roleIds, isAdmin: false);
}

private async Task<IList<RbacMenuNode>> FilterVisibleAsync(
    IList<RbacMenuNode> nodes, IList<Guid> userRoleIds, bool isAdmin)
{
    var result = new List<RbacMenuNode>();
    foreach (var node in nodes)
    {
        if (node.Children.Any())
        {
            // Parent — কমপক্ষে একটা visible child থাকলে দেখাবে
            var filteredChildren = await FilterVisibleAsync(node.Children, userRoleIds, isAdmin);
            if (filteredChildren.Any())
                result.Add(node with { Children = filteredChildren });
        }
        else
        {
            // Leaf — visibility check
            if (await IsMenuItemVisibleAsync(node, userRoleIds, isAdmin))
                result.Add(node);
        }
    }
    return result;
}
```

`IsMenuItemVisibleAsync`:
```csharp
private async Task<bool> IsMenuItemVisibleAsync(RbacMenuNode node, IList<Guid> userRoleIds, bool isAdmin)
{
    if (isAdmin) return true;

    if (!string.IsNullOrEmpty(node.Permission))
        if (await _permissionService.UserCanAsync(userRoleIds, node.Permission))
            return true;

    // fallback — Uri দিয়ে GET request-এর permission check
    if (!string.IsNullOrWhiteSpace(node.Uri))
    {
        var normalized = NormalizeMenuUri(node.Uri);
        return await _permissionService.HasPermissionAsync(userRoleIds, normalized, "GET");
    }
    return false;
}
```

### ৪.৩ মূল ৩টা বুঝার পয়েন্ট

1. **Recursion depth-first:** leaf আগে চেক হয়, তারপর parent বলে "আমার তো কোনো visible child নাই, আমিও hide হই।"
2. **Two-level visibility:** menu row-তে explicit `Permission` slug থাকলে সেটা check; না থাকলে URL দিয়ে fallback।
3. **Empty parent auto-hide:** Lab group-এ যদি Lab Order ছাড়া আর কিছু না থাকে আর Lab Order user-এর জন্য hidden হয়, তবে "Lab" group-ও দেখাবে না।

> 🎯 **Exercise #3:** ধরা যাক Aysha-র role `Receptionist`, যার কাছে আছে `acare.registration`, `acare.invoice`। নিচের menu-গুলো সে দেখবে কি?
>
> ```
> Patient Care
> ├── Prescription   (slug: pcare.prescription)
> └── Consultation   (slug: pcare.consultation)
> Ambulatory
> ├── Registration   (slug: acare.registration)
> └── Invoice        (slug: acare.invoice)
> Lab
> └── Lab Order      (slug: lis.laborder)
> ```
>
> *(উত্তর: "Patient Care" এবং "Lab" hide; "Ambulatory" + 2 child দেখা যাবে)*

---

## Chapter 5 — Seeder

App প্রথমবার start করলে কীভাবে DB ভরে — সেটা বুঝি।

### ৫.১ App startup order

```
1. WebApplication.CreateBuilder(args)
2. services.AddHmsRbacDbContext(connectionString)     ← EF registration
3. services.AddHmsRbac(opt => ...)                    ← RBAC services
   এতে register হয়:
   - AddHostedService<RbacSchemaHostedService>
   - AddHostedService<RbacAndApplicationSeederHostedService>
4. app.Build()
5. Hosted services start করে — order: registration order
   5a. RbacSchemaHostedService → raw SQL CREATE TABLE
   5b. RbacAndApplicationSeederHostedService → SeedAsync()
6. app.UseHmsRbac() → middleware wire
7. app.Run() → listen :5000
```

### ৫.২ Step 1: Schema বানায় (raw SQL)

```csharp
// HMS.Rbac/Services/RbacSchemaHostedService.cs (simplified)
public async Task StartAsync(CancellationToken ct)
{
    using var conn = new SqlConnection(_connectionString);
    await conn.OpenAsync(ct);

    var sql = @"
        IF OBJECT_ID('rbac_permissions') IS NULL
        CREATE TABLE rbac_permissions (
            Id UNIQUEIDENTIFIER PRIMARY KEY,
            Name NVARCHAR(50) NOT NULL,
            Slug NVARCHAR(50) NOT NULL UNIQUE,
            HttpMethod NVARCHAR(255) NULL,
            HttpPath NVARCHAR(MAX) NULL,
            IsActive BIT NOT NULL,
            Created DATETIME2 NOT NULL,
            LastModified DATETIME2 NULL
        );
        -- বাকি ৫টা table-ও একইভাবে...
    ";

    using var cmd = new SqlCommand(sql, conn);
    await cmd.ExecuteNonQueryAsync(ct);
}
```

**প্রশ্ন:** কেন EF migration না? কারণ HMS.Rbac একটা portable library — `dotnet ef migrations` কমান্ড main app-এ চলে। তাই RBAC নিজের schema bootstrap করে নেয়, যেন consumer app-কে কিছু না করতে হয়।

### ৫.৩ Step 2: 130+ Permission insert

```csharp
public async Task SeedPermissionsAsync()
{
    var permissions = new List<RbacPermission>
    {
        new() { Name="Prescription",  Slug="pcare.prescription",
                HttpMethod="GET,POST,PUT,DELETE", HttpPath="/pcare/prescription*" },
        new() { Name="Lab Order",     Slug="lis.laborder",
                HttpMethod="GET,POST,PUT,DELETE", HttpPath="/lis/laborder*" },
        new() { Name="Logout",        Slug="identity.logout",
                HttpMethod="POST", HttpPath="/identity/account/logout" },
        // ... ১৩০+ entry
    };

    var existingSlugs = await _db.RbacPermissions.Select(p => p.Slug).ToListAsync();
    var existingSet = new HashSet<string>(existingSlugs, StringComparer.OrdinalIgnoreCase);
    var missing = permissions.Where(p => !existingSet.Contains(p.Slug)).ToList();
    if (missing.Count == 0) return;

    _db.RbacPermissions.AddRange(missing);
    await _db.SaveChangesAsync();
}
```

**শেখার পয়েন্ট — Upsert by slug:** শুধু missing slug add করে। পুরোনো slug-এর Name বা HttpPath যদি admin DB-তে edit করে থাকে, সেটা touch করে না। এটা **idempotent seeder** — যতবার চালান, ফলাফল same।

### ৫.৪ Step 3: Menu auto-discover (reflection magic)

```csharp
public async Task<RbacMenuSyncResult> SyncMenusAsync()
{
    var catalog = BuildMenuCatalog();   // ← reflection দিয়ে controller scan
    var existingMenus = await _db.RbacMenus.ToListAsync();

    UpsertDashboard(existingMenus, result);
    var parentMenus = UpsertParentMenus(existingMenus, catalog.Groups, result);
    UpsertChildMenus(existingMenus, parentMenus, catalog.Items, result);

    await _db.SaveChangesAsync();
    await SeedAdministratorMappingsAsync();
    return result;
}
```

`BuildMenuCatalog()` কী করে?
- Assembly.GetAssemblies() — সব loaded assembly নেয়।
- প্রতিটায় `Type.IsSubclassOf(typeof(Controller))` — সব controller class খুঁজে বের করে।
- প্রতিটা controller-এর `[Area("...")]` attribute দেখে — group ঠিক করে।
- Controller name থেকে `Controller` suffix বাদ দিয়ে title বানায়।
- Icon map থেকে আইকন মিলায় (যেমন `Prescription` → `fa fa-file-text-o`)।

ফলে: নতুন controller add করলেই restart-এ menu auto-create হয়।

### ৫.৫ Step 4: Admin auto-grant

```csharp
private async Task SeedAdministratorMappingsAsync()
{
    var adminRoles = await GetAdministratorRoleIdsAsync();
    // raw SQL: SELECT Id FROM rbac_roles WHERE Name IN ('SuperAdmin','Admin')

    var allPermissionIds = await _db.RbacPermissions
        .Where(p => p.IsActive).Select(p => p.Id).ToListAsync();
    var allMenuIds = await _db.RbacMenus
        .Where(m => m.IsActive).Select(m => m.Id).ToListAsync();

    foreach (var roleId in adminRoles)
    {
        var existingPermIds = await _db.RbacRolePermissions
            .Where(rp => rp.RoleId == roleId)
            .Select(rp => rp.PermissionId).ToListAsync();

        var missingPermIds = allPermissionIds.Except(existingPermIds).ToList();
        if (missingPermIds.Count > 0)
        {
            var mappings = missingPermIds.Select(pid =>
                new RbacRolePermission { RoleId = roleId, PermissionId = pid });
            await _db.RbacRolePermissions.AddRangeAsync(mappings);
        }
        // একইভাবে menus
    }
    await _db.SaveChangesAsync();
}
```

**ফলাফল:** নতুন permission/menu যোগ হলে SuperAdmin/Admin role-এ automatic attach হয়। অন্য role-গুলোতে manual করতে হয় (security)।

> 🎯 **Exercise #4:** App চালান। DB-তে `SELECT COUNT(*) FROM rbac_permissions` চালান — কতটা row? এখন app বন্ধ করুন → `INSERT INTO rbac_permissions VALUES (NEWID(), 'Test', 'test.dummy', NULL, NULL, 1, GETUTCDATE(), NULL)` দিয়ে একটা fake row যোগ করুন → app আবার চালান। Count কি বাড়ল? — না, কারণ seeder শুধু missing slug add করে। ✓ idempotent।

---

## Chapter 6 — Three Methods

Permission check করার ৩ পদ্ধতি আছে। একটা page-এ এক বা একাধিক apply হতে পারে।

### ৬.১ পদ্ধতি ১ — Middleware (default, automatic)

কোনো configuration লাগে না। সব authenticated request-এ চলে।

```csharp
// Permission row:
//   HttpPath = /pcare/*
//   HttpMethod = GET,POST
//
// Request: GET /pcare/prescription → match → পাস
// Request: PUT /pcare/prescription → match fail (method) → 403
```

**Pro:** Code-এ কিছু লিখতে হয় না।
**Con:** Fine-grained control কম।

### ৬.২ পদ্ধতি ২ — Authorize Attribute (controller/action level)

```csharp
[Authorize(Policy = "pcare.prescription")]
public class PrescriptionController : Controller
{
    [Authorize(Policy = "pcare.prescription.delete")]
    public IActionResult Delete(Guid id) { ... }
}
```

**Pro:** Code-এ visible — review করার সময় বোঝা যায়।
**Con:** ভুলে যাওয়া সম্ভব → middleware safety net হিসেবে কাজ করে।

### ৬.৩ পদ্ধতি ৩ — Inline Guard (action body-তে)

```csharp
public async Task<IActionResult> ApprovePayment(Guid id)
{
    await RbacPermissionGuard.Check(_userContext, _permissionService,
        "acc.payment.approve", "acc.master");
    // ↑ "Either slug works" — Accounting Master role-ও approve করতে পারবে

    var payment = await _service.GetAsync(id);
    payment.Approved = true;
    await _service.SaveAsync(payment);
    return RedirectToAction("Index");
}
```

Helper methods:
```csharp
RbacPermissionGuard.Check(...);   // any slug match → pass; not match → throw
RbacPermissionGuard.Allow(...);   // any role match → pass
RbacPermissionGuard.Deny(...);    // role match → block (e.g. "non-admin cannot")
RbacPermissionGuard.Free();       // no check, just placeholder for readability
```

**Pro:** Fine-grained — same action-এ different role-এর জন্য different behaviour।
**Con:** Test করা কঠিন, কোডের অনেক জায়গায় ছড়িয়ে পড়ে।

### ৬.৪ কোনটা কখন ব্যবহার করব?

| Scenario | পদ্ধতি |
|----------|--------|
| পুরো module-কে role-based access | Middleware (DB-তে পারমিশন entry) |
| একটা specific action-এর জন্য specific slug | Attribute |
| Multi-condition (যেমন either A or B), or runtime decision | Inline Guard |
| Public page (login, register) | কিছু না — `ExemptPaths` বা `[AllowAnonymous]` |

> 🎯 **Exercise #5:** HMS-এ গিয়ে এই controller-গুলো দেখুন:
> - `HMS.Web/Areas/PCARE/Controllers/PrescriptionController.cs` — কোন পদ্ধতি use?
> - `HMS.Web/Areas/RBAC/Controllers/RoleController.cs` — কী attribute?
> - `HMS.Web/Areas/ACC/Controllers/PaymentController.cs` — guard আছে কি?

---

## Chapter 7 — Operation Log

`rbac_operation_logs` table-এ প্রতিটা authenticated request-এর audit row বসে।

### ৭.১ কেন এই log দরকার?

Compliance + Investigation:
- "৩১ মার্চ ১১:২৩-এ কে patient X-এর discharge করেছে?"
- "Aysha কখন থেকে কখন পর্যন্ত login ছিল?"
- "এই suspicious data delete কে করল?"

### ৭.২ Sensitive field filter

কেউ যদি password type form submit করে, log-এ raw password বসুক — সেটা ভয়ংকর। তাই:

```csharp
// HMS.Rbac/Configuration/RbacOptions.cs
public class OperationLogOptions
{
    public IList<string> FilterFields { get; set; } = new List<string>
    {
        "__RequestVerificationToken",
        "password",
        "token"
    };
}
```

কোডে:
```csharp
// HMS.Rbac/Services/RbacOperationLogService.cs (simplified)
private string FilterSensitiveFields(string input)
{
    var dict = JsonSerializer.Deserialize<Dictionary<string, string>>(input);
    foreach (var key in dict.Keys.ToList())
    {
        foreach (var filter in _options.OperationLog.FilterFields)
        {
            if (key.Contains(filter, StringComparison.OrdinalIgnoreCase))
            {
                dict[key] = "*****-filtered-out-*****";
                break;
            }
        }
    }
    return JsonSerializer.Serialize(dict);
}
```

### ৭.৩ Retention নাই — সাবধান!

Built-in cleanup নাই। ২ বছরে ১০ million row-এ পৌঁছাতে পারে। Production-এ একটা cron job দরকার:

```sql
-- ৬০ দিনের পুরোনো log delete
DELETE FROM rbac_operation_logs WHERE Created < DATEADD(DAY, -60, GETUTCDATE())
```

বা SQL Server Agent job, বা একটা C# `IHostedService` দিয়ে।

> 🎯 **Exercise #6:** `RbacOptions.OperationLog.FilterFields`-এ "secret" যোগ করুন। একটা form-এ `<input name="my-secret-key">` দিয়ে submit করুন। DB-তে log row-এ দেখুন — মুখে মুখে guess করে বলুন কী দেখবেন।

---

## Chapter 8 — Mistakes

### ভুল ১ — Permission seed করেছেন কিন্তু restart করেননি
**লক্ষণ:** কোডে `[Authorize(Policy="pcare.allergy")]` লাগালেন, DB-তে seed entry-ও add করলেন, কিন্তু 403।
**কারণ:** Seeder শুধু app startup-এ চলে। restart না করলে DB-তে নতুন row যাবে না।
**সমাধান:** App restart, অথবা admin UI থেকে `/RbacSeed` page দিয়ে manual sync।

### ভুল ২ — Cookie expire হয়েছে কিন্তু role change করা হয়েছে
**লক্ষণ:** Admin আপনার role-এ permission যোগ করল, কিন্তু আপনি refresh করেও পান না।
**কারণ:** Role-Id claim cookie-তে cached থাকে। Cookie new না হলে নতুন role-permission active না।
**সমাধান:** Logout + login।

### ভুল ৩ — Slug-এ case-sensitive ভুল
**লক্ষণ:** `[Authorize(Policy="PCare.Prescription")]` কাজ করছে না।
**কারণ:** Slug matching case-insensitive হলেও convention সবসময় lowercase। DB-তে `pcare.prescription` থাকলে কোডে-ও সেটাই।
**সমাধান:** সবসময় lowercase slug ব্যবহার করুন।

### ভুল ৪ — Menu DB-তে আছে, but sidebar-এ আসছে না
**লক্ষণ:** `rbac_menus`-এ row আছে, IsActive=1, কিন্তু user দেখছে না।
**সম্ভাব্য কারণ:**
- `rbac_menu_roles` junction-এ user-এর role-এর সাথে link নেই।
- Menu-এ Permission slug দেওয়া আছে কিন্তু user-এর role-এ সেই slug নেই, আর Uri-fallback-ও fail।
**সমাধান:** `/Menu/MenuRole/{id}` page-এ গিয়ে role assign করুন।

### ভুল ৫ — Middleware order ভুল
**লক্ষণ:** Permission middleware-এ `userContext.GetUserId()` null।
**কারণ:** `UseHmsRbac()` কে `UseAuthentication()`-এর আগে call করেছেন।
**সমাধান:**
```csharp
app.UseAuthentication();   // আগে
app.UseAuthorization();
app.UseHmsRbac();          // পরে — claim ready থাকতে হবে
```

### ভুল ৬ — `*` slug ভুল role-এ
**লক্ষণ:** একটা limited role-এ ভুল করে `*` slug-এর permission attach হয়ে গেছে → user সব access পেয়ে গেছে।
**সমাধান:** `/PermissionMatrix`-এ গিয়ে সাবধানে check করুন। `*` শুধু SuperAdmin/Admin-এর জন্য।

---

## Chapter 9 — Cheatsheet

```
┌──────────────────────── RBAC এক পাতায় ────────────────────────┐
│                                                                │
│  ৬টা table:                                                    │
│   1. rbac_permissions       (Id, Name, Slug, HttpMethod, Path) │
│   2. rbac_menus             (Id, ParentId, Title, Uri, Perm)   │
│   3. rbac_role_permissions  (RoleId, PermissionId)             │
│   4. rbac_menu_roles        (RoleId, MenuId)                   │
│   5. rbac_user_permissions  (UserId, PermissionId)             │
│   6. rbac_operation_logs    (Id, UserId, Path, Method, Ip,…)   │
│                                                                │
│  ৩টা check পদ্ধতি:                                              │
│   • RbacPermissionMiddleware  → URL+method auto check          │
│   • [Authorize(Policy=slug)]  → controller/action attribute    │
│   • RbacPermissionGuard.Check → inline in action body          │
│                                                                │
│  ৩টা SQL query মুখস্থ:                                         │
│   -- ১. কোনো role-এর permission list                            │
│   SELECT p.* FROM rbac_role_permissions rp                     │
│   JOIN rbac_permissions p ON p.Id = rp.PermissionId            │
│   WHERE rp.RoleId = @roleId AND p.IsActive = 1                 │
│                                                                │
│   -- ২. একটা user-এর সব role                                    │
│   SELECT RoleId FROM aspnet_user_roles WHERE UserId = @userId  │
│                                                                │
│   -- ৩. Audit log search                                       │
│   SELECT * FROM rbac_operation_logs                            │
│   WHERE UserId = @userId AND Created >= @from                  │
│   ORDER BY Created DESC                                        │
│                                                                │
│  ২টা middleware order:                                          │
│   UseAuthentication → UseAuthorization → UseHmsRbac            │
│                                                                │
│  ১টা golden rule:                                              │
│   "নতুন permission slug লিখুন lowercase, dot-separated,        │
│    module-prefix সহ → pcare.prescription, lis.laborder"        │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Chapter 10 — Final Project

এখন নিজে করুন। ধরা যাক HMS-এ একটা নতুন page বানাবেন: **"Patient Allergy List"** — শুধু Doctor + Nurse access পাবে।

### Task

**Step 1 — Permission seed entry add করুন**

[HMS.Rbac/Services/RbacDataSeederService.cs](../../../HMS.Rbac/Services/RbacDataSeederService.cs) ফাইলে `SeedPermissionsAsync()` method-এ যান। List-এ এই entry add করুন:

```csharp
new() {
    Id = Guid.NewGuid(),
    Name = "Patient Allergy",
    Slug = "pcare.allergy",
    HttpMethod = "GET,POST,PUT,DELETE",
    HttpPath = "/pcare/allergy*",
    IsActive = true,
    Created = DateTime.UtcNow
}
```

**Step 2 — Controller বানান**

`HMS.Web/Areas/PCARE/Controllers/AllergyController.cs`:
```csharp
[Area("PCARE")]
[Authorize(Policy = "pcare.allergy")]
public class AllergyController : Controller
{
    public IActionResult Index() => View();
}
```

**Step 3 — View বানান**

`HMS.Web/Areas/PCARE/Views/Allergy/Index.cshtml`:
```html
<h2>Patient Allergy List</h2>
<p>এটা শুধু Doctor + Nurse-এর জন্য visible।</p>
```

**Step 4 — App restart**

`dotnet run --project HMS.Web` → Seeder নতুন slug DB-তে add করবে, SyncMenus reflection দিয়ে menu auto-create করবে।

**Step 5 — Permission Matrix**

Login করুন admin হিসেবে → `/PermissionMatrix` → Doctor row + `pcare.allergy` column tick → Save। একইভাবে Nurse row।

**Step 6 — Menu role assign**

`/Menu` → "Patient Allergy" entry খুঁজে edit → Doctor + Nurse role assign।

**Step 7 — Test**

- Doctor login → "Patient Allergy" menu দেখা যাবে। Click → page open।
- Receptionist login → menu hidden। URL `/pcare/allergy` সরাসরি hit → 403।

### Checklist

- [ ] Seed entry add করেছি
- [ ] Controller + View বানিয়েছি
- [ ] App restart করেছি
- [ ] Permission Matrix-এ Doctor + Nurse tick করেছি
- [ ] Menu role assign করেছি
- [ ] Doctor login করে menu দেখেছি ✓
- [ ] Receptionist login করে 403 দেখেছি ✓
- [ ] `/OperationLog` page-এ আমার access attempt-এর entry দেখেছি ✓

### Bonus

`RbacPermissionGuard.Check()` দিয়ে একটা inline check add করুন — যেমন "শুধু Doctor delete করতে পারবে, Nurse না":

```csharp
[HttpPost]
public async Task<IActionResult> Delete(Guid id)
{
    await RbacPermissionGuard.Allow(_userContext, "Doctor");
    // ↑ শুধু Doctor role-এর user পাস হবে; Nurse fail করে exception throw
    // ...
}
```

---

## পরবর্তী step — কী শিখব?

এই doc শেষ করার পরে:

1. **EF Core গভীরভাবে** — [docs/learning/ASPNET-03-EFCORE-BANGLA.md](../../learning/ASPNET-03-EFCORE-BANGLA.md)
2. **Middleware pipeline বিস্তারিত** — [docs/learning/ASPNET-04-MIDDLEWARE-BANGLA.md](../../learning/ASPNET-04-MIDDLEWARE-BANGLA.md)
3. **Authorization deep-dive** — [docs/learning/PERMISSIONS-MASTERY-BANGLA.md](../../learning/PERMISSIONS-MASTERY-BANGLA.md)
4. **HMS-এর অন্য module-এর Bangla doc** — [docs/modules/RBAC_BANGLA.md](../RBAC_BANGLA.md) (এই doc-এর parent reference)

---

## এক বাক্যে সারমর্ম

> **RBAC = কে কী পারবে তা code-এ hardcode না করে DB-তে rows হিসেবে রাখা। HMS-এ একটা portable C# library `HMS.Rbac` সেই DB-rows পড়ে, প্রতিটা HTTP request-এ middleware দিয়ে check করে, ASP.NET Authorization-এর সাথে hook হয়ে `[Authorize(Policy="slug")]` সাপোর্ট দেয়, এবং Operation Log-এ audit trail রাখে।**

আপনি এখন এই system নিজে অন্য project-এ implement করতে পারবেন। 🎓
