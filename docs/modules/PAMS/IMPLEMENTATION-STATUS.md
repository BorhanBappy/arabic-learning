# PAMS — Implementation Status

**Branch:** `feat/705-emergency-and-admission-l2`
**Status as of:** 2026-05-12 (demo-ready milestone)

This is the running scoreboard of what is **done**, what is **partial**, and what is **pending**. Update as features land.

---

## 1. Done (Demo-Ready)

### 1.1 Entities & Migrations
- [x] `EnumAdmissionJourney` (Direct / DoctorReferral / Emergency / PrePlanned)
- [x] `EnumPamsStage` (Workup / Financial / Registration / AdmissionGate / Orientation)
- [x] `EnumAdmissionStatus` (+ Referred value, 2026-05-12)
- [x] `PatientAdmission.Journey` nullable column
- [x] `PatientInvestigation.AdmissionId` nullable FK
- [x] `PreAdmissionWorkup` / `PatientOrientation` / `AdmissionVital` entities (3 new)
- [x] `AdmissionChecklistItem` per-stage taxonomy
- [x] `FinancialClearance`, `PatientCostEstimation`, 5 charge child tables
- [x] `BedDefinition`, `BedAllocation`, `RoomUnit` link
- [x] `PatientChargeLine` (single billing spine)
- [x] `AdmissionType`, `ReferralHospital`, `RiskPredictor`, `WaitingListEntry` masters
- [x] `ConsultationRequest`, `NursingCarePlan` (+items/instructions/interventions), `Sterilization`

### 1.2 Controllers (23-page menu, all routed)
- [x] PamsDashboard — KPI tiles + 4-journey strip + Today's Referrals
- [x] PatientAdmissionRequest — Index/Add/Edit/Details/AdmissionList
- [x] EmergencyAdmissions — pending ED handoff queue with Accept → Journey=Emergency
- [x] PlannedAdmissions — elective queue with Accept → Journey=PrePlanned
- [x] WaitingList
- [x] PreAdmissionWorkup — Stage 1 (with Suggested Labs panel + Order&Bill button)
- [x] FinancialClearance — Stage 2
- [x] RegisterPatient — Stage 3 (returnUrl round-trip to ACARE Registration)
- [x] AdmissionChecklist — Stage 4 (AdmissionGate)
- [x] PatientOrientation — Stage 5
- [x] ActiveAdmission — live view with Advice/Prescription green button, Invoice summary, Discharge Summary print
- [x] CurrentInpatients — Transfer / Refer / Discharge / Print Summary actions
- [x] AdmissionVitals — nursing round entries
- [x] Consultations — cross-team consult requests
- [x] Invoice — admission-scoped, grouped by ChargeType
- [x] PamsCancellations
- [x] PamsReports
- [x] BedDefinition / AdmissionType / ReferralHospital / RiskPredictor — master CRUD
- [x] Drug — Inpatient drug administration + PharmacyOrders
- [x] NursingCarePlan — CRUD
- [x] Sterilization
- [x] PatientCostEstimation
- [x] SeedPams — single-page demo bootstrap (`SeedEverything`)

### 1.3 Views & Shared Partials
- [x] All 5 stage pages — `Index.cshtml`
- [x] Queue / funnel pages — Index views
- [x] `_PamsStageNav.cshtml` — 5-stage breadcrumb
- [x] `_PamsTaskPanel.cshtml` — per-stage tasks with Done buttons
- [x] `_AdmissionPicker.cshtml` — fallback when `admissionId` missing in query string

### 1.4 Cross-area Wiring
- [x] EMERG → PAMS handoff: `EdDisposition` (AdmitWard/AdmitICU) → cross-write `PatientAdmissionRequest` (Source="ED", EmergencyArrivalId, PipelineStatus="Approved")
- [x] PCARE → PAMS: `Refer for Admission` from PatientChart inserts a request
- [x] ACARE → PAMS Registration round-trip with `returnUrl` + `?newPatientId=<Guid>` callback
- [x] LIS bridge: `PatientInvestigation.AdmissionId` + `LabTestId` (data path; LIS module owns result entry)
- [x] FACILITY: `BedDefinition.RoomUnitId`, `BedAllocation.RoomUnitId`, `PatientChargeLine.RoomUnitId`
- [x] Accept on Planned + Emergency flows sets `PatientAdmission.Journey`

### 1.5 Bangla Demo Path (2026-05-12)
- [x] `SeedEverything` self-contained (bootstrap doctors + patients + lab catalogue + admission requests + financial clearance + checklist + workup + orientation + vitals + nursing + sterilization + invoice + lab charges)
- [x] Suggested Lab Tests panel — per-journey (Direct minimal, DoctorReferral 4, Emergency 6, PrePlanned 7)
- [x] One-click **Order & Bill** writes `PatientInvestigation` + `PatientChargeLine` atomically
- [x] Discharge Summary printable page
- [x] Refer modal (Status=Referred, bed vacate, Today's Referrals KPI)
- [x] Transfer modal (intra-hospital bed change)
- [x] Discharge modal (final exit + invoice redirect)

---

## 2. Partial / Dummy

| Item | Status | Reason / Plan |
|---|---|---|
| Admission Lab Result entry | **Dummy data** | LIS branch owns real result entry; PAMS displays via shim. Swap doc: `docs/modules/PAMS/ADMISSION-LABTEST-LINK.md` (now consolidated into LOGIC-DOCUMENTATION.md §5). |
| Insurance pre-auth | Status only (Pending-Insurance) | No external insurer API yet — manual `Cleared` toggle. |
| Multi-currency / tax / discount rules | Flat `UnitPrice × Qty` | Out of scope for L2; accounts module will handle. |
| Editing committed charge lines | Append-only | Audit guarantee — by design. |
| Staff-Room alignment | **Schema locked**, code pending | `FacilityRoomTypeRole` + `StaffRoomAssignment`; only ConsultationRoom → Doctor exclusive. Blueprint dated 2026-05-12. |
| Long-stay re-billing (>30 days) | Not modelled | Single invoice per admission for now. |
| Risk score auto-compute | Master + manual scoring | No predictive model yet. |

---

## 3. Pending (Not Started)

- [ ] **Real OR scheduling** — Disposition "OR" decision currently only logs; surgical scheduling lives elsewhere.
- [ ] **Death certificate auto-fire** — `EnumAdmissionStatus.Deceased` + MLC paperwork.
- [ ] **Birth admission** (newborn linked to mother's admission).
- [ ] **Long-stay re-billing** — invoice cycles > 30 days.
- [ ] **Multi-bed transfer history view** — current Transfer modal only does one hop.
- [ ] **Bed map visualisation** — beyond text grid.
- [ ] **Real LIS integration** — depends on LIS branch.
- [ ] **Insurance pre-auth integration** — external API wiring.

---

## 4. Recent Commits (last 5)

| Commit | What changed |
|---|---|
| `b479171d` | discharge summary |
| `4a81736b` | Add discharge summary feature; invoice links from admissions |
| `9eb20deb` | Patient referral: refer modal, status, today's referrals |
| `db8636ee` | remove |
| `8f160390` | Add AdmissionId & Journey columns to PatientInvestigation and admissions |

---

## 5. Done Criteria (Per Memory `project_pams_invoice_lab_plan`)

- [x] A new admission can be created with any of the 4 `EnumAdmissionJourney` values.
- [x] Ordering a lab on PreAdmissionWorkup writes exactly one `PatientInvestigation` (with `AdmissionId`) and one `PatientChargeLine` (`ChargeType="Lab"`).
- [x] Invoice page lists every charge line, grouped, totalled, matches sum of `PatientChargeLine.TotalAmount`.
- [x] ActiveAdmission renders journey badge + invoice link + all sections.
- [x] 5 stage pages — manual handoff, Done buttons, no cross-controller auto-redirect.
- [x] No FK violation possible on stale GUIDs (checklist guard pattern reused in InvoiceController).

---

## 6. Demo Success Checklist (Bangla client demo)

- [x] Story 1 — Direct: register → admit → orient → active
- [x] Story 2 — DoctorReferral: 4 lab panel + Order & Bill
- [x] Story 3 — Emergency: 6 lab panel + red badge
- [x] Story 4 — PrePlanned: 7 lab panel + primary blue badge
- [x] Story 5 — Doctor Round: ActiveAdmission → Advice/Prescription
- [x] Story 6 — Exit: Discharge / Refer / Transfer + Discharge Summary print

See [USER-GUIDE.md](USER-GUIDE.md) for the demo script.
