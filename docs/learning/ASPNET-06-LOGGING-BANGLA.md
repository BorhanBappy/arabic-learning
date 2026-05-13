# Logging with Serilog (Bangla)

> Print কখনো production এ না। Logging structure লাগে।

## Log levels

| Level | কখন |
|---|---|
| Trace | সব কিছুর details |
| Debug | development debug |
| Information | normal flow ("user logged in") |
| Warning | সন্দেহজনক কিন্তু error না |
| Error | exception, কিছু fail |
| Critical | app crash, data loss |

Production এ usually Information+ log হয়।

## Built-in ILogger

```csharp
public class PatientService {
    private readonly ILogger<PatientService> _log;
    public PatientService(ILogger<PatientService> log) => _log = log;

    public void Save(Patient p) {
        _log.LogInformation("Saving patient {Name}", p.Name);
        try { /* ... */ }
        catch (Exception ex) {
            _log.LogError(ex, "Save failed for {PatientId}", p.Id);
            throw;
        }
    }
}
```

## Structured logging — গুরুত্বপূর্ণ

```csharp
// খারাপ
_log.LogInformation("Saving patient " + p.Name);

// ভালো
_log.LogInformation("Saving patient {Name}", p.Name);
```

দ্বিতীয় ভাবে log searchable হয় — "Name=Karim" filter করা যায়।

## Serilog (HMS use করে)

`Program.cs` এ:
```csharp
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .WriteTo.File("logs/hms-.txt", rollingInterval: RollingInterval.Day)
    .Enrich.FromLogContext()
    .CreateLogger();

builder.Host.UseSerilog();
```

## Sinks

কোথায় log যাবে:
- Console
- File
- Seq (powerful log server)
- Elasticsearch
- Application Insights (Azure)

```csharp
.WriteTo.Seq("http://localhost:5341")
```

## Log context (correlation)

প্রতি request এ একটা ID দিয়ে log link করা:
```csharp
using (_log.BeginScope(new Dictionary<string, object> { ["RequestId"] = id })) {
    // এই scope এর সব log এ RequestId থাকবে
}
```

## কী log করবে না

- Password, token, secret
- Full SQL with sensitive data
- Personal info (name, NID) — anonymize

## Common mistake

- String concat (`"x=" + x`) — structured না
- Try-catch এ swallow করা — log without rethrow
- Production এ Debug/Trace enabled — disk ভরে যাবে
- Same message 1000 বার — sampling consider করো

## পরবর্তী

- [ASPNET-07-CONFIG-BANGLA.md](ASPNET-07-CONFIG-BANGLA.md)
