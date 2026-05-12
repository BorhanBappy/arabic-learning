# HRM — Human Resource Management

**Module code:** `HRM`
**Area folder:** [HMS.Web/Areas/HRM/](../../HMS.Web/Areas/HRM/)
**Sidebar group:** *Human Resource Management* · icon `fa fa-users` · order `24`
**Status:** 🟡 ~10% — stub controllers; prototype with Payroll Run 10-step stepper live

---

## 1. Overview

HRM is the **employee lifecycle + payroll system** — hiring, onboarding, daily attendance (via [BDI](BDI.md) biometric sync), duty roster, leave, payroll run (10-step), payslip, doctor honoraria quarterly cycle, PF/Gratuity/TDS compliance, license compliance (BMDC / BNMC / BMET), and appraisal. Attendance feeds roster; roster drives payroll; payroll posts to [ACC](ACC.md).

Primary users: **HRManager**. All other modules read HRM for employee identity (surgeon of [OTM](OTM.md), doctor of [ACARE](ACARE.md) / [PCARE](PCARE.md), nurse of [PAMS](PAMS.md), etc.).

---

## 2. Menu & Submenu

```
Human Resource Management (HRM)
├── Overview
│   ├── HRM Dashboard                   → /HRM/HrmDashboard
│   └── Employee Directory              → /HRM/EmployeeDirectory
├── Employee Master
│   ├── Employee                        → /HRM/Employee
│   └── Employee Profile                → /HRM/EmployeeProfile
├── Lifecycle
│   ├── New Hire Onboarding             → /HRM/NewHireOnboarding
│   └── Exit & F&F                      → /HRM/ExitFnF
├── Attendance & Roster
│   ├── Daily Attendance                → /HRM/Attendance
│   ├── Roster Planner                  → /HRM/RosterPlanner
│   ├── Duty Roaster                    → /HRM/DutyRoaster
│   ├── Leave Management                → /HRM/LeaveManagement
│   └── Leave Master                    → /HRM/LeaveMaster
├── Payroll
│   ├── Payroll Run                     → /HRM/PayrollRun
│   └── Payslip                         → /HRM/Payslip
├── Doctor Management
│   ├── Doctor Fee                      → /HRM/DoctorFee
│   └── Doctor Honoraria                → /HRM/DoctorHonoraria
├── Compliance
│   ├── PF & Gratuity                   → /HRM/PFGratuity
│   ├── TDS & Tax                       → /HRM/TDSTax
│   └── License Compliance              → /HRM/LicenseCompliance
├── Performance
│   └── Appraisal                       → /HRM/Appraisal
└── Insights
    └── Reports                         → /HRM/HrmReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/HRM/HrmDashboard` | Dashboard | 6 KPIs — Active Workforce, Doctors, Nurses, Attendance Today, Leave Pending, License Expiring. |
| `/HRM/EmployeeDirectory` | Employee Directory | 466 active workforce; tabs All / Doctors / Nurses / Allied Health / Admin / Inactive. |
| `/HRM/Employee` | Employee master | Core employee record (used by all modules needing identity). |
| `/HRM/EmployeeProfile` | Employee Profile | 7-tab 360 view — Personal / Employment / Documents / Attendance / Payroll / Honoraria / Appraisal. |
| `/HRM/NewHireOnboarding` | Onboarding | Day-1 checklist — HR Tasks + IT & Access; routes to all downstream modules. |
| `/HRM/ExitFnF` | Exit & F&F | Clearance + F&F Settlement (pro-rata salary, EL encashment, gratuity, PF, bonus). CFO sign. |
| `/HRM/Attendance` | Daily Attendance | Present / leave / absent; biometric times from [BDI](BDI.md); late-arrival flags. |
| `/HRM/RosterPlanner` | Roster Planner | 3-shift roster; auto-generate with constraints (license, consecutive days, coverage). Publish locks week. |
| `/HRM/DutyRoaster` | Duty Roaster | Per-department duty roaster instance. |
| `/HRM/LeaveManagement` | Leave Management | 7 leave types (CL/SL/EL/Maternity/Paternity/LWOP/Comp); Approve/Reject workflow. |
| `/HRM/LeaveMaster` | Leave Master | Leave type + entitlement master. |
| `/HRM/PayrollRun` | Payroll Run | Monthly 10-step cycle — Attendance Lock → Leave Recon → Components → Honoraria → Statutory → Variance → CFO Sign → BEFTN → Payslip → GL Posting. |
| `/HRM/Payslip` | Payslip | Per-employee earnings / deductions / net payable / BEFTN ref; print + email. |
| `/HRM/DoctorFee` | Doctor Fee master | Per-doctor fee structure for [ACARE](ACARE.md) consult. |
| `/HRM/DoctorHonoraria` | Doctor Honoraria | Quarterly cycle — revenue-share + TDS 10% u/s 52A. |
| `/HRM/PFGratuity` | PF & Gratuity | PF corpus + monthly contribution + gratuity eligibility snapshot. |
| `/HRM/TDSTax` | TDS & Tax | Monthly TDS on salary + doctor + vendor WHT; NBR slabs. |
| `/HRM/LicenseCompliance` | License Compliance | BMDC/BNMC/BMET tracker; auto-reminders T-90/60/30/15/7; auto-block prescribing on expiry. |
| `/HRM/Appraisal` | Appraisal | Quarterly cycle — self-assessment + manager review + 1:1. |
| `/HRM/HrmReports` | Reports | 15 reports — Headcount, Attendance, Roster, Leave, Payroll, BEFTN, Honoraria, PF, TDS Form 16, License Expiry, Attrition, Calibration, CTC. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `hrm` | Module root |
| `hrm.employee` | Employee + Profile |
| `hrm.payroll` | Payroll Run + Payslip |
| `hrm.leave` | Leave Management |
| `hrm.roster` | Roster Planner + Duty Roaster |

C# constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

| C# constant | Slug |
|-------------|------|
| `Permissions.Employees.ListView` | `Permissions.Emp.LV` |
| `Permissions.Employees.AddEdit` | `Permissions.Emp.C` |
| `Permissions.Employees.Delete` | `Permissions.Emp.D` |
| `Permissions.Settings.DesignationConfiguration` | `Permissions.Conf.Designation` |
| `Permissions.Settings.DepartmentConfiguration` | `Permissions.Conf.Department` |
| `Permissions.Settings.EmployeeCategoryConfiguration` | `Permissions.Conf.EmployeeCategory` |
| `Permissions.Settings.HolidayConfiguration` | `Permissions.Conf.Holiday` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HRManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — full HR + payroll workflow |

Slug pattern: `hrm`.

---

## 5. Key Features

- **10-step Payroll Run** with CFO sign-off gate before BEFTN.
- **Biometric attendance** auto-sync from [BDI](BDI.md) at 22:00 daily.
- **Constraint-based roster** auto-generator (license, consecutive days, gap, coverage).
- **License Compliance** — BMDC/BNMC/BMET with auto-reminders and **auto-block prescribing on expiry**.
- **Doctor Honoraria** quarterly cycle with 10% TDS u/s 52A.
- **PF Corpus + Gratuity Provision** tracking with FY PF statements.
- **F&F Settlement** with auto pro-rata + EL encashment + gratuity + PF.
- **Appraisal** with self-assessment + manager review + 1:1.
- **BEFTN Bulk File** for monthly salary disbursement.
- **GL Posting** directly to [ACC](ACC.md) on payroll close.

---

## 6. User Journeys (Full Workflow)

### Journey A — New Hire Onboarding

**Actors:** HR Manager → IT → Line Manager · **Trigger:** Accepted offer · **Outcome:** Employee fully provisioned.

1. Manager on `/HRM/NewHireOnboarding/Add` → enters personal + employment details → Day-1 Checklist activates.
2. HR Tasks — personal file, docs upload, license verify, offer signed, bank + TIN + PF + gratuity setup.
3. IT Tasks — HMS user created via [RBAC](RBAC.md), email, ID card printed, module access assigned, hardware.
4. Day-1: orientation; [BDI](BDI.md) biometric enrolment syncs to attendance.
5. Onboarding closed; employee appears in `/HRM/EmployeeDirectory`.

### Journey B — Monthly Payroll Run

**Actors:** Payroll Officer → CFO · **Trigger:** End of month · **Outcome:** Salaries paid via BEFTN; GL posted.

1. Officer on `/HRM/PayrollRun` → Step 1 Attendance Lock (cutoff of [BDI](BDI.md) sync).
2. Step 2 Leave Recon against entitlement; Step 3 Components (Basic + HRA + Medical + Conveyance + Special + OT); Step 4 Doctor Honoraria pull.
3. Step 5 Statutory (PF + TDS + Insurance); Step 6 Variance review vs last month.
4. Step 7 CFO Sign-off; Step 8 BEFTN file generated + uploaded to bank portal.
5. Step 9 Payslips generated + emailed; Step 10 GL posting to [ACC](ACC.md) as JV.

### Journey C — Leave Application / Approval

**Actors:** Employee → Line Manager → HR · **Trigger:** Employee applies leave · **Outcome:** Approved or rejected.

1. Employee on `/HRM/LeaveManagement` picks leave type (CL/SL/EL/etc.) + dates + reason → Submit.
2. Line manager approves / rejects; HR auto-notified for Maternity / LWOP.
3. Attendance + payroll reflect approved leave.

### Journey D — Roster Planning (3-shift ward)

**Actors:** Nursing Supervisor · **Trigger:** Weekly roster cycle · **Outcome:** Published roster; nurses notified.

1. Supervisor on `/HRM/RosterPlanner/:dept/:week` → **Auto-Generate** runs constraints.
2. Reviews proposed; tweaks swaps; checks coverage per shift.
3. **Publish** locks roster for week; nurses notified via app/SMS.
4. Deviations (sick / swap request) handled mid-week with re-publish.

### Journey E — Doctor Honoraria Quarterly

**Actors:** HR + CFO · **Trigger:** Quarter-end · **Outcome:** Honoraria paid with 10% TDS.

1. `/HRM/DoctorHonoraria` pulls revenue share from [ACARE](ACARE.md) / [VC](VC.md) / [OTM](OTM.md).
2. Share % applied per doctor contract; gross + TDS 10% u/s 52A + net computed.
3. Top-10 breakdown reviewed; Submit to CFO.
4. Approved → paid via BEFTN; posted to [ACC](ACC.md).

### Journey F — License Compliance Enforcement

**Actors:** HR + Affected Clinician · **Trigger:** BMDC / BMET expiring soon · **Outcome:** Renewed or service-blocked on expiry.

1. `/HRM/LicenseCompliance` auto-reminder at T-90 / T-60 / T-30 / T-15 / T-7.
2. Doctor uploads renewed licence before expiry; HR verifies.
3. If expires without renewal → `/PCARE/Consultation` prescribing auto-blocked; [OTM](OTM.md) case booking blocked.
4. Exception override requires CMO approval with audit log.

### Journey G — Exit & F&F Settlement

**Actors:** Line Manager → HR → CFO · **Trigger:** Resignation / termination · **Outcome:** F&F paid; accounts closed.

1. `/HRM/ExitFnF/Add` → exit reason, last working day → clearance checklist activates.
2. Clearance from IT (email/access closed), Asset (equipment returned), Finance (advances recovered), Medical (PPE returned).
3. F&F computed — pro-rata salary + EL encashment + gratuity + PF + bonus pro-rata.
4. CFO signs; payment disbursed; experience letter issued; records retained per policy.

---

## 7. Related Modules

- [RBAC](RBAC.md) — user provisioning + role grants.
- [BDI](BDI.md) — biometric attendance source of truth.
- [ACARE](ACARE.md) — doctor identity.
- [PCARE](PCARE.md) / [OTM](OTM.md) — license enforcement gates.
- [ACC](ACC.md) — payroll JV posting.
- [FIN](FIN.md) — payroll expense and statutory tax.
- [TD](TD.md) — training compliance.
- [AMS](AMS.md) — assets assigned to employees.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/HRM_Menu_Structure.md](../../HMS.Web/docs/all/HRM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/HRM_Task_List.md](../../HMS.Web/docs/all/HRM_Task_List.md)
- Prototype: [HMS.Web/docs/all/HRM_Prototype.html](../../HMS.Web/docs/all/HRM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#hrm--human-resources--payroll)
