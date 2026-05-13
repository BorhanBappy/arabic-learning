# Filters (Bangla)

> Middleware pipeline এর ভিতরে আরো ছোট pipeline — শুধু MVC এর জন্য।

## 5 ধরনের filter

| Filter | কখন run |
|---|---|
| **Authorization** | সবার আগে — access check |
| **Resource** | model binding এর আগে/পরে |
| **Action** | action method এর আগে/পরে |
| **Exception** | action throw করলে |
| **Result** | view render এর আগে/পরে |

## Action filter example

```csharp
public class LogActionFilter : IActionFilter {
    public void OnActionExecuting(ActionExecutingContext ctx) {
        Console.WriteLine($"→ {ctx.ActionDescriptor.DisplayName}");
    }
    public void OnActionExecuted(ActionExecutedContext ctx) {
        Console.WriteLine($"← done");
    }
}
```

Apply 3 way:
```csharp
// 1. একটা action এ
[ServiceFilter(typeof(LogActionFilter))]
public IActionResult Index() { }

// 2. global
services.AddControllersWithViews(o => o.Filters.Add<LogActionFilter>());

// 3. attribute হিসেবে
public class LogAttribute : ActionFilterAttribute { ... }
[Log]
public IActionResult Edit() { }
```

## Built-in: `[Authorize]`

আসলে একটা authorization filter। তাই Startup এ middleware ছাড়াও কাজ করে।

## Exception filter

Global error handling:
```csharp
public class GlobalExceptionFilter : IExceptionFilter {
    public void OnException(ExceptionContext ctx) {
        // log, return friendly view
        ctx.Result = new ViewResult { ViewName = "Error" };
        ctx.ExceptionHandled = true;
    }
}
```

## Filter vs Middleware — কোনটা কখন

| | Middleware | Filter |
|---|---|---|
| Scope | সব request | শুধু MVC actions |
| Access to ModelState | না | হ্যাঁ |
| Reorder | manual | order property |
| Use case | logging, auth, compression | validation, action-specific logic |

## HMS এ filter

HMS এ filter কম use হয় — অধিকাংশ work middleware এ। কিন্তু `[Authorize(Policy = "...")]` ব্যবহারের সময় behind-the-scene একটা authorization filter চলে।

## Common mistake

- Heavy logic filter এ ঢালা → action ধীর হয়
- Service inject করতে গিয়ে error → `[ServiceFilter]` use করো (not `[TypeFilter]`)
- Order set না করা → unexpected behavior

## পরবর্তী

- [ASPNET-06-LOGGING-BANGLA.md](ASPNET-06-LOGGING-BANGLA.md)
