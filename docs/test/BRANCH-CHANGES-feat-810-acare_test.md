# Branch Change Log — `feat/810-acare_test`

Base branch: `dev2` (merge-base `9121e9e9`). Written 2026-07-21.

Purpose: every feature on this branch mapped to its commits and files, so any single
feature can be reverted later without hunting through the diff.

**Total:** 13 commits, 209 files, ~76k insertions / ~46k deletions (mostly the EF
snapshot + migration designer files).

---

## Commit list (oldest → newest)

| SHA | Date | Message | Feature group |
|---|---|---|---|
| `fd41bb01` | 2026-07-16 | Add SVC area support | 1 — SVC module |
| `92b88822` | 2026-07-16 | remove last commit (drops first migration) | 1 — SVC module |
| `535a2e18` | 2026-07-16 | Merge origin/dev2 (merge commit) | — |
| `9562834f` | 2026-07-16 | change table name (final migration) | 1 — SVC module |
| `e3ff3878` | — | Merge PR #809 `feat/798-acareparefixed` (merge commit) | 2 |
| `81f046e1` | 2026-07-19 | changes carea and pcare (DepartmentSeed) | 2 — ACARE/PCARE |
| `d23c6e96` | 2026-07-19 | acare/pcare logic, prescription list | 2 — ACARE/PCARE |
| `18c5195f` | 2026-07-20 | Doctor room from duty roster, appointment time fix | 3 — Roster→Room |
| `f33352b9` | 2026-07-20 | roster seed add | 4 — Roster RBAC |
| `5e5cac55` | 2026-07-21 | Nurse role permissions + ER patient search | 5 — ER nurse |
| `cebbf0e2` | 2026-07-21 | Remove user manual from repo | 6 — Manuals |
| `54ec3723` | 2026-07-21 | Leave management message wording | 7 — MyDuty text |
| `6c735bd8` | 2026-07-21 | "one invoice for OT PAMS AND EMergency" — **content is only the new ACARE user manual** (`docs/UserManual/Acare/`) | 6 — Manuals |
| `ee554b0c` | 2026-07-21 | One Invoice Path add (episode pay-block) | 8 — One Invoice |

---

## Feature 1 — SVC area: Services & Pricing module

**Commits:** `fd41bb01`, `92b88822`, `9562834f` (must be treated as one unit)

**What it does:** Moves MedicalService, MedicalServiceCategory, ServiceGroup(+Item)
out of PCARE into a new **SVC** area (entities, repositories, UoWs, services,
controllers, views). Adds the effective-dated fee engine:

- New entity `HMS.Entities/Areas/SVC/MedicalServiceFee.cs` + `EnumMedicalServiceFeeStatus`
- New table `svc_medical_service_fees`; old tables **renamed** (data preserved):
  `pcare_medical_services → svc_medical_services`,
  `pcare_medical_service_categories → svc_medical_service_categories`,
  `ServiceGroups → svc_service_groups`, `ServiceGroupItems → svc_service_group_items`
- Migration: `20260716031116_AddSvcTablePrefixAndMedicalServiceFee`
- New hosted service `HMS.Web/Core/MedicalServiceFeePromotionHostedService.cs`
  (promotes scheduled fees to current), registered in `Startup.cs`
- New pages: SVC MedicalService `FeeHistory`, `FeeSchedule`, `Scheduled` views
- Deleted: `HMS.Repository/Areas/PCARE/MedicalServiceRepository.cs`,
  `HMS.Web/Areas/PCARE/Models/MedicalServiceModel.cs`,
  `HMS.Web/Areas/PCARE/Views/MedicalService/Add.cshtml`
- ~90 consumer files (ACARE/EMERG/OTM/PAMS/LIS/FIN/ACC/WBM/ROUTING) had their
  `using HMS.Entities.Areas.PCARE` / namespaces retargeted to `...SVC` —
  mechanical namespace edits only

**Revert difficulty: HIGH — do not revert commits in isolation.** Every later
commit builds on the SVC namespaces, and the DB tables were renamed.
To roll back:
1. DB first (run personally): `dotnet ef database update <migration-before-20260716031116>`
   then `dotnet ef migrations remove`. Note repo has future-dated migrations —
   never a bare `database update` without the target name.
2. Then revert the three commits together:
   `git revert --no-commit 9562834f 92b88822 fd41bb01` and resolve conflicts
   (expect many — see "Shared files" below).
   Realistically, reverting this feature after the later commits means a manual
   back-port, not a clean `git revert`.

---

## Feature 2 — ACARE/PCARE prescription list + lab history (PR #809, author eilishere)

**Commits:** `81f046e1`, `d23c6e96` (merged via `e3ff3878`)

**What it does:**
- Prescription list/print rework: `PCARE/Models/PrescriptionModel.cs` (+332),
  `Prescription/PatientChart.cshtml`, `Print.cshtml`, `LabPrint.cshtml`,
  `_PatientSectionHistory.cshtml` heavily reworked
- **New** patient lab history: `PCARE/Models/PatientLabHistoryVm.cs`,
  `Prescription/_PatientLabHistory.cshtml`
- LIS lab-result attachments: new `ILabResultAttachmentRepository` methods,
  `LabResultController.cs` (+49), `LabResultEntryVM.cs` rework
- `Appointment` entity change (`HMS.Entities/Areas/ACARE/Appointment.cs`)
- New hospital-config keys (`HospitalConfigKeys.cs`, `HospitalConfigService.cs`,
  `HospitalConfigModel.cs`)
- ACARE seed rework: `SeedController.cs`, `SeedModel.cs`, new
  `Seed/DepartmentSeed.cs`; DoctorRegistration/Add + DoctorAppointment views
- Many view headers touched (4-line changes) across PCARE/ACARE dashboards

**Revert:** `git revert --no-commit d23c6e96 81f046e1` (also re-revert `e3ff3878`
if reverting the merge instead: `git revert -m 1 e3ff3878`). Conflicts expected in
DoctorAppointment views/model (Feature 3 edits them after) and `usermanual/`
(deleted later by `cebbf0e2`). No migration involved.

---

## Feature 3 — Doctor room from duty roster + appointment time fix + NurseStationMap

**Commit:** `18c5195f`

**What it does:**
- **New** `HMS.Services/Areas/ACARE/DoctorLocationService.cs` + contract —
  resolves a doctor's room for a date/time from the HRM duty roster
- DoctorAppointment + DoctorSchedule repo/service/controller/model/view rework
  (appointment time handling fix)
- **New** WBM Nurse Station Map page: `NurseStationMapController.cs`,
  `NurseStationMapModel.cs`, `Views/NurseStationMap/Index.cshtml`, plus
  `BedMapModel.cs`, `BedAllocationModel.cs`, `FacilitySeederService.cs`,
  `WbmSeed` updates
- `Startup.cs` DI registration for the new service

**Revert:** `git revert 18c5195f`. Conflicts likely in
`RbacDataSeederService.cs`, `DutyRoster`/`MyDuty` files (Feature 4/7 touch them
later) and `DoctorAppointment/Add.cshtml` (Feature 2 earlier). No migration.

---

## Feature 4 — Roster role-permission seed (role-driven roster pages)

**Commit:** `f33352b9`

**What it does:**
- **New** `HMS.Rbac/Services/RosterRolePermissions.cs` and
  `HMS.Web/Areas/HRM/Models/RosterRoleScope.cs`
- Auto-synced `hrm.duty-roster.role.*` permissions; strict scope + admin bypass;
  NurseAdmin/DoctorAdmin demo roles; ER room auto-select from roster
- Touches `RbacDataSeederService.cs`, `ApplicationRoleModel.cs`,
  `ApplicationDataSeederService.cs`, RosterPlanner/DutyRoster pages,
  `PCARE ConsultationController.cs`

**Revert:** `git revert f33352b9`. Expect conflicts in `RbacDataSeederService.cs`
and `ApplicationDataSeederService.cs` (Feature 5 edits them next). Old
`hrm.duty-roster.role.*` permission rows stay in DB but the dev DB is recreated
freely, so no cleanup step needed.

---

## Feature 5 — Nurse role permissions + ER patient search

**Commit:** `5e5cac55`

**What it does:**
- Nurse role permission seed additions (`RbacDataSeederService.cs`,
  `ApplicationDataSeederService.cs`)
- ER patient search on Quick Entry / arrival queue:
  `InitialTreatmentController.cs` (+7), `InitialTreatmentModel.cs` (+29),
  `PatientArrivalController.cs` (+13), `InitialTreatment/Index.cshtml`,
  `PatientArrival/Index.cshtml`

**Revert:** `git revert 5e5cac55` — clean, self-contained, no migration.

---

## Feature 6 — User-manual relocation

**Commits:** `cebbf0e2` (delete `usermanual/` from repo — content lives in the
schema-viewer app), `6c735bd8` (adds bilingual `docs/UserManual/Acare/bn.md` + `en.md`;
commit message mentions "one invoice" but only these docs are in it)

**Revert:** `git revert 6c735bd8 cebbf0e2`. Docs only — zero code risk.

---

## Feature 7 — Leave management message wording

**Commit:** `54ec3723` — one file, `HRM/Views/MyDuty/Index.cshtml` text change.

**Revert:** `git revert 54ec3723` — trivial.

---

## Feature 8 — One Invoice pay-block (EMERG→OT→Admission single bill)

**Commit:** `ee554b0c`

**What it does:**
- `ACARE/Controllers/InvoiceController.cs` (+10): if the ER arrival invoice has
  `PatientAdmissionId`, the ER cashier form redirects to the Admission settle
  instead of loading
- `ACARE/Models/InvoiceModel.cs` (+16): `SettleEmergencyInvoiceAsync` re-reads
  the invoice from DB and **throws** if it's linked to an admission —
  mid-episode ER settle is blocked; whole episode collects once at PAMS
  discharge settle. Un-admitted arrivals still settle at ER
- `EMERG/EdDispositionModel.cs` + `EdDisposition/Index.cshtml`: large rework
  supporting the same one-invoice path on the disposition side

**Revert:** `git revert ee554b0c` — top of branch, reverts cleanly. Restores
per-arrival ER settle even when admitted (double-collection risk returns).

---

## Shared files — why revert order matters

Revert **newest first** (`ee554b0c` → … → `fd41bb01`). These files are touched by
multiple features and will conflict if you revert out of order:

- `HMS.Rbac/Services/RbacDataSeederService.cs` — Features 1, 3, 4, 5
- `HMS.Web/Services/ApplicationDataSeederService.cs` — Features 4, 5
- `DoctorAppointment` model/controller/views — Features 1, 2, 3
- `HMS.Web/Areas/EMERG/Models/InitialTreatmentModel.cs` — Features 1, 5
- `EMERG EdDisposition` model/view — Feature 8 (rework sits on Feature 1 namespaces)
- `HMS.Web/Startup.cs` — Features 1, 3
- `FacilitySeederService.cs` — Features 1 (`9562834f`), 3
- `Migrations/ApplicationDbContextModelSnapshot.cs` — Feature 1 only; never
  hand-edit, regenerate via `dotnet ef`

**Only Feature 1 (SVC) has a database migration.** Everything else is
code/seed-only and reverts with plain `git revert` (dev DB is recreated freely,
so leftover seeded rows are not a concern).
