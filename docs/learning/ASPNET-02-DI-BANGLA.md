# Dependency Injection in ASP.NET Core (Bangla)

> DI = "নিজে object create না করে, কেউ এসে দিয়ে যাবে"

## কেন দরকার

**DI ছাড়া:**
```csharp
public class AdmissionController {
    private PamsService _service = new PamsService(new DbContext(...));
    // hard-coded — test করা কঠিন, dependency change করা কঠিন
}
```

**DI সহ:**
```csharp
public class AdmissionController {
    private readonly IPamsService _service;
    public AdmissionController(IPamsService service) { _service = service; }
}
```

Framework নিজে এসে concrete class inject করে দেয়।

## 3 Lifetimes

| Lifetime | কতবার create | use case |
|---|---|---|
| **Transient** | প্রতিবার | stateless utility |
| **Scoped** | প্রতি request এ একবার | DbContext, service |
| **Singleton** | পুরো app এ একবার | config, cache, logger |

```csharp
services.AddTransient<IEmailSender, EmailSender>();
services.AddScoped<IPamsService, PamsService>();
services.AddSingleton<IConfiguration>(config);
```

## HMS এ Autofac কেন

Built-in DI সব করতে পারে। কিন্তু HMS এ **Autofac** use করা — কারণ:
- Module-based registration
- Property injection
- Named/keyed services
- Convention-based scanning

`Startup.cs` এ:
```csharp
public void ConfigureContainer(ContainerBuilder builder) {
    builder.RegisterType<PamsService>().As<IPamsService>().InstancePerLifetimeScope();
    // ...
}
```

## Captive dependency — সাবধান

Singleton এ Scoped inject করো না। Singleton একবারই create হয় — scoped object তখন "captive" হয়ে যায়, আর update হয় না।

```csharp
// ভুল
services.AddSingleton<ICache, CacheService>();  // singleton
services.AddScoped<IDbContext, AppDbContext>(); // scoped
// CacheService এ IDbContext inject করলে → captive bug
```

## Constructor vs Property injection

Default: constructor injection (mandatory dependency)।

Property injection rare cases এ (circular dependency avoid)।

## Common mistake

- "new" দিয়ে service create করা — DI বাইপাস হয়
- Scoped service কে singleton এ inject
- Lifetime mismatch — DbContext singleton বানানো (memory leak)
- Service Locator anti-pattern (`IServiceProvider` everywhere)

## পরবর্তী

- [ASPNET-03-EFCORE-BANGLA.md](ASPNET-03-EFCORE-BANGLA.md)
