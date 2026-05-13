# Configuration (Bangla)

> Hard-coded value app এ রাখো না। Config থেকে পড়ো।

## Sources (priority order)

1. Command-line args
2. Environment variables
3. User secrets (dev only)
4. `appsettings.{Environment}.json`
5. `appsettings.json`

উপরের নিচের value override করে।

## appsettings.json

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=HMS;..."
  },
  "Jwt": {
    "Issuer": "hms",
    "Audience": "hms-users",
    "ExpireHours": 8
  },
  "Smtp": {
    "Host": "smtp.gmail.com",
    "Port": 587
  }
}
```

## পড়া

### IConfiguration

```csharp
public class JwtService {
    private readonly string _issuer;
    public JwtService(IConfiguration config) {
        _issuer = config["Jwt:Issuer"];
        // বা: config.GetSection("Jwt")["Issuer"]
    }
}
```

### Options pattern (preferred)

```csharp
public class JwtOptions {
    public string Issuer { get; set; }
    public string Audience { get; set; }
    public int ExpireHours { get; set; }
}

// Startup
services.Configure<JwtOptions>(config.GetSection("Jwt"));

// inject
public class JwtService {
    private readonly JwtOptions _opt;
    public JwtService(IOptions<JwtOptions> opt) => _opt = opt.Value;
}
```

## Environment-specific

`appsettings.Development.json` — local এ override।
`appsettings.Production.json` — prod এ।

`ASPNETCORE_ENVIRONMENT=Development` env var দ্বারা choose হয়।

## Secrets — কোথায় রাখবে

| Where | Use |
|---|---|
| User secrets | Dev (laptop) |
| Env var | Dev/Prod |
| Azure Key Vault / AWS Secrets Manager | Prod |
| **NEVER** | git commit এ! |

User secrets:
```powershell
dotnet user-secrets init --project HMS.Web
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "..."
```

## Connection strings

```csharp
var conn = config.GetConnectionString("DefaultConnection");
```

`ConnectionStrings:DefaultConnection` এর shortcut।

## Reload on change

```csharp
services.Configure<JwtOptions>(config.GetSection("Jwt"));
// IOptionsMonitor inject করলে file change এ auto-reload পায়
```

## Common mistake

- Secret git এ push — disaster
- Prod password .json এ — env var/vault এ রাখো
- `IConfiguration` সব জায়গায় inject — Options pattern use করো
- `config["x"]` typo → null silently — Options এ compile-time safety

## পরবর্তী

- [ASPNET-08-CACHING-BANGLA.md](ASPNET-08-CACHING-BANGLA.md)
