# অধ্যায় ০১ — .NET ইকোসিস্টেম: CLR, JIT, AOT, SDK ও কম্পাইলেশন পাইপলাইন

> আপনার লেখা `Console.WriteLine("Hello")` লাইনটা CPU-তে পৌঁছানো পর্যন্ত ঠিক কী কী ঘটে — এই অধ্যায় শেষে আপনি প্রতিটা ধাপ নাম ধরে বলতে পারবেন।

---

## ১.১ কেন দরকার

বেশিরভাগ .NET ডেভেলপার পাঁচ বছর কাজ করেও এই প্রশ্নগুলোতে আটকে যান:

- "`dotnet build` আর `dotnet publish`-এর পার্থক্য কী?"
- "আপনার অ্যাপ কি JIT না AOT-এ চলে? পার্থক্য কী?"
- "`net10.0` লেখা মানে কী? .NET Framework 4.8-এর সাথে সম্পর্ক কী?"
- "প্রথম request সবসময় ধীর কেন?"
- "DLL কি machine code? না হলে কী?"

এগুলো "trivia" না। প্রতিটার সরাসরি প্রভাব আছে আপনার অ্যাপের **startup time, memory footprint, deployment size, এবং cloud bill**-এ। ভিত্তি না বুঝলে আপনি performance সমস্যা debug করতে পারবেন না — শুধু Stack Overflow থেকে কোড কপি করবেন।

---

## ১.২ ভিত্তি — .NET আসলে কী

**.NET একটা platform**, ভাষা না। এর তিনটে অংশ:

```
┌─────────────────────────────────────────────────────────┐
│                    আপনার কোড                             │
│              C#  /  F#  /  VB.NET                        │
└────────────────────────┬────────────────────────────────┘
                         │  compiler (Roslyn)
                         ▼
┌─────────────────────────────────────────────────────────┐
│      IL (Intermediate Language) + Metadata               │
│               .dll / .exe ফাইল                           │
└────────────────────────┬────────────────────────────────┘
                         │  runtime
                         ▼
┌─────────────────────────────────────────────────────────┐
│   CoreCLR — Execution Engine                             │
│   ├─ Class Loader        ├─ JIT Compiler                 │
│   ├─ Garbage Collector   ├─ Exception Handling           │
│   └─ Type System         └─ Threading / Interop          │
└────────────────────────┬────────────────────────────────┘
                         │  native machine code
                         ▼
              ┌──────────────────────┐
              │   CPU (x64 / Arm64)  │
              └──────────────────────┘
```

পাশাপাশি চলে **BCL (Base Class Library)** — `System.String`, `List<T>`, `HttpClient`, `File` — যা আপনি প্রতিদিন ব্যবহার করেন।

### তিনটে শব্দ যেগুলো গুলিয়ে যায়

| শব্দ | মানে |
|---|---|
| **CLR** | Common Language Runtime — সাধারণ নাম |
| **CoreCLR** | আধুনিক .NET-এর আসল runtime implementation (open source, cross-platform) |
| **Mono / NativeAOT** | বিকল্প runtime — Mono মোবাইল/WASM-এ, NativeAOT সম্পূর্ণ pre-compiled |

📌 কেউ "CLR" বললে আজকের প্রেক্ষাপটে সে **CoreCLR** বোঝাচ্ছে।

---

## ১.৩ ইতিহাস — কেন এত নাম

এই টাইমলাইনটা মনে রাখলে সব confusion শেষ:

| সময় | নাম | যা ঘটল |
|---|---|---|
| ২০০২–২০১৯ | **.NET Framework** (1.0 → 4.8) | শুধু Windows, machine-wide install, IIS-নির্ভর। এখন শুধু maintenance mode — নতুন feature আসে না |
| ২০১৬–২০১৯ | **.NET Core** (1.0 → 3.1) | সম্পূর্ণ rewrite: cross-platform, open source, side-by-side install |
| ২০১৯ | **.NET Standard** | পুরোনো Framework আর Core-এর মধ্যে code share করার একটা API চুক্তি (spec)। আজ প্রায় অপ্রয়োজনীয় |
| ২০২০+ | **.NET 5, 6, 7, 8, 9, 10** | "Core" শব্দটা বাদ। এক প্ল্যাটফর্ম, বছরে একটা রিলিজ |

⚠️ **.NET 4.8 ≠ .NET 4** — .NET Framework 4.8 হলো পুরোনো ধারা, আর .NET 10 নতুন ধারা। ভার্সন নম্বর দেখে বিভ্রান্ত হবেন না। .NET 5 ইচ্ছে করেই 4-এর পরে নামানো হয়েছে যেন 4.x-এর সাথে না মেলে।

### রিলিজ চক্র — LTS vs STS

```
নভেম্বর প্রতি বছর একটা রিলিজ

.NET 8  (Nov 2023) — LTS  → ৩ বছর সাপোর্ট
.NET 9  (Nov 2024) — STS  → ১৮ মাস সাপোর্ট
.NET 10 (Nov 2025) — LTS  → ৩ বছর সাপোর্ট   ← এই বইয়ের টার্গেট
.NET 11 (Nov 2026) — STS
```

- **LTS (Long Term Support)** — জোড়া সংখ্যা, ৩ বছর। Production-এ এটাই নিন।
- **STS (Standard Term Support)** — বিজোড় সংখ্যা, ১৮ মাস। নতুন feature আগে পেতে চাইলে।

📌 **সিদ্ধান্তের নিয়ম:** enterprise/hospital/banking অ্যাপ → সবসময় LTS। ছোট internal tool বা আপনি যদি প্রতি বছর upgrade করতে রাজি থাকেন → STS চলে।

---

## ১.৪ SDK vs Runtime — সবচেয়ে বেশি ভুল হওয়া জিনিস

```
┌──────────────────────────────────────────┐
│              .NET SDK                    │
│  (ডেভেলপারের মেশিনে / build server-এ)     │
│                                          │
│   ├─ Roslyn compiler (csc)               │
│   ├─ MSBuild                             │
│   ├─ dotnet CLI (new/build/test/publish) │
│   ├─ NuGet client                        │
│   └─ ┌────────────────────────────────┐  │
│      │        .NET Runtime            │  │
│      │  (production server-এ শুধু এটা) │  │
│      │   ├─ CoreCLR + JIT + GC        │  │
│      │   └─ BCL assemblies            │  │
│      └────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

**SDK-এর ভেতরেই Runtime থাকে।** তাই dev মেশিনে আলাদা করে runtime install করার দরকার নেই।

```bash
dotnet --list-sdks       # কোন কোন SDK আছে
dotnet --list-runtimes   # কোন কোন runtime আছে
dotnet --info            # সব একসাথে + OS/architecture
```

আউটপুট এরকম হবে:

```
.NET SDKs installed:
  10.0.100 [C:\Program Files\dotnet\sdk]

.NET runtimes installed:
  Microsoft.AspNetCore.App 10.0.0 [...]   ← ওয়েব অ্যাপের জন্য
  Microsoft.NETCore.App 10.0.0    [...]   ← কনসোল/লাইব্রেরির জন্য
  Microsoft.WindowsDesktop.App 10.0.0     ← WPF/WinForms
```

⚠️ Production server-এ ASP.NET Core অ্যাপ চালাতে **`Microsoft.AspNetCore.App` runtime** লাগে, শুধু `NETCore.App` না। "It works on my machine but not on server" — ৭০% ক্ষেত্রে এটাই কারণ।

### `global.json` — SDK ভার্সন লক করা

একই মেশিনে ৫টা SDK থাকলে কোনটা ব্যবহার হবে? Repo-এর root-এ:

```json
{
  "sdk": {
    "version": "10.0.100",
    "rollForward": "latestFeature",
    "allowPrerelease": false
  }
}
```

| `rollForward` মান | আচরণ |
|---|---|
| `disable` | ঠিক এই version, নইলে error |
| `patch` | 10.0.100 → 10.0.1xx এর মধ্যে সর্বশেষ patch |
| `latestFeature` | 10.0.x এর মধ্যে সর্বশেষ feature band ✅ সাধারণত সেরা |
| `latestMajor` | যেকোনো নতুন major |

📌 **কেন লাগে:** টিমের একজনের মেশিনে .NET 11 preview আছে, বাকিদের নেই — `global.json` না থাকলে ওর build অন্যদের থেকে আলাদা আচরণ করবে। CI/CD-তেও একই কারণে বাধ্যতামূলক ধরুন।

---

## ১.৫ কম্পাইলেশন পাইপলাইন — ধাপে ধাপে

### ধাপ ১: C# → IL (build time)

Roslyn compiler আপনার `.cs` ফাইলগুলো পড়ে **IL (Intermediate Language)** তৈরি করে। এটা machine code না — একটা stack-based virtual instruction set।

```csharp
public int Add(int a, int b) => a + b;
```

এর IL:

```
.method public hidebysig instance int32 Add(int32 a, int32 b) cil managed
{
  .maxstack 2
  ldarg.1      // a stack-এ push
  ldarg.2      // b stack-এ push
  add          // দুটো pop, যোগ, ফল push
  ret          // return
}
```

দেখতে চাইলে: [sharplab.io](https://sharplab.io) — বাম দিকে C#, ডান দিকে IL/JIT asm। **শিখতে চাইলে এই টুলটা আপনার সবচেয়ে বড় বন্ধু।**

### ধাপ ২: Assembly তৈরি

আউটপুট `.dll` (বা `.exe`) — এটা একটা **PE (Portable Executable)** ফাইল যার ভেতরে:

| অংশ | কী থাকে |
|---|---|
| **IL code** | উপরের instruction গুলো |
| **Metadata** | কোন type, method, field, property আছে — নাম ও signature সহ |
| **Manifest** | assembly-র নাম, version, culture, কোন কোন assembly-র উপর নির্ভরশীল |
| **Resources** | embedded ফাইল, string table, icon |

📌 **Metadata-ই .NET-এর superpower।** Reflection, dependency injection, serialization, ORM, Swagger — সবই metadata পড়ে কাজ করে। Native C++ DLL-এ এই তথ্য থাকে না, তাই সেখানে এসব করা কঠিন।

### ধাপ ৩: Runtime-এ JIT (Just-In-Time)

অ্যাপ চালু হলে CoreCLR IL পড়ে, এবং **যখন যে method প্রথমবার কল হয়, তখন সেটাকে** native machine code-এ রূপান্তর করে।

```
Method প্রথমবার কল
      │
      ▼
JIT compile → native code তৈরি → code cache-এ রাখা
      │
      ▼
পরের বার কল → cache থেকে সরাসরি native code চলে (JIT আর হয় না)
```

এজন্যই **প্রথম request ধীর, পরেরগুলো দ্রুত।** এটাকে বলে *warm-up*।

### ধাপ ৪: Tiered Compilation ও Dynamic PGO

.NET শুধু একবার JIT করে না — সময়ের সাথে কোড **আরও ভালো** হয়:

```
Tier 0  ─ দ্রুত compile, কম optimize
   │      (উদ্দেশ্য: অ্যাপ তাড়াতাড়ি চালু হোক)
   │      সাথে instrumentation বসায় — কোন branch কতবার নেওয়া হলো,
   │      কোন interface-এর behind আসলে কোন concrete type আসছে
   │
   │  method ৩০ বার কল হলো / loop অনেকবার ঘুরল
   ▼
Tier 1  ─ ধীরে compile, আক্রমণাত্মক optimize
          (inlining, bounds-check elimination,
           guarded devirtualization — Dynamic PGO-র তথ্য কাজে লাগিয়ে)
```

**OSR (On-Stack Replacement):** একটা long-running loop যদি Tier 0-তে আটকে থাকে, .NET মাঝপথেই সেটাকে Tier 1-এ replace করতে পারে — loop শেষ হওয়ার অপেক্ষা করে না।

**Dynamic PGO (Profile-Guided Optimization)** .NET 8 থেকে ডিফল্টে চালু। বাস্তব ফল: interface call গুলো devirtualize হয়ে যায়।

```csharp
// আপনি লিখলেন:
IShape s = GetShape();
var area = s.GetArea();   // virtual call — ধীর

// PGO দেখল ৯৯% সময় s আসলে Circle
// Tier 1-এ JIT লিখল:
if (s.GetType() == typeof(Circle))
    area = ((Circle)s).GetArea();   // inline হয়ে গেল, দ্রুত
else
    area = s.GetArea();             // fallback
```

⚠️ **Benchmark করার সময় এটা মনে রাখুন।** প্রথম ১০০০ iteration-এর ফল আর ১০ লাখতম iteration-এর ফল সম্পূর্ণ আলাদা হবে। এজন্যই BenchmarkDotNet warm-up round চালায় (অধ্যায় ৭৫)।

---

## ১.৬ JIT-এর বিকল্প — ReadyToRun ও Native AOT

JIT-এর দুটো খরচ: **startup latency** আর **memory (JIT নিজেই memory খায়)**। সমাধান দুটো:

### ReadyToRun (R2R)

Publish-এর সময়ই IL-এর পাশাপাশি native code জেনারেট করে রাখা।

```xml
<PropertyGroup>
  <PublishReadyToRun>true</PublishReadyToRun>
</PropertyGroup>
```

```bash
dotnet publish -c Release -r win-x64 --self-contained
```

- ✅ Startup অনেক দ্রুত
- ✅ IL-ও থাকে, তাই Tier 1 re-JIT হয়ে পরে আরও optimize হতে পারে
- ❌ ফাইল সাইজ বড় (IL + native দুটোই আছে)
- ❌ Runtime identifier (RID) নির্দিষ্ট করতে হয় — win-x64 এর build linux-arm64-এ চলবে না

### Native AOT

সম্পূর্ণ native executable — **কোনো JIT নেই, runtime embedded**।

```xml
<PropertyGroup>
  <PublishAot>true</PublishAot>
  <InvariantGlobalization>true</InvariantGlobalization>
</PropertyGroup>
```

| দিক | ফল |
|---|---|
| Startup | মিলিসেকেন্ডে (JIT-এর ১০–২০ গুণ দ্রুত) |
| Memory | অর্ধেকেরও কম |
| ফাইল সাইজ | একটা self-contained exe, প্রায়ই ছোট |
| ⛔ Reflection | সীমিত — যা runtime-এ dynamically খোঁজা হয় তা trim হয়ে যেতে পারে |
| ⛔ `Assembly.Load`, dynamic code emit | কাজ করে না |
| ⛔ EF Core, MVC (Razor) | এখনো পুরোপুরি সাপোর্টেড না |

📌 **কখন Native AOT:** Minimal API microservice, CLI tool, serverless function, container-এ cold start যেখানে গুরুত্বপূর্ণ। **কখন না:** full MVC অ্যাপ, EF Core-নির্ভর অ্যাপ, reflection-ভারী framework ব্যবহার করলে।

### তিনটের তুলনা

| | JIT (default) | ReadyToRun | Native AOT |
|---|---|---|---|
| Startup | ধীর | দ্রুত | সবচেয়ে দ্রুত |
| Peak throughput | সর্বোচ্চ (PGO) | সর্বোচ্চ | একটু কম (PGO নেই) |
| Memory | বেশি | মাঝারি | সবচেয়ে কম |
| Reflection | পূর্ণ | পূর্ণ | সীমিত |
| Cross-platform binary | ✅ এক build সব OS | ❌ RID-specific | ❌ RID-specific |

---

## ১.৭ প্রজেক্ট ফাইল ও MSBuild

আধুনিক `.csproj` ছোট আর পড়ার যোগ্য (SDK-style):

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>14.0</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <InvariantGlobalization>false</InvariantGlobalization>
    <UserSecretsId>a1b2c3d4-...</UserSecretsId>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Serilog.AspNetCore" Version="9.0.0" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\Demo.Domain\Demo.Domain.csproj" />
  </ItemGroup>

</Project>
```

### গুরুত্বপূর্ণ SDK গুলো

| SDK | কীসের জন্য |
|---|---|
| `Microsoft.NET.Sdk` | ক্লাস লাইব্রেরি, কনসোল অ্যাপ |
| `Microsoft.NET.Sdk.Web` | ASP.NET Core (wwwroot, Razor, launchSettings বোঝে) |
| `Microsoft.NET.Sdk.Razor` | Razor Class Library |
| `Microsoft.NET.Sdk.Worker` | Background worker service |

### `ImplicitUsings` কী করে

`enable` করলে compiler স্বয়ংক্রিয়ভাবে এই using গুলো যোগ করে দেয়:

```csharp
// আপনাকে লিখতে হয় না:
global using System;
global using System.Collections.Generic;
global using System.Linq;
global using System.Threading.Tasks;
// Web SDK হলে আরও:
global using Microsoft.AspNetCore.Builder;
global using Microsoft.Extensions.DependencyInjection;
// ...
```

নিজের global using যোগ করতে `GlobalUsings.cs` ফাইল বানান:

```csharp
global using Demo.Domain.Entities;
global using Demo.Application.Abstractions;
```

📌 এটা দারুণ — কিন্তু ⚠️ অতিরিক্ত ব্যবহার করলে কোন type কোথা থেকে আসছে বোঝা কঠিন হয়। শুধু যেগুলো সত্যিই সব ফাইলে লাগে সেগুলোই রাখুন।

### `Directory.Build.props` — সব প্রজেক্টে এক সেটিং

Solution root-এ এই ফাইল রাখলে নিচের **সব** `.csproj` এই setting পাবে:

```xml
<Project>
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>14.0</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild
        Condition="'$(GITHUB_ACTIONS)' == 'true'">true</ContinuousIntegrationBuild>
  </PropertyGroup>
</Project>
```

📌 ১৫টা প্রজেক্টের solution-এ প্রতিটায় আলাদা করে `<Nullable>` লেখা = রক্ষণাবেক্ষণের দুঃস্বপ্ন। **সবসময় `Directory.Build.props` ব্যবহার করুন।**

### Central Package Management

`Directory.Packages.props` দিয়ে সব NuGet ভার্সন এক জায়গায়:

```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="Serilog.AspNetCore" Version="9.0.0" />
    <PackageVersion Include="FluentValidation" Version="12.0.0" />
  </ItemGroup>
</Project>
```

তখন `.csproj`-এ শুধু:

```xml
<PackageReference Include="Serilog.AspNetCore" />   <!-- Version নেই -->
```

⚠️ এটা না থাকলে বড় solution-এ একই package-এর ৩টা ভিন্ন version চলে আসে → runtime-এ `MethodNotFoundException`।

---

## ১.৮ dotnet CLI — যা রোজ লাগবে

```bash
# তৈরি
dotnet new list                       # সব template
dotnet new webapi -n Api -o src/Api
dotnet new sln -n MySolution
dotnet sln add src/Api/Api.csproj

# নির্ভরতা
dotnet add package Serilog.AspNetCore
dotnet add reference ../Domain/Domain.csproj
dotnet list package --outdated        # পুরোনো package
dotnet list package --vulnerable      # ⚠️ নিরাপত্তা — CI-তে রাখুন

# বিল্ড ও রান
dotnet restore
dotnet build -c Release
dotnet run --project src/Api
dotnet watch --project src/Api        # hot reload

# টেস্ট
dotnet test
dotnet test --collect:"XPlat Code Coverage"

# প্রকাশ
dotnet publish -c Release -o ./publish
dotnet publish -c Release -r linux-x64 --self-contained

# সরঞ্জাম
dotnet tool install -g dotnet-ef
dotnet tool install -g dotnet-counters   # live performance counter
dotnet tool install -g dotnet-dump       # memory dump analysis
dotnet tool install -g dotnet-trace      # CPU trace
```

### `build` vs `publish` — পার্থক্য

| | `dotnet build` | `dotnet publish` |
|---|---|---|
| আউটপুট | `bin/Debug/net10.0/` | `publish/` ফোল্ডার |
| উদ্দেশ্য | ডেভেলপমেন্টে চালানো | সার্ভারে দেওয়ার জন্য প্যাকেজ |
| NuGet DLL গুলো | reference-এ, সব কপি নাও হতে পারে | সব কপি হয় |
| `appsettings.json`, `wwwroot` | কপি হয় | কপি হয় + optimize |
| Runtime config | dev-oriented | deployment-ready |

⛔ **কখনো `bin/Release` ফোল্ডার সার্ভারে কপি করবেন না।** সবসময় `publish` output।

---

## ১.৯ Assembly loading — যা জানলে DLL Hell থামে

```
অ্যাপ চালু
   │
   ├─ Host (apphost.exe) → hostfxr → hostpolicy
   │     ├─ global.json দেখে SDK ঠিক করল (build-time)
   │     ├─ runtimeconfig.json দেখে runtime version ঠিক করল
   │     └─ deps.json দেখে কোন assembly কোথায় আছে জানল
   │
   ▼
Default AssemblyLoadContext তৈরি
   │
   ▼
Type লাগলে → Assembly খুঁজে load → Class Loader → JIT
```

`publish` ফোল্ডারের দুটো গুরুত্বপূর্ণ ফাইল:

**`Api.runtimeconfig.json`** — কোন runtime লাগবে:

```json
{
  "runtimeOptions": {
    "tfm": "net10.0",
    "frameworks": [
      { "name": "Microsoft.AspNetCore.App", "version": "10.0.0" }
    ],
    "configProperties": {
      "System.GC.Server": true,
      "System.Globalization.Invariant": false
    }
  }
}
```

**`Api.deps.json`** — সব dependency-র গাছ ও তাদের ফাইল পথ।

⚠️ এই দুটো ফাইলের একটাও মুছে ফেললে অ্যাপ চালু হবে না। "Assembly not found" error-এ প্রথমেই `deps.json` দেখুন।

📌 **Roll-forward:** অ্যাপ `10.0.0` চায়, সার্ভারে `10.0.5` আছে — চলবে (patch roll-forward ডিফল্ট)। কিন্তু সার্ভারে শুধু `9.0.x` থাকলে চলবে না। এটাই সেই "server-এ চলে না" সমস্যার আসল কারণ।

---

## ১.১০ ⚠️ সাধারণ ভুল ও সমাধান

### ভুল ১: Framework আর modern .NET মেলানো

```xml
⛔ <TargetFramework>net48</TargetFramework>
   <!-- এর সাথে ASP.NET Core 10 package যোগ করতে চাওয়া -->
```
**কেন ভুল:** .NET Framework 4.8 আর .NET 10 আলাদা runtime। ASP.NET Core 10 কেবল `net10.0`-এ চলে।
**সমাধান:** `net10.0`-এ migrate করুন। পুরোনো লাইব্রেরি লাগলে `net10.0` থেকে `netstandard2.0` লাইব্রেরি reference করা যায়।

### ভুল ২: Multi-targeting না বুঝে করা

```xml
⛔ <TargetFramework>net10.0;net8.0</TargetFramework>   <!-- একবচন! -->
✅ <TargetFrameworks>net10.0;net8.0</TargetFrameworks> <!-- বহুবচন -->
```
`TargetFramework` (একবচন) একাধিক মান নেয় না — নীরবে ভুল build হবে।

### ভুল ৩: Debug build production-এ

```bash
⛔ dotnet publish
✅ dotnet publish -c Release
```
Debug build-এ optimization বন্ধ, `DEBUG` symbol চালু, JIT inline করে না। Performance ২–১০ গুণ খারাপ হতে পারে।

### ভুল ৪: `InvariantGlobalization` না বুঝে চালু করা

```xml
<InvariantGlobalization>true</InvariantGlobalization>
```
কন্টেইনার সাইজ কমে, কিন্তু ⚠️ `"বাংলা".ToUpper(new CultureInfo("bn-BD"))`, তারিখ ফরম্যাট, culture-aware sorting — সব ভেঙে যাবে। বাংলা/locale-নির্ভর অ্যাপে **কখনো না**।

### ভুল ৫: প্রথম request ধীর দেখে ভুল সিদ্ধান্ত

"অ্যাপ ধীর" বলে architecture বদলানো — যখন আসল কারণ শুধু JIT warm-up।
**সমাধান:** ReadyToRun চালু করুন, অথবা deploy-এর পর একটা warm-up request পাঠান (health check endpoint এ hit করুন)।

---

## ১.১১ 🔧 সমস্যা সমাধান টেবিল

| লক্ষণ | সম্ভাব্য কারণ | সমাধান |
|---|---|---|
| `The framework 'Microsoft.AspNetCore.App', version '10.0.0' was not found` | সার্ভারে ASP.NET Core runtime নেই বা পুরোনো | Hosting Bundle install, বা `--self-contained` publish |
| `dotnet build` ভুল SDK ব্যবহার করছে | `global.json` নেই বা ভুল | root-এ `global.json` যোগ করুন |
| একই package-এর দুই version conflict | Central Package Management নেই | `Directory.Packages.props` যোগ করুন |
| Publish output-এ DLL missing | `build` output কপি করেছেন | `dotnet publish` ব্যবহার করুন |
| প্রথম request ৩–৫ সেকেন্ড | JIT warm-up | `PublishReadyToRun`, warm-up ping |
| Native AOT-এ runtime crash: type not found | Reflection trim হয়ে গেছে | `[DynamicDependency]`, `ILLink` descriptor, বা AOT বাদ |
| Container image বিশাল | FDD নয়, self-contained + সব culture | multi-stage build, `chiseled` base image |
| CI-তে build হয়, local-এ না | SDK version ভিন্ন | `global.json` + CI-তে `actions/setup-dotnet` pin |
| `MethodNotFoundException` runtime-এ | Compile-time আর runtime-এ ভিন্ন assembly version | `dotnet list package --include-transitive` দিয়ে binding check |
| `dotnet run` কাজ করে, `dotnet publish` output না | Content file (`appsettings`, view) publish-এ যায়নি | `.csproj`-এ `<Content Include=... CopyToPublishDirectory="Always">` |

---

## ১.১২ 📌 প্রশ্নোত্তর — সহজ থেকে কঠিন

### 🟢 L1 — Junior

**প্র ১: .NET আর C#-এর পার্থক্য কী?**
C# একটা প্রোগ্রামিং ভাষা। .NET হলো সেই platform যেখানে C# (এবং F#, VB.NET) চলে — runtime + library + tooling মিলিয়ে।

**প্র ২: CLR কী করে?**
কোড execute করে। এর দায়িত্ব: IL→native compile (JIT), memory ব্যবস্থাপনা (GC), type safety যাচাই, exception handling, thread ব্যবস্থাপনা, native code-এর সাথে interop।

**প্র ৩: IL কী?**
Intermediate Language — CPU-নিরপেক্ষ একটা stack-based instruction set। C# compiler এতে রূপান্তর করে; runtime এটাকে native code-এ পরিণত করে। এজন্যই একই DLL Windows আর Linux দুই জায়গায় চলে।

**প্র ৪: Managed code মানে কী?**
যে কোড CLR-এর তত্ত্বাবধানে চলে — memory CLR-এর GC সামলায়, type safety CLR যাচাই করে। এর বিপরীতে unmanaged code (C/C++) সরাসরি OS-এ চলে, memory নিজে সামলাতে হয়।

**প্র ৫: SDK আর Runtime-এর পার্থক্য?**
SDK = compiler + CLI + build tool + Runtime (ডেভেলপ করার জন্য)। Runtime = শুধু চালানোর জন্য যা লাগে। Production server-এ শুধু Runtime যথেষ্ট।

**প্র ৬: LTS মানে কী, কেন গুরুত্বপূর্ণ?**
Long Term Support — ৩ বছর security patch পাবেন। Production অ্যাপে LTS নিলে বছরে বছরে upgrade-এর চাপ থাকে না।

**প্র ৭: `dotnet run` আর `dotnet build`-এর পার্থক্য?**
`build` শুধু compile করে। `run` compile করে + অ্যাপ চালু করে (দরকারে আগে restore ও build করে নেয়)।

### 🟡 L2 — Mid-level

**প্র ৮: Assembly-তে কী কী থাকে?**
IL code, metadata (সব type/method-এর বর্ণনা), manifest (নাম, version, dependency তালিকা), এবং embedded resource। Metadata থাকার কারণেই reflection সম্ভব।

**প্র ৯: JIT কীভাবে কাজ করে? কেন প্রথম কল ধীর?**
Method প্রথমবার কল হলে JIT ওই method-এর IL পড়ে native code বানায়, তারপর চালায়। এই compile-এর সময়টাই প্রথম কলের বাড়তি খরচ। পরের কলে cache করা native code সরাসরি চলে।

**প্র ১০: Tiered compilation কী?**
JIT প্রথমে দ্রুত কিন্তু কম-optimized কোড (Tier 0) বানায় যাতে startup দ্রুত হয়। যে method বারবার কল হয়, সেটাকে পরে ভালোভাবে optimize করে (Tier 1) recompile করে।

**প্র ১১: Dynamic PGO কী লাভ দেয়?**
Tier 0-তে runtime বাস্তব ব্যবহারের তথ্য সংগ্রহ করে (কোন branch বেশি চলে, interface-এর পেছনে আসলে কোন type)। Tier 1-এ সেই তথ্য দিয়ে devirtualization ও inlining করে — বাস্তবে ১০–৩০% throughput বাড়ে। .NET 8 থেকে ডিফল্ট।

**প্র ১২: .NET Standard এখনো কি দরকার?**
নতুন কোডে প্রায় না। শুধু যদি একই লাইব্রেরি পুরোনো .NET Framework 4.6.1+ আর modern .NET দুই জায়গায় চালাতে হয়, তখন `netstandard2.0` টার্গেট করবেন।

**প্র ১৩: Framework-dependent আর self-contained deployment-এর পার্থক্য?**
FDD — সার্ভারে .NET runtime install থাকতে হবে, output ছোট (কয়েক MB)। Self-contained — runtime সহ প্যাকেজ হয়, output বড় (৬০MB+), কিন্তু সার্ভারে কিছু install লাগে না এবং version conflict-এর ভয় নেই।

**প্র ১৪: `Directory.Build.props` কেন দরকার?**
Solution-এর সব প্রজেক্টে অভিন্ন setting (TargetFramework, Nullable, analyzer rule) এক জায়গা থেকে দেওয়ার জন্য। প্রতিটা `.csproj` আলাদা করে maintain করা বন্ধ হয়।

**প্র ১৫: `deps.json` কী কাজে লাগে?**
Runtime-কে বলে কোন কোন assembly লাগবে এবং কোথায় পাওয়া যাবে। এটা ছাড়া host নির্ভরতা resolve করতে পারে না।

### 🟠 L3 — Senior

**প্র ১৬: OSR (On-Stack Replacement) কী সমস্যার সমাধান?**
Tiered compilation-এর একটা ফাঁক: একটা method যদি একবারই কল হয় কিন্তু ভেতরে ১০ কোটি বারের loop থাকে, তাহলে সেটা কখনোই Tier 1-এ যেত না — পুরোটা ধীর Tier 0 কোডে চলত। OSR loop চলাকালীনই stack frame-টা optimized version-এ প্রতিস্থাপন করে।

**প্র ১৭: Native AOT-এ reflection ভাঙে কেন? কীভাবে সামলাবেন?**
AOT-এ trimmer static analysis করে অব্যবহৃত কোড ফেলে দেয়। `Type.GetType("Foo.Bar")` — এই string runtime-এ তৈরি হলে trimmer বুঝতে পারে না `Bar` লাগবে, তাই ফেলে দেয়। সমাধান: `[DynamicallyAccessedMembers]`, `[DynamicDependency]` attribute, source generator ব্যবহার (যেমন `System.Text.Json` source-gen), বা reflection-নির্ভর ডিজাইন বাদ দেওয়া।

**প্র ১৮: Server GC আর Workstation GC-এর পার্থক্য কখন গুরুত্বপূর্ণ?**
Workstation GC — এক heap, কম latency, ডেস্কটপ অ্যাপের জন্য। Server GC — প্রতি CPU core-এ আলাদা heap + আলাদা GC thread, throughput বেশি কিন্তু memory বেশি খায়। ASP.NET Core-এ ডিফল্ট Server GC। ⚠️ কন্টেইনারে memory limit কম (< 512MB) হলে Server GC উল্টো ক্ষতি করতে পারে — তখন `<ServerGarbageCollection>false</ServerGarbageCollection>` বিবেচনা করুন। বিস্তারিত অধ্যায় ৮।

**প্র ১৯: `AssemblyLoadContext` কী কাজে লাগে?**
Plugin architecture-এ। প্রতিটা plugin আলাদা `AssemblyLoadContext`-এ load করলে তারা একই লাইব্রেরির ভিন্ন version ব্যবহার করতে পারে, এবং context unload করে plugin আনলোডও করা যায় — অ্যাপ restart ছাড়াই।

**প্র ২০: Deterministic build কী, কেন দরকার?**
একই source থেকে বারবার build করলে byte-for-byte একই binary পাওয়া। `<Deterministic>true</Deterministic>` (ডিফল্টে চালু) + `ContinuousIntegrationBuild`। দরকার: supply-chain security (binary verify করা যায়), build cache কাজ করে, এবং reproducible artifact।

**প্র ২১: ReadyToRun থাকা সত্ত্বেও runtime কেন আবার JIT করে?**
R2R কোড conservative — publish-এর সময় runtime-এর বাস্তব আচরণ জানা ছিল না। Method বেশি কল হলে runtime Tier 1-এ re-JIT করে Dynamic PGO-র সুবিধা নেয়। অর্থাৎ R2R = দ্রুত startup, JIT = সর্বোচ্চ peak performance — দুটোই পাওয়া যায়।

**প্র ২২: Trimming (`PublishTrimmed`) নিরাপদ কীভাবে করবেন?**
`<PublishTrimmed>true</PublishTrimmed>` + `<TrimmerSingleWarn>false</TrimmerSingleWarn>` দিয়ে সব warning দেখুন। `IL2026`/`IL2075` warning গুলো ignore করবেন না। লাইব্রেরিতে `<IsTrimmable>true</IsTrimmable>` দিয়ে trim-compatible ঘোষণা করুন। এবং trimmed build-এর উপর অবশ্যই integration test চালান — trimming-এর bug কেবল runtime-এ ধরা পড়ে।

### 🔴 L4 — Architect

**প্র ২৩: ৫০টা microservice-এর একটা platform-এ .NET version strategy কী হবে?**
- সব service একই LTS-এ pin (`global.json` + shared `Directory.Build.props` একটা NuGet package হিসেবে distribute)।
- Upgrade একটা "platform release" হিসেবে treat করুন, প্রতি টিমের ইচ্ছেমতো না।
- STS ব্যবহার শুধু নতুন feature evaluate করার জন্য একটা sandbox service-এ।
- Base container image centrally maintain করুন; service গুলো শুধু `FROM platform-base:10.0` লিখবে।
- Security patch-এর জন্য automated dependency bot + `dotnet list package --vulnerable` CI gate।

**প্র ২৪: কখন Native AOT বেছে নেবেন, কখন না — সিদ্ধান্তের কাঠামো?**

| প্রশ্ন | হ্যাঁ হলে AOT-এর দিকে | না হলে JIT-এর দিকে |
|---|---|---|
| Cold start কি SLA-তে আছে? (serverless, scale-to-zero) | ✅ | |
| Reflection-ভারী framework (EF Core, MVC, AutoMapper) লাগে? | | ✅ |
| Instance অনেকক্ষণ চলে (long-lived pod)? | | ✅ peak throughput বেশি দরকার |
| Memory-constrained (edge, IoT, ছোট container)? | ✅ | |
| Plugin/dynamic loading লাগে? | | ✅ |

**প্র ২৫: `net10.0` টার্গেট করা একটা লাইব্রেরি পুরোনো `net8.0` অ্যাপ কি ব্যবহার করতে পারবে?**
না। নিচের দিকে compatible, উপরের দিকে না — `net10.0` লাইব্রেরি `net10.0`+ অ্যাপেই চলে। লাইব্রেরি লেখক হিসেবে বহু-ভোক্তা সাপোর্ট করতে multi-target করুন:
```xml
<TargetFrameworks>net10.0;net8.0;netstandard2.0</TargetFrameworks>
```
এবং conditional compile:
```csharp
#if NET10_0_OR_GREATER
    // নতুন API ব্যবহার
#else
    // পুরোনো fallback
#endif
```

**প্র ২৬: একটা .NET অ্যাপের startup ৮ সেকেন্ড। কীভাবে ধাপে ধাপে কমাবেন?**
1. **মাপুন আগে** — `dotnet-trace collect --providers Microsoft-DotNETCore-SampleProfiler` দিয়ে startup trace।
2. JIT নাকি I/O? `dotnet-counters monitor` দিয়ে `il-bytes-jitted` দেখুন।
3. JIT-ভারী হলে → `PublishReadyToRun`।
4. Startup-এ synchronous DB call / config fetch আছে কি? → lazy করুন বা background-এ সরান।
5. DI container-এ eager singleton resolve হচ্ছে? → `Lazy<T>` বা factory।
6. Assembly সংখ্যা বেশি? → merge বা trim।
7. তারপরও না হলে → Native AOT বিবেচনা (যদি stack অনুমতি দেয়)।
8. অথবা মেনে নিন এবং readiness probe + pre-warm হিট দিয়ে ঢাকুন।

---

## ১.১৩ নিজে করুন

1. একটা কনসোল অ্যাপ বানান। `dotnet build` করে `bin/Debug/net10.0/` ফোল্ডারের **প্রতিটা ফাইল** কী কাজ করে লিখে ফেলুন।
2. [sharplab.io](https://sharplab.io)-তে গিয়ে `int Add(int a,int b) => a+b;` লিখে IL দেখুন। এবার `a + b + 1` করে IL-এ কী বদলাল দেখুন।
3. একই প্রজেক্টে `dotnet publish -c Release` আর `dotnet publish -c Release -r win-x64 --self-contained` চালিয়ে output ফোল্ডারের সাইজ তুলনা করুন।
4. `Directory.Build.props` বানিয়ে `TreatWarningsAsErrors` চালু করুন। কতগুলো warning ধরা পড়ল?
5. `dotnet list package --vulnerable --include-transitive` চালিয়ে দেখুন আপনার প্রজেক্টে কোনো নিরাপত্তা-ঝুঁকি আছে কিনা।
6. `global.json`-এ একটা নেই এমন SDK version দিন (`"version": "99.0.100"`)। কী error আসে পড়ুন — এই error ভবিষ্যতে চিনবেন।

---

## ১.১৪ এক নজরে

```
C# source
   │  Roslyn
   ▼
IL + Metadata  →  .dll (PE ফাইল)
   │  CoreCLR
   ▼
Tier 0 JIT (দ্রুত, instrumented)
   │  hot হলে
   ▼
Tier 1 JIT (optimized, Dynamic PGO)
   │
   ▼
Native machine code → CPU
```

| মনে রাখুন | মান |
|---|---|
| Production টার্গেট | LTS (`net10.0`) |
| Server-এ লাগে | `Microsoft.AspNetCore.App` runtime |
| Deploy করবেন | `dotnet publish -c Release` output |
| Startup দ্রুত চাই | `PublishReadyToRun` |
| Cold start critical + reflection নেই | Native AOT |
| Solution-wide setting | `Directory.Build.props` |
| Package version | `Directory.Packages.props` |
| SDK pin | `global.json` |

---

**পরবর্তী:** [অধ্যায় ০২ — C# টাইপ সিস্টেম](02-csharp-type-system.md)
