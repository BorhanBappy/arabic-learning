# EF Core (Bangla)

> Database কে object এর মতো access করার tool. SQL লিখতে হয় না।

## DbContext

পুরো DB এর representation। HMS এ `HMS.Repository/ApplicationDbContext.cs`।

```csharp
public class ApplicationDbContext : DbContext {
    public DbSet<Patient> Patients { get; set; }
    public DbSet<PatientAdmission> Admissions { get; set; }
    // প্রতিটা DbSet = একটা table
}
```

## Entity

C# class = DB table। HMS এ সব entity inherit করে `AuditableEntity`:

```csharp
public class AuditableEntity {
    public Guid Id { get; set; }
    public DateTime Created { get; set; }
    public DateTime? LastModified { get; set; }
    public string CreatedBy { get; set; }
    public string LastModifiedBy { get; set; }
    public bool IsActive { get; set; }
    public bool IsDeleted { get; set; }
}
```

Migration এ automatic এই column গুলো add হয়।

## CRUD operations

### Read

```csharp
var patient = await db.Patients.FindAsync(id);
var list = await db.Patients.Where(p => p.Age > 30).ToListAsync();
var count = await db.Patients.CountAsync();
```

### Create

```csharp
db.Patients.Add(new Patient { Name = "Karim" });
await db.SaveChangesAsync();
```

### Update

```csharp
var p = await db.Patients.FindAsync(id);
p.Name = "Updated";
await db.SaveChangesAsync();  // change tracker নিজে detect করে
```

### Delete

```csharp
db.Patients.Remove(patient);
await db.SaveChangesAsync();
```

HMS এ soft delete preferred: `IsDeleted = true`।

## Migrations

Schema change কে version control করা:

```powershell
dotnet ef migrations add AddPatientPhone --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

> **HMS rule**: হাতে migration file বানিও না, সবসময় tool use করো ([feedback memory])।

## Relationships

### One-to-many
```csharp
public class PatientAdmission {
    public Guid PatientId { get; set; }
    public Patient Patient { get; set; }  // navigation
}
public class Patient {
    public ICollection<PatientAdmission> Admissions { get; set; }
}
```

### Loading strategies

| Strategy | কীভাবে | কখন |
|---|---|---|
| Eager | `.Include(p => p.Admissions)` | জানি লাগবে |
| Lazy | navigation access করলে auto | লাগতেও পারে |
| Explicit | `.Entry(p).Collection().Load()` | conditional |

## N+1 problem

```csharp
// খারাপ — N+1 query
var patients = db.Patients.ToList();
foreach (var p in patients) {
    Console.WriteLine(p.Admissions.Count);  // প্রতিবার DB hit
}

// ভালো
var patients = db.Patients.Include(p => p.Admissions).ToList();
```

## AsNoTracking

শুধু read করলে tracking off করো — fast এবং কম memory:
```csharp
var list = await db.Patients.AsNoTracking().ToListAsync();
```

## Transaction

```csharp
using var tx = await db.Database.BeginTransactionAsync();
try {
    db.Patients.Add(p);
    db.Admissions.Add(a);
    await db.SaveChangesAsync();
    await tx.CommitAsync();
} catch {
    await tx.RollbackAsync();
    throw;
}
```

বা HMS এর `IUnitOfWork` pattern use করো।

## Common mistake

- `SaveChangesAsync()` ভুলে যাওয়া
- Loop এর ভিতরে `SaveChangesAsync` (slow) — bulk এর শেষে call করো
- `Include` overuse — full graph load
- DbContext singleton বানানো — concurrency bug
- new column not-null বানানো → migration fail ([feedback memory])

## পরবর্তী

- [ASPNET-04-MIDDLEWARE-BANGLA.md](ASPNET-04-MIDDLEWARE-BANGLA.md)
