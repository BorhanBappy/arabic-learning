# HMS Module User Manual

Per-module reference page। প্রতিটা module page যা যা cover করে:

1. Overview ও primary users
2. Route সহ Menu ও submenu tree
3. Permission slug (DB + C# constants)
4. Access আছে যেসব role এর (প্রতিটা role কী করতে পারে)
5. Key feature ও সাধারণ workflow
6. সম্পর্কিত module ও source doc link

> Template: [_TEMPLATE.md](_TEMPLATE.md) — নতুন module page বানানোর সময় কপি করুন।

---

## Index — ২৭টি Functional Module + RBAC + Administration

| # | Code | Module | Sidebar Group | Status | Page |
|---|------|--------|---------------|--------|------|
| 0 | — | Administration (ROOT) | *Administration* | 🟢 | *(RBAC এর অধীনে covered)* |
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

Legend: 🟢 সম্পূর্ণ · 🟡 চলমান · ⬜ শুরু হয়নি

---

## Source of Truth

এই page গুলো হাতে-লেখা user manual view। Canonical machine-readable source গুলো হলো:

- **Menus** — controller এর `[Area("...")]` attribute থেকে runtime এ auto-discovered, [RbacDataSeederService.cs](../../HMS.Rbac/Services/RbacDataSeederService.cs) দিয়ে।
- **Permissions (C# constants)** — [HMS.Common/Values/Permissions.cs](../../HMS.Common/Values/Permissions.cs)।
- **Permissions (DB slugs) + Role grants** — `rbac_permissions` এ seeded + `ApplicationDataSeederService.SeedRolePermissionsAsync()` এ pattern দিয়ে mapped।
- **Roles** — `ApplicationDataSeederService.SeedRolesAsync()` এ seeded; পূর্ণ তালিকা [docs/SeedData_Summary.md](../SeedData_Summary.md) এ।
- **Feature lists / menu trees** — per-module `*_Menu_Structure.md` ও `*_Feature_List.md`, [HMS.Web/docs/all/](../../HMS.Web/docs/all/) এর অধীনে আর consolidated [HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md)।

এখানকার কোনো page থেকে যদি কোড আলাদা হয়, কোড জেতে — page টা খুলে update করুন।
