# HMS — Seed Data Implementation Summary

## Overview

Two seeder files run automatically on every app startup, apply DB migrations, and seed all roles, permissions, menus, and role-mappings on a fresh database. All seeders are **idempotent** — safe to restart on an existing database.

---

## How It All Runs

```
App Startup
   │
   ├─► ApplicationDataSeederHostedService
   │     ├─ Migrate ApplicationDbContext
   │     ├─ Migrate RbacDbContext
   │     ├─ SeedRolesAsync()           ← 20 roles
   │     ├─ SeedDefaultUserAsync()     ← admin user
   │     ├─ SeedRolePermissionsAsync() ← role → permission map
   │     └─ SeedMenuRolesAsync()       ← role → menu map
   │
   └─► RbacAndApplicationSeederHostedService
         ├─ SeedPermissionsAsync()     ← 130+ permissions in DB
         └─ SyncMenusAsync()           ← discovers all 346 controllers
                                          via Reflection → creates menu rows
```

---

## File 1 — `HMS.Rbac/Services/RbacDataSeederService.cs`

**1,456 lines.** Controls menu groups, controller icons, permissions, and admin role assignments.

### A) Menu Groups (32 total)

| # | Key | Sidebar Title | Icon |
|---|---|---|---|
| 1 | ROOT | Administration | fa-cog |
| 2 | IDENTITY | Account | fa-user-circle |
| 3 | ACARE | Ambulatory Care | fa-user-plus |
| 4 | PCARE | Patient Care | fa-heartbeat |
| 5 | EMERG | Emergency | fa-ambulance |
| 6 | PAMS | Patient Admission | fa-bed |
| 7 | WBM | Ward & Bed Management | fa-th-large |
| 8 | DCARE | Day Care | fa-clock-o |
| 9 | OTM | OT Management | fa-hospital-o |
| 10 | RIS | Radiology & Imaging | fa-image |
| 11 | LIS | Laboratory | fa-flask |
| 12 | PHAR | Pharmacy | fa-medkit |
| 13 | TRANS | Transfusion / Blood Bank | fa-tint |
| 14 | CSSD | CSSD & Laundry | fa-recycle |
| 15 | HK | Housekeeping | fa-home |
| 16 | CAFE | Café Management | fa-cutlery |
| 17 | HCK | Health Check | fa-stethoscope |
| 18 | PKGC | Package Counselling | fa-briefcase |
| 19 | VC | Video Consultation | fa-video-camera |
| 20 | CRM | CRM | fa-handshake-o |
| 21 | EVENT | Events & Webinars | fa-calendar-check-o |
| 22 | FIN | Finance & Budget | fa-dollar |
| 23 | ACC | Accounting | fa-calculator |
| 24 | HRM | Human Resource Management | fa-users |
| 25 | SCM | Supply Chain | fa-truck |
| 26 | IMS | Inventory Management | fa-cubes |
| 27 | AMS | Assets Management | fa-desktop |
| 28 | BDI | Biometric & Access Control | fa-lock |
| 29 | MC | Monitoring Center | fa-television |
| 30 | TD | Training & Development | fa-graduation-cap |
| 31 | RMC | Referral Management | fa-exchange |
| 32 | QUEUE | Queue Management | fa-ticket |

### B) Permissions (130+ slugs)

| Module | Sample Slugs |
|---|---|
| Dashboard | `dashboard.access` |
| ACARE | `acare`, `acare.pre-registration`, `acare.registration`, `acare.appointment`, `acare.opd-billing` |
| PCARE | `pcare`, `pcare.consultation`, `pcare.prescription`, `pcare.vitals`, `pcare.nursing-note` |
| EMERG | `emerg`, `emerg.triage`, `emerg.bay`, `emerg.code-blue` |
| PAMS | `pams`, `pams.admission`, `pams.discharge`, `pams.bed-allocation` |
| WBM | `wbm`, `wbm.bed-map`, `wbm.ward` |
| DCARE | `dcare`, `dcare.registration`, `dcare.billing` |
| OTM | `otm`, `otm.schedule`, `otm.case-booking`, `otm.anesthesia` |
| RIS | `ris`, `ris.order`, `ris.dicom`, `ris.report` |
| LIS | `lis`, `lis.order`, `lis.result`, `lis.report` |
| PHAR | `phar`, `phar.dispensing`, `phar.stock`, `phar.purchase` |
| TRANS | `trans`, `trans.blood-request`, `trans.crossmatch`, `trans.donor` |
| CSSD | `cssd`, `cssd.sterilization`, `cssd.laundry` |
| HK | `hk`, `hk.schedule`, `hk.inspection` |
| CAFE | `cafe`, `cafe.menu`, `cafe.order`, `cafe.billing` |
| HCK | `hck`, `hck.screening`, `hck.vaccination` |
| PKGC | `pkgc`, `pkgc.package`, `pkgc.counselling` |
| VC | `vc`, `vc.schedule`, `vc.session` |
| CRM | `crm`, `crm.contacts`, `crm.campaigns`, `crm.feedback` |
| EVENT | `event`, `event.list`, `event.registration` |
| FIN | `fin`, `fin.budget`, `fin.cost-center` |
| ACC | `acc`, `acc.journal`, `acc.voucher`, `acc.chart-of-accounts` |
| HRM | `hrm`, `hrm.employee`, `hrm.payroll`, `hrm.leave`, `hrm.roster` |
| SCM | `scm`, `scm.purchase-order`, `scm.supplier`, `scm.grn` |
| IMS | `ims`, `ims.stock`, `ims.issue`, `ims.transfer`, `ims.cycle-count` |
| AMS | `ams`, `ams.register`, `ams.maintenance`, `ams.depreciation` |
| BDI | `bdi`, `bdi.device`, `bdi.attendance`, `bdi.access` |
| MC | `mc`, `mc.camera`, `mc.alert` |
| TD | `td`, `td.training`, `td.course` |
| RMC | `rmc`, `rmc.referral-in`, `rmc.referral-out` |
| QUEUE | `queue`, `queue.token`, `queue.display`, `queue.config` |
| RBAC | `rbac`, `rbac.role`, `rbac.permission`, `rbac.menu` |
| Users/Roles | `user.list`, `user.add`, `user.delete`, `role.list`, `role.add`, `role.delete` |

### C) Menu Auto-Discovery

Menus are **not hardcoded** — discovered at runtime by scanning all controllers via Reflection. The `[Area("...")]` attribute determines which sidebar group a menu appears under. No manual menu entries are needed when adding new controllers.

---

## File 2 — `HMS.Web/Services/ApplicationDataSeederService.cs`

**388 lines.** Handles roles, default admin user, and role→permission/menu mappings.

### A) Roles (20 total)

| Category | Role Name |
|---|---|
| Admin | `SuperAdmin`, `Admin`, `User` |
| Clinical | `Doctor`, `Nurse`, `WardNurse`, `EmergencyStaff` |
| Diagnostic | `LabTechnician`, `RadiologyTechnician`, `BloodBankTechnician`, `Pharmacist`, `CssdTechnician` |
| Front-office | `Receptionist`, `Counsellor`, `QueueOperator` |
| Finance | `Accountant` |
| Operations | `HRManager`, `InventoryManager`, `HousekeepingSupervisor`, `ITAdmin` |

### B) Default Admin User

| Field | Value |
|---|---|
| Username | `admin` |
| Email | `admin@hms.local` |
| Password | `HMSapp@12345` |
| Role | `SuperAdmin` |

### C) Role → Permission Mapping

| Role | Slug patterns granted |
|---|---|
| SuperAdmin | **All** permissions |
| Admin | All except `user.delete`, `role.delete` |
| Doctor | `pcare`, `prescription`, `patient`, `vc`, `dashboard.access` |
| Nurse | `pcare`, `patient`, `dashboard.access` |
| WardNurse | `wbm`, `pams`, `pcare`, `patient`, `dashboard.access` |
| EmergencyStaff | `emerg`, `pcare`, `acare`, `patient`, `dashboard.access` |
| LabTechnician | `lis`, `lab`, `dashboard.access` |
| RadiologyTechnician | `ris`, `rad`, `dashboard.access` |
| BloodBankTechnician | `trans`, `blood`, `dashboard.access` |
| Pharmacist | `phar`, `dashboard.access` |
| CssdTechnician | `cssd`, `dashboard.access` |
| Receptionist | `acare`, `registration`, `dashboard.access` |
| Counsellor | `pkgc`, `crm`, `dashboard.access` |
| QueueOperator | `queue`, `dashboard.access` |
| Accountant | `acc`, `fin`, `dashboard.access` |
| HRManager | `hrm`, `dashboard.access` |
| InventoryManager | `ims`, `scm`, `ams`, `dashboard.access` |
| HousekeepingSupervisor | `hk`, `dashboard.access` |
| ITAdmin | `mc`, `bdi`, `ams`, `dashboard.access` |

### D) Role → Menu Mapping

Same slug-based pattern matching applied to sidebar menus — each role sees only the menu groups relevant to their work.

---

## Stub Controllers — 346 Total Across 30 Areas

### 17 Brand-New Areas

| Area | Controllers | Pages |
|---|---|---|
| **AMS** | 9 | AssetDashboard, AssetRegister, AssetProcurement, AssetAllocation, AssetMaintenance, AssetDisposal, AssetAudit, AssetDepreciation, AssetReports |
| **BDI** | 6 | BdiDashboard, BiometricDevices, AccessPoints, Attendance, ShiftManagement, BdiReports |
| **CAFE** | 6 | CafeDashboard, CafeMenu, CafeOrders, CafeInventory, CafeBilling, CafeReports |
| **CRM** | 6 | CrmDashboard, Campaigns, Leads, PatientFeedback, PatientSatisfaction, CrmReports |
| **CSSD** | 5 | CssdDashboard, SterilizationLog, EquipmentTracking, LaundryManagement, CssdReports |
| **DCARE** | 5 | DcareDashboard, DcareRegistration, DcareOrders, DcareBilling, DcareReports |
| **EVENT** | 5 | EventDashboard, EventList, EventRegistration, Webinars, EventReports |
| **FIN** | 5 | FinDashboard, BudgetPlanning, CostCenter, Reconciliation, FinancialReports |
| **HCK** | 4 | HckDashboard, HealthScreening, VaccinationDrive, HckReports |
| **HK** | 4 | HkDashboard, HkSchedule, RoomInspection, HkReports |
| **MC** | 4 | McDashboard, CameraMonitor, AlertManagement, McReports |
| **PKGC** | 4 | PkgcDashboard, PackageList, PackageCounselling, PkgcReports |
| **RMC** | 4 | RmcDashboard, ReferralIn, ReferralOut, RmcReports |
| **TD** | 4 | TdDashboard, TrainingCalendar, CourseManagement, TdReports |
| **TRANS** | 6 | TransDashboard, BloodInventory, BloodRequests, Crossmatch, Donors, TransReports |
| **VC** | 4 | VcDashboard, VcSchedule, VcSession, VcReports |
| **WBM** | 5 | WbmDashboard, BedMap, WardManagement, BedAllocation, WbmReports |

### 8 Existing Areas — Controllers Added

| Area | Total Now | Controllers Added |
|---|---|---|
| **ACC** | 21 | AccDashboard, DayBook, AllVouchers, VoucherEntry, PendingApprovals, CashBook, BankBook, CashPosition, PartyList, PartyLedger, ChequesIssued, ChequesReceived, PostDatedCheques, PettyCash, ImprestRecon |
| **HRM** | 20 | HrmDashboard, EmployeeDirectory, EmployeeProfile, NewHireOnboarding, ExitFnF, RosterPlanner, LeaveManagement, PayrollRun, Payslip, DoctorHonoraria, PFGratuity, TDSTax, LicenseCompliance, Appraisal, HrmReports |
| **IMS** | 22 | ImsDashboard, StockLevels, ReorderManagement, StockIn, IssueVoucher, InterStoreTransfer, StockAdjustments, StockReservations, CycleCount, DepartmentConsumption, AbcVedAnalysis, Barcodes, CategoriesUom, StoresLocations, ImsReports |
| **OTM** | 22 | OtDashboard, OtLiveStatus, OtCancellations, PreOpChecklist, AnesthesiaClearance, SurgicalKits, WhoChecklist, LiveCase, AnesthesiaRecord, ImplantTracking, Pacu, SpecimenTracking, OtReports, CaseBooking |
| **PAMS** | 22 | PamsDashboard, PlannedAdmissions, EmergencyAdmissions, WaitingList, PreAdmissionWorkup, FinancialClearance, RegisterPatient, AdmissionChecklist, PatientOrientation, ActiveAdmission, CurrentInpatients, PamsCancellations, PamsReports |
| **EMERG** | 16 | EmergencyDashboard, EmergencyCensus, WaitingRoom, PatientArrival, TriageAssessment, BayAssignment, EdOrders, Reassessment, EdDisposition, EmergencyAdmit, CodeBlue, Ambulance, MassCasualty, EmergencyReports |
| **RIS** | 9 | RadDashboard, DicomViewer, RadPatientArrival, RadCertification, RadMasterData, RadReports |
| **PHAR** | 7 | PharDashboard, PharStock, PharPrescriptionFulfillment, PharReports |

---

## Stub Controller Pattern

All stub controllers follow this pattern and are auto-discovered by the RBAC menu seeder at startup:

```csharp
using HMS.Web.Core;
using Microsoft.AspNetCore.Mvc;

namespace HMS.Web.Areas.{AREA}.Controllers
{
    [CustomAuthorize]
    [Area("{AREA}")]
    public class {Name}Controller : Controller
    {
        public IActionResult Index() =>
            Content("<h4>Page Title</h4><p>This page is under construction.</p>", "text/html");
    }
}
```

To build out a page, replace the `Content(...)` stub with a proper `View()` return and create the corresponding Razor view file.
