# ACARE — Ambulatory Care

**Module code:** `ACARE`
**Area folder:** [HMS.Web/Areas/ACARE/](../../HMS.Web/Areas/ACARE/)
**Sidebar group:** *Ambulatory Care* · icon `fa fa-user-plus` · order `3`
**Status:** 🟢 ~95% complete

---

## 1. Overview

ACARE is the **front door** of the hospital. It owns every interaction from the moment a patient arrives until they leave after an outpatient visit, and it owns the doctor-supply side: who works here, when they're available, which chamber, and how much they charge. Downstream modules ([PCARE](PCARE.md), [LIS](LIS.md), [PHAR](PHAR.md), [PAMS](PAMS.md)) attach their records to an ACARE **Visit** + **Appointment**.

Primary users: **Receptionist**, **Front Desk**, **Billing Assistant**, **Doctor** (for own schedule).

---

## 2. Menu & Submenu

```
Ambulatory Care
├── Dashboard                         → /ACARE/AcareDashboard
├── Patient
│   ├── Pre-Registration              → /ACARE/PreRegistration
│   ├── Registration                  → /ACARE/Registration
│   └── Patient Type                  → /ACARE/PatientType
├── Doctor
│   ├── Doctor Registration           → /ACARE/DoctorRegistration
│   ├── Doctor Schedule               → /ACARE/DoctorSchedule
│   ├── Schedule Slot                 → /ACARE/ScheduleSlot
│   ├── Chamber                       → /ACARE/Chamber
│   └── Specialization                → /ACARE/Specilization
├── Appointments
│   ├── Doctor Appointment            → /ACARE/DoctorAppointment
│   ├── Appointment Type              → /ACARE/AppointmentType
│   └── Time Slot                     → /ACARE/TimeSlot
├── Billing
│   ├── Invoice                       → /ACARE/Invoice
│   ├── Billing Assistant             → /ACARE/BillingAssistant
│   ├── Payment Method                → /ACARE/PaymentMethod
│   ├── Payment Type                  → /ACARE/PaymentType
│   ├── Card Type                     → /ACARE/CardType
│   ├── Beneficiary Bank              → /ACARE/BeneficiaryBank
│   ├── Discount                      → /ACARE/Discount
│   └── Discount Type                 → /ACARE/DiscountType
├── Master Data
│   ├── Institution                   → /ACARE/Institution
│   ├── Medical Service Category      → /ACARE/MedicalServiceCategory
│   ├── Register Type                 → /ACARE/RegisterType
│   ├── Reg Type Company              → /ACARE/RegTypeCompany
│   ├── Pre-Registration Type         → /ACARE/PreRegType
│   ├── Reg. Relationship             → /ACARE/RegRelationship
│   ├── Identity Type                 → /ACARE/IdentityType
│   ├── Address Type                  → /ACARE/AddressType
│   ├── Consent Type                  → /ACARE/ConsentType
│   ├── Media Name                    → /ACARE/MediaName
│   └── Prefix                        → /ACARE/Prefix
└── Seed (UAT)                        → /ACARE/Seed
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/ACARE/AcareDashboard` | Dashboard | KPI tiles — today's appointments, registrations, revenue, slot utilization. |
| `/ACARE/PreRegistration` | Pre-Registration list | Walk-in queue with 3-field quick intake (name, mobile, complaint). |
| `/ACARE/Registration` | Registration list | Full patient registry with search by MRN / mobile / NID / name. |
| `/ACARE/Registration/Add` | Registration — New | 6-group form: Demographics, Address, Emergency Contact, Identity, Bio, Survey. |
| `/ACARE/Registration/Edit/{id}` | Registration — Edit | Update an existing patient's demographics / identity / address. |
| `/ACARE/Registration/SearchPatients?term=` | Patient Search API | AJAX endpoint reused by LIS, PHAR, PAMS for MRN/mobile autocomplete. |
| `/ACARE/PatientType` | Patient Type | Master list: General / Corporate / Insurance / VIP / Free, etc. |
| `/ACARE/DoctorRegistration` | Doctor Registration | Link HRM employee to a doctor profile — specialty, BMDC no, fees, photo/signature. |
| `/ACARE/DoctorSchedule` | Doctor Schedule | Weekly recurring schedule rules per doctor/chamber/day-of-week. |
| `/ACARE/ScheduleSlot` | Schedule Slot | Pre-generated slot grid derived from schedules + slot duration. |
| `/ACARE/Chamber` | Chamber | Physical rooms where doctors see patients; multi-branch supported. |
| `/ACARE/Specilization` | Specialization | Master list of specialties & sub-specialties (Cardiology, Pediatrics, …). |
| `/ACARE/DoctorAppointment` | Appointment list | Columns: Time, Date, Patient, Mobile, Dept, Unit, Doctor, Status, Payment, Action. |
| `/ACARE/DoctorAppointment/Add` | Appointment — Book | Cascade Specialty → Doctor → Service → Date → Slot; creates invoice line. |
| `/ACARE/AppointmentType` | Appointment Type | New / Follow-up / Emergency / Video / Health Check. |
| `/ACARE/TimeSlot` | Time Slot | Named time bands (e.g. Morning, Afternoon) used in schedules. |
| `/ACARE/Invoice` | Invoice list | Filter by Status, Category, Date, MRN, Mobile, Sponsor. |
| `/ACARE/Invoice/Add` | Invoice — New | Enter MRN → line-items (Consult + Service + Drug) → discount → payment. |
| `/ACARE/BillingAssistant` | Billing Assistant | Helper screen for quick multi-service billing at the counter. |
| `/ACARE/PaymentMethod` | Payment Method | Cash / Card / Mobile / Bank transfer / Insurance split. |
| `/ACARE/PaymentType` | Payment Type | Advance / Full / Partial / Waiver. |
| `/ACARE/CardType` | Card Type | Visa / Mastercard / Amex / local debit networks. |
| `/ACARE/BeneficiaryBank` | Beneficiary Bank | Bank accounts the hospital can receive into. |
| `/ACARE/Discount` | Discount | Applied discount entries (with reason + approver). |
| `/ACARE/DiscountType` | Discount Type | Staff / Corporate / Promo / Manual percentage vs flat. |
| `/ACARE/Institution` | Institution | Hospital branches / campuses. |
| `/ACARE/MedicalServiceCategory` | Medical Service Category | Consultation / Procedure / Diagnostic / Package groupings. |
| `/ACARE/RegisterType` | Register Type | General, B2B, Corporate, Website, Portal, Insurance, Free. |
| `/ACARE/RegTypeCompany` | Reg Type Company | Corporate companies that sponsor their staff (B2B). |
| `/ACARE/PreRegType` | Pre-Registration Type | Walk-in / Phone-in / Website lead classification. |
| `/ACARE/RegRelationship` | Reg. Relationship | Father / Mother / Spouse / Guardian for dependents. |
| `/ACARE/IdentityType` | Identity Type | NID / Passport / Birth Certificate / Driving License. |
| `/ACARE/AddressType` | Address Type | Present / Permanent / Office / Emergency. |
| `/ACARE/ConsentType` | Consent Type | Treatment / Surgery / Data-sharing consent templates. |
| `/ACARE/MediaName` | Media Name | Referral source attribution (newspaper, FB, Google, friend). |
| `/ACARE/Prefix` | Prefix | Name prefixes (Mr / Mrs / Dr / Hon.). |
| `/ACARE/Seed` | UAT Seed | Seed demo doctors, services, schedules, patients for testing. |

---

## 3. Permissions

Permission slugs gating ACARE pages (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs) + `rbac_permissions` DB table).

| Slug | Scope |
|------|-------|
| `acare` | Module root — any ACARE page |
| `acare.pre-registration` | Pre-Registration list / add / edit |
| `acare.registration` | Full Registration CRUD |
| `acare.appointment` | Doctor Appointment CRUD |
| `acare.doctor-registration` | Doctor Registration |
| `acare.schedule` | Doctor Schedule + Slots |
| `acare.opd-billing` | Invoice & receive payment |
| `acare.billing-assistant` | Billing Assistant helper pages |

Underlying C# constants (subset):

| C# constant | Slug it emits |
|-------------|---------------|
| `Permissions.PreRegistration.ListView` | `Permissions.PR.LV` |
| `Permissions.Registration.AddEdit` | `Permissions.Reg.C` |
| `Permissions.DoctorRegistration.Delete` | `Permissions.DReg.D` |
| `Permissions.DoctorAppointment.AddEdit` | `Permissions.DA.C` |
| `Permissions.Invoice.AddEdit` | `Permissions.I.C` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | No delete on user/role entities |
| Receptionist | ✅ | ✅ | ✅ | ⛔ | **Primary** — registration + appointments |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | Walk-in / emergency registration path |
| Doctor | ✅ | ⛔ | 🟡 | ⛔ | Own schedule only; see appointment list |
| Billing (role) | ✅ | ✅ | ✅ | ⛔ | Invoice + payments |

Receptionist is the canonical primary role — grant is pattern-matched on `acare`, `registration`, `dashboard.access` (see [SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping)).

---

## 5. Key Features

- **3-field Pre-Registration** for walk-ins (name, mobile, complaint) — auto-generates queue token.
- **Full Registration** — 6-group form covering demographics, address, emergency contact, identity, bio, survey.
- **Doctor + Schedule + Slot** model with weekly recurring rules, holidays/exceptions, and per-day quotas.
- **Slot grid** availability API with AJAX re-check at confirm to prevent double-booking.
- **Appointment lifecycle:** Pending → Confirmed → Settled / Cancelled / No-show / Rescheduled.
- **Invoice by Unique ID (MRN)** with multi-service lines, discount types, multiple payment methods.
- **SMS + Email** notifications on registration, booking, and reminders (via ALERT module).
- **FullCalendar 5** color-coded calendar view, filterable by doctor.

---

## 6. User Journeys (Full Workflow)

### Journey A — Walk-In OPD Visit (new patient)

**Actors:** Receptionist → Doctor → Cashier · **Trigger:** Patient arrives at front desk · **Outcome:** Paid invoice, prescription issued, visit settled.

1. **Receptionist** opens `/ACARE/PreRegistration` → enters **Name, Mobile, Complaint** → **Save** prints a queue token.
2. Clicks the **Convert to Full Registration** action on the pre-reg row → `/ACARE/Registration/Add` opens with fields prefilled.
3. Fills the **6 groups**: Demographics, Address, Emergency Contact, Identity (uploads NID scan), Bio, Survey → **Save** → MRN generated and **patient card with QR** auto-prints.
4. Receptionist clicks **Book Appointment** on patient profile → `/ACARE/DoctorAppointment/Add`. Picks Specialty → Doctor → Medical Service → Date → open slot on the grid → **Confirm** (AJAX re-check prevents race condition).
5. System auto-creates an **Invoice** line at `/ACARE/Invoice` → Cashier applies discount (if any) via `/ACARE/Discount` → selects Payment Method → collects cash/card → **Settle**. Receipt prints.
6. Patient walks to chamber; **Doctor** opens the row from `/ACARE/DoctorAppointment`, clicks **Start Consultation** → jumps into [PCARE Consultation](PCARE.md) → writes Rx + investigations.
7. Back on the appointment list, the row status moves **Pending → Confirmed → Settled**. Lab orders placed by the doctor flow to [LIS](LIS.md), prescriptions to [PHAR](PHAR.md).

### Journey B — Returning Patient Follow-Up (free within window)

**Actors:** Receptionist → Doctor · **Trigger:** Patient visits within the doctor's "free follow-up" window · **Outcome:** Follow-up visit recorded without charge.

1. Receptionist opens `/ACARE/Registration`, searches by **MRN or mobile**, clicks the patient.
2. On the patient profile → **New Appointment** → picks **Appointment Type = Follow-up**.
3. System checks the doctor's **follow-up free-within N days** rule on the doctor's profile (`/ACARE/DoctorRegistration`).
4. If inside window, invoice auto-marks Consult line as **₹0 / Waived**. Outside window, full fee applies.
5. Doctor consults as usual in [PCARE](PCARE.md); no cash collected.

### Journey C — Advance Scheduled Appointment (with payment)

**Actors:** Receptionist (counter) OR Patient (portal, future) · **Trigger:** Patient requests a future date · **Outcome:** Slot held + advance paid.

1. `/ACARE/DoctorAppointment/Add` → picks future date from calendar → slot grid shows **white=free, grey=taken (patient name on hover)**.
2. Selects slot → **Appointment Type = Scheduled** → **Payment = Advance**.
3. Cashier collects advance via `/ACARE/Invoice/Add` → prints receipt → appointment status = **Confirmed**.
4. SMS + Email go out via ALERT module (templated).
5. On the visit day, receptionist finds row in `/ACARE/DoctorAppointment` → marks **Arrived** → doctor consults.

### Journey D — Cancel / Reschedule / No-Show

**Actors:** Receptionist · **Trigger:** Patient or doctor can't make it · **Outcome:** Slot freed, refund handled.

1. Receptionist finds the row in `/ACARE/DoctorAppointment` → **Action menu**.
2. **Reschedule** → picks new slot → original slot freed, audit trail kept.
3. **Cancel** → required **reason picker** (Patient request / Doctor unavailable / Duplicate / Other) → if paid, triggers refund workflow in [ACC](ACC.md).
4. **No-show** → terminal state, row closes, no refund.
5. **Bulk Reschedule** (doctor sick) → select all of a doctor's rows for the date → move to next available date.

### Journey E — Doctor & Schedule Setup (admin, one-time per doctor)

**Actors:** Admin / HR · **Trigger:** Onboarding a new doctor · **Outcome:** Doctor is bookable.

1. HR creates the employee in [HRM](HRM.md).
2. Admin opens `/ACARE/DoctorRegistration/Add` → links HRM employee → adds specialty, BMDC no, **Consultation / Follow-up / Emergency fees**, free-within-N-days rule, photo, signature.
3. Opens `/ACARE/Chamber` → assigns doctor's chamber(s).
4. Opens `/ACARE/DoctorSchedule/Add` → adds weekly rules: Day-of-week, start/end time, chamber, valid-from/valid-to, quota per appointment type.
5. `/ACARE/ScheduleSlot` auto-generates the slot grid for the next N weeks.
6. Doctor now appears in the appointment booking cascade.

### Journey F — Corporate (B2B) Patient Registration

**Actors:** Receptionist · **Trigger:** Employee of a contracted company visits · **Outcome:** Visit billed to company, not patient.

1. Receptionist picks **Registration Category = Corporate** on `/ACARE/Registration/Add`.
2. Selects the company from `/ACARE/RegTypeCompany` dropdown → Patient Type dropdown narrows to corporate-eligible types.
3. Invoice lines are tagged with the company → **Sponsor** column visible on `/ACARE/Invoice`.
4. Patient pays only co-pay (if configured) at counter; remainder invoiced to company in batch.

---

## 7. Related Modules

- [PCARE](PCARE.md) — Consultation, prescription, charts attach to ACARE appointment.
- [LIS](LIS.md) — Lab orders created from ACARE invoice line.
- [PHAR](PHAR.md) — Pharmacy dispensing reads Rx from PCARE which links to ACARE visit.
- [PAMS](PAMS.md) — Admission converts an outpatient to inpatient.
- [EMERG](EMERG.md) — Emergency registration uses a short-form variant.
- [RBAC](RBAC.md) — All permission enforcement.

---

## 8. Reference Docs

- Feature list: [HMS.Web/docs/all/ACARE_Feature_List.md](../../HMS.Web/docs/all/ACARE_Feature_List.md)
- Task list: [HMS.Web/docs/all/ACARE_Task_List.md](../../HMS.Web/docs/all/ACARE_Task_List.md)
- Prototype: [HMS.Web/docs/all/ACARE_Prototype.html](../../HMS.Web/docs/all/ACARE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#acare--ambulatory-care)
