# Caching (Bangla)

> Slow query কে memory তে রেখে fast response।

## কোথায় cache হয়

| Type | কোথায় | scope |
|---|---|---|
| In-memory | RAM (process) | এক server |
| Distributed | Redis / SQL | সব server |
| Response | full HTTP response | client/proxy |

## In-memory cache

```csharp
services.AddMemoryCache();

public class DropdownService {
    private readonly IMemoryCache _cache;
    public DropdownService(IMemoryCache cache) => _cache = cache;

    public List<Department> GetDepartments() {
        return _cache.GetOrCreate("departments", entry => {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30);
            return _db.Departments.ToList();
        });
    }
}
```

## Distributed cache (Redis)

Multiple server এ একসাথে cache share:
```csharp
services.AddStackExchangeRedisCache(opt => {
    opt.Configuration = "localhost:6379";
});
```

`IDistributedCache` inject — byte[] save/get।

## Response caching

পুরো response cache:
```csharp
[ResponseCache(Duration = 60)]
public IActionResult List() { }
```

## Cache invalidation — সবচেয়ে কঠিন part

> "There are only two hard things in CS: cache invalidation and naming."

Strategies:
- **Time-based**: 5 min পরে expire
- **Event-based**: data change হলে remove
- **Versioning**: key এ version (key v2)

```csharp
_cache.Remove("departments");  // department add/edit হলে call করো
```

## কী cache করবে

✓ ভালো candidates:
- Dropdown lists (departments, doctors)
- Rarely-changing config
- Heavy computation result

✗ cache করো না:
- User-specific frequently-changing data
- Sensitive data (cache eviction policy unclear)
- Already-fast query

## Cache stampede

Cache expire হওয়ার মুহূর্তে 1000 request DB hit করল → DB crash।

Solution: lock + "while one regenerates, others wait"।

## Common mistake

- কেবল time-based, invalidation skip — stale data
- Cache key collision (different feature same key)
- বড় object cache — RAM ভরে
- User-specific data global key দিয়ে cache — privacy bug

## পরবর্তী

- [ASPNET-09-BACKGROUND-BANGLA.md](ASPNET-09-BACKGROUND-BANGLA.md)
