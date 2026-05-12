# Admission ↔ Lab Test Linkage

**Status:** Dummy data in place. Real linkage pending the LIS branch.
**Owner page:** `/PAMS/ActiveAdmission?admissionId=<id>` — the "Lab Orders" card on the right column.

This document is the **single source of truth** for swapping the dummy lab data on the Active Admission page with real LIS data, and for letting the EMERG module order labs the same way. It lists every table involved — and what changes (if any) each one needs.

---

## 1. Where the dummy data lives today

| # | File | What it does |
|---|------|--------------|
| 1 | [HMS.Web/Areas/PAMS/Controllers/ActiveAdmissionController.cs](../../../HMS.Web/Areas/PAMS/Controllers/ActiveAdmissionController.cs) | `BuildDummyLabOrders()` (lines 91–109) and `BuildDummyLabSamples()` (lines 111–125) generate fake rows seeded from the `admissionId`. Called from `Index()` at lines 68–69. |
| 2 | [HMS.Web/Areas/PAMS/Models/PamsWorkflowModels.cs](../../../HMS.Web/Areas/PAMS/Models/PamsWorkflowModels.cs) | Local view-model types `LabOrderRow` (lines 86–91) and `LabSampleRow` (lines 93–97). Intentionally decoupled from `HMS.Entities.Areas.LIS` so a property rename there cannot break this page. |
| 3 | [HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml](../../../HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml) | Lines 93–121 render the "Lab Orders" card. Iterates `Model.LabOrders` and shows `Model.Samples.Count`. The "Order Lab" button at line 51 already deep-links to `/LIS/LabOrder/Add?patientId=…&admissionId=…`. |

No database table currently stores any link between `PatientAdmission` and `LabTest` / `LabOrder` / `LabResult`. The "data" is generated in-memory on each page load.

---

## 2. All tables involved in the link

> **Decision:** no new tables are required. `LabOrder` already carries the sample fields directly (`SpecimenId`, `SampleId`, `Barcode`, `RejectionReason`, `ResultStatus`) — sample tracking is flattened onto the order row. Only **new nullable columns** on existing tables are needed.

### 2.1 LIS tables — used as-is, no change

| Entity | Table | File | Role in the link |
|--------|-------|------|------------------|
| `LabTest` | `lis_lab_tests` | [HMS.Entities/Areas/LIS/LabTest.cs](../../../HMS.Entities/Areas/LIS/LabTest.cs) | Clinical catalog row — name, code, sample type, methodology. Panels point children at themselves via `ParentLabTestId`. |
| `Specimen` | `lis_specimens` | [HMS.Entities/Areas/LIS/Specimen.cs](../../../HMS.Entities/Areas/LIS/Specimen.cs) | Specimen-type catalog (Blood-EDTA, Urine, Serum, …). Referenced by `LabOrder.SpecimenId`. |
| `Equipment` | `lis_equipments` | [HMS.Entities/Areas/LIS/Equipment.cs](../../../HMS.Entities/Areas/LIS/Equipment.cs) | Analyzer that produced the result. Referenced by `LabResult.EquipmentId`. |

### 2.2 LIS tables — need new nullable columns

| Entity | Table | File | Change needed |
|--------|-------|------|---------------|
| `LabOrder` | `lis_lab_orders` | [HMS.Entities/Areas/LIS/LabOrder.cs](../../../HMS.Entities/Areas/LIS/LabOrder.cs) | Add `AdmissionId` (PAMS link) and `EmergencyArrivalId` (EMERG link) — both nullable. See §3.1. |
| `LabResult` | `lis_lab_results` | [HMS.Entities/Areas/LIS/LabResult.cs](../../../HMS.Entities/Areas/LIS/LabResult.cs) | Add `AdmissionId` and `EmergencyArrivalId` — both nullable, recommended. See §3.2. |

### 2.3 PAMS / EMERG tables — the inpatient + ED owners

| Module | Entity | Table | File | Change needed |
|--------|--------|-------|------|---------------|
| PCARE | `PatientAdmission` | `pcare_patient_admissions` | [HMS.Entities/Areas/PCARE/PatientAdmission.cs](../../../HMS.Entities/Areas/PCARE/PatientAdmission.cs) | **None.** Source of `AdmissionId`. |
| EMERG | `EmergencyArrival` | `emerg_arrivals` | [HMS.Entities/Areas/EMERG/EmergencyArrival.cs](../../../HMS.Entities/Areas/EMERG/EmergencyArrival.cs) | **None.** Source of `EmergencyArrivalId`. |
| EMERG | `EdOrder` | `emerg_ed_orders` | [HMS.Entities/Areas/EMERG/EdOrder.cs](../../../HMS.Entities/Areas/EMERG/EdOrder.cs) | Add `LabOrderId` — nullable. When `OrderType="Lab"`, this points at the real LIS `LabOrder`. See §3.3. |

### 2.4 No new tables — and why

| New table considered | Decision | Reason |
|----------------------|----------|--------|
| `lis_lab_samples` | **Skip** | `LabOrder` already has `SpecimenId`, `SampleId`, `Barcode`, `RejectionReason`. One row per order is enough for current PAMS/EMERG screens — the "X sample(s)" counter on the admission page is just `LabOrders.Count` (or `LabOrders.Count(o => o.Barcode != null)`). |
| `lis_lab_order_samples` | **Skip** | Without a separate samples table there is nothing to join. The 1:1 between order and sample on `LabOrder` is acceptable for now. |

If a future requirement needs **multiple samples per order** (re-draws, timed sera) or **one sample shared by multiple orders** (one EDTA tube → CBC + HbA1c), revisit and add a proper `LabSample` table then — not now.

### 2.5 PAMS / EMERG — no new tables of their own

PAMS and EMERG do not get their own lab tables. **LIS owns lab data**; PAMS and EMERG point at it via FKs (`LabOrder.AdmissionId`, `LabOrder.EmergencyArrivalId`, `EdOrder.LabOrderId`). This keeps the test catalog, results, and barcoding in one place.

---

## 3. New columns on existing tables

All new columns **must be nullable** (CLAUDE.md rule "New columns on existing tables → nullable"). OPD orders and walk-in lab work have no admission/arrival, so a non-null FK would break backfill.

### 3.1 `LabOrder` — add `AdmissionId` and `EmergencyArrivalId`

```csharp
// HMS.Entities/Areas/LIS/LabOrder.cs
[Display(Name = "Admission")]
public Guid? AdmissionId { get; set; }
public PatientAdmission Admission { get; set; }

[Display(Name = "Emergency Arrival")]
public Guid? EmergencyArrivalId { get; set; }
public EmergencyArrival EmergencyArrival { get; set; }
```

EF configuration (new file `HMS.Repository/Configurations/LIS/LabOrderConfiguration.cs`):
```csharp
builder.HasOne(x => x.Admission)
       .WithMany()
       .HasForeignKey(x => x.AdmissionId)
       .OnDelete(DeleteBehavior.Restrict);
builder.HasIndex(x => x.AdmissionId);

builder.HasOne(x => x.EmergencyArrival)
       .WithMany()
       .HasForeignKey(x => x.EmergencyArrivalId)
       .OnDelete(DeleteBehavior.Restrict);
builder.HasIndex(x => x.EmergencyArrivalId);
```

The two FKs are **mutually optional** — an order can have an admission, an arrival, or neither (OPD walk-in). They are never both set in practice but the schema does not enforce that.

### 3.2 `LabResult` — add `AdmissionId` and `EmergencyArrivalId` (recommended)

Same shape as §3.1 but on `LabResult`. Lets you query "all results for admission X" or "all results for ED arrival Y" without joining through `LabOrder` — useful for the discharge summary, the admission audit report, and the ED chart.

```csharp
// HMS.Entities/Areas/LIS/LabResult.cs
[Display(Name = "Admission")]
public Guid? AdmissionId { get; set; }
public PatientAdmission Admission { get; set; }

[Display(Name = "Emergency Arrival")]
public Guid? EmergencyArrivalId { get; set; }
public EmergencyArrival EmergencyArrival { get; set; }
```

### 3.3 `EdOrder.LabOrderId` — link the generic ED order to a real `LabOrder`

[EdOrder.cs](../../../HMS.Entities/Areas/EMERG/EdOrder.cs) is the ED's generic order row (`OrderType="Lab"`, `"Imaging"`, `"Med"`, …). When `OrderType="Lab"`, it must point at the real `LabOrder` so the ED screen can show structured lab data without duplicating LIS:

```csharp
// HMS.Entities/Areas/EMERG/EdOrder.cs
[Display(Name = "Lab Order")]
public Guid? LabOrderId { get; set; }
public HMS.Entities.Areas.LIS.LabOrder LabOrder { get; set; }
```

Mapping in `HMS.Repository/Configurations/EMERG/EdOrderConfiguration.cs`:
```csharp
builder.HasOne(x => x.LabOrder)
       .WithMany()
       .HasForeignKey(x => x.LabOrderId)
       .OnDelete(DeleteBehavior.Restrict);
builder.HasIndex(x => x.LabOrderId);
```

> **Rule:** when the ED creates a lab order, the workflow inserts **one `LabOrder` row** (with `EmergencyArrivalId` set) and **one `EdOrder` row** (with `LabOrderId` pointing at it). The `EdOrder` row drives the ED checklist; the `LabOrder` row drives all LIS processing.

---

## 4. Relationship diagram

```
   PAMS context                                   EMERG context
   ┌──────────────────────────┐                 ┌───────────────────┐
   │ pcare_patient_admissions │                 │  emerg_arrivals   │
   │   (PatientAdmission)     │                 │ (EmergencyArrival)│
   └────────────┬─────────────┘                 └─────────┬─────────┘
                │ AdmissionId (nullable)                  │ EmergencyArrivalId (nullable)
                │                                         │
                │                                         │     ┌──────────────────┐
                │                                         ├────►│ emerg_ed_orders  │
                │                                         │     │   (EdOrder)      │
                │                                         │     └────────┬─────────┘
                │                                         │              │ LabOrderId (new, §3.3)
                ▼                                         ▼              ▼
        ┌────────────────────────────────────────────────────────────────────┐
        │                          LIS module                                │
        │                                                                    │
        │   ┌──────────────────────────────┐      ┌───────────────────┐      │
        │   │       lis_lab_orders         │      │  lis_lab_results  │      │
        │   │        (LabOrder)            │◄─────│   (LabResult)     │      │
        │   │  + SpecimenId, SampleId,     │OrderId  + AdmissionId,   │      │
        │   │    Barcode, RejectionReason  │         EmergencyArrival │      │
        │   │  + AdmissionId (new)         │      │      (new)        │      │
        │   │  + EmergencyArrivalId (new)  │      └──────────┬────────┘      │
        │   └──────────┬───────────────────┘                 │               │
        │              │ LabTestId / SpecimenId              │ EquipmentId   │
        │              ▼                                     ▼               │
        │   ┌────────────────┐  ┌───────────────┐  ┌────────────────┐       │
        │   │ lis_lab_tests  │  │ lis_specimens │  │ lis_equipments │       │
        │   │  (LabTest)     │  │  (Specimen)   │  │  (Equipment)   │       │
        │   └────────────────┘  └───────────────┘  └────────────────┘       │
        └────────────────────────────────────────────────────────────────────┘
```

**New columns (no new tables):**
- `LabOrder.AdmissionId`, `LabOrder.EmergencyArrivalId`
- `LabResult.AdmissionId`, `LabResult.EmergencyArrivalId`
- `EdOrder.LabOrderId`

---

## 5. Migrations to generate

Use the EF tool (project memory rule — never hand-roll migration files):

```
dotnet ef migrations add AddAdmissionAndArrivalToLabOrder    --project HMS.Repository --startup-project HMS.Web
dotnet ef migrations add AddAdmissionAndArrivalToLabResult   --project HMS.Repository --startup-project HMS.Web
dotnet ef migrations add AddLabOrderIdToEdOrder              --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

Generate them as **separate migrations** so each can be reviewed and rolled back independently.

---

## 6. The swap — controller-side changes once columns are in

### 6.1 PAMS — `ActiveAdmissionController`

In [ActiveAdmissionController.cs](../../../HMS.Web/Areas/PAMS/Controllers/ActiveAdmissionController.cs):

1. **Inject** the LIS service:
   ```csharp
   private readonly ILabOrderService _labOrderService;
   ```
2. **Replace** lines 65–69:
   ```csharp
   var orders = await _labOrderService.GetByAdmissionAsync(admissionId.Value);
   model.LabOrders = orders.Select(o => new LabOrderRow
   {
       OrderingDate = o.OrderingDate,
       Service      = o.LabTest?.Name ?? o.Service,
       Status       = o.OrderStatus.ToString()
   }).ToList();

   // Sample fields live on LabOrder itself — one barcode per order.
   model.Samples = orders
       .Where(o => !string.IsNullOrEmpty(o.Barcode))
       .Select(o => new LabSampleRow
       {
           Barcode = o.Barcode,
           Status  = o.ResultStatus ?? "Pending"
       }).ToList();
   ```
3. **Delete** the dummy builders (lines 85–125) and the "DUMMY LIS DATA" comment block.
4. **Register** the new services in [HMS.Web/Startup.cs](../../../HMS.Web/Startup.cs).
5. The view ([Index.cshtml](../../../HMS.Web/Areas/PAMS/Views/ActiveAdmission/Index.cshtml) lines 93–121) **does not change** — that is the whole point of the local `LabOrderRow` / `LabSampleRow` row types.

### 6.2 EMERG — ED order workflow

When the ED clinician orders a lab on the ED chart:

1. The ED controller (e.g. `EdOrderController.Create`) inserts a **`LabOrder`** with:
   - `PatientId` from the arrival
   - `EmergencyArrivalId` = the arrival's Id (new column, §3.1)
   - `DoctorId`, `LabTestId`, `OrderingDate`, `OrderStatus = Ordered`
   - `SpecimenId`, `Barcode`, `SampleId` filled in by the phlebotomist later
2. Then inserts a **`EdOrder`** with:
   - `EmergencyArrivalId`, `PatientId`, `DoctorId`
   - `OrderType = "Lab"`
   - `LabOrderId` = the LabOrder Id from step 1 (new column, §3.3)
3. The ED dashboard reads `EdOrder` rows for the arrival but uses `EdOrder.LabOrder.OrderStatus` to display the live LIS status.
4. The phlebotomist's collection screen reads `LabOrder` where `EmergencyArrivalId = X AND OrderStatus = Ordered` and fills in `Barcode` / `SampleId` / `ResultStatus = "Collected"`.

This keeps the ED workflow on familiar `EdOrder` rows while LIS owns all lab data.

---

## 7. Final checklist

### Existing-table changes (nullable columns only)
- [ ] `LabOrder.AdmissionId` (nullable `Guid?`) + FK + index + migration
- [ ] `LabOrder.EmergencyArrivalId` (nullable `Guid?`) + FK + index + migration
- [ ] `LabResult.AdmissionId` (recommended) + FK + migration
- [ ] `LabResult.EmergencyArrivalId` (recommended) + FK + migration
- [ ] `EdOrder.LabOrderId` (nullable `Guid?`) + FK + migration

### Repository / Service plumbing
- [ ] `LabOrderService.GetByAdmissionAsync(Guid)` added
- [ ] `LabOrderService.GetByEmergencyArrivalAsync(Guid)` added
- [ ] Services registered in `HMS.Web/Startup.cs`

### PAMS swap
- [ ] `ActiveAdmissionController` constructor takes `ILabOrderService`
- [ ] Dummy builders (lines 85–125) deleted
- [ ] `Index()` populates `model.LabOrders` and `model.Samples` from real orders
- [ ] Verified on `/PAMS/ActiveAdmission?admissionId=<real-id>` — orders match `/LIS/LabOrder` for the same admission

### EMERG swap
- [ ] `EdOrderController` (Lab branch) inserts a `LabOrder` with `EmergencyArrivalId` first, then an `EdOrder` with `LabOrderId`
- [ ] ED chart screen reads `EdOrder.LabOrder.OrderStatus` to show live LIS status
- [ ] Phlebotomist screen filters `LabOrder` by `EmergencyArrivalId` and fills in barcode/sample fields
- [ ] Verified on the ED chart for an arrival — lab orders show up there *and* on `/LIS/LabOrder` for the same patient
