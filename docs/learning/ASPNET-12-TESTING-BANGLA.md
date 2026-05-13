# Testing in ASP.NET Core (Bangla)

> Code লেখার পরে test না, একসাথে।

## 3 ধরনের test

| Type | scope | speed |
|---|---|---|
| **Unit** | একটা class | ms |
| **Integration** | multiple components + DB | sec |
| **E2E** | full app via browser | min |

## Tools

- **xUnit** / NUnit / MSTest — runner
- **Moq** / NSubstitute — mock
- **FluentAssertions** — readable assert
- **TestServer** — in-memory ASP.NET host
- **Playwright** — E2E (HMS এ `HMS.E2ETests/` আছে)

## Unit test example

```csharp
public class PatientServiceTests {
    [Fact]
    public void Save_WithEmptyName_ThrowsException() {
        var svc = new PatientService(Mock.Of<IRepo>());
        var act = () => svc.Save(new Patient { Name = "" });
        act.Should().Throw<ArgumentException>();
    }
}
```

`[Fact]` = no-parameter test। `[Theory]` + `[InlineData]` = parameterized।

## Mock

External dependency কে fake করা:
```csharp
var repo = new Mock<IPatientRepo>();
repo.Setup(r => r.GetById(5)).Returns(new Patient { Name = "X" });

var svc = new PatientService(repo.Object);
var p = svc.Get(5);
p.Name.Should().Be("X");
repo.Verify(r => r.GetById(5), Times.Once);
```

## Integration test

`WebApplicationFactory` দিয়ে real app + in-memory DB:
```csharp
public class ApiTests : IClassFixture<WebApplicationFactory<Program>> {
    private readonly HttpClient _client;
    public ApiTests(WebApplicationFactory<Program> f) => _client = f.CreateClient();

    [Fact]
    public async Task GetPatients_ReturnsOk() {
        var res = await _client.GetAsync("/api/patients");
        res.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
```

## DB integration — important

In-memory DB (`UseInMemoryDatabase`) easy কিন্তু SQL Server এর সব behavior reproduce করে না।

> **User feedback memory**: HMS এ integration test mock DB use করা ban — real DB ই use করা।

SQLite in-memory একটা middle ground।

## E2E with Playwright

```csharp
[Test]
public async Task Login_FlowWorks() {
    var page = await _browser.NewPageAsync();
    await page.GotoAsync("https://localhost:5001");
    await page.FillAsync("#username", "admin");
    await page.FillAsync("#password", "HMSapp@12345");
    await page.ClickAsync("button[type=submit]");
    await page.WaitForURLAsync("**/Dashboard");
}
```

## কী test করবে

- Business logic (validation, calculation)
- Auth/permission (cannot access without role)
- Critical happy path (registration → admission → discharge)

কী test করো না:
- Framework code (EF Core internals)
- Trivial getter/setter
- 3rd-party library

## Coverage

100% coverage = goal না। 60-80% critical path covered ই যথেষ্ট।

## Common mistake

- Test এ random data — fail flaky
- Test order dependent — independent করো
- Real external service hit (email, payment) — mock
- Test only happy path — edge case important
- Test লেখার পরে throw away — CI তে চলাও

## শেষ

এই series এ ১২টা doc শেষ। এবার DevOps series:

- [DEVOPS-01-LINUX-BANGLA.md](DEVOPS-01-LINUX-BANGLA.md)
