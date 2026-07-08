# RBAC — Role-Based Access Control

**Module code:** `RBAC` (প্রজেক্ট: [HMS.Rbac/](../../HMS.Rbac/))
**Sidebar group:** *Administration* (ROOT) — RBAC পেজগুলো রুট অ্যাডমিন মেনুর অধীনে থাকে
**Status:** 🟡 ~70% সম্পন্ন

---

## 1. সংক্ষিপ্ত বিবরণ

RBAC হলো HMS-এর **নিরাপত্তার মূল কাঠামো** — একটি স্বয়ংসম্পূর্ণ প্রজেক্ট যা নিয়ন্ত্রণ করে:

- **Roles** (২০টি সিড করা) এবং Role↔User অ্যাসাইনমেন্ট
- **Permissions** (১৩০+ slug) এবং Role↔Permission ম্যাপিং
- **Menus** (প্রতিটি কন্ট্রোলার থেকে স্বয়ংক্রিয়ভাবে আবিষ্কৃত) এবং Role↔Menu ম্যাপিং
- **Operation Log** — RBAC-এ কে কী পরিবর্তন করেছে তার অডিট ট্রেইল

প্রতিটি অন্য মডিউলের প্রতিটি পেজ `[CustomAuthorize]` দ্বারা সুরক্ষিত থাকে, যা রিকোয়েস্ট-টাইমে এই সিস্টেম যাচাই করে। roles/permissions-এ পরিবর্তন পরবর্তী লগইনে কার্যকর হয়।

প্রধান ব্যবহারকারী: **SuperAdmin**, **ITAdmin**।

---

## 2. মেনু ও সাবমেনু

```
Administration (ROOT)
├── RBAC Dashboard                    → /RbacDashboard
├── User                              → /User
├── Role                              → /Role
├── Permission                        → /Permission
├── Permission Matrix                 → /PermissionMatrix
├── Menu                              → /Menu
├── Operation Log                     → /OperationLog
├── RBAC Seed                         → /RbacSeed
└── UAT Seed (Roles & Users)          → /UatSeed
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/RbacDashboard` | RBAC Dashboard | টাইলস: মোট ইউজার, সক্রিয় role, পেন্ডিং permission রিকোয়েস্ট, সাম্প্রতিক লগইন। |
| `/User` | User list | সমস্ত অ্যাপ্লিকেশন ইউজার — সার্চ, activate/deactivate, রিসেট পাসওয়ার্ড, role অ্যাসাইন। |
| `/User/Add` | User — New | একটি ইউজার তৈরি (username, email, password, প্রাথমিক role অ্যাসাইনমেন্ট)। |
| `/User/Edit/{id}` | User — Edit | email / roles পরিবর্তন; আলাদা রিসেট-পাসওয়ার্ড + active/inactive অ্যাকশন। |
| `/Role` | Role list | ২০টি সিড করা role + পরে যোগ করা যেকোনো কাস্টম role। |
| `/Role/Add` | Role — New | একটি কাস্টম role তৈরি (name, description, active flag)। |
| `/Permission` | Permission catalog | DB-তে নিবন্ধিত সমস্ত ১৩০+ permission slug-এর রিড-অনলি তালিকা। |
| `/PermissionMatrix` | Permission Matrix | **মূল অ্যাডমিন স্ক্রিন** — চেক-বক্সসহ Role × Permission গ্রিড; বাল্ক grant/revoke + save। |
| `/Menu` | Menu editor | সমস্ত আবিষ্কৃত মেনু; title/icon/order এডিট, IsActive টগল, parent-child ট্রি দেখুন। |
| `/Menu/MenuRole/{id}` | Menu → Role mapping | কোন role কোন মেনু আইটেম দেখবে তা বাছাই। |
| `/OperationLog` | Operation Log | প্রতিটি RBAC মিউটেশনের অডিট ট্রেইল: who/what/when/before-after। |
| `/RbacSeed` | RBAC Seed | কেবল অ্যাডমিন-এর জন্য RBAC seeder পুনরায় চালানো — Sync Menus, Audit Menus, Seed Permissions। |
| `/UatSeed` | UAT Seed (Roles & Users) | ক্যানোনিকাল role অ্যাসাইনমেন্টসহ ৭টি ডেমো টেস্ট ইউজার তৈরির এক-ক্লিক বাটন। |
| `/Account/Login` | Login | সাইন-ইন পেজ (cookie বা JWT)। |
| `/Account/Logout` | Logout | সেশন শেষ করে auth cookie মুছে ফেলে। |
| `/Account/Manage` | My Profile | ইউজার নিজের password, email, 2FA সেটিংস পরিবর্তন করতে পারে। |

---

## 3. Permissions

RBAC-নির্দিষ্ট permission slug:

| Slug | Scope |
|------|-------|
| `rbac` | Module root |
| `rbac.role` | Role CRUD |
| `rbac.permission` | Permission catalog |
| `rbac.menu` | Menu editor |
| `user.list` | User list |
| `user.add` | Create user |
| `user.delete` | Delete user — *শুধুমাত্র SuperAdmin* |
| `role.list` | Role list |
| `role.add` | Create role |
| `role.delete` | Delete role — *শুধুমাত্র SuperAdmin* |

C# constants ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে):

| C# constant | Slug |
|-------------|------|
| `Permissions.SuperAdmin` | `Permissions.SuperAdmin` |
| `Permissions.Users.ListView` | `Permissions.USR.LV` |
| `Permissions.Users.AddEdit` | `Permissions.USR.C` |
| `Permissions.Users.Delete` | `Permissions.USR.D` |
| `Permissions.Users.ResetPassword` | `Permissions.USR.RP` |
| `Permissions.Users.ActiveInactive` | `Permissions.USR.AI` |
| `Permissions.UserRoles.ListView` | `Permissions.UR.LV` |
| `Permissions.UserRoles.AddEdit` | `Permissions.UR.C` |
| `Permissions.UserRoles.Delete` | `Permissions.UR.D` |
| `Permissions.UserRoles.ActiveInactive` | `Permissions.UR.AI` |
| `Permissions.Settings.PermissionConfiguration` | `Permissions.Conf.ApplicationPermission` |

---

## 4. সিড করা Roles (মোট ২০টি)

অ্যাপ স্টার্টআপে `ApplicationDataSeederService.SeedRolesAsync()` দ্বারা তৈরি — দেখুন [SeedData_Summary.md](../SeedData_Summary.md#a-roles-20-total)।

| # | Role | Category | যেসব slug-এর সাথে grant মেলে |
|---|------|----------|--------------------|
| 1 | `SuperAdmin` | Admin | **সব** permission |
| 2 | `Admin` | Admin | `user.delete`, `role.delete` বাদে সব |
| 3 | `User` | Admin | শুধু `dashboard.access` |
| 4 | `Doctor` | Clinical | `pcare`, `prescription`, `patient`, `vc` |
| 5 | `Nurse` | Clinical | `pcare`, `patient` |
| 6 | `WardNurse` | Clinical | `wbm`, `pams`, `pcare`, `patient` |
| 7 | `EmergencyStaff` | Clinical | `emerg`, `pcare`, `acare`, `patient` |
| 8 | `LabTechnician` | Diagnostic | `lis`, `lab` |
| 9 | `RadiologyTechnician` | Diagnostic | `ris`, `rad` |
| 10 | `BloodBankTechnician` | Diagnostic | `trans`, `blood` |
| 11 | `Pharmacist` | Diagnostic | `phar` |
| 12 | `CssdTechnician` | Diagnostic | `cssd` |
| 13 | `Receptionist` | Front-office | `acare`, `registration` |
| 14 | `Counsellor` | Front-office | `pkgc`, `crm` |
| 15 | `QueueOperator` | Front-office | `queue` |
| 16 | `Accountant` | Finance | `acc`, `fin` |
| 17 | `HRManager` | Operations | `hrm` |
| 18 | `InventoryManager` | Operations | `ims`, `scm`, `ams` |
| 19 | `HousekeepingSupervisor` | Operations | `hk` |
| 20 | `ITAdmin` | Operations | `mc`, `bdi`, `ams` |

প্রতিটি role-এর অন্তর্নিহিতভাবে `dashboard.access`-ও থাকে।

---

## 5. Permission Slug কনভেনশন

কোডবেসে দুটি সমান্তরাল নামকরণ শৈলী একসাথে বিদ্যমান:

| শৈলী | উদাহরণ | কোথায় ব্যবহৃত |
|-------|---------|-----------|
| **Hierarchical slug** (নতুন) | `acare.registration`, `pcare.consultation` | DB `rbac_permissions` টেবিল, প্যাটার্ন-ম্যাচড role grant |
| **C# constant** (লিগ্যাসি) | `Permissions.Reg.LV`, `Permissions.DReg.C` | কন্ট্রোলারে `[CustomAuthorize(Permissions...)]` |

উভয়ই একই `PermissionAuthorizationHandler`-এর মাধ্যমে রিজলভ হয়। নতুন পেজগুলোর জন্য hierarchical slug ফর্ম-ই পছন্দনীয়।

---

## 6. মূল বৈশিষ্ট্য

- **মেনুর স্বয়ংক্রিয় আবিষ্কার** — স্টার্টআপে reflection দিয়ে কন্ট্রোলার স্ক্যান করা হয়, `[Area("...")]` তাদের সঠিক sidebar group-এর অধীনে রাখে।
- **Role → Permission** এবং **Role → Menu** ম্যাপিং slug অনুযায়ী প্যাটার্ন-ম্যাচড, তাই একটি নতুন `pcare.*` পেজ যোগ করলে তা স্বয়ংক্রিয়ভাবে Doctor/Nurse-কে grant হয়।
- **Permission Matrix** স্ক্রিন — বাল্কে grant/revoke করার জন্য চেক-বক্সসহ Role × Permission গ্রিড।
- **Operation Log** — প্রতিটি মিউটেশন একটি অডিট রো লেখে (who, what, when)।
- **Idempotent seeder** — পুনরায় চালানো নিরাপদ; বিদ্যমান রেকর্ড এড়িয়ে যায়।
- **UAT Seed** পেজ ৭টি রেডিমেড টেস্ট ইউজার তৈরি করে (admin, doctor, nurse, frontdesk, billing, labtech, pharmacist)।

---

## 7. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — প্রথমবার অ্যাপ সেটআপ (fresh DB)

**Actors:** DevOps / First Admin · **Trigger:** খালি DB-এর বিপরীতে অ্যাপ চালু · **Outcome:** RBAC সম্পূর্ণ সিড করা, অ্যাডমিন লগইন করতে পারে।

1. অ্যাপ স্টার্টআপ `ApplicationDataSeederHostedService` চালায় → `ApplicationDbContext` + `RbacDbContext` মাইগ্রেট করে।
2. `SeedRolesAsync()` **২০টি role** ইনসার্ট করে; `SeedDefaultUserAsync()` SuperAdmin দিয়ে `admin / HMSapp@12345` তৈরি করে।
3. `SeedRolePermissionsAsync()` slug প্যাটার্ন-ম্যাচ করে → প্রতিটি role-কে তার অংশ grant করে।
4. এরপর `RbacAndApplicationSeederHostedService` `SeedPermissionsAsync()` (১৩০+ slug) এবং `SyncMenusAsync()` (reflection ৩৪৬টি কন্ট্রোলার আবিষ্কার করে → মেনু রো তৈরি করে) চালায়।
5. অ্যাডমিন `/Account/Login`-এ লগইন করে → RBAC মেনু টেবিল থেকে sidebar রেন্ডার হয়।
6. অ্যাডমিন ঐচ্ছিকভাবে `/UatSeed` খোলে → এক ক্লিকে ৭টি ডেমো টেস্ট ইউজার তৈরি করে।

### Journey B — একটি নতুন কাস্টম Role যোগ করা

**Actors:** SuperAdmin · **Trigger:** হাসপাতালের এমন একটি role দরকার যা ২০টি সিড করা role কভার করে না · **Outcome:** নির্দিষ্ট অ্যাক্সেসসহ নতুন role।

1. SuperAdmin `/Role` খোলে → **New Role** → name (যেমন `InsuranceOfficer`), description, active ✅ → **Save**।
2. `/PermissionMatrix` খোলে → নতুন role দিয়ে ফিল্টার করে → permission টিক দেয় (`acare.registration`, `acare.opd-billing`, `pcare` রিড-অনলি, ইত্যাদি) → **Save**।
3. `/Menu` খোলে → এই role-এর জন্য প্রাসঙ্গিক প্রতিটি top-level group-এর জন্য মেনু আইটেম খুলে তার allowed-role তালিকায় role যোগ করে।
4. `/User/Add` খোলে (বা একটি বিদ্যমান ইউজার এডিট করে) → `InsuranceOfficer` role অ্যাসাইন করে।
5. সেই ইউজার সাইন আউট করে আবার সাইন ইন করে — sidebar এখন কেবল grant করা মডিউলগুলো দেখায়।
6. `/OperationLog` অডিটের জন্য প্রতিটি ধাপ রেকর্ড করে।

### Journey C — বিদ্যমান Role-কে একটি নতুন Permission Grant করা

**Actors:** SuperAdmin · **Trigger:** "Doctor-এর daycare schedule-ও দেখা দরকার" · **Outcome:** কোড না ছুঁয়ে সক্ষমতা যোগ।

1. `/PermissionMatrix` খোলে → রো = `Doctor`, কলাম = `dcare.*` → কাঙ্ক্ষিত slug টিক দেয়।
2. **Save** → পরিবর্তন `/OperationLog`-এ অডিট হয়।
3. বিদ্যমান Doctor ইউজাররা পরবর্তী লগইনে নতুন sidebar আইটেম দেখে (cookie রিফ্রেশ)।
4. সেই slug দ্বারা সুরক্ষিত কন্ট্রোলার রিকোয়েস্ট-টাইমে তৎক্ষণাৎ Doctor-কে অনুমতি দেয়।

### Journey D — একটি ভুলে যাওয়া Password রিসেট করা

**Actors:** SuperAdmin বা Admin · **Trigger:** ইউজার সাপোর্টে কল করে · **Outcome:** সাময়িক পাসওয়ার্ড সেট, পরবর্তী লগইনে বাধ্যতামূলক পরিবর্তন।

1. অ্যাডমিন `/User` খোলে → ইউজার খুঁজে পায় → **Reset Password** ক্লিক করে।
2. ডায়ালগ নতুন temp password চায় (বা র‍্যান্ডম জেনারেট করে) → **Save**।
3. ইউজার পরবর্তীতে `/Account/Login`-এ temp password দিয়ে লগইন করে → সিস্টেম `/Account/Manage`-এ পরিবর্তন বাধ্য করে।

### Journey E — একজন চলে যাওয়া কর্মীকে Deactivate করা

**Actors:** HR + Admin · **Trigger:** কর্মী প্রস্থান · **Outcome:** অ্যাকাউন্ট নিষ্ক্রিয়, অডিট সংরক্ষিত।

1. অ্যাডমিন `/User` খোলে → চলে যাওয়া ব্যক্তিকে খুঁজে পায় → **Active/Inactive** টগল → Inactive।
2. ইউজার আর লগইন করতে পারে না; পরবর্তী রিকোয়েস্টে সেশন বাতিল হয়।
3. `/OperationLog`-এ বিদ্যমান অডিট রো থেকে যায় — কিছুই মুছে ফেলা হয় না।
4. যদি ব্যক্তি ফিরে আসে, অ্যাডমিন কেবল টগল আবার উল্টে দেয় (মুছবেন **না**; `user.delete` একটি কারণেই SuperAdmin-gated)।

### Journey F — একটি নতুন Controller যোগ করা এবং Sidebar-এ প্রকাশ করা (ডেভেলপার)

**Actors:** Developer · **Trigger:** নতুন ফিচার পেজ যোগ করা হলো · **Outcome:** পেজ স্বয়ংক্রিয়ভাবে সঠিক sidebar group-এ প্রদর্শিত হয়।

1. ডেভেলপার `[Area("PCARE")]` ও `[CustomAuthorize]` সহ `HMS.Web/Areas/PCARE/Controllers/NewThingController.cs` তৈরি করে।
2. সংশ্লিষ্ট permission slug DB-তে যোগ করে (বা পরবর্তী রানে seeder প্যাটার্নকে তা তুলে নিতে দেয়)।
3. অ্যাপ রিস্টার্ট করে → `SyncMenusAsync()` নতুন কন্ট্রোলার আবিষ্কার করে → PCARE group-এর অধীনে একটি মেনু রো ইনসার্ট করে।
4. ঐচ্ছিকভাবে, ডেভেলপার একটি কাস্টম icon / order সেট করতে `/Menu` খোলে, অথবা role grant ফাইন-টিউন করতে `/PermissionMatrix` খোলে।
5. বিকল্পভাবে, অ্যাডমিন অ্যাপ রিস্টার্ট ছাড়াই পুনরায় আবিষ্কারের জন্য ম্যানুয়ালি `/RbacSeed` → **Sync Menus** ট্রিগার করে।

### Journey G — অডিট "কে কী পরিবর্তন করেছে"

**Actors:** SuperAdmin / Compliance · **Trigger:** তদন্ত / compliance রিভিউ · **Outcome:** সম্পূর্ণ অডিট ট্রেইল এক্সপোর্ট।

1. `/OperationLog` খোলে → user / date range / target entity (User, Role, Permission, Menu) দিয়ে ফিল্টার করে।
2. প্রতিটি রো দেখায় actor, action (Create/Update/Delete), target, **before** এবং **after** JSON স্ন্যাপশট, timestamp, IP।
3. অডিট প্যাকেজের জন্য CSV-তে এক্সপোর্ট করে।

---

## 8. সম্পর্কিত মডিউল

সমস্ত ২৭টি ফাংশনাল মডিউল — প্রতিটিই RBAC দ্বারা সুরক্ষিত। ইনডেক্স দেখুন [docs/modules/README.md](README.md)-এ।

---

## 9. রেফারেন্স ডকুমেন্ট

- Seeder deep-dive: [docs/SeedData_Summary.md](../SeedData_Summary.md)
- Seeder code: [HMS.Rbac/Services/RbacDataSeederService.cs](../../HMS.Rbac/Services/RbacDataSeederService.cs)
- Permission constants: [HMS.Common/Values/Permissions.cs](../../HMS.Common/Values/Permissions.cs)
- Authorization handler: [HMS.Web/Models/IdentityModels/PermissionAuthorizationHandler.cs](../../HMS.Web/Models/IdentityModels/)
