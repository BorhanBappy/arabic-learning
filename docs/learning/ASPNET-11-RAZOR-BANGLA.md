# Razor Views (Bangla)

> HTML + C# মিশিয়ে dynamic page। File extension `.cshtml`।

## Basic syntax

```cshtml
@{ var name = "Bappy"; }
<h1>Hello @name</h1>

@if (Model.IsActive) {
    <span class="badge">Active</span>
}

@foreach (var p in Model.Patients) {
    <tr><td>@p.Name</td></tr>
}
```

`@` দিয়ে C# এ ঢোকা, brace `{}` দিয়ে block।

## Model binding

```cshtml
@model PatientListModel

<h1>@Model.Title</h1>
<p>Total: @Model.Patients.Count</p>
```

Controller থেকে:
```csharp
return View(new PatientListModel { ... });
```

## Layout

`Views/Shared/_Layout.cshtml` — common header/footer।

```cshtml
<!DOCTYPE html>
<html>
<head><title>@ViewData["Title"]</title></head>
<body>
    @RenderBody()  <!-- page এর content এখানে -->
</body>
</html>
```

Page এ:
```cshtml
@{ Layout = "_Layout"; ViewData["Title"] = "Patient List"; }
```

## Partial views

Reusable component — `_PatientCard.cshtml`:
```cshtml
@model Patient
<div class="card">@Model.Name</div>
```

ব্যবহার:
```cshtml
<partial name="_PatientCard" model="patient" />
```

## ViewComponent

Partial এর powerful version — নিজের logic + data fetch:
```csharp
public class TodayStatsViewComponent : ViewComponent {
    public async Task<IViewComponentResult> InvokeAsync() {
        var stats = await _service.GetTodayStats();
        return View(stats);
    }
}
```

```cshtml
<vc:today-stats />
```

## Tag helpers

HTML এর মতো লেখা, behind-the-scene C#:
```cshtml
<a asp-controller="Patient" asp-action="Edit" asp-route-id="@p.Id">Edit</a>
<form asp-action="Save" method="post">
    <input asp-for="Name" />
    <span asp-validation-for="Name"></span>
</form>
```

## Sections

Layout এ section define, page এ fill:
```cshtml
<!-- _Layout.cshtml -->
@RenderSection("Scripts", required: false)

<!-- page -->
@section Scripts {
    <script src="page.js"></script>
}
```

## HTML encoding — security

`@variable` automatic HTML encode হয় → XSS prevent। Raw HTML render করতে চাইলে:
```cshtml
@Html.Raw(htmlString)  // careful — user input দিও না
```

## Common mistake

- বড় logic view এ — controller/service এ সরাও
- `@Html.Raw` user input দিয়ে — XSS
- N+1 query view এ (`@foreach` এর ভিতরে DB call) — controller এ pre-load
- Layout path বার বার লেখা — `_ViewStart.cshtml` এ একবার set করো

## পরবর্তী

- [ASPNET-12-TESTING-BANGLA.md](ASPNET-12-TESTING-BANGLA.md)
