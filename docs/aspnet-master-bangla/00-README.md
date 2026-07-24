# ASP.NET Core Master — সম্পূর্ণ বাংলা ডকুমেন্টেশন

> **.NET 10 (LTS) / C# 14 / ASP.NET Core 10** ভিত্তিক একটা পূর্ণাঙ্গ mastery বই।
> শূন্য থেকে শুরু করে production-grade, cloud-ready অ্যাপ্লিকেশন আর্কিটেক্ট করার লেভেল পর্যন্ত।
>
> **টার্গেট:** ৯০ অধ্যায়, প্রায় ৫৪০ পাতা।
> **ভাষা:** বাংলা প্রোজ + English technical terms (term-গুলো জোর করে বাংলা করলে বরং বিভ্রান্তি বাড়ে, তাই ইচ্ছে করেই ইংরেজিতে রাখা)।
> **কোড:** সব উদাহরণ modern best-practice — নতুন C# syntax, async-first, nullable-aware, DI-driven, testable। কোনো legacy বা "ঠেকা কাজ চালানো" কোড নেই। যেখানে পুরোনো প্যাটার্ন দেখানো হয়েছে, সেটা **কেন খারাপ** তা বোঝানোর জন্যই।

---

## এই বই কার জন্য

| আপনি যদি হন | কীভাবে পড়বেন |
|---|---|
| একদম নতুন | পর্ব ১ থেকে ক্রমানুসারে। C# ভিত্তি বাদ দেবেন না। |
| C# জানেন, ASP.NET নতুন | পর্ব ২ থেকে শুরু; পর্ব ১ reference হিসেবে রাখুন |
| MVC/API-তে কাজ করছেন | পর্ব ৪ (EF Core), পর্ব ৬ (Security), পর্ব ৮ (Advanced Patterns) |
| .NET 8 থেকে ১০-এ আসছেন | পরিশিষ্ট A (What's New) + অধ্যায় ৭, ১০, ৪৪, ৪৯ |
| Interview দিবেন | অধ্যায় ৯০ + প্রতি অধ্যায়ের "📌 মুখস্থ পয়েন্ট" |
| Architecture decision নিতে হবে | পর্ব ৮, ১১, ১২ |

---

## পড়ার নিয়ম (গুরুত্বপূর্ণ)

1. **কোড নিজে হাতে লিখুন।** কপি-পেস্ট করলে মনে থাকে না।
2. প্রতি অধ্যায়ের শেষে **"নিজে করুন"** সেকশন — skip করলে বইয়ের অর্ধেক মূল্য নষ্ট।
3. প্রতীক:
   - ⚠️ — এখানে প্রায় সবাই ভুল করে
   - 📌 — interview-এ আসে
   - 🚀 — .NET 10 / C# 14-এ নতুন
   - 🧪 — এটা কীভাবে টেস্ট করবেন
   - ⛔ — anti-pattern, production-এ কখনো না

---

## প্রতিটা অধ্যায়ের গঠন (fixed structure)

এই বইয়ের **প্রতিটা** অধ্যায় একই ছাঁচে লেখা। উদ্দেশ্য একটাই — পড়া শেষে ওই টপিকে আপনাকে কেউ প্রশ্ন করে আটকাতে না পারে।

| ধাপ | সেকশন | কী থাকে |
|---|---|---|
| ১ | **কেন দরকার** | সমস্যাটা কী, এই জিনিস না থাকলে কী হতো |
| ২ | **ভিত্তি (Basic)** | সবচেয়ে সহজ ভাষায় মূল ধারণা + প্রথম কোড |
| ৩ | **গভীরে (Intermediate)** | বাস্তব ব্যবহার, বিকল্পগুলোর তুলনা, কখন কোনটা |
| ৪ | **ভেতরে কী হচ্ছে (Internals)** | framework-এর ভেতরের মেকানিজম — এটাই আপনাকে অন্যদের থেকে আলাদা করবে |
| ৫ | **⚠️ সাধারণ ভুল ও সমাধান** | ভুল কোড → কেন ভুল → সঠিক কোড |
| ৬ | **🔧 সমস্যা সমাধান টেবিল** | লক্ষণ (symptom) → কারণ → সমাধান |
| ৭ | **📌 প্রশ্নোত্তর** | ১৫–৩০টা প্রশ্ন, সহজ থেকে কঠিন ক্রমে — উত্তরসহ |
| ৮ | **নিজে করুন** | হাতে-কলমে অনুশীলন |
| ৯ | **এক নজরে** | পুরো অধ্যায়ের সারাংশ কার্ড |

**প্রশ্নোত্তর সেকশনের লেভেল ম্যাপ:**

```
🟢 L1 — Junior      : সংজ্ঞা, "কী এটা", syntax
🟡 L2 — Mid         : "কেন এটা", তুলনা, কখন কোনটা
🟠 L3 — Senior      : internals, trade-off, edge case
🔴 L4 — Architect   : design decision, scale, failure mode
```

---

## পরিবেশ প্রস্তুতি

```bash
# .NET 10 SDK ইনস্টল আছে কিনা
dotnet --version          # 10.0.x আশা করছি
dotnet --list-sdks

# নতুন প্রজেক্ট
dotnet new webapp   -n Demo.Web      # Razor Pages
dotnet new mvc      -n Demo.Mvc      # MVC
dotnet new webapi   -n Demo.Api      # Minimal/Controller API
dotnet new xunit    -n Demo.Tests
```

`Demo.Web.csproj`-এ এই বইয়ের সব উদাহরণের baseline:

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>14.0</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
  </PropertyGroup>
</Project>
```

⚠️ `TreatWarningsAsErrors` প্রথমে যন্ত্রণা মনে হবে। কিন্তু এটাই আপনাকে nullable আর async-এর ভুল থেকে বাঁচাবে। দিন ১ থেকেই চালু রাখুন।

---

# সূচিপত্র

## পর্ব ১ — ভিত্তি: .NET ও C# ১৪  (অধ্যায় ১–৮, ~৪৮ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ০১ | .NET ইকোসিস্টেম — CLR, JIT, AOT, SDK, কম্পাইলেশন পাইপলাইন | [01-dotnet-ecosystem.md](01-dotnet-ecosystem.md) |
| ০২ | টাইপ সিস্টেম — value vs reference, stack vs heap, boxing | [02-csharp-type-system.md](02-csharp-type-system.md) |
| ০৩ | OOP ও composition — class, interface, polymorphism, DIP | [03-csharp-oop.md](03-csharp-oop.md) |
| ০৪ | Collections ও LINQ — deferred execution থেকে custom operator | [04-collections-linq.md](04-collections-linq.md) |
| ০৫ | async/await, Task, ValueTask, cancellation, IAsyncEnumerable | 05-async-await.md |
| ০৬ | Generics, delegate, event, expression tree | 06-generics-delegates.md |
| ০৭ | Modern C# — nullable, record, pattern matching, `field`, extension members 🚀 | 07-modern-csharp.md |
| ০৮ | Exception, IDisposable/IAsyncDisposable, GC ও memory model | 08-exception-memory.md |

## পর্ব ২ — ASP.NET Core ভিত্তি  (অধ্যায় ৯–১৬, ~৪৮ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ০৯ | ASP.NET Core আর্কিটেকচার — Kestrel, hosting, request lifecycle | 09-aspnet-core-intro.md |
| ১০ | Program.cs, WebApplicationBuilder, Generic Host, startup ordering | 10-program-host.md |
| ১১ | Middleware pipeline — গভীরে, custom middleware, ordering rules | 11-middleware.md |
| ১২ | Configuration provider chain ও Options pattern (+ validation) | 12-configuration.md |
| ১৩ | Dependency Injection — lifetime, keyed services, captive dependency | 13-dependency-injection.md |
| ১৪ | Logging — ILogger, source generator, structured logging, OpenTelemetry | 14-logging.md |
| ১৫ | Routing — endpoint routing, constraint, link generation | 15-routing.md |
| ১৬ | Environment, hosting model, in-process vs out-of-process | 16-environments.md |

## পর্ব ৩ — ASP.NET Core MVC ও Razor  (অধ্যায় ১৭–২৬, ~৬০ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ১৭ | MVC প্যাটার্ন — theory থেকে বাস্তব সিদ্ধান্ত | 17-mvc-pattern.md |
| ১৮ | Controller ও IActionResult — সম্পূর্ণ ম্যাপ | 18-controllers.md |
| ১৯ | Model binding ও validation (custom binder, IValidatableObject) | 19-model-binding-validation.md |
| ২০ | Razor view engine — syntax, compilation, RazorPages vs MVC | 20-razor.md |
| ২১ | Layout, partial, ViewComponent, section | 21-layout-partial-viewcomponent.md |
| ২২ | Tag helper — built-in ও custom | 22-tag-helpers.md |
| ২৩ | Areas ও modular monolith structure | 23-areas.md |
| ২৪ | Filter pipeline — action, result, exception, authorization, ordering | 24-filters.md |
| ২৫ | State management — session, TempData, cookie, distributed state | 25-state-management.md |
| ২৬ | Thin controller আর্কিটেকচার ও responsibility boundary | 26-controller-architecture.md |

## পর্ব ৪ — ডেটা ও EF Core ১০  (অধ্যায় ২৭–৩৮, ~৭২ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ২৭ | EF Core ১০ পরিচিতি ও DbContext lifecycle | 27-efcore-intro.md |
| ২৮ | Entity configuration — Fluent API, `IEntityTypeConfiguration`, complex type | 28-entity-configuration.md |
| ২৯ | Relationship — 1:1, 1:N, N:N, owned entity | 29-relationships.md |
| ৩০ | Migration — টিমে বাঁচার নিয়ম, idempotent script, drift | 30-migrations.md |
| ৩১ | Query translation, `LeftJoin`/`RightJoin` 🚀, split query | 31-querying.md |
| ৩২ | Change tracker, SaveChanges interceptor, audit log | 32-change-tracking.md |
| ৩৩ | Performance — AsNoTracking, projection, N+1, compiled query | 33-efcore-performance.md |
| ৩৪ | Transaction, isolation level, optimistic concurrency | 34-transactions-concurrency.md |
| ৩৫ | Raw SQL, `ExecuteUpdate`/`ExecuteDelete`, stored procedure, view | 35-raw-sql.md |
| ৩৬ | Repository ও Unit of Work — কখন লাগে, কখন anti-pattern | 36-repository-uow.md |
| ৩৭ | Seeding ও reference data কৌশল | 37-seeding.md |
| ৩৮ | Dapper ও hybrid data access, read/write split | 38-dapper-hybrid.md |

## পর্ব ৫ — Web API  (অধ্যায় ৩৯–৪৬, ~৪৮ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৩৯ | REST ভিত্তি, resource design, idempotency | 39-rest-fundamentals.md |
| ৪০ | API controller, attribute routing, `ApiController` আচরণ | 40-api-controllers.md |
| ৪১ | DTO, mapping কৌশল (manual vs Mapperly vs AutoMapper) | 41-dto-mapping.md |
| ৪২ | API versioning কৌশল | 42-api-versioning.md |
| ৪৩ | OpenAPI 3.1 🚀, Swagger UI, Scalar, client generation | 43-openapi.md |
| ৪৪ | Minimal API — filter, group, TypedResults, validation 🚀 | 44-minimal-api.md |
| ৪৫ | Content negotiation, System.Text.Json গভীরে, source-gen serializer | 45-serialization.md |
| ৪৬ | Error handling — `IExceptionHandler`, ProblemDetails, RFC 9457 | 46-api-error-handling.md |

## পর্ব ৬ — Security ও Authentication  (অধ্যায় ৪৭–৫৬, ~৬০ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৪৭ | Authentication vs Authorization — claim-based মডেল | 47-auth-concepts.md |
| ৪৮ | Cookie authentication ও session security | 48-cookie-auth.md |
| ৪৯ | ASP.NET Core Identity + passkey/WebAuthn 🚀 | 49-identity.md |
| ৫০ | JWT — signing, validation, refresh token rotation | 50-jwt.md |
| ৫১ | OAuth 2.1 ও OpenID Connect, PKCE, BFF প্যাটার্ন | 51-oauth-oidc.md |
| ৫২ | Authorization — policy, requirement, handler, resource-based | 52-authorization.md |
| ৫৩ | কাস্টম RBAC/permission সিস্টেম ডিজাইন | 53-custom-rbac.md |
| ৫৪ | Data Protection API, hashing, encryption at rest | 54-data-protection.md |
| ৫৫ | OWASP Top 10 — ASP.NET Core প্রেক্ষাপটে | 55-owasp.md |
| ৫৬ | HTTPS, HSTS, CORS, CSP, security header | 56-transport-security.md |

## পর্ব ৭ — ফ্রন্টএন্ড ইন্টিগ্রেশন  (অধ্যায় ৫৭–৬২, ~৩৬ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৫৭ | Static asset pipeline — `MapStaticAssets` 🚀, fingerprint, compression | 57-static-assets.md |
| ৫৮ | AJAX প্যাটার্ন ও progressive enhancement | 58-ajax-patterns.md |
| ৫৯ | Server-side paging, sorting, filtering (grid contract) | 59-server-side-grid.md |
| ৬০ | CSS আর্কিটেকচার ও design token | 60-css-architecture.md |
| ৬১ | SignalR — real-time, scale-out, backplane | 61-signalr.md |
| ৬২ | Blazor — Server, WASM, Auto; কখন লাগবে কখন না | 62-blazor.md |

## পর্ব ৮ — অ্যাডভান্সড প্যাটার্ন  (অধ্যায় ৬৩–৭০, ~৪৮ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৬৩ | Layered, Clean, Vertical Slice আর্কিটেকচার | 63-architecture-styles.md |
| ৬৪ | CQRS ও mediator প্যাটার্ন | 64-cqrs.md |
| ৬৫ | Domain event, outbox প্যাটার্ন, eventual consistency | 65-domain-events.md |
| ৬৬ | Background service, `IHostedService`, job scheduler | 66-background-jobs.md |
| ৬৭ | Caching — `HybridCache` 🚀, output cache, Redis, invalidation | 67-caching.md |
| ৬৮ | Resilience — health check, `Microsoft.Extensions.Resilience`, circuit breaker | 68-resilience.md |
| ৬৯ | Multi-tenancy — data isolation কৌশল | 69-multi-tenancy.md |
| ৭০ | Localization ও globalization (বাংলা সহ) | 70-localization.md |

## পর্ব ৯ — টেস্টিং  (অধ্যায় ৭১–৭৪, ~২৪ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৭১ | Unit testing — xUnit v3, NSubstitute, test design | 71-unit-testing.md |
| ৭২ | Integration testing — `WebApplicationFactory`, Testcontainers | 72-integration-testing.md |
| ৭৩ | E2E — Playwright | 73-e2e-testing.md |
| ৭৪ | Test data, fixture, builder প্যাটার্ন, snapshot testing | 74-test-data.md |

## পর্ব ১০ — Performance  (অধ্যায় ৭৫–৭৮, ~২৪ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৭৫ | Profiling ও BenchmarkDotNet | 75-profiling.md |
| ৭৬ | Async performance ও thread-pool starvation | 76-async-performance.md |
| ৭৭ | Memory — `Span<T>`, pooling, allocation বাজেট | 77-memory-performance.md |
| ৭৮ | End-to-end request optimization | 78-request-optimization.md |

## পর্ব ১১ — DevOps ও Deployment  (অধ্যায় ৭৯–৮৪, ~৩৬ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৭৯ | Publish — FDD, self-contained, single file, Native AOT, trimming | 79-publish.md |
| ৮০ | IIS ও Windows hosting | 80-iis-hosting.md |
| ৮১ | Docker ও কন্টেইনার (`dotnet publish /t:PublishContainer`) | 81-docker.md |
| ৮২ | CI/CD পাইপলাইন | 82-cicd.md |
| ৮৩ | Observability — log, metric, trace (OpenTelemetry) | 83-observability.md |
| ৮৪ | Production configuration ও secret management | 84-production-config.md |

## পর্ব ১২ — বাস্তব প্রয়োগ  (অধ্যায় ৮৫–৯০, ~৩৬ পাতা)

| # | অধ্যায় | ফাইল |
|---|---|---|
| ৮৫ | একটা রেফারেন্স আর্কিটেকচার — পুরো ছবি | 85-reference-architecture.md |
| ৮৬ | একটা ফিচার শূন্য থেকে শেষ পর্যন্ত (walkthrough) | 86-feature-walkthrough.md |
| ৮৭ | Reporting, export, document generation | 87-reporting.md |
| ৮৮ | Release, migration ও rollback প্রসেস | 88-release-process.md |
| ৮৯ | Debugging ও production troubleshooting playbook | 89-debugging-playbook.md |
| ৯০ | Master checklist ও interview প্রস্তুতি | 90-master-checklist.md |

## পরিশিষ্ট

| # | বিষয় | ফাইল |
|---|---|---|
| A | .NET 8 → 10 আপগ্রেড গাইড ও নতুন ফিচার সারাংশ | A-whats-new-net10.md |
| B | দ্রুত রেফারেন্স — CLI, LINQ, EF Core, regex | B-quick-reference.md |
| C | শব্দকোষ (Glossary) — বাংলা ↔ English | C-glossary.md |

---

## অগ্রগতি (Progress)

- [x] কাঠামো ও সূচিপত্র
- [x] অধ্যায় ০১–০৪
- [ ] অধ্যায় ০৫–৯০, পরিশিষ্ট A–C

> লেখা চলমান। প্রতি ব্যাচে ৩–৫টা অধ্যায় যোগ হচ্ছে।
