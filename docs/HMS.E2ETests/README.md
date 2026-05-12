# HMS.E2ETests — RBAC Playwright Tests

Automated end-to-end tests that execute the full UAT guide (`HMS.Web/docs/RBAC/UAT_Guide.md`) against a live running instance of the app.

## Prerequisites

### 1. Install Playwright browsers (one-time)

```bash
cd HMS.E2ETests
dotnet build
pwsh bin/Debug/net8.0/playwright.ps1 install chromium
```

On Linux/macOS:
```bash
./bin/Debug/net8.0/playwright.sh install chromium
```

### 2. Start the app with seed data

```bash
cd HMS.Web
dotnet run
```

Then open `/RbacSeed` → **Seed All**, and `/UatSeed` → **Create Users**.

## Running the tests

```bash
# Against localhost:7070 (default)
dotnet test HMS.E2ETests

# Against a different URL
RBAC_E2E_BASE_URL=https://staging.example.com dotnet test HMS.E2ETests

# Watch mode (see browser window)
RBAC_E2E_HEADLESS=false dotnet test HMS.E2ETests

# Run a single test class
dotnet test HMS.E2ETests --filter "ClassName=HMS.E2ETests.TC01_AuthenticationTests"

# Run all integration tests alongside E2E
dotnet test HMS.Tests HMS.E2ETests
```

## Test coverage

| File | UAT Guide | Tests |
|------|-----------|-------|
| TC01_AuthenticationTests | TC-01 | 4 |
| TC02_SuperAdminAccessTests | TC-02 | 8 |
| TC03–TC08_RoleAccessTests | TC-03 to TC-08 | 30 |
| TC09–TC12_AdminFlowTests | TC-09 to TC-12 | 9 |

**Total: 51 tests**

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `RBAC_E2E_BASE_URL` | `https://localhost:7070` | App base URL |
| `RBAC_E2E_HEADLESS` | `true` | Set `false` to watch tests in browser |
