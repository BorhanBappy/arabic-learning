# HMS এ AI Integration Guide — Future-Proof Pattern (Bangla)

> "Patient history summary দাও", "Lab report ব্যাখ্যা করো", "Discharge summary বানাও" — এই ধরনের যেকোনো AI feature **কখনও** add করতে চাইলে এই guide follow করুন।
>
> মূল ধারণা: AI কে **plug-in service** হিসেবে design করুন। Today OpenAI, কাল Claude, পরশু local Llama — code change minimal।

---

## কেন এই guide

প্রতিবার AI feature যোগ করতে গেলে যদি new HttpClient লিখতে হয়, prompt scattered থাকে, key controller এ hardcoded — তাহলে:
- Provider switch করা যাবে না (vendor lock-in)
- Prompt change করতে কোড recompile
- API key leak risk
- Token cost track করা যাবে না
- Test করা impossible

এই guide এ একবার foundation বানান, তারপর প্রতিটা new AI feature **3 file** এ শেষ: prompt + service method + controller action।

---

## Architecture Overview

```
Controller (Areas/<MOD>/)
    ↓ inject
Feature Service (HMS.Services/<MOD>/, e.g. PatientSummaryService)
    ↓ uses
IAiClient (HMS.Services/Ai/) — provider-agnostic interface
    ↓ implementation
OpenAiClient / ClaudeClient / LocalLlmClient
    ↓ HTTP via
IHttpClientFactory + Polly retry
    ↓
AI Provider (api.openai.com, api.anthropic.com, ...)
```

**Key separation:**
- **`IAiClient`** — শুধু "prompt পাঠাও, response নাও"। Provider জানে না।
- **Feature service** — domain logic। DB থেকে data নেয়, prompt build করে, AI call করে, save করে।
- **Controller** — পাতলা। শুধু request → service → view।

---

## Step 1: Foundation — একবার setup (project এ এখনো না থাকলে)

### 1.1 Folder structure

```
HMS.Services/
  Ai/
    IAiClient.cs              ← interface
    AiRequest.cs              ← prompt + options DTO
    AiResponse.cs             ← text + token usage DTO
    AiProvider.cs             ← enum: OpenAI, Claude, Local
    OpenAiClient.cs           ← implementation
    ClaudeClient.cs           ← implementation
    AiOptions.cs              ← config binding
    PromptTemplates/          ← .txt or .md prompt files
      patient-summary.md
      lab-interpretation.md
      discharge-summary.md
    AiAuditLog.cs             ← entity to track every call
```

### 1.2 The interface (provider-agnostic)

```csharp
// HMS.Services/Ai/IAiClient.cs
public interface IAiClient
{
    Task<AiResponse> CompleteAsync(AiRequest request, CancellationToken ct = default);
}

public class AiRequest
{
    public string SystemPrompt { get; set; } = "";
    public string UserPrompt { get; set; } = "";
    public double Temperature { get; set; } = 0.2;   // medical = low
    public int MaxTokens { get; set; } = 1500;
    public string? Model { get; set; }                // null = default from config
    public string Purpose { get; set; } = "";         // audit log এর জন্য, e.g. "patient-summary"
    public Guid? PatientId { get; set; }              // audit
    public string? UserId { get; set; }               // who triggered
}

public class AiResponse
{
    public string Text { get; set; } = "";
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
    public string Model { get; set; } = "";
    public TimeSpan Latency { get; set; }
}
```

### 1.3 Config (appsettings.json)

```json
"Ai": {
  "Provider": "Claude",
  "OpenAI": {
    "ApiKey": "",
    "Model": "gpt-4o-mini",
    "BaseUrl": "https://api.openai.com/v1"
  },
  "Claude": {
    "ApiKey": "",
    "Model": "claude-haiku-4-5-20251001",
    "BaseUrl": "https://api.anthropic.com/v1"
  },
  "MaxTokensDefault": 1500,
  "TimeoutSeconds": 60
}
```

**API key** কখনো commit করবেন না — `dotnet user-secrets` (dev) বা environment variable (prod):

```bash
dotnet user-secrets set "Ai:Claude:ApiKey" "sk-ant-..." --project HMS.Web
```

### 1.4 Options class

```csharp
// HMS.Services/Ai/AiOptions.cs
public class AiOptions
{
    public string Provider { get; set; } = "Claude";
    public ProviderConfig OpenAI { get; set; } = new();
    public ProviderConfig Claude { get; set; } = new();
    public int MaxTokensDefault { get; set; } = 1500;
    public int TimeoutSeconds { get; set; } = 60;
}
public class ProviderConfig
{
    public string ApiKey { get; set; } = "";
    public string Model { get; set; } = "";
    public string BaseUrl { get; set; } = "";
}
```

### 1.5 Provider implementation (Claude example)

```csharp
// HMS.Services/Ai/ClaudeClient.cs
public class ClaudeClient : IAiClient
{
    private readonly HttpClient _http;
    private readonly AiOptions _opt;
    private readonly IAiAuditLogger _audit;
    private readonly ILogger<ClaudeClient> _log;

    public ClaudeClient(IHttpClientFactory factory, IOptions<AiOptions> opt,
                        IAiAuditLogger audit, ILogger<ClaudeClient> log)
    {
        _opt = opt.Value;
        _http = factory.CreateClient("ai");
        _http.BaseAddress = new Uri(_opt.Claude.BaseUrl);
        _http.Timeout = TimeSpan.FromSeconds(_opt.TimeoutSeconds);
        _http.DefaultRequestHeaders.Add("x-api-key", _opt.Claude.ApiKey);
        _http.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");
        _audit = audit;
        _log = log;
    }

    public async Task<AiResponse> CompleteAsync(AiRequest req, CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        var body = new {
            model = req.Model ?? _opt.Claude.Model,
            max_tokens = req.MaxTokens,
            temperature = req.Temperature,
            system = req.SystemPrompt,
            messages = new[] { new { role = "user", content = req.UserPrompt } }
        };

        var resp = await _http.PostAsJsonAsync("messages", body, ct);
        resp.EnsureSuccessStatusCode();
        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(cancellationToken: ct);

        var result = new AiResponse {
            Text = json.GetProperty("content")[0].GetProperty("text").GetString() ?? "",
            InputTokens = json.GetProperty("usage").GetProperty("input_tokens").GetInt32(),
            OutputTokens = json.GetProperty("usage").GetProperty("output_tokens").GetInt32(),
            Model = body.model,
            Latency = sw.Elapsed
        };

        await _audit.LogAsync(req, result, ct);
        return result;
    }
}
```

### 1.6 DI registration (`HMS.Web/Startup.cs`)

```csharp
services.Configure<AiOptions>(Configuration.GetSection("Ai"));
services.AddHttpClient("ai")
    .AddTransientHttpErrorPolicy(p => p.WaitAndRetryAsync(
        3, attempt => TimeSpan.FromSeconds(Math.Pow(2, attempt))));  // exponential backoff

// Switch provider via config — no code change
var provider = Configuration["Ai:Provider"];
if (provider == "Claude") services.AddScoped<IAiClient, ClaudeClient>();
else if (provider == "OpenAI") services.AddScoped<IAiClient, OpenAiClient>();

services.AddScoped<IAiAuditLogger, AiAuditLogger>();
```

### 1.7 Audit log entity (compliance + cost tracking)

```csharp
// HMS.Entities/Ai/AiAuditLog.cs (new table: ai_audit_log)
public class AiAuditLog : AuditableEntity
{
    public Guid Id { get; set; }
    public string Purpose { get; set; }       // "patient-summary", "lab-interpret"
    public Guid? PatientId { get; set; }
    public string Model { get; set; }
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
    public int LatencyMs { get; set; }
    public string PromptHash { get; set; }    // SHA256, না full prompt — PHI risk
    public string? Error { get; set; }
}
```

**Why hash না full prompt?** PHI (patient name, NID) prompt এ থাকে। Full save করলে DB তে আবার PHI duplicate। Hash দিয়ে "same prompt আগে ছিল কি" check করতে পারবেন caching এর জন্য।

---

## Step 2 (DEPRECATED — kept for reference): Simple 5-7 sentence summary

> ⚠️ **এই version এ structure কম — flat text summary।** Production এ নিচের **Step 2 (NEW)** use করুন যেখানে structured sections (Chief Complaint, Past History, Family, Social ইত্যাদি) আছে।
>
> এই section delete করা হয়নি — পুরোনো implementation পড়ার জন্য রাখা।

> Example: "Patient history summary" feature — simple version

### 2.1 Prompt template ফাইলে রাখুন (code এ না)

```markdown
<!-- HMS.Services/Ai/PromptTemplates/patient-summary.md -->
You are a clinical assistant helping a doctor quickly review a patient's history.

Patient demographics:
- Age: {{age}}
- Sex: {{sex}}
- Known allergies: {{allergies}}

Past admissions ({{admission_count}}):
{{admissions}}

Recent lab results (last 90 days):
{{labs}}

Current medications:
{{medications}}

TASK: Write a 5-7 sentence clinical summary covering:
1. Most relevant chronic conditions
2. Recent significant events (admissions, abnormal labs)
3. Active medications and any concerning combinations
4. Red flags the doctor should know before consultation

Style: Concise, clinical, English. Do NOT invent data not present above.
If a section is empty, say "No recorded data" — do not fabricate.
```

**কেন file এ?** Doctor/clinical lead prompt change করতে চাইলে non-developer ও edit করতে পারবেন। Code rebuild লাগবে না (file watch দিলে hot reload)।

### 2.2 Feature Service (HMS.Services/<MOD>/)

```csharp
// HMS.Services/PAMS/IPatientAiSummaryService.cs
public interface IPatientAiSummaryService
{
    Task<PatientSummaryResult> GenerateAsync(Guid patientId, CancellationToken ct = default);
}

public class PatientSummaryResult
{
    public string Summary { get; set; }
    public DateTime GeneratedAt { get; set; }
    public int TokensUsed { get; set; }
}
```

```csharp
// HMS.Services/PAMS/PatientAiSummaryService.cs
public class PatientAiSummaryService : IPatientAiSummaryService
{
    private readonly ApplicationDbContext _db;
    private readonly IAiClient _ai;
    private readonly IPromptTemplateLoader _prompts;

    public PatientAiSummaryService(ApplicationDbContext db, IAiClient ai,
                                    IPromptTemplateLoader prompts)
    { _db = db; _ai = ai; _prompts = prompts; }

    public async Task<PatientSummaryResult> GenerateAsync(Guid patientId, CancellationToken ct)
    {
        // 1. Collect data (NoTracking — read only)
        var patient = await _db.Patients.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == patientId, ct)
            ?? throw new KeyNotFoundException("Patient not found");

        var admissions = await _db.PatientAdmissions.AsNoTracking()
            .Where(a => a.PatientId == patientId)
            .OrderByDescending(a => a.AdmissionDate)
            .Take(10)
            .Select(a => new { a.AdmissionDate, a.DischargeDate, a.AdmissionType, a.PrimaryDiagnosis })
            .ToListAsync(ct);

        var labs = await _db.LabResults.AsNoTracking()
            .Where(l => l.PatientId == patientId && l.ResultDate >= DateTime.UtcNow.AddDays(-90))
            .Select(l => new { l.TestName, l.Value, l.Unit, l.ReferenceRange, l.ResultDate, l.IsAbnormal })
            .Take(50)
            .ToListAsync(ct);

        var meds = await _db.Prescriptions.AsNoTracking()
            .Where(m => m.PatientId == patientId && m.IsActive)
            .Select(m => new { m.DrugName, m.Dose, m.Frequency })
            .ToListAsync(ct);

        // 2. Build prompt from template
        var template = await _prompts.LoadAsync("patient-summary", ct);
        var userPrompt = template
            .Replace("{{age}}", CalculateAge(patient.DateOfBirth).ToString())
            .Replace("{{sex}}", patient.Sex)
            .Replace("{{allergies}}", patient.Allergies ?? "None recorded")
            .Replace("{{admission_count}}", admissions.Count.ToString())
            .Replace("{{admissions}}", FormatAdmissions(admissions))
            .Replace("{{labs}}", FormatLabs(labs))
            .Replace("{{medications}}", FormatMeds(meds));

        // 3. Call AI
        var response = await _ai.CompleteAsync(new AiRequest {
            SystemPrompt = "You are a clinical summary assistant for a hospital EMR.",
            UserPrompt = userPrompt,
            Temperature = 0.2,
            MaxTokens = 800,
            Purpose = "patient-summary",
            PatientId = patientId
        }, ct);

        return new PatientSummaryResult {
            Summary = response.Text,
            GeneratedAt = DateTime.UtcNow,
            TokensUsed = response.InputTokens + response.OutputTokens
        };
    }

    private static string FormatAdmissions(IEnumerable<dynamic> a) =>
        string.Join("\n", a.Select(x => $"- {x.AdmissionDate:yyyy-MM-dd}: {x.PrimaryDiagnosis} ({x.AdmissionType})"));
    // ... FormatLabs, FormatMeds, CalculateAge similar
}
```

### 2.3 Controller (thin)

```csharp
// HMS.Web/Areas/PAMS/Controllers/PatientSummaryController.cs
[Area("PAMS")]
[Authorize(Roles = "Doctor,Consultant")]
public class PatientSummaryController : Controller
{
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Generate(Guid patientId, CancellationToken ct)
    {
        // Ownership check (IDOR প্রতিরোধ)
        if (!await CanAccessPatient(patientId)) return Forbid();

        var model = new PatientSummaryModel();   // resolves IPatientAiSummaryService via Autofac
        var result = await model.GenerateAsync(patientId, ct);
        return Json(new { ok = true, summary = result.Summary, tokens = result.TokensUsed });
    }
}
```

> **HMS convention reminder:** Controller এ service inject করবেন না (memory: `feedback_no_service_in_controller`)। `new XxxModel()` করুন; model Autofac থেকে service resolve করবে।

### 2.4 View — show + regenerate button

```cshtml
<!-- Areas/PAMS/Views/ActiveAdmission/_AiSummary.cshtml -->
<div class="card">
    <div class="card-header d-flex justify-content-between">
        <span>AI Patient Summary</span>
        <button id="regen-summary" class="btn btn-sm btn-primary">Generate</button>
    </div>
    <div class="card-body">
        <pre id="summary-text" style="white-space:pre-wrap"></pre>
        <small class="text-muted" id="summary-meta"></small>
    </div>
</div>

<script>
document.getElementById('regen-summary').onclick = async function() {
    this.disabled = true; this.innerText = 'Generating...';
    const fd = new FormData(); fd.append('patientId', '@Model.PatientId');
    fd.append('__RequestVerificationToken', document.querySelector('[name=__RequestVerificationToken]').value);
    const r = await fetch('/PAMS/PatientSummary/Generate', { method:'POST', body: fd });
    const data = await r.json();
    document.getElementById('summary-text').innerText = data.summary;
    this.disabled = false; this.innerText = 'Regenerate';
};
</script>
```

**That's it.** Foundation ready থাকলে নতুন feature = 1 prompt file + 1 service + 1 controller action।

---

---

## Step 2 (NEW): Detailed Structured Patient History Summary

> **এটাই recommended।** Doctor consultation এর আগে patient এর পুরো clinical picture structured sections এ — flat paragraph না। JSON output → UI তে collapsible sections, search, copy-to-discharge-summary সবই possible।

### 2.1 (NEW) Prompt template — structured JSON output

```markdown
<!-- HMS.Services/Ai/PromptTemplates/patient-history-detailed.md -->
You are a senior clinical documentation specialist preparing a comprehensive
patient history brief for a doctor before consultation.

=== PATIENT DEMOGRAPHICS ===
Name: {{name}}
Age: {{age}}    Sex: {{sex}}    Blood Group: {{blood_group}}
Marital Status: {{marital}}    Occupation: {{occupation}}
Known Allergies: {{allergies}}

=== ADMISSION HISTORY (last 5 years, {{admission_count}} total) ===
{{admissions}}

=== OUTPATIENT VISITS (last 12 months) ===
{{opd_visits}}

=== CHRONIC CONDITIONS / PROBLEM LIST ===
{{problem_list}}

=== SURGICAL HISTORY ===
{{surgeries}}

=== CURRENT MEDICATIONS ===
{{medications}}

=== RECENT LAB RESULTS (last 90 days, abnormal flagged) ===
{{labs}}

=== RECENT IMAGING / RADIOLOGY ===
{{imaging}}

=== VITAL SIGNS TREND (last 30 days) ===
{{vitals}}

=== FAMILY HISTORY ===
{{family_history}}

=== SOCIAL HISTORY ===
Smoking: {{smoking}}    Alcohol: {{alcohol}}    Other: {{social_other}}

=== IMMUNIZATIONS ===
{{immunizations}}

============================================================================
TASK: Output ONLY valid JSON matching this exact schema. No prose, no markdown.

{
  "chief_concern": "1-2 sentence summary of the most pressing current issue",
  "past_medical_history": {
    "chronic_conditions": ["..."],
    "significant_past_illnesses": ["..."],
    "summary": "2-3 sentences"
  },
  "surgical_history": {
    "procedures": [{"name": "...", "year": "YYYY", "outcome": "..."}],
    "summary": "1-2 sentences or 'None'"
  },
  "medications": {
    "active": [{"drug": "...", "dose": "...", "indication": "..."}],
    "interactions_flagged": ["..."],
    "adherence_notes": "..."
  },
  "recent_events": {
    "admissions_last_year": 0,
    "abnormal_labs": [{"test": "...", "value": "...", "concern": "..."}],
    "imaging_findings": ["..."]
  },
  "family_history_relevant": ["..."],
  "social_factors": {
    "smoking": "...", "alcohol": "...", "occupation_risk": "..."
  },
  "red_flags": ["max 5 things doctor MUST know before seeing patient"],
  "suggested_focus_areas": ["clinical questions to ask / exams to prioritize"],
  "data_gaps": ["fields where data is missing or stale"]
}

RULES:
- Do NOT invent data. If a section has no input, set the field to [] or "Not recorded".
- "red_flags" only for genuinely concerning items (drug allergy + similar drug active,
  abnormal cardiac labs, missed follow-ups for chronic disease, etc.)
- Keep each string under 200 chars.
- "data_gaps" helps the doctor know what to ask the patient directly.
```

### 2.2 (NEW) DTO matching the JSON schema

```csharp
// HMS.Services/PAMS/PatientHistoryBriefDto.cs
public class PatientHistoryBriefDto
{
    public string ChiefConcern { get; set; } = "";
    public PastMedicalHistory PastMedicalHistory { get; set; } = new();
    public SurgicalHistory SurgicalHistory { get; set; } = new();
    public MedicationSection Medications { get; set; } = new();
    public RecentEvents RecentEvents { get; set; } = new();
    public List<string> FamilyHistoryRelevant { get; set; } = new();
    public SocialFactors SocialFactors { get; set; } = new();
    public List<string> RedFlags { get; set; } = new();
    public List<string> SuggestedFocusAreas { get; set; } = new();
    public List<string> DataGaps { get; set; } = new();
}

public class PastMedicalHistory
{
    public List<string> ChronicConditions { get; set; } = new();
    public List<string> SignificantPastIllnesses { get; set; } = new();
    public string Summary { get; set; } = "";
}

public class SurgicalHistory
{
    public List<SurgicalProcedure> Procedures { get; set; } = new();
    public string Summary { get; set; } = "";
}
public class SurgicalProcedure { public string Name; public string Year; public string Outcome; }

public class MedicationSection
{
    public List<ActiveMedication> Active { get; set; } = new();
    public List<string> InteractionsFlagged { get; set; } = new();
    public string AdherenceNotes { get; set; } = "";
}
public class ActiveMedication { public string Drug; public string Dose; public string Indication; }

public class RecentEvents
{
    public int AdmissionsLastYear { get; set; }
    public List<AbnormalLab> AbnormalLabs { get; set; } = new();
    public List<string> ImagingFindings { get; set; } = new();
}
public class AbnormalLab { public string Test; public string Value; public string Concern; }

public class SocialFactors { public string Smoking; public string Alcohol; public string OccupationRisk; }
```

### 2.3 (NEW) Service — collect rich data + parse JSON

```csharp
// HMS.Services/PAMS/IPatientHistoryBriefService.cs
public interface IPatientHistoryBriefService
{
    Task<PatientHistoryBriefResult> GenerateAsync(Guid patientId, CancellationToken ct = default);
}

public class PatientHistoryBriefResult
{
    public PatientHistoryBriefDto Brief { get; set; }
    public DateTime GeneratedAt { get; set; }
    public int TokensUsed { get; set; }
    public string RawJson { get; set; }   // audit/debug
}

public class PatientHistoryBriefService : IPatientHistoryBriefService
{
    private readonly ApplicationDbContext _db;
    private readonly IAiClient _ai;
    private readonly IPromptTemplateLoader _prompts;
    private readonly ILogger<PatientHistoryBriefService> _log;

    public PatientHistoryBriefService(ApplicationDbContext db, IAiClient ai,
        IPromptTemplateLoader prompts, ILogger<PatientHistoryBriefService> log)
    { _db = db; _ai = ai; _prompts = prompts; _log = log; }

    public async Task<PatientHistoryBriefResult> GenerateAsync(Guid patientId, CancellationToken ct)
    {
        // ====== 1. Collect ALL relevant clinical data (NoTracking + projection) ======
        var patient = await _db.Patients.AsNoTracking()
            .Where(p => p.Id == patientId)
            .Select(p => new {
                p.Name, p.DateOfBirth, p.Sex, p.BloodGroup,
                p.MaritalStatus, p.Occupation, p.Allergies
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new KeyNotFoundException("Patient not found");

        var fiveYrAgo = DateTime.UtcNow.AddYears(-5);

        var admissions = await _db.PatientAdmissions.AsNoTracking()
            .Where(a => a.PatientId == patientId && a.AdmissionDate >= fiveYrAgo)
            .OrderByDescending(a => a.AdmissionDate)
            .Select(a => new {
                a.AdmissionDate, a.DischargeDate, a.AdmissionType,
                a.PrimaryDiagnosis, a.SecondaryDiagnosis, a.DischargeSummary
            })
            .ToListAsync(ct);

        var opdVisits = await _db.Consultations.AsNoTracking()
            .Where(c => c.PatientId == patientId && c.VisitDate >= DateTime.UtcNow.AddMonths(-12))
            .OrderByDescending(c => c.VisitDate)
            .Take(20)
            .Select(c => new { c.VisitDate, c.ChiefComplaint, c.Assessment, c.DoctorName })
            .ToListAsync(ct);

        var problems = await _db.PatientProblems.AsNoTracking()
            .Where(p => p.PatientId == patientId && p.IsActive)
            .Select(p => new { p.Condition, p.OnsetDate, p.Severity })
            .ToListAsync(ct);

        var surgeries = await _db.PatientSurgeries.AsNoTracking()
            .Where(s => s.PatientId == patientId)
            .OrderByDescending(s => s.SurgeryDate)
            .Select(s => new { s.ProcedureName, s.SurgeryDate, s.Outcome, s.Surgeon })
            .ToListAsync(ct);

        var meds = await _db.Prescriptions.AsNoTracking()
            .Where(m => m.PatientId == patientId && m.IsActive)
            .Select(m => new { m.DrugName, m.Dose, m.Frequency, m.Indication, m.StartDate })
            .ToListAsync(ct);

        var labs = await _db.LabResults.AsNoTracking()
            .Where(l => l.PatientId == patientId && l.ResultDate >= DateTime.UtcNow.AddDays(-90))
            .OrderByDescending(l => l.ResultDate)
            .Take(80)
            .Select(l => new { l.TestName, l.Value, l.Unit, l.ReferenceRange, l.ResultDate, l.IsAbnormal })
            .ToListAsync(ct);

        var imaging = await _db.RadiologyReports.AsNoTracking()
            .Where(r => r.PatientId == patientId && r.ReportDate >= DateTime.UtcNow.AddMonths(-12))
            .OrderByDescending(r => r.ReportDate)
            .Take(10)
            .Select(r => new { r.Modality, r.BodyPart, r.Impression, r.ReportDate })
            .ToListAsync(ct);

        var vitals = await _db.PatientVitals.AsNoTracking()
            .Where(v => v.PatientId == patientId && v.RecordedAt >= DateTime.UtcNow.AddDays(-30))
            .OrderByDescending(v => v.RecordedAt)
            .Take(20)
            .Select(v => new { v.RecordedAt, v.BpSystolic, v.BpDiastolic, v.PulseRate,
                               v.Temperature, v.SpO2, v.RespiratoryRate })
            .ToListAsync(ct);

        var family = await _db.PatientFamilyHistory.AsNoTracking()
            .Where(f => f.PatientId == patientId)
            .Select(f => new { f.Relation, f.Condition, f.AgeOfOnset })
            .ToListAsync(ct);

        var social = await _db.PatientSocialHistory.AsNoTracking()
            .Where(s => s.PatientId == patientId)
            .Select(s => new { s.Smoking, s.Alcohol, s.OtherNotes })
            .FirstOrDefaultAsync(ct);

        var immunizations = await _db.PatientImmunizations.AsNoTracking()
            .Where(i => i.PatientId == patientId)
            .OrderByDescending(i => i.GivenDate)
            .Select(i => new { i.VaccineName, i.GivenDate })
            .ToListAsync(ct);

        // ====== 2. Build prompt from template ======
        var template = await _prompts.LoadAsync("patient-history-detailed", ct);
        var userPrompt = template
            .Replace("{{name}}", Mask(patient.Name))           // PHI-safe display
            .Replace("{{age}}", CalculateAge(patient.DateOfBirth).ToString())
            .Replace("{{sex}}", patient.Sex)
            .Replace("{{blood_group}}", patient.BloodGroup ?? "Unknown")
            .Replace("{{marital}}", patient.MaritalStatus ?? "Not recorded")
            .Replace("{{occupation}}", patient.Occupation ?? "Not recorded")
            .Replace("{{allergies}}", patient.Allergies ?? "None recorded")
            .Replace("{{admission_count}}", admissions.Count.ToString())
            .Replace("{{admissions}}", FormatAdmissions(admissions))
            .Replace("{{opd_visits}}", FormatOpd(opdVisits))
            .Replace("{{problem_list}}", FormatProblems(problems))
            .Replace("{{surgeries}}", FormatSurgeries(surgeries))
            .Replace("{{medications}}", FormatMeds(meds))
            .Replace("{{labs}}", FormatLabs(labs))
            .Replace("{{imaging}}", FormatImaging(imaging))
            .Replace("{{vitals}}", FormatVitals(vitals))
            .Replace("{{family_history}}", FormatFamily(family))
            .Replace("{{smoking}}", social?.Smoking ?? "Not recorded")
            .Replace("{{alcohol}}", social?.Alcohol ?? "Not recorded")
            .Replace("{{social_other}}", social?.OtherNotes ?? "")
            .Replace("{{immunizations}}", FormatImmunizations(immunizations));

        // ====== 3. Call AI with deterministic settings (extraction = low temp) ======
        var response = await _ai.CompleteAsync(new AiRequest {
            SystemPrompt = "You are a clinical documentation assistant. Output strict JSON only — no prose, no markdown fences.",
            UserPrompt = userPrompt,
            Temperature = 0.1,           // structured extraction — near-deterministic
            MaxTokens = 3000,
            Purpose = "patient-history-detailed",
            PatientId = patientId
        }, ct);

        // ====== 4. Parse JSON safely ======
        PatientHistoryBriefDto brief;
        try
        {
            var clean = StripJsonFences(response.Text);   // remove ```json ... ``` if model added
            brief = JsonSerializer.Deserialize<PatientHistoryBriefDto>(clean, new JsonSerializerOptions {
                PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                PropertyNameCaseInsensitive = true
            }) ?? throw new InvalidOperationException("Empty parse");
        }
        catch (JsonException ex)
        {
            _log.LogError(ex, "AI returned invalid JSON for patient {PatientId}. Raw: {Raw}",
                          patientId, response.Text);
            throw new AiOutputException("AI returned invalid format. Try regenerate.", ex);
        }

        return new PatientHistoryBriefResult {
            Brief = brief,
            GeneratedAt = DateTime.UtcNow,
            TokensUsed = response.InputTokens + response.OutputTokens,
            RawJson = response.Text
        };
    }

    // ===== Helpers =====
    private static string FormatAdmissions(IEnumerable<dynamic> a) => a.Any()
        ? string.Join("\n", a.Select(x =>
            $"- {x.AdmissionDate:yyyy-MM-dd} → {x.DischargeDate:yyyy-MM-dd}: " +
            $"{x.PrimaryDiagnosis} | Type: {x.AdmissionType} | Secondary: {x.SecondaryDiagnosis ?? \"-\"}"))
        : "No admissions in last 5 years";

    private static string FormatLabs(IEnumerable<dynamic> labs) => labs.Any()
        ? string.Join("\n", labs.Select(l =>
            $"- {l.ResultDate:yyyy-MM-dd} {l.TestName}: {l.Value} {l.Unit} " +
            $"(ref: {l.ReferenceRange}) {(l.IsAbnormal ? \"⚠ ABNORMAL\" : \"\")}"))
        : "No recent labs";

    // ... FormatOpd, FormatProblems, FormatSurgeries, FormatMeds, FormatImaging,
    //     FormatVitals, FormatFamily, FormatImmunizations — same pattern

    private static string Mask(string name) =>
        string.IsNullOrEmpty(name) ? "" : name[..Math.Min(2, name.Length)] + "***";

    private static int CalculateAge(DateTime? dob) =>
        dob.HasValue ? (int)((DateTime.UtcNow - dob.Value).TotalDays / 365.25) : 0;

    private static string StripJsonFences(string s)
    {
        s = s.Trim();
        if (s.StartsWith("```")) s = s[(s.IndexOf('\n') + 1)..];
        if (s.EndsWith("```")) s = s[..s.LastIndexOf("```")];
        return s.Trim();
    }
}
```

### 2.4 (NEW) Controller — returns structured JSON

```csharp
// HMS.Web/Areas/PAMS/Controllers/PatientHistoryBriefController.cs
[Area("PAMS")]
[Authorize(Roles = "Doctor,Consultant,Nurse")]
public class PatientHistoryBriefController : Controller
{
    [HttpGet]
    public IActionResult Index(Guid patientId)
    {
        var model = new PatientHistoryBriefModel { PatientId = patientId };
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Generate(Guid patientId, CancellationToken ct)
    {
        var model = new PatientHistoryBriefModel();
        if (!await model.CanAccess(patientId, User)) return Forbid();

        try
        {
            var result = await model.GenerateAsync(patientId, ct);
            return Json(new { ok = true, brief = result.Brief, tokens = result.TokensUsed,
                              generatedAt = result.GeneratedAt });
        }
        catch (AiOutputException ex)
        {
            return Json(new { ok = false, error = ex.Message });
        }
    }
}
```

### 2.5 (NEW) View — collapsible structured display

```cshtml
<!-- Areas/PAMS/Views/PatientHistoryBrief/Index.cshtml -->
<div class="row">
    <div class="col-12 mb-3">
        <button id="gen-brief" class="btn btn-primary">
            <i class="fa fa-magic"></i> Generate AI Patient Brief
        </button>
        <span class="badge bg-warning ms-2">AI Generated — Doctor Review Required</span>
        <small class="text-muted ms-2" id="gen-meta"></small>
    </div>
</div>

<div id="brief-container" style="display:none">
    <!-- Chief Concern -->
    <div class="card mb-2 border-danger">
        <div class="card-header bg-danger text-white"><strong>Chief Concern</strong></div>
        <div class="card-body" id="s-chief"></div>
    </div>

    <!-- Red Flags (priority) -->
    <div class="card mb-2 border-warning" id="s-redflags-card">
        <div class="card-header bg-warning"><strong>⚠ Red Flags</strong></div>
        <ul class="list-group list-group-flush" id="s-redflags"></ul>
    </div>

    <!-- Past Medical -->
    <div class="card mb-2"><div class="card-header">Past Medical History</div>
        <div class="card-body">
            <div id="s-pmh-summary"></div>
            <strong>Chronic:</strong> <span id="s-chronic"></span><br>
            <strong>Significant past:</strong> <span id="s-past"></span>
        </div>
    </div>

    <!-- Surgical, Medications, Recent Events, Family, Social, Focus, Gaps... same pattern -->
    <div class="card mb-2"><div class="card-header">Active Medications</div>
        <table class="table table-sm mb-0" id="s-meds-table">
            <thead><tr><th>Drug</th><th>Dose</th><th>Indication</th></tr></thead>
            <tbody></tbody>
        </table>
    </div>

    <div class="card mb-2"><div class="card-header">Suggested Focus for Today</div>
        <ul id="s-focus"></ul>
    </div>

    <div class="card mb-2 border-info"><div class="card-header bg-info text-white">Data Gaps — Ask Patient</div>
        <ul id="s-gaps"></ul>
    </div>
</div>

<script>
document.getElementById('gen-brief').onclick = async function() {
    this.disabled = true; this.innerText = 'Generating... (10-20s)';
    const fd = new FormData();
    fd.append('patientId', '@Model.PatientId');
    fd.append('__RequestVerificationToken',
              document.querySelector('[name=__RequestVerificationToken]').value);

    const r = await fetch('/PAMS/PatientHistoryBrief/Generate', { method: 'POST', body: fd });
    const data = await r.json();
    this.disabled = false; this.innerText = 'Regenerate Brief';

    if (!data.ok) { alert('Error: ' + data.error); return; }

    const b = data.brief;
    document.getElementById('s-chief').innerText = b.chief_concern;
    document.getElementById('s-pmh-summary').innerText = b.past_medical_history.summary;
    document.getElementById('s-chronic').innerText = b.past_medical_history.chronic_conditions.join(', ') || '-';
    document.getElementById('s-past').innerText = b.past_medical_history.significant_past_illnesses.join(', ') || '-';

    fillList('s-redflags', b.red_flags);
    fillList('s-focus', b.suggested_focus_areas);
    fillList('s-gaps', b.data_gaps);

    const tbody = document.querySelector('#s-meds-table tbody');
    tbody.innerHTML = '';
    b.medications.active.forEach(m => {
        tbody.insertAdjacentHTML('beforeend',
            `<tr><td>${m.drug}</td><td>${m.dose}</td><td>${m.indication||'-'}</td></tr>`);
    });

    document.getElementById('gen-meta').innerText =
        `Generated ${new Date(data.generatedAt).toLocaleString()} • ${data.tokens} tokens`;
    document.getElementById('brief-container').style.display = 'block';
};

function fillList(id, items) {
    const el = document.getElementById(id);
    el.innerHTML = '';
    if (!items || items.length === 0) { el.innerHTML = '<li class="list-group-item text-muted">None</li>'; return; }
    items.forEach(t => el.insertAdjacentHTML('beforeend', `<li class="list-group-item">${t}</li>`));
}
</script>
```

### 2.6 (NEW) কেন এই version টা ভালো

| পুরোনো (Step 2 deprecated) | নতুন (Step 2 NEW) |
|---|---|
| 5-7 sentence flat text | Structured JSON, 12+ section |
| Doctor পড়ে যান, copy অসম্ভব | প্রতিটা section copy/edit/save able |
| "Red flag" alada না | আলাদা warning badge, top এ priority |
| Data gap জানা যায় না | "Ask patient about X" suggestion |
| 3 source (admission/lab/med) | 11 source (vital, family, social, surgery, imaging, immunization সহ) |
| Parsing fragile (free text) | JSON schema → safe deserialize |
| Discharge summary তে paste কঠিন | Section-by-section copy-to-discharge |
| Future feature add কঠিন | DTO field add → done |

### 2.7 (NEW) Storage option (cache the brief)

প্রতিবার regenerate করলে token খরচ। Brief table এ save করুন:

```csharp
// new entity: pams_patient_history_brief
public class PatientHistoryBrief : AuditableEntity
{
    public Guid Id { get; set; }
    public Guid PatientId { get; set; }
    public string BriefJson { get; set; }     // serialized PatientHistoryBriefDto
    public DateTime GeneratedAt { get; set; }
    public int TokensUsed { get; set; }
    public bool DoctorApproved { get; set; }
    public string? DoctorNotes { get; set; }
}
```

Logic:
- Brief 24h এর মধ্যে থাকলে cached return (banner: "Generated 6h ago — Refresh?")
- Doctor approve button → `DoctorApproved = true` → discharge summary তে use করতে পারবে
- New admission/lab add হলে invalidate

---

## Step 3: PDF / Document থেকে Data Extract (Clinical PDF)

> Example: Lab report PDF upload → structured JSON

### 3.1 Two approaches

| Approach | কখন | Tool |
|---|---|---|
| **OCR + LLM** | Scanned PDF, image | Tesseract → text → LLM extract |
| **Native PDF text + LLM** | Digital PDF | PdfPig/iTextSharp → text → LLM |
| **Vision LLM directly** | Complex layout, table | Claude/GPT-4 vision API, image upload |

### 3.2 Pattern: Vision LLM (recommended for clinical PDF)

```csharp
public interface IClinicalPdfExtractor
{
    Task<LabReportDto> ExtractLabReportAsync(Stream pdfStream, CancellationToken ct);
}

public class ClinicalPdfExtractor : IClinicalPdfExtractor
{
    private readonly IAiClient _ai;
    // ... constructor

    public async Task<LabReportDto> ExtractLabReportAsync(Stream pdf, CancellationToken ct)
    {
        // 1. PDF → images (1 per page) using PdfPig or similar
        var images = await PdfToImagesAsync(pdf);

        // 2. Send to vision-capable AI with strict JSON schema prompt
        var prompt = """
        Extract lab test results from this report. Return ONLY valid JSON matching this schema:
        {
          "patient_name": "string",
          "report_date": "YYYY-MM-DD",
          "tests": [
            { "name": "string", "value": "string", "unit": "string",
              "reference_range": "string", "is_abnormal": true|false }
          ]
        }
        If a field is unreadable, use null. Do not invent values.
        """;

        var response = await _ai.CompleteAsync(new AiRequest {
            SystemPrompt = "You are a clinical document data extractor. Output strict JSON only.",
            UserPrompt = prompt,    // + images as multimodal content (provider-specific)
            Temperature = 0.0,       // deterministic for extraction
            MaxTokens = 2000,
            Purpose = "lab-pdf-extract"
        }, ct);

        // 3. Parse + validate
        var dto = JsonSerializer.Deserialize<LabReportDto>(response.Text);
        ValidateExtracted(dto);   // throw if patient_name null, etc.
        return dto;
    }
}
```

### 3.3 Why JSON schema in prompt?

LLM "free-form" reply — তখন regex/parsing fragile। Strict JSON মানে:
- `JsonSerializer.Deserialize` direct কাজ করে
- Failure visible (parse exception → log + retry)
- Provider switch করলে format consistent

**Pro tip:** Anthropic/OpenAI দুজনেই "JSON mode" / "structured output" feature দেয় — config এ enable করলে invalid JSON impossible।

---

## Step 4: Reusable Patterns Cheat Sheet

### 4.1 Prompt template loader with caching

```csharp
public interface IPromptTemplateLoader { Task<string> LoadAsync(string name, CancellationToken ct); }

public class PromptTemplateLoader : IPromptTemplateLoader
{
    private readonly IMemoryCache _cache;
    private readonly IWebHostEnvironment _env;

    public async Task<string> LoadAsync(string name, CancellationToken ct) =>
        await _cache.GetOrCreateAsync($"prompt:{name}", async e => {
            e.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);  // hot reload friendly
            var path = Path.Combine(_env.ContentRootPath, "PromptTemplates", $"{name}.md");
            return await File.ReadAllTextAsync(path, ct);
        });
}
```

### 4.2 Token estimation (prompt cost preview)

Rough: **1 token ≈ 4 English chars ≈ 0.75 word**. Bangla bigger. `Math.Ceiling(text.Length / 3.5)` রাখুন approximate cost calc এ।

### 4.3 Caching identical prompts

```csharp
var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(prompt)));
var cached = await _cache.GetAsync($"ai:{hash}");
if (cached != null) return cached;
// ... call AI, then cache for X minutes
```

**Caution:** Patient-specific summary cache করবেন না বেশি দিন — data update হয়।

### 4.4 Streaming response (long output, better UX)

Long discharge summary 10 second wait এর চেয়ে token-by-token stream ভালো। SignalR / Server-Sent Events দিয়ে frontend এ push।

```csharp
public IAsyncEnumerable<string> StreamAsync(AiRequest req, CancellationToken ct);
```

### 4.5 Guardrails — never trust LLM output blindly

- **Never** AI output direct save করবেন as final medical record। Always doctor approve।
- "AI Generated — Pending Review" badge দিন।
- Critical decisions (drug dose, diagnosis) তে confidence score + manual confirm।
- Negative result ও log করুন: doctor reject করেছে → kalo prompt improvement signal।

### 4.6 Cost / abuse limit

```csharp
// Per user per day
var todayCount = await _db.AiAuditLogs.CountAsync(l =>
    l.UserId == currentUserId && l.Created >= DateTime.UtcNow.Date);
if (todayCount > 100) throw new RateLimitException();
```

---

## Step 5: Future Feature Ideas (HMS specific)

প্রতিটাই উপরের pattern দিয়ে 1-2 দিনে implement-able:

| Feature | Service | Prompt template |
|---|---|---|
| Patient history summary | `PatientAiSummaryService` | `patient-summary.md` |
| Lab result interpretation | `LabAiInterpretService` | `lab-interpretation.md` |
| Discharge summary draft | `DischargeAiDraftService` | `discharge-summary.md` |
| Prescription safety check | `PrescriptionAiCheckService` | `drug-interaction.md` |
| Lab PDF auto-import | `ClinicalPdfExtractor` | `lab-pdf-extract.md` |
| ICD-10 code suggestion | `IcdCodeSuggestService` | `icd-suggest.md` |
| Bangla→English translate (notes) | `TranslationService` | `translate-bn-en.md` |
| Chat with patient record | `PatientChatService` | `patient-qa.md` (RAG) |
| Triage priority predict | `TriageAiService` | `triage-score.md` |

---

## Step 6: When to NOT use AI

- **Calculation** — BMI, age, dose math → pure code, deterministic
- **Search/filter** — SQL/EF, AI overkill
- **Validation** — regex, FluentValidation
- **Critical real-time decision** — alarm, vital threshold → rule engine

AI ভালো: **summarization, extraction, draft generation, suggestion**. খারাপ: **deterministic logic, source of truth**.

---

## Step 7: Testing AI features

### 7.1 Mock IAiClient

```csharp
public class FakeAiClient : IAiClient {
    public Task<AiResponse> CompleteAsync(AiRequest req, CancellationToken ct = default) =>
        Task.FromResult(new AiResponse { Text = "Mock summary", InputTokens = 10, OutputTokens = 20 });
}

// In test:
services.AddScoped<IAiClient, FakeAiClient>();
```

Service tests AI cost ছাড়া run হবে।

### 7.2 Real-call evaluation (separate test suite)

`tests/Ai.Eval/` — actual API hit, output check against expected snippets। Nightly CI run, cost track।

---

## Security Checklist (HMS compliance)

- [ ] API key environment variable / Key Vault এ — repo তে না
- [ ] PHI prompt এ যাচ্ছে — provider data-retention policy check (Anthropic/OpenAI Enterprise এ off rakha jay)
- [ ] Audit log every call (who, when, purpose, patient — full prompt না, hash)
- [ ] Patient consent flag DB তে — AI processing allowed কি না
- [ ] Output "AI Generated" badge UI তে
- [ ] Rate limit per user
- [ ] Timeout + retry circuit breaker (Polly)
- [ ] Failure graceful — AI down হলে feature disabled, app চলবে

---

## Migration & Rollout Strategy

1. **Phase 0:** Foundation merge (IAiClient, audit log, config) — কোনো user-facing feature না
2. **Phase 1:** একটা low-risk feature (patient summary, doctor read-only) — pilot 1 ward
3. **Phase 2:** Doctor feedback → prompt iterate (file edit, no deploy)
4. **Phase 3:** আরও feature add — pattern একই, recipe follow

---

## Quick Recipe Card (পরবর্তী AI feature add করার সময়)

```
1. PromptTemplates/<name>.md  ← prompt লিখুন (placeholder সহ)
2. HMS.Services/<MOD>/I<Feature>AiService.cs + impl
   - DB থেকে data collect (AsNoTracking, projection)
   - Template load + replace placeholder
   - _ai.CompleteAsync()
   - Result return
3. HMS.Web/Areas/<MOD>/Models/<Feature>Model.cs (Autofac resolve service)
4. HMS.Web/Areas/<MOD>/Controllers/<Feature>Controller.cs (thin, [Authorize], ownership check)
5. View partial + JS fetch
6. Startup.cs এ service register
7. Manual test → audit log check → done
```

**Foundation একবার,  feature বার বার।** এটাই long-term win।

---

## আরও পড়ুন

- Anthropic Messages API: docs.anthropic.com/en/api/messages
- OpenAI Chat Completions: platform.openai.com/docs/api-reference/chat
- Polly retry/circuit breaker: github.com/App-vNext/Polly
- HMS [CREATE_FEATURE_GUIDE.md](../CREATE_FEATURE_GUIDE.md) — base feature recipe (AI feature এর জন্য এর উপর build করুন)
- Sister doc: [ASPNET-13-COMMON-BUGS-BANGLA.md](ASPNET-13-COMMON-BUGS-BANGLA.md) — security/perf bugs যা AI integration এও apply
