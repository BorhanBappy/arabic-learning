# HMS Module User Manual

Per-module reference pages. Each module page covers:

1. Overview & primary users
2. Menu & submenu tree with routes
3. Permission slugs (DB + C# constants)
4. Roles with access (what each role can do)
5. Key features & typical workflow
6. Related modules & source doc links

> Template: [_TEMPLATE.md](_TEMPLATE.md) — copy when creating a new module page.

---

## Index — 27 Functional Modules + RBAC + Administration

| # | Code | Module | Sidebar Group | Status | Page |
|---|------|--------|---------------|--------|------|
| 0 | — | Administration (ROOT) | *Administration* | 🟢 | *(covered under RBAC)* |
| 1 | RBAC | Role-Based Access Control | *Administration* | 🟡 70% | [RBAC.md](RBAC.md) |
| 2 | ACARE | Ambulatory Care | *Ambulatory Care* | 🟢 95% | [ACARE.md](ACARE.md) |
| 3 | PCARE | Patient Care | *Patient Care* | 🟢 95% | [PCARE.md](PCARE.md) |
| 4 | EMERG | Emergency | *Emergency* | 🟡 | [EMERG.md](EMERG.md) |
| 5 | PAMS | Patient Admission Management | *Patient Admission* | 🟡 | [PAMS.md](PAMS.md) |
| 6 | WBM | Ward & Bed Management | *Ward & Bed Management* | 🟡 | [WBM.md](WBM.md) |
| 7 | DCARE | Day Care | *Day Care* | 🟡 | [DCARE.md](DCARE.md) |
| 8 | OTM | OT Management | *OT Management* | 🟡 | [OTM.md](OTM.md) |
| 9 | RIS | Radiology & Imaging (DICOM) | *Radiology & Imaging* | 🟡 15% | [RIS.md](RIS.md) |
| 10 | LIS | Laboratory | *Laboratory* | 🟡 60% | [LIS.md](LIS.md) |
| 11 | PHAR | Pharmacy | *Pharmacy* | 🟡 5% | [PHAR.md](PHAR.md) |
| 12 | TRANS | Transfusion / Blood Bank | *Transfusion / Blood Bank* | 🟡 | [TRANS.md](TRANS.md) |
| 13 | CSSD | CSSD & Laundry | *CSSD & Laundry* | 🟡 | [CSSD.md](CSSD.md) |
| 14 | HK | Housekeeping | *Housekeeping* | 🟡 | [HK.md](HK.md) |
| 15 | CAFE | Café Management | *Café Management* | 🟡 | [CAFE.md](CAFE.md) |
| 16 | HCK | Health Check | *Health Check* | 🟡 | [HCK.md](HCK.md) |
| 17 | PKGC | Package Counselling | *Package Counselling* | 🟡 | [PKGC.md](PKGC.md) |
| 18 | VC | Video Consultation | *Video Consultation* | 🟡 | [VC.md](VC.md) |
| 19 | CRM | CRM | *CRM* | 🟡 | [CRM.md](CRM.md) |
| 20 | EVENT | Events & Webinars | *Events & Webinars* | 🟡 | [EVENT.md](EVENT.md) |
| 21 | FIN | Finance & Budget | *Finance & Budget* | 🟡 | [FIN.md](FIN.md) |
| 22 | ACC | Accounting | *Accounting* | 🟡 10% | [ACC.md](ACC.md) |
| 23 | HRM | Human Resource Management | *Human Resource Management* | 🟡 10% | [HRM.md](HRM.md) |
| 24 | SCM | Supply Chain | *Supply Chain* | 🟡 5% | [SCM.md](SCM.md) |
| 25 | IMS | Inventory Management | *Inventory Management* | 🟡 5% | [IMS.md](IMS.md) |
| 26 | AMS | Assets Management | *Assets Management* | 🟡 | [AMS.md](AMS.md) |
| 27 | BDI | Biometric & Access Control | *Biometric & Access Control* | 🟡 | [BDI.md](BDI.md) |
| 28 | MC | Monitoring Center | *Monitoring Center* | 🟡 | [MC.md](MC.md) |
| 29 | TD | Training & Development | *Training & Development* | 🟡 | [TD.md](TD.md) |
| 30 | RMC | Referral Management | *Referral Management* | 🟡 | [RMC.md](RMC.md) |
| 31 | QUEUE | Queue Management | *Queue Management* | 🟡 5% | [QUEUE.md](QUEUE.md) |

Legend: 🟢 complete · 🟡 in progress · ⬜ not started

---

## Source of Truth

These pages are hand-authored user manual views. The canonical machine-readable sources are:

- **Menus** — auto-discovered at runtime from controller `[Area("...")]` attributes by [RbacDataSeederService.cs](../../HMS.Rbac/Services/RbacDataSeederService.cs).
- **Permissions (C# constants)** — [HMS.Common/Values/Permissions.cs](../../HMS.Common/Values/Permissions.cs).
- **Permissions (DB slugs) + Role grants** — seeded in `rbac_permissions` + mapped by pattern in `ApplicationDataSeederService.SeedRolePermissionsAsync()`.
- **Roles** — seeded in `ApplicationDataSeederService.SeedRolesAsync()`; full list in [docs/SeedData_Summary.md](../SeedData_Summary.md).
- **Feature lists / menu trees** — per-module `*_Menu_Structure.md` and `*_Feature_List.md` under [HMS.Web/docs/all/](../../HMS.Web/docs/all/) and the consolidated [HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md).

If the code diverges from a page here, the code wins — open the page and update it.
