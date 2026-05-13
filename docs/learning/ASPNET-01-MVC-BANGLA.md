# ASP.NET MVC Pattern (Bangla)

> MVC এর M, V, C — আর HMS এ কীভাবে use হয়।

## MVC মানে কী

| Letter | কী | কাজ |
|---|---|---|
| **M**odel | Data + business logic | "Patient" data, validation |
| **V**iew | UI / HTML | Patient list table দেখানো |
| **C**ontroller | Request handler | URL → কোন logic চালাবে |

## Request কীভাবে flow করে

```
Browser → URL → Routing → Controller → Model/Service → View → HTML → Browser
```

HMS এর URL example:
```
/PAMS/Admission/Index
   ↓
Area=PAMS, Controller=Admission, Action=Index
   ↓
AdmissionController.Index() execute
   ↓
Views/Admission/Index.cshtml render
```

## Routing

`Startup.cs` এ:
```csharp
endpoints.MapControllerRoute(
    name: "areas",
    pattern: "{area:exists}/{controller=Home}/{action=Index}/{id?}");
```

মানে:
- `/PAMS/Admission/Edit/5` → Area=PAMS, Controller=Admission, Action=Edit, id=5
- `/Home/Index` → Area=null, Controller=Home, Action=Index

## Areas

বড় project এ folder organize করার জন্য। HMS এ:
- `Areas/PAMS/` — admission related
- `Areas/LIS/` — lab related
- `Areas/ACARE/` — patient registration
- `Areas/EMERG/` — emergency

Controller এ:
```csharp
[Area("PAMS")]
public class AdmissionController : Controller { ... }
```

## Controller এর সাধারণ pattern

```csharp
public class AdmissionController : Controller
{
    private readonly IPamsService _service;
    public AdmissionController(IPamsService service) { _service = service; }

    public IActionResult Index() {
        var list = _service.GetAll();
        return View(list);
    }

    [HttpPost]
    public IActionResult Add(AdmissionModel model) {
        if (!ModelState.IsValid) return View(model);
        _service.Save(model);
        return RedirectToAction(nameof(Index));
    }
}
```

> **HMS rule**: Controller এ service inject করো না। Model এ resolve করো (Autofac দিয়ে)। দেখো [feedback memory: no service in controller]।

## Action result types

| Return | কী হয় |
|---|---|
| `View()` | Razor view render |
| `RedirectToAction()` | 302 redirect |
| `Json(obj)` | JSON response (API) |
| `NotFound()` | 404 |
| `Forbid()` | 403 |
| `Ok(obj)` | 200 with body |
| `BadRequest("msg")` | 400 |

## Model binding

URL/form data automatic model এ map হয়:
```
POST /PAMS/Admission/Add
Body: PatientName=Karim&Age=30

→ public IActionResult Add(AdmissionModel model)
  model.PatientName = "Karim", model.Age = 30
```

## ViewBag, ViewData, TempData

| | scope | use case |
|---|---|---|
| ViewBag | One request | dropdown data |
| ViewData | One request (dictionary) | same |
| TempData | Until next request | redirect এর পর message ("Saved!") |

```csharp
TempData["Success"] = "Patient saved";
return RedirectToAction("Index");
```

## Common mistake

- Controller এ business logic ঢালা → Service এ রাখো
- `return View()` এ wrong view name → action এর সাথে file name match হতে হবে
- Async action না করা DB call এর জন্য → `async Task<IActionResult>` use করো

## পরবর্তী doc

- [ASPNET-02-DI-BANGLA.md](ASPNET-02-DI-BANGLA.md) — Dependency Injection
