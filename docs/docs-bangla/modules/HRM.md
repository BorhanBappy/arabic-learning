# HRM — Human Resource Management

**Module code:** `HRM`
**Area folder:** [HMS.Web/Areas/HRM/](../../HMS.Web/Areas/HRM/)
**Sidebar group:** *Human Resource Management* · icon `fa fa-users` · order `24`
**Status:** 🟡 ~10% — stub কন্ট্রোলার; Payroll Run ১০-ধাপের stepper সহ prototype লাইভ

---

## 1. সংক্ষিপ্ত বিবরণ

HRM হলো **কর্মী লাইফসাইকেল + payroll সিস্টেম** — নিয়োগ, onboarding, দৈনিক উপস্থিতি ([BDI](BDI.md) biometric sync-এর মাধ্যমে), duty roster, ছুটি, payroll run (১০-ধাপ), payslip, ডাক্তারের honoraria ত্রৈমাসিক সাইকেল, PF/Gratuity/TDS compliance, লাইসেন্স compliance (BMDC / BNMC / BMET), এবং appraisal। উপস্থিতি roster-কে ফিড করে; roster payroll চালায়; payroll [ACC](ACC.md)-তে পোস্ট করে।

প্রধান ব্যবহারকারী: **HRManager**। অন্যান্য সমস্ত মডিউল কর্মী পরিচয়ের জন্য HRM পড়ে ([OTM](OTM.md)-এর surgeon, [ACARE](ACARE.md) / [PCARE](PCARE.md)-এর ডাক্তার, [PAMS](PAMS.md)-এর nurse, ইত্যাদি)।

---

## 2. মেনু ও সাবমেনু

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

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/HRM/HrmDashboard` | Dashboard | ৬টি KPI — Active Workforce, Doctors, Nurses, Attendance Today, Leave Pending, License Expiring। |
| `/HRM/EmployeeDirectory` | Employee Directory | ৪৬৬ জন সক্রিয় workforce; ট্যাব All / Doctors / Nurses / Allied Health / Admin / Inactive। |
| `/HRM/Employee` | Employee master | মূল কর্মী রেকর্ড (পরিচয় প্রয়োজন এমন সব মডিউল ব্যবহার করে)। |
| `/HRM/EmployeeProfile` | Employee Profile | ৭-ট্যাব ৩৬০ ভিউ — Personal / Employment / Documents / Attendance / Payroll / Honoraria / Appraisal। |
| `/HRM/NewHireOnboarding` | Onboarding | Day-1 চেকলিস্ট — HR Tasks + IT & Access; সব ডাউনস্ট্রিম মডিউলে রুট করে। |
| `/HRM/ExitFnF` | Exit & F&F | Clearance + F&F Settlement (pro-rata salary, EL encashment, gratuity, PF, bonus)। CFO সাইন। |
| `/HRM/Attendance` | Daily Attendance | Present / leave / absent; [BDI](BDI.md) থেকে biometric সময়; দেরিতে আসার flag। |
| `/HRM/RosterPlanner` | Roster Planner | ৩-শিফট roster; constraint সহ auto-generate (license, consecutive days, coverage)। Publish সপ্তাহ লক করে। |
| `/HRM/DutyRoaster` | Duty Roaster | প্রতি-বিভাগ duty roaster ইনস্ট্যান্স। |
| `/HRM/LeaveManagement` | Leave Management | ৭টি ছুটির ধরন (CL/SL/EL/Maternity/Paternity/LWOP/Comp); Approve/Reject workflow। |
| `/HRM/LeaveMaster` | Leave Master | ছুটির ধরন + entitlement master। |
| `/HRM/PayrollRun` | Payroll Run | মাসিক ১০-ধাপ সাইকেল — Attendance Lock → Leave Recon → Components → Honoraria → Statutory → Variance → CFO Sign → BEFTN → Payslip → GL Posting। |
| `/HRM/Payslip` | Payslip | প্রতি-কর্মী earnings / deductions / net payable / BEFTN ref; print + email। |
| `/HRM/DoctorFee` | Doctor Fee master | [ACARE](ACARE.md) consult-এর জন্য প্রতি-ডাক্তার fee কাঠামো। |
| `/HRM/DoctorHonoraria` | Doctor Honoraria | ত্রৈমাসিক সাইকেল — revenue-share + TDS 10% u/s 52A। |
| `/HRM/PFGratuity` | PF & Gratuity | PF corpus + মাসিক contribution + gratuity eligibility স্ন্যাপশট। |
| `/HRM/TDSTax` | TDS & Tax | salary + ডাক্তার + vendor WHT-এর উপর মাসিক TDS; NBR slab। |
| `/HRM/LicenseCompliance` | License Compliance | BMDC/BNMC/BMET tracker; auto-reminder T-90/60/30/15/7; মেয়াদ শেষে prescribing auto-block। |
| `/HRM/Appraisal` | Appraisal | ত্রৈমাসিক সাইকেল — self-assessment + manager review + 1:1। |
| `/HRM/HrmReports` | Reports | ১৫টি রিপোর্ট — Headcount, Attendance, Roster, Leave, Payroll, BEFTN, Honoraria, PF, TDS Form 16, License Expiry, Attrition, Calibration, CTC। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `hrm` | Module root |
| `hrm.employee` | Employee + Profile |
| `hrm.payroll` | Payroll Run + Payslip |
| `hrm.leave` | Leave Management |
| `hrm.roster` | Roster Planner + Duty Roaster |

C# constants ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে):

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

## 4. অ্যাক্সেসসহ Roles

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| HRManager | ✅ | ✅ | ✅ | ⛔ | **Primary** — সম্পূর্ণ HR + payroll workflow |

Slug pattern: `hrm`।

---

## 5. মূল বৈশিষ্ট্য

- BEFTN-এর আগে CFO sign-off gate সহ **১০-ধাপের Payroll Run**।
- প্রতিদিন 22:00-এ [BDI](BDI.md) থেকে **Biometric attendance** auto-sync।
- **Constraint-based roster** auto-generator (license, consecutive days, gap, coverage)।
- **License Compliance** — BMDC/BNMC/BMET, auto-reminder সহ এবং **মেয়াদ শেষে prescribing auto-block**।
- **Doctor Honoraria** ত্রৈমাসিক সাইকেল, 10% TDS u/s 52A সহ।
- FY PF statement সহ **PF Corpus + Gratuity Provision** ট্র্যাকিং।
- auto pro-rata + EL encashment + gratuity + PF সহ **F&F Settlement**।
- self-assessment + manager review + 1:1 সহ **Appraisal**।
- মাসিক বেতন বিতরণের জন্য **BEFTN Bulk File**।
- payroll close-এ সরাসরি [ACC](ACC.md)-তে **GL Posting**।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — New Hire Onboarding

**Actors:** HR Manager → IT → Line Manager · **Trigger:** গৃহীত offer · **Outcome:** কর্মী সম্পূর্ণরূপে provisioned।

1. Manager `/HRM/NewHireOnboarding/Add`-এ → personal + employment বিবরণ দেয় → Day-1 Checklist সক্রিয় হয়।
2. HR Tasks — personal file, docs upload, license verify, offer signed, bank + TIN + PF + gratuity setup।
3. IT Tasks — [RBAC](RBAC.md)-এর মাধ্যমে HMS user তৈরি, email, ID card প্রিন্ট, module access অ্যাসাইন, hardware।
4. Day-1: orientation; [BDI](BDI.md) biometric enrolment attendance-এ sync হয়।
5. Onboarding বন্ধ হয়; কর্মী `/HRM/EmployeeDirectory`-তে প্রদর্শিত হয়।

### Journey B — মাসিক Payroll Run

**Actors:** Payroll Officer → CFO · **Trigger:** মাসের শেষ · **Outcome:** BEFTN-এর মাধ্যমে বেতন পরিশোধ; GL পোস্ট।

1. Officer `/HRM/PayrollRun`-এ → Step 1 Attendance Lock ([BDI](BDI.md) sync-এর cutoff)।
2. Step 2 entitlement-এর বিপরীতে Leave Recon; Step 3 Components (Basic + HRA + Medical + Conveyance + Special + OT); Step 4 Doctor Honoraria pull।
3. Step 5 Statutory (PF + TDS + Insurance); Step 6 গত মাসের সাথে Variance review।
4. Step 7 CFO Sign-off; Step 8 BEFTN file তৈরি + bank portal-এ upload।
5. Step 9 Payslip তৈরি + email; Step 10 [ACC](ACC.md)-তে JV হিসেবে GL posting।

### Journey C — Leave আবেদন / অনুমোদন

**Actors:** Employee → Line Manager → HR · **Trigger:** কর্মী ছুটির আবেদন করে · **Outcome:** অনুমোদিত বা প্রত্যাখ্যাত।

1. Employee `/HRM/LeaveManagement`-এ ছুটির ধরন (CL/SL/EL/ইত্যাদি) + তারিখ + কারণ বাছাই করে → Submit।
2. Line manager approve / reject করে; Maternity / LWOP-এর জন্য HR auto-notified।
3. Attendance + payroll অনুমোদিত ছুটি প্রতিফলিত করে।

### Journey D — Roster পরিকল্পনা (৩-শিফট ward)

**Actors:** Nursing Supervisor · **Trigger:** সাপ্তাহিক roster সাইকেল · **Outcome:** প্রকাশিত roster; nurse-দের notify।

1. Supervisor `/HRM/RosterPlanner/:dept/:week`-এ → **Auto-Generate** constraint চালায়।
2. প্রস্তাবিতটি রিভিউ করে; swap tweak করে; প্রতি শিফটে coverage যাচাই করে।
3. **Publish** সপ্তাহের জন্য roster লক করে; app/SMS-এর মাধ্যমে nurse-দের notify।
4. Deviation (sick / swap request) সপ্তাহের মাঝে re-publish দিয়ে সামলানো হয়।

### Journey E — Doctor Honoraria ত্রৈমাসিক

**Actors:** HR + CFO · **Trigger:** কোয়ার্টার-শেষ · **Outcome:** 10% TDS সহ honoraria পরিশোধ।

1. `/HRM/DoctorHonoraria` [ACARE](ACARE.md) / [VC](VC.md) / [OTM](OTM.md) থেকে revenue share টেনে আনে।
2. প্রতি ডাক্তার contract অনুযায়ী Share % প্রয়োগ; gross + TDS 10% u/s 52A + net গণনা।
3. Top-10 breakdown রিভিউ; CFO-তে Submit।
4. অনুমোদিত → BEFTN-এর মাধ্যমে পরিশোধ; [ACC](ACC.md)-তে পোস্ট।

### Journey F — License Compliance প্রয়োগ

**Actors:** HR + Affected Clinician · **Trigger:** BMDC / BMET শীঘ্রই মেয়াদোত্তীর্ণ হচ্ছে · **Outcome:** নবায়ন বা মেয়াদ শেষে সেবা-অবরুদ্ধ।

1. `/HRM/LicenseCompliance` T-90 / T-60 / T-30 / T-15 / T-7-এ auto-reminder।
2. ডাক্তার মেয়াদের আগে নবায়িত licence upload করে; HR verify করে।
3. যদি নবায়ন ছাড়াই মেয়াদ শেষ হয় → `/PCARE/Consultation` prescribing auto-blocked; [OTM](OTM.md) case booking অবরুদ্ধ।
4. Exception override-এর জন্য audit log সহ CMO অনুমোদন লাগে।

### Journey G — Exit & F&F Settlement

**Actors:** Line Manager → HR → CFO · **Trigger:** পদত্যাগ / termination · **Outcome:** F&F পরিশোধ; অ্যাকাউন্ট বন্ধ।

1. `/HRM/ExitFnF/Add` → exit reason, শেষ কর্মদিবস → clearance checklist সক্রিয় হয়।
2. IT (email/access বন্ধ), Asset (equipment ফেরত), Finance (advance আদায়), Medical (PPE ফেরত) থেকে clearance।
3. F&F গণনা — pro-rata salary + EL encashment + gratuity + PF + bonus pro-rata।
4. CFO সাইন করে; payment বিতরণ; experience letter ইস্যু; নীতি অনুযায়ী রেকর্ড সংরক্ষণ।

---

## 7. সম্পর্কিত মডিউল

- [RBAC](RBAC.md) — user provisioning + role grant।
- [BDI](BDI.md) — biometric attendance-এর source of truth।
- [ACARE](ACARE.md) — ডাক্তার পরিচয়।
- [PCARE](PCARE.md) / [OTM](OTM.md) — license enforcement gate।
- [ACC](ACC.md) — payroll JV posting।
- [FIN](FIN.md) — payroll expense এবং statutory tax।
- [TD](TD.md) — training compliance।
- [AMS](AMS.md) — কর্মীদের অ্যাসাইন করা asset।

---

## 8. রেফারেন্স ডকুমেন্ট

- Menu structure: [HMS.Web/docs/all/HRM_Menu_Structure.md](../../HMS.Web/docs/all/HRM_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/HRM_Task_List.md](../../HMS.Web/docs/all/HRM_Task_List.md)
- Prototype: [HMS.Web/docs/all/HRM_Prototype.html](../../HMS.Web/docs/all/HRM_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#hrm--human-resources--payroll)
