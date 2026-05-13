# Background Services & Hosted Services (Bangla)

> HTTP request এর বাইরে কিছু চালানোর উপায়।

## কখন দরকার

- প্রতি ১০ মিনিট এ DB cleanup
- App start এ seed data populate
- Queue থেকে message process
- Email batch send

## IHostedService

App এর সাথে start/stop হয়:
```csharp
public class CleanupHostedService : IHostedService {
    public Task StartAsync(CancellationToken ct) {
        // app start এ
        return Task.CompletedTask;
    }
    public Task StopAsync(CancellationToken ct) {
        // app stop এ
        return Task.CompletedTask;
    }
}

services.AddHostedService<CleanupHostedService>();
```

## BackgroundService (easier)

```csharp
public class CleanupService : BackgroundService {
    protected override async Task ExecuteAsync(CancellationToken stoppingToken) {
        while (!stoppingToken.IsCancellationRequested) {
            // কাজ
            await Task.Delay(TimeSpan.FromMinutes(10), stoppingToken);
        }
    }
}
```

## HMS এ examples

- `RbacAndApplicationSeederHostedService` — startup এ default role/permission seed
- `RbacSchemaHostedService` — RBAC schema sync

## Scoped service inject

Hosted service singleton — scoped service inject করা যায় না সরাসরি।
```csharp
public CleanupService(IServiceScopeFactory scopeFactory) { ... }

using var scope = _scopeFactory.CreateScope();
var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
```

## Cron-style scheduling

Built-in support কম। Library use করো:
- **Hangfire** — UI সহ
- **Quartz.NET** — cron expression
- **Coravel** — simple

```csharp
RecurringJob.AddOrUpdate("daily-cleanup", () => Cleanup(), Cron.Daily);
```

## Long-running task

`Task.Run` web action এ কখনো না — request finish হলে cancel হতে পারে।

বদলে: queue (RabbitMQ/Azure Queue) এ enqueue, background worker process।

## Common mistake

- `try-catch` ছাড়া background service — exception তে service silently মরে
- Cancellation token ignore করা — graceful shutdown ভাঙে
- Scoped service singleton এ inject — captive dependency
- DB connection long-lived — pool exhaust

## পরবর্তী

- [ASPNET-10-SIGNALR-BANGLA.md](ASPNET-10-SIGNALR-BANGLA.md)
