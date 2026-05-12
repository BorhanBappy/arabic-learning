# Advanced .NET Errors and Fixes (Bangla + English)

> এই file এ real-world advanced .NET errors থাকবে — যেগুলো জুনিয়র দের আটকায়, কিন্তু senior রা চিনে যায়।
>
> প্রতিটা error এর: **কী দেখবা → কেন হয় → কীভাবে fix → কীভাবে এড়াবা।**
>
> Example সব HMS project এর pattern এ (Autofac + EF Core 8 + ASP.NET 8 MVC + SQL Server)।

---

## সূচিপত্র

1. [Dependency Injection errors](#1-dependency-injection-errors)
2. [Entity Framework Core errors](#2-entity-framework-core-errors)
3. [Async / await errors](#3-async--await-errors)
4. [LINQ এবং query errors](#4-linq-এবং-query-errors)
5. [Migration errors](#5-migration-errors)
6. [Model binding এবং validation](#6-model-binding-এবং-validation)
7. [Authentication / Authorization](#7-authentication--authorization)
8. [Configuration এবং appsettings](#8-configuration-এবং-appsettings)
9. [Routing এবং Areas](#9-routing-এবং-areas)
10. [Memory leak এবং performance](#10-memory-leak-এবং-performance)
11. [JSON serialization](#11-json-serialization)
12. [Threading এবং concurrency](#12-threading-এবং-concurrency)
13. [Logging এবং exception handling](#13-logging-এবং-exception-handling)
14. [HTTP এবং HttpClient](#14-http-এবং-httpclient)
15. [Build, publish, deployment](#15-build-publish-deployment)
16. [Production-only errors](#16-production-only-errors)
17. [Debugging techniques](#17-debugging-techniques)
18. [Senior engineer mindset](#18-senior-engineer-mindset)

---

## 1. Dependency Injection errors

### Error 1.1: "Unable to resolve service for type X"

**যা দেখবা:**
```
InvalidOperationException: Unable to resolve service for type
'HMS.Services.Areas.PAMS.Contracts.IAdmissionService' while attempting
to activate 'HMS.Web.Areas.PAMS.Controllers.AdmissionController'.
```

**কেন হয়:** তুমি service register করো নাই, কিন্তু constructor এ inject করছো।

**Fix:** `Startup.cs` (বা `Program.cs`) এ service register করো।

```csharp
// Microsoft DI (.NET native)
services.AddScoped<IAdmissionService, AdmissionService>();
services.AddScoped<IAdmissionRepository, AdmissionRepository>();
```

তোমার HMS এ Autofac use করে। সেটা হলে:

```csharp
builder.RegisterType<AdmissionService>().As<IAdmissionService>().InstancePerLifetimeScope();
builder.RegisterType<AdmissionRepository>().As<IAdmissionRepository>().InstancePerLifetimeScope();
```

**কীভাবে এড়াবা:** নতুন service বানালেই সাথে সাথে register করো — পরে ভুলে যাবা।

---

### Error 1.2: "Cannot consume scoped service from singleton"

**যা দেখবা:**
```
Cannot consume scoped service 'ApplicationDbContext' from singleton 'IMyService'.
```

**কেন হয়:** Service lifetimes mix করেছো। Singleton হলো এক copy পুরো app এ। Scoped হলো প্রতি request এ নতুন। Singleton এর ভিতরে scoped (যেমন DbContext) inject করলে — সেই DbContext সারাজীবন বেঁচে থাকবে → memory leak + bug।

**Lifetime rules:**

| Type | কখন create | উদাহরণ |
|---|---|---|
| `Transient` | প্রতিবার inject এ নতুন | Stateless helper |
| `Scoped` | প্রতি HTTP request এ একটা | DbContext, Repository, Service |
| `Singleton` | পুরো app এ একটা | Config reader, in-memory cache |

**Rule:** Singleton থেকে শুধু Singleton inject করতে পারবা। Scoped থেকে যেকোনো লাইফটাইম।

**Fix:** Singleton এ DbContext দরকার হলে `IServiceScopeFactory` use করো:

```csharp
public class MyBackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;

    public MyBackgroundService(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    public async Task DoWorkAsync()
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        // ব্যবহার করো
    }
}
```

---

### Error 1.3: Circular dependency

**যা দেখবা:**
```
A circular dependency was detected for the service of type 'IServiceA':
IServiceA -> IServiceB -> IServiceA
```

**কেন হয়:** ServiceA এর ভিতরে ServiceB, ServiceB এর ভিতরে আবার ServiceA। DI container infinite loop।

**Fix options:**

1. **Refactor**: common code একটা তৃতীয় service এ সরাও
2. **Lazy injection**: `Lazy<IServiceB>` দিয়ে inject করো
3. **Method parameter**: constructor এ না, method call এ pass করো

**সবচেয়ে ভালো:** design ই ভুল — ভাবো কে কার owner।

---

### Error 1.4: তোমার HMS এ — "Don't inject service into controller"

তোমার project এ rule আছে: controller এ service inject করা যাবে না, model এ resolve করতে হবে।

**খারাপ (rule break):**
```csharp
public class AdmissionController : Controller
{
    private readonly IAdmissionService _service;
    public AdmissionController(IAdmissionService service)  // ❌
    {
        _service = service;
    }
}
```

**ভালো (HMS pattern):**
```csharp
public class AdmissionController : Controller
{
    public IActionResult Index()
    {
        var model = new AdmissionIndexModel();   // model নিজে service resolve করবে
        return View(model);
    }
}
```

Model class এ Autofac থেকে service নাও।

---

## 2. Entity Framework Core errors

### Error 2.1: "The instance of entity type cannot be tracked"

**যা দেখবা:**
```
InvalidOperationException: The instance of entity type 'PatientAdmission' cannot
be tracked because another instance with the same key value for {'Id'} is
already being tracked.
```

**কেন হয়:** একই DbContext এ একই entity দুইবার load বা attach করেছো।

**সাধারণ কারণ:**
1. Manual করে তৈরি object update করছো, যেটা already tracked
2. AsNoTracking ছাড়া load → modify → আবার update

**Fix:**

```csharp
// খারাপ
var existing = await _db.PatientAdmissions.FirstOrDefaultAsync(x => x.Id == id);
var updated = new PatientAdmission { Id = id, AdmissionNo = "ADM001" };
_db.PatientAdmissions.Update(updated);  // ❌ already tracked

// ভালো — existing track করা object update করো
var existing = await _db.PatientAdmissions.FirstOrDefaultAsync(x => x.Id == id);
existing.AdmissionNo = "ADM001";
await _db.SaveChangesAsync();

// অথবা — AsNoTracking দিয়ে fetch করো, তারপর Update
var existing = await _db.PatientAdmissions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
existing.AdmissionNo = "ADM001";
_db.PatientAdmissions.Update(existing);
await _db.SaveChangesAsync();
```

---

### Error 2.2: N+1 query problem (silent killer)

**যা দেখবা:** App slow। Log দেখলে SQL Server এ ১০০টা query এক request এ।

**কোড দেখো:**
```csharp
var admissions = await _db.PatientAdmissions.ToListAsync();
foreach (var adm in admissions)
{
    Console.WriteLine(adm.Patient.Name);  // ❌ প্রতিবার আলাদা SQL query
}
```

১০০ admission → ১ + ১০০ = ১০১ query।

**Fix: Eager loading (`Include`)**

```csharp
var admissions = await _db.PatientAdmissions
    .Include(a => a.Patient)
    .ToListAsync();   // ✅ এক query, JOIN
```

**Multi-level:**
```csharp
.Include(a => a.Patient)
    .ThenInclude(p => p.Address)
.Include(a => a.Doctor)
```

**শুধু কয়েকটা column লাগলে — `Select` use করো:**
```csharp
var data = await _db.PatientAdmissions
    .Select(a => new { a.AdmissionNo, PatientName = a.Patient.Name })
    .ToListAsync();
```

**কীভাবে detect:** EF Core logging on করো, query গুনো।

```csharp
optionsBuilder.LogTo(Console.WriteLine, LogLevel.Information);
```

---

### Error 2.3: "DbContext is being used by multiple threads"

**যা দেখবা:**
```
InvalidOperationException: A second operation was started on this context
instance before a previous operation completed.
```

**কেন হয়:** DbContext **thread-safe না**। Async loop এ `await` ভুলে গেলে এটা হয়।

**খারাপ:**
```csharp
var tasks = ids.Select(id => _db.Patients.FindAsync(id).AsTask());
await Task.WhenAll(tasks);  // ❌ একই DbContext এ parallel
```

**ভালো — sequential:**
```csharp
foreach (var id in ids)
{
    var p = await _db.Patients.FindAsync(id);
}
```

**ভালো — parallel চাইলে DbContext factory:**
```csharp
services.AddDbContextFactory<ApplicationDbContext>(...);

var tasks = ids.Select(async id =>
{
    using var db = _factory.CreateDbContext();
    return await db.Patients.FindAsync(id);
});
await Task.WhenAll(tasks);
```

---

### Error 2.4: Lazy loading exception

**যা দেখবা:**
```
InvalidOperationException: An attempt was made to lazy-load navigation
property 'Patient' on detached entity 'PatientAdmission'.
```

**কেন হয়:** DbContext dispose হয়ে গেছে, কিন্তু তুমি navigation property access করছো।

**Fix:** আগেই `Include` করো, অথবা DbContext alive থাকা অবস্থায় access করো।

```csharp
// খারাপ
PatientAdmission adm;
using (var db = new ApplicationDbContext())
{
    adm = await db.PatientAdmissions.FirstAsync();
}
var name = adm.Patient.Name;  // ❌ context disposed

// ভালো
using (var db = new ApplicationDbContext())
{
    var adm = await db.PatientAdmissions
        .Include(a => a.Patient)
        .FirstAsync();
    var name = adm.Patient.Name;  // ✅
}
```

---

### Error 2.5: "Cannot insert duplicate key" / IDENTITY_INSERT

**যা দেখবা:**
```
SqlException: Cannot insert explicit value for identity column in table
'pcare_patient_admission' when IDENTITY_INSERT is set to OFF.
```

**কেন হয়:** Auto-increment column এ তুমি manually value দিয়েছো।

**Fix:** Id field set করো না — EF Core handle করবে।

```csharp
var adm = new PatientAdmission
{
    // Id = 5,        ❌ এটা সরাও
    AdmissionNo = "ADM001",
    PatientId = patientId
};
_db.Add(adm);
await _db.SaveChangesAsync();
// SaveChanges এর পর adm.Id auto-fill হবে
```

---

### Error 2.6: "FOREIGN KEY constraint failed"

**যা দেখবা:**
```
SqlException: The INSERT statement conflicted with the FOREIGN KEY
constraint "FK_pcare_patient_admission_PatientId".
```

**কেন হয়:** তুমি এমন `PatientId` দিচ্ছ যা database এ নেই।

**Fix:** Insert এর আগে check করো:

```csharp
var patientExists = await _db.Patients.AnyAsync(p => p.Id == patientId);
if (!patientExists) throw new InvalidOperationException("Patient not found");
```

বা cascade delete behavior set করো (model configuration এ)।

---

### Error 2.7: "The entity type X requires a primary key"

**Fix:** Entity class এ `Id` property দাও বা `[Key]` attribute, অথবা `OnModelCreating` এ `HasKey()`।

```csharp
public class MyEntity
{
    public int Id { get; set; }  // ✅ convention
    // অথবা
    [Key] public int CustomId { get; set; }
}
```

---

### Error 2.8: "Connection timeout expired"

**যা দেখবা:**
```
SqlException: Timeout expired. The timeout period elapsed prior to completion
of the operation.
```

**কেন হয়:**
- Query slow (index নেই, big data)
- Lock contention
- Network issue

**Fix immediate:** command timeout বাড়াও।

```csharp
_db.Database.SetCommandTimeout(TimeSpan.FromMinutes(2));
```

**Fix permanent:**
- Query plan analyze করো
- Index add করো
- Big query কে batch এ ভাগ করো

---

### Error 2.9: "Pending model changes" warning

**যা দেখবা:**
```
The model for context 'ApplicationDbContext' has pending changes. Add a
new migration before updating the database.
```

**Fix:**
```powershell
dotnet ef migrations add YourMigrationName --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

তোমার HMS rule: hand-roll করো না, সব সময় `dotnet ef` use করো।

---

## 3. Async / await errors

### Error 3.1: Deadlock — `.Result` বা `.Wait()`

**যা দেখবা:** App hang করে আছে। কোনো error না, response আসে না।

**খারাপ কোড:**
```csharp
public IActionResult Index()
{
    var data = GetDataAsync().Result;  // ❌ deadlock
    return View(data);
}
```

**কেন:** ASP.NET এর synchronization context এ `.Result` block করে — কিন্তু async method ও সেই same context এ ফিরতে চায়। দুজন wait করে — কেউ এগোয় না।

**Fix:** পুরো chain async করো।

```csharp
public async Task<IActionResult> Index()
{
    var data = await GetDataAsync();   // ✅
    return View(data);
}
```

**Rule:** "Async all the way" — async method কে sync ভাবে call করো না।

---

### Error 3.2: "async void" — silent killer

**খারাপ:**
```csharp
public async void DoWork()  // ❌
{
    await Task.Delay(1000);
    throw new Exception("oops");  // ক্র্যাশ করবে পুরো app
}
```

**কেন:** `async void` method এর exception কেউ catch করতে পারে না — process crash।

**Fix:** Always `async Task` (বা `Task<T>`)।

```csharp
public async Task DoWork()  // ✅
{
    await Task.Delay(1000);
    throw new Exception("oops");  // caller catch করতে পারবে
}
```

**Exception:** শুধু event handler এ `async void` allowed (কারণ event signature `void`)।

---

### Error 3.3: ConfigureAwait — library code এ

**Library code এ:**
```csharp
public async Task<Patient> GetAsync(int id)
{
    return await _db.Patients.FindAsync(id).ConfigureAwait(false);
}
```

`ConfigureAwait(false)` মানে: continuation কোন context এ run হবে চিন্তা করি না। এটা library এ deadlock prevent করে।

**ASP.NET Core এ:** synchronization context নেই, তাই দরকার নেই। কিন্তু shared library তে habit রাখলে ভালো।

---

### Error 3.4: Forgot await

**খারাপ:**
```csharp
public async Task SaveAsync()
{
    _db.SaveChangesAsync();  // ❌ await নেই
}
```

Compiler warning দিবে: "Because this call is not awaited..."

Method ফেরত আসে — কিন্তু save হয় কিনা গ্যারান্টি নেই। Race condition।

**Fix:**
```csharp
await _db.SaveChangesAsync();
```

**Rule:** warning গুলো ignore করো না — `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>` কর project এ।

---

### Error 3.5: "Task was canceled" exception

**যা দেখবা:**
```
TaskCanceledException: A task was canceled.
```

**কেন:** HttpClient timeout, বা CancellationToken trigger হয়েছে।

**Fix:** Timeout বাড়াও, অথবা catch করো:

```csharp
try
{
    await _httpClient.GetAsync(url, cancellationToken);
}
catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
{
    // Timeout হয়েছে
}
catch (TaskCanceledException)
{
    // User cancel করেছে
}
```

---

## 4. LINQ এবং query errors

### Error 4.1: "could not be translated" — client evaluation

**যা দেখবা:**
```
InvalidOperationException: The LINQ expression
'DbSet<Patient>().Where(p => MyHelper(p.Name) == "X")' could not be translated.
```

**কেন:** EF Core তোমার C# method কে SQL এ translate করতে পারে না।

**Fix:** Database query এ শুধু simple expression। C# logic আগে বা পরে।

```csharp
// খারাপ
var patients = await _db.Patients
    .Where(p => MyHelper(p.Name) == "X")
    .ToListAsync();

// ভালো — DB থেকে data এনে memory তে filter
var allPatients = await _db.Patients.ToListAsync();
var filtered = allPatients.Where(p => MyHelper(p.Name) == "X").ToList();

// আরও ভালো — filter করার logic SQL-friendly বানাও
var patients = await _db.Patients
    .Where(p => p.Name.StartsWith("X"))
    .ToListAsync();
```

---

### Error 4.2: "Sequence contains no elements" — First/Single

**Fix:**
- `First()` → `FirstOrDefault()` (null returns)
- `Single()` → `SingleOrDefault()` (null returns)
- `First()` → guarantee থাকলে ঠিক আছে

```csharp
// খারাপ
var patient = await _db.Patients.First(p => p.Id == id);  // ❌ না পেলে throw

// ভালো
var patient = await _db.Patients.FirstOrDefaultAsync(p => p.Id == id);
if (patient == null) return NotFound();
```

`Single` vs `First`:
- `Single` — exactly এক result expect করো (একাধিক হলে error)
- `First` — এক বা বেশি result, প্রথমটা নাও

---

### Error 4.3: Null reference in LINQ

```csharp
var names = patients.Select(p => p.Address.City);  // ❌ Address null হলে crash
```

**Fix:**
```csharp
var names = patients
    .Where(p => p.Address != null)
    .Select(p => p.Address.City);

// অথবা null-conditional
var names = patients.Select(p => p.Address?.City);
```

---

### Error 4.4: `==` vs `Equals` in LINQ

EF Core এ string comparison case-insensitive হয় কিনা — DB collation এর উপর।

```csharp
// ক্ষেত্র বিশেষে কাজ করতে পারে, করতে পারে না
.Where(p => p.Name == name)

// সবসময় same behavior
.Where(p => EF.Functions.Like(p.Name, name))
.Where(p => p.Name.ToLower() == name.ToLower())
```

---

## 5. Migration errors

### Error 5.1: "Build started... Build failed"

**যা দেখবা:**
```
Build started...
Build FAILED.
```

**কেন:** তোমার code এ compile error। Migration command চালানোর আগে project compile হতে হবে।

**Fix:**
```powershell
dotnet build
```
Error গুলো আগে fix করো।

---

### Error 5.2: "More than one DbContext was found"

**Fix:** কোন context এর migration বলো:
```powershell
dotnet ef migrations add MyMigration --context ApplicationDbContext --project HMS.Repository --startup-project HMS.Web
```

---

### Error 5.3: "Unable to create an object of type 'ApplicationDbContext'"

**কেন:** Design-time এ DI resolve করতে পারছে না।

**Fix:** `IDesignTimeDbContextFactory<T>` implement করো:

```csharp
public class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var builder = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json");
        var config = builder.Build();

        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
        optionsBuilder.UseSqlServer(config.GetConnectionString("HMSConnStr"));

        return new ApplicationDbContext(optionsBuilder.Options);
    }
}
```

---

### Error 5.4: Migration apply হচ্ছে না — column add হলো না

**কেন:** তুমি migration file generate করেছো কিন্তু `database update` চালাও নাই।

**Fix:**
```powershell
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

---

### Error 5.5: Production এ নতুন NOT NULL column add — fail

**যা দেখবা:**
```
Cannot insert the value NULL into column 'NewColumn'
```

**কেন:** Existing rows এ value নেই। NOT NULL constraint fail।

**Fix (তোমার HMS rule):** **নতুন column সবসময় nullable**।

```csharp
public string? NewField { get; set; }   // ✅ nullable
public DateTime? StartedAt { get; set; }
```

বা DB default দাও:
```csharp
modelBuilder.Entity<X>().Property(x => x.NewField).HasDefaultValue("");
```

---

### Error 5.6: "Migration X has already been applied"

**Fix:** State mismatch। `__EFMigrationsHistory` table check করো:

```sql
SELECT * FROM __EFMigrationsHistory ORDER BY MigrationId DESC;
```

প্রয়োজনে rollback:
```powershell
dotnet ef database update PreviousMigrationName
dotnet ef migrations remove
```

---

## 6. Model binding এবং validation

### Error 6.1: Form submit — value null আসছে

**যা দেখবা:** Controller এ model পাচ্ছো, কিন্তু property null।

**কারণ ১:** Form field এর `name` attribute model property এর সাথে match করছে না।

```html
<!-- খারাপ -->
<input name="patient_name" />

<!-- ভালো — model property: PatientName -->
<input name="PatientName" />
```

Razor এ:
```html
<input asp-for="PatientName" />
```

**কারণ ২:** Property setter private বা init only।
```csharp
public string Name { get; init; }   // ❌ binding fail
public string Name { get; set; }    // ✅
```

**কারণ ৩:** Anti-forgery token missing।
```html
@Html.AntiForgeryToken()
```

---

### Error 6.2: "The JSON value could not be converted"

**যা দেখবা:**
```
The JSON value could not be converted to System.DateTime
```

**Fix:** Format mismatch। Server expect করছে ISO format (`2026-05-12T10:30:00`)। Client পাঠাচ্ছে অন্য format।

```csharp
services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new DateTimeConverter("yyyy-MM-dd"));
});
```

---

### Error 6.3: ModelState invalid কিন্তু কারণ জানি না

**Debug:**
```csharp
if (!ModelState.IsValid)
{
    var errors = ModelState
        .Where(x => x.Value.Errors.Count > 0)
        .Select(x => new { x.Key, Errors = x.Value.Errors.Select(e => e.ErrorMessage) })
        .ToList();
    // log করো
}
```

---

### Error 6.4: "A possible object cycle was detected"

JSON serialize এ entity এর navigation property circular reference।

**Fix:**
```csharp
services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
});
```

বা DTO ব্যবহার করো — entity directly serialize করো না।

---

## 7. Authentication / Authorization

### Error 7.1: 401 Unauthorized — login করেও

**কারণ:** Cookie set হচ্ছে না, বা scheme mismatch।

**Check:**
- HTTPS এ আছো? Cookie এর `Secure=true` হলে HTTP তে কাজ করবে না
- Browser এ cookie দেখা যাচ্ছে? (F12 → Application → Cookies)
- `[Authorize]` attribute এ scheme নাম ঠিক?

**Fix common:**
```csharp
options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;  // dev এ
```

---

### Error 7.2: 403 Forbidden — login করা, কিন্তু access নাই

User login করা — কিন্তু সেই role/policy এর permission নাই।

**Debug:**
```csharp
var roles = User.Claims.Where(c => c.Type == ClaimTypes.Role).Select(c => c.Value);
```

Role ঠিকঠাক assign হয়েছে কিনা log করো।

---

### Error 7.3: Anti-forgery token error

**যা দেখবা:**
```
The required antiforgery cookie "..."  is not present.
```

**Fix:** Form এ token যোগ করো:
```html
<form asp-action="Save">
    @Html.AntiForgeryToken()
    ...
</form>
```

AJAX এ:
```javascript
headers: {
    'RequestVerificationToken': document.querySelector('input[name="__RequestVerificationToken"]').value
}
```

---

### Error 7.4: JWT token validation fail

**যা দেখবা:**
```
IDX10500: Signature validation failed
```

**Common reasons:**
1. Issuer/Audience mismatch
2. Secret key ভুল
3. Token expired
4. Clock skew (server time ভিন্ন)

**Fix:** Configuration check, debug logging on:
```csharp
options.IncludeErrorDetails = true;  // Development এ
```

---

## 8. Configuration এবং appsettings

### Error 8.1: appsettings.json change হলো — effect হচ্ছে না

**কারণ:** App restart করো নাই। Default এ change reload হয় না।

**Fix:** Restart, অথবা `IOptionsMonitor` use করো:
```csharp
public class MyService
{
    public MyService(IOptionsMonitor<MySettings> options)
    {
        options.OnChange(s => { /* reload */ });
    }
}
```

---

### Error 8.2: Connection string পাচ্ছে না

**Check:**
1. `appsettings.json` এ key নাম ঠিক
2. Environment variable override করেনি (যেমন Docker এ)
3. `ConnectionStrings:HMSConnStr` — `:` use করেছ সঠিক ভাবে

**Debug:**
```csharp
var conn = configuration.GetConnectionString("HMSConnStr");
Console.WriteLine($"Connection: {conn}");
```

Environment variable হিসেবে:
```
ConnectionStrings__HMSConnStr=Server=...
```
`:` কে `__` দিয়ে replace।

---

### Error 8.3: Secret accidentally in appsettings.json

**ভুল:** Production password commit করেছো।

**Fix:**
1. Git history থেকে remove (BFG বা git filter-branch)
2. Password change করো
3. User Secrets বা Key Vault use করো

```powershell
dotnet user-secrets init --project HMS.Web
dotnet user-secrets set "ConnectionStrings:HMSConnStr" "Server=..." --project HMS.Web
```

---

## 9. Routing এবং Areas

### Error 9.1: 404 — Area page পাচ্ছে না

**Check:**
1. Controller এ `[Area("PAMS")]` attribute আছে?
2. View `Areas/PAMS/Views/...` এ আছে?
3. `Startup.cs` এ area route configured?

```csharp
app.UseEndpoints(endpoints =>
{
    endpoints.MapControllerRoute(
        name: "areas",
        pattern: "{area:exists}/{controller=Home}/{action=Index}/{id?}");

    endpoints.MapControllerRoute(
        name: "default",
        pattern: "{controller=Home}/{action=Index}/{id?}");
});
```

---

### Error 9.2: `asp-area` link কাজ করছে না

```html
<!-- খারাপ -->
<a asp-controller="Admission" asp-action="Index">Admission</a>

<!-- ভালো -->
<a asp-area="PAMS" asp-controller="Admission" asp-action="Index">Admission</a>
```

---

### Error 9.3: Route conflict

দুই controller এ একই route — ambiguous match error।

**Fix:** Explicit route attribute:
```csharp
[Route("api/v1/[controller]")]
public class PatientsController : ControllerBase
```

---

## 10. Memory leak এবং performance

### Error 10.1: Memory ক্রমাগত বাড়ছে

**Common causes:**
1. Static collection এ object add করছো, remove করো না
2. Event handler unsubscribe করো না
3. DbContext singleton (cardinal sin)
4. HttpClient new instance প্রতি request

**Tool:** dotnet-counters, dotnet-dump, JetBrains dotMemory।

---

### Error 10.2: HttpClient — socket exhaustion

**খারাপ:**
```csharp
public async Task<string> GetAsync(string url)
{
    using var client = new HttpClient();  // ❌
    return await client.GetStringAsync(url);
}
```

প্রতি call এ নতুন socket — OS এর socket pool exhaust → "Unable to connect"।

**ভালো:** `IHttpClientFactory`:
```csharp
services.AddHttpClient("api", c => c.BaseAddress = new Uri("https://api.com"));

public class MyService
{
    private readonly IHttpClientFactory _factory;
    public async Task<string> GetAsync(string path)
    {
        var client = _factory.CreateClient("api");
        return await client.GetStringAsync(path);
    }
}
```

---

### Error 10.3: `IDisposable` dispose করো নাই

**Fix:** `using` দিয়ে wrap করো।

```csharp
using var stream = File.OpenRead(path);   // automatically dispose
```

বা DI দিয়ে handle করো — scoped dispose হয় request শেষে।

---

### Error 10.4: Big query memory খেয়ে ফেলে

`ToListAsync()` সব record memory তে load। ১ লক্ষ row → বড় memory hit।

**Fix: Streaming**
```csharp
await foreach (var p in _db.Patients.AsAsyncEnumerable())
{
    // process one by one
}
```

বা **paging**:
```csharp
var page = await _db.Patients
    .OrderBy(p => p.Id)
    .Skip(pageSize * pageNumber)
    .Take(pageSize)
    .ToListAsync();
```

---

## 11. JSON serialization

### Error 11.1: Property name lowercase হয়ে যাচ্ছে

**Fix:** Naming policy:
```csharp
services.AddControllers().AddJsonOptions(o =>
{
    o.JsonSerializerOptions.PropertyNamingPolicy = null;  // PascalCase keep
    // অথবা JsonNamingPolicy.CamelCase
});
```

---

### Error 11.2: DateTime timezone problem

UTC vs local — silent bug।

**Best practice:** DB তে UTC store করো, display এ convert।

```csharp
public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
```

JSON এ:
```csharp
options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
```

---

### Error 11.3: Newtonsoft vs System.Text.Json

.NET Core 3+ এ default `System.Text.Json`। কিছু feature missing (যেমন `[JsonProperty]`)।

**Newtonsoft enable:**
```powershell
dotnet add package Microsoft.AspNetCore.Mvc.NewtonsoftJson
```

```csharp
services.AddControllers().AddNewtonsoftJson();
```

---

## 12. Threading এবং concurrency

### Error 12.1: Race condition

দুই request একই data update করছে — শেষেরটা wins, প্রথমটা lost।

**Fix: Concurrency token (RowVersion)**

```csharp
public class PatientAdmission
{
    [Timestamp]
    public byte[] RowVersion { get; set; }
}
```

EF Core update এ check করবে — change হলে `DbUpdateConcurrencyException`।

```csharp
try
{
    await _db.SaveChangesAsync();
}
catch (DbUpdateConcurrencyException)
{
    // অন্য কেউ আগে update করেছে — handle করো
}
```

---

### Error 12.2: `Dictionary` thread-safe না

Multi-thread এ access — random crash।

**Fix:** `ConcurrentDictionary` use করো।

```csharp
private static readonly ConcurrentDictionary<int, Patient> _cache = new();
```

---

### Error 12.3: Static field shared across requests

```csharp
public class MyService
{
    private static Patient _current;  // ❌ সব request এ share
    public void Set(Patient p) => _current = p;
}
```

Web app এ static = global = thread-unsafe + leak।

**Fix:** Instance field, scoped lifetime।

---

## 13. Logging এবং exception handling

### Error 13.1: Exception swallow করা

```csharp
try
{
    DoWork();
}
catch { }   // ❌ silent fail — debug nightmare
```

**Fix:** যা catch করবে সেটা handle করো বা log করো।

```csharp
try
{
    DoWork();
}
catch (Exception ex)
{
    _logger.LogError(ex, "DoWork failed for id={Id}", id);
    throw;   // re-throw করো যদি handle করতে না পারো
}
```

---

### Error 13.2: `throw ex` — stack trace হারায়

**খারাপ:**
```csharp
catch (Exception ex)
{
    throw ex;   // ❌ stack trace reset
}
```

**ভালো:**
```csharp
catch (Exception ex)
{
    throw;   // ✅ original stack trace keep
}
```

বা wrap করো:
```csharp
throw new InvalidOperationException("Context here", ex);
```

---

### Error 13.3: Logger inject — NullReferenceException

```csharp
public MyService(ILogger<MyService> logger)
{
    _logger = logger;
}
```

DI register আছে কিনা check। Default এ `services.AddLogging()` থাকে — কিন্তু custom DI container (Autofac) এ manually যোগ করতে হতে পারে।

---

### Error 13.4: Sensitive data log এ

```csharp
_logger.LogInformation("Login attempt: {User} {Password}", user, password);  // ❌
```

Password, token, PII — log এ যাবে না।

---

## 14. HTTP এবং HttpClient

### Error 14.1: SSL/TLS error

```
The remote certificate is invalid according to the validation procedure.
```

**Dev fix (production এ না):**
```csharp
services.AddHttpClient("dev")
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
    {
        ServerCertificateCustomValidationCallback = (m, c, ch, e) => true   // ❌ dev only
    });
```

**Production fix:** Proper certificate install, trust chain ঠিক।

---

### Error 14.2: 415 Unsupported Media Type

API expecting JSON, তুমি form-data পাঠাচ্ছ।

```csharp
var content = new StringContent(json, Encoding.UTF8, "application/json");
await client.PostAsync(url, content);
```

---

### Error 14.3: Timeout

Default HttpClient timeout 100s। বড় file বা slow API এ:

```csharp
client.Timeout = TimeSpan.FromMinutes(5);
```

---

## 15. Build, publish, deployment

### Error 15.1: "The type or namespace 'X' could not be found"

**Common reasons:**
1. NuGet package missing → `dotnet restore`
2. Project reference missing → `.csproj` চেক
3. Wrong using statement
4. Target framework mismatch

```powershell
dotnet restore
dotnet build
```

---

### Error 15.2: "File is locked by another process"

Build সময় file lock।

**Fix:**
- Visual Studio close করে rebuild
- IIS Express stop
- `dotnet build-server shutdown`

---

### Error 15.3: Publish folder এ DLL missing

`.csproj` এ `<CopyToOutputDirectory>` set করো:

```xml
<ItemGroup>
  <None Update="appsettings.json">
    <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
  </None>
</ItemGroup>
```

---

### Error 15.4: "An assembly with the same identity has already been imported"

**কেন:** একই DLL দুই version এ reference।

**Fix:** `dotnet list package` দিয়ে দেখো, conflicting version গুলো consolidate করো।

```powershell
dotnet list HMS.Web package --vulnerable
dotnet list HMS.Web package --outdated
```

---

## 16. Production-only errors

এই errors local এ আসে না — শুধু production এ।

### Error 16.1: 502 Bad Gateway

Reverse proxy (Nginx/IIS) backend app পাচ্ছে না।

**Check:**
- App চলছে? (`docker ps`, `systemctl status`)
- Port ঠিকঠাক expose?
- Firewall block করছে?

---

### Error 16.2: Cold start slow

প্রথম request 30s নেয়। তারপর fast।

**কেন:** App pool idle timeout, JIT compilation, EF Core model build।

**Fix:**
- Warmup endpoint বানাও
- ReadyToRun publish
- DbContext pooling: `services.AddDbContextPool<>()`

---

### Error 16.3: Database connection pool exhausted

```
The timeout period elapsed prior to obtaining a connection from the pool
```

**কারণ:**
- DbContext dispose করো নাই
- Long running query
- Pool size ছোট

**Fix:**
```
Server=...;Max Pool Size=200;
```

---

### Error 16.4: Out of memory

App ৪ GB খাচ্ছে — server crash।

**Tool:** dotnet-dump capture, dotMemory analyze।

**Common cause:** big query, static cache leak, image processing।

---

### Error 16.5: "Server cannot append header after HTTP headers have been sent"

Response start করার পর তুমি header set করতে চাইছ।

```csharp
public async Task<IActionResult> Action()
{
    Response.Headers.Add("X-Custom", "value");  // ✅ early
    var data = await GetDataAsync();
    return Json(data);
    // Json return এর পর header add করা যাবে না
}
```

---

## 17. Debugging techniques

### 1. Logging on করো EF Core

```csharp
services.AddDbContext<ApplicationDbContext>(options =>
{
    options.UseSqlServer(conn);
    options.LogTo(Console.WriteLine, LogLevel.Information);
    options.EnableSensitiveDataLogging();   // dev only
});
```

Generated SQL দেখতে পারবা।

---

### 2. Exception at first chance — Visual Studio

`Debug → Windows → Exception Settings` → CLR Exceptions check।

Code throw করার সাথে সাথে break — root cause দ্রুত পাবা।

---

### 3. Conditional breakpoint

Breakpoint right click → Conditions → `id == 42`

শুধু সেই data এ থামবে।

---

### 4. dotnet-trace, dotnet-counters

Production app এ profiling:
```powershell
dotnet tool install --global dotnet-counters
dotnet-counters monitor --process-id <pid>
```

---

### 5. `--launch-profile` — different config এ run

```powershell
dotnet run --launch-profile "Production"
```

---

### 6. Diagnostic events

```csharp
DiagnosticListener.AllListeners.Subscribe(...);
```

EF Core, HttpClient, ASP.NET — সব event subscribe করতে পারো।

---

## 18. Senior engineer mindset

Junior এবং senior এর মধ্যে পার্থক্য — error দেখলে কী ভাবে।

| Junior চিন্তা | Senior চিন্তা |
|---|---|
| "Stack overflow এ search করি" | "Stack trace পড়ি — কোন method থেকে কোথায়?" |
| "Try-catch দিয়ে hide করি" | "Root cause কী? কেন হলো?" |
| "Async সব জায়গায়" | "এই code এ async এর benefit কী?" |
| "Include সবকিছু" | "এই view এ কোন data লাগে?" |
| "Migration auto run করি" | "Production এ apply করার risk কী?" |
| "Error message কপি করি" | "এই error type, message, stack — কী বলছে?" |

### Error debug এর ৫ ধাপ

1. **Read** — পুরো error message, পুরো stack trace
2. **Reproduce** — local এ একই error আনতে পারো?
3. **Isolate** — কোন line/condition এ আসে?
4. **Hypothesize** — কেন হতে পারে — ৩টা সম্ভাবনা ভাবো
5. **Fix and verify** — root cause fix, test যেন আবার না হয়

### Skill যেটা AI replace করতে পারে না

- Error message পড়ে বুঝা **কোথায় আসল সমস্যা**
- Production এ debug — log দেখে data এর pattern বুঝা
- Code review — অন্যের code এ subtle bug ধরা
- Trade-off — performance vs simplicity vs maintainability
- System design — কেন এই pattern, কেন না অন্যটা

এই skills যত develop হবে — তত দাম বাড়বে।

---

## শেষ কথা

প্রতিটা error তোমাকে শেখায়। যে error আজ ৩ ঘণ্টা নেয় — সেটা ৬ মাস পর ৩ মিনিটে fix করবা।

যা করবা:
1. **Error log করে রাখো** — তোমার নিজের দিন-পঞ্জিকা
2. **Root cause খোঁজো, hide করো না**
3. **Stack trace পুরোটা পড়ো** — শেষ লাইন প্রথম দেখো
4. **Reproduce করতে না পারলে fix করো না** — দেখা যাবে অন্য বাগ এর সাথে গুলিয়ে গেছে
5. **Senior দের জিজ্ঞেস করো** — কিন্তু আগে ১৫ মিনিট নিজে চেষ্টা করো

৬ মাস পর তুমি junior দের এই errors গুলো বুঝাবা।

---

*HMS project এর pattern এ লেখা — Autofac + EF Core 8 + ASP.NET 8 MVC + SQL Server।*
*এই file এ আরো error যোগ করতে পারো — প্রতিবার নতুন error solve করলে এখানে লেখো।*

*Last updated: 2026-05-12*
