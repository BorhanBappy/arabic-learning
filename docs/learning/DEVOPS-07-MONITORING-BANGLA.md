# Monitoring & Observability (Bangla)

> Production এ কী হচ্ছে দেখা। User report করার আগে আমি জানি।

## 3 Pillars

| Pillar | কী | tool |
|---|---|---|
| **Metrics** | সংখ্যা over time (CPU, RPS) | Prometheus, Grafana |
| **Logs** | text events | ELK, Loki, Seq |
| **Traces** | request এর journey across services | Jaeger, Zipkin, Tempo |

## Metrics

Numerical, time-series:
```
http_requests_total{method="GET", path="/patients"} 1245
http_request_duration_seconds{path="/patients", quantile="0.95"} 0.230
```

### Prometheus

Pull-based — apps `/metrics` endpoint expose করে।

ASP.NET এ:
```csharp
app.UseHttpMetrics();
app.MapMetrics();   // /metrics
```

Prometheus scrape করে। Grafana দিয়ে visualize।

## Logs

Already covered: [ASPNET-06-LOGGING-BANGLA.md](ASPNET-06-LOGGING-BANGLA.md)

Aggregation:
- **ELK** (Elasticsearch + Logstash + Kibana)
- **Loki + Grafana**
- **Seq** (dev-friendly)
- **Cloud-native** (CloudWatch, App Insights)

## Distributed tracing

Microservices এ একটা request 5 service হয়ে যায়। কোথায় slow?

OpenTelemetry standard:
```csharp
services.AddOpenTelemetry()
    .WithTracing(t => t
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddJaegerExporter());
```

Trace ID propagate হয় service to service।

## SLI / SLO / SLA

| | কী |
|---|---|
| **SLI** | Service Level Indicator — যা measure (uptime%) |
| **SLO** | Objective — target (99.9% uptime) |
| **SLA** | Agreement — promise to customer + penalty |

## Alerting

Threshold cross করলে notify:
- Error rate > 5%
- Response time p95 > 1s
- Disk > 85%
- CPU > 90% for 5 min

Channels: PagerDuty, Slack, email, SMS।

> **Alert fatigue** — important enemy। শুধু actionable alert রাখো।

## Dashboards

Grafana দিয়ে board:
- Request rate
- Error rate
- Latency (p50, p95, p99)
- CPU/Mem/Disk
- DB connection pool

## Health endpoints

ASP.NET:
```csharp
services.AddHealthChecks()
    .AddSqlServer(connectionString)
    .AddRedis("localhost:6379");
app.MapHealthChecks("/health");
```

K8s probe + load balancer use করে।

## APM tools (all-in-one)

- Application Insights (Azure)
- Datadog
- New Relic
- Dynatrace

Setup এ minute — UI rich।

## Common mistake

- শুধু uptime monitor — error rate miss
- Alert noisy → ignore হয়
- No retention plan — log/metric infinite store ব্যয়বহুল
- Production এ debug log — performance hurt
- PII log করা — privacy violation

## পরবর্তী

- [DEVOPS-08-CLOUD-BANGLA.md](DEVOPS-08-CLOUD-BANGLA.md)
