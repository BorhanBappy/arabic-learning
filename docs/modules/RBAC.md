# RBAC — Role-Based Access Control

**Module code:** `RBAC` (project: [HMS.Rbac/](../../HMS.Rbac/))
**Sidebar group:** *Administration* (ROOT) — RBAC pages live under the root admin menu
**Status:** 🟡 ~70% complete

---

## 1. Overview

RBAC is the **security backbone** of HMS — a self-contained project that owns:

- **Roles** (20 seeded) and Role↔User assignments
- **Permissions** (130+ slugs) and Role↔Permission mappings
- **Menus** (auto-discovered from every controller) and Role↔Menu mappings
- **Operation Log** — audit trail of who changed what in RBAC

Every page in every other module is gated by `[CustomAuthorize]` which consults this system at request-time. Changes to roles/permissions take effect on next login.

Primary users: **SuperAdmin**, **ITAdmin**.

---

## 2. Menu & Submenu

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

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/RbacDashboard` | RBAC Dashboard | Tiles: total users, active roles, pending permission requests, recent logins. |
| `/User` | User list | All application users — search, activate/deactivate, reset password, assign roles. |
| `/User/Add` | User — New | Create a user (username, email, password, initial role assignment). |
| `/User/Edit/{id}` | User — Edit | Change email / roles; separate reset-password + active/inactive actions. |
| `/Role` | Role list | All 20 seeded roles + any custom roles added later. |
| `/Role/Add` | Role — New | Create a custom role (name, description, active flag). |
| `/Permission` | Permission catalog | Read-only list of all 130+ permission slugs registered in the DB. |
| `/PermissionMatrix` | Permission Matrix | **Core admin screen** — grid of Role × Permission with check-boxes; bulk grant/revoke + save. |
| `/Menu` | Menu editor | All discovered menus; edit title/icon/order, toggle IsActive, view parent-child tree. |
| `/Menu/MenuRole/{id}` | Menu → Role mapping | Pick which roles see each menu item. |
| `/OperationLog` | Operation Log | Audit trail of every RBAC mutation: who/what/when/before-after. |
| `/RbacSeed` | RBAC Seed | Admin-only re-run of the RBAC seeder — Sync Menus, Audit Menus, Seed Permissions. |
| `/UatSeed` | UAT Seed (Roles & Users) | One-click button to create the 7 demo test users with canonical role assignments. |
| `/Account/Login` | Login | Sign-in page (cookie or JWT). |
| `/Account/Logout` | Logout | Ends the session and clears the auth cookie. |
| `/Account/Manage` | My Profile | User can change own password, email, 2FA settings. |

---

## 3. Permissions

RBAC-specific permission slugs:

| Slug | Scope |
|------|-------|
| `rbac` | Module root |
| `rbac.role` | Role CRUD |
| `rbac.permission` | Permission catalog |
| `rbac.menu` | Menu editor |
| `user.list` | User list |
| `user.add` | Create user |
| `user.delete` | Delete user — *SuperAdmin only* |
| `role.list` | Role list |
| `role.add` | Create role |
| `role.delete` | Delete role — *SuperAdmin only* |

C# constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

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

## 4. Seeded Roles (20 Total)

Created on app startup by `ApplicationDataSeederService.SeedRolesAsync()` — see [SeedData_Summary.md](../SeedData_Summary.md#a-roles-20-total).

| # | Role | Category | Grants match slugs |
|---|------|----------|--------------------|
| 1 | `SuperAdmin` | Admin | **All** permissions |
| 2 | `Admin` | Admin | All except `user.delete`, `role.delete` |
| 3 | `User` | Admin | `dashboard.access` only |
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

Every role implicitly also has `dashboard.access`.

---

## 5. Permission Slug Conventions

Two parallel naming styles coexist in the codebase:

| Style | Example | Where used |
|-------|---------|-----------|
| **Hierarchical slug** (new) | `acare.registration`, `pcare.consultation` | DB `rbac_permissions` table, pattern-matched role grants |
| **C# constant** (legacy) | `Permissions.Reg.LV`, `Permissions.DReg.C` | `[CustomAuthorize(Permissions...)]` on controllers |

Both resolve through the same `PermissionAuthorizationHandler`. New pages should prefer the hierarchical slug form.

---

## 6. Key Features

- **Auto-discovery of menus** — controllers scanned via reflection at startup, `[Area("...")]` puts them under the right sidebar group.
- **Role → Permission** and **Role → Menu** mappings are pattern-matched by slug, so adding a new `pcare.*` page automatically grants it to Doctor/Nurse.
- **Permission Matrix** screen — grid of Role × Permission with check-boxes to grant/revoke in bulk.
- **Operation Log** — every mutation writes an audit row (who, what, when).
- **Idempotent seeders** — safe to re-run; skip existing records.
- **UAT Seed** page creates 7 ready-made test users (admin, doctor, nurse, frontdesk, billing, labtech, pharmacist).

---

## 7. User Journeys (Full Workflow)

### Journey A — First-time App Setup (fresh DB)

**Actors:** DevOps / First Admin · **Trigger:** App started against empty DB · **Outcome:** RBAC fully seeded, admin can log in.

1. App startup runs `ApplicationDataSeederHostedService` → migrates `ApplicationDbContext` + `RbacDbContext`.
2. `SeedRolesAsync()` inserts the **20 roles**; `SeedDefaultUserAsync()` creates `admin / HMSapp@12345` with SuperAdmin.
3. `SeedRolePermissionsAsync()` pattern-matches slugs → grants each role its slice.
4. `RbacAndApplicationSeederHostedService` then runs `SeedPermissionsAsync()` (130+ slugs) and `SyncMenusAsync()` (reflection discovers 346 controllers → creates menu rows).
5. Admin logs in at `/Account/Login` → sidebar renders from RBAC menu table.
6. Admin optionally opens `/UatSeed` → creates 7 demo test users in one click.

### Journey B — Add a New Custom Role

**Actors:** SuperAdmin · **Trigger:** Hospital needs a role the 20 seeded ones don't cover · **Outcome:** New role with tailored access.

1. SuperAdmin opens `/Role` → **New Role** → name (e.g. `InsuranceOfficer`), description, active ✅ → **Save**.
2. Opens `/PermissionMatrix` → filters by the new role → ticks permissions (`acare.registration`, `acare.opd-billing`, `pcare` read-only, etc.) → **Save**.
3. Opens `/Menu` → for each top-level group relevant to this role, opens the menu item and adds the role to its allowed-role list.
4. Opens `/User/Add` (or edits an existing user) → assigns `InsuranceOfficer` role.
5. That user signs out and back in — sidebar now shows only the granted modules.
6. `/OperationLog` records every step for audit.

### Journey C — Grant a New Permission to Existing Role

**Actors:** SuperAdmin · **Trigger:** "Doctor needs to also see daycare schedule" · **Outcome:** Capability added without touching code.

1. Opens `/PermissionMatrix` → row = `Doctor`, column = `dcare.*` → ticks the desired slugs.
2. **Save** → change is audited to `/OperationLog`.
3. Existing Doctor users see the new sidebar items on next login (cookie refresh).
4. Controllers gated by those slugs immediately allow Doctor through at request-time.

### Journey D — Reset a Forgotten Password

**Actors:** SuperAdmin or Admin · **Trigger:** User calls support · **Outcome:** Temporary password set, forced change on next login.

1. Admin opens `/User` → finds the user → clicks **Reset Password**.
2. Dialog asks for new temp password (or generates random) → **Save**.
3. User next logs in at `/Account/Login` with the temp password → system forces change at `/Account/Manage`.

### Journey E — Deactivate a Leaving Employee

**Actors:** HR + Admin · **Trigger:** Staff exit · **Outcome:** Account disabled, audit retained.

1. Admin opens `/User` → finds the leaver → **Active/Inactive** toggle → Inactive.
2. User can no longer log in; session revoked on next request.
3. Existing audit rows in `/OperationLog` remain — nothing is deleted.
4. If the person returns, Admin simply flips the toggle back (do **not** delete; `user.delete` is SuperAdmin-gated for a reason).

### Journey F — Add a New Controller and Expose it in the Sidebar (developer)

**Actors:** Developer · **Trigger:** New feature page added · **Outcome:** Page appears in the right sidebar group automatically.

1. Developer creates `HMS.Web/Areas/PCARE/Controllers/NewThingController.cs` with `[Area("PCARE")]` and `[CustomAuthorize]`.
2. Adds the corresponding permission slug to the DB (or lets the seeder pattern pick it up on next run).
3. Restarts app → `SyncMenusAsync()` discovers the new controller → inserts a menu row under PCARE group.
4. Optionally, developer opens `/Menu` to set a custom icon / order, or opens `/PermissionMatrix` to fine-tune role grants.
5. Alternatively, admin manually triggers `/RbacSeed` → **Sync Menus** to re-discover without an app restart.

### Journey G — Audit "Who Changed What"

**Actors:** SuperAdmin / Compliance · **Trigger:** Investigation / compliance review · **Outcome:** Full audit trail exported.

1. Opens `/OperationLog` → filters by user / date range / target entity (User, Role, Permission, Menu).
2. Every row shows actor, action (Create/Update/Delete), target, **before** and **after** JSON snapshots, timestamp, IP.
3. Exports to CSV for audit package.

---

## 8. Related Modules

All 27 functional modules — every one is gated by RBAC. See index at [docs/modules/README.md](README.md).

---

## 9. Reference Docs

- Seeder deep-dive: [docs/SeedData_Summary.md](../SeedData_Summary.md)
- Seeder code: [HMS.Rbac/Services/RbacDataSeederService.cs](../../HMS.Rbac/Services/RbacDataSeederService.cs)
- Permission constants: [HMS.Common/Values/Permissions.cs](../../HMS.Common/Values/Permissions.cs)
- Authorization handler: [HMS.Web/Models/IdentityModels/PermissionAuthorizationHandler.cs](../../HMS.Web/Models/IdentityModels/)
