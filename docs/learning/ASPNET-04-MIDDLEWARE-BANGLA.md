# Middleware (Bangla)

> প্রতিটা request যেই pipeline এর মধ্যে দিয়ে যায়। প্রতিটা middleware একটা stage।

## ধারণা

```
Request → [M1] → [M2] → [M3] → Endpoint → [M3] → [M2] → [M1] → Response
```

দুইদিকে যায় — Request এ ঢুকে, Response এ ফেরে।

## Pipeline order — Startup.cs

HMS এর `Configure()`:
```csharp
app.UseExceptionHandler("/Home/Error");
app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<RbacPermissionMiddleware>();
app.UseMiddleware<RbacOperationLogMiddleware>();
app.UseEndpoints(...);
```

**Order matters.** Auth আগে না করলে subsequent middleware এ User info পাবে না।

## নিজের middleware লেখা

```csharp
public class LogMiddleware {
    private readonly RequestDelegate _next;
    public LogMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext ctx) {
        Console.WriteLine($"→ {ctx.Request.Path}");
        await _next(ctx);                       // next middleware কে call
        Console.WriteLine($"← {ctx.Response.StatusCode}");
    }
}

// register
app.UseMiddleware<LogMiddleware>();
```

## Inline middleware

ছোট কাজের জন্য:
```csharp
app.Use(async (ctx, next) => {
    ctx.Response.Headers["X-App"] = "HMS";
    await next();
});
```

## Short-circuit

কোনো middleware `next()` call না করলে pipeline ওখানেই থামে। Common pattern — authentication fail হলে 401 return।

## HMS এর RbacPermissionMiddleware

`HMS.Rbac/Middleware/RbacPermissionMiddleware.cs` — প্রতিটা request এ:
1. Route থেকে required permission detect
2. User এর permission এর সাথে match
3. Match না হলে 403, match হলে next call

## Built-in middleware

| Middleware | কাজ |
|---|---|
| UseStaticFiles | wwwroot এর file serve |
| UseRouting | URL → endpoint match |
| UseAuthentication | cookie/JWT validate |
| UseAuthorization | policy check |
| UseSession | session enable |
| UseCors | cross-origin allow |
| UseHttpsRedirection | http → https redirect |

## Common mistake

- Order ভুল — Authorization আগে Authentication দিলে কাজ করবে না
- `next()` call না করা — পরের middleware run হবে না
- Heavy work synchronous — async ব্যবহার করো
- Exception handler শেষে রাখা — শুরুতে রাখো যাতে সব ধরে

## পরবর্তী

- [ASPNET-05-FILTERS-BANGLA.md](ASPNET-05-FILTERS-BANGLA.md)
