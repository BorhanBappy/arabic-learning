# LIS — Laboratory Information System

**Module code:** `LIS`
**Area folder:** [HMS.Web/Areas/LIS/](../../HMS.Web/Areas/LIS/)
**Sidebar group:** *Laboratory* · icon `fa fa-flask` · order `11`
**Status:** 🟡 ~60% — core workflow live; peripheral features pending

---

## 1. Overview

LIS owns the full laboratory workflow — **phlebotomy → sample reception → result entry → review → certification → delivery**. Orders arrive from [PCARE](PCARE.md) consultations, [EMERG](EMERG.md) ED orders, [OTM](OTM.md) intra-op, and [PAMS](PAMS.md) admissions. Each sample carries a **single barcode per tube** (not per test); the barcode encodes a SampleId that resolves to full context on scan. Every result is tied to a QC run; Westgard rules block release if QC fails; critical values trigger real-time alerts to ordering doctor + nurse.

Primary users: **LabTechnician** (sample, entry, review), **Pathologist** / senior technician (certification). Sample collection can be walk-in, inpatient, or home-service.

---

## 2. Menu & Submenu

```
Laboratory (LIS)
├── Dashboard                           → /LIS/LabOrder (default entry)
├── Orders & Samples
│   ├── Lab Order                       → /LIS/LabOrder
│   ├── Lab Test                        → /LIS/LabTest
│   ├── Lab Service                     → /LIS/LabService
│   ├── Specimen                        → /LIS/Specimen
│   ├── Container                       → /LIS/Container
│   └── Container Type                  → /LIS/ContainerType
├── Equipment & Reagents
│   ├── Equipment                       → /LIS/Equipment
│   ├── Staining                        → /LIS/Staining
│   └── Antibiotics                     → /LIS/Antibiotics
├── Microbiology
│   ├── Organism                        → /LIS/Organism
│   └── SNOMED                          → /LIS/Snomed
├── Master Data
│   ├── Barcode Print Configurator      → /LIS/BarcodePrintConfigurator
│   ├── Lab Result Configurator         → /LIS/LabResultConfigurator
│   ├── Lab Sample Configurator         → /LIS/LabSampleConfigurator
│   ├── Reflex Test Configurator        → /LIS/ReflexTestConfigurator
│   ├── Profile Parameter               → /LIS/ProfileParameter
│   └── Control Profile                 → /LIS/ControlProfile
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/LIS/LabOrder` | Lab Order | Phlebotomy worklist + sample reception + result processing worklist with status columns (InProcess / Awaiting Review / Awaiting Certification / Certified). |
| `/LIS/LabTest` | Lab Test master | Test catalog — code, name, container, method, units, reference range, workstation. |
| `/LIS/LabService` | Lab Service | Billable lab service (links to [ACARE](ACARE.md) service master for pricing). |
| `/LIS/Specimen` | Specimen master | Specimen types — blood / urine / stool / sputum / swab / tissue. |
| `/LIS/Container` | Container master | Physical containers / tubes. |
| `/LIS/ContainerType` | Container Type | Tube colour types — Purple EDTA, Red SST, Blue Citrate, Grey Fluoride, Yellow ACD. |
| `/LIS/Equipment` | Equipment | Analyser master — chemistry / haematology / micro benches. |
| `/LIS/Staining` | Staining | Stain master for histopath and micro. |
| `/LIS/Antibiotics` | Antibiotics | Antibiotic panel master for sensitivity reports. |
| `/LIS/Organism` | Organism master | Micro organism lookup. |
| `/LIS/Snomed` | SNOMED | SNOMED CT coding master for micro / histopath. |
| `/LIS/BarcodePrintConfigurator` | Barcode Print Config | Label layout configurator for Code-128 thermal printers. |
| `/LIS/LabResultConfigurator` | Result Config | Result entry form + validation + flag rules per test. |
| `/LIS/LabSampleConfigurator` | Sample Config | Per-test container / tube / volume / stability rules. |
| `/LIS/ReflexTestConfigurator` | Reflex Config | Abnormal result → auto-order confirmatory test rules. |
| `/LIS/ProfileParameter` | Profile Parameter | Panel / profile composition (e.g., CBC = HGB + RBC + WBC + PLT). |
| `/LIS/ControlProfile` | Control Profile | QC control profile (Levey-Jennings / Westgard configuration). |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `lis` | Module root |
| `lis.order` | Lab Order + Phlebotomy |
| `lis.result` | Result Entry / Review / Certification |
| `lis.report` | Report Delivery + PDF |

No dedicated C# permission constants; slug pattern-matches `lis`, `lab`.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| LabTechnician | ✅ | ✅ | ✅ | ⛔ | **Primary** — phlebotomy, entry, review |
| Doctor | ✅ | ⛔ | ⛔ | ⛔ | Read certified results (via [PCARE](PCARE.md)) |

Slug pattern: `lis`, `lab`.

---

## 5. Key Features

- **Single barcode per tube** — encodes SampleId, resolves to full order context on scan.
- **Multi-tube collection** — one order printing 5 tubes at once; all linked to the same order.
- **Sample rejection** with reason picker (Hemolyzed / Clotted / Insufficient / Wrong tube / Mislabeled / Leaked) and auto-notify to ordering doctor + phlebotomy.
- **Result status machine** — InProcess → Awaiting Review → Awaiting Certification → Certified.
- **Analyser interface** (HL7 / ASTM) — instrument pushes result directly; no manual entry.
- **Reference range by age/sex/condition** — auto-flag H / L / HH / LL.
- **Critical value alert** — popup to doctor + nurse per ISO 15189.
- **Delta check** — significant change from last result warns at entry.
- **QC-gated release** — Westgard rules (1-3s, 2-2s, R-4s) block result release if QC fails.
- **Reflex testing** — abnormal TSH auto-orders T3/T4.
- **EMR push on certify** — result lands in [PCARE](PCARE.md) chart automatically.
- **Cannot un-certify** — addendum only post-certification.

---

## 6. User Journeys (Full Workflow)

### Journey A — Routine OPD Lab Order (CBC + Lipid)

**Actors:** Doctor → Phlebotomist → Technician → Pathologist · **Trigger:** Doctor orders labs during consultation · **Outcome:** Certified report in EMR + patient SMS/email.

1. Doctor on [PCARE](PCARE.md) consultation orders CBC + Lipid → orders land in `/LIS/LabOrder` Phlebotomy tab.
2. Phlebotomist enters MRN → system shows required tubes (Purple EDTA for CBC, Red SST for Lipid) → prints both barcodes.
3. Patient identity verified (name + DOB); draw taken; tubes labelled; **Send to Lab**.
4. At sample reception, tech scans barcodes → **Accept** (or rejects with reason if hemolyzed etc.).
5. Analyser runs; HL7 result pushes to `/LIS/LabOrder` Awaiting Review.
6. Reviewer (senior tech) checks values + QC; delta check passes → **Forward to Certify**.
7. Pathologist on Awaiting Certification → signs → PDF generated → EMR push to [PCARE](PCARE.md) + SMS + email.

### Journey B — STAT Microbiology Culture from ED

**Actors:** ED Doctor → Micro Tech · **Trigger:** Septic patient in ED · **Outcome:** Preliminary gram stain + prolonged culture workflow.

1. Order from [EMERG](EMERG.md) `/EMERG/EdOrders` with STAT flag → top of phlebotomy queue.
2. Blood culture bottles printed; drawn before antibiotics; sent STAT to micro bench.
3. Gram stain result (preliminary) reported within 2h — critical finding if organisms visible → calls ED doctor.
4. Culture set up on incubator; re-entered every 24h with updated growth / no growth.
5. Final report with organism ID + antibiotic sensitivity (using `/LIS/Antibiotics` panel) after 48-72h.
6. Positive cultures trigger infection-control alert to IPC team.

### Journey C — Home Sample Collection

**Actors:** Field Phlebotomist · **Trigger:** Patient books home collection · **Outcome:** Sample delivered to lab in cold chain.

1. Home-collection worklist shows today's pickups with address, window, tests.
2. Phlebotomist at patient home draws sample, labels with pre-printed barcodes; cold box.
3. On return to lab, samples scanned in at reception; chain of custody preserved.
4. Standard processing continues.

### Journey D — Sample Rejection + Recollection

**Actors:** Reception Tech → Phlebotomist · **Trigger:** Hemolyzed sample at reception · **Outcome:** Recollect or cancel.

1. Tech at sample reception scans barcode → sample hemolyzed → clicks **Reject** → picks reason.
2. Auto-notifies ordering doctor (via [PCARE](PCARE.md) notifications) + phlebotomy team.
3. Phlebotomy recalls patient (or drops by ward); fresh draw; new barcode printed.
4. Original sample marked rejected; audit trail preserves both events.

### Journey E — Critical Value Alert

**Actors:** Tech → Doctor + Nurse · **Trigger:** Potassium 7.2 mmol/L · **Outcome:** Immediate escalation; acknowledgement registered.

1. Result auto-flags HH (High-High) at entry on `/LIS/LabOrder`.
2. System triggers alert — popup to ordering doctor + ward nurse simultaneously.
3. Tech cannot certify until doctor acknowledges alert.
4. Doctor acknowledges with clinical action note; chain of evidence preserved for ISO 15189 audit.

### Journey F — QC Failure Blocks Release

**Actors:** Bench Tech → QC Officer · **Trigger:** Westgard rule 1-3s fires on daily QC run · **Outcome:** All results on that analyte blocked until QC resolved.

1. Morning QC run violates Westgard 1-3s on Glucose.
2. `/LIS/ControlProfile` blocks Glucose result release.
3. Tech investigates (calibration, reagent lot, sample) → reruns QC → passes.
4. Queue releases; results flow through review → certification.
5. Event logged; root cause documented.

### Journey G — Reflex Test (abnormal TSH)

**Actors:** Tech · **Trigger:** TSH result out of range · **Outcome:** T3/T4 auto-ordered on same sample.

1. Reflex rule configured in `/LIS/ReflexTestConfigurator` — TSH > 4.5 or < 0.3 → order T3 + T4.
2. Abnormal TSH triggers rule at result entry → new order auto-created on same sample (if sufficient volume).
3. Patient + ordering doctor notified of added tests.
4. Combined thyroid panel delivered when all complete.

### Journey H — Histopathology (OR specimen)

**Actors:** OT Scrub Nurse → Histopath Tech → Pathologist · **Trigger:** [OTM](OTM.md) specimen sent · **Outcome:** Histopath report in 5-7 days (or STAT frozen in 20 min).

1. Specimen arrives via [OTM](OTM.md) `/OTM/SpecimenTracking` chain-of-custody scan.
2. Tech logs receipt; gross description and embedding queued.
3. Slides stained using `/LIS/Staining` master; SNOMED coding on final report.
4. Pathologist reviews slides; writes report with SNOMED code.
5. Report certified; EMR push; surgeon notified.

---

## 7. Related Modules

- [PCARE](PCARE.md) — orders in, results out.
- [EMERG](EMERG.md) — STAT orders.
- [OTM](OTM.md) — specimens in, histopath + frozen sections.
- [PAMS](PAMS.md) — admission labs.
- [ACARE](ACARE.md) — service master + billing lines.
- [SCM](SCM.md) / [IMS](IMS.md) — reagent stock.

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/LIS_Feature_List.md](../../HMS.Web/docs/all/LIS_Feature_List.md)
- Task list: [HMS.Web/docs/all/LIS_Task_List.md](../../HMS.Web/docs/all/LIS_Task_List.md)
- Prototype: [HMS.Web/docs/all/LIS_Prototype.html](../../HMS.Web/docs/all/LIS_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#lis--laboratory-information-system)
