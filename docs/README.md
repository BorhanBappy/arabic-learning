<<<<<<< HEAD
# HMS - Hospital Management System

ASP.NET Core MVC application for hospital operations management. 27 functional modules spanning outpatient, inpatient, lab, pharmacy, radiology, finance, HR, and supply chain.

---

## Latest Update — 2026-04-20

**Module-prefixed database schema.** Every table now follows the `<module>_<snake_case>` pattern for readability and grouping in SSMS. **168 tables** across 10 module prefixes, renamed in place (data preserved).

| Prefix | Tables | Domain |
|--------|--------|--------|
| `acare_` | 27 | Ambulatory Care (appointments, doctors, billing, patient registration) |
| `acc_` | 12 | Accounting (GL, journal entries, chart of accounts, currency) |
| `geo_` | 5 | Bangladesh geography (division/district/upazila/union/city) |
| `hrm_` | 10 | Human Resources (employees, shifts, roster, branch, company) |
| `lis_` | 17 | Laboratory Information System (tests, orders, specimens) |
| `pcare_` | 48 | Patient Care (admissions, meds, charts, vitals, procedures) |
| `queue_` | 3 | Queue & token management |
| `rbac_` | 21 | Auth & security (users, roles, permissions, login records) |
| `scm_` | 14 | Supply Chain (products, warehouses, materials, vendors) |
| `sys_` | 13 | System (audit logs, attachments, notifications, menus, workflow) |

Typos cleaned up during the rename: `ChartOfAcces` → `acc_chart_of_accounts`, `AttachementFile` → `sys_attachment_files`, `PatientfFluidBalances` → `pcare_patient_fluid_balances`, singular `PatientAllergy` → `pcare_patient_allergies`.

Migrations: `20260420000000` → `20260420140000` (6 migrations, all using `RenameTable` — reversible).

**After pulling this branch, run:** `dotnet ef database update` (see Quick Start below).

**New doc:** [docs/CREATE_FEATURE_GUIDE.md](docs/CREATE_FEATURE_GUIDE.md) — step-by-step guide for adding a new feature that follows the module-prefix convention end to end.

---

## Tech Stack

- **.NET 8** / C# 12 / ASP.NET Core MVC with Areas
- **Entity Framework Core 8.0.13** with SQL Server
- **Autofac** DI Container
- **ASP.NET Core Identity** (Cookie + JWT authentication)
- **Serilog** logging (Console + rolling file)
- **FellowOakDicom** (DICOM medical imaging)
- Bootstrap 4 (Stack Admin dark sidebar), jQuery 3.6.0, Select2, ECharts, FullCalendar 5.11.5

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [SQL Server Express](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (or any SQL Server instance)
- [Visual Studio 2022/2026](https://visualstudio.microsoft.com/) or VS Code
- Git

## Quick Start (Git Clone to Running App)

### 1. Clone

```bash
git clone https://github.com/eilishere/HMS.git
cd HMS
git checkout design-apr-2026
```

### 2. Configure Database

Edit `HMS.Web/appsettings.json` - update connection string to match your SQL Server:

```json
{
  "ConnectionStrings": {
    "HMSConnStr": "Server=.\\SQLEXPRESS;Database=HMSDb3;User Id=sa;Password=YOUR_PASSWORD;MultipleActiveResultSets=true;TrustServerCertificate=True"
  }
}
```

### 3. Build & Apply Migrations

```bash
dotnet build
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

### 4. Run

```bash
dotnet run --project HMS.Web
```

Or open `HMS.sln` in Visual Studio and press **F5**.

App URL: **https://localhost:5001** (check console output for exact port)

### After every `git pull`

```bash
dotnet restore HMS.sln
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --context ApplicationDbContext
dotnet build HMS.sln
dotnet run --project HMS.Web/HMS.Web.csproj
```

1. **restore** — pulls new NuGet packages
2. **database update** — applies any new EF migrations
3. **build** — compiles everything
4. **run** — starts the web app

### 5. First Login

| Username | Password | Role |
|----------|----------|------|
| `admin` | `HMSapp@12345` | SuperAdmin |
| `dev` | `HMSapp@12345` | SuperAdmin |

These users are created automatically by the database migration.

---

## Seed Test Data for UAT

> **Run once after the first `dotnet ef database update`.**  
> All seed actions are idempotent — running them again skips records that already exist.

### Step 1 — Create UAT Roles & Users

**URL:** `/UatSeed`  
**Sidebar:** Seed Data → UAT Seed (Roles & Users)

1. Log in as `admin` / `HMSapp@12345`
2. In the left sidebar expand **Seed Data** → click **UAT Seed (Roles & Users)**
3. Click the **"Seed All (Roles + Users)"** button
4. The page reloads showing a status table — every row should show a green ✅ **Active** badge

This creates the following test accounts (all password `HMSapp@12345`):

| # | Username | Role | Can Test |
|---|----------|------|----------|
| 1 | `admin` | SuperAdmin | Full system (from migration) |
| 2 | `frontdesk` | FrontDesk | Registration, Appointments |
| 3 | `doctor` | Doctor | Clinical operations |
| 4 | `billing` | Billing | Invoice, Payments |
| 5 | `nurse` | Nurse | Clinical support |
| 6 | `labtech` | LabTech | Lab operations |
| 7 | `pharmacist` | Pharmacist | Pharmacy operations |

> If any row still shows ❌ **Not Created**, click **"1. Seed UAT Roles"** first, then **"2. Seed UAT Users"** separately.

---

### Step 2 — Seed ACARE Data (Doctors, Patients, Schedules)

**URL:** `/ACARE/Seed`  
**Sidebar:** Seed Data → ACare Seed

Click each button **in order** (wait for the success message before the next):

| # | Button | Creates |
|---|--------|---------|
| 1 | **Seed Doctors** | 10 doctors with BD names and specializations |
| 2 | **Seed Medical Services** | 11 clinical service categories |
| 3 | **Seed Doctor Schedules** | Mon–Fri time slots for all 10 doctors |
| 4 | **Seed Patients** | 4 patients with BD names and demographics |

---

### Step 3 — Seed PCARE Data (Clinical Master Data)

**URL:** `/PCARE/Seed`  
**Sidebar:** Seed Data → PCare Seed

Click buttons **top-left to bottom-right** (master data before transactional):

| Group | Buttons to click |
|-------|-----------------|
| Master Data | Complaints, Diseases, Investigations, Procedures, Diagnoses |
| Organizations | Departments, Wards, Beds |
| Transactional | Patient Admissions (requires ACARE patients seeded first) |

---

### Step 4 — Test the Application

Log out, then log back in as any test user:

```
Username : doctor
Password : HMSapp@12345
```

Open the UAT sheet to track results:

```
HMS.Web/docs/UAT/HMS_UAT_Sheet.xlsx
```

Regenerate the UAT sheet at any time:

```powershell
cd HMS.Web/docs/UAT
powershell -ExecutionPolicy Bypass -File Generate-UAT-Excel.ps1
```

---

## Solution Structure

```
HMS.sln
+-- HMS.Common        Enums, constants, shared utilities
+-- HMS.Entities      Entity classes (AuditableEntity base)
+-- HMS.Repository    Repositories, DbContext, UnitOfWork, Migrations
+-- HMS.Services      Service layer (IService + Service pairs)
+-- HMS.Web           Controllers, Models, Views (MVC Areas)
+-- HMS.Rbac          Self-contained RBAC module
```

## Module Areas (27 functional modules + RBAC)

| Area | Module | Status |
|------|--------|--------|
| ACARE | Ambulatory Care (Patients, Doctors, Appointments, Billing) | 95% |
| PCARE | Patient Care (Prescriptions, Admissions, Charts, Meds) | 95% |
| RBAC | Role-Based Access Control | 70% |
| LIS | Laboratory Information System | 60% |
| RIS | Radiology/Imaging (DICOM via FellowOakDicom) | 15% |
| ACC | Hospital Accounting (GL, Journal, Chart of Accounts) | 10% |
| HRM | Human Resources (Employees, Shifts, Roster) | 10% |
| PAMS | Patient Admission Management | 10% |
| OTM | OT Management | 10% |
| PHAR | Pharmacy | 5% |
| EMERG | Emergency | 5% |
| WBM | Ward & Bed Management | 5% |
| IMS | Inventory Management | 5% |
| SCM | Supply Chain Management | 5% |
| QUEUE | Queue/Token Management | 5% |
| DCARE | Day Care | Pending |
| TRANS | Transfusion / Blood Bank | Pending |
| CSSD | CSSD & Laundry | Pending |
| HK | Housekeeping | Pending |
| CAFE | Café Management | Pending |
| HCK | Health Check | Pending |
| PKGC | Package Counselling | Pending |
| VC | Video Consultation | Pending |
| CRM | CRM | Pending |
| EVENT | Events & Webinars | Pending |
| FIN | Finance & Budget | Pending |
| AMS | Assets Management | Pending |
| BDI | Biometric & Access Control | Pending |
| MC | Monitoring Center | Pending |
| TD | Training & Development | Pending |
| RMC | Referral Management | Pending |

## Key Features

- **RBAC**: 70+ permissions, 20 roles, dynamic sidebar driven by `rbac_menus` + `rbac_role_permissions`; custom `[CustomAuthorize]` attribute
- **Multi-module seeders**: idempotent seeders for UAT roles/users, ACARE (doctors/patients/schedules), PCARE (clinical masters), and BD geography (4 divisions → 8 districts → upazilas → unions, from `nuhil/bangladesh-geocode`)
- **Auditable entities**: every domain entity inherits `AuditableEntity` with `Created/LastModified` + `CreatedBy/LastModifiedBy` + `IsActive/IsDeleted`
- **DICOM support**: radiology module uses FellowOakDicom for imaging
- **Notifications**: `sys_notifications` / `sys_notification_changes` with mail recipients
- **Workflow approvals**: `sys_workflow_approvals` for multi-step approval processes
- **Audit logging**: `sys_activity_logs` + `rbac_login_records` + `rbac_operation_logs`
- **BD geography module**: division/district/upazila/union admin CRUD + registration address wizard
- **178 Razor views** pre-stubbed with breadcrumb + back button conventions

## UAT Testing

UAT Excel sheet: `HMS.Web/docs/UAT/HMS_UAT_Sheet.xlsx`

To regenerate:

```powershell
cd HMS.Web/docs/UAT
powershell -ExecutionPolicy Bypass -File Generate-UAT-Excel.ps1
```

## Module User Manual

Per-module help pages — menu tree, submenus, permissions, roles, workflows. Start here:

**[docs/modules/README.md](docs/modules/README.md)** — index of all 27 modules + RBAC.

Currently authored (sample set):

| Module | Page |
|--------|------|
| ACARE — Ambulatory Care | [docs/modules/ACARE.md](docs/modules/ACARE.md) |
| PCARE — Patient Care | [docs/modules/PCARE.md](docs/modules/PCARE.md) |
| RBAC — Role-Based Access Control | [docs/modules/RBAC.md](docs/modules/RBAC.md) |
| *Template for the remaining 25 modules* | [docs/modules/_TEMPLATE.md](docs/modules/_TEMPLATE.md) |

Remaining modules (EMERG, PAMS, WBM, DCARE, OTM, RIS, LIS, PHAR, TRANS, CSSD, HK, CAFE, HCK, PKGC, VC, CRM, EVENT, FIN, ACC, HRM, SCM, IMS, AMS, BDI, MC, TD, RMC, QUEUE) are listed in the index as pending — copy `_TEMPLATE.md` to generate each.

Background reference:
- **Developer guide — create a new feature:** [docs/CREATE_FEATURE_GUIDE.md](docs/CREATE_FEATURE_GUIDE.md)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)
- Permission constants: [HMS.Common/Values/Permissions.cs](HMS.Common/Values/Permissions.cs)
- Roles & seed map: [docs/SeedData_Summary.md](docs/SeedData_Summary.md)

## Documentation

Full documentation: `HMS.Web/docs/README.md`

```
docs/
+-- HMS_Master_Status.md     Done vs Pending per module
+-- ACARE/                   Ambulatory Care (5 docs)
+-- PCARE/                   Patient Care (2 docs)
+-- LIS/                     Laboratory (1 doc)
+-- RBAC/                    Access Control (4 docs)
+-- HMS-Global/              Gap analysis, task list
+-- UAT/                     UAT Excel, plan, seed guide
+-- Guides/                  AI model execution guide
```

## Logs

- **Console**: Information level
- **File**: `Logs/log.txt` (Error level, daily rolling)
=======
# HMS

Theme link: ![dashlite](https://dashlite.net/demo7/index.html)
>>>>>>> 986e1740fe99dfa1c0ec5a6ccc831d9be2236dd9
